# CalcScope Validation Report

## Status legend

- **Verified**: checked with an independent analytical or known reference case and a tolerance.
- **Partial**: core equations or inputs work, but not every feature has independent verification.
- **Experimental**: educational visualization that must not be used as a production engineering result.
- **Unsupported**: explicitly not claimed or simulated.

| Simulation | Implementation | Status | Evidence | Known limitation |
|---|---|---|---|---|
| RC transient | Closed-form `vC(t) = V(1-exp(-t/RC))` | Verified | Independent browser tests at initial condition, one tau and 10 tau | Ideal lumped source; no parasitics |
| RL transient | Closed-form `i(t) = V/R(1-exp(-Rt/L))` | Verified | Independent browser tests at initial condition, one tau and 10 tau | Ideal lumped source; no winding resistance |
| Analog schematic DC | Modified nodal analysis in `circuit.js` | Verified for supported ideal DC networks | Independent 5 V resistor-divider KCL/Ohm's-law reference; RC open-circuit and RL short-circuit limiting cases; per-node internal KCL residual report | Ideal components only; floating/singular networks are rejected |
| Analog schematic AC | Complex-admittance phasor analysis and bounded logarithmic sweep in `circuit.js` | Verified for tested ideal RC/RL points and RC sweep | Independent low-pass/high-pass corner-frequency magnitude/phase checks; log-grid RC sweep hits cutoff and has the expected low-pass direction; point/range bounds are tested | Sampled node-voltage Bode plots only; no parasitics, nonlinear devices or SPICE comparison |
| Analog schematic transient | Backward-Euler time stepping for ideal R/C/L and independent constant sources | Verified for covered step-response cases | Independent RC, RL and underdamped series-RLC analytical references; bounds on time steps and estimated matrix workload | Zero initial capacitor voltage/inductor current; constant sources applied at first step; first recorded sample is Δt; step-size dependent, no arbitrary source waveform or nonlinear/SPICE devices |
| Component family catalog | Searchable data module with 343 entries and a 19-field family schema; every entry can be added as an ideal supported passive or a reference-only schematic block | Partial | Automated coverage checks verify all 23 categories, family guidance, bounded generic terminal counts, reference-block validation and explicit DC solver rejection | Reference terminals are not pinouts; family-level guidance only; exact pinouts, ratings, failure limits, datasheets and vendor SPICE models require an exact part number and primary source |
| Gemini assistant proxy | TypeScript Vercel function using server-side key, exact-origin CORS, bounded prompts/output and timeout | Partial | Local mocked route tests verify key stays in server header, valid response parsing, origin rejection, missing-key handling and generic upstream errors; frontend test verifies no provider key is sent | No Vercel project, Gemini key, live API request or GitHub Pages configuration has been tested; public endpoint still needs provider-side/Vercel rate controls |
| Series RLC transient | Analytic under/critical/overdamped response | Verified | Independent differential-equation residual, initial conditions, regime and overshoot tests | Ideal linear components |
| Java desktop scope and PID | Triggered sampled scope, polynomial signal, anti-windup PID controller, two-lag plant and analytic Routh stability condition | Verified for covered cases | `TestSuite.java`: trigger/hysteresis, polynomial extrema, PID steady state, stability, auto-tune, saturation and response timing; 44 Java checks pass | PID plant is an educational cascade with τ₁ = 1 s and τ₂ = 0.4 s; not an identified physical system |
| Java AI transport and credential storage | Asynchronous provider calls, cancellation, request throttling, endpoint validation and encrypted local keys | Verified by local mocks | `TestSuite.java`: Anthropic/OpenAI-compatible request formats, timeout/error handling, response redaction, encrypted round-trip and wrong-passphrase rejection | No external provider deployment or account request is implied by local tests |
| Function graphing | Safe expression parser, finite difference and trapezoid integral | Verified | Exact sine/cubic examples and 2D/3D numerical checks | Numerical derivative accuracy depends on step size |
| Guided calculus exercises | Three exact derivative/integral challenges with numerical answer checking, hints and worked solutions | Verified for included exercises | Playwright checks incorrect/correct answers, hint display and solution display | Small fixed set; no authoring, grading history or adaptive difficulty |
| Differential-equation lab | Fixed-step Euler, midpoint RK2 and RK4 for exponential, logistic and harmonic-oscillator models | Verified for supported canonical models | `calcscope.test.js` compares analytical solutions, checks method error ordering, RK4 reference accuracy and rejects invalid/divergent runs; Playwright verifies model switching and plotted output | Fixed-step educational models only; no arbitrary equation parser, adaptive step control or stiff-system solver |
| Parametric and polar graphing | Uniform parameter sampling for x(t), y(t) and r(θ), plotted at equal x/y scale | Verified for parser and interactive plotting | Core tests check the single-variable parser and that existing x/y expression evaluation is unchanged; Playwright checks a unit circle and a multi-lobed polar curve | Fixed sampling can miss narrow/high-frequency features; discontinuous or non-finite curves are rejected |
| Laplace transform lab | One-sided real Laplace integral approximated over a finite time window with composite trapezoidal quadrature | Verified for constant and exponential signals | `calcscope.test.js` compares numerical results to analytical finite-window integrals and enforces finite inputs and workload bounds; Playwright checks an exponential decay transform and graphed output | Real s ≥ 0 and finite T only; not a symbolic or infinite-domain transform |
| Analog AM/FM modulation | Single-tone amplitude modulation and single-tone frequency modulation with bounded sampling | Verified for generated sample equations and alias limits | Core tests compare generated AM/FM samples to the defining equations and reject invalid sidebands/instantaneous frequency; Playwright checks both controls and the reported FM deviation | Carson-rule bandwidth estimate for Nyquist screening; ideal noiseless single-tone demonstration, no channel, demodulator or RF hardware model |
| PID | Discrete two-lag plant with actuator limits and anti-windup | Partial | P-only offset, integral removal, Routh-like stability checks | Educational plant model, not a hardware-identified process |
| FFT and channel comparison | Radix-2 FFT/IFFT with Hann/rectangular magnitude windows; phase-controlled two-channel waveform overlays and sampled measurements | Verified for tested cases | Single-bin sine amplitude, inverse round-trip, phase-independent spectrum magnitude, exact quadrature RMS difference, and invalid-length rejection | Single-sided magnitude spectrum only; no spectral phase plot |
| Linear convolution and correlation | Direct finite-sample convolution and full signed-lag cross-correlation in `signal-processing.js` | Verified for reference sequences | Exact convolution and cross-correlation arrays; browser workbench plots unnormalized autocorrelation of generated samples | Direct operations are bounded; autocorrelation view is unnormalized |
| ADC quantization | Uniform mid-tread quantization and alias calculation | Verified | Full-scale, Nyquist and clipping checks | Ideal ADC with no jitter or ENOB model |
| Digital timing | Sampled setup/hold margin calculation | Verified | Safe, setup-bad and hold-bad reference cases | Trace-level model, not HDL synthesis |
| Browser control systems | First-/second-order continuous-time models, optional unity negative feedback, RK4 time response and sampled open-loop margin estimates | Verified for covered models | Analytical DC gains, poles and first-order Bode corner; bounded step/impulse traces and under-resolution rejection | Only stable first-/second-order low-pass forms; phase margin is interpolated from the sampled sweep, gain margin is infinite for these forms; no general PID or arbitrary transfer-function editor |
| Semiconductor education models | Shockley PN diode, piecewise NPN BJT, long-channel square-law NMOS and a square-law CMOS inverter | Verified for covered equations and regions | Reverse diode saturation, BJT cutoff/active/saturation labels, NMOS cutoff/triode/saturation curves, symmetric inverter switching point and bounded delay/power calculations | No nonlinear SPICE, short-channel/body/subthreshold effects, process corners, temperature feedback or manufacturer-specific models; CMOS delay and power are first-order estimates |
| Engineering notebook | Local experiment settings, selected lab mode, user notes, last result text, JSON report export, and bounded per-experiment revision history with restore and A/B capture | Verified for save/restore/export flow | Playwright verifies notebook mode and control settings plus saving, comparing and restoring counter revisions | Stores text summaries, not full simulation arrays; no collaborative sync |
| FIR filter | Direct moving-average/custom-coefficient convolution | Partial | Reference convolution samples and unity DC-gain checks | No spectral window-design workflow |
| IIR filter | EMA one-pole `y[n]=alpha*x[n]+(1-alpha)y[n-1]` | Partial | Known coefficient and impulse behavior | No arbitrary IIR denominator/zero-pole solver |
| Communications | Deterministic constellation and analytical/approximate BER views; UI labels the lab experimental | Experimental | Sinusoidal/noise model checks; ECE workspace exposes the approximation and model boundaries | Error-rate equations are approximate and QAM behavior is not a certified link-budget model |
| Op-amp | Ideal gain, saturation and deterministic tolerance draws | Experimental | Ideal inverting/non-inverting reference gains | No nonlinear transistor, rail recovery, GBW or noise model |
| Analog schematic editor | Component-level R/C/L/source/ground editor with DC, AC point/sweep and transient analyses | Verified for tested ideal network cases | `calcscope.test.js` DC divider, AC cutoff/sweep, and RC/RL/RLC transient references; Playwright verifies Bode and transient response plotting | No nonlinear SPICE, arbitrary source waveforms, PCB layout or manufacturing |
| Product/machinery architecture | Node-and-wire block diagram with base models | Partial | Component inventory, wire, save/load and export checks | Power/thermal figures are bookkeeping estimates, not electrical or thermal simulation |
| Catalog-to-schematic reference blocks | Generic-terminal placeholder with saved catalog family and optional MPN | Partial | Core tests validate terminal-count bounds and confirm DC analysis refuses the unsupported model | No electrical behavior is inferred; exact part symbol, pinout and simulation model remain unimplemented |
| Digital logic | AND, OR, XOR, NAND, NOR, XNOR and NOT truth tables; clock-stepped modulo-16 counter; sampled rising-edge detector FSM; setup/hold timing view | Verified for implemented gate and state-transition behavior | `digital-logic.js` tests all two-input truth tables, NOT outputs, modulo-16 wrap, pulse edge sequences and invalid counter state; Playwright checks interactive counter and FSM updates | Behavioral educational models only; no HDL compile or circuit-netlist synthesis |
| Educational 8-bit CPU | Fixed-width bytecode interpreter with four registers, 256-byte memory, ALU, zero/carry flags, conditional jump and output | Verified for covered ISA cases | Automated arithmetic/memory/output, reset, 8-bit overflow, zero-branch and execution-bound tests | Fixed educational ISA only; not Verilog/SystemVerilog execution or HDL synthesis |
| ML classification, regression and anomaly detection | Seeded 80/20 split; one-hidden-layer tanh MLP; per-feature Gaussian z-score detector; local CSV import capped at 1 MB and 600 rows with task-specific schemas; bounded supervised model-size comparison; versioned supervised-model JSON export and inference | Verified on generated reference datasets, imported regression samples, same-split size comparisons and exported-model predictions | Fixed-seed repeatability, held-out confusion-matrix accounting, classifier improvement over majority baseline, regression MSE/R² against known noisy linear relationship, anomaly precision/recall against generated spikes, CSV schema/row/value rejection and original-unit regression metrics, model structure/input validation and probability normalization, aggregate comparison workload rejection | CSV supports only 24-feature class/anomaly data or single-input regression; no general hyperparameter search or real-world generalization evidence; JSON is not a framework-specific runtime format |
| Java Swing desktop | Standalone Java application with sampled scope, trigger, polynomial signals, PID and provider modules | Verified for covered cases | `npm test` compiles the Java sources and runs 44 `TestSuite.java` checks | Separate from the primary browser runtime; the browser and Java implementations are not yet consolidated |

