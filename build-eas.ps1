# Build APK using EAS Build (Recommended)
#
# This script automates the EAS Build process for the Koshary Rahmany app
# EAS Build is the official Expo way to build APKs without needing Android SDK

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Koshary Rahmany APK Builder" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if npm is available
$npmPath = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npmPath) {
    Write-Host "ERROR: npm not found in PATH" -ForegroundColor Red
    Write-Host "Please install Node.js first from https://nodejs.org" -ForegroundColor Yellow
    exit 1
}

Write-Host "✓ Node.js and npm are available" -ForegroundColor Green
Write-Host ""

# Get project root
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

# Check if eas-cli is installed
Write-Host "Checking EAS CLI installation..." -ForegroundColor Yellow
$easCheck = npm list -g eas-cli 2>&1 | Select-String "eas-cli"

if (-not $easCheck) {
    Write-Host "Installing EAS CLI globally..." -ForegroundColor Yellow
    npm install -g eas-cli
if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to install EAS CLI" -ForegroundColor Red
        exit 1
    }
}

Write-Host "✓ EAS CLI is ready" -ForegroundColor Green
Write-Host ""

# Check Expo login
Write-Host "Checking Expo authentication..." -ForegroundColor Yellow
$loginCheck = npx eas whoami 2>&1

if ($loginCheck -match "Log in to Expo" -or $LASTEXITCODE -ne 0) {
    Write-Host "You need to log in to your Expo account" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "If you don't have an Expo account:" -ForegroundColor Cyan
    Write-Host "  1. Visit https://expo.dev/signup" -ForegroundColor Cyan
    Write-Host "  2. Create an account (it's free!)" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Logging you in..." -ForegroundColor Yellow
    npx eas login
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Login failed" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "✓ Already logged in" -ForegroundColor Green
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Starting APK Build..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This will build your APK in the cloud. You can watch the progress online." -ForegroundColor Yellow
Write-Host ""

# Build APK
Write-Host "Building APK..." -ForegroundColor Yellow
npx eas build `
  --platform android `
  --profile android-prod

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "Build failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "✓ Build Completed Successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Your APK has been built and is ready to download!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Open the EAS build link to download the APK" -ForegroundColor Cyan
Write-Host "  2. Install it on your Android device" -ForegroundColor Cyan
Write-Host "  3. Test and verify everything works" -ForegroundColor Cyan
Write-Host "  4. When ready, upload to Google Play Store" -ForegroundColor Cyan
Write-Host ""

