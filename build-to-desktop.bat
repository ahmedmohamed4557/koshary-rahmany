@echo off
REM Build APK using EAS and download to Desktop

setlocal enabledelayedexpansion

cd /d "C:\Users\Admin\Desktop\Koshary-Rahmany"

echo Building APK with EAS...
echo.

REM Check if logged in, if not prompt login
npx eas whoami >nul 2>&1
if !ERRORLEVEL! neq 0 (
    echo You need to log in to Expo first
    echo Logging in...
    npx eas login
    if !ERRORLEVEL! neq 0 (
        echo Login failed
        exit /b 1
    )
)

REM Build APK
echo.
echo Starting APK build (this may take 5-15 minutes)...
echo.

npx eas build ^
  --platform android ^
  --profile android-prod ^
  --wait

if !ERRORLEVEL! equ 0 (
    echo.
    echo Build successful!
    echo.
    echo Download your APK from the EAS dashboard:
    echo https://expo.dev/builds
    echo.
    echo Once downloaded, move the APK to Desktop if needed
    echo.
) else (
    echo.
    echo Build failed! Check the EAS dashboard for details
    echo https://expo.dev/builds
    echo.
)

pause
