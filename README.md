# CalcScope

Calculus oscilloscope + PID lab. Java 17+ (tested on 21), no external dependencies. The desktop scope supports trigger-aligned traces, user-editable polynomial signals, and an interactive PID response lab using a two-lag educational plant with stability checks and auto-tuning. Its optional AI provider uses encrypted local credential storage and falls back to local explanations when offline.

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
Open the **GRAPH** tab to graph a 2D function with its derivative and accumulated integral, plot parametric x(t), y(t) and polar r(θ) curves, explore a 3D surface with partial derivatives and integrals along either axis, solve supported differential-equation initial-value problems, or numerically approximate finite-window one-sided Laplace transforms over a real s range. The ODE workspace compares Euler, midpoint RK2 and RK4 traces against exact exponential, logistic-growth and harmonic-oscillator solutions, reporting grid error and integration settings. Laplace plots use bounded trapezoidal quadrature and clearly distinguish the finite-window approximation from a symbolic infinite-domain transform. Guided 2D examples show exact formulas beside numeric results, and guided derivative/integral exercises provide answer checking, hints and worked solutions. Hover to inspect the slope and tangent, and adjust midpoint Riemann rectangles to see how the area estimate converges. In 2D, drag to pan and scroll to zoom around the pointer; in 3D, drag to rotate and scroll to zoom. Integral traces use the trapezoid rule and anchor at zero when zero is in view.

## Computer-engineering labs

Open **ECE LABS** for interactive tools: an FFT spectrum analyzer with rectangular, Hann, Hamming and Blackman windows, adjustable channel phase, optional two-channel waveform/spectrum comparison and sampled RMS/peak measurements, plus first-order RC Bode magnitude/phase plots; an ADC sampling and quantization explorer that reports Nyquist, alias frequency, resolution, clipping, and reconstruction error; and a digital timing analyzer that visualizes clock, data, and Q with setup/hold margins and unsafe captures. The labs run locally in the browser without external math or plotting dependencies.

## Advanced ECE labs

The browser app now includes dedicated analog, DSP, communications, digital design, and project workspaces under **ECE LABS**. Each workspace shows its evidence scope and engineering-model limitations:

- Analog op-amp calculator with gain, rail saturation, tolerance sweeps and deterministic Monte Carlo estimates; the schematic editor also includes a finite-gain, three-terminal op-amp model.
- An editable R/C/L/op-amp schematic with ideal DC, single-frequency AC and backward-Euler transient analyses for node/component voltage or current.
- First- and second-order continuous-time control models with unity-feedback responses, RK4 step/impulse plots, pole/stability reporting, and sampled Bode/margin estimates.
- A semiconductor lab with Shockley diode I–V, piecewise NPN operating regions, square-law NMOS output curves, and CMOS inverter transfer, delay, and dynamic-power estimates.
- FIR/IIR filtering, a windowed-sinc FIR low-pass designer (odd 3–63 taps, normalized cutoff and rectangular/Hann/Hamming/Blackman windows), computed digital-filter magnitude/phase responses, linear convolution, input autocorrelation, magnitude spectra, a conceptual coefficient/pole-zero view, and sampled AM/FM tone modulation with Nyquist-bounded carrier settings. FIR design settings are preserved in saved projects.
- ASK, BPSK, BFSK, QPSK, 16-QAM, constellation, eye, and estimated BER views.
- AND/OR/XOR and inverted-gate truth tables, a clock-stepped 4-bit counter, a sampled rising-edge FSM with pulse output, setup/hold timing, and a step/run 8-bit CPU with registers, flags, memory, jumps, and an output port. Counter/FSM state is included in project save/load.
- A browser-native ML workbench with seeded synthetic data or bounded local CSV import for waveform classification, engineering regression, and signal anomaly detection; it reports held-out metrics, compares three supervised model sizes on the same split, visualizes loss/confusion/topology, and supports validated local inference and JSON export of trained supervised models.
- Local saved experiments with assumptions/derivation notes and calculation snapshots, a bounded 20-revision history with restore and A/B capture, notebook JSON export, preset scenarios, PNG/CSV exports, comparison snapshots, printable output, and validated share URLs.

These are educational numerical models. The semiconductor lab uses idealized Shockley, piecewise BJT, long-channel square-law MOSFET and first-order CMOS estimates; it is not a nonlinear SPICE model or a process-characterization tool. The schematic op-amp is a finite-gain VCVS with no power rails, saturation, bias currents, bandwidth, noise or slew limit. Its transient solver uses zero initial capacitor voltage and inductor current, constant independent sources and bounded backward-Euler steps; step size affects accuracy, and it is not a general SPICE engine. The ML workbench supports up to 600 local CSV rows with fixed task-specific schemas, a seeded 80/20 split, bounded three-size comparisons, and versioned JSON export/inference for supervised models; it does not provide automated hyperparameter search. Exported files contain model weights and normalization metadata, not the imported dataset. The anomaly detector is a per-feature Gaussian baseline, not a general-purpose learned detector. The CPU is a fixed-instruction bytecode interpreter, not a Verilog/SystemVerilog compiler; HDL execution and Monte Carlo sampling are intentionally scoped demonstrations rather than general SPICE or HDL synthesis engines.

## Unified interface

All laboratory workspaces use the same panel, control, typography, focus, graph, result, export, and notification conventions. The header provides global laboratory navigation and a `Ctrl/Cmd+K` command palette. `Alt+1` through `Alt+5` switch the primary workstation views. Print output uses a clean, ink-conscious layout.

