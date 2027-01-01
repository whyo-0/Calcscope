# Changelog

## Unreleased

- Added an interactive system and machinery designer with baseline/product stages.
- Added GPU, robotics, IoT, FPGA and bench power-supply base models.
- Added component dragging, wire creation, property editing, power/thermal estimates and JSON/PNG export.
- Added a distinct analog schematic editor with resistor, capacitor, inductor, DC source and ground parts, editable terminal wiring, starter circuits, local save/load and PNG/JSON export.
- Added ideal DC modified-nodal analysis for node voltages, branch currents and power, with explicit floating-network and invalid-value errors.
- Added independent reference tests for resistor-divider, capacitor-open and inductor-short DC cases.
- Added a searchable component catalog covering 343 families in 23 categories, with 19 engineering-reference fields and explicit part-specific/unsupported-model boundaries.
- Added insertion for all catalog families: supported ideal R/C/L parts and reference-only blocks with bounded generic terminals for unsupported models; DC analysis refuses those blocks explicitly.
- Added a scoped RLC dashboard contrast improvement without changing the graph canvas.
- Added a TypeScript Vercel Gemini proxy and frontend provider option; API keys stay server-side, and live deployment is not yet configured or verified.
- Added automated regression coverage for catalog insertion boundaries, RLC panel-only contrast and mocked Gemini proxy behavior.
- Restored the Java Swing scope, trigger, PID and AI provider modules, with encrypted local credentials and a passing desktop regression suite.
- Added a permanent checklist for all 48 requested UI motion effects and their implementation, data, testing, performance and accessibility requirements.
- Suspended the landing animation when the engineering workspace or browser tab is hidden, and added a reduced-motion scheduler regression test.
- Added a dependency-free Node static server and Playwright Chromium smoke tests for navigation, solver-backed current-flow motion, reduced-motion settings, page errors and responsive overflow.
- Added per-node KCL residuals to ideal DC results, explicitly labeled as an internal solver consistency check.
- Added single-frequency ideal AC phasor analysis to the analog schematic solver, with RMS source convention and RC/RL corner-frequency reference tests.
- Added a shared signal-processing module with inverse FFT, bounded linear convolution, full cross-correlation, and a generated-signal autocorrelation view.
- Added a deterministic 8-bit educational CPU with single-step/run/reset controls, arithmetic and logic instructions, byte memory, conditional jumps, flags and output.
- Added a bounded browser ML workbench with seeded waveform classification and engineering-regression neural-network training plus a one-class Gaussian anomaly detector; it reports held-out metrics and visualizes loss, topology, scores and confusion matrices.
- Added local CSV import for ML classification, regression and anomaly tasks, with explicit schemas, row/value limits, training-only supervised normalization and no dataset upload or persistence.
- Added a same-seed supervised model-size comparison for 4, 8 and 12 hidden units, with held-out metrics and an aggregate computation budget.
- Added backward-Euler transient analysis and selectable voltage/current traces to the analog schematic editor, with RC/RL/RLC reference cases and local workload bounds.
- Added a bounded logarithmic AC sweep to the schematic editor with selectable node-voltage Bode magnitude/phase plots and an analytical RC cutoff regression.

- Added unified browser design system, command palette and shared laboratory AI controls.
- Added DSP, communication, analog, digital, project, export and share workspaces.
- Added local feedback JSON export.
- Added browser build scripts and Electron wrapper configuration.
- Added RC/RL closed-form first-order response support.
- Added engineering validation and architecture documentation.
- Current local regression evidence: 70 browser/core, 17 ECE, 44 Java, 7 mocked Gemini API and 10 Playwright E2E checks pass.

## 1.0.0

- Established the original calculus scope, PID, RLC, graphing, FFT, ADC and timing laboratories.
