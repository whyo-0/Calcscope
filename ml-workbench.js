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
    if (options.dataset !== undefined && !Array.isArray(options.dataset)) {
      throw new Error('Imported dataset must be an array of labeled samples.');
    }
    const sampleCount = options.dataset === undefined ? options.samples : options.dataset.length;
    if (!Number.isInteger(sampleCount) || sampleCount < 30 || sampleCount > 600) {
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
    if (sampleCount * options.epochs * options.hiddenUnits * (inputCount + outputCount) > 50000000) {
      throw new Error('Training workload exceeds the local browser limit; reduce samples, epochs or hidden units.');
    }
  }

  function splitSamples(samples, random) {
    for (let i = samples.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [samples[i], samples[j]] = [samples[j], samples[i]];
    }
    const split = Math.max(1, Math.min(samples.length - 1, Math.floor(samples.length * 0.8)));
    return { train: samples.slice(0, split), validation: samples.slice(split) };
  }

  function standardizeImportedSamples(data, task) {
    const featureCount = data.train[0].x.length;
    const means = Array.from({ length: featureCount }, (_, feature) =>
      data.train.reduce((sum, sample) => sum + sample.x[feature], 0) / data.train.length);
    const scales = means.map((mean, feature) => {
      const variance = data.train.reduce((sum, sample) => sum + Math.pow(sample.x[feature] - mean, 2), 0) / data.train.length;
      return Math.sqrt(variance) || 1;
    });
    for (const sample of data.train.concat(data.validation)) {
      sample.x = sample.x.map((value, feature) => (value - means[feature]) / scales[feature]);
    }
    if (task !== 'regression') return { featureMeans: means, featureScales: scales, targetMean: 0, targetScale: 1 };
    const targetMean = data.train.reduce((sum, sample) => sum + sample.y, 0) / data.train.length;
    const targetVariance = data.train.reduce((sum, sample) => sum + Math.pow(sample.y - targetMean, 2), 0) / data.train.length;
    const targetScale = Math.sqrt(targetVariance) || 1;
    for (const sample of data.train.concat(data.validation)) sample.y = (sample.y - targetMean) / targetScale;
    return { featureMeans: means, featureScales: scales, targetMean, targetScale };
  }

  function parseCsvDataset(text, task) {
    if (typeof text !== 'string' || text.length > 1000000) {
      throw new Error('CSV text must be a string no larger than 1 MB.');
    }
    if (!['classification', 'regression', 'anomaly'].includes(task)) {
      throw new Error('Choose a valid task before importing CSV data.');
    }
    text = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [], field = '', quoted = false, quoteClosed = false;
    for (let i = 0; i < text.length; i++) {
      const character = text[i];
      if (quoted) {
        if (character === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else { quoted = false; quoteClosed = true; }
        } else field += character;
      } else if (character === '"') {
        if (field.length) throw new Error('CSV quotes must start at the beginning of a field.');
        quoted = true;
      } else if (character === ',') {
        row.push(field.trim()); field = ''; quoteClosed = false;
      } else if (character === '\n' || character === '\r') {
        row.push(field.trim()); field = ''; quoteClosed = false;
        if (row.some(value => value.length)) rows.push(row);
        row = [];
        if (character === '\r' && text[i + 1] === '\n') i++;
      } else {
        if (quoteClosed && !/\s/.test(character)) throw new Error('Unexpected character after a quoted CSV field.');
        field += character;
      }
    }
    if (quoted) throw new Error('CSV contains an unterminated quoted field.');
    row.push(field.trim());
    if (row.some(value => value.length)) rows.push(row);
    if (rows.length < 31 || rows.length > 601) {
      throw new Error('CSV must contain a header and 30 to 600 data rows.');
    }

    const header = rows[0].map(value => value.toLowerCase());
    const featureCount = task === 'regression' ? 1 : FEATURE_COUNT;
    const expectedColumns = task === 'regression' ? 2 : featureCount + 1;
    if (header.length !== expectedColumns || new Set(header).size !== header.length || header.some(value => !value)) {
      throw new Error('CSV header must contain exactly '+expectedColumns+' unique, non-empty columns.');
    }
    if (task === 'regression' ? header[0] !== 'x' || header[1] !== 'y' : header[0] !== 'label') {
      throw new Error(task === 'regression'
        ? 'Regression CSV header must be x,y.'
        : 'Classification and anomaly CSVs must start with a label column.');
    }
    const classLabels = { sine: 0, square: 1, triangle: 2 };
    const anomalyLabels = { normal: 0, anomaly: 1 };
    return rows.slice(1).map((cells, index) => {
      if (cells.length !== expectedColumns) throw new Error('CSV row '+(index+2)+' has the wrong number of columns.');
      let y;
      if (task === 'regression') {
        if (!cells[1]) throw new Error('CSV row '+(index+2)+' has an empty target.');
        y = Number(cells[1]);
      } else if (task === 'classification') {
        if (!cells[0]) throw new Error('CSV row '+(index+2)+' has an empty class label.');
        const label = cells[0].toLowerCase();
        y = Object.prototype.hasOwnProperty.call(classLabels, label) ? classLabels[label] : Number(label);
        if (y !== 0 && y !== 1 && y !== 2) throw new Error('CSV row '+(index+2)+' label must be Sine, Square, Triangle, or 0, 1, 2.');
      } else {
        if (!cells[0]) throw new Error('CSV row '+(index+2)+' has an empty anomaly label.');
        const label = cells[0].toLowerCase();
        y = Object.prototype.hasOwnProperty.call(anomalyLabels, label) ? anomalyLabels[label] : Number(label);
        if (y !== 0 && y !== 1) throw new Error('CSV row '+(index+2)+' label must be Normal, Anomaly, 0, or 1.');
      }
      const features = cells.slice(1).map((value, featureIndex) => {
        if (!value) throw new Error('CSV row '+(index+2)+' feature '+(featureIndex+1)+' is empty.');
        const number = Number(value);
        if (!Number.isFinite(number) || Math.abs(number) > 1000000) {
          throw new Error('CSV row '+(index+2)+' contains a non-finite or out-of-range feature.');
        }
        return number;
      });
      if (!Number.isFinite(y) || Math.abs(y) > 1000000) {
        throw new Error('CSV row '+(index+2)+' contains a non-finite or out-of-range target.');
      }
      return { x: features, y };
    });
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
    return splitSamples(samples, random);
  }

  function initialize(rows, cols, random) {
    const limit = Math.sqrt(6 / (rows + cols));
    return Array.from({ length: rows }, () => Array.from({ length: cols }, () => (random() * 2 - 1) * limit));
  }

  function train(options) {
    validate(options);
    const random = randomSource(Number.isInteger(options.seed) ? options.seed : 42);
    const data = options.dataset === undefined
      ? generate(options, random)
      : splitSamples(options.dataset.map((sample, index) => {
        if (!sample || !Array.isArray(sample.x)) throw new Error('Imported sample '+(index+1)+' must contain a feature array.');
        const expectedFeatures = options.task === 'regression' ? 1 : FEATURE_COUNT;
        if (sample.x.length !== expectedFeatures || sample.x.some(value => !Number.isFinite(value) || Math.abs(value) > 1000000)) {
          throw new Error('Imported sample '+(index+1)+' must contain '+expectedFeatures+' finite, bounded features.');
        }
        const validLabel = options.task === 'classification'
          ? Number.isInteger(sample.y) && sample.y >= 0 && sample.y < CLASS_NAMES.length
          : options.task === 'anomaly'
            ? sample.y === 0 || sample.y === 1
            : Number.isFinite(sample.y) && Math.abs(sample.y) <= 1000000;
        if (!validLabel) throw new Error('Imported sample '+(index+1)+' has an invalid task label or target.');
        return { x: sample.x.slice(), y: sample.y };
      }), random);
    const dataSource = options.dataset === undefined ? 'Synthetic' : 'Imported CSV';
    const regressionInputs = options.task === 'regression' ? data.validation.map(sample => sample.x[0]) : null;
    const regressionObservations = options.task === 'regression' ? data.validation.map(sample => sample.y) : null;
    const normalization = options.dataset === undefined
      ? { featureMeans: new Array(data.train[0].x.length).fill(0), featureScales: new Array(data.train[0].x.length).fill(1), targetMean: 0, targetScale: 1 }
      : standardizeImportedSamples(data, options.task);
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
        task: options.task, dataSource, inputCount: FEATURE_COUNT, outputCount: 2,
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
    const parameterCount = inputCount * options.hiddenUnits + options.hiddenUnits +
      options.hiddenUnits * outputCount + outputCount;
    const model = {
      format: 'calcscope-ml-model',
      version: 1,
      task: options.task,
      hiddenActivation: 'tanh',
      outputActivation: options.task === 'classification' ? 'softmax' : 'linear',
      inputCount,
      hiddenUnits: options.hiddenUnits,
      outputCount,
      classNames: options.task === 'classification' ? CLASS_NAMES.slice() : undefined,
      normalization: {
        featureMeans: normalization.featureMeans.slice(),
        featureScales: normalization.featureScales.slice(),
        targetMean: normalization.targetMean,
        targetScale: normalization.targetScale
      },
      weights: { input: w1.map(row => row.slice()), hiddenBias: b1.slice(), output: w2.map(row => row.slice()), outputBias: b2.slice() },
      parameterCount
    };

    const predictions = data.validation.map(sample => forward(sample.x).output[0]);
    if (options.task === 'regression') {
      const observations = regressionObservations || data.validation.map(sample => sample.y);
      const displayPredictions = options.dataset === undefined ? predictions : predictions.map(value => value * normalization.targetScale + normalization.targetMean);
      const mean = observations.reduce((sum, value) => sum + value, 0) / observations.length;
      const residual = displayPredictions.reduce((sum, value, i) => sum + Math.pow(value - observations[i], 2), 0);
      const total = observations.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0);
      return {
        task: options.task, dataSource, inputCount, hiddenUnits: options.hiddenUnits, outputCount, model,
        trainCount: data.train.length, validationCount: data.validation.length,
        trainingLoss, validationLoss, predictions: displayPredictions, observations,
        inputs: regressionInputs || data.validation.map(sample => sample.x[0]),
        mse: residual / observations.length,
        mae: displayPredictions.reduce((sum, value, i) => sum + Math.abs(value - observations[i]), 0) / observations.length,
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
      task: options.task, dataSource, inputCount, hiddenUnits: options.hiddenUnits, outputCount, model,
      trainCount: data.train.length, validationCount: data.validation.length,
      trainingLoss, validationLoss, labels, predictions: classes, confusion,
      accuracy, baselineAccuracy, classNames: CLASS_NAMES.slice()
    };
  }

  function compare(options) {
    if (!options || !['classification', 'regression'].includes(options.task)) {
      throw new Error('Model comparison is available for classification and regression.');
    }
    validate(options);
    const sampleCount = options.dataset === undefined ? options.samples : options.dataset.length;
    const inputCount = options.task === 'classification' ? FEATURE_COUNT : 1;
    const outputCount = options.task === 'classification' ? CLASS_NAMES.length : 1;
    const candidates = [4, 8, 12];
    const combinedWork = sampleCount * options.epochs * candidates.reduce((sum, units) => sum + units, 0) * (inputCount + outputCount);
    if (combinedWork > 50000000) {
      throw new Error('Comparison workload exceeds the local browser limit; reduce samples, epochs or hidden units.');
    }
    const rows = candidates.map(hiddenUnits => {
      const result = train({ ...options, hiddenUnits });
      return {
        hiddenUnits,
        score: options.task === 'classification' ? result.accuracy : result.mse,
        baseline: options.task === 'classification' ? result.baselineAccuracy : result.baselineMse,
        validationCount: result.validationCount
      };
    });
    return { task: options.task, dataSource: options.dataset === undefined ? 'Synthetic' : 'Imported CSV', rows };
  }

  function predict(model, features) {
    if (!model || model.format !== 'calcscope-ml-model' || model.version !== 1 ||
        !['classification', 'regression'].includes(model.task) ||
        model.hiddenActivation !== 'tanh' ||
        model.outputActivation !== (model.task === 'classification' ? 'softmax' : 'linear') ||
        !Number.isInteger(model.inputCount) || model.inputCount < 1 || model.inputCount > FEATURE_COUNT ||
        !Number.isInteger(model.hiddenUnits) || model.hiddenUnits < 2 || model.hiddenUnits > 16 ||
        model.outputCount !== (model.task === 'classification' ? CLASS_NAMES.length : 1) ||
        !Array.isArray(features) || features.length !== model.inputCount ||
        features.some(value => !Number.isFinite(value) || Math.abs(value) > 1000000)) {
      throw new Error('Model or input features are invalid or unsupported.');
    }
    const normalization = model.normalization, weights = model.weights;
    const matrixValid = (matrix, rows, columns) => Array.isArray(matrix) && matrix.length === rows &&
      matrix.every(row => Array.isArray(row) && row.length === columns && row.every(Number.isFinite));
    if (!normalization || !Array.isArray(normalization.featureMeans) || normalization.featureMeans.length !== model.inputCount ||
        !Array.isArray(normalization.featureScales) || normalization.featureScales.length !== model.inputCount ||
        normalization.featureMeans.some(value => !Number.isFinite(value)) ||
        normalization.featureScales.some(value => !Number.isFinite(value) || value <= 0) ||
        !Number.isFinite(normalization.targetMean) || !Number.isFinite(normalization.targetScale) || normalization.targetScale <= 0 ||
        !weights || !matrixValid(weights.input, model.hiddenUnits, model.inputCount) ||
        !Array.isArray(weights.hiddenBias) || weights.hiddenBias.length !== model.hiddenUnits || !weights.hiddenBias.every(Number.isFinite) ||
        !matrixValid(weights.output, model.outputCount, model.hiddenUnits) ||
        !Array.isArray(weights.outputBias) || weights.outputBias.length !== model.outputCount || !weights.outputBias.every(Number.isFinite)) {
      throw new Error('Model weights or normalization metadata are invalid.');
    }
    const normalized = features.map((value, index) => (value - normalization.featureMeans[index]) / normalization.featureScales[index]);
    const hidden = weights.input.map((row, index) => Math.tanh(row.reduce((sum, weight, feature) => sum + weight * normalized[feature], weights.hiddenBias[index])));
    const outputs = weights.output.map((row, index) => row.reduce((sum, weight, unit) => sum + weight * hidden[unit], weights.outputBias[index]));
    if (model.task === 'regression') {
      const prediction = outputs[0] * normalization.targetScale + normalization.targetMean;
      if (!Number.isFinite(prediction)) throw new Error('Model prediction exceeded the numeric range.');
      return { task: model.task, prediction };
    }
    const max = Math.max(...outputs), exponentials = outputs.map(value => Math.exp(value - max));
    const total = exponentials.reduce((sum, value) => sum + value, 0);
    const probabilities = exponentials.map(value => value / total), predictedIndex = probabilities.indexOf(Math.max(...probabilities));
    return { task: model.task, probabilities, predictedIndex, prediction: CLASS_NAMES[predictedIndex] };
  }

  return { train, compare, parseCsvDataset, predict, classNames: CLASS_NAMES.slice() };
});
