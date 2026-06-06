Set-Location (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "tools\page-creator")
if (-not (Test-Path "node_modules")) {
  Write-Host "Installing dependencies..."
  npm install
}
npm run start
