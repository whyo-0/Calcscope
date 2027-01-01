(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeLaplace = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  function transform(fn, options) {
    if (typeof fn !== 'function') throw new Error('Provide a time-domain function.');
    const { timeMax, sMin, sMax, timeSamples, sPoints } = options || {};
    if (!Number.isFinite(timeMax) || timeMax <= 0 || timeMax > 100) {
      throw new Error('Time interval must be greater than zero and at most 100 seconds.');
    }
    if (!Number.isFinite(sMin) || !Number.isFinite(sMax) || sMin < 0 || sMin >= sMax || sMax > 100) {
      throw new Error('Choose a nonnegative real s range with s minimum less than maximum and s maximum at most 100.');
    }
    if (!Number.isInteger(timeSamples) || timeSamples < 20 || timeSamples > 2000 ||
        !Number.isInteger(sPoints) || sPoints < 10 || sPoints > 1000 ||
        timeSamples * sPoints > 1000000) {
      throw new Error('Choose 20–2000 time samples and 10–1000 s points, with at most 1,000,000 sample operations.');
    }
    const timeStep = timeMax / timeSamples, signal = new Float64Array(timeSamples + 1);
    for (let i = 0; i <= timeSamples; i++) {
      signal[i] = fn(i * timeStep);
      if (!Number.isFinite(signal[i])) throw new Error('The time-domain function must remain finite over the selected interval.');
    }
    const s = new Float64Array(sPoints), values = new Float64Array(sPoints);
    for (let j = 0; j < sPoints; j++) {
      const sigma = sMin + (sMax - sMin) * j / (sPoints - 1);
      const first = signal[0];
      let integral = first * .5;
      for (let i = 1; i <= timeSamples; i++) {
        const current = signal[i] * Math.exp(-sigma * i * timeStep);
        if (!Number.isFinite(current)) throw new Error('Transform values exceeded the numeric range.');
        integral += i === timeSamples ? current * .5 : current;
      }
      s[j] = sigma;
      values[j] = integral * timeStep;
      if (!Number.isFinite(values[j])) throw new Error('Transform values exceeded the numeric range.');
    }
    return { s, values, timeMax, sMin, sMax, timeSamples, sPoints, timeStep };
  }

  return { transform };
});
