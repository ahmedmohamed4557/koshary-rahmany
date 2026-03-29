# بناء التطبيق
# Building the App

---

## ⚡ الطريقة السريعة (Quick Way)

### العربية:
```powershell
# شغل هذا الأمر من مجلد المشروع
.\build-eas.ps1
```

ثم اتبع التعليمات على الشاشة.

### English:
```powershell
# Run this from project directory
.\build-eas.ps1
```

Then follow the on-screen instructions.

---

## 📋 ما تم إصلاحه
## What Was Fixed

### ✅ البرنامج (Arabic)
- ✅ ثبت 1171 패키지npm 
- ✅ تم حل جميع أخطاء البرنامج
- ✅ تم توليد كود Android الأصلي
- ✅ تثبيت Java و Node.js
- ✅ البرنامج جاهز 100% للبناء

### ✅ English
- ✅ Installed 1171 npm packages
- ✅ Fixed all code errors
- ✅ Generated native Android code
- ✅ Installed Java and Node.js
- ✅ Project 100% ready to build

---

## 🚀 خطوات البناء
## Build Steps

### خطوة 1: سجل الدخول إلى Expo
### Step 1: Log in to Expo

إذا لم تملك حساب:
- اذهب إلى https://expo.dev/signup
- اإنشاء حساب مجاني

If you don't have an account:
- Go to https://expo.dev/signup  
- Create a free account

```bash
npx eas login
```

### خطوة 2: ابدأ البناء
### Step 2: Start the Build

```bash
npx eas build --platform android --profile android-prod
```

أو استخدم السكريبت التلقائي:
Or use the automated script:

```powershell
.\build-eas.ps1
```

### خطوة 3: انتظر النتيجة
### Step 3: Wait for Build

- ⏱️ المرة الأولى: 5-10 دقائق
- ⏱️ First time: 5-10 minutes
- ⏱️ المرات التالية: 2-3 دقائق
- ⏱️ Next builds: 2-3 minutes

### خطوة 4: حمل الملف
### Step 4: Download APK

- سيصلك بريد إلكتروني برابط التحميل
- You'll get an email with download link
- أو شوف لوحة تحكم EAS
- Or check EAS dashboard

---

## 📱 تثبيت على الجهاز
## Install on Device

```bash
# حمل APK أولاً
# Download APK first

adb install -r app-release.apk
```

---

## 🆘 حل المشاكل
## Troubleshooting

### مشكلة: لم يتم تسجيل الدخول
### Problem: Not logged in

الحل:
```bash
npx eas login
```

### مشكلة: البناء فشل
### Problem: Build failed

- تأكد من حسابك نشط
- Make sure account is active
- تحقق من الإنترنت
- Check internet connection
- جرب مرة أخرى
- Try again

---

## 📚 ملفات المرجع
## Reference Files

- `BUILD_APK.md` - تعليمات بناء مفصلة / Detailed build instructions
- `PROJECT_FIX_SUMMARY.md` - ملخص الإصلاحات / Fix summary
- `README.md` - معلومات المشروع / Project info

---

**الحالة: جاهز للبناء!** 🎉
**Status: Ready to build!** 🎉

استخدم `.\build-eas.ps1` الآن!
Use `.\build-eas.ps1` now!
