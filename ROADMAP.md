# CalcScope Roadmap

## Staged engineering platform plan

Keep the current static HTML/CSS/vanilla-JavaScript app as the GitHub Pages frontend. Reuse its tested browser math/signal functions, `circuit.js` DC modified-nodal solver, `component-catalog.js`, project JSON, and existing graphs; add labs as small modules with documented input/output contracts rather than duplicating solvers. Target sophomore-undergraduate depth: KCL/KVL, complex impedance and phasors, Fourier analysis, Boolean algebra, state/timing behavior, first-order transistor models, train/validation splits, loss and generalization.

| Stage | Core deliverable | Appropriate implementation | Verification and boundary |
|---|---|---|---|
| 0. Shared interface and workflow | Align lab workspaces to the existing small set of layout edges, readable control sizing, stable page geometry, accessible focus, reduced-motion behavior and consistent titles/previews; local notebook notes/results and JSON export are implemented; the math graph supports parametric/polar curves, bounded ODE solving and finite-window Laplace transforms | Existing CSS/vanilla JS; keep canvas motion tied to calculated values | Keyboard/responsive review; exact ODE references, transform quadrature checks and known curve geometry; no horizontal page scroll; don't add motion libraries until a real 3D/timeline need is demonstrated |
| 1. Catalog/editor foundation — implemented | Insert every family; ideal supported R/C/L, explicit non-simulated reference blocks otherwise | Existing browser JavaScript | Tests validate bounded generic terminals and explicit solver rejection; live UI deployment still needs hosting |
| 2. Signal and digital measurement | Reuse FFT, waveform sampling and existing digital traces; add multi-channel logic analyzer, edge/clock measurements and triggers; FFT supports rectangular/Hann/Hamming/Blackman windows and phase-controlled channel comparison; DSP generates bounded AM/FM, designs windowed-sinc FIR low-pass coefficients and computes FIR/EMA magnitude/phase response | Browser JavaScript and Canvas | Known edge times/frequencies, normalized windowed sine amplitudes, analytical modulation equations, symmetry/DC-normalization checks, z-domain filter response and truth cases with tolerance; traces must be real generated inputs |
| 3. Circuit depth | Ideal DC, single-frequency AC, bounded transient RC/RL/RLC, logarithmic AC sweeps/Bode, and a finite-gain three-terminal op-amp VCVS are implemented; add selected diode/MOS models | Existing JS solver first; investigate ngspice/WASM or isolated backend before claiming SPICE | Analytical references and solver cross-checks; no unsupported device claims |
| 4. CMOS fundamentals | Ideal NMOS triode/saturation curves and a square-law CMOS inverter transfer with load, delay and switching-power estimates are implemented; add complementary gate behavior and broader device effects | Browser numerical models with explicit assumptions | Compare region equations and logic truth cases; never imply foundry/SPICE accuracy |
| 5. Digital verification and architecture | Boolean gates including inversion, an interactive clock-stepped 4-bit counter, sampled rising-edge FSM, setup/hold timing, and educational CPU are implemented; testbenches and memory/cache concepts remain | Browser models for bounded demonstrations; actual HDL only through compiler service/WASM | Exhaustive gate truth tables, sequential reference traces and CPU tests; distinguish behavioral model vs compiler execution |
| 6. ASIC, FPGA and PCB workflow | RTL editor, real Icarus/Verilator/Yosys runs, then mapped logic; KiCad-compatible handoff | Secure isolated backend or supported WASM builds; OpenROAD only when actually deployed | Preserve compiler logs/tool versions; distinguish RTL sim, synthesis, P&R and fabrication; no arbitrary cloud shell |
| 7. Control, communications, memory and power | Transfer functions/PID, modulation/noise, memory hierarchy/latency, switched converter demonstrations | Reuse common signal/graph functions; separate model modules | Exact reference cases; converters are educational models, never safety advice |
| 8. AI copilot — secure explanation proxy implemented; live deployment pending | Gemini explains selected computed context; later add structured allow-listed proposals and user approval before mutations | TypeScript Vercel serverless API, Gemini key only in Vercel environment; GitHub Pages calls configured API URL | Local mocked API tests; still needs deployed health/smoke test with server-side secret; current assistant cannot mutate circuits or run tools, and model text never substitutes for solver results |
| 9. ML and TinyML | Browser-native seeded waveform classifier and engineering-regression MLP plus a one-class Gaussian anomaly detector report held-out metrics; bounded local CSV import, same-split model-size comparison, and supervised-model JSON export/inference are implemented | Dependency-free JavaScript for small bounded exercises; evaluate an isolated Python service for larger datasets; consider PyTorch later | Fixed seeds, CSV schema/size limits, held-out metrics, exported-model inference and shape validation, comparison workload limits, and synthetic reference relationships are tested; imported data does not establish real-world generalization |
| 10. Performance path | Move a demonstrated bottleneck—not ordinary UI or small models—to native/WASM kernels | C++/WebAssembly for profiled hot loops; retain JS API boundary | Compare numerical outputs against reference implementation and measure speed before adopting |

