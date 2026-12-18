# CalcScope

Calculus oscilloscope + PID lab. Java 17+ (tested on 21), no external dependencies.

    javac *.java
    java CalcScope                                   # run the app
    java -Djava.awt.headless=true TestSuite          # run the 44 tests

## AI setup (optional; the app is fully functional offline)
SETTINGS > untick "Offline mode", choose a provider, paste a key and a passphrase (8+ chars), Save & Apply.
The key is stored AES-256-GCM encrypted (~/.calcscope/). On later launches use "Unlock Stored Key".
Alternatively set the CALCSCOPE_API_KEY environment variable. Anthropic and OpenAI-compatible endpoints are built in;
add another provider by implementing LlmProvider.

## Mouse / keys
Left-drag: cursor A. Right-drag or Shift-drag: cursor B. Knobs: drag up/down or scroll.

## Function graphs
Open the **GRAPH** tab to graph a 2D function with its derivative and accumulated integral, or explore a 3D surface with partial derivatives and integrals along either axis. Guided 2D examples show exact formulas beside numeric results; hover to inspect the slope and tangent, and adjust midpoint Riemann rectangles to see how the area estimate converges. In 2D, drag to pan and scroll to zoom around the pointer; in 3D, drag to rotate and scroll to zoom. Integral traces use the trapezoid rule and anchor at zero when zero is in view.

## Computer-engineering labs

Open **CE LAB** for three interactive tools: an FFT spectrum analyzer with Hann/rectangular windows and first-order RC Bode magnitude/phase plots; an ADC sampling and quantization explorer that reports Nyquist, alias frequency, resolution, clipping, and reconstruction error; and a digital timing analyzer that visualizes clock, data, and Q with setup/hold margins and unsafe captures. The labs run locally in the browser without external math or plotting dependencies.

## Advanced ECE labs

The browser app now includes dedicated analog, DSP, communications, digital design, and project workspaces under **ECE LABS**:

- Analog op-amp circuits, saturation, tolerance sweeps, and deterministic Monte Carlo estimates.
- FIR/IIR filtering, convolution kernels, spectra, and a conceptual coefficient/pole-zero view.
- ASK, BPSK, BFSK, QPSK, 16-QAM, constellation, eye, and estimated BER views.
- Logic truth tables, counters, finite-state traces, and setup/hold timing.
- Local saved experiments, preset scenarios, PNG/CSV exports, comparison snapshots, printable output, and validated share URLs.

These are educational numerical models. HDL execution and Monte Carlo sampling are intentionally scoped demonstrations rather than general SPICE or HDL synthesis engines.

## Unified interface

All laboratory workspaces use the same panel, control, typography, focus, graph, result, export, and notification conventions. The header provides global laboratory navigation and a `Ctrl/Cmd+K` command palette. `Alt+1` through `Alt+5` switch the primary workstation views. Print output uses a clean, ink-conscious layout.

The interface is reduced-motion aware and includes keyboard focus indicators, labeled controls, responsive panel stacking, and a shared laboratory AI assistant. AI is optional; every laboratory remains usable from local calculations.

## System and machinery designer

Open **DESIGN**. It opens the **ANALOG SCHEMATIC** workspace, which is the component-level circuit editor. Choose **COMPONENT CATALOG** to search the listed ECE component families, or **PRODUCT ARCHITECTURE** for the separate machinery and product block-diagram editor.

- Place and move resistors, capacitors, inductors, DC voltage/current sources and ground symbols; edit component values, rotate parts, and wire individual terminals.
- Load resistor-divider, RC low-pass or RL steady-state starter circuits. Run **SIMULATE DC** for node voltages, branch currents and power.
- DC analysis uses ideal lumped components: capacitors are open circuits and inductors are shorts at steady state. It is not a transient solver, AC/Bode solver, SPICE engine, PCB editor or manufacturable design tool.
- Save schematics locally; export editable JSON and a PNG canvas image.
- The searchable catalog includes the supplied resistor, capacitor, inductor, transformer, semiconductor, IC, power, sensor, electromechanical, protection, RF, timing, display, interconnect and device-structure families. Family entries include general principles, equations, equivalent-model notes, applications and limitations. Exact pinouts, ratings, failure data, datasheets and SPICE models require a manufacturer part number and are not fabricated.
- Supported passive families can be inserted as ideal R/C/L parts; specialized behavior (such as temperature, optical response, coupling, saturation, tolerances or nonlinear junctions) is not simulated by that approximation.
- Product architecture retains GPU workstation, robotic controller, IoT node, FPGA audio system and bench power-supply base models. Its power/thermal figures are estimates, not circuit simulation.

The DC solver and searchable catalog are separate, dependency-free modules (`circuit.js`, `component-catalog.js`). Their verification status and limitations are listed in `VALIDATION.md`.

## Browser development

No runtime packages are required:

    powershell -ExecutionPolicy Bypass -File scripts/serve.ps1

Open `http://localhost:8080/`.

Build the browser distribution:

    powershell -ExecutionPolicy Bypass -File scripts/build-browser.ps1

## Desktop development

Build the existing Java Swing application:

    javac *.java
    java CalcScope

Package the desktop JAR with JDK 17+:

    powershell -ExecutionPolicy Bypass -File scripts/build-desktop.ps1
    java -jar dist\desktop\CalcScope.jar

## Electron desktop wrapper

The browser application can also run as a packaged desktop window:

    npm install
    npm run desktop
    npm run package:desktop

The portable Windows executable is produced in `dist\win-unpacked` or `dist\CalcScope.exe`, depending on electron-builder output.
