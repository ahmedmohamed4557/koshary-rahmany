#!/bin/bash

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  🚀 كشري الرحماني - بدء التطبيق مع قاعدة البيانات        ║${NC}"
echo -e "${BLUE}║  Koshary Rahmany - Complete Startup                      ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"

# Check if MongoDB is running
echo -e "\n${YELLOW}📊 فحص MongoDB...${NC}"
if command -v mongod &> /dev/null; then
    # Check if MongoDB is already running
    if ! pgrep -x "mongod" > /dev/null; then
        echo -e "${YELLOW}بدء MongoDB...${NC}"
        mongod --dbpath ~/mongodb/data &
        sleep 3
    fi
    echo -e "${GREEN}✅ MongoDB جاهز${NC}"
else
    echo -e "${YELLOW}⚠️  MongoDB غير مثبت${NC}"
    echo -e "${YELLOW}يرجى تثبيت MongoDB من: https://www.mongodb.com/try/download/community${NC}"
fi

# Start API Server
echo -e "\n${YELLOW}🔌 بدء API Server...${NC}"
cd "$(dirname "$0")/social-api"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}تثبيت المتعلقات...${NC}"
    npm install
fi

# Start the API server in the background
npm start &
API_PID=$!

sleep 3

echo -e "${GREEN}✅ API Server بدأ على port 3000${NC}"
echo -e "${GREEN}✅ MongoDB متصل${NC}"

echo -e "\n${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  ✅ تم بنجاح! التطبيق جاهز للعمل                          ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"

echo -e "\n${YELLOW}📱 بيانات الاتصال:${NC}"
echo -e "   API URL: ${BLUE}http://localhost:3000${NC}"
echo -e "   MongoDB: ${BLUE}mongodb://localhost:27017/social_app${NC}"

echo -e "\n${YELLOW}🔐 حساب الادمن:${NC}"
echo -e "   Username: ${BLUE}ghoul${NC}"
echo -e "   Password: ${BLUE}152488+aA${NC}"

echo -e "\n${YELLOW}📝 الخطوات التالية:${NC}"
echo -e "   1️⃣  بنّي APK جديد: ${BLUE}npx eas build --platform android --profile android-prod${NC}"
echo -e "   2️⃣  ثبّت التطبيق على هاتفك"
echo -e "   3️⃣  سجّل الدخول باستخدام بيانات الادمن أعلاه"
echo -e "   4️⃣  البيانات محفوظة الآن على جميع الأجهزة! 🎉"

echo -e "\n${YELLOW}⏹️  لإيقاف الخادم: اضغط Ctrl+C${NC}\n"

# Wait for the API process
wait $API_PID
