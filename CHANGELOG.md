# Changelog

## Unreleased

- Added an interactive system and machinery designer with baseline/product stages.
- Added GPU, robotics, IoT, FPGA and bench power-supply base models.
- Added component dragging, wire creation, property editing, power/thermal estimates and JSON/PNG export.
- Added a distinct analog schematic editor with resistor, capacitor, inductor, DC source and ground parts, editable terminal wiring, starter circuits, local save/load and PNG/JSON export.
- Added ideal DC modified-nodal analysis for node voltages, branch currents and power, with explicit floating-network and invalid-value errors.
- Added independent reference tests for resistor-divider, capacitor-open and inductor-short DC cases.
- Added a searchable component catalog covering 343 families in 23 categories, with 19 engineering-reference fields and explicit part-specific/unsupported-model boundaries.
- Added ideal R/C/L insertion from supported passive catalog families and automated catalog completeness checks.

- Added unified browser design system, command palette and shared laboratory AI controls.
- Added DSP, communication, analog, digital, project, export and share workspaces.
- Added local feedback JSON export.
- Added browser build scripts and Electron wrapper configuration.
- Added RC/RL closed-form first-order response support.
- Added engineering validation and architecture documentation.
- Browser regression suites now include 50 passing math/feature cases and 12 passing ECE feature checks.

## 1.0.0

- Established the original calculus scope, PID, RLC, graphing, FFT, ADC and timing laboratories.
