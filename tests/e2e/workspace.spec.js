'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('fs');

test('workspace navigation works and honors reduced motion', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const transitionDurations = await page.locator('#slide').evaluate(element =>
    getComputedStyle(element).transitionDuration.split(',').map(value => parseFloat(value))
  );
  expect(Math.max(...transitionDurations)).toBeLessThan(0.001);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const normalDurations = await page.locator('#slide').evaluate(element =>
    getComputedStyle(element).transitionDuration.split(',').map(value => parseFloat(value))
  );
  expect(Math.max(...normalDurations)).toBeGreaterThanOrEqual(0.6);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  const navigation = page.getByRole('navigation', { name: 'Primary labs' });
  await expect(navigation).toBeVisible();
  await expect(page.getByRole('button', { name: /Enter Scope/ })).toBeHidden();

  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DSP', exact: true }).click();
  await expect(page.locator('#labTitle')).toHaveText('DIGITAL SIGNAL PROCESSING');
  expect(pageErrors).toEqual([]);
});

test('landing and engineering workspace fit common viewport widths', async ({ page }) => {
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const landingWidth = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth
    }));
    expect(landingWidth.scroll).toBeLessThanOrEqual(landingWidth.client + 1);

    await page.getByRole('button', { name: /Enter Scope/ }).click();
    await expect(page.getByRole('navigation', { name: 'Primary labs' })).toBeVisible();
    const workspaceWidth = await page.locator('#app').evaluate(element => ({
      client: element.clientWidth,
      scroll: element.scrollWidth
    }));
    expect(workspaceWidth.scroll).toBeLessThanOrEqual(workspaceWidth.client + 1);
  }
});

test('DC schematic current-flow indicators honor reduced motion', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'DESIGN' }).click();
  await page.locator('#circuitModel').selectOption('divider');
  await page.getByRole('button', { name: 'LOAD STARTER' }).click();
  await page.getByRole('button', { name: 'SIMULATE DC' }).click();

  await expect(page.locator('#circuitResults')).toContainText('Component results:');
  await expect(page.locator('#circuitResults')).toContainText('Internal KCL residuals');
  await expect(page.locator('#circuitFlowStatus')).toContainText('Moving particles show conventional current');
  expect(await page.evaluate(() => circuitFlowRaf !== null)).toBe(true);

  await page.getByRole('button', { name: 'ECE LABS' }).click();
  expect(await page.evaluate(() => circuitFlowRaf === null)).toBe(true);
  await page.getByRole('button', { name: 'DESIGN' }).click();
  expect(await page.evaluate(() => circuitFlowRaf !== null)).toBe(true);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#circuitFlowStatus')).toContainText('Static arrows show conventional current');
  expect(await page.evaluate(() => circuitFlowRaf === null)).toBe(true);
  expect(pageErrors).toEqual([]);
});

test('AC schematic analysis reports an RC cutoff phasor', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'DESIGN' }).click();
  await page.locator('#circuitModel').selectOption('rc');
  await page.getByRole('button', { name: 'LOAD STARTER' }).click();
  await page.locator('#circuitAcFrequency').fill(String(1 / (2 * Math.PI * 1000 * 1e-6)));
  await page.getByRole('button', { name: 'SIMULATE AC' }).click();

  await expect(page.locator('#circuitResults')).toContainText('IDEAL AC PHASOR RESPONSE AT');
  await expect(page.locator('#circuitResults')).toContainText('N2 = 3.5355 ∠ -45.00° V');
  await expect(page.locator('#circuitResults')).toContainText('one frequency point only');
  expect(await page.evaluate(() => circuitFlowRaf === null)).toBe(true);
  expect(pageErrors).toEqual([]);
});

