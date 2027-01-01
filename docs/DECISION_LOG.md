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

**Tradeoff:** the initial milestone was DC-only: capacitors were open circuits and inductors were ideal shorts. Later milestones added one-point AC and bounded backward-Euler transient analysis; frequency sweeps, nonlinear/parasitic models and PCB analyses remain unsupported.

## Family-level component catalog

**Decision:** index every supplied component family in a searchable catalog with reusable family-level engineering guidance, but require exact manufacturer part numbers and primary datasheets for numeric limits, exact pinouts and vendor simulation models.

**Reason:** family names do not identify a unique package, rating or electrical model; presenting invented part-specific values would undermine engineering credibility.

**Tradeoff:** some catalog fields explicitly remain part-specific or unsupported until verified sources and selected MPNs are supplied. Passive families that do have a simplified model are labeled as ideal R/C/L and not as full manufacturer models.

## Independent verification

**Decision:** tests use known analytical and reference cases separate from the main implementation.

**Reason:** tests must detect implementation regressions rather than compare the implementation against itself.

**Tradeoff:** reference coverage is incomplete for complex experimental modules.

## AI as a layer

**Decision:** all AI answers receive app-computed snapshots and fall back to local explanations.

**Reason:** the learning interface remains useful without network access and can distinguish calculated values from narrative interpretation.

**Tradeoff:** external LLMs can still reason incorrectly even with guarded prompts.
