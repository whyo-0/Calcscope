(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeSemiconductor = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const BOLTZMANN_OVER_CHARGE = 8.617333262e-5;

  function requireNumber(value, name, min, max) {
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new Error(name + ' must be from ' + min + ' to ' + max + '.');
    }
  }

  function requirePoints(points) {
    if (!Number.isInteger(points) || points < 20 || points > 500) {
      throw new Error('Curve point count must be an integer from 20 to 500.');
    }
  }

  function diode(options) {
    requireNumber(options.temperatureC, 'Temperature', -40, 150);
    requireNumber(options.ideality, 'Ideality factor', 0.8, 2.5);
    requireNumber(options.saturationCurrent, 'Saturation current', 1e-18, 1e-3);
    requireNumber(options.minVolts, 'Minimum voltage', -1, 0.5);
    requireNumber(options.maxVolts, 'Maximum voltage', -0.5, 1);
    requirePoints(options.points);
    if (options.minVolts >= options.maxVolts) throw new Error('Voltage sweep minimum must be below its maximum.');
    const thermalVoltage = BOLTZMANN_OVER_CHARGE * (options.temperatureC + 273.15) * options.ideality;
    const voltage = new Float64Array(options.points), current = new Float64Array(options.points);
    for (let index = 0; index < options.points; index++) {
      const value = options.minVolts + (options.maxVolts - options.minVolts) * index / (options.points - 1);
      voltage[index] = value;
      current[index] = options.saturationCurrent * Math.expm1(Math.max(-80, Math.min(80, value / thermalVoltage)));
    }
    return { voltage, current, thermalVoltage };
  }

  function bjt(options) {
    requireNumber(options.baseCurrent, 'Base current', 0, 0.01);
    requireNumber(options.currentGain, 'Current gain β', 1, 500);
    requireNumber(options.saturationVoltage, 'Saturation voltage', 0.05, 0.5);
    requireNumber(options.earlyVoltage, 'Early voltage', 1, 1000);
    requireNumber(options.maxCollectorVoltage, 'Maximum collector voltage', 0.1, 20);
    requirePoints(options.points);
    const collectorVoltage = new Float64Array(options.points), collectorCurrent = new Float64Array(options.points);
    for (let index = 0; index < options.points; index++) {
      const voltage = options.maxCollectorVoltage * index / (options.points - 1);
      collectorVoltage[index] = voltage;
      collectorCurrent[index] = options.baseCurrent === 0 ? 0
        : options.currentGain * options.baseCurrent *
          (voltage < options.saturationVoltage ? voltage / options.saturationVoltage : 1 + voltage / options.earlyVoltage);
    }
    const operatingRegion = options.baseCurrent === 0 ? 'cutoff'
      : options.maxCollectorVoltage < options.saturationVoltage ? 'saturation' : 'forward-active';
    return { collectorVoltage, collectorCurrent, operatingRegion };
  }

  function mosfetCurrent(overdrive, drainVoltage, transconductance, channelLengthModulation) {
    if (overdrive <= 0 || drainVoltage <= 0) return 0;
    const current = drainVoltage < overdrive
      ? transconductance * (overdrive * drainVoltage - drainVoltage * drainVoltage / 2)
      : transconductance * overdrive * overdrive / 2;
    return current * (1 + channelLengthModulation * drainVoltage);
  }

  function nmos(options) {
    requireNumber(options.gateVoltage, 'Gate voltage', 0, 30);
    requireNumber(options.thresholdVoltage, 'Threshold voltage', 0.1, 10);
    requireNumber(options.transconductance, 'Transconductance parameter', 1e-4, 10);
    requireNumber(options.channelLengthModulation, 'Channel-length modulation', 0, 1);
    requireNumber(options.supplyVoltage, 'Drain-voltage range', 0.1, 30);
    requirePoints(options.points);
    const drainVoltage = new Float64Array(options.points), drainCurrent = new Float64Array(options.points);
    const overdrive = options.gateVoltage - options.thresholdVoltage;
    for (let index = 0; index < options.points; index++) {
      const voltage = options.supplyVoltage * index / (options.points - 1);
      drainVoltage[index] = voltage;
      drainCurrent[index] = mosfetCurrent(overdrive, voltage, options.transconductance, options.channelLengthModulation);
    }
    const operatingRegion = overdrive <= 0 ? 'cutoff'
      : options.supplyVoltage < overdrive ? 'triode' : 'saturation';
    return { drainVoltage, drainCurrent, overdrive, operatingRegion };
  }

  function cmosInverter(options) {
    requireNumber(options.supplyVoltage, 'Supply voltage', 0.5, 12);
    requireNumber(options.nThreshold, 'NMOS threshold voltage', 0.1, 5);
    requireNumber(options.pThreshold, 'PMOS threshold voltage', 0.1, 5);
    requireNumber(options.nTransconductance, 'NMOS transconductance parameter', 1e-4, 1);
    requireNumber(options.pTransconductance, 'PMOS transconductance parameter', 1e-4, 1);
    requireNumber(options.channelLengthModulation, 'Channel-length modulation', 0, 1);
    requireNumber(options.loadCapacitancePf, 'Load capacitance', 0.01, 10000);
    requireNumber(options.toggleFrequencyHz, 'Toggle frequency', 1, 1e9);
    requirePoints(options.points);
    if (options.nThreshold >= options.supplyVoltage || options.pThreshold >= options.supplyVoltage) {
      throw new Error('Both threshold voltages must be below the supply voltage.');
    }
    const inputVoltage = new Float64Array(options.points), outputVoltage = new Float64Array(options.points);
    const supplyCurrent = new Float64Array(options.points);
    const capacitance = options.loadCapacitancePf * 1e-12;
    let lastLow = options.supplyVoltage, lastHigh = 0;
    for (let index = 0; index < options.points; index++) {
      const input = options.supplyVoltage * index / (options.points - 1);
      inputVoltage[index] = input;
      let low = 0, high = options.supplyVoltage;
      for (let iteration = 0; iteration < 70; iteration++) {
        const output = (low + high) / 2;
        const pullDown = mosfetCurrent(input - options.nThreshold, output, options.nTransconductance, options.channelLengthModulation);
        const pullUp = mosfetCurrent(options.supplyVoltage - input - options.pThreshold,
          options.supplyVoltage - output, options.pTransconductance, options.channelLengthModulation);
        if (pullDown > pullUp) high = output;
        else low = output;
      }
      const output = (low + high) / 2;
      outputVoltage[index] = output;
      supplyCurrent[index] = Math.min(
        mosfetCurrent(input - options.nThreshold, output, options.nTransconductance, options.channelLengthModulation),
        mosfetCurrent(options.supplyVoltage - input - options.pThreshold,
          options.supplyVoltage - output, options.pTransconductance, options.channelLengthModulation)
      );
      if (output <= options.supplyVoltage * 0.1) lastLow = Math.min(lastLow, input);
      if (output >= options.supplyVoltage * 0.9) lastHigh = Math.max(lastHigh, input);
    }
    const halfSupply = options.supplyVoltage / 2;
    const nDrive = mosfetCurrent(options.supplyVoltage - options.nThreshold, halfSupply,
      options.nTransconductance, options.channelLengthModulation);
    const pDrive = mosfetCurrent(options.supplyVoltage - options.pThreshold, halfSupply,
      options.pTransconductance, options.channelLengthModulation);
    const delaySeconds = 0.69 * capacitance * options.supplyVoltage / Math.max(Math.min(nDrive, pDrive), 1e-15);
    const averageDynamicPowerWatts = 0.5 * capacitance * options.supplyVoltage * options.supplyVoltage * options.toggleFrequencyHz;
    const maximumStaticPowerWatts = options.supplyVoltage * Math.max(...supplyCurrent);
    return {
      inputVoltage, outputVoltage, supplyCurrent, switchLowEnd: lastLow, switchHighEnd: lastHigh,
      delaySeconds, averageDynamicPowerWatts, maximumStaticPowerWatts
    };
  }

  return { diode, bjt, nmos, cmosInverter };
});