test('AC schematic frequency sweep plots the RC Bode response', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'DESIGN' }).click();
  await page.locator('#circuitModel').selectOption('rc');
  await page.getByRole('button', { name: 'LOAD STARTER' }).click();
  const cutoff = 1 / (2 * Math.PI * 1000 * 1e-6);
  await page.locator('#circuitSweepStart').fill(String(cutoff / 100));
  await page.locator('#circuitSweepStop').fill(String(cutoff * 100));
  await page.locator('#circuitSweepPoints').fill('101');
  await page.getByRole('button', { name: 'AC SWEEP / BODE' }).click();

  await expect(page.locator('#circuitResults')).toContainText('IDEAL AC BODE SWEEP');
  await expect(page.locator('#circuitResults')).toContainText('At 159.15 Hz: 3.5355 ∠ -45.00° V');
  await expect(page.locator('#circuitSweepOutput')).toHaveValue('N2');
  await expect(page.locator('#circuitSweepCanvas')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('schematic transient analysis plots a backward-Euler RC step response', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'DESIGN' }).click();
  await page.locator('#circuitModel').selectOption('rc');
  await page.getByRole('button', { name: 'LOAD STARTER' }).click();
  await page.locator('#circuitTransientStop').fill('0.01');
  await page.locator('#circuitTransientSteps').fill('400');
  await page.getByRole('button', { name: 'SIMULATE TRANSIENT' }).click();

  await expect(page.locator('#circuitResults')).toContainText('IDEAL TRANSIENT RESPONSE · BACKWARD EULER');
  await expect(page.locator('#circuitResults')).toContainText('Selected trace at stop time: 4.99974');
  await expect(page.locator('#circuitTransientCanvas')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('schematic inverting op-amp starter solves a bounded closed-loop gain', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'DESIGN' }).click();
  await page.locator('#circuitModel').selectOption('opamp-inverting');
  await page.getByRole('button', { name: 'LOAD STARTER' }).click();
  await page.getByRole('button', { name: 'SIMULATE DC' }).click();
  await expect(page.locator('#circuitResults')).toContainText('U1 (Finite-gain op-amp): V = -9.99');
  await expect(page.locator('#circuitResults')).toContainText('finite-gain VCVS without power rails');
  expect(pageErrors).toEqual([]);
});

test('schematic accepts SI-prefixed component values and converts them to base SI', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'DESIGN' }).click();
  await page.locator('#circuitModel').selectOption('divider');
  await page.getByRole('button', { name: 'LOAD STARTER' }).click();
  await page.evaluate(() => {
    circuit.selected = circuit.components.find(part => part.label === 'R1').id;
    circuitPropertiesRefresh();
  });
  await page.locator('#circuitValue').fill('4.7 kΩ');
  await expect.poll(() => page.evaluate(() => circuit.components.find(part => part.label === 'R1').value)).toBe(4700);
  await page.getByRole('button', { name: 'SIMULATE DC' }).click();
  await expect(page.locator('#circuitResults')).toContainText('R2 (Resistor): V = 0.877193 V');
  expect(pageErrors).toEqual([]);
});

test('DSP workbench plots autocorrelation from its generated input samples', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DSP', exact: true }).click();
  await page.locator('#dspView').selectOption('correlation');

  await expect(page.locator('#labTitle')).toHaveText('DIGITAL SIGNAL PROCESSING');
  await expect(page.locator('#labOut')).toContainText('Unnormalized autocorrelation at zero lag:');
  expect(pageErrors).toEqual([]);
});

test('DSP workbench plots FIR and EMA magnitude and phase frequency responses', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DSP', exact: true }).click();
  await page.locator('#dspFilter').selectOption('custom');
  await page.locator('#dspCoeffs').fill('0.5,0.5');
  await page.locator('#dspView').selectOption('response');
  await expect(page.locator('#labOut')).toContainText('Filter response at DC / Nyquist: 1.0000 / 0.0000');
  await page.locator('#dspFilter').selectOption('ema');
  await page.locator('#dspAlpha').fill('0.2');
  await expect(page.locator('#labOut')).toContainText('Filter response at DC / Nyquist: 1.0000 / 0.1111');
  expect(pageErrors).toEqual([]);
});

test('educational CPU steps and runs its program through memory and output', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DIGITAL DESIGN' }).click();
  await page.locator('#digitalMode').selectOption('cpu');

  await expect(page.locator('#digitalCpuControls')).toBeVisible();
  await page.getByRole('button', { name: 'STEP' }).click();
  await expect(page.locator('#labOut')).toContainText('instructions executed: 1');
  await page.getByRole('button', { name: 'RUN' }).click();
  await expect(page.locator('#labOut')).toContainText('Output port: 12');
  await expect(page.locator('#labOut')).toContainText('Status: halted');
  await page.getByRole('button', { name: 'RESET CPU' }).click();
  await expect(page.locator('#labOut')).toContainText('instructions executed: 0');
  expect(pageErrors).toEqual([]);
});

