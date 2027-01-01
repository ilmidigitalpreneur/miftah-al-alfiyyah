#!/usr/bin/env bash
set -euo pipefail

echo "===================================================================="
echo "  MIFTAH AL-ALFIYYAH (1002 BAIT) — AUTO BUILD APK ANDROID"
echo "===================================================================="

command -v node >/dev/null 2>&1 || { echo "[ERROR] Node.js belum terpasang."; exit 1; }
command -v java >/dev/null 2>&1 || { echo "[ERROR] Java JDK 17 belum terpasang."; exit 1; }

echo "[1/5] Menginstal dependensi Capacitor..."
npm install

if [ ! -d "android" ]; then
  echo "[2/5] Menambahkan platform Android..."
  npx cap add android
else
  echo "[2/5] Folder android/ sudah ada, lanjut..."
fi

echo "[3/5] Menerapkan konfigurasi, ikon, dan splash screen..."
node android-config/configure-android.mjs
npx capacitor-assets generate --android
npx cap sync android

echo "[4/5] Membangun APK Debug via Gradle..."
(cd android && chmod +x gradlew && ./gradlew assembleDebug)

echo "[5/5] Menyalin file APK ke folder dist-apk/..."
mkdir -p dist-apk
cp android/app/build/outputs/apk/debug/app-debug.apk dist-apk/Miftah-Al-Alfiyyah-v1.0.2-debug.apk

echo ""
echo "===================================================================="
echo "  BERHASIL! File APK siap dipasang di HP Android:"
echo "  dist-apk/Miftah-Al-Alfiyyah-v1.0.2-debug.apk"
echo "===================================================================="
