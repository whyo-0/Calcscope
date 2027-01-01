(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeCircuit = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const TYPES = new Set(['resistor', 'capacitor', 'inductor', 'vsource', 'isource', 'opamp', 'ground', 'reference']);

  function validateSchematic(schematic) {
    if (!schematic || !Array.isArray(schematic.components) || !Array.isArray(schematic.wires)) {
      throw new Error('Schematic data must contain components and wires.');
    }
    if (schematic.components.length > 500 || schematic.wires.length > 2000) {
      throw new Error('Schematic exceeds the supported limit of 500 components or 2000 wires.');
    }

    const components = schematic.components;
    const byId = new Map();
    const pins = new Map();
    for (const component of components) {
      if (!component || typeof component.id !== 'string' || byId.has(component.id)) {
        throw new Error('Each component must have a unique ID.');
      }
      if (!TYPES.has(component.type)) throw new Error('Unsupported component type.');
      byId.set(component.id, component);
      const count = component.type === 'ground' ? 1 : component.type === 'opamp' ? 3 : component.type === 'reference' ? component.referencePinCount : 2;
      if (component.type === 'reference' && (!Number.isInteger(count) || count < 1 || count > 12)) {
        throw new Error((component.label || 'Reference block') + ' needs 1–12 generic terminals.');
      }
      pins.set(component.id, count);
      if (component.type !== 'ground' && component.type !== 'reference') {
        const value = Number(component.value);
        if (!Number.isFinite(value)) throw new Error((component.label || component.type) + ' needs a finite value.');
        if (component.type === 'opamp' && (value < 1 || value > 1e6)) {
          throw new Error((component.label || 'Op-amp') + ' open-loop gain must be from 1 to 1e6 V/V.');
        }
        if (['resistor', 'capacitor', 'inductor', 'opamp'].includes(component.type) && value <= 0) {
          throw new Error((component.label || component.type) + ' value must be greater than zero.');
        }
      }
    }
    for (const wire of schematic.wires) {
      if (!wire || !wire.from || !wire.to ||
          !byId.has(wire.from.component) || !byId.has(wire.to.component) ||
          !Number.isInteger(wire.from.pin) || !Number.isInteger(wire.to.pin) ||
          wire.from.pin < 0 || wire.from.pin >= pins.get(wire.from.component) ||
          wire.to.pin < 0 || wire.to.pin >= pins.get(wire.to.component)) {
        throw new Error('A wire has an invalid or missing terminal.');
      }
    }
    return { components, byId, pins };
  }

  function buildNodeNetwork(schematic, analysisName) {
    const { components, byId, pins } = validateSchematic(schematic);
    const reference = components.find(component => component.type === 'reference');
    if (reference) {
      throw new Error((reference.label || reference.catalogFamily || 'Catalog reference block') +
        ' is reference-only and has no ' + analysisName + ' simulation model. Replace it with supported ideal parts before running analysis.');
    }
    const parent = new Map();
    const rank = new Map();
    const find = key => {
      if (!parent.has(key)) throw new Error('Wire references a missing component terminal.');
      if (parent.get(key) !== key) parent.set(key, find(parent.get(key)));
      return parent.get(key);
    };
    const union = (a, b) => {
      let ra = find(a), rb = find(b);
      if (ra === rb) return;
      if (rank.get(ra) < rank.get(rb)) [ra, rb] = [rb, ra];
      parent.set(rb, ra);
      if (rank.get(ra) === rank.get(rb)) rank.set(ra, rank.get(ra) + 1);
    };

    for (const component of components) {
      const count = pins.get(component.id);
      for (let pin = 0; pin < count; pin++) {
        const key = component.id + ':' + pin;
        parent.set(key, key);
        rank.set(key, 0);
      }
    }

    for (const wire of schematic.wires) {
      union(wire.from.component + ':' + wire.from.pin, wire.to.component + ':' + wire.to.pin);
    }

    const grounds = components.filter(component => component.type === 'ground');
    if (!grounds.length) throw new Error('Add a ground symbol and connect it to the circuit reference node.');
    const groundPin = grounds[0].id + ':0';
    for (const ground of grounds.slice(1)) union(groundPin, ground.id + ':0');
    const groundRoot = find(groundPin);
    const rootToNode = new Map();
    for (const component of components) {
      for (let pin = 0; pin < pins.get(component.id); pin++) {
        const root = find(component.id + ':' + pin);
        if (root !== groundRoot && !rootToNode.has(root)) rootToNode.set(root, rootToNode.size);
      }
    }
    const nodeOf = (component, pin) => {
      const root = find(component.id + ':' + pin);
      return root === groundRoot ? -1 : rootToNode.get(root);
    };
    return { components, nodeOf, rootToNode };
  }

  function addVcvBranch(matrix, output, positive, negative, branchIndex, nodeCount, gain) {
    const k = nodeCount + branchIndex;
    if (output >= 0) {
      matrix[output][k] += 1;
      matrix[k][output] += 1;
    }
    if (positive >= 0) matrix[k][positive] -= gain;
    if (negative >= 0) matrix[k][negative] += gain;
  }

  function solveDc(schematic) {
    const { components, nodeOf, rootToNode } = buildNodeNetwork(schematic, 'DC');
    const branches = components.filter(component => component.type === 'vsource' || component.type === 'inductor' || component.type === 'opamp');
    const size = rootToNode.size + branches.length;
    if (!size) throw new Error('Add a source and at least one connected circuit element.');
    const matrix = Array.from({ length: size }, () => new Float64Array(size));
    const rhs = new Float64Array(size);
    const addConductance = (a, b, conductance) => {
      if (a >= 0) matrix[a][a] += conductance;
      if (b >= 0) matrix[b][b] += conductance;
      if (a >= 0 && b >= 0) {
        matrix[a][b] -= conductance;
        matrix[b][a] -= conductance;
      }
    };
    const addBranch = (a, b, branchIndex, voltage) => {
      const k = rootToNode.size + branchIndex;
      if (a >= 0) { matrix[a][k] += 1; matrix[k][a] += 1; }
      if (b >= 0) { matrix[b][k] -= 1; matrix[k][b] -= 1; }
      rhs[k] = voltage;
    };
    const branchIndex = new Map(branches.map((component, index) => [component.id, index]));

    for (const component of components) {
      if (component.type === 'ground') continue;
      if (component.type === 'opamp') {
        addVcvBranch(matrix, nodeOf(component, 2), nodeOf(component, 0), nodeOf(component, 1),
          branchIndex.get(component.id), rootToNode.size, Number(component.value));
        continue;
      }
      const a = nodeOf(component, 0), b = nodeOf(component, 1), value = Number(component.value);
      if (component.type === 'resistor') addConductance(a, b, 1 / value);
      else if (component.type === 'capacitor') continue;
      else if (component.type === 'inductor') addBranch(a, b, branchIndex.get(component.id), 0);
      else if (component.type === 'vsource') addBranch(a, b, branchIndex.get(component.id), value);
      else if (component.type === 'isource') {
        if (a >= 0) rhs[a] -= value;
        if (b >= 0) rhs[b] += value;
      }
    }

    const solution = solveLinear(matrix, rhs, 'DC');
    const nodeVoltages = {};
    for (const [root, index] of rootToNode) nodeVoltages['N' + (index + 1)] = solution[index];
    nodeVoltages.GND = 0;
    const results = {};
    for (const component of components) {
      if (component.type === 'ground') continue;
      const a = component.type === 'opamp' ? nodeOf(component, 2) : nodeOf(component, 0);
      const b = component.type === 'opamp' ? -1 : nodeOf(component, 1);
      const va = a < 0 ? 0 : solution[a], vb = b < 0 ? 0 : solution[b];
      const voltage = va - vb;
      let current = 0;
      if (component.type === 'resistor') current = voltage / Number(component.value);
      else if (component.type === 'vsource' || component.type === 'inductor' || component.type === 'opamp') {
        current = solution[rootToNode.size + branchIndex.get(component.id)];
      } else if (component.type === 'isource') current = Number(component.value);
      results[component.id] = { voltage, current, power: voltage * current, nodePlus: va, nodeMinus: vb };
    }
    const kclSums = new Float64Array(rootToNode.size);
    let groundKclSum = 0;
    for (const component of components) {
      if (component.type === 'ground') continue;
      const a = component.type === 'opamp' ? nodeOf(component, 2) : nodeOf(component, 0);
      const b = component.type === 'opamp' ? -1 : nodeOf(component, 1);
      const current = results[component.id].current;
      if (a < 0) groundKclSum += current;
      else kclSums[a] += current;
      if (b < 0) groundKclSum -= current;
      else kclSums[b] -= current;
    }
    const nodeKclResiduals = { GND: groundKclSum };
    let maxKclResidualA = Math.abs(groundKclSum);
    for (let index = 0; index < kclSums.length; index++) {
      const residual = kclSums[index];
      nodeKclResiduals['N' + (index + 1)] = residual;
      maxKclResidualA = Math.max(maxKclResidualA, Math.abs(residual));
    }
    return { nodeVoltages, components: results, nodeKclResiduals, maxKclResidualA };
  }

  function solveAc(schematic, frequencyHz) {
    if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) {
      throw new Error('AC analysis frequency must be a finite value greater than zero.');
    }
    const { components, nodeOf, rootToNode } = buildNodeNetwork(schematic, 'AC');
    const sources = components.filter(component => component.type === 'vsource' || component.type === 'opamp');
    const size = rootToNode.size + sources.length;
    if (!size) throw new Error('Add a source and at least one connected circuit element.');
    const real = Array.from({ length: size }, () => new Float64Array(size));
    const imaginary = Array.from({ length: size }, () => new Float64Array(size));
    const rhsReal = new Float64Array(size), rhsImaginary = new Float64Array(size);
    const omega = 2 * Math.PI * frequencyHz;
    if (!Number.isFinite(omega)) throw new Error('AC frequency is outside the supported numeric range.');
    const addAdmittance = (a, b, conductance, susceptance) => {
      if (!Number.isFinite(conductance) || !Number.isFinite(susceptance)) {
        throw new Error('An AC component admittance is outside the supported numeric range.');
      }
      if (a >= 0) { real[a][a] += conductance; imaginary[a][a] += susceptance; }
      if (b >= 0) { real[b][b] += conductance; imaginary[b][b] += susceptance; }
      if (a >= 0 && b >= 0) {
        real[a][b] -= conductance; imaginary[a][b] -= susceptance;
        real[b][a] -= conductance; imaginary[b][a] -= susceptance;
      }
    };
    const sourceIndex = new Map(sources.map((component, index) => [component.id, index]));
    for (const component of components) {
      if (component.type === 'ground') continue;
      if (component.type === 'opamp') {
        addVcvBranch(real, nodeOf(component, 2), nodeOf(component, 0), nodeOf(component, 1),
          sourceIndex.get(component.id), rootToNode.size, Number(component.value));
        continue;
      }
      const a = nodeOf(component, 0), b = nodeOf(component, 1), value = Number(component.value);
      if (component.type === 'resistor') addAdmittance(a, b, 1 / value, 0);
      else if (component.type === 'capacitor') addAdmittance(a, b, 0, omega * value);
      else if (component.type === 'inductor') addAdmittance(a, b, 0, -1 / (omega * value));
      else if (component.type === 'vsource') {
        const k = rootToNode.size + sourceIndex.get(component.id);
        if (a >= 0) { real[a][k] += 1; real[k][a] += 1; }
        if (b >= 0) { real[b][k] -= 1; real[k][b] -= 1; }
        rhsReal[k] = value;
      } else if (component.type === 'isource') {
        if (a >= 0) rhsReal[a] -= value;
        if (b >= 0) rhsReal[b] += value;
      }
    }
    const solution = solveComplexLinear(real, imaginary, rhsReal, rhsImaginary);
    const toPhasor = (re, im) => {
      if (!Number.isFinite(re) || !Number.isFinite(im)) throw new Error('AC solution is outside the supported numeric range.');
      return {
        real: re,
        imaginary: im,
        magnitude: Math.hypot(re, im),
        phaseDegrees: Math.atan2(im, re) * 180 / Math.PI
      };
    };
    const nodeValue = index => index < 0 ? toPhasor(0, 0) : toPhasor(solution.real[index], solution.imaginary[index]);
    const nodeVoltages = {};
    for (const index of rootToNode.values()) nodeVoltages['N' + (index + 1)] = nodeValue(index);
    nodeVoltages.GND = toPhasor(0, 0);
    const results = {};
    for (const component of components) {
      if (component.type === 'ground') continue;
      const a = component.type === 'opamp' ? nodeOf(component, 2) : nodeOf(component, 0);
      const b = component.type === 'opamp' ? -1 : nodeOf(component, 1);
      const va = nodeValue(a), vb = nodeValue(b);
      const voltage = toPhasor(va.real - vb.real, va.imaginary - vb.imaginary);
      let current;
      if (component.type === 'resistor') current = toPhasor(voltage.real / Number(component.value), voltage.imaginary / Number(component.value));
      else if (component.type === 'capacitor') {
        const susceptance = omega * Number(component.value);
        current = toPhasor(-voltage.imaginary * susceptance, voltage.real * susceptance);
      } else if (component.type === 'inductor') {
        const susceptance = -1 / (omega * Number(component.value));
        current = toPhasor(-voltage.imaginary * susceptance, voltage.real * susceptance);
      } else if (component.type === 'vsource' || component.type === 'opamp') {
        const index = rootToNode.size + sourceIndex.get(component.id);
        current = toPhasor(solution.real[index], solution.imaginary[index]);
      } else current = toPhasor(Number(component.value), 0);
      results[component.id] = { voltage, current };
    }
    return { frequencyHz, nodeVoltages, components: results };
  }

  function solveAcSweep(schematic, options) {
    if (!options || !Number.isFinite(options.startHz) || options.startHz <= 0 ||
        !Number.isFinite(options.stopHz) || options.stopHz <= options.startHz || options.stopHz > 1e9) {
      throw new Error('AC sweep requires 0 < start frequency < stop frequency ≤ 1e9 Hz.');
    }
    if (!Number.isInteger(options.points) || options.points < 2 || options.points > 200) {
      throw new Error('AC sweep needs 2 to 200 logarithmically spaced points.');
    }
    const { components, rootToNode } = buildNodeNetwork(schematic, 'AC sweep');
    const size = rootToNode.size + components.filter(component => component.type === 'vsource' || component.type === 'opamp').length;
    if (!size) throw new Error('Add a source and at least one connected circuit element.');
    if (size * size * size * options.points > 25000000) {
      throw new Error('AC sweep workload exceeds the local browser limit; reduce circuit size or point count.');
    }
    const frequencies = new Float64Array(options.points), nodeVoltages = {}, results = {};
    for (let index = 0; index < options.points; index++) {
      const fraction = index / (options.points - 1);
      const frequency = options.startHz * Math.pow(options.stopHz / options.startHz, fraction);
      if (!Number.isFinite(frequency) || frequency <= 0) throw new Error('AC sweep generated a frequency outside the supported numeric range.');
      frequencies[index] = frequency;
      const point = solveAc(schematic, frequency);
      for (const [name, value] of Object.entries(point.nodeVoltages)) {
        if (!nodeVoltages[name]) nodeVoltages[name] = new Array(options.points);
        nodeVoltages[name][index] = value;
      }
      for (const [id, value] of Object.entries(point.components)) {
        if (!results[id]) results[id] = {
          voltage: new Array(options.points), current: new Array(options.points)
        };
        results[id].voltage[index] = value.voltage;
        results[id].current[index] = value.current;
      }
    }
    return { startHz: options.startHz, stopHz: options.stopHz, points: options.points, frequencies, nodeVoltages, components: results };
  }

  function solveTransient(schematic, options) {
    if (!options || !Number.isFinite(options.stopTime) || options.stopTime <= 0 || options.stopTime > 1e6) {
      throw new Error('Transient stop time must be finite, greater than zero, and at most 1e6 seconds.');
    }
    if (!Number.isInteger(options.steps) || options.steps < 2 || options.steps > 1000) {
      throw new Error('Transient analysis needs 2 to 1000 time steps.');
    }
    const { components, nodeOf, rootToNode } = buildNodeNetwork(schematic, 'transient');
    const sources = components.filter(component => component.type === 'vsource' || component.type === 'opamp');
    const size = rootToNode.size + sources.length;
    if (!size) throw new Error('Add a source and at least one connected circuit element.');
    if (size * size * size * options.steps > 50000000) {
      throw new Error('Transient workload exceeds the local browser limit; reduce the circuit size or time steps.');
    }
    const dt = options.stopTime / options.steps;
    if (!Number.isFinite(dt) || dt <= 0) throw new Error('Transient time step is outside the supported numeric range.');
    const sourceIndex = new Map(sources.map((component, index) => [component.id, index]));
    const capacitorVoltage = new Map(components.filter(component => component.type === 'capacitor').map(component => [component.id, 0]));
    const inductorCurrent = new Map(components.filter(component => component.type === 'inductor').map(component => [component.id, 0]));
    const times = new Float64Array(options.steps);
    const nodeVoltages = {};
    for (const index of rootToNode.values()) nodeVoltages['N' + (index + 1)] = new Float64Array(options.steps);
    nodeVoltages.GND = new Float64Array(options.steps);
    const results = {};
    for (const component of components) {
      if (component.type !== 'ground') results[component.id] = {
        voltage: new Float64Array(options.steps), current: new Float64Array(options.steps)
      };
    }
    const addConductance = (matrix, a, b, conductance) => {
      if (!Number.isFinite(conductance) || conductance <= 0) throw new Error('Transient component conductance is outside the supported numeric range.');
      if (a >= 0) matrix[a][a] += conductance;
      if (b >= 0) matrix[b][b] += conductance;
      if (a >= 0 && b >= 0) {
        matrix[a][b] -= conductance;
        matrix[b][a] -= conductance;
      }
    };
    const addCurrent = (rhs, a, b, current) => {
      if (a >= 0) rhs[a] -= current;
      if (b >= 0) rhs[b] += current;
    };

    for (let step = 0; step < options.steps; step++) {
      const matrix = Array.from({ length: size }, () => new Float64Array(size));
      const rhs = new Float64Array(size);
      const addBranch = (a, b, branch, voltage) => {
        const k = rootToNode.size + branch;
        if (a >= 0) { matrix[a][k] += 1; matrix[k][a] += 1; }
        if (b >= 0) { matrix[b][k] -= 1; matrix[k][b] -= 1; }
        rhs[k] = voltage;
      };
      for (const component of components) {
        if (component.type === 'ground') continue;
        if (component.type === 'opamp') {
          addVcvBranch(matrix, nodeOf(component, 2), nodeOf(component, 0), nodeOf(component, 1),
            sourceIndex.get(component.id), rootToNode.size, Number(component.value));
          continue;
        }
        const a = nodeOf(component, 0), b = nodeOf(component, 1), value = Number(component.value);
        if (component.type === 'resistor') addConductance(matrix, a, b, 1 / value);
        else if (component.type === 'capacitor') {
          const conductance = value / dt;
          addConductance(matrix, a, b, conductance);
          addCurrent(rhs, a, b, -conductance * capacitorVoltage.get(component.id));
        } else if (component.type === 'inductor') {
          const conductance = dt / value;
          addConductance(matrix, a, b, conductance);
          addCurrent(rhs, a, b, inductorCurrent.get(component.id));
        } else if (component.type === 'vsource') addBranch(a, b, sourceIndex.get(component.id), value);
        else if (component.type === 'isource') addCurrent(rhs, a, b, value);
      }
      const solution = solveLinear(matrix, rhs, 'Transient');
      const nodeValue = index => index < 0 ? 0 : solution[index];
      for (const [name, voltage] of Object.entries(nodeVoltages)) {
        if (name === 'GND') voltage[step] = 0;
        else voltage[step] = solution[Number(name.slice(1)) - 1];
      }
      for (const component of components) {
        if (component.type === 'ground') continue;
        const a = component.type === 'opamp' ? nodeOf(component, 2) : nodeOf(component, 0);
        const b = component.type === 'opamp' ? -1 : nodeOf(component, 1);
        const voltage = nodeValue(a) - nodeValue(b);
        let current = 0;
        if (component.type === 'resistor') current = voltage / Number(component.value);
        else if (component.type === 'capacitor') {
          const conductance = Number(component.value) / dt;
          current = conductance * (voltage - capacitorVoltage.get(component.id));
          capacitorVoltage.set(component.id, voltage);
        } else if (component.type === 'inductor') {
          current = inductorCurrent.get(component.id) + dt / Number(component.value) * voltage;
          inductorCurrent.set(component.id, current);
        }         else if (component.type === 'vsource' || component.type === 'opamp') current = solution[rootToNode.size + sourceIndex.get(component.id)];
        else if (component.type === 'isource') current = Number(component.value);
        results[component.id].voltage[step] = voltage;
        results[component.id].current[step] = current;
      }
      times[step] = (step + 1) * dt;
    }
    return {
      stopTime: options.stopTime, steps: options.steps, timeStep: dt,
      integrationMethod: 'backward Euler', initialCapacitorVoltageV: 0, initialInductorCurrentA: 0,
      times, nodeVoltages, components: results
    };
  }

  function solveComplexLinear(real, imaginary, rhsReal, rhsImaginary) {
    const n = rhsReal.length;
    const aReal = real.map(row => Float64Array.from(row));
    const aImaginary = imaginary.map(row => Float64Array.from(row));
    const bReal = Float64Array.from(rhsReal), bImaginary = Float64Array.from(rhsImaginary);
    const scales = aReal.map((row, index) => {
      let largest = 0;
      for (let column = 0; column < n; column++) {
        largest = Math.max(largest, Math.hypot(row[column], aImaginary[index][column]));
      }
      return largest;
    });
    const divide = (ar, ai, br, bi) => {
      if (Math.abs(br) >= Math.abs(bi)) {
        const ratio = bi / br, denominator = br + bi * ratio;
        return [(ar + ai * ratio) / denominator, (ai - ar * ratio) / denominator];
      }
      const ratio = br / bi, denominator = bi + br * ratio;
      return [(ar * ratio + ai) / denominator, (ai * ratio - ar) / denominator];
    };
    for (let column = 0; column < n; column++) {
      let pivot = column, score = 0;
      for (let row = column; row < n; row++) {
        const candidate = scales[row] ? Math.hypot(aReal[row][column], aImaginary[row][column]) / scales[row] : 0;
        if (candidate > score) { score = candidate; pivot = row; }
      }
      if (score < 1e-12) {
        throw new Error('AC circuit is singular or floating. Check that every active node has a path to ground.');
      }
      if (pivot !== column) {
        [aReal[pivot], aReal[column]] = [aReal[column], aReal[pivot]];
        [aImaginary[pivot], aImaginary[column]] = [aImaginary[column], aImaginary[pivot]];
        [bReal[pivot], bReal[column]] = [bReal[column], bReal[pivot]];
        [bImaginary[pivot], bImaginary[column]] = [bImaginary[column], bImaginary[pivot]];
        [scales[pivot], scales[column]] = [scales[column], scales[pivot]];
      }
      for (let row = column + 1; row < n; row++) {
        const [factorReal, factorImaginary] = divide(
          aReal[row][column], aImaginary[row][column],
          aReal[column][column], aImaginary[column][column]
        );
        if (factorReal === 0 && factorImaginary === 0) continue;
        aReal[row][column] = 0;
        aImaginary[row][column] = 0;
        for (let j = column + 1; j < n; j++) {
          const productReal = factorReal * aReal[column][j] - factorImaginary * aImaginary[column][j];
          const productImaginary = factorReal * aImaginary[column][j] + factorImaginary * aReal[column][j];
          aReal[row][j] -= productReal;
          aImaginary[row][j] -= productImaginary;
        }
        const rhsProductReal = factorReal * bReal[column] - factorImaginary * bImaginary[column];
        const rhsProductImaginary = factorReal * bImaginary[column] + factorImaginary * bReal[column];
        bReal[row] -= rhsProductReal;
        bImaginary[row] -= rhsProductImaginary;
      }
    }
    const solutionReal = new Float64Array(n), solutionImaginary = new Float64Array(n);
    for (let row = n - 1; row >= 0; row--) {
      let valueReal = bReal[row], valueImaginary = bImaginary[row];
      for (let column = row + 1; column < n; column++) {
        const productReal = aReal[row][column] * solutionReal[column] - aImaginary[row][column] * solutionImaginary[column];
        const productImaginary = aReal[row][column] * solutionImaginary[column] + aImaginary[row][column] * solutionReal[column];
        valueReal -= productReal;
        valueImaginary -= productImaginary;
      }
      const [realValue, imaginaryValue] = divide(
        valueReal, valueImaginary, aReal[row][row], aImaginary[row][row]
      );
      if (!Number.isFinite(realValue) || !Number.isFinite(imaginaryValue)) {
        throw new Error('AC solution is not finite for this circuit.');
      }
      solutionReal[row] = realValue;
      solutionImaginary[row] = imaginaryValue;
    }
    return { real: solutionReal, imaginary: solutionImaginary };
  }

  function solveLinear(matrix, rhs, analysisName) {
    const n = rhs.length;
    const a = matrix.map((row, i) => {
      const copy = new Float64Array(n + 1);
      copy.set(row);
      copy[n] = rhs[i];
      return copy;
    });
    const scales = a.map(row => {
      let largest = 0;
      for (let j = 0; j < n; j++) largest = Math.max(largest, Math.abs(row[j]));
      return largest;
    });
    for (let col = 0; col < n; col++) {
      let pivot = col, score = 0;
      for (let row = col; row < n; row++) {
        const candidate = scales[row] ? Math.abs(a[row][col]) / scales[row] : 0;
        if (candidate > score) { score = candidate; pivot = row; }
      }
      if (score < 1e-12) {
        throw new Error(analysisName + ' circuit is singular or floating. Check that every active node has a path to ground.');
      }
      if (pivot !== col) {
        [a[pivot], a[col]] = [a[col], a[pivot]];
        [scales[pivot], scales[col]] = [scales[col], scales[pivot]];
      }
      for (let row = col + 1; row < n; row++) {
        const factor = a[row][col] / a[col][col];
        if (!factor) continue;
        a[row][col] = 0;
        for (let j = col + 1; j <= n; j++) a[row][j] -= factor * a[col][j];
      }
    }
    const x = new Float64Array(n);
    for (let row = n - 1; row >= 0; row--) {
      let value = a[row][n];
      for (let col = row + 1; col < n; col++) value -= a[row][col] * x[col];
      x[row] = value / a[row][row];
      if (!Number.isFinite(x[row])) throw new Error(analysisName + ' solution is not finite for this circuit.');
    }
    return x;
  }

  return { solveDc, solveAc, solveAcSweep, solveTransient, validateSchematic };
});