test('digital counter wraps and FSM emits a pulse on a sampled rising input', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DIGITAL DESIGN' }).click();

  await page.locator('#digitalMode').selectOption('counter');
  await page.getByRole('button', { name: 'CLOCK EDGE' }).click();
  await expect(page.locator('#labOut')).toContainText('Count: 1 (0001)');
  await page.getByRole('button', { name: 'RESET STATE' }).click();
  await expect(page.locator('#labOut')).toContainText('Count: 0 (0000)');

  await page.locator('#digitalMode').selectOption('fsm');
  await page.locator('#digitalA').check();
  await page.getByRole('button', { name: 'CLOCK EDGE' }).click();
  await expect(page.locator('#labOut')).toContainText('Output pulse Y: 1');
  await page.getByRole('button', { name: 'CLOCK EDGE' }).click();
  await expect(page.locator('#labOut')).toContainText('Output pulse Y: 0');
  await expect(page.locator('#labEvidence')).toContainText('VERIFIED BEHAVIOR');
  await page.getByRole('tab', { name: 'COMMUNICATIONS' }).click();
  await expect(page.locator('#labEvidence')).toContainText('EXPERIMENTAL');
  await expect(page.locator('#labEvidence')).toContainText('BER curves are approximations');
});

test('ML workbench trains and reports held-out waveform classification and regression', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'ML LAB' }).click();
  await page.locator('#mlTrain').click();
  await expect(page.locator('#labTitle')).toHaveText('MACHINE LEARNING LAB');
  await expect(page.locator('#labOut')).toContainText('Validation accuracy:');
  await expect(page.locator('#labOut')).toContainText('majority-class baseline:');
  await page.locator('#mlPredict').click();
  await expect(page.locator('#mlPredictionResult')).toContainText('Prediction:');
  const classificationDownloadPromise = page.waitForEvent('download');
  await page.locator('#mlExport').click();
  expect((await classificationDownloadPromise).suggestedFilename()).toBe('calcscope-classification-model.json');

  await page.locator('#mlTask').selectOption('regression');
  await page.locator('#mlTrain').click();
  await expect(page.locator('#labOut')).toContainText('Held-out MSE:');
  await expect(page.locator('#labOut')).toContainText('mean-baseline MSE:');
  await page.locator('#mlPredict').click();
  await expect(page.locator('#mlPredictionResult')).toContainText('Prediction:');

  await page.locator('#mlTask').selectOption('classification');
  await page.locator('#mlTrain').click();
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectName').fill('ML reproducibility');
  await page.locator('#projectSave').click();
  await page.getByRole('tab', { name: 'ML LAB' }).click();
  await page.locator('#mlTask').selectOption('regression');
  await page.locator('#mlTrain').click();
  page.once('dialog', dialog => dialog.accept('ML reproducibility'));
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectLoad').click();
  await page.getByRole('tab', { name: 'ML LAB' }).click();
  await expect(page.locator('#labOut')).toContainText('Waveform classification');
  await page.locator('#mlTask').selectOption('anomaly');
  await page.locator('#mlTrain').click();
  await expect(page.locator('#mlAnomalyControls')).toBeVisible();
  await expect(page.locator('#labOut')).toContainText('Precision:');
  await expect(page.locator('#labOut')).toContainText('recall:');
  expect(pageErrors).toEqual([]);
});

