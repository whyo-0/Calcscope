$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root "dist\browser"
New-Item -ItemType Directory -Force -Path $dist | Out-Null
Copy-Item (Join-Path $root "index.html") (Join-Path $dist "index.html") -Force
Copy-Item (Join-Path $root "engineering-units.js") (Join-Path $dist "engineering-units.js") -Force
Copy-Item (Join-Path $root "circuit.js") (Join-Path $dist "circuit.js") -Force
Copy-Item (Join-Path $root "component-catalog.js") (Join-Path $dist "component-catalog.js") -Force
Copy-Item (Join-Path $root "signal-processing.js") (Join-Path $dist "signal-processing.js") -Force
Copy-Item (Join-Path $root "cpu8.js") (Join-Path $dist "cpu8.js") -Force
Copy-Item (Join-Path $root "digital-logic.js") (Join-Path $dist "digital-logic.js") -Force
Copy-Item (Join-Path $root "ml-workbench.js") (Join-Path $dist "ml-workbench.js") -Force
Copy-Item (Join-Path $root "control-systems.js") (Join-Path $dist "control-systems.js") -Force
Copy-Item (Join-Path $root "semiconductor-lab.js") (Join-Path $dist "semiconductor-lab.js") -Force
Copy-Item (Join-Path $root "ode-solver.js") (Join-Path $dist "ode-solver.js") -Force
Copy-Item (Join-Path $root "laplace-transform.js") (Join-Path $dist "laplace-transform.js") -Force
Copy-Item (Join-Path $root "LICENSE") (Join-Path $dist "LICENSE") -Force
@"
CalcScope browser build
========================
Serve this directory over a local HTTP server:

  python -m http.server 8080 --directory dist/browser

Open http://localhost:8080/

This build has no runtime JavaScript dependencies.
"@ | Set-Content (Join-Path $dist "README.txt") -Encoding ASCII
Write-Output "Browser build created at $dist"
