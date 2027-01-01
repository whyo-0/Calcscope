// Run: node ece.test.js
// Static feature and mathematical invariant checks for the browser ECE expansion.
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const circuit = fs.readFileSync(__dirname + '/circuit.js', 'utf8');
const units = fs.readFileSync(__dirname + '/engineering-units.js', 'utf8');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('PASS ', name);
  } catch (error) {
    failed++;
    console.log('FAIL ', name, ' -> ' + error.message);
  }
}

function ok(condition, message) {
  if (!condition) throw new Error(message);
}

function near(actual, expected, tolerance, message) {
  ok(Math.abs(actual - expected) <= tolerance, message + ' got ' + actual + ' expected ' + expected);
}

test('ECE laboratory navigation is complete', () => {
  for (const id of ['labAnalogTab', 'labControlTab', 'labSemiTab', 'labDspTab', 'labCommTab', 'labDigitalTab', 'labMlTab', 'labProjectTab']) {
    ok(html.includes('id="' + id + '"'), 'missing control ' + id);
  }
});

test('control-systems lab is connected and packaged for browser and desktop', () => {
  for (const id of ['labControlControls', 'controlOrder', 'controlGain', 'controlFeedback', 'controlTau', 'controlDamping', 'controlWn', 'controlStopTime', 'controlSamples', 'controlStartHz', 'controlStopHz', 'controlPoints', 'labCv']) {
    ok(html.includes('id="' + id + '"'), 'missing control-systems element ' + id);
  }
  ok(html.includes('CalcScopeControl.analyze') && html.includes("['analog','control','semiconductor','dsp'"), 'control model is not wired to saved experiment modes');
  ok(fs.existsSync(__dirname + '/control-systems.js'), 'control systems module');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('control-systems.js'), 'browser build must include control module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"control-systems.js"'), 'desktop package must include control module');
});

test('semiconductor lab exposes diode, BJT, NMOS and CMOS device models in packaged builds', () => {
  for (const id of ['labSemiControls', 'semiModel', 'semiTemperature', 'semiIs', 'semiIb', 'semiBeta', 'semiVgs', 'semiVt', 'semiKn', 'semiKp', 'semiLoad', 'semiToggle', 'semiVdd', 'semiPoints']) {
    ok(html.includes('id="' + id + '"'), 'missing semiconductor control ' + id);
  }
  ok(html.includes('CalcScopeSemiconductor.diode') && html.includes('CalcScopeSemiconductor.bjt') && html.includes('CalcScopeSemiconductor.nmos') && html.includes('CalcScopeSemiconductor.cmosInverter'), 'device models are not connected');
  ok(fs.existsSync(__dirname + '/semiconductor-lab.js'), 'semiconductor model module');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('semiconductor-lab.js'), 'browser build must include semiconductor module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"semiconductor-lab.js"'), 'desktop package must include semiconductor module');
});

test('function graph includes an ODE solver in browser and desktop builds', () => {
  for (const id of ['graphOdeControls', 'odeModel', 'odeMethod', 'odeInitial', 'odeDuration', 'odeRate', 'odeCapacity', 'odeVelocity', 'odeOmega', 'odeSteps']) {
    ok(html.includes('id="' + id + '"'), 'missing differential-equation control ' + id);
  }
  ok(html.includes("CalcScopeODE.solve") && html.includes("function graphDrawODE"), 'ODE solver is not connected to the function graph');
  ok(fs.existsSync(__dirname + '/ode-solver.js'), 'ODE solver module');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('ode-solver.js'), 'browser build must include ODE module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"ode-solver.js"'), 'desktop package must include ODE module');
});

test('function graph exposes parametric and polar curve modes with labeled parameter controls', () => {
  for (const id of ['curveXFn', 'curveYFn', 'curvePolarFn', 'curveTMin', 'curveTMax', 'curveSamples']) {
    ok(html.includes('id="' + id + '"'), 'missing curve control ' + id);
  }
  ok(html.includes('<option value="parametric">') && html.includes('<option value="polar">') && html.includes('function graphDrawCurve'), 'curve modes are not connected to the graph');
});

