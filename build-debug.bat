@echo off
setlocal enabledelayedexpansion

REM Set environment variables
set JAVA_HOME=C:\Program Files\Java\jdk-18.0.2.1
set PATH=C:\Program Files\nodejs;!PATH!

cd /d "C:\Users\Admin\Desktop\Koshary-Rahmany\android"

echo Building APK...
echo.

call .\gradlew.bat assembleDebug --info

if !ERRORLEVEL! == 0 (
    echo.
    echo =========================================
    echo Building APK...
    
    set APK_PATH=app\build\outputs\apk\debug\app-debug.apk
    set DESKTOP_PATH=%USERPROFILE%\Desktop\app-debug.apk
    
    if exist "!APK_PATH!" (
        echo APK found: !APK_PATH!
        copy "!APK_PATH!" "!DESKTOP_PATH!"
        echo.
        echo SUCCESS - APK copied to Desktop: !DESKTOP_PATH!
        echo.
        echo Your APK is ready!
    ) else (
        echo APK not found at: !APK_PATH!
    )
) else (
    echo Build failed
)
