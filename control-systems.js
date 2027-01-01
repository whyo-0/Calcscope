(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeControl = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  function validate(options) {
    if (!options || !['first', 'second'].includes(options.order)) {
      throw new Error('Choose a first- or second-order transfer-function model.');
    }
    if (!Number.isFinite(options.gain) || options.gain < 0.01 || options.gain > 100) {
      throw new Error('Open-loop gain must be from 0.01 to 100.');
    }
    if (options.order === 'first' &&
        (!Number.isFinite(options.timeConstant) || options.timeConstant < 0.001 || options.timeConstant > 1000)) {
      throw new Error('Time constant must be from 0.001 to 1000 seconds.');
    }
    if (options.order === 'second' &&
        (!Number.isFinite(options.damping) || options.damping < 0.01 || options.damping > 5 ||
         !Number.isFinite(options.naturalFrequency) || options.naturalFrequency < 0.01 || options.naturalFrequency > 10000)) {
      throw new Error('Second-order damping must be 0.01–5 and natural frequency 0.01–10000 rad/s.');
    }
    if (!Number.isFinite(options.stopTime) || options.stopTime <= 0 || options.stopTime > 1000) {
      throw new Error('Response duration must be greater than zero and at most 1000 seconds.');
    }
    if (!Number.isInteger(options.samples) || options.samples < 20 || options.samples > 1000) {
      throw new Error('Response sample count must be an integer from 20 to 1000.');
    }
    if (!Number.isFinite(options.startHz) || options.startHz <= 0 ||
        !Number.isFinite(options.stopHz) || options.stopHz <= options.startHz || options.stopHz > 1e9) {
      throw new Error('Bode sweep requires 0 < start frequency < stop frequency ≤ 1e9 Hz.');
    }
    if (!Number.isInteger(options.frequencyPoints) || options.frequencyPoints < 10 || options.frequencyPoints > 200) {
      throw new Error('Bode sweep needs 10 to 200 logarithmically spaced points.');
    }
    if (typeof options.unityFeedback !== 'boolean') {
      throw new Error('Feedback selection must be true or false.');
    }
  }

  function analyze(options) {
    validate(options);
    let numerator, denominator, openLoopDenominator, poles;
    if (options.order === 'first') {
      const tau = options.timeConstant;
      numerator = [options.gain];
      openLoopDenominator = [tau, 1];
      denominator = [tau, options.unityFeedback ? 1 + options.gain : 1];
      poles = [{ real: -denominator[1] / denominator[0], imaginary: 0 }];
    } else {
      const wn = options.naturalFrequency, zeta = options.damping;
      numerator = [options.gain * wn * wn];
      openLoopDenominator = [1, 2 * zeta * wn, wn * wn];
      denominator = [1, 2 * zeta * wn, wn * wn * (options.unityFeedback ? 1 + options.gain : 1)];
      const discriminant = denominator[1] * denominator[1] - 4 * denominator[0] * denominator[2];
      if (discriminant >= 0) {
        const root = Math.sqrt(discriminant);
        poles = [
          { real: (-denominator[1] + root) / (2 * denominator[0]), imaginary: 0 },
          { real: (-denominator[1] - root) / (2 * denominator[0]), imaginary: 0 }
        ];
      } else {
        poles = [
          { real: -denominator[1] / (2 * denominator[0]), imaginary: Math.sqrt(-discriminant) / (2 * denominator[0]) },
          { real: -denominator[1] / (2 * denominator[0]), imaginary: -Math.sqrt(-discriminant) / (2 * denominator[0]) }
        ];
      }
    }

    const dt = options.stopTime / (options.samples - 1);
    const fastestPole = Math.max(...poles.map(pole => Math.hypot(pole.real, pole.imaginary)));
    if (dt * fastestPole > 2.5) {
      throw new Error('Time step is too large for the selected poles; increase samples or response duration resolution.');
    }
    const step = new Float64Array(options.samples), impulse = new Float64Array(options.samples);
    let stateStep = options.order === 'first' ? [0] : [0, 0];
    let stateImpulse = options.order === 'first'
      ? [numerator[0] / denominator[0]]
      : [0, numerator[0] / denominator[0]];
    const derivative = (state, input) => {
      if (options.order === 'first') {
        return [(numerator[0] * input - denominator[1] * state[0]) / denominator[0]];
      }
      return [
        state[1],
        (numerator[0] * input - denominator[1] * state[1] - denominator[2] * state[0]) / denominator[0]
      ];
    };
    const advance = (state, input) => {
      const k1 = derivative(state, input);
      const k2 = derivative(state.map((value, index) => value + dt * k1[index] / 2), input);
      const k3 = derivative(state.map((value, index) => value + dt * k2[index] / 2), input);
      const k4 = derivative(state.map((value, index) => value + dt * k3[index]), input);
      return state.map((value, index) => value + dt * (k1[index] + 2 * k2[index] + 2 * k3[index] + k4[index]) / 6);
    };
    for (let index = 0; index < options.samples; index++) {
      step[index] = stateStep[0];
      impulse[index] = stateImpulse[0];
      if (index < options.samples - 1) {
        stateStep = advance(stateStep, 1);
        stateImpulse = advance(stateImpulse, 0);
        if (stateStep.concat(stateImpulse).some(value => !Number.isFinite(value))) {
          throw new Error('Time response exceeded the numeric range; adjust the model or sampling controls.');
        }
      }
    }

    const frequencies = new Float64Array(options.frequencyPoints);
    const magnitude = new Float64Array(options.frequencyPoints), phaseDegrees = new Float64Array(options.frequencyPoints);
    const loopMagnitudeDb = new Float64Array(options.frequencyPoints), loopPhaseDegrees = new Float64Array(options.frequencyPoints);
    const loopNumerator = options.order === 'first'
      ? options.gain
      : options.gain * options.naturalFrequency * options.naturalFrequency;
    for (let index = 0; index < options.frequencyPoints; index++) {
      const fraction = index / (options.frequencyPoints - 1);
      const frequency = options.startHz * Math.pow(options.stopHz / options.startHz, fraction);
      frequencies[index] = frequency;
      const omega = 2 * Math.PI * frequency;
      const response = evaluateTransfer(numerator[0], denominator, omega);
      magnitude[index] = response.magnitude;
      phaseDegrees[index] = response.phaseDegrees;
      const loopResponse = evaluateTransfer(loopNumerator, openLoopDenominator, omega);
      loopMagnitudeDb[index] = 20 * Math.log10(Math.max(loopResponse.magnitude, 1e-15));
      loopPhaseDegrees[index] = loopResponse.phaseDegrees;
    }
    const gainCrossover = findGainCrossover(frequencies, loopMagnitudeDb, loopPhaseDegrees);
    const dcGain = numerator[0] / denominator[denominator.length - 1];
    return {
      order: options.order, unityFeedback: options.unityFeedback, numerator, denominator,
      poles, stable: poles.every(pole => pole.real < 0), dcGain, stopTime: options.stopTime, dt,
      times: Float64Array.from({ length: options.samples }, (_, index) => index * dt),
      step, impulse, frequencies, magnitude, phaseDegrees, loopMagnitudeDb, loopPhaseDegrees,
      gainCrossoverHz: gainCrossover ? gainCrossover.frequencyHz : null,
      phaseMarginDegrees: gainCrossover ? 180 + gainCrossover.phaseDegrees : null,
      gainMarginDb: Infinity
    };
  }

  function evaluateTransfer(numerator, denominator, omega) {
    let real, imaginary;
    if (denominator.length === 2) {
      real = denominator[1];
      imaginary = denominator[0] * omega;
    } else {
      real = denominator[2] - denominator[0] * omega * omega;
      imaginary = denominator[1] * omega;
    }
    return {
      magnitude: numerator / Math.hypot(real, imaginary),
      phaseDegrees: -Math.atan2(imaginary, real) * 180 / Math.PI
    };
  }

  function findGainCrossover(frequencies, magnitudeDb, phaseDegrees) {
    for (let index = 1; index < frequencies.length; index++) {
      const before = magnitudeDb[index - 1], after = magnitudeDb[index];
      if (before >= 0 && after <= 0) {
        const fraction = before === after ? 0 : before / (before - after);
        const frequencyHz = Math.exp(Math.log(frequencies[index - 1]) +
          fraction * (Math.log(frequencies[index]) - Math.log(frequencies[index - 1])));
        return {
          frequencyHz,
          phaseDegrees: phaseDegrees[index - 1] + fraction * (phaseDegrees[index] - phaseDegrees[index - 1])
        };
      }
    }
    return null;
  }

  return { analyze };
});
