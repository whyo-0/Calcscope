# CalcScope Roadmap

## P0 — credibility

- [ ] Restore buildable Java desktop sources or clearly retire the duplicate implementation.
- [ ] Add independent RC/RL analytical verification.
- [ ] Replace communication BER approximations with cited, tested formulas or retain an experimental label.
- [ ] Add inverse FFT, convolution and correlation tests.
- [ ] Separate experimental modules from verified modules in the UI.

## P1 — shared engineering engine

- [ ] Move browser laboratory calculations into a dedicated tested module.
- [ ] Add unit-based input validation and explicit SI conversion.
- [ ] Add phase margin, gain margin and pole-zero reference tests.
- [x] Add an analog schematic canvas and ideal DC netlist solver for R/C/L, independent sources and ground.
- [x] Add searchable family-level entries for the supplied component inventory with explicit unsupported/part-specific data labels.
- [ ] Extend the schematic solver to transient RC/RL/RLC analysis, then AC/Bode response and basic op-amp models.
- [ ] Add a trusted external reference comparison for schematic simulation.
- [ ] Populate verified pinouts, limits, datasheets and SPICE models for selected manufacturer part numbers.

## P2 — user workflow

- [ ] Add guided exercises with answers and hints.
- [ ] Add formal issue submission without telemetry.
- [ ] Add local experiment history and revision comparison.
- [ ] Add portable desktop packaging.

## P3 — real-world validation

- [ ] Reproduce selected examples against LTspice or another trusted reference.
- [ ] Run student usability sessions.
- [ ] Publish a public verification table.
