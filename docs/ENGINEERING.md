# CalcScope Engineering Architecture

## Runtime architecture

CalcScope is a dependency-free browser application. `index.html` contains the UI, local simulation engine, graphing engine, project management, and optional LLM integration. The browser implementation is the primary maintained runtime. The Java Swing sources are retained for desktop experimentation but are not currently buildable as one application.

## Shared model

Laboratories use the following flow:

1. Validate numeric and text inputs.
2. Convert units to SI values in the simulation function.
3. Calculate a real sample array or analytical result.
4. Use graph coordinates and shared canvas helpers only for presentation.
5. Produce a text snapshot from actual simulation values.
6. Export that snapshot or data through JSON/CSV/PNG/share URL mechanisms.

## Numerical methods

- Derivatives: centered finite differences; one-sided differences at boundaries.
- Integrals: cumulative and composite trapezoidal integration.
- RLC: closed-form responses for underdamped, critically damped and overdamped roots.
- RC/RL: closed-form first-order exponential responses.
- FIR: direct convolution against normalized coefficients.
- IIR: one-pole exponential averaging.
- FFT: radix-2 implementation for power-of-two frames.
- ADC: uniform quantizer with clipping and alias-frequency folding.

## Accuracy and error handling

All major parameter fields use finite-number checks and laboratory-specific ranges. UI calculations reject non-finite values and use the closest valid result or an explicit error where the function cannot be evaluated. Simulations must not substitute placeholder values for invalid inputs.

## Graphing

Canvas rendering is separated from numerical calculation. Graph functions support time/frequency axes, hover inspection, pan/zoom where implemented, legends and exact data export. Canvas pixels are not used as source data.

## LLM integration

LLM calls receive app-computed text snapshots. API keys remain in browser memory, provider endpoints are validated, requests are timeout-limited and credentials are not serialized into projects or share URLs. The offline/local result remains available if AI is disabled or unavailable.

## Known limitations

The communications, op-amp tolerance and digital timing modules are educational models, not SPICE, HDL or RF design verification tools. The app does not currently claim certified BER, transistor-level gain, synthesis timing or production layout accuracy.
