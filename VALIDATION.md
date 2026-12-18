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
| Series RLC transient | Analytic under/critical/overdamped response | Verified | Independent differential-equation residual, initial conditions, regime and overshoot tests | Ideal linear components |
| Function graphing | Safe expression parser, finite difference and trapezoid integral | Verified | Exact sine/cubic examples and 2D/3D numerical checks | Numerical derivative accuracy depends on step size |
| PID | Discrete two-lag plant with actuator limits and anti-windup | Partial | P-only offset, integral removal, Routh-like stability checks | Educational plant model, not a hardware-identified process |
| FFT | Radix-2 FFT with Hann/rectangular windows | Verified | Single-bin sine amplitude and non-power-of-two rejection | No inverse FFT path yet |
| ADC quantization | Uniform mid-tread quantization and alias calculation | Verified | Full-scale, Nyquist and clipping checks | Ideal ADC with no jitter or ENOB model |
| Digital timing | Sampled setup/hold margin calculation | Verified | Safe, setup-bad and hold-bad reference cases | Trace-level model, not HDL synthesis |
| FIR filter | Direct moving-average/custom-coefficient convolution | Partial | Unity DC-gain and coefficient normalization checks | No spectral window-design workflow |
| IIR filter | EMA one-pole `y[n]=alpha*x[n]+(1-alpha)y[n-1]` | Partial | Known coefficient and impulse behavior | No arbitrary IIR denominator/zero-pole solver |
| Communications | Deterministic constellation and analytical/approximate BER views | Experimental | Sinusoidal/noise model checks | Error-rate equations are approximate and QAM behavior is not a certified link-budget model |
| Op-amp | Ideal gain, saturation and deterministic tolerance draws | Experimental | Ideal inverting/non-inverting reference gains | No nonlinear transistor, rail recovery, GBW or noise model |
| System/machinery designer | Node-and-wire architecture editor with base models | Partial | Component inventory, wire, save/load and export checks | Node editor is an architecture/ideas tool, not SPICE, PCB layout or manufacturing design |
| Digital logic | Truth table and timing trace | Experimental | Algebraic gate truth tables | No HDL compile or circuit-netlist synthesis |
| Java Swing desktop | Existing Java source | Unsupported until source audit is complete | `javac` currently fails because referenced classes and methods are absent | Browser is the verified desktop/runtime target |

## Numerical tolerances

- Double precision calculations use explicit absolute or relative tolerances in tests.
- Resolved RLC states use tolerances of approximately `1e-6` to `1e-9`, based on step size and measured quantity.
- FFT bin amplitude uses `1e-6` tolerance for Hann and strict rectangular isolation checks.
- Engineering UI values are rounded for display and never replace internal calculations.

## Test commands

    node calcscope.test.js
    node ece.test.js

Current automated evidence:

- Browser/core suite: 46 passed, 0 failed.
- ECE feature checks: 8 passed, 0 failed.

## Failure policy

Failures stop the relevant test run and are reported by name. A failing case must be reproduced independently, fixed in the implementation, and retained as a regression test. Expected values are never adjusted to conceal a failure.
