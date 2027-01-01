# Panduan Build APK — Miftah Al-Alfiyyah (1002 Bait)

Paket proyek ini sudah lengkap dan siap langsung dikompilasi menjadi file **APK Android (`.apk`)** maupun **Android App Bundle (`.aab`)** untuk Play Store menggunakan **Capacitor 6** (100% offline, lengkap 1.002 bait, 12 modul, 130 soal kuis, Kamus I'rab, Laboratorium Tahfidz, dan Sertifikat).

## Isi Paket Tambahan APK
- `package.json` & `capacitor.config.json` — Konfigurasi inti Capacitor 6 (`id.miftahulislam.miftahalfiyyah`, v1.0.2).
- `resources/` — Aset lengkap untuk `@capacitor/assets`:
  - `icon-only.png` (1024×1024)
  - `icon-foreground.png` & `icon-background.png` (Android Adaptive Icon)
  - `splash.png` & `splash-dark.png` (2732×2732 mode terang & gelap)
- `www/sw.js` — Service Worker offline penuh untuk seluruh 25 file aplikasi.
- `www/shared/apk-bridge.js` — Penanganan tombol **Back** Android (tutup modal/sidebar → halaman sebelumnya → tekan 2x untuk keluar), pewarnaan StatusBar hijau zamrud, dan fallback logo lokal saat offline.
- `www/icons/icon-192.png` & `icon-512.png` — Ikon lokal offline untuk manifest & fallback logo.
- `android-config/configure-android.mjs` — Skrip penyetelan otomatis `versionCode`, `versionName`, `strings.xml`, dan `styles.xml`.
- `.github/workflows/build-apk.yml` — Workflow **Auto-Build APK di cloud GitHub** (tanpa perlu install Android Studio).
- `build-apk.bat` (Windows) & `build-apk.sh` (Linux/macOS) — Skrip build lokal 1 klik.

---

## Cara 1 (Paling Mudah — Tanpa Android Studio via GitHub Actions)
Cocok jika komputer terbatas atau tidak ingin mengunduh Android Studio (±3 GB):

1. Buat repositori baru di [GitHub](https://github.com/new) (boleh **Public** atau **Private**).
2. Ekstrak file ZIP ini, lalu unggah seluruh isi folder `miftah-al-alfiyyah-apk/` ke repositori tersebut (pastikan folder `.github/workflows/build-apk.yml` ikut terunggah).
3. Buka tab **Actions** di repositori GitHub Anda.
4. Pilih workflow **Build APK Miftah Al-Alfiyyah** → klik **Run workflow** (atau otomatis jalan setiap kali Anda push ke branch `main`).
5. Tunggu ±2–3 menit sampai status centang hijau, lalu gulir ke bagian **Artifacts** dan unduh **`Miftah-Al-Alfiyyah-v1.0.2-APK`**.
6. Ekstrak ZIP artifact tersebut untuk mendapatkan file `Miftah-Al-Alfiyyah-v1.0.2-debug.apk`, lalu kirim ke HP Android dan instal!

---

## Cara 2 (Build Lokal di Laptop / PC)
**Prasyarat:** Node.js 18/20+, Java JDK 17, dan Android SDK (via Android Studio).

### Windows
1. Ekstrak ZIP ini.
2. Klik dua kali file **`build-apk.bat`** (atau jalankan via CMD/PowerShell di dalam folder proyek).
3. File APK jadi akan otomatis tersimpan di:
   `dist-apk\Miftah-Al-Alfiyyah-v1.0.2-debug.apk`

### macOS / Linux
```bash
chmod +x build-apk.sh
./build-apk.sh
```
File APK jadi tersimpan di: `dist-apk/Miftah-Al-Alfiyyah-v1.0.2-debug.apk`.

---

## Cara 3 (APK Release Bertanda Tangan / Upload ke Google Play Store)
Jika aplikasi ingin dipublikasikan ke Google Play Store atau dibagikan sebagai **Signed Release APK**:

1. Jalankan persiapan awal:
   ```bash
   npm install
   npx cap add android
   node android-config/configure-android.mjs
   npx capacitor-assets generate --android
   npx cap sync android
   ```
2. Buka proyek Android di Android Studio:
   ```bash
   npm run cap:open
   ```
3. Di Android Studio pilih menu **Build → Generate Signed Bundle / APK...**:
   - Pilih **APK** (untuk distribusi langsung) atau **Android App Bundle (AAB)** (untuk Google Play Store).
   - Buat keystore baru (`.jks`) dan simpan password + file keystore di tempat aman.
   - Pilih varian **release** → klik **Create**.

---

## Catatan Penggunaan & Kustomisasi
- **Mengganti Ikon dengan Logo Resmi LBBA:** Cukup ganti file `resources/icon-only.png`, `resources/icon-foreground.png`, `www/icons/icon-192.png`, dan `www/icons/icon-512.png`, lalu jalankan ulang `npx capacitor-assets generate --android && npx cap sync android`.
- **Update Materi di Masa Depan:** Setelah mengubah file di folder `www/`, jalankan `npx cap sync android` sebelum mem-build ulang APK.
