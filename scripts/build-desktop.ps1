$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
if (-not (Get-Command javac -ErrorAction SilentlyContinue)) { throw "JDK 17+ is required." }
if (-not (Get-Command jar -ErrorAction SilentlyContinue)) { throw "JDK 17+ with jar is required." }
New-Item -ItemType Directory -Force -Path (Join-Path $root "dist\desktop") | Out-Null
javac -encoding UTF-8 *.java
jar cfe (Join-Path $root "dist\desktop\CalcScope.jar") CalcScope *.class
Write-Output "Desktop JAR created at dist\desktop\CalcScope.jar"
