(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeCircuit = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const TYPES = new Set(['resistor', 'capacitor', 'inductor', 'vsource', 'isource', 'ground', 'reference']);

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
      const count = component.type === 'ground' ? 1 : component.type === 'reference' ? component.referencePinCount : 2;
      if (component.type === 'reference' && (!Number.isInteger(count) || count < 1 || count > 12)) {
        throw new Error((component.label || 'Reference block') + ' needs 1–12 generic terminals.');
      }
      pins.set(component.id, count);
      if (component.type !== 'ground' && component.type !== 'reference') {
        const value = Number(component.value);
        if (!Number.isFinite(value)) throw new Error((component.label || component.type) + ' needs a finite value.');
        if (['resistor', 'capacitor', 'inductor'].includes(component.type) && value <= 0) {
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

  function solveDc(schematic) {
    const { components, byId, pins } = validateSchematic(schematic);
    const reference = components.find(component => component.type === 'reference');
    if (reference) {
      throw new Error((reference.label || reference.catalogFamily || 'Catalog reference block') +
        ' is reference-only and has no DC simulation model. Replace it with supported ideal parts before running analysis.');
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
      const count = component.type === 'ground' ? 1 : 2;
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

    const branches = components.filter(component => component.type === 'vsource' || component.type === 'inductor');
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

    const solution = solveLinear(matrix, rhs);
    const nodeVoltages = {};
    for (const [root, index] of rootToNode) nodeVoltages['N' + (index + 1)] = solution[index];
    nodeVoltages.GND = 0;
    const results = {};
    for (const component of components) {
      if (component.type === 'ground') continue;
      const a = nodeOf(component, 0), b = nodeOf(component, 1);
      const va = a < 0 ? 0 : solution[a], vb = b < 0 ? 0 : solution[b];
      const voltage = va - vb;
      let current = 0;
      if (component.type === 'resistor') current = voltage / Number(component.value);
      else if (component.type === 'vsource' || component.type === 'inductor') {
        current = solution[rootToNode.size + branchIndex.get(component.id)];
      } else if (component.type === 'isource') current = Number(component.value);
      results[component.id] = { voltage, current, power: voltage * current, nodePlus: va, nodeMinus: vb };
    }
    const kclSums = new Float64Array(rootToNode.size);
    let groundKclSum = 0;
    for (const component of components) {
      if (component.type === 'ground') continue;
      const a = nodeOf(component, 0), b = nodeOf(component, 1), current = results[component.id].current;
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

  function solveLinear(matrix, rhs) {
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
        throw new Error('DC circuit is singular or floating. Check that every active node has a DC path to ground.');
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
      if (!Number.isFinite(x[row])) throw new Error('DC solution is not finite for this circuit.');
    }
    return x;
  }

  return { solveDc, validateSchematic };
});
