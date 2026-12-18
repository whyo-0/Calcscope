$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$python = Get-Command python -ErrorAction SilentlyContinue
if ($python) {
  python -m http.server 8080
} else {
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) { throw "Install Python or Node.js to serve CalcScope locally." }
  npx --yes http-server . -p 8080
}
