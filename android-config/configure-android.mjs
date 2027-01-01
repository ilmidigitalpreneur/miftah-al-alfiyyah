/**
 * Skrip Konfigurasi Otomatis Proyek Android (Capacitor 6)
 * Dijalankan otomatis setelah `npx cap add android` untuk menyetel:
 * - versionCode (102) & versionName ("1.0.2") di android/app/build.gradle
 * - Nama aplikasi di strings.xml
 * - Warna StatusBar & NavigationBar tema Hijau Zamrud di styles.xml
 */
import fs from "fs";
import path from "path";

const androidDir = path.resolve("android");
if (!fs.existsSync(androidDir)) {
  console.error("Folder android/ belum ada. Jalankan 'npx cap add android' terlebih dahulu.");
  process.exit(1);
}

// 1. Update versionCode & versionName di android/app/build.gradle
const gradlePath = path.join(androidDir, "app", "build.gradle");
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, "utf8");
  gradle = gradle.replace(/versionCode\s+\d+/, "versionCode 102");
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "1.0.2"');
  fs.writeFileSync(gradlePath, gradle, "utf8");
  console.log("[OK] Updated versionCode=102, versionName=1.0.2 in android/app/build.gradle");
}

// 2. Update strings.xml
const stringsPath = path.join(androidDir, "app", "src", "main", "res", "values", "strings.xml");
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, "utf8");
  stringsXml = stringsXml.replace(
    /<string name="app_name">.*?<\/string>/,
    '<string name="app_name">Miftah Al-Alfiyyah</string>'
  );
  stringsXml = stringsXml.replace(
    /<string name="title_activity_main">.*?<\/string>/,
    '<string name="title_activity_main">Miftah Al-Alfiyyah</string>'
  );
  fs.writeFileSync(stringsPath, stringsXml, "utf8");
  console.log("[OK] Updated app_name in strings.xml");
}

// 3. Update styles.xml untuk warna StatusBar & NavigationBar
const stylesPath = path.join(androidDir, "app", "src", "main", "res", "values", "styles.xml");
if (fs.existsSync(stylesPath)) {
  let stylesXml = fs.readFileSync(stylesPath, "utf8");
  if (!stylesXml.includes("android:statusBarColor")) {
    stylesXml = stylesXml.replace(
      /<style name="AppTheme\.NoActionBar"[^>]*>/,
      `$&
        <item name="android:statusBarColor">#064e3b</item>
        <item name="android:navigationBarColor">#022c22</item>`
    );
    fs.writeFileSync(stylesPath, stylesXml, "utf8");
    console.log("[OK] Applied emerald statusBarColor & navigationBarColor in styles.xml");
  }
}

console.log("[DONE] Konfigurasi Android Miftah Al-Alfiyyah selesai.");
