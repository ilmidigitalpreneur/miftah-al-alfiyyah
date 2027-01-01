/* ==========================================================================
   MIFTAH AL-ALFIYYAH — OFFLINE SERVICE WORKER (v1.0.2)
   Menjamin 1002 Bait, Syarah Ibnu Aqil, Kamus & Kuis berjalan 100% offline.
   ========================================================================== */
const CACHE_NAME = "miftah-alfiyyah-v1.0.2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./shared/style.css",
  "./shared/data.js",
  "./shared/app.js",
  "./shared/apk-bridge.js",
  "./materi/01.html",
  "./materi/02.html",
  "./materi/03.html",
  "./materi/04.html",
  "./materi/05.html",
  "./materi/06.html",
  "./materi/07.html",
  "./materi/08.html",
  "./materi/09.html",
  "./materi/10.html",
  "./materi/11.html",
  "./materi/12.html",
  "./pages/evaluasi.html",
  "./pages/kamus-irab.html",
  "./pages/sertifikat.html",
  "./pages/tahfidz.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((resp) => {
          if (resp && resp.status === 200 && resp.type === "basic") {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
