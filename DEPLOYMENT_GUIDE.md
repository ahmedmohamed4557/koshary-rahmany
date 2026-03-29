# 🚀 دليل نشر كشري الرحماني على الإنترنت

## ✅ ما تم إكماله تلقائياً:

```
✅ تهيئة مستودع Git
✅ إضافة جميع الملفات
✅ إنشاء Procfile للـ Railway
✅ إعداد package.json الرئيسي
✅ تحديث المتغيرات البيئية
```

---

## 📋 الخطوات المتبقية (أنت تقوم بها):

### **الخطوة 1: إنشاء حساب GitHub (دقيقة واحدة)**

1. اذهب إلى: https://github.com/signup
2. أنشئ حساب جديد (استخدم بريدك)
3. تأكد من البريد

---

### **الخطوة 2: رفع المشروع على GitHub**

بعد ما تنشئ repo، اتبع الأوامر:

```powershell
cd "C:\Users\Admin\Desktop\Koshary-Rahmany"

# استبدل USERNAME بـ اسم مستخدمك
git remote add origin https://github.com/USERNAME/koshary-rahmany.git
git branch -M main
git push -u origin main
```

---

### **الخطوة 3: إنشاء حساب MongoDB Atlas (مجاني)**

1. اذهب إلى: https://www.mongodb.com/cloud/atlas
2. سجّل دخول مجاني (استخدم GitHub للتسريع)
3. أنشئ Cluster مجاني
4. في "Database Access" أضف username و password
5. في "Network Access" اختر "Allow Access from Anywhere"
6. في Tab "Connect" انسخ Connection String:
   ```
   mongodb+srv://username:password@cluster.mongodb.net/social_app
   ```

---

### **الخطوة 4: نشر على Railway (سهل!)**

1. اذهب إلى: https://railway.app
2. اختر "Login with GitHub"
3. ارجع الصفحة وروح "New Project"
4. اختر "Deploy from GitHub repo"
5. اختر: `koshary-rahmany`
6. اضغط "Deploy"

---

### **الخطوة 5: ضبط Environment Variables**

في لوحة تحكم Railway:

**اختر Variables من القائمة اليسرى وأضف:**

```
MONGODB_URI = mongodb+srv://your-username:your-password@cluster.mongodb.net/social_app
PORT = 3000
JWT_SECRET = KosharySecureSecret123456789
NODE_ENV = production
```

**احفظ الملفات!**

---

### **الخطوة 6: احصل على الرابط**

بعد ما تنتهي البناء (5-10 دقائق):
1. اذهب إلى "Deployments" في Railway
2. حين تشتغل البناء ستشوف الرابط (مثل):
   ```
   https://koshary-rahmany-prod.up.railway.app
   ```

**انسخ هذا الرابط!** 📋

---

### **الخطوة 7: تحديث التطبيق (أخر خطوة!)**

استبدل `your-app-domain` بـ الرابط الحقيقي في:

**في Windows PowerShell:**
```powershell
cd "C:\Users\Admin\Desktop\Koshary-Rahmany"

# فتح الملفات
notepad .env.local
notepad eas.json
```

**في `.env.local`:**
```
EXPO_PUBLIC_DOMAIN=your-app-domain.up.railway.app
```

**في `eas.json` (ابحث عن `android-prod`):**
```json
"env": {
  "EXPO_PUBLIC_DOMAIN": "your-app-domain.up.railway.app"
}
```

---

### **الخطوة 8: بناء APK النهائي**

```powershell
cd "C:\Users\Admin\Desktop\Koshary-Rahmany"
npx eas build --platform android --profile android-prod
```

✅ **تمام! التطبيق سيعمل من أي مكان في العالم!** 🌍

---

## 🎯 ملخص سريع:

| الخدمة | المطلوب | الوقت |
|--------|--------|-------|
| GitHub | إنشاء حساب و رفع المشروع | 5 دقائق |
| MongoDB | إنشاء حساب و Config | 5 دقائق |
| Railway | Deploy و Setting Variables | 10 دقائق |
| APK | Build التطبيق النهائي | 10 دقائق |

**المجموع: حوالي 30 دقيقة!** ⏱️

---

## 📱 بعد الانتهاء:

- ستتمكن من تشغيل التطبيق على هاتفك من أي مكان
- جميع البيانات محفوظة على MongoDB
- API Server يعمل 24/7 على Railway
- يمكنك دعوة أصدقاء لاستخدام التطبيق

---

## ❓ لو حصلت مشكلة:

```powershell
# فحص Git Status
git status

# فحص البناء
npm install

# فحص الاتصال
ping your-app-domain.up.railway.app
```

---

**أنت تقدر تعملها! اتبع الخطوات خطوة خطوة** 💪