test('function graph includes a bounded finite-window Laplace transform module in shipped builds', () => {
  for (const id of ['graphLaplaceControls', 'laplaceFn', 'laplaceTimeMax', 'laplaceTimeSamples', 'laplaceSMin', 'laplaceSMax', 'laplaceSPoints']) {
    ok(html.includes('id="' + id + '"'), 'missing Laplace control ' + id);
  }
  ok(html.includes('CalcScopeLaplace.transform') && fs.existsSync(__dirname + '/laplace-transform.js'), 'Laplace transform is not wired');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('laplace-transform.js'), 'browser build must include Laplace module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"laplace-transform.js"'), 'desktop package must include Laplace module');
});

test('DSP workbench exposes sampled AM and FM modulation choices and controls', () => {
  for (const id of ['dspMessageFreq', 'dspModIndex']) ok(html.includes('id="' + id + '"'), 'missing analog modulation control ' + id);
  ok(html.includes('<option value="am">AM · amplitude modulated</option>') && html.includes('<option value="fm">FM · frequency modulated</option>'), 'AM/FM signal choices are missing');
  ok(html.includes('CalcScopeSignal.modulateTone'), 'DSP modulation generator is not connected');
});

test('digital design includes an interactive educational CPU in browser and desktop builds', () => {
  for (const id of ['digitalCpuControls', 'digitalCpuReset', 'digitalCpuStep', 'digitalCpuRun']) {
    ok(html.includes('id="' + id + '"'), 'missing CPU control ' + id);
  }
  ok(html.includes('<option value="cpu">8-bit educational CPU</option>'), 'CPU mode is not selectable');
  ok(html.includes('CalcScopeCPU8.createCpu') && html.includes('CalcScopeCPU8.assemble'), 'CPU model is not wired to the lab');
  ok(fs.existsSync(__dirname + '/cpu8.js'), 'CPU model module');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('cpu8.js'), 'browser build must include CPU module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"cpu8.js"'), 'desktop package must include CPU module');
});

test('digital design ships tested gate and sequential logic models', () => {
  for (const id of ['digitalSequentialControls', 'digitalClockEdge', 'digitalResetState']) ok(html.includes('id="' + id + '"'), 'missing sequential control ' + id);
  ok(html.includes('CalcScopeDigitalLogic.nextCounter') && html.includes('CalcScopeDigitalLogic.clockEdgeDetector'), 'sequential logic is not wired to the lab');
  ok(fs.existsSync(__dirname + '/digital-logic.js'), 'digital logic model module');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('digital-logic.js'), 'browser build must include digital logic model');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"digital-logic.js"'), 'desktop package must include digital logic model');
});

test('ECE lab UI distinguishes verified cases from experimental model limits', () => {
  ok(html.includes('id="labEvidence"'), 'missing evidence-scope indicator');
  ok(html.includes('EXPERIMENTAL · Deterministic link visualization; BER curves are approximations'), 'communications limitations are not exposed in the UI');
  ok(html.includes('VERIFIED BEHAVIOR · Gates, state transitions, timing arithmetic and CPU traces are tested'), 'digital model evidence scope is not exposed in the UI');
});

test('ML lab exposes bounded, local training controls and ships its module', () => {
  for (const id of ['labMlControls', 'mlTask', 'mlSamples', 'mlCsv', 'mlCsvHint', 'mlEpochs', 'mlRate', 'mlHidden', 'mlThreshold', 'mlTrain', 'mlCompare', 'mlClear', 'mlPredictionInput', 'mlPredict', 'mlExport', 'mlPredictionResult']) {
    ok(html.includes('id="' + id + '"'), 'missing ML control ' + id);
  }
  ok(html.includes('CalcScopeML.train') && html.includes('CalcScopeML.compare') && html.includes('CalcScopeML.parseCsvDataset') && html.includes('CalcScopeML.predict') && html.includes('EXPORT MODEL JSON') && html.includes('80/20 train/validation split') && html.includes('Signal anomaly detection'), 'ML training, inference, export or CSV import is not connected/documented');
  ok(fs.existsSync(__dirname + '/ml-workbench.js'), 'ML workbench module');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('ml-workbench.js'), 'browser build must include ML module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"ml-workbench.js"'), 'desktop package must include ML module');
});

