#!/usr/bin/env bash
# build-eas.sh - Automated EAS Build script for macOS/Linux users

set -e

echo "========================================"
echo "Koshary Rahmany APK Builder"
echo "========================================"
echo ""

# Check if npm is available
if ! command -v npm &> /dev/null; then
    echo "ERROR: npm not found in PATH"
    echo "Please install Node.js from https://nodejs.org"
    exit 1
fi

echo "✓ Node.js and npm are available"
echo ""

PROJECT_ROOT=$(dirname "$0")
cd "$PROJECT_ROOT"

# Check if eas-cli is installed
echo "Checking EAS CLI installation..."
if ! npm list -g eas-cli 2>/dev/null | grep -q "eas-cli"; then
    echo "Installing EAS CLI globally..."
    npm install -g eas-cli
    if [ $? -ne 0 ]; then
        echo "Failed to install EAS CLI"
        exit 1
    fi
fi

echo "✓ EAS CLI is ready"
echo ""

# Check Expo login
echo "Checking Expo authentication..."
if ! npx eas whoami 2>/dev/null | grep -q "@"; then
    echo "You need to log in to your Expo account"
    echo ""
    echo "If you don't have an Expo account:"
    echo "  1. Visit https://expo.dev/signup"
    echo "  2. Create an account (it's free!)"
    echo ""
    echo "Logging you in..."
    npx eas login
    
    if [ $? -ne 0 ]; then
        echo "Login failed"
        exit 1
    fi
else
    echo "✓ Already logged in"
fi

echo ""
echo "========================================"
echo "Starting APK Build..."
echo "========================================"
echo ""
echo "This will build your APK in the cloud. You can watch the progress online."
echo ""

# Build APK
echo "Building APK..."
npx eas build \
  --platform android \
  --profile android-prod

if [ $? -ne 0 ]; then
    echo ""
    echo "Build failed!"
    exit 1
fi

echo ""
echo "========================================"
echo "✓ Build Completed Successfully!"
echo "========================================"
echo ""
echo "Your APK has been built and is ready to download!"
echo ""
echo "Next steps:"
echo "  1. Open the EAS build link to download the APK"
echo "  2. Install it on your Android device"
echo "  3. Test and verify everything works"
echo "  4. When ready, upload to Google Play Store"
echo ""