test('ML workbench imports a local CSV and trains without a network service', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'ML LAB' }).click();
  await page.locator('#mlTask').selectOption('regression');

  const rows = ['x,y'];
  for (let i = 0; i < 60; i++) {
    const x = -1 + 2 * i / 59;
    rows.push(`${x},${1.8 * x + 0.35}`);
  }
  await page.locator('#mlCsv').setInputFiles({
    name: 'local-linear.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(rows.join('\n'))
  });
  await expect(page.locator('#labOut')).toContainText('Loaded 60 CSV samples');
  await page.locator('#mlTrain').click();

  await expect(page.locator('#labOut')).toContainText('Data source: Imported CSV');
  await expect(page.locator('#labOut')).toContainText('48 train / 12 validation samples');
  await page.locator('#mlPredict').click();
  await expect(page.locator('#mlPredictionResult')).toContainText('Prediction:');
  const modelDownloadPromise = page.waitForEvent('download');
  await page.locator('#mlExport').click();
  expect((await modelDownloadPromise).suggestedFilename()).toBe('calcscope-regression-model.json');
  await page.locator('#mlCompare').click();
  await expect(page.locator('#labOut')).toContainText('Imported CSV');
  await expect(page.locator('#labOut')).toContainText('4 hidden units');
  await expect(page.locator('#labOut')).toContainText('12 hidden units');
  expect(pageErrors).toEqual([]);
});

test('control systems lab plots closed-loop responses and restores saved model settings', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'CONTROL SYSTEMS' }).click();

  await page.locator('#controlDamping').evaluate(element => {
    element.value = '0';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('#labOut')).toContainText('FIRST-ORDER CONTINUOUS-TIME TRANSFER FUNCTION');
  await expect(page.locator('#labOut')).toContainText('DC gain: 0.66667');
  await expect(page.locator('#labCv')).toBeVisible();

  await page.locator('#controlOrder').selectOption('second');
  await page.locator('#controlDamping').fill('0.7');
  await page.locator('#controlWn').fill('12');
  await expect(page.locator('#labOut')).toContainText('SECOND-ORDER CONTINUOUS-TIME TRANSFER FUNCTION');
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectName').fill('Control feedback model');
  await page.locator('#projectNotes').fill('Compare the measured settling value with the first-order time constant.');
  await page.locator('#projectSave').click();
  const reportDownloadPromise = page.waitForEvent('download');
  await page.locator('#projectExportReport').click();
  const reportDownload = await reportDownloadPromise;
  const report = JSON.parse(fs.readFileSync(await reportDownload.path(), 'utf8'));
  expect(report.experiment.mode).toBe('control');
  expect(report.experiment.notes).toBe('Compare the measured settling value with the first-order time constant.');
  expect(report.calculatedSummary).toContain('SECOND-ORDER CONTINUOUS-TIME TRANSFER FUNCTION');

  await page.getByRole('tab', { name: 'CONTROL SYSTEMS' }).click();
  await page.locator('#controlOrder').selectOption('first');
  await page.locator('#controlTau').fill('0.8');
  page.once('dialog', dialog => dialog.accept('Control feedback model'));
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectLoad').click();
  await page.getByRole('tab', { name: 'CONTROL SYSTEMS' }).click();
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await expect(page.locator('#projectNotes')).toHaveValue('Compare the measured settling value with the first-order time constant.');
  await expect(page.locator('#controlOrder')).toHaveValue('second');
  await expect(page.locator('#controlDamping')).toHaveValue('0.7');
  await expect(page.locator('#controlWn')).toHaveValue('12');
  expect(pageErrors).toEqual([]);
});

test('semiconductor lab plots device curves and reports CMOS delay and power estimates', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'SEMICONDUCTORS' }).click();
  await expect(page.locator('#labOut')).toContainText('PN diode · Shockley equation');

  await page.locator('#semiModel').selectOption('nmos');
  await expect(page.locator('#labOut')).toContainText('NMOS long-channel square-law model');
  await expect(page.locator('#labOut')).toContainText('saturation');

  await page.locator('#semiModel').selectOption('cmos');
  await expect(page.locator('#labOut')).toContainText('CMOS inverter · long-channel square-law NMOS/PMOS pair');
  await expect(page.locator('#labOut')).toContainText('Dynamic power at 50% activity');
  await expect(page.locator('#labCv')).toBeVisible();

  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectName').fill('CMOS inverter exercise');
  await page.locator('#projectSave').click();
  await page.getByRole('tab', { name: 'SEMICONDUCTORS' }).click();
  await page.locator('#semiModel').selectOption('diode');
  page.once('dialog', dialog => dialog.accept('CMOS inverter exercise'));
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectLoad').click();
  await page.getByRole('tab', { name: 'SEMICONDUCTORS' }).click();
  await expect(page.locator('#semiModel')).toHaveValue('cmos');
  await expect(page.locator('#labOut')).toContainText('CMOS inverter · long-channel square-law NMOS/PMOS pair');
  expect(pageErrors).toEqual([]);
});

