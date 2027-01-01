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

  function windowCoefficient(name, index, length) {
    if (name === 'rect') return 1;
    const angle = TAU * index / (length - 1);
    if (name === 'hann') return .5 - .5 * Math.cos(angle);
    if (name === 'hamming') return .54 - .46 * Math.cos(angle);
    if (name === 'blackman') return .42 - .5 * Math.cos(angle) + .08 * Math.cos(2 * angle);
    throw new Error('Select a Hann, Hamming, Blackman, or rectangular window.');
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
    if (!['hann', 'hamming', 'blackman', 'rect'].includes(window)) throw new Error('Select a Hann, Hamming, Blackman, or rectangular FFT window.');
    const weighted = new Float64Array(n);
    let weight = 0;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(values[i])) throw new Error('FFT samples must be finite.');
      const w = windowCoefficient(window, i, n);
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

  function frequencyResponse(coefficients, mode = 'fir', points = 256) {
    const values = Array.from(coefficients || []);
    if (!values.length || values.length > 63 || values.some(value => !Number.isFinite(value) || Math.abs(value) > 10)) {
      throw new Error('Frequency-response coefficients must contain 1 to 63 finite values with magnitude at most 10.');
    }
    if (mode !== 'fir' && mode !== 'ema') throw new Error('Frequency response supports FIR or EMA filters.');
    if (mode === 'ema' && (values.length !== 1 || values[0] <= 0 || values[0] > 1)) {
      throw new Error('EMA frequency response requires one alpha coefficient from 0 to 1.');
    }
    if (!Number.isInteger(points) || points < 16 || points > 2048) {
      throw new Error('Frequency-response points must be an integer from 16 to 2048.');
    }
    const frequency = new Float64Array(points), magnitude = new Float64Array(points), phaseDegrees = new Float64Array(points);
    for (let i = 0; i < points; i++) {
      const normalized = i / (points - 1), omega = Math.PI * normalized;
      let real = 0, imaginary = 0;
      if (mode === 'ema') {
        const alpha = values[0], pole = 1 - alpha;
        real = alpha / Math.hypot(1 - pole * Math.cos(omega), pole * Math.sin(omega));
        imaginary = 0;
        phaseDegrees[i] = -Math.atan2(pole * Math.sin(omega), 1 - pole * Math.cos(omega)) * 180 / Math.PI;
      } else {
        for (let tap = 0; tap < values.length; tap++) {
          real += values[tap] * Math.cos(omega * tap);
          imaginary -= values[tap] * Math.sin(omega * tap);
        }
        phaseDegrees[i] = Math.atan2(imaginary, real) * 180 / Math.PI;
      }
      frequency[i] = normalized;
      magnitude[i] = Math.hypot(real, imaginary);
    }
    return { frequency, magnitude, phaseDegrees };
  }

  function designFirLowpass(options) {
    const { cutoffNyquist, taps, window = 'hamming' } = options || {};
    if (!Number.isFinite(cutoffNyquist) || cutoffNyquist <= 0 || cutoffNyquist >= 1) {
      throw new Error('Low-pass cutoff must be a fraction strictly between 0 and 1 of Nyquist.');
    }
    if (!Number.isInteger(taps) || taps < 3 || taps > 63 || taps % 2 === 0) {
      throw new Error('Windowed FIR tap count must be an odd integer from 3 to 63.');
    }
    if (!['rect', 'hann', 'hamming', 'blackman'].includes(window)) {
      throw new Error('Select a rectangular, Hann, Hamming, or Blackman FIR window.');
    }
    const normalizedCutoff = cutoffNyquist / 2, center = (taps - 1) / 2, coefficients = new Float64Array(taps);
    for (let i = 0; i < taps; i++) {
      const offset = i - center;
      const ideal = offset === 0 ? 2 * normalizedCutoff : Math.sin(TAU * normalizedCutoff * offset) / (Math.PI * offset);
      coefficients[i] = ideal * windowCoefficient(window, i, taps);
    }
    const sum = coefficients.reduce((total, value) => total + value, 0);
    if (!Number.isFinite(sum) || Math.abs(sum) < 1e-12) throw new Error('FIR design has an invalid DC normalization.');
    for (let i = 0; i < taps; i++) coefficients[i] /= sum;
    return coefficients;
  }

  function modulateTone(options) {
    const { mode, carrierFrequency, messageFrequency, sampleRate, modulationIndex, samples = 512, amplitude = 1 } = options || {};
    if (mode !== 'am' && mode !== 'fm') throw new Error('Choose amplitude or frequency modulation.');
    if (!Number.isFinite(carrierFrequency) || carrierFrequency <= 0 ||
        !Number.isFinite(messageFrequency) || messageFrequency <= 0 ||
        !Number.isFinite(sampleRate) || sampleRate <= 0 ||
        !Number.isInteger(samples) || samples < 32 || samples > 4096 ||
        !Number.isFinite(amplitude) || amplitude <= 0 || amplitude > 100) {
      throw new Error('Modulator frequencies, sample rate, frame length, and amplitude must be finite and positive within supported bounds.');
    }
    if (!Number.isFinite(modulationIndex) ||
        (mode === 'am' && (modulationIndex < 0 || modulationIndex > 1)) ||
        (mode === 'fm' && (modulationIndex <= 0 || modulationIndex > 10))) {
      throw new Error(mode === 'am'
        ? 'AM modulation depth must be from 0 to 1.'
        : 'FM modulation index must be greater than zero and at most 10.');
    }
    const peakDeviation = mode === 'fm' ? modulationIndex * messageFrequency : 0;
    const sidebandOffset = mode === 'fm' ? (modulationIndex + 1) * messageFrequency : messageFrequency;
    const occupiedBandwidth = 2 * sidebandOffset;
    const highestFrequency = carrierFrequency + sidebandOffset;
    const lowestFrequency = carrierFrequency - sidebandOffset;
    if (lowestFrequency <= 0 || highestFrequency >= sampleRate / 2) {
      throw new Error('Carrier and modulation sidebands must stay positive and below the Nyquist frequency.');
    }
    const time = new Float64Array(samples), message = new Float64Array(samples);
    const carrier = new Float64Array(samples), modulated = new Float64Array(samples);
    for (let i = 0; i < samples; i++) {
      const t = i / sampleRate, messagePhase = TAU * messageFrequency * t, carrierPhase = TAU * carrierFrequency * t;
      time[i] = t;
      message[i] = Math.sin(messagePhase);
      carrier[i] = amplitude * Math.sin(carrierPhase);
      modulated[i] = mode === 'am'
        ? amplitude * (1 + modulationIndex * message[i]) * Math.sin(carrierPhase)
        : amplitude * Math.sin(carrierPhase + modulationIndex * message[i]);
    }
    return { mode, time, message, carrier, modulated, carrierFrequency, messageFrequency, sampleRate, modulationIndex, peakDeviation, occupiedBandwidth, highestFrequency };
  }

  return { fft, ifft, fftSpectrum, convolve, correlate, frequencyResponse, designFirLowpass, modulateTone };
});
