@echo off
setlocal enabledelayedexpansion

REM Color codes (using ANSI escape sequences)
set "RESET=[0m"
set "RED=[31m"
set "GREEN=[32m"
set "YELLOW=[33m"
set "BLUE=[34m"

echo.
echo %BLUE%=================================================================================%RESET%
echo %BLUE%  كشري الرحماني - بدء التطبيق مع قاعدة البيانات%RESET%
echo %BLUE%  Koshary Rahmany - Complete Startup%RESET%
echo %BLUE%=================================================================================%RESET%
echo.

echo %YELLOW%📊 فحص MongoDB...%RESET%
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if errorlevel 1 (
    echo %YELLOW%تحذير: MongoDB لا يعمل حالياً%RESET%
    echo %YELLOW%يرجى تشغيل MongoDB من خلال:%RESET%
    echo   - MongoDB Compass
    echo   - أو الأمر: mongod --dbpath "%%USERPROFILE%%\mongodb\data"%RESET%
) else (
    echo %GREEN%✅ MongoDB يعمل%RESET%
)

echo.
echo %YELLOW%🔌 بدء API Server...%RESET%
cd /d "%~dp0social-api"

REM Check if node_modules exists
if not exist "node_modules" (
    echo %YELLOW%تثبيت المتعلقات...%RESET%
    call npm install
)

REM Start the API server
start "Koshary API Server" cmd /k npm start

timeout /t 3 /nobreak

echo.
echo %GREEN%✅ تم بنجاح! التطبيق جاهز للعمل%RESET%
echo.
echo %YELLOW%📱 بيانات الاتصال:%RESET%
echo    API URL: %BLUE%http://localhost:3000%RESET%
echo    MongoDB: %BLUE%mongodb://localhost:27017/social_app%RESET%
echo.
echo %YELLOW%🔐 حساب الادمن:%RESET%
echo    Username: %BLUE%ghoul%RESET%
echo    Password: %BLUE%152488+aA%RESET%
echo.
echo %YELLOW%📝 الخطوات التالية:%RESET%
echo    1️⃣  بنّي APK جديد: %BLUE%npx eas build --platform android --profile android-prod%RESET%
echo    2️⃣  ثبّت التطبيق على هاتفك
echo    3️⃣  سجّل الدخول باستخدام بيانات الادمن أعلاه
echo    4️⃣  البيانات محفوظة الآن على جميع الأجهزة! 🎉
echo.
echo %YELLOW%ملاحظة: API Server يعمل في نافذة منفصلة%RESET%
echo.
pause