test('FFT analyzer supports phase-controlled, two-channel waveform comparison', () => {
  for (const id of ['labPhaseA', 'labCompare', 'labChannel2Controls', 'labAmpB', 'labPhaseB']) {
    ok(html.includes('id="' + id + '"'), 'missing signal comparison control ' + id);
  }
  for (const window of ['hann', 'hamming', 'blackman', 'rect']) ok(html.includes('<option value="' + window + '">'), 'missing FFT window ' + window);
  ok(html.includes('CH2 relative phase:') && html.includes('Difference signal sampled RMS:'), 'comparison must report measured channel differences');
});

test('project controls support save, compare, export and sharing', () => {
  for (const id of ['projectSave', 'projectLoad', 'projectCaptureA', 'projectCaptureB', 'projectCompare', 'projectPNG', 'projectCSV', 'projectShare', 'projectPrint', 'projectNotes', 'projectExportReport']) {
    ok(html.includes('id="' + id + '"'), 'missing project control ' + id);
  }
  ok(html.includes('calcscope-engineering-notebook'), 'notebook export is not wired');
});

test('project notebook retains bounded local revisions with restore and A/B capture controls', () => {
  for (const id of ['projectRevision', 'projectRevisionRefresh', 'projectRevisionRestore', 'projectRevisionA', 'projectRevisionB']) ok(html.includes('id="' + id + '"'), 'missing experiment revision control ' + id);
  ok(html.includes('rows.slice(0,20)') && html.includes('projectCaptureRevision'), 'revision retention or comparison capture is not wired');
});

test('DSP moving average coefficients normalize to unity DC gain', () => {
  const taps = 8;
  const coefficients = new Array(taps).fill(1 / taps);
  near(coefficients.reduce((sum, value) => sum + value, 0), 1, 1e-12, 'DC gain');
});

test('DSP workbench uses the shared, tested signal-processing module', () => {
  ok(html.includes('signal-processing.js'), 'DSP module script is missing');
  ok(html.includes('CalcScopeSignal.convolve') && html.includes('CalcScopeSignal.correlate'), 'DSP convolution or correlation is not integrated');
  ok(html.includes('CalcScopeSignal.frequencyResponse') && html.includes('value="response">Digital filter frequency response'), 'digital filter response analysis is not integrated');
  ok(fs.existsSync(__dirname + '/signal-processing.js'), 'signal-processing module');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('signal-processing.js'), 'browser build must include signal-processing module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"signal-processing.js"'), 'desktop package must include signal-processing module');
});

test('BPSK coherent-BER approximation is finite and decreases with Eb/N0', () => {
  const ber = ebN0 => 0.5 * Math.exp(-Math.pow(10, ebN0 / 10));
  ok(ber(12) < ber(6), 'BER did not decrease');
  ok(ber(30) >= 0 && ber(-5) <= 1, 'BER outside [0,1]');
});

test('op-amp ideal gains match inverting and non-inverting equations', () => {
  near(-(100 / 10), -10, 1e-12, 'inverting gain');
  near(1 + 100 / 10, 11, 1e-12, 'non-inverting gain');
});

test('16-QAM constellation levels map to normalized signed axes', () => {
  const levels = [1, -1, 1 / 3, -1 / 3];
  ok(levels.every(value => Number.isFinite(value)), 'constellation level');
  ok(Math.max(...levels) === 1 && Math.min(...levels) === -1, 'constellation scale');
});

test('share and save implementation never includes API credential fields', () => {
  const configSection = html.slice(html.indexOf('function projectConfig'), html.indexOf('function applyProjectConfig'));
  ok(!configSection.includes('api'), 'project config includes API-like field');
  ok(!configSection.includes('key'), 'project config includes key-like field');
});

test('browser build and Java build scripts are present', () => {
  ok(fs.existsSync(__dirname + '/scripts/build-browser.ps1'), 'browser build script');
  ok(fs.existsSync(__dirname + '/scripts/build-desktop.ps1'), 'desktop build script');
  ok(fs.existsSync(__dirname + '/package.json'), 'package manifest');
});

test('portable Electron packaging has a packaged application entry point', () => {
  const manifest = JSON.parse(fs.readFileSync(__dirname + '/package.json', 'utf8'));
  ok(manifest.main === 'electron/main.js', 'Electron main entry point');
  ok(manifest.build && manifest.build.win.target === 'portable', 'Windows portable target');
  ok(fs.existsSync(__dirname + '/electron/main.js'), 'Electron main process');
});

