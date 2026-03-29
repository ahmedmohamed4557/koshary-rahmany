#!/usr/bin/env pwsh

# Windows PowerShell Script to start everything

Write-Host "`n" -ForegroundColor Gray
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  كشري الرحماني - بدء التطبيق مع قاعدة البيانات           ║" -ForegroundColor Cyan
Write-Host "║  Koshary Rahmany - Complete Startup                      ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host "`n"

# Check MongoDB
Write-Host "📊 فحص MongoDB..." -ForegroundColor Yellow
$mongoRunning = Get-Process mongod -ErrorAction SilentlyContinue
if ($mongoRunning) {
    Write-Host "✅ MongoDB يعمل" -ForegroundColor Green
} else {
    Write-Host "⚠️  MongoDB غير مشغّل" -ForegroundColor Yellow
    Write-Host "   يرجى تشغيل MongoDB قبل المتابعة" -ForegroundColor Yellow
    Write-Host "   الأوامر المتاحة:" -ForegroundColor Gray
    Write-Host "   - `mongod --dbpath C:\mongodb\data`" -ForegroundColor Cyan
}

# Start API Server
Write-Host "`n🔌 بدء API Server..." -ForegroundColor Yellow
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location "$projectRoot\social-api"

# Check node_modules
if (-not (Test-Path "node_modules")) {
    Write-Host "📦 تثبيت المتعلقات..." -ForegroundColor Yellow
    npm install
}

# Start API in new PowerShell window
$apiProcess = Start-Process powershell -ArgumentList "-NoExit -Command `"Set-Location '$projectRoot\social-api'; npm start`"" -PassThru

Start-Sleep -Seconds 3

Write-Host "`n"
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  ✅ تم بنجاح! التطبيق جاهز للعمل                          ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan

Write-Host "`n📱 بيانات الاتصال:" -ForegroundColor Yellow
Write-Host "   API URL: " -ForegroundColor Gray -NoNewline
Write-Host "http://localhost:3000" -ForegroundColor Cyan

Write-Host "   MongoDB: " -ForegroundColor Gray -NoNewline
Write-Host "mongodb://localhost:27017/social_app" -ForegroundColor Cyan

Write-Host "`n🔐 حساب الادمن:" -ForegroundColor Yellow
Write-Host "   Username: " -ForegroundColor Gray -NoNewline
Write-Host "ghoul" -ForegroundColor Cyan

Write-Host "   Password: " -ForegroundColor Gray -NoNewline
Write-Host "152488+aA" -ForegroundColor Cyan

Write-Host "`n📝 الخطوات التالية:" -ForegroundColor Yellow
Write-Host "   1️⃣  بنّي APK جديد: " -ForegroundColor Gray -NoNewline
Write-Host "npx eas build --platform android --profile android-prod" -ForegroundColor Cyan

Write-Host "   2️⃣  ثبّت التطبيق على هاتفك"
Write-Host "   3️⃣  سجّل الدخول باستخدام بيانات الادمن أعلاه"
Write-Host "   4️⃣  البيانات محفوظة الآن على جميع الأجهزة! 🎉"

Write-Host "`n"
Write-Host "API Server يعمل في نافذة منفصلة. اضغط Ctrl+C هنا للإيقاف" -ForegroundColor Yellow
Write-Host "`n"

# Keep this window open
Read-Host "اضغط Enter للخروج"
Stop-Process -Id $apiProcess.Id -Force -ErrorAction SilentlyContinue
