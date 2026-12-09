# Instala el Pasador en VS Code (Windows).
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Get-Command code -ErrorAction SilentlyContinue)) {
  Write-Host "ERROR: no encuentro el comando 'code'. Reinstala VS Code marcando 'Agregar a PATH', o abri una terminal nueva." -ForegroundColor Red
  exit 2
}

$vsix = Get-ChildItem -Path dist -Filter 'pasador-sesiones-*.vsix' -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $vsix) {
  Write-Host "ERROR: no hay ningun .vsix en dist\. Generalo con: npx @vscode/vsce package --out dist\" -ForegroundColor Red
  exit 1
}

code --install-extension $vsix.FullName --force
if (-not (code --list-extensions --show-versions | Select-String 'local.pasador-sesiones')) {
  Write-Host "ERROR: la extension no aparece instalada." -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "LISTO. En cada ventana de VS Code: Ctrl+Shift+P > Developer: Reload Window" -ForegroundColor Green