**Deployment and security constraints:** GitHub Pages serves static assets only; it cannot hold the Gemini key, run Python jobs, or execute native Yosys/Verilator/OpenROAD binaries. Vercel can host a TypeScript API route for Gemini, but is not assumed to be the long-running ML training/EDA host. A separate Python service is deferred until a bounded ML workload exists. The browser sends selected context; the API enforces exact-origin CORS, request/prompt/output bounds and an upstream timeout, and does not log keys or full prompts. CORS is not authentication or distributed rate limiting; configure Vercel Firewall or an equivalent rate-control service before public launch. Local-only mode remains available. Deployment remains unverified until configured environment variables and live requests are tested.

**Near-term implementation boundary:** reference-only catalog insertion, RLC dashboard readability, phase-aware two-channel signal analysis, a deterministic educational CPU, bounded synthetic-data ML training/detection, local CSV import, supervised model-size comparison, control-system reference models, semiconductor device curves, supervised model export/inference, and local engineering notes/report export are implemented and locally tested. Continue with logic-analyzer improvements and verified testbench/simulation outputs. Defer heavyweight Motion/GSAP/Three.js, PyTorch/TensorFlow, Optuna, and C++/WASM until an implemented feature needs them and can be measured and validated.

## P0 — credibility

- [x] Restore buildable Java desktop sources and verify its scope, trigger, PID and provider tests.
- [x] Suspend the landing animation outside the visible landing page and for hidden tabs or reduced-motion preferences.
- [x] Add Playwright smoke coverage for navigation, reduced-motion transitions, runtime errors and viewport overflow.
- [ ] Add screenshot comparisons and keyboard/focus/assistive-technology review.
- [x] Add independent RC/RL analytical verification.
- [x] Retain and label communication BER approximations as experimental.
- [x] Add inverse FFT, convolution and correlation operations with analytical regression tests.
- [x] Separate experimental modules from verified cases and state their limits in the ECE lab UI.

## P1 — shared engineering engine

- [ ] Move browser laboratory calculations into a dedicated tested module.
- [x] Add finite-value, unit-aware SI-prefix parsing and base-unit conversion for schematic components and op-amp gain.
- [x] Add phase margin, gain margin and pole reference tests for the supported control-system forms.
- [x] Add an analog schematic canvas and ideal DC netlist solver for R/C/L, independent sources and ground.
- [x] Report per-node DC KCL residuals as an internal solver consistency check; this is not an independent simulator comparison.
- [x] Add single-frequency ideal AC phasor analysis with an RC cutoff reference test.
- [x] Add a bounded backward-Euler transient solver for ideal R/C/L and independent sources, with RC/RL/RLC analytical references.
- [x] Add searchable family-level entries for the supplied component inventory with explicit unsupported/part-specific data labels.
- [x] Add a deterministic educational 8-bit CPU with step/run/reset, four registers, byte memory, ALU flags, jumps and output.
- [x] Extend the schematic solver to bounded AC frequency sweeps with selectable node-voltage Bode magnitude/phase plots.
- [x] Add bounded first-/second-order control transfer models with unity feedback, step/impulse responses, poles, stability and sampled Bode/margin estimates.
- [x] Add bounded Euler, midpoint RK2 and RK4 solvers for exponential, logistic and harmonic-oscillator initial-value problems, plotted against analytical references with grid-error reporting.
- [x] Add sampled parametric and polar curve plotting with a safe single-parameter expression parser and equal-axis scaling.
- [x] Add bounded one-sided finite-window Laplace transform approximation for arbitrary supported time-domain expressions.
- [x] Add single-tone AM and FM waveform generation with modulation equations, baseband visualization and Nyquist-sideband validation.
- [x] Add normalized windowed-sinc FIR low-pass design with bounded odd tap counts and selectable standard windows.
- [x] Add a finite-gain three-terminal op-amp VCVS to schematic DC, AC and transient analysis, with an inverting-amplifier starter and explicit limitations.
- [ ] Add a trusted external reference comparison for schematic simulation.
- [ ] Populate verified pinouts, limits, datasheets and SPICE models for selected manufacturer part numbers.

## P2 — user workflow

- [x] Add guided calculus exercises with answer checking, hints and worked solutions.
- [ ] Add formal issue submission without telemetry.
- [x] Add local experiment history and revision comparison (bounded revisions, restore, and A/B capture).
- [x] Configure the Electron application entry point and verify portable Windows packaging.

## P3 — real-world validation

- [ ] Reproduce selected examples against LTspice or another trusted reference.
- [ ] Run student usability sessions.
- [ ] Publish a public verification table.