The interface is reduced-motion aware and includes keyboard focus indicators, labeled controls, responsive panel stacking, and a shared laboratory AI assistant. AI is optional; every laboratory remains usable from local calculations.

## System and machinery designer

Open **DESIGN**. It opens the **ANALOG SCHEMATIC** workspace, which is the component-level circuit editor. Choose **COMPONENT CATALOG** to search the listed ECE component families, or **PRODUCT ARCHITECTURE** for the separate machinery and product block-diagram editor.

- Place and move resistors, capacitors, inductors, independent voltage/current sources, finite-gain op-amps and ground symbols; enter values with engineering SI prefixes (such as `4.7 kΩ` or `2.2 µF`) and the editor converts them to base SI internally.
- Load resistor-divider, RC low-pass, RL steady-state or inverting op-amp starter circuits. Run **SIMULATE DC** for node voltages, branch currents, power, and per-node KCL residuals (an internal solver consistency check only). Solved passive branch currents drive directional canvas particles; reduced-motion preference switches them to static arrows.
- DC analysis uses ideal lumped components: capacitors are open circuits and inductors are shorts at steady state. AC analysis supports a single ideal linear phasor point and a bounded logarithmic frequency sweep with selectable node-voltage magnitude/phase Bode plots. Transient analysis uses zero-energy initial conditions and bounded backward-Euler time steps with constant sources; the first recorded sample is one step after t=0. The schematic op-amp is a finite-gain voltage-controlled voltage source with no power rails, output saturation, bias currents, frequency response, noise or slew limit. These are ideal linear models, not nonlinear SPICE; PCB layout and manufacturing are not implemented in this schematic solver.
- Save schematics locally; export editable JSON and a PNG canvas image.
- The searchable catalog includes the supplied resistor, capacitor, inductor, transformer, semiconductor, IC, power, sensor, electromechanical, protection, RF, timing, display, interconnect and device-structure families. Family entries include general principles, equations, equivalent-model notes, applications and limitations. Exact pinouts, ratings, failure data, datasheets and SPICE models require a manufacturer part number and are not fabricated.
- Every catalog family can be inserted: supported passive families use ideal R/C/L parts; all other families appear as reference-only blocks with generic terminals and optional MPN metadata. These placeholders are saved and wired for planning but are rejected by DC simulation. Their terminal count is a generic drawing aid, not a pinout.
- Product architecture retains GPU workstation, robotic controller, IoT node, FPGA audio system and bench power-supply base models. Its power/thermal figures are estimates, not circuit simulation.

The DC/AC solver, searchable catalog, and signal-processing operations are separate, dependency-free modules (`circuit.js`, `component-catalog.js`, `signal-processing.js`). Their verification status and limitations are listed in `VALIDATION.md`.

## Browser development

The browser app runs without runtime packages; install the development dependencies for Playwright/Electron tooling:

    npm install
    npm run serve

Open `http://127.0.0.1:8080/`.

Build the browser distribution:

    npm run build

Run the regression suites:

    npm test
    npm run test:api
    npx playwright install chromium       # first run only
    npm run test:e2e

## Gemini AI on GitHub Pages with a Vercel API

The page is still static and GitHub Pages compatible. The optional `api/assistant.ts` Vercel function proxies requests to Gemini, so the Gemini key is never sent to or embedded in the browser. It only explains the application's supplied context; it does not edit circuits or run simulations.

1. Import this repository into Vercel using the **Other** framework preset. Keep the repository root as the root directory; no build command or additional package is required for the API function.
2. In Vercel **Project Settings → Environment Variables**, set `GEMINI_API_KEY` to the key from Google AI Studio and `ALLOWED_ORIGINS` to the exact website origin, such as `https://whyo-0.github.io`. Optionally set `GEMINI_MODEL`; it defaults to `gemini-2.5-flash`. Add a comma-separated local origin such as `http://127.0.0.1:8080` only if you need local browser testing. Origins contain no repository path or trailing slash. Do not put the key in repository files or Pages settings.
3. Deploy/redeploy, then check `https://<your-vercel-project>.vercel.app/api/assistant` with a `GET` request carrying an allowed `Origin` header. A configured service returns `{"ok":true,"provider":"gemini"}`; missing configuration returns an error.
4. In CalcScope's **AI settings & privacy**, select **Google Gemini · secure Vercel proxy**, replace the endpoint placeholder with your deployed URL ending in `/api/assistant`, uncheck built-in-only mode, choose **APPLY**, then **TEST**. The backend-selected model is read-only in the page. Do not enter the Gemini key in the page.
5. Keep the existing GitHub Pages workflow serving `index.html`, `circuit.js`, and `component-catalog.js` from its configured source. No API secret belongs in GitHub Pages. For a project site, the CORS origin is still `https://<account>.github.io` (the repository subpath is not part of an origin).

Verify a live deployment with:

    curl.exe -i -H "Origin: https://whyo-0.github.io" https://<your-vercel-project>.vercel.app/api/assistant
    curl.exe -i -X POST -H "Origin: https://whyo-0.github.io" -H "Content-Type: application/json" --data "{\"model\":\"gemini-2.5-flash\",\"prompt\":\"Explain this supplied value: 2 V\"}" https://<your-vercel-project>.vercel.app/api/assistant

The local API contract tests run with `npm run test:api`. They mock Gemini and do not prove that your Vercel project, Google key, account quota or live deployment is configured. The function enforces exact-origin CORS, bounded JSON/prompt/output, a 15-second upstream timeout and generic provider errors; CORS is not authentication, so add Vercel Firewall/rate controls before advertising the endpoint publicly. Direct Anthropic/OpenAI browser-key options remain for personal use only.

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
