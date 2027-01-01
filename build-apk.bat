@echo off
chcp 65001 >nul
echo ====================================================================
echo   MIFTAH AL-ALFIYYAH (1002 BAIT) — AUTO BUILD APK ANDROID (WINDOWS)
echo ====================================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js belum terpasang. Unduh di https://nodejs.org/
  pause
  exit /b 1
)

where java >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Java JDK 17 belum terpasang. Unduh Temurin JDK 17 di https://adoptium.net/
  pause
  exit /b 1
)

echo [1/5] Menginstal dependensi Capacitor...
call npm install
if errorlevel 1 exit /b 1

if not exist android (
  echo [2/5] Menambahkan platform Android...
  call npx cap add android
  if errorlevel 1 exit /b 1
) else (
  echo [2/5] Folder android sudah ada, lanjut...
)

echo [3/5] Menerapkan konfigurasi, ikon, dan splash screen...
call node android-config/configure-android.mjs
call npx capacitor-assets generate --android
call npx cap sync android
if errorlevel 1 exit /b 1

echo [4/5] Membangun APK Debug via Gradle...
pushd android
call gradlew.bat assembleDebug
if errorlevel 1 (
  popd
  echo [ERROR] Build Gradle gagal. Pastikan ANDROID_HOME / Android SDK sudah terpasang.
  pause
  exit /b 1
)
popd

echo [5/5] Menyalin file APK ke folder dist-apk...
if not exist dist-apk mkdir dist-apk
copy /Y android\app\build\outputs\apk\debug\app-debug.apk dist-apk\Miftah-Al-Alfiyyah-v1.0.2-debug.apk >nul

echo.
echo ====================================================================
echo   BERHASIL! File APK siap dipasang di HP Android:
echo   dist-apk\Miftah-Al-Alfiyyah-v1.0.2-debug.apk
echo ====================================================================
pause
