# CalcScope Engineering Architecture

## Runtime architecture

CalcScope is a browser-first application with a dependency-light static frontend. `index.html` contains most UI and browser logic; `circuit.js`, `component-catalog.js`, `signal-processing.js`, `cpu8.js`, `ml-workbench.js`, `control-systems.js`, `semiconductor-lab.js`, `ode-solver.js`, and `laplace-transform.js` are separate browser modules. The browser implementation is the primary runtime. A separate Java Swing desktop application is also buildable and its current regression suite passes; its simulation and provider implementations are not yet shared with the browser.

## Shared model

Laboratories use the following flow:

1. Validate numeric and text inputs.
2. Convert units to SI values in the simulation function.
3. Calculate a real sample array or analytical result.
4. Use graph coordinates and shared canvas helpers only for presentation.
5. Produce a text snapshot from actual simulation values.
6. Export that snapshot or data through JSON/CSV/PNG/share URL mechanisms.

## Numerical methods

- Analog schematic DC: modified nodal analysis with ideal voltage-source/inductor branches, conductance stamps for resistors, ideal current-source injections, capacitors removed as DC opens, and partial-pivot Gaussian elimination. The solver rejects floating/singular networks and invalid passive values.
- Derivatives: centered finite differences; one-sided differences at boundaries.
- Integrals: cumulative and composite trapezoidal integration.
- RLC: closed-form responses for underdamped, critically damped and overdamped roots.
- RC/RL: closed-form first-order exponential responses.
- FIR: direct convolution against normalized coefficients.
- IIR: one-pole exponential averaging.
- FFT: radix-2 implementation for power-of-two frames.
- Signal comparison: phase-controlled generated channels, single-sided FFT magnitude and sampled mean/RMS/peak/peak-to-peak measurements.
- ADC: uniform quantizer with clipping and alias-frequency folding.
- Control systems: first-order `K/(τs+1)` and second-order `Kωₙ²/(s²+2ζωₙs+ωₙ²)` transfer functions, optionally closed with unity negative feedback; RK4 step/impulse integration, characteristic poles, logarithmic Bode response and interpolated open-loop gain crossover/phase margin.
- Differential equations: bounded fixed-step Euler, midpoint RK2 and classical RK4 solvers for exponential growth/decay, logistic growth, and the harmonic oscillator; exact solutions are sampled alongside numeric traces for grid-based maximum-error and RMSE reporting.
- Laplace transform: bounded one-sided real-domain transform approximation on [0,T] using sampled input functions and composite trapezoidal quadrature; s and time sample counts are capped to bound CPU work.
- Semiconductors: bounded Shockley diode current, a piecewise common-emitter NPN model, long-channel NMOS triode/saturation equations, and a CMOS inverter operating point solved by equal-current bisection. The inverter's delay uses a constant-current RC estimate and dynamic power uses `αCV²f` with `α=0.5`.

## Accuracy and error handling

All major parameter fields use finite-number checks and laboratory-specific ranges. UI calculations reject non-finite values and use the closest valid result or an explicit error where the function cannot be evaluated. Simulations must not substitute placeholder values for invalid inputs.

## Graphing

Canvas rendering is separated from numerical calculation. Graph functions support Cartesian, parametric and polar curves, 3D surfaces, ODE response traces, finite-window Laplace magnitude/value plots, time/frequency axes, hover inspection, pan/zoom where implemented, legends and exact data export. Parametric and polar plots use uniformly sampled input parameters and equal coordinate scaling. Canvas pixels are not used as source data.

## Machine-learning workbench

The browser ML module uses a seeded synthetic generator or a local CSV import capped at 1 MB and 600 data rows. Classification/anomaly files use a `label` column followed by 24 numeric features; regression files use numeric `x,y` columns. Labels are fixed to Sine/Square/Triangle or Normal/Anomaly (or their documented numeric encodings). An 80/20 seeded split is held out from training. Imported supervised features are standardized using training rows only; imported regression targets are also standardized for fitting and converted back to original target units for reported metrics. A bounded comparison evaluates 4-, 8-, and 12-hidden-unit supervised models on the same seeded sample split. Versioned JSON export contains trained weights, feature normalization and (for regression) target normalization, but not the original CSV; the same module validates these model objects for local classification/regression inference. Anomaly detection fits per-feature Gaussian means and deviations only on normal training rows and is not exported as a neural model. The app does not upload or persist the raw CSV, and CSV import does not make the small educational models evidence of real-world generalization.

## Control-systems workbench