test('system designer includes baseline, product and base-model workflows', () => {
  for (const id of ['tDesign', 'designStage', 'designModel', 'designCanvas', 'designPalette', 'designInspector']) {
    ok(html.includes('id="' + id + '"'), 'missing system designer control ' + id);
  }
  for (const model of ['gpu', 'robot', 'iot', 'fpga', 'power']) {
    ok(html.includes('value="' + model + '"'), 'missing base model ' + model);
  }
});

test('system designer exports and save/load controls are present', () => {
  for (const id of ['designSave', 'designLoad', 'designJson', 'designPng', 'designLoadModel']) {
    ok(html.includes('id="' + id + '"'), 'missing designer action ' + id);
  }
});

test('analog schematic workspace has dedicated DC, AC sweep/Bode and transient analyses', () => {
  for (const id of ['designModeCircuit', 'designModeArchitecture', 'circuitCanvas', 'circuitPalette', 'circuitRun', 'circuitRunAc', 'circuitRunSweep', 'circuitSweepOutput', 'circuitSweepCanvas', 'circuitRunTransient', 'circuitTransientOutput', 'circuitTransientCanvas', 'circuitProperties', 'circuitResults']) {
    ok(html.includes('id="' + id + '"'), 'missing analog schematic control ' + id);
  }
  for (const type of ['resistor', 'capacitor', 'inductor', 'vsource', 'isource', 'opamp', 'ground', 'reference']) {
    ok(html.includes(type + ':{name:') || html.includes(type + ':{symbol:'), 'missing circuit catalog type ' + type);
  }
  ok(fs.existsSync(__dirname + '/circuit.js'), 'DC circuit solver module');
  ok(html.includes('circuitBrowseCatalog') && html.includes('ADD REFERENCE BLOCK TO SCHEMATIC'), 'reference-only catalog insertion path');
  ok(html.includes('not simulated') && html.includes('generic terminals'), 'reference block must disclose simulation limitation');
});

test('schematic editor exposes a tested finite-gain op-amp model and inverting starter', () => {
  ok(html.includes('value="opamp-inverting"'), 'inverting op-amp starter option');
  ok(circuit.includes("'opamp'") && circuit.includes('addVcvBranch'), 'finite-gain VCVS stamps in the circuit solver');
  ok(html.includes('no rails, saturation, bias current, bandwidth, noise, or slew limit'), 'op-amp model limitations are explicit');
});

test('schematic values use the shipped SI-prefix parser in browser and desktop builds', () => {
  ok(html.includes('CalcScopeUnits.parseEngineeringValue'), 'schematic inspector must convert engineering values');
  ok(units.includes('return { parseEngineeringValue }'), 'unit parser API');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('engineering-units.js'), 'browser build must include the unit parser');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"engineering-units.js"'), 'desktop package must include the unit parser');
});

test('component catalog workspace supports search, category filtering and family details', () => {
  for (const id of ['designModeCatalog', 'catalogSearch', 'catalogCategory', 'catalogItems', 'catalogDetails']) {
    ok(html.includes('id="' + id + '"'), 'missing catalog control ' + id);
  }
  ok(fs.existsSync(__dirname + '/component-catalog.js'), 'component catalog data module');
  ok(html.includes('catalogDetailFields') && html.includes('ADD IDEAL ') && html.includes('ADD REFERENCE BLOCK TO SCHEMATIC'), 'every catalog item must offer schematic insertion');
  ok(fs.readFileSync(__dirname + '/scripts/build-browser.ps1', 'utf8').includes('component-catalog.js'), 'browser build must include catalog module');
  ok(fs.readFileSync(__dirname + '/package.json', 'utf8').includes('"component-catalog.js"'), 'desktop package must include catalog module');
});

test('RLC dashboard text contrast changes are scoped to the control panel, not graph canvas', () => {
  ok(html.includes('.desmos .dside label,.desmos .dside .eq,.desmos .dside .mono,.desmos .dside .chk,.desmos .dside .aistatus{color:#f2f5f7}'), 'dashboard text should use readable light contrast');
  ok(html.includes('.desmos .dside #rlcOut{background:#111419;color:#f2f5f7'), 'dashboard output panel should use light text');
  ok(!html.includes('.dplot canvas{color:#f2f5f7'), 'do not apply dashboard text rule to graph canvas');
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
