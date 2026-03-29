$env:JAVA_HOME = "C:\Program Files\Java\jdk-18.0.2.1"
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

# Set Android SDK (for build purposes)
$env:ANDROID_SDK_ROOT = "$env:LOCALAPPDATA\Android\Sdk"

cd "C:\Users\Admin\Desktop\Koshary-Rahmany\android"

Write-Host "Starting Android APK Build..." -ForegroundColor Cyan
Write-Host "Using Java: $env:JAVA_HOME" -ForegroundColor Yellow
Write-Host ""

# Run gradle build
.\gradlew.bat assembleRelease

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Build Successful!" -ForegroundColor Green
    
    # Find APK file
    $apkPath = "app\build\outputs\apk\release\app-release.apk"
    
    if (Test-Path $apkPath) {
        Write-Host "APK Location: $apkPath" -ForegroundColor Green
        
        # Copy to Desktop
        $desktopPath = "$env:USERPROFILE\Desktop\app-release.apk"
        Copy-Item -Path $apkPath -Destination $desktopPath -Force
        
        Write-Host "✅ Copied to Desktop: $desktopPath" -ForegroundColor Green
        Write-Host ""
        Write-Host "Your APK is ready on Desktop! 🎉" -ForegroundColor Green
    } else {
        Write-Host "❌ APK file not found" -ForegroundColor Red
    }
} else {
    Write-Host ""
    Write-Host "❌ Build Failed!" -ForegroundColor Red
    Write-Host "This is because Android SDK is not installed." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Alternative solutions:" -ForegroundColor Cyan
    Write-Host "1. Use Cloud Build (EAS): npx eas build --platform android --profile android-prod" -ForegroundColor White
    Write-Host "2. Install Android Studio from: https://developer.android.com/studio" -ForegroundColor White
}