## Numerical tolerances

- Double precision calculations use explicit absolute or relative tolerances in tests.
- Resolved RLC states use tolerances of approximately `1e-6` to `1e-9`, based on step size and measured quantity.
- FFT bin amplitude uses `1e-6` tolerance for Hann and strict rectangular isolation checks.
- Engineering UI values are rounded for display and never replace internal calculations.

## Test commands

    npm test
    npm run test:api
    npm run test:e2e
    npm run build

Current automated evidence:

- Browser/core suite: 85 passed, 0 failed.
- ECE feature checks: 26 passed, 0 failed.
- Java suite: 44 passed, 0 failed.
- Mocked Gemini API suite: 7 passed, 0 failed (`npm run test:api`).
- Playwright Chromium E2E: 19 passed, 0 failed (`npm run test:e2e`).

The browser/core suite also checks that the landing animation cancels its animation frame while the workspace or document is hidden and draws a static frame under reduced motion. This is a scheduler-level regression test, not a rendered-browser visual or frame-rate measurement.

Manual local-browser smoke checks confirmed the landing-to-scope transition and navigation from ECE Labs to the DSP controls at a 1920 × 951 viewport. Playwright also checks 375, 768, and 1280 px widths. Full keyboard/assistive-technology review, screenshot comparison, frame-rate measurement and failed-network-request inspection remain outstanding.

## Failure policy

Failures stop the relevant test run and are reported by name. A failing case must be reproduced independently, fixed in the implementation, and retained as a regression test. Expected values are never adjusted to conceal a failure.