`control-systems.js` analyzes bounded first- and second-order low-pass models with optional unity negative feedback. It computes closed/open-loop coefficients and poles, integrates unit-step and unit-impulse responses using RK4, and evaluates sampled logarithmic Bode response. Phase margin is interpolated from the open-loop gain crossover when that crossover lies inside the selected sweep; gain margin is infinite for the supported models because their phase approaches but does not cross −180 degrees at finite frequency. Inputs are bounded, unused order-specific controls are ignored, and a step-size-to-pole guard rejects under-resolved time traces. These are educational continuous-time models, not arbitrary transfer-function or PID-design tools.

## Semiconductor workbench

`semiconductor-lab.js` provides the PN diode, NPN BJT, NMOS and CMOS inverter curves. The diode uses the Shockley equation with bounded exponential evaluation; the BJT is a piecewise cutoff/saturation/forward-active output model with a simple Early-effect slope; the NMOS uses a long-channel square-law transfer with channel-length modulation. The inverter solves for output voltage by matching NMOS and PMOS current at each input step, then reports a sampled switching midpoint, maximum modeled static power, and first-order load/dynamic-power estimates. Parameters and curve sizes are bounded and project settings are saved locally. These models omit parasitics, body/subthreshold effects, process corners and thermal feedback and must not be presented as manufacturer or SPICE data.

## Engineering notebook

The Projects workspace stores each named experiment's validated control settings, last calculated text summary, and up to 5,000 characters of user notes in browser local storage. A notebook JSON export includes the configuration, notes, saved result summary and timestamp; it does not include API credentials, raw imported CSV data or trained model weights. Loading a saved experiment restores the selected lab and recomputes its current results from the saved settings.

## Analog schematic editor

The **DESIGN → ANALOG SCHEMATIC** workspace stores components and terminal-to-terminal wires separately from the product-architecture diagram. `circuit.js` is the pure calculation module; the page owns canvas rendering, part editing, local save/load and export.

The DC solver constructs electrical nets from wires, treats all ground symbols as the reference node, then stamps the MNA matrix. Resistors contribute conductance; DC voltage sources and ideal inductors add branch-current unknowns; independent current sources contribute node injections. Ideal capacitors are open circuits in DC steady state. A partial-pivot linear solve produces node voltages and signed component branch current, voltage and power. The AC solver computes RMS phasors with complex admittances, either at one frequency or on a bounded logarithmic frequency sweep; the editor plots selectable node-voltage magnitude in dB and phase in degrees. The transient solver uses backward Euler with Norton companions for capacitors and inductors, zero initial stored energy, and constant independent sources applied from the first step; it returns time-series traces and limits both sample count and estimated matrix workload.

These models assume lumped, linear ideal components. The AC sweep is limited to 2–200 log-spaced frequency points and a bounded matrix-work estimate; the displayed curve is sampled and does not interpolate additional points. Transient accuracy depends on the selected time step, the first recorded sample is one step after t=0, and arbitrary source waveforms are unsupported. Parasitics, nonlinear semiconductor behavior and thermal effects are also excluded. Singular/floating networks are reported as errors rather than assigned invented values. Reference divider, RC-open, RL-short, AC cutoff and sweep, and analytical RC/RL/RLC transient cases are tested in `calcscope.test.js`.

## Component family catalog

`component-catalog.js` contains 343 searchable family entries across 23 categories, based on the user-supplied inventory. Each entry follows a 19-field schema: classification, symbols, physical/pin notes, operating principle, equations, equivalent circuit, characteristics, frequency response, limits, power, simulation/SPICE status, applications, failure modes, example circuits, practical calculations and datasheet specifications.

The catalog deliberately distinguishes family-level education from exact-part data. Ratings, package appearance, pin numbering, failure limits and manufacturer SPICE models are not universal properties of a family; they are marked as requiring a manufacturer part number and primary datasheet instead of being guessed. A subset of resistor, capacitor and inductor families may be inserted into the schematic as ideal elements; those entries explicitly retain the DC solver's simplified-model limitations.

## LLM integration

LLM calls receive app-computed text snapshots. Direct browser-provider keys remain in browser memory and are not serialized into projects or share URLs. Gemini credentials are held by the TypeScript API service; its route is locally mocked-tested but has not been live-deployed or smoke-tested. Provider endpoints are validated, requests are timeout-limited, and the offline/local result remains available if AI is disabled or unavailable.

## Known limitations

The communications, op-amp tolerance and digital timing modules are educational models, not SPICE, HDL or RF design verification tools. The app does not currently claim certified BER, transistor-level gain, synthesis timing or production layout accuracy.
