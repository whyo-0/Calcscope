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
