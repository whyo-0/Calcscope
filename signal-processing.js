(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeSignal = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const MAX_FFT_SIZE = 1 << 20;
  const MAX_DIRECT_MULTIPLIES = 10_000_000;
  const TAU = 2 * Math.PI;

  function validateLength(length) {
    if (length < 2 || length > MAX_FFT_SIZE || (length & (length - 1)) !== 0) {
      throw new Error('FFT length must be a power of two from 2 to ' + MAX_FFT_SIZE + '.');
    }
  }

  function transform(realInput, imaginaryInput, inverse) {
    const n = realInput.length;
    validateLength(n);
    if (imaginaryInput.length !== n) throw new Error('Complex FFT arrays must have the same length.');
    const real = Float64Array.from(realInput), imaginary = Float64Array.from(imaginaryInput);
    for (let i = 0, j = 0; i < n; i++) {
      if (i < j) {
        [real[i], real[j]] = [real[j], real[i]];
        [imaginary[i], imaginary[j]] = [imaginary[j], imaginary[i]];
      }
      let bit = n >> 1;
      while (j & bit) { j ^= bit; bit >>= 1; }
      j ^= bit;
    }
    for (let size = 2; size <= n; size *= 2) {
      const half = size >> 1, direction = (inverse ? TAU : -TAU) / size;
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < half; k++) {
          const a = start + k, b = a + half, angle = direction * k;
          const wr = Math.cos(angle), wi = Math.sin(angle);
          const tr = wr * real[b] - wi * imaginary[b];
          const ti = wr * imaginary[b] + wi * real[b];
          const ar = real[a], ai = imaginary[a];
          real[a] = ar + tr; imaginary[a] = ai + ti;
          real[b] = ar - tr; imaginary[b] = ai - ti;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { real[i] /= n; imaginary[i] /= n; }
    return { real, imaginary };
  }

  function fft(samples) {
    const values = Array.from(samples || []);
    if (values.some(value => !Number.isFinite(value))) throw new Error('FFT samples must be finite.');
    return transform(values, new Float64Array(values.length), false);
  }

  function ifft(spectrum) {
    if (!spectrum || !spectrum.real || !spectrum.imaginary) {
      throw new Error('Inverse FFT requires real and imaginary spectrum arrays.');
    }
    const real = Array.from(spectrum.real), imaginary = Array.from(spectrum.imaginary);
    if (real.some(value => !Number.isFinite(value)) || imaginary.some(value => !Number.isFinite(value))) {
      throw new Error('Inverse FFT spectrum values must be finite.');
    }
    return transform(real, imaginary, true);
  }

  function fftSpectrum(samples, windowName) {
    const values = Array.from(samples || []), n = values.length;
    validateLength(n);
    const window = windowName || 'hann';
    if (window !== 'hann' && window !== 'rect') throw new Error('Select a Hann or rectangular FFT window.');
    const weighted = new Float64Array(n);
    let weight = 0;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(values[i])) throw new Error('FFT samples must be finite.');
      const w = window === 'hann' ? .5 - .5 * Math.cos(TAU * i / (n - 1)) : 1;
      weighted[i] = values[i] * w;
      weight += w;
    }
    if (!(weight > 0)) throw new Error('FFT window has no normalization weight for this sample length.');
    const spectrum = fft(weighted), amplitudes = new Float64Array(n / 2 + 1);
    for (let k = 0; k <= n / 2; k++) {
      amplitudes[k] = Math.hypot(spectrum.real[k], spectrum.imaginary[k]) *
        (k === 0 || k === n / 2 ? 1 : 2) / weight;
    }
    return amplitudes;
  }

  function validateSignal(values, name) {
    const signal = Array.from(values || []);
    if (!signal.length || signal.some(value => !Number.isFinite(value))) {
      throw new Error(name + ' must contain finite samples.');
    }
    return signal;
  }

  function convolve(signal, kernel) {
    const x = validateSignal(signal, 'Convolution signal'), h = validateSignal(kernel, 'Convolution kernel');
    if (x.length * h.length > MAX_DIRECT_MULTIPLIES) {
      throw new Error('Direct convolution exceeds the supported operation limit.');
    }
    const output = new Float64Array(x.length + h.length - 1);
    for (let i = 0; i < x.length; i++) {
      for (let j = 0; j < h.length; j++) output[i + j] += x[i] * h[j];
    }
    return output;
  }

  function correlate(signal, reference) {
    const x = validateSignal(signal, 'Correlation signal'), y = validateSignal(reference, 'Correlation reference');
    if (x.length * y.length > MAX_DIRECT_MULTIPLIES) {
      throw new Error('Direct correlation exceeds the supported operation limit.');
    }
    const values = new Float64Array(x.length + y.length - 1);
    const lags = new Int32Array(values.length);
    // Full correlation uses lags -(y.length - 1) through x.length - 1.
    for (let lag = 1 - y.length; lag < x.length; lag++) {
      let sum = 0;
      for (let i = 0; i < x.length; i++) {
        const j = i - lag;
        if (j >= 0 && j < y.length) sum += x[i] * y[j];
      }
      const index = lag + y.length - 1;
      values[index] = sum;
      lags[index] = lag;
    }
    return { values, lags };
  }

  return { fft, ifft, fftSpectrum, convolve, correlate };
});