test('project notebook saves, compares and restores local experiment revisions', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DIGITAL DESIGN' }).click();
  await page.locator('#digitalMode').selectOption('counter');
  await page.getByRole('button', { name: 'CLOCK EDGE' }).click();
  await page.getByRole('button', { name: 'CLOCK EDGE' }).click();
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectName').fill('Revision history test');
  await page.locator('#projectSave').click();

  await page.getByRole('tab', { name: 'DIGITAL DESIGN' }).click();
  await page.getByRole('button', { name: 'CLOCK EDGE' }).click();
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectSave').click();
  await expect(page.locator('#projectRevision option')).toHaveCount(2);

  await page.locator('#projectRevision').selectOption('1');
  await page.locator('#projectRevisionA').click();
  await page.locator('#projectRevision').selectOption('0');
  await page.locator('#projectRevisionB').click();
  await page.locator('#projectCompare').click();
  await expect(page.locator('#projectCompareOut')).toContainText('"counter": 2');
  await expect(page.locator('#projectCompareOut')).toContainText('"counter": 3');

  await page.locator('#projectRevision').selectOption('1');
  await page.locator('#projectRevisionRestore').click();
  await page.getByRole('tab', { name: 'DIGITAL DESIGN' }).click();
  await expect(page.locator('#labOut')).toContainText('Count: 2 (0010)');
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.evaluate(() => {
    for (let revision = 0; revision < 21; revision++) {
      document.getElementById('projectNotes').value = 'revision ' + revision;
      projectSave();
    }
  });
  await expect(page.locator('#projectRevision option')).toHaveCount(20);
  expect(pageErrors).toEqual([]);
});

test('math workspace compares numerical ODE methods with analytical references', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'GRAPH' }).click();
  await page.locator('#graphMode').selectOption('ode');
  await page.locator('#odeModel').selectOption('logistic');
  await page.locator('#graphPlot').click();
  await expect(page.locator('#graphOut')).toContainText('y′ = r y (1 − y/K)');
  await expect(page.locator('#graphOut')).toContainText('Maximum absolute error on the step grid:');
  await expect(page.locator('#graph2Cv')).toBeVisible();
  await page.locator('#odeMethod').selectOption('euler');
  await page.locator('#odeModel').selectOption('oscillator');
  await page.locator('#odeVelocity').fill('0.5');
  await page.locator('#graphPlot').click();
  await expect(page.locator('#graphOut')).toContainText('x″ + ω²x = 0');
  await expect(page.locator('#graphOut')).toContainText('Final velocity:');
  expect(pageErrors).toEqual([]);
});

test('math workspace provides guided exercises with checked answers, hints and solutions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'GRAPH' }).click();

  await expect(page.locator('#mathExercisePrompt')).toContainText('find f′(0)');
  await page.locator('#mathExerciseAnswer').fill('0');
  await page.locator('#mathExerciseCheck').click();
  await expect(page.locator('#mathExerciseFeedback')).toContainText('Not quite');
  await page.locator('#mathExerciseHint').click();
  await expect(page.locator('#mathExerciseFeedback')).toContainText('cos(x)');
  await page.locator('#mathExerciseAnswer').fill('1');
  await page.locator('#mathExerciseCheck').click();
  await expect(page.locator('#mathExerciseFeedback')).toContainText('Correct');

  await page.locator('#mathExercise').selectOption('cubic-integral');
  await page.locator('#mathExerciseSolution').click();
  await expect(page.locator('#mathExerciseFeedback')).toContainText('F(2) − F(0)');
});

