(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CalcScopeUnits = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const unitNames = {
    'Ω': ['Ω', 'ohm', 'ohms'],
    F: ['F', 'farad', 'farads'],
    H: ['H', 'henry', 'henries'],
    V: ['V', 'volt', 'volts'],
    A: ['A', 'amp', 'amps', 'ampere', 'amperes'],
    'V/V': ['V/V']
  };
  const prefixes = [
    ['meg', 1e6], ['da', 1e1], ['T', 1e12], ['G', 1e9], ['M', 1e6],
    ['k', 1e3], ['h', 1e2], ['d', 1e-1], ['c', 1e-2], ['m', 1e-3],
    ['u', 1e-6], ['µ', 1e-6], ['μ', 1e-6], ['n', 1e-9], ['p', 1e-12], ['f', 1e-15]
  ];

  function matchesUnit(text, unit) {
    return unitNames[unit].some(name => name === text || (name.length > 1 && name.toLowerCase() === text.toLowerCase()));
  }

  function parseEngineeringValue(input, unit) {
    if (!Object.prototype.hasOwnProperty.call(unitNames, unit)) throw new Error('Unsupported engineering unit.');
    const text = typeof input === 'number' ? String(input) : String(input == null ? '' : input).trim();
    const match = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*([A-Za-zµμΩ/]*)$/.exec(text);
    if (!match) throw new Error('Enter a finite numeric value with a valid SI prefix and ' + unit + ' unit.');
    const magnitude = Number(match[1]), suffix = match[2];
    if (!Number.isFinite(magnitude)) throw new Error('Engineering value must be finite.');
    let factor = 1;
    if (suffix) {
      let found = matchesUnit(suffix, unit);
      if (!found) {
        found = false;
        for (const [prefix, scale] of prefixes) {
          const rest = suffix.slice(0, prefix.length) === prefix ? suffix.slice(prefix.length) : '';
          const textualMega = prefix === 'meg' && suffix.slice(0, 3).toLowerCase() === 'meg' ? suffix.slice(3) : '';
          if ((rest && matchesUnit(rest, unit)) || (textualMega && matchesUnit(textualMega, unit))) {
            factor = scale;
            found = true;
            break;
          }
        }
        if (!found && prefixes.some(([prefix]) => prefix === suffix)) {
          factor = prefixes.find(([prefix]) => prefix === suffix)[1];
          found = true;
        }
      }
      if (!found) throw new Error('Unit suffix "' + suffix + '" does not match ' + unit + ' or a supported SI prefix.');
    }
    const value = magnitude * factor;
    if (!Number.isFinite(value)) throw new Error('Converted SI value is outside the supported numeric range.');
    return value;
  }

  return { parseEngineeringValue };
});
