(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeML = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const CLASS_NAMES = ['Sine', 'Square', 'Triangle'];
  const FEATURE_COUNT = 24;

  function randomSource(seed) {
    let state = (seed >>> 0) || 1;
    return function () {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  function gaussian(random) {
    const u = Math.max(random(), Number.EPSILON), v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function validate(options) {
    if (!options || !['classification', 'regression', 'anomaly'].includes(options.task)) {
      throw new Error('Choose waveform classification, engineering regression or anomaly detection.');
    }
    if (!Number.isInteger(options.samples) || options.samples < 30 || options.samples > 600) {
      throw new Error('Dataset size must be an integer from 30 to 600 samples.');
    }
    if (options.task === 'anomaly') {
      if (!Number.isFinite(options.threshold) || options.threshold < 5 || options.threshold > 500) {
        throw new Error('Anomaly threshold must be from 5 to 500 squared standard deviations.');
      }
      return;
    }
    if (!Number.isInteger(options.epochs) || options.epochs < 1 || options.epochs > 200) {
      throw new Error('Epoch count must be an integer from 1 to 200.');
    }
    if (!Number.isFinite(options.learningRate) || options.learningRate <= 0 || options.learningRate > 0.2) {
      throw new Error('Learning rate must be greater than 0 and at most 0.2.');
    }
    if (!Number.isInteger(options.hiddenUnits) || options.hiddenUnits < 2 || options.hiddenUnits > 16) {
      throw new Error('Hidden-unit count must be an integer from 2 to 16.');
    }
    const inputCount = options.task === 'classification' ? FEATURE_COUNT : 1;
    const outputCount = options.task === 'classification' ? CLASS_NAMES.length : 1;
    if (options.samples * options.epochs * options.hiddenUnits * (inputCount + outputCount) > 50000000) {
      throw new Error('Training workload exceeds the local browser limit; reduce samples, epochs or hidden units.');
    }
  }

  function generate(options, random) {
    const samples = [];
    if (options.task === 'anomaly') {
      for (let i = 0; i < options.samples; i++) {
        const label = i % 5 === 0 ? 1 : 0;
        const amplitude = 0.85 + random() * 0.3;
        const offset = (random() - 0.5) * 0.12;
        const x = Array.from({ length: FEATURE_COUNT }, (_, j) => amplitude * Math.sin(2 * Math.PI * j / FEATURE_COUNT) + offset + gaussian(random) * 0.04);
        if (label) {
          const index = Math.floor(random() * FEATURE_COUNT);
          x[index] += (random() < 0.5 ? -1 : 1) * (1.8 + random() * 0.8);
        }
        samples.push({ x, y: label });
      }
    } else if (options.task === 'classification') {
      for (let i = 0; i < options.samples; i++) {
        const label = i % CLASS_NAMES.length;
        const amplitude = 0.7 + random() * 0.6;
        const offset = (random() - 0.5) * 0.25;
        const phase = (random() - 0.5) * 0.12;
        const noise = 0.06 + random() * 0.05;
        const x = Array.from({ length: FEATURE_COUNT }, (_, j) => {
          const angle = 2 * Math.PI * (j / FEATURE_COUNT + phase);
          const sine = Math.sin(angle);
          const value = label === 0 ? sine : label === 1 ? (sine >= 0 ? 1 : -1) : (2 / Math.PI) * Math.asin(sine);
          return amplitude * value + offset + gaussian(random) * noise;
        });
        samples.push({ x, y: label });
      }
    } else {
      for (let i = 0; i < options.samples; i++) {
        const x = random() * 2 - 1;
        samples.push({ x: [x], y: 1.8 * x + 0.35 + gaussian(random) * 0.08 });
      }
    }
    for (let i = samples.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [samples[i], samples[j]] = [samples[j], samples[i]];
    }
    const split = Math.max(1, Math.min(samples.length - 1, Math.floor(samples.length * 0.8)));
    return { train: samples.slice(0, split), validation: samples.slice(split) };
  }

  function initialize(rows, cols, random) {
    const limit = Math.sqrt(6 / (rows + cols));
    return Array.from({ length: rows }, () => Array.from({ length: cols }, () => (random() * 2 - 1) * limit));
  }

  function train(options) {
    validate(options);
    const random = randomSource(Number.isInteger(options.seed) ? options.seed : 42);
    const data = generate(options, random);
    if (options.task === 'anomaly') {
      const normal = data.train.filter(sample => sample.y === 0);
      if (normal.length < 2) throw new Error('Not enough normal training samples to fit the detector.');
      const means = Array.from({ length: FEATURE_COUNT }, (_, i) => normal.reduce((sum, sample) => sum + sample.x[i], 0) / normal.length);
      const deviations = Array.from({ length: FEATURE_COUNT }, (_, i) => {
        const variance = normal.reduce((sum, sample) => sum + Math.pow(sample.x[i] - means[i], 2), 0) / (normal.length - 1);
        return Math.max(Math.sqrt(variance), 0.03);
      });
      const scores = data.validation.map(sample => sample.x.reduce((sum, value, i) => sum + Math.pow((value - means[i]) / deviations[i], 2), 0));
      const labels = data.validation.map(sample => sample.y);
      const predictions = scores.map(score => score > options.threshold ? 1 : 0);
      const confusion = [[0, 0], [0, 0]];
      predictions.forEach((prediction, i) => confusion[labels[i]][prediction]++);
      const correct = predictions.filter((prediction, i) => prediction === labels[i]).length;
      const counts = [0, 0];
      data.train.forEach(sample => counts[sample.y]++);
      const tp = confusion[1][1], fp = confusion[0][1], fn = confusion[1][0];
      const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0;
      return {
        task: options.task, inputCount: FEATURE_COUNT, outputCount: 2,
        trainCount: data.train.length, validationCount: data.validation.length,
        scores, labels, predictions, confusion, threshold: options.threshold,
        accuracy: correct / labels.length, precision, recall,
        f1: precision + recall ? 2 * precision * recall / (precision + recall) : 0,
        baselineAccuracy: Math.max(...counts) / data.train.length,
        classNames: ['Normal', 'Anomaly']
      };
    }
    const inputCount = data.train[0].x.length;
    const outputCount = options.task === 'classification' ? CLASS_NAMES.length : 1;
    let w1 = initialize(options.hiddenUnits, inputCount, random);
    let b1 = new Array(options.hiddenUnits).fill(0);
    let w2 = initialize(outputCount, options.hiddenUnits, random);
    let b2 = new Array(outputCount).fill(0);

    function forward(x) {
      const hidden = w1.map((weights, j) => Math.tanh(weights.reduce((sum, weight, i) => sum + weight * x[i], b1[j])));
      const logits = w2.map((weights, k) => weights.reduce((sum, weight, j) => sum + weight * hidden[j], b2[k]));
      if (options.task === 'regression') return { hidden, output: logits };
      const max = Math.max(...logits), exps = logits.map(value => Math.exp(value - max));
      const total = exps.reduce((sum, value) => sum + value, 0);
      return { hidden, output: exps.map(value => value / total) };
    }

    function loss(rows) {
      let sum = 0;
      for (const sample of rows) {
        const prediction = forward(sample.x).output;
        if (options.task === 'classification') sum -= Math.log(Math.max(prediction[sample.y], 1e-12));
        else sum += Math.pow(prediction[0] - sample.y, 2);
      }
      return sum / rows.length;
    }

    const trainingLoss = [], validationLoss = [];
    for (let epoch = 0; epoch < options.epochs; epoch++) {
      for (let i = data.train.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [data.train[i], data.train[j]] = [data.train[j], data.train[i]];
      }
      for (const sample of data.train) {
        const { hidden, output } = forward(sample.x);
        const deltaOut = output.slice();
        if (options.task === 'classification') deltaOut[sample.y] -= 1;
        else deltaOut[0] = 2 * (output[0] - sample.y);
        const deltaHidden = w1.map((_, j) => {
          const propagated = w2.reduce((sum, row, k) => sum + row[j] * deltaOut[k], 0);
          return propagated * (1 - hidden[j] * hidden[j]);
        });
        for (let k = 0; k < outputCount; k++) {
          for (let j = 0; j < options.hiddenUnits; j++) w2[k][j] -= options.learningRate * deltaOut[k] * hidden[j];
          b2[k] -= options.learningRate * deltaOut[k];
        }
        for (let j = 0; j < options.hiddenUnits; j++) {
          for (let i = 0; i < inputCount; i++) w1[j][i] -= options.learningRate * deltaHidden[j] * sample.x[i];
          b1[j] -= options.learningRate * deltaHidden[j];
        }
      }
      trainingLoss.push(loss(data.train));
      validationLoss.push(loss(data.validation));
      if (!Number.isFinite(trainingLoss[epoch]) || !Number.isFinite(validationLoss[epoch])) {
        throw new Error('Training diverged; reduce the learning rate and retry.');
      }
    }

    const predictions = data.validation.map(sample => forward(sample.x).output[0]);
    if (options.task === 'regression') {
      const observations = data.validation.map(sample => sample.y);
      const mean = observations.reduce((sum, value) => sum + value, 0) / observations.length;
      const residual = predictions.reduce((sum, value, i) => sum + Math.pow(value - observations[i], 2), 0);
      const total = observations.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0);
      return {
        task: options.task, inputCount, hiddenUnits: options.hiddenUnits, outputCount,
        trainCount: data.train.length, validationCount: data.validation.length,
        trainingLoss, validationLoss, predictions, observations,
        inputs: data.validation.map(sample => sample.x[0]),
        mse: residual / observations.length,
        mae: predictions.reduce((sum, value, i) => sum + Math.abs(value - observations[i]), 0) / observations.length,
        baselineMse: total / observations.length,
        r2: total === 0 ? 0 : 1 - residual / total
      };
    }

    const labels = data.validation.map(sample => sample.y);
    const classes = predictions.map((_, i) => {
      const outputs = forward(data.validation[i].x).output;
      return outputs.indexOf(Math.max(...outputs));
    });
    const confusion = CLASS_NAMES.map(() => CLASS_NAMES.map(() => 0));
    classes.forEach((prediction, i) => confusion[labels[i]][prediction]++);
    const accuracy = classes.filter((prediction, i) => prediction === labels[i]).length / labels.length;
    const counts = CLASS_NAMES.map((_, label) => data.train.filter(sample => sample.y === label).length);
    const baselineAccuracy = Math.max(...counts) / data.train.length;
    return {
      task: options.task, inputCount, hiddenUnits: options.hiddenUnits, outputCount,
      trainCount: data.train.length, validationCount: data.validation.length,
      trainingLoss, validationLoss, labels, predictions: classes, confusion,
      accuracy, baselineAccuracy, classNames: CLASS_NAMES.slice()
    };
  }

  return { train, classNames: CLASS_NAMES.slice() };
});