test('math workspace plots sampled parametric and polar curves at equal scale', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'GRAPH' }).click();
  await page.locator('#graphMode').selectOption('parametric');
  await page.locator('#graphPlot').click();
  await expect(page.locator('#graphOut')).toContainText('x(t) = cos(t)');
  await expect(page.locator('#graphOut')).toContainText('y(t) = sin(t)');
  const circleStart = await page.evaluate(() => [graph.data.curve.x[0], graph.data.curve.y[0]]);
  expect(circleStart[0]).toBeCloseTo(1, 8);
  expect(circleStart[1]).toBeCloseTo(0, 8);
  await page.locator('#graphMode').selectOption('polar');
  await page.locator('#curvePolarFn').fill('1 + cos(3*t)');
  await page.locator('#graphPlot').click();
  await expect(page.locator('#graphOut')).toContainText('Curve type: polar');
  await expect(page.locator('#graphOut')).toContainText('x = r(θ) cos(θ)');
  const polarStart = await page.evaluate(() => [graph.data.curve.x[0], graph.data.curve.y[0]]);
  expect(polarStart[0]).toBeCloseTo(2, 8);
  expect(polarStart[1]).toBeCloseTo(0, 8);
  await expect(page.locator('#graph2Cv')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('math workspace computes a finite-window Laplace transform from a custom signal', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'GRAPH' }).click();
  await page.locator('#graphMode').selectOption('laplace');
  await page.locator('#laplaceFn').fill('exp(-t)');
  await page.locator('#laplaceTimeSamples').fill('1600');
  await page.locator('#graphPlot').click();
  await expect(page.locator('#graphOut')).toContainText('One-sided finite-window Laplace transform');
  await expect(page.locator('#graphOut')).toContainText('F(0.00000)');
  const firstValue = await page.evaluate(() => graph.data.laplace.values[0]);
  expect(firstValue).toBeCloseTo(1 - Math.exp(-10), 5);
  await expect(page.locator('#graph2Cv')).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('DSP workbench generates AM and FM waveforms with bounded carrier settings', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DSP', exact: true }).click();
  await page.locator('#dspSignal').selectOption('am');
  await expect(page.locator('#dspModulationControls')).toBeVisible();
  await expect(page.locator('#dspFreqLabel')).toHaveText('Carrier frequency (Hz)');
  await expect(page.locator('#labOut')).toContainText('AM modulation');
  await expect(page.locator('#labCv')).toBeVisible();
  await page.locator('#dspSignal').selectOption('fm');
  await page.locator('#dspModIndex').fill('2');
  await expect(page.locator('#labOut')).toContainText('FM modulation');
  await expect(page.locator('#labOut')).toContainText('peak deviation: 20.000 Hz');
  expect(pageErrors).toEqual([]);
});

test('DSP workbench designs and visualizes a windowed low-pass FIR filter', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /Enter Scope/ }).click();
  await page.getByRole('button', { name: 'ECE LABS' }).click();
  await page.getByRole('tab', { name: 'DSP', exact: true }).click();
  await page.locator('#dspFilter').selectOption('designed');
  await expect(page.locator('#dspDesignControls')).toBeVisible();
  await page.locator('#dspDesignTaps').fill('31');
  await page.locator('#dspCutoff').fill('25');
  await page.locator('#dspDesignWindow').selectOption('blackman');
  await page.locator('#dspView').selectOption('response');
  await expect(page.locator('#labOut')).toContainText('Filter: designed');
  await expect(page.locator('#labOut')).toContainText('DC gain approximation: 1.0000');
  await expect(page.locator('#labCv')).toBeVisible();
  await page.locator('#dspDesignTaps').fill('30');
  await expect(page.locator('#labOut')).toContainText('odd integer from 3 to 63');
  await page.locator('#dspDesignTaps').fill('31');
  await page.locator('#dspCutoff').fill('37');
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectName').fill('Windowed FIR project test');
  await page.locator('#projectSave').click();
  await page.getByRole('tab', { name: 'DSP', exact: true }).click();
  await page.locator('#dspDesignTaps').fill('21');
  await page.locator('#dspCutoff').fill('40');
  await page.getByRole('tab', { name: 'PROJECTS' }).click();
  await page.locator('#projectRevision').selectOption('0');
  await page.locator('#projectRevisionRestore').click();
  await page.getByRole('tab', { name: 'DSP', exact: true }).click();
  await expect(page.locator('#dspDesignTaps')).toHaveValue('31');
  await expect(page.locator('#dspCutoff')).toHaveValue('37');
  await expect(page.locator('#dspDesignWindow')).toHaveValue('blackman');
  expect(pageErrors).toEqual([]);
});
