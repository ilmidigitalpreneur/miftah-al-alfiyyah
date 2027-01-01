/* ==========================================================================
   MIFTAH AL-ALFIYYAH — ANDROID APK & OFFLINE BRIDGE
   - Tombol Back fisik/gestur Android (tutup modal/sidebar -> back -> double-tap keluar)
   - Penyesuaian warna StatusBar & SplashScreen Capacitor
   - Fallback logo lokal saat mode 100% offline
   - Registrasi Service Worker PWA
   ========================================================================== */
(function () {
  "use strict";

  const isSubdir = /\/(materi|pages)\//.test(window.location.pathname);
  const rootPrefix = isSubdir ? ".." : ".";

  // Fallback logo lokal jika gambar eksternal gagal dimuat saat offline
  document.addEventListener(
    "error",
    function (e) {
      const el = e.target;
      if (el && el.tagName === "IMG" && !el.dataset.fallbackApplied) {
        el.dataset.fallbackApplied = "1";
        el.src = rootPrefix + "/icons/icon-192.png";
        el.style.display = "block";
      }
    },
    true
  );

  document.addEventListener("DOMContentLoaded", function () {
    // Registrasi Service Worker (aman di https/http; dilewati pada file://)
    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" || window.location.protocol === "http:")
    ) {
      navigator.serviceWorker.register(rootPrefix + "/sw.js").catch(function () {});
    }

    // Aktifkan integrasi native hanya saat berjalan di dalam APK Capacitor
    const cap = window.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) {
      return;
    }

    document.documentElement.classList.add("is-android-apk");
    const plugins = cap.Plugins || {};

    if (plugins.StatusBar) {
      try {
        plugins.StatusBar.setBackgroundColor({ color: "#064e3b" });
        plugins.StatusBar.setStyle({ style: "DARK" });
        plugins.StatusBar.setOverlaysWebView({ overlay: false });
      } catch (err) {}
    }

    if (plugins.SplashScreen) {
      try {
        setTimeout(function () {
          plugins.SplashScreen.hide();
        }, 350);
      } catch (err) {}
    }

    // Penanganan tombol Back Android
    if (plugins.App) {
      let lastBackTime = 0;
      plugins.App.addListener("backButton", function () {
        const openModal = document.querySelector(".modal-overlay.open");
        if (openModal) {
          openModal.classList.remove("open");
          return;
        }
        const openSidebar = document.querySelector(".sidebar.open");
        if (openSidebar) {
          openSidebar.classList.remove("open");
          return;
        }

        const path = window.location.pathname;
        const isHome =
          !isSubdir &&
          (path === "/" || path.endsWith("/index.html") || path === "");

        if (!isHome) {
          if (window.history.length > 1) {
            window.history.back();
          } else {
            window.location.href = rootPrefix + "/index.html";
          }
          return;
        }

        const now = Date.now();
        if (now - lastBackTime < 2000) {
          plugins.App.exitApp();
        } else {
          lastBackTime = now;
          let toast = document.getElementById("apk-exit-toast");
          if (!toast) {
            toast = document.createElement("div");
            toast.id = "apk-exit-toast";
            toast.style.cssText =
              "position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:#022c22;color:#fff;padding:10px 18px;border-radius:999px;font-size:13px;font-weight:600;z-index:9999;box-shadow:0 8px 24px rgba(0,0,0,.35);white-space:nowrap;";
            toast.textContent = "Tekan kembali sekali lagi untuk keluar";
            document.body.appendChild(toast);
          }
          toast.style.display = "block";
          setTimeout(function () {
            if (toast) toast.style.display = "none";
          }, 2000);
        }
      });
    }
  });
   // Bridge Text-to-Speech Native untuk APK Android (WebView tidak support Web Speech API)
  const capTts = window.Capacitor;
  if (capTts && typeof capTts.isNativePlatform === "function" && capTts.isNativePlatform()) {
    const TTS = capTts.Plugins && capTts.Plugins.TextToSpeech;
    if (TTS) {
      const nativeSynth = {
        speaking: false,
        paused: false,
        pending: false,
        getVoices: () => [],
        cancel: () => {
          nativeSynth.speaking = false;
          TTS.stop().catch(() => {});
        },
        pause: () => {},
        resume: () => {},
        speak: (utterance) => {
          const text = utterance && utterance.text ? String(utterance.text) : "";
          const lang = (utterance && utterance.lang) ? utterance.lang : "ar-SA";
          const rate = (utterance && utterance.rate) ? utterance.rate : 0.9;
          const pitch = (utterance && utterance.pitch) ? utterance.pitch : 1.0;

          nativeSynth.speaking = true;
          if (utterance && typeof utterance.onstart === "function") utterance.onstart();

          TTS.speak({ text, lang, rate, pitch, volume: 1.0 })
            .then(() => {
              nativeSynth.speaking = false;
              if (utterance && typeof utterance.onend === "function") utterance.onend();
            })
            .catch((err) => {
              nativeSynth.speaking = false;
              if (utterance && typeof utterance.onerror === "function") utterance.onerror(err);
            });
        }
      };

      try {
        Object.defineProperty(window, "speechSynthesis", {
          value: nativeSynth,
          configurable: true
        });
      } catch (e) {
        window.speechSynthesis = nativeSynth;
      }

      if (typeof window.SpeechSynthesisUtterance === "undefined") {
        window.SpeechSynthesisUtterance = function (text) {
          this.text = text || "";
          this.lang = "ar-SA";
          this.rate = 0.9;
          this.pitch = 1.0;
          this.volume = 1.0;
        };
      }
    }
  }
})();
