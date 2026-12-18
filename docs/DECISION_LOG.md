# CalcScope Engineering Decision Log

## Browser-first architecture

**Decision:** retain the browser implementation as the primary runtime.

**Reason:** it is complete, dependency-free and directly testable with Node stubs.

**Tradeoff:** some desktop integration features require Electron packaging, and browser APIs do not provide native filesystem authority.

## Closed-form circuit calculations

**Decision:** use analytical RC/RL/RLC step solutions rather than generic time stepping.

**Reason:** analytical solutions avoid timestep-dependent errors and make initial conditions and steady state directly testable.

**Tradeoff:** component nonlinearities and parasitics are not modeled.

## Analog schematic DC solver

**Decision:** begin schematic simulation with a separate, dependency-free modified-nodal-analysis DC solver for ideal R/C/L components and independent DC sources.

**Reason:** terminal-level schematic capture and a mathematically verifiable DC operating point deliver a useful first circuit-design workflow without implying that the existing block-diagram editor is SPICE.

**Tradeoff:** this is a DC-only model: capacitors are open circuits, inductors are ideal shorts, and transient, AC, nonlinear, parasitic and PCB analyses remain unsupported.

## Independent verification

**Decision:** tests use known analytical and reference cases separate from the main implementation.

**Reason:** tests must detect implementation regressions rather than compare the implementation against itself.

**Tradeoff:** reference coverage is incomplete for complex experimental modules.

## AI as a layer

**Decision:** all AI answers receive app-computed snapshots and fall back to local explanations.

**Reason:** the learning interface remains useful without network access and can distinguish calculated values from narrative interpretation.

**Tradeoff:** external LLMs can still reason incorrectly even with guarded prompts.
