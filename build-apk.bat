@echo off
REM Set JAVA_HOME to the JDK installation directory
set JAVA_HOME=C:\Program Files\Java\jdk-18.0.2.1

REM Set Gradle configuration for larger builds
set GRADLE_OPTS=-Xmx2048m

REM Navigate to android directory
cd /d "%~dp0android"

REM Build release APK
echo Building Android APK...
echo.

call .\gradlew.bat assembleRelease

if !ERRORLEVEL! == 0 (
    echo.
    echo ========================================
    echo APK Build Successful!
    echo ========================================
    echo.
    echo APK Location: %cd%\app\build\outputs\apk\release\app-release.apk
    echo.
    echo You can now:
    echo 1. Install on Android device: adb install -r app\build\outputs\apk\release\app-release.apk
    echo 2. Upload to Google Play Store
    echo 3. Share directly
    echo.
) else (
    echo.
    echo ========================================
    echo APK Build Failed!
    echo ========================================
    echo.
    echo Error Code: !ERRORLEVEL!
    echo.
    echo Possible reasons:
    echo 1. Android SDK not installed
    echo 2. Android SDK location not in ANDROID_HOME
    echo 3. Insufficient disk space
    echo 4. JDK or Gradle issues
    echo.
    echo For more information, check Gradle documentation
    echo.
)

pause
