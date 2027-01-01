(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeODE = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  function validate(options) {
    if (!options || !['exponential', 'logistic', 'oscillator'].includes(options.model)) {
      throw new Error('Choose an exponential, logistic, or harmonic-oscillator equation.');
    }
    if (!['euler', 'midpoint', 'rk4'].includes(options.method)) {
      throw new Error('Choose Euler, midpoint, or RK4 integration.');
    }
    if (!Number.isFinite(options.initialValue) || Math.abs(options.initialValue) > 1000000) {
      throw new Error('Initial value must be finite and bounded.');
    }
    if (!Number.isFinite(options.duration) || options.duration <= 0 || options.duration > 1000) {
      throw new Error('Duration must be greater than zero and at most 1000.');
    }
    if (!Number.isInteger(options.steps) || options.steps < 10 || options.steps > 2000) {
      throw new Error('Step count must be an integer from 10 to 2000.');
    }
    if (options.model === 'exponential' || options.model === 'logistic') {
      if (!Number.isFinite(options.rate) || Math.abs(options.rate) > 20) {
        throw new Error('Growth/decay rate must be from −20 to 20 per second.');
      }
    }
    if (options.model === 'logistic' &&
        (!Number.isFinite(options.capacity) || options.capacity <= 0 || options.capacity > 1000000 ||
         options.initialValue <= 0 || options.initialValue > options.capacity * 10)) {
      throw new Error('Logistic capacity must be positive and initial population must be above zero and bounded.');
    }
    if (options.model === 'oscillator' &&
        (!Number.isFinite(options.initialVelocity) || Math.abs(options.initialVelocity) > 1000000 ||
         !Number.isFinite(options.angularFrequency) || options.angularFrequency <= 0 || options.angularFrequency > 1000)) {
      throw new Error('Oscillator velocity must be finite and angular frequency must be from 0 to 1000 rad/s.');
    }
  }

  function solve(options) {
    validate(options);
    const stepSize = options.duration / options.steps;
    const derivative = options.model === 'exponential'
      ? state => [options.rate * state[0]]
      : options.model === 'logistic'
        ? state => [options.rate * state[0] * (1 - state[0] / options.capacity)]
        : state => [state[1], -options.angularFrequency * options.angularFrequency * state[0]];
    const advance = state => {
      if (options.method === 'euler') {
        const slope = derivative(state);
        return state.map((value, index) => value + stepSize * slope[index]);
      }
      const add = (stateValue, slope, scale) => stateValue.map((value, index) => value + stepSize * scale * slope[index]);
      const k1 = derivative(state);
      if (options.method === 'midpoint') return add(state, derivative(add(state, k1, .5)), 1);
      const k2 = derivative(add(state, k1, .5));
      const k3 = derivative(add(state, k2, .5));
      const k4 = derivative(add(state, k3, 1));
      return state.map((value, index) => value + stepSize *
        (k1[index] + 2 * k2[index] + 2 * k3[index] + k4[index]) / 6);
    };
    const state = options.model === 'oscillator'
      ? [options.initialValue, options.initialVelocity]
      : [options.initialValue];
    const time = new Float64Array(options.steps + 1), value = new Float64Array(options.steps + 1);
    const exact = new Float64Array(options.steps + 1), velocity = options.model === 'oscillator'
      ? new Float64Array(options.steps + 1) : null;
    for (let index = 0; index <= options.steps; index++) {
      const t = index * stepSize;
      time[index] = t;
      value[index] = state[0];
      if (velocity) velocity[index] = state[1];
      if (options.model === 'exponential') {
        exact[index] = options.initialValue * Math.exp(options.rate * t);
      } else if (options.model === 'logistic') {
        const denominator = 1 + (options.capacity / options.initialValue - 1) * Math.exp(-options.rate * t);
        exact[index] = options.capacity / denominator;
      } else {
        const phase = options.angularFrequency * t;
        exact[index] = options.initialValue * Math.cos(phase) +
          options.initialVelocity / options.angularFrequency * Math.sin(phase);
      }
      if (index < options.steps) {
        const next = advance(state);
        if (next.some(component => !Number.isFinite(component))) {
          throw new Error('Integration diverged; reduce the step size or choose a less stiff example.');
        }
        for (let component = 0; component < state.length; component++) state[component] = next[component];
      }
    }
    let squaredError = 0, maximumError = 0;
    for (let index = 0; index < value.length; index++) {
      const error = Math.abs(value[index] - exact[index]);
      if (!Number.isFinite(exact[index]) || !Number.isFinite(error)) {
        throw new Error('Analytical reference exceeded the numeric range for this duration.');
      }
      squaredError += error * error;
      if (!Number.isFinite(squaredError)) throw new Error('Error metrics exceeded the numeric range for this duration.');
      maximumError = Math.max(maximumError, error);
    }
    return {
      model: options.model, method: options.method, stepSize, time, value, exact, velocity,
      rmse: Math.sqrt(squaredError / value.length), maximumError
    };
  }

  return { solve };
});
