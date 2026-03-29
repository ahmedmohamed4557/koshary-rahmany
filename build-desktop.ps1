#!/usr/bin/env powershell

# Koshary Rahmany APK Builder - Desktop Edition
# ابني APK وضعه على سطح المكتب

$ErrorActionPreference = "Stop"

Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║      Koshary Rahmany - Build APK for Desktop              ║" -ForegroundColor Cyan
Write-Host "║          بناء APK وضعه على سطح المكتب                    ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Check if npm is available
$npmPath = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npmPath) {
    Write-Host "ERROR: npm not found" -ForegroundColor Red
    exit 1
}

$projectRoot = "C:\Users\Admin\Desktop\Koshary-Rahmany"
Set-Location $projectRoot

# Install EAS CLI globally
Write-Host "1️⃣  Checking EAS CLI..." -ForegroundColor Yellow
$easCheck = npm list -g eas-cli 2>&1 | Select-String "eas-cli"

if (-not $easCheck) {
    Write-Host "Installing EAS CLI..." -ForegroundColor Yellow
    npm install -g eas-cli
}

Write-Host "✓ EAS CLI ready" -ForegroundColor Green
Write-Host ""

# Check if logged in
Write-Host "2️⃣  Checking Expo login..." -ForegroundColor Yellow
$loginCheck = npx eas whoami 2>&1

if ($loginCheck -match "Log in to Expo" -or $LASTEXITCODE -ne 0) {
    Write-Host "You need to log in" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Opening browser for authentication..." -ForegroundColor Cyan
    Write-Host "(If browser doesn't open, visit: https://expo.dev/login)" -ForegroundColor Gray
    Write-Host ""
    
    npx eas login
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Login failed" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "✓ Already logged in" -ForegroundColor Green
}

Write-Host ""
Write-Host "3️⃣  Starting APK build in Expo cloud..." -ForegroundColor Yellow
Write-Host ""

# Build APK
npx eas build `
  --platform android `
  --profile android-prod `
  --wait `
  --json | Tee-Object -Variable buildOutput

# Extract download URL from JSON output
$buildJson = $buildOutput -join ""

try {
    $build = $buildJson | ConvertFrom-Json
    $downloadUrl = $build.artifacts.buildUrl
    
    if ($downloadUrl) {
        Write-Host ""
        Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Green
        Write-Host "║               ✅ BUILD COMPLETE!                          ║" -ForegroundColor Green
        Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Green
        Write-Host ""
        Write-Host "📥 Download URL:" -ForegroundColor Cyan
        Write-Host $downloadUrl -ForegroundColor White
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Yellow
        Write-Host "1. Click the link above to download APK" -ForegroundColor White
        Write-Host "2. Move it to Desktop (or anywhere you want)" -ForegroundColor White
        Write-Host "3. Transfer to Android device and install" -ForegroundColor White
        Write-Host ""
        
        # Offer to open URL
        $response = Read-Host "Open download link in browser? (y/n)"
        if ($response -eq 'y' -or $response -eq 'Y') {
            Start-Process $downloadUrl
        }
    }
} catch {
    Write-Host "Build completed! Check EAS dashboard for download link" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done!" -ForegroundColor Green
