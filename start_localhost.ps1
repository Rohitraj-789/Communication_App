# ConnectPulse Localhost Launcher
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Starting ConnectPulse Real-Time Communication App" -ForegroundColor BrightWhite
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

Set-Location $PSScriptRoot

Write-Host "[1/2] Checking Node.js..." -ForegroundColor Yellow
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Node.js is not found. Please install Node.js." -ForegroundColor Red
    Read-Host "Press Enter to exit..."
    exit
}

Write-Host "[2/2] Launching server on http://localhost:5000 ..." -ForegroundColor Green
Start-Process "http://localhost:5000"

npm start
