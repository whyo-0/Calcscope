(function (root) {
  'use strict';

  const gates = {
    AND: (a, b) => a && b,
    OR: (a, b) => a || b,
    XOR: (a, b) => a !== b,
    NAND: (a, b) => !(a && b),
    NOR: (a, b) => !(a || b),
    XNOR: (a, b) => a === b,
    NOT: a => !a
  };

  function evaluateGate(name, a, b) {
    if (typeof a !== 'boolean' || (name !== 'NOT' && typeof b !== 'boolean')) {
      throw new TypeError('gate inputs must be boolean');
    }
    if (!Object.prototype.hasOwnProperty.call(gates, name)) throw new RangeError('unsupported logic gate');
    return name === 'NOT' ? gates[name](a) : gates[name](a, b);
  }

  function nextCounter(value, width) {
    if (!Number.isInteger(width) || width < 1 || width > 8) throw new RangeError('counter width must be from 1 to 8 bits');
    const modulus = 2 ** width;
    if (!Number.isInteger(value) || value < 0 || value >= modulus) throw new RangeError('counter state is out of range');
    return (value + 1) % modulus;
  }

  function clockEdgeDetector(state, input) {
    if ((state !== 0 && state !== 1) || typeof input !== 'boolean') {
      throw new TypeError('edge-detector state must be 0 or 1 and input must be boolean');
    }
    return { state: Number(input), output: input && state === 0 };
  }

  root.CalcScopeDigitalLogic = Object.freeze({ evaluateGate, nextCounter, clockEdgeDetector });
})(typeof globalThis === 'undefined' ? this : globalThis);
