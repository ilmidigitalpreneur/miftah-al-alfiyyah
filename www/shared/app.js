/* ==========================================================================
   MIFTAH AL-ALFIYYAH — SHARED APPLICATION ENGINE (100% OFFLINE-READY)
   Pengembang: Ilmi, S.Pd., M.Pd. | LBBA Miftahul Islam
   ========================================================================== */

(function () {
  const STORAGE_KEY = "miftah_alfiyyah_state_v1";

  const DEFAULT_STATE = {
    studentName: "Santri Miftahul Islam",
    studentClass: "Kelas Alfiyyah",
    theme: "light",          // light | sepia | dark
    arabicSize: 26,          // px (20..36)
    gundulMode: false,       // strip harakat for kitab kuning practice
    completedModules: [],    // ["modul-01", ...]
    quizScores: {},          // { "modul-01": { score: 100, correct: 2, total: 2, date: "..." } }
    finalExamBest: null,     // { score, correct, total, date }
    memorizedBaits: [],      // [1, 2, 8, ...]
    bookmarks: [],           // [1, 10, ...]
    notes: {}                // { "1": "Catatan santri..." }
  };

  let state = loadState();
  let config = { page: "dashboard", moduleSlug: null, basePath: "." };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
      const parsed = JSON.parse(raw);
      return Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), parsed);
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Gagal menyimpan localStorage:", e);
    }
  }

  function applyPreferences() {
    document.documentElement.setAttribute("data-theme", state.theme === "light" ? "" : state.theme);
    document.documentElement.style.setProperty("--arabic-size", state.arabicSize + "px");
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function stripHarakat(text) {
    if (!text) return "";
    return text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
  }

  function formatArabic(text) {
    return state.gundulMode ? stripHarakat(text) : text;
  }

  function highlightIrab(text) {
    let html = escapeHtml(text || "");
    html = html.replace(/(Marfu'|Rafa'|Dhammah)/gi, '<span class="irab-rafa">$1</span>');
    html = html.replace(/(Manshub|Nashab|Fathah)/gi, '<span class="irab-nashab">$1</span>');
    html = html.replace(/(Majrur|Jar|Kasrah)/gi, '<span class="irab-jar">$1</span>');
    html = html.replace(/(Majzum|Jazm|Sukun)/gi, '<span class="irab-jazm">$1</span>');
    return html;
  }

  function showToast(message, type) {
    let container = document.getElementById("miftah-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "miftah-toast-container";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast " + (type || "");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-8px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  function speakArabic(text) {
    if (!("speechSynthesis" in window)) {
      showToast("Browser ini tidak mendukung suara otomatis (TTS).", "info");
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ar-SA";
      utter.rate = 0.85;
      const voices = window.speechSynthesis.getVoices() || [];
      const arVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ar"));
      if (arVoice) utter.voice = arVoice;
      window.speechSynthesis.speak(utter);
      showToast("Memutar pelafalan Arab...", "");
    } catch (e) {
      showToast("Gagal memutar audio TTS.", "error");
    }
  }

  function p(relPath) {
    return config.basePath === "." ? "./" + relPath : config.basePath + "/" + relPath;
  }

  function getAllBaits() {
    const list = [];
    (window.MIFTAH_MODULES || []).forEach((m) => {
      (m.baits || []).forEach((b) => {
        list.push(Object.assign({ moduleId: m.id, moduleSlug: m.slug, moduleTitle: m.title, moduleFile: m.file }, b));
      });
    });
    return list;
  }

  function getStats() {
    const modules = window.MIFTAH_MODULES || [];
    const totalModules = modules.length;
    const completedCount = state.completedModules.length;
    const totalBaits = getAllBaits().length;
    const memorizedCount = state.memorizedBaits.length;
    const scores = Object.values(state.quizScores || {}).map((s) => s.score);
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const pct = totalModules ? Math.round((completedCount / totalModules) * 100) : 0;
    return { totalModules, completedCount, totalBaits, memorizedCount, avgScore, pct };
  }

  /* ========================================================================
     SHARED SHELL: HEADER, SIDEBAR, MOBILE BOTTOM NAV, PROFILE MODAL
     ======================================================================== */
  function renderShell() {
    const meta = window.MIFTAH_META;
    const modules = window.MIFTAH_MODULES || [];
    const stats = getStats();

    const headerEl = document.getElementById("site-header");
    if (headerEl) {
      headerEl.className = "site-header no-print";
      headerEl.innerHTML = `
        <div class="header-inner">
          <div class="brand-wrap">
            <button type="button" class="btn btn-outline btn-icon mobile-only" id="btn-toggle-sidebar" aria-label="Buka Daftar Modul">☰</button>
            <a href="${p("index.html")}" class="brand-wrap">
              <div class="brand-logo">
                <img src="${meta.logoUrl}" alt="Logo LBBA" onerror="this.style.display='none';this.parentNode.textContent='MI';">
              </div>
              <div style="min-width:0">
                <div class="brand-title">${escapeHtml(meta.appName)}</div>
                <div class="brand-sub">${escapeHtml(meta.institution)} • 1002 Bait</div>
              </div>
            </a>
          </div>

          <nav class="desktop-nav" aria-label="Navigasi Utama">
            <a href="${p("index.html")}" class="${config.page === "dashboard" ? "active" : ""}">🏠 Beranda</a>
            <a href="${p("materi/01.html")}" class="${config.page === "materi" ? "active" : ""}">📖 12 Modul</a>
            <a href="${p("pages/tahfidz.html")}" class="${config.page === "tahfidz" ? "active" : ""}">🎙️ Lab Tahfidz</a>
            <a href="${p("pages/kamus-irab.html")}" class="${config.page === "kamus" ? "active" : ""}">📚 Kamus & I'rab</a>
            <a href="${p("pages/evaluasi.html")}" class="${config.page === "evaluasi" ? "active" : ""}">📝 Evaluasi</a>
            <a href="${p("pages/sertifikat.html")}" class="${config.page === "sertifikat" ? "active" : ""}">🎓 Sertifikat</a>
          </nav>

          <div class="header-actions">
            <div class="seg-control" title="Tema Tampilan">
              <button type="button" class="seg-btn ${state.theme === "light" ? "active" : ""}" data-set-theme="light" title="Tema Terang">☀️</button>
              <button type="button" class="seg-btn ${state.theme === "sepia" ? "active" : ""}" data-set-theme="sepia" title="Tema Sepia Kitab Kuning">📜</button>
              <button type="button" class="seg-btn ${state.theme === "dark" ? "active" : ""}" data-set-theme="dark" title="Tema Gelap">🌙</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-open-profile" title="Profil Santri">
              👤 <span style="max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(state.studentName)}</span>
            </button>
          </div>
        </div>
      `;
    }

    const sidebarEl = document.getElementById("app-sidebar");
    if (sidebarEl) {
      sidebarEl.className = "sidebar no-print";
      sidebarEl.innerHTML = `
        <div class="sidebar-head">
          <div>
            <h2>Kurikulum 12 Modul</h2>
            <p>${stats.completedCount}/${stats.totalModules} Modul Tuntas (${stats.pct}%)</p>
          </div>
          <button type="button" class="btn btn-sm mobile-only" id="btn-close-sidebar" style="background:rgba(255,255,255,0.14);color:#fff;">✕</button>
        </div>
        <div class="sidebar-list">
          ${modules
            .map((m) => {
              const isActive = config.page === "materi" && config.moduleSlug === m.slug;
              const isDone = state.completedModules.includes(m.id);
              const qData = state.quizScores[m.id];
              return `
                <a href="${p(m.file)}" class="mod-link ${isActive ? "active" : ""} ${isDone ? "done" : ""}">
                  <div class="mod-num">${isDone ? "✓" : m.slug}</div>
                  <div class="mod-meta">
                    <div class="mod-range">${escapeHtml(m.baitRange)}${qData ? " • Nilai " + qData.score : ""}</div>
                    <div class="mod-name">${escapeHtml(m.title)}</div>
                    <div class="mod-arab">${escapeHtml(m.arabicTitle)}</div>
                  </div>
                </a>
              `;
            })
            .join("")}
        </div>
        <div class="sidebar-foot">
          <strong>${escapeHtml(meta.institution)}</strong><br>
          Pengembang: ${escapeHtml(meta.developer)}
        </div>
      `;
    }

    let backdrop = document.getElementById("sidebar-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "sidebar-backdrop";
      backdrop.className = "sidebar-backdrop";
      document.body.appendChild(backdrop);
    }

    let bottomNav = document.getElementById("mobile-bottom-nav");
    if (!bottomNav) {
      bottomNav = document.createElement("nav");
      bottomNav.id = "mobile-bottom-nav";
      bottomNav.className = "mobile-bottom-nav no-print";
      document.body.appendChild(bottomNav);
    }
    bottomNav.innerHTML = `
      <a href="${p("index.html")}" class="${config.page === "dashboard" ? "active" : ""}"><span>🏠</span>Beranda</a>
      <a href="${p("materi/01.html")}" class="${config.page === "materi" ? "active" : ""}"><span>📖</span>Modul</a>
      <a href="${p("pages/tahfidz.html")}" class="${config.page === "tahfidz" ? "active" : ""}"><span>🎙️</span>Tahfidz</a>
      <a href="${p("pages/kamus-irab.html")}" class="${config.page === "kamus" ? "active" : ""}"><span>📚</span>Kamus</a>
      <a href="${p("pages/evaluasi.html")}" class="${config.page === "evaluasi" || config.page === "sertifikat" ? "active" : ""}"><span>📝</span>Ujian</a>
    `;

    // Profile & Backup Modal
    let modal = document.getElementById("profile-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "profile-modal";
      modal.className = "modal-overlay no-print";
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="font-size:18px;font-weight:800;">👤 Profil & Progres Santri</h3>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-close-profile">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">Nama Lengkap Santri (Untuk Sertifikat)</label>
            <input type="text" id="input-student-name" class="input" value="${escapeHtml(state.studentName)}" placeholder="Masukkan nama lengkap...">
          </div>
          <div>
            <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">Kelas / Asrama / Lembaga</label>
            <input type="text" id="input-student-class" class="input" value="${escapeHtml(state.studentClass)}" placeholder="Contoh: Kelas 2 Aliyah / LBBA Miftahul Islam">
          </div>
          <button type="button" class="btn btn-primary" id="btn-save-profile">💾 Simpan Profil</button>
          <hr style="border:none;border-top:1px solid var(--border);margin:4px 0;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" id="btn-export-progress">⬇️ Cadangkan Progres</button>
            <label class="btn btn-outline btn-sm" style="cursor:pointer;">
              ⬆️ Pulihkan Progres
              <input type="file" id="input-import-progress" accept=".json" style="display:none;">
            </label>
          </div>
          <button type="button" class="btn btn-danger btn-sm" id="btn-reset-progress">🗑️ Reset Seluruh Progres</button>
        </div>
      </div>
    `;

    bindShellEvents();
  }

  function bindShellEvents() {
    const sidebar = document.getElementById("app-sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const toggleBtn = document.getElementById("btn-toggle-sidebar");
    const closeBtn = document.getElementById("btn-close-sidebar");

    function closeSidebar() {
      if (sidebar) sidebar.classList.remove("open");
      if (backdrop) backdrop.classList.remove("open");
    }
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        if (sidebar) sidebar.classList.toggle("open");
        if (backdrop) backdrop.classList.toggle("open");
      };
    }
    if (closeBtn) closeBtn.onclick = closeSidebar;
    if (backdrop) backdrop.onclick = closeSidebar;

    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.onclick = () => {
        state.theme = btn.getAttribute("data-set-theme");
        saveState();
        applyPreferences();
        renderShell();
        showToast("Tema diubah ke mode " + (state.theme === "light" ? "Terang" : state.theme === "sepia" ? "Sepia Kitab Kuning" : "Gelap"));
      };
    });

    const modal = document.getElementById("profile-modal");
    const openProfile = document.getElementById("btn-open-profile");
    const closeProfile = document.getElementById("btn-close-profile");
    if (openProfile) openProfile.onclick = () => modal.classList.add("open");
    if (closeProfile) closeProfile.onclick = () => modal.classList.remove("open");
    if (modal) {
      modal.onclick = (e) => {
        if (e.target === modal) modal.classList.remove("open");
      };
    }

    const saveBtn = document.getElementById("btn-save-profile");
    if (saveBtn) {
      saveBtn.onclick = () => {
        const nameVal = (document.getElementById("input-student-name").value || "").trim();
        const classVal = (document.getElementById("input-student-class").value || "").trim();
        state.studentName = nameVal || "Santri Miftahul Islam";
        state.studentClass = classVal || "Kelas Alfiyyah";
        saveState();
        modal.classList.remove("open");
        renderShell();
        if (config.page === "sertifikat") renderSertifikatPage();
        showToast("Profil santri berhasil disimpan!");
      };
    }

    const exportBtn = document.getElementById("btn-export-progress");
    if (exportBtn) {
      exportBtn.onclick = () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "progres_miftah_alfiyyah.json";
        a.click();
        URL.revokeObjectURL(url);
        showToast("File cadangan progres berhasil diunduh.");
      };
    }

    const importInput = document.getElementById("input-import-progress");
    if (importInput) {
      importInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            state = Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), parsed);
            saveState();
            applyPreferences();
            modal.classList.remove("open");
            init(config);
            showToast("Progres berhasil dipulihkan!");
          } catch (err) {
            showToast("File JSON tidak valid.", "error");
          }
        };
        reader.readAsText(file);
      };
    }

    const resetBtn = document.getElementById("btn-reset-progress");
    if (resetBtn) {
      resetBtn.onclick = () => {
        if (!confirm("Yakin ingin menghapus seluruh progres belajar, hafalan, dan nilai kuis?")) return;
        state = JSON.parse(JSON.stringify(DEFAULT_STATE));
        saveState();
        applyPreferences();
        modal.classList.remove("open");
        init(config);
        showToast("Seluruh progres telah direset.", "info");
      };
    }
  }

  /* ========================================================================
     1. DASHBOARD PAGE (index.html)
     ======================================================================== */
  function renderDashboard() {
    const root = document.getElementById("page-root");
    if (!root) return;
    const stats = getStats();
    const modules = window.MIFTAH_MODULES || [];
    const cats = window.MIFTAH_CATEGORIES || [];

    // Find recommended next module
    const nextMod = modules.find((m) => !state.completedModules.includes(m.id)) || modules[0];

    root.innerHTML = `
      <section class="hero islamic-pattern">
        <div class="hero-badge">🕌 ${escapeHtml(window.MIFTAH_META.institution)} • Edisi Mandiri 100% Offline</div>
        <h1 class="font-serif">Miftah Al-Alfiyyah: Belajar 1002 Bait Ibnu Malik</h1>
        <p>
          Platform belajar interaktif Kitab Alfiyyah Ibnu Malik &amp; Syarah Ibnu Aqil dengan 12 modul terstruktur,
          bedah Nahwu–Shorof–Balaghah, Bagan Tasyjir, Laboratorium Tahfidz, Kamus I'rab, dan Sertifikat Kelulusan.
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;">
          <a href="${p(nextMod.file)}" class="btn btn-gold">🚀 Lanjut Belajar: Modul ${nextMod.slug}</a>
          <a href="${p("pages/tahfidz.html")}" class="btn btn-outline" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.3);">🎙️ Laboratorium Tahfidz</a>
          <a href="${p("pages/evaluasi.html")}" class="btn btn-outline" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.3);">📝 Evaluasi Akhir</a>
        </div>
      </section>

      <section class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Progres Kurikulum</div>
          <div class="stat-val">${stats.completedCount} / ${stats.totalModules}</div>
          <div class="stat-sub">${stats.pct}% Modul Tuntas</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Hafalan Bait Inti</div>
          <div class="stat-val">${stats.memorizedCount} / ${stats.totalBaits}</div>
          <div class="stat-sub">Ditandai Hafal</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Rata-rata Kuis</div>
          <div class="stat-val">${stats.avgScore}</div>
          <div class="stat-sub">KKM Kelulusan: 70</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Bookmark & Catatan</div>
          <div class="stat-val">${state.bookmarks.length} / ${Object.keys(state.notes || {}).length}</div>
          <div class="stat-sub">Tersimpan Lokal</div>
        </div>
      </section>

      <section class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
          <div>
            <h2 style="font-size:19px;font-weight:800;">📚 Katalog 12 Modul Alfiyyah (Bait 1 – 1002)</h2>
            <p style="font-size:13px;color:var(--text-muted);">Cari berdasarkan judul bab, kaidah Nahwu/Shorof, atau nomor bait.</p>
          </div>
          <input type="search" id="dash-search" class="input" style="max-width:300px;" placeholder="🔍 Cari modul, bait, atau istilah...">
        </div>

        <div id="dash-cats" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px;">
          ${cats
            .map(
              (c, idx) =>
                `<button type="button" class="btn btn-sm ${idx === 0 ? "btn-primary" : "btn-outline"}" data-cat="${c.id}">${escapeHtml(c.label)}</button>`
            )
            .join("")}
        </div>

        <div id="dash-modules-grid" class="grid-2"></div>
      </section>

      <section class="grid-3">
        <a href="${p("pages/tahfidz.html")}" class="card" style="display:block;transition:transform 0.15s;">
          <div style="font-size:26px;margin-bottom:8px;">🎙️</div>
          <h3 style="font-size:16px;font-weight:800;">Lab Tahfidz &amp; Muroja'ah</h3>
          <p style="font-size:13px;color:var(--text-muted);margin-top:4px;">Uji hafalan dengan blur syathr kedua, mode kitab gundul, flashcard acak, dan audio pelafalan Arab.</p>
        </a>
        <a href="${p("pages/kamus-irab.html")}" class="card" style="display:block;transition:transform 0.15s;">
          <div style="font-size:26px;margin-bottom:8px;">🧭</div>
          <h3 style="font-size:16px;font-weight:800;">Kamus, Matriks I'rab &amp; 78 Bab</h3>
          <p style="font-size:13px;color:var(--text-muted);margin-top:4px;">Tabel tanda I'rab lengkap, glosarium Nahwu–Shorof–Balaghah, dan peta lengkap seluruh bab Alfiyyah.</p>
        </a>
        <a href="${p("pages/sertifikat.html")}" class="card" style="display:block;transition:transform 0.15s;">
          <div style="font-size:26px;margin-bottom:8px;">🎓</div>
          <h3 style="font-size:16px;font-weight:800;">Sertifikat Digital LBBA</h3>
          <p style="font-size:13px;color:var(--text-muted);margin-top:4px;">Cetak syahadah kelulusan berbingkai emas atas nama Anda setelah menuntaskan pembelajaran.</p>
        </a>
      </section>
    `;

    let activeCat = "all";
    let query = "";

    function paintGrid() {
      const grid = document.getElementById("dash-modules-grid");
      const q = query.trim().toLowerCase();
      const filtered = modules.filter((m) => {
        if (activeCat !== "all" && m.category !== activeCat) return false;
        if (!q) return true;
        const blob = [
          m.title,
          m.arabicTitle,
          m.baitRange,
          m.summary,
          ...(m.baits || []).map((b) => `${b.number} ${b.arabicFirst} ${b.arabicSecond} ${b.translation}`)
        ]
          .join(" ")
          .toLowerCase();
        return blob.includes(q);
      });

      if (!filtered.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;padding:28px;text-align:center;color:var(--text-muted);">Tidak ditemukan modul yang cocok dengan pencarian "<strong>${escapeHtml(query)}</strong>".</div>`;
        return;
      }

      grid.innerHTML = filtered
        .map((m) => {
          const isDone = state.completedModules.includes(m.id);
          const qScore = state.quizScores[m.id];
          const memInMod = (m.baits || []).filter((b) => state.memorizedBaits.includes(b.number)).length;
          return `
            <a href="${p(m.file)}" class="card" style="padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;border-left:5px solid ${isDone ? "#059669" : "#f59e0b"};">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <span class="bait-pill" style="background:${isDone ? "#059669" : "var(--gold-bg)"};color:${isDone ? "#fff" : "#92400e"};">
                    Modul ${m.slug} • ${escapeHtml(m.baitRange)}
                  </span>
                  <span style="font-size:11.5px;font-weight:700;color:${isDone ? "#059669" : "var(--text-muted)"};">
                    ${isDone ? "✅ Tuntas" : "⏳ Belum Tuntas"}
                  </span>
                </div>
                <h3 style="font-size:16px;font-weight:800;line-height:1.35;">${escapeHtml(m.title)}</h3>
                <div class="font-arabic" style="font-size:19px;color:var(--primary);text-align:right;margin-top:4px;">${escapeHtml(m.arabicTitle)}</div>
                <p style="font-size:12.5px;color:var(--text-muted);margin-top:6px;">${escapeHtml(m.summary)}</p>
              </div>
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding-top:10px;border-top:1px solid var(--border);font-size:11.5px;color:var(--text-muted);">
                <span>📖 ${m.baits.length} Bait Inti • 🎙️ ${memInMod}/${m.baits.length} Hafal</span>
                <span>📝 ${m.quiz.length} Soal${qScore ? " (Skor: " + qScore.score + ")" : ""}</span>
              </div>
            </a>
          `;
        })
        .join("");
    }

    paintGrid();

    document.getElementById("dash-search").addEventListener("input", (e) => {
      query = e.target.value;
      paintGrid();
    });
    document.querySelectorAll("#dash-cats [data-cat]").forEach((btn) => {
      btn.onclick = () => {
        activeCat = btn.getAttribute("data-cat");
        document.querySelectorAll("#dash-cats [data-cat]").forEach((b) => {
          b.className = "btn btn-sm " + (b === btn ? "btn-primary" : "btn-outline");
        });
        paintGrid();
      };
    });
  }

  /* ========================================================================
     2. MODULE PAGE (materi/01.html .. 12.html)
     ======================================================================== */
  function renderModulePage(slug) {
    const root = document.getElementById("page-root");
    if (!root) return;
    const modules = window.MIFTAH_MODULES || [];
    const idx = modules.findIndex((m) => m.slug === slug);
    const mod = modules[idx];
    if (!mod) {
      root.innerHTML = `<div class="card"><h2>Modul tidak ditemukan.</h2><a href="${p("index.html")}" class="btn btn-primary" style="margin-top:12px;">Kembali ke Beranda</a></div>`;
      return;
    }

    const prevMod = idx > 0 ? modules[idx - 1] : null;
    const nextMod = idx < modules.length - 1 ? modules[idx + 1] : null;
    const isDone = state.completedModules.includes(mod.id);
    const savedQuiz = state.quizScores[mod.id];

    root.innerHTML = `
      <section class="hero islamic-pattern">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
          <span class="hero-badge" style="margin:0;">📖 Modul ${mod.slug} dari 12 • ${escapeHtml(mod.baitRange)}</span>
          <span class="hero-badge" style="margin:0;background:${isDone ? "#059669" : "rgba(2,44,34,0.85)"};color:#fff;">
            ${isDone ? "✅ Modul Tuntas" : "📚 Sedang Dipelajari"}
          </span>
        </div>
        <h1 class="font-serif">${escapeHtml(mod.title)}</h1>
        <div class="font-arabic" style="font-size:28px;color:#fcd34d;margin-top:6px;direction:rtl;text-align:right;">${escapeHtml(mod.arabicTitle)}</div>
        <p>${escapeHtml(mod.summary)}</p>
      </section>

      <!-- Reader Toolbar -->
      <div class="reader-toolbar no-print">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">Font Arab:</span>
          <div class="seg-control">
            <button type="button" class="seg-btn" id="btn-font-dec">A-</button>
            <button type="button" class="seg-btn" id="btn-font-reset">${state.arabicSize}px</button>
            <button type="button" class="seg-btn" id="btn-font-inc">A+</button>
          </div>
          <button type="button" class="btn btn-sm ${state.gundulMode ? "btn-gold" : "btn-outline"}" id="btn-toggle-gundul">
            ${state.gundulMode ? "📜 Mode Gundul: AKTIF" : "✍️ Latihan Kitab Gundul"}
          </button>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <a href="#bagian-kuis" class="btn btn-primary btn-sm">📝 Langsung ke Kuis (${mod.quiz.length} Soal)</a>
          <button type="button" class="btn btn-sm ${isDone ? "btn-outline" : "btn-gold"}" id="btn-mark-complete">
            ${isDone ? "✅ Sudah Ditandai Tuntas" : "☑️ Tandai Modul Selesai"}
          </button>
        </div>
      </div>

      <!-- Pengantar Pemula -->
      <section class="card">
        <h2 style="font-size:17px;font-weight:800;margin-bottom:10px;">💡 Pengantar Ramah Pemula</h2>
        <div style="font-size:14px;color:var(--text);line-height:1.75;">${mod.introHtml}</div>

        <!-- Bagan Pohon Tasyjir -->
        <div class="tasyjir-wrap" style="margin-top:18px;">
          <div style="font-size:11.5px;font-weight:800;color:var(--primary);text-transform:uppercase;margin-bottom:8px;">🌳 Peta Konsep / Bagan Tasyjir</div>
          <div class="tasyjir-root">${escapeHtml(mod.tasyjir.root)}</div>
          <div class="tasyjir-branches">
            ${mod.tasyjir.nodes
              .map(
                (n) => `
                <div class="tasyjir-node">
                  <h5>${escapeHtml(n.title)}</h5>
                  <p>${escapeHtml(n.desc)}</p>
                </div>
              `
              )
              .join("")}
          </div>
        </div>

        <!-- Kesalahan Umum -->
        <div class="mistake-box" style="margin-top:14px;">
          <strong>⚠️ Waspada Kesalahan Umum Santri:</strong> ${escapeHtml(mod.commonMistake)}
        </div>
      </section>

      <!-- Daftar Bait -->
      <section id="baits-container" style="display:flex;flex-direction:column;gap:20px;"></section>

      <!-- Kuis Modul -->
      <section class="card" id="bagian-kuis">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;">
          <div>
            <h2 style="font-size:19px;font-weight:800;">📝 Kuis Evaluasi Modul ${mod.slug}</h2>
            <p style="font-size:13px;color:var(--text-muted);">Jawab seluruh ${mod.quiz.length} soal di bawah ini. Nilai ≥ 70 otomatis menuntaskan modul ini.</p>
          </div>
          ${savedQuiz ? `<span class="bait-pill" style="background:#059669;color:#fff;">Skor Tersimpan: ${savedQuiz.score}/100</span>` : ""}
        </div>
        <div id="quiz-container" style="display:flex;flex-direction:column;gap:16px;"></div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px;align-items:center;">
          <button type="button" class="btn btn-primary" id="btn-submit-quiz">✅ Periksa Jawaban Kuis</button>
          <button type="button" class="btn btn-outline" id="btn-reset-quiz">🔄 Ulangi Kuis</button>
          <div id="quiz-result-banner" style="font-size:14px;font-weight:800;"></div>
        </div>
      </section>

      <!-- Navigasi Antar Modul -->
      <section style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;" class="no-print">
        ${
          prevMod
            ? `<a href="${p(prevMod.file)}" class="btn btn-outline">⬅️ Modul ${prevMod.slug}: ${escapeHtml(prevMod.title)}</a>`
            : `<a href="${p("index.html")}" class="btn btn-outline">🏠 Kembali ke Beranda</a>`
        }
        ${
          nextMod
            ? `<a href="${p(nextMod.file)}" class="btn btn-primary">Modul ${nextMod.slug}: ${escapeHtml(nextMod.title)} ➡️</a>`
            : `<a href="${p("pages/evaluasi.html")}" class="btn btn-gold">🎓 Lanjut ke Evaluasi Akhir & Sertifikat ➡️</a>`
        }
      </section>
    `;

    // Render baits
    function renderBaitsList() {
      const container = document.getElementById("baits-container");
      container.innerHTML = mod.baits
        .map((b) => {
          const isMem = state.memorizedBaits.includes(b.number);
          const isBm = state.bookmarks.includes(b.number);
          const noteText = (state.notes && state.notes[b.number]) || "";
          const fullArabic = `${b.arabicFirst}، ${b.arabicSecond}`;

          return `
            <article class="bait-card" id="bait-${b.number}">
              <div class="bait-head">
                <div class="bait-top-row">
                  <div>
                    <span class="bait-pill">Bait #${b.number}</span>
                    <span class="bait-subbab">${escapeHtml(b.subBab || mod.title)}</span>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;" class="no-print">
                    <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;" data-speak="${escapeHtml(fullArabic)}">🔊 Lafalkan</button>
                    <button type="button" class="btn btn-sm ${isMem ? "btn-gold" : ""}" style="${isMem ? "" : "background:rgba(255,255,255,0.14);color:#fff;"}" data-toggle-mem="${b.number}">
                      ${isMem ? "✓ Sudah Hafal" : "🎙️ Tandai Hafal"}
                    </button>
                    <button type="button" class="btn btn-sm" style="background:${isBm ? "#f59e0b" : "rgba(255,255,255,0.14)"};color:${isBm ? "#022c22" : "#fff"};" data-toggle-bm="${b.number}" title="Simpan Bookmark">
                      ${isBm ? "★ Tersimpan" : "☆ Bookmark"}
                    </button>
                  </div>
                </div>

                <div class="bait-matan-box arabic-bait">
                  <div class="syathr-1">${escapeHtml(formatArabic(b.arabicFirst))}</div>
                  <div class="syathr-2">${escapeHtml(formatArabic(b.arabicSecond))}</div>
                </div>

                <div class="bait-trans">
                  <strong>Terjemahan:</strong> ${escapeHtml(b.translation)}
                </div>
              </div>

              <div class="bait-body">
                ${
                  b.beginnerNote
                    ? `<div class="box-rumus"><strong>🎯 Rumus Cepat Pemula:</strong> ${escapeHtml(b.beginnerNote)}</div>`
                    : ""
                }

                <div class="box-syarah">
                  <strong>📘 Syarah Ibnu Aqil:</strong> ${escapeHtml(b.ibnuAqilExplanation)}
                </div>

                <div class="grid-3">
                  <div class="ilmu-card">
                    <span class="ilmu-tag" style="background:var(--irab-rafa-bg);color:var(--irab-rafa);">Nahwu & I'rab</span>
                    <div>${highlightIrab(b.nahwuAnalysis)}</div>
                  </div>
                  <div class="ilmu-card">
                    <span class="ilmu-tag" style="background:var(--irab-nashab-bg);color:var(--irab-nashab);">Shorof / Morfologi</span>
                    <div>${escapeHtml(b.shorofAnalysis)}</div>
                  </div>
                  <div class="ilmu-card">
                    <span class="ilmu-tag" style="background:var(--irab-jar-bg);color:var(--irab-jar);">Balaghah / Sastra</span>
                    <div>${escapeHtml(b.balaghahAnalysis)}</div>
                  </div>
                </div>

                ${
                  b.examples && b.examples.length
                    ? `
                    <div style="display:flex;flex-direction:column;gap:8px;">
                      <div style="font-size:12px;font-weight:800;color:var(--text-muted);text-transform:uppercase;">✍️ Contoh Penerapan & Analisis I'rab</div>
                      ${b.examples
                        .map(
                          (ex) => `
                          <div class="example-card">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                              <span class="example-badge">Contoh Kalimat</span>
                              <button type="button" class="btn btn-ghost btn-sm no-print" data-speak="${escapeHtml(ex.arabic)}">🔊 Dengar</button>
                            </div>
                            <div class="font-arabic" style="font-size:23px;direction:rtl;text-align:right;color:var(--primary);font-weight:700;">${escapeHtml(formatArabic(ex.arabic))}</div>
                            ${ex.latin ? `<div style="font-size:12.5px;font-style:italic;color:var(--text-muted);">${escapeHtml(ex.latin)}</div>` : ""}
                            <div style="font-size:13.5px;"><strong>Arti:</strong> ${escapeHtml(ex.meaning)}</div>
                            ${ex.irab ? `<div style="font-size:12.5px;padding-top:6px;border-top:1px dashed var(--border);"><strong>I'rab:</strong> ${highlightIrab(ex.irab)}</div>` : ""}
                          </div>
                        `
                        )
                        .join("")}
                    </div>
                  `
                    : ""
                }

                <details class="no-print" style="border:1px solid var(--border);border-radius:12px;padding:10px 14px;background:var(--surface-alt);">
                  <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--text-muted);">
                    🗒️ Catatan Pribadi Santri untuk Bait #${b.number} ${noteText ? "(Ada Catatan)" : ""}
                  </summary>
                  <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
                    <textarea class="input" rows="2" id="note-input-${b.number}" placeholder="Tulis penjelasan guru / Ustad Ilmi untuk bait ini...">${escapeHtml(noteText)}</textarea>
                    <div>
                      <button type="button" class="btn btn-primary btn-sm" data-save-note="${b.number}">💾 Simpan Catatan</button>
                    </div>
                  </div>
                </details>
              </div>
            </article>
          `;
        })
        .join("");

      // Bind bait button events
      container.querySelectorAll("[data-speak]").forEach((btn) => {
        btn.onclick = () => speakArabic(btn.getAttribute("data-speak"));
      });
      container.querySelectorAll("[data-toggle-mem]").forEach((btn) => {
        btn.onclick = () => {
          const num = Number(btn.getAttribute("data-toggle-mem"));
          const i = state.memorizedBaits.indexOf(num);
          if (i >= 0) {
            state.memorizedBaits.splice(i, 1);
            showToast(`Bait #${num} dihapus dari daftar hafalan.`, "info");
          } else {
            state.memorizedBaits.push(num);
            showToast(`Alhamdulillah! Bait #${num} ditandai sudah hafal.`);
          }
          saveState();
          renderBaitsList();
        };
      });
      container.querySelectorAll("[data-toggle-bm]").forEach((btn) => {
        btn.onclick = () => {
          const num = Number(btn.getAttribute("data-toggle-bm"));
          const i = state.bookmarks.indexOf(num);
          if (i >= 0) {
            state.bookmarks.splice(i, 1);
            showToast(`Bookmark Bait #${num} dilepas.`, "info");
          } else {
            state.bookmarks.push(num);
            showToast(`Bait #${num} disimpan ke Bookmark.`);
          }
          saveState();
          renderBaitsList();
        };
      });
      container.querySelectorAll("[data-save-note]").forEach((btn) => {
        btn.onclick = () => {
          const num = btn.getAttribute("data-save-note");
          const val = document.getElementById("note-input-" + num).value.trim();
          if (!state.notes) state.notes = {};
          if (val) state.notes[num] = val;
          else delete state.notes[num];
          saveState();
          showToast(`Catatan Bait #${num} tersimpan.`);
        };
      });
    }

    renderBaitsList();

    // Toolbar controls
    document.getElementById("btn-font-dec").onclick = () => {
      state.arabicSize = Math.max(20, state.arabicSize - 2);
      saveState();
      applyPreferences();
      document.getElementById("btn-font-reset").textContent = state.arabicSize + "px";
    };
    document.getElementById("btn-font-inc").onclick = () => {
      state.arabicSize = Math.min(38, state.arabicSize + 2);
      saveState();
      applyPreferences();
      document.getElementById("btn-font-reset").textContent = state.arabicSize + "px";
    };
    document.getElementById("btn-font-reset").onclick = () => {
      state.arabicSize = 26;
      saveState();
      applyPreferences();
      document.getElementById("btn-font-reset").textContent = "26px";
    };
    document.getElementById("btn-toggle-gundul").onclick = () => {
      state.gundulMode = !state.gundulMode;
      saveState();
      renderModulePage(slug);
      showToast(state.gundulMode ? "Mode Kitab Gundul diaktifkan (harakat disembunyikan)." : "Harakat lengkap ditampilkan kembali.");
    };
    document.getElementById("btn-mark-complete").onclick = () => {
      const i = state.completedModules.indexOf(mod.id);
      if (i >= 0) {
        state.completedModules.splice(i, 1);
        showToast("Status tuntas modul dibatalkan.", "info");
      } else {
        state.completedModules.push(mod.id);
        showToast("Selamat! Modul " + mod.slug + " ditandai Tuntas.");
      }
      saveState();
      renderShell();
      renderModulePage(slug);
    };

    // Render Quiz
    const userAnswers = {};
    function renderQuiz(showFeedback) {
      const qContainer = document.getElementById("quiz-container");
      qContainer.innerHTML = mod.quiz
        .map((q, qi) => {
          const picked = userAnswers[qi];
          return `
            <div style="padding:16px;border-radius:14px;border:1px solid var(--border);background:var(--surface-alt);">
              <div style="font-weight:700;font-size:14px;margin-bottom:10px;">${qi + 1}. ${escapeHtml(q.question)}</div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${q.options
                  .map((opt, oi) => {
                    let bg = "var(--surface)";
                    let bd = "var(--border)";
                    if (showFeedback) {
                      if (oi === q.correctIndex) {
                        bg = "var(--irab-rafa-bg)";
                        bd = "var(--irab-rafa)";
                      } else if (picked === oi && oi !== q.correctIndex) {
                        bg = "var(--danger-bg)";
                        bd = "var(--danger)";
                      }
                    } else if (picked === oi) {
                      bg = "var(--surface-tint)";
                      bd = "var(--primary)";
                    }
                    return `
                      <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;border:1.5px solid ${bd};background:${bg};cursor:pointer;font-size:13.5px;">
                        <input type="radio" name="quiz-q-${qi}" value="${oi}" ${picked === oi ? "checked" : ""} ${showFeedback ? "disabled" : ""}>
                        <span>${escapeHtml(opt)}</span>
                      </label>
                    `;
                  })
                  .join("")}
              </div>
              ${
                showFeedback
                  ? `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:var(--gold-bg);border:1px solid var(--gold-border);font-size:12.5px;">
                       <strong>${picked === q.correctIndex ? "✅ Benar!" : "❌ Kurang Tepat."}</strong> ${escapeHtml(q.explanation)}
                     </div>`
                  : ""
              }
            </div>
          `;
        })
        .join("");

      if (!showFeedback) {
        qContainer.querySelectorAll('input[type="radio"]').forEach((inp) => {
          inp.onchange = () => {
            const qIndex = Number(inp.name.replace("quiz-q-", ""));
            userAnswers[qIndex] = Number(inp.value);
            renderQuiz(false);
          };
        });
      }
    }

    renderQuiz(false);

    document.getElementById("btn-submit-quiz").onclick = () => {
      if (Object.keys(userAnswers).length < mod.quiz.length) {
        showToast("Silakan jawab seluruh soal kuis terlebih dahulu.", "info");
        return;
      }
      let correct = 0;
      mod.quiz.forEach((q, qi) => {
        if (userAnswers[qi] === q.correctIndex) correct++;
      });
      const score = Math.round((correct / mod.quiz.length) * 100);
      state.quizScores[mod.id] = {
        score,
        correct,
        total: mod.quiz.length,
        date: new Date().toISOString()
      };
      if (score >= window.MIFTAH_META.passingScore && !state.completedModules.includes(mod.id)) {
        state.completedModules.push(mod.id);
      }
      saveState();
      renderShell();
      renderQuiz(true);
      const banner = document.getElementById("quiz-result-banner");
      banner.style.color = score >= 70 ? "#059669" : "#be123c";
      banner.textContent =
        score >= 70
          ? `🎉 Mumtaz! Skor Anda ${score}/100 (${correct}/${mod.quiz.length} benar) — Modul Tuntas!`
          : `Skor Anda ${score}/100 (${correct}/${mod.quiz.length} benar). Ulangi lagi untuk mencapai KKM 70.`;
      showToast(`Nilai Kuis Modul ${mod.slug}: ${score}/100`);
    };

    document.getElementById("btn-reset-quiz").onclick = () => {
      Object.keys(userAnswers).forEach((k) => delete userAnswers[k]);
      document.getElementById("quiz-result-banner").textContent = "";
      renderQuiz(false);
    };
  }

  /* ========================================================================
     3. LABORATORIUM TAHFIDZ (pages/tahfidz.html)
     ======================================================================== */
  function renderTahfidzPage() {
    const root = document.getElementById("page-root");
    if (!root) return;
    const modules = window.MIFTAH_MODULES || [];
    const allBaits = getAllBaits();

    let filterMod = "all";
    let onlyUnmem = false;
    let hideSecond = true;
    let hideTrans = false;
    let flashMode = false;
    let flashIdx = 0;
    let currentList = allBaits.slice();

    root.innerHTML = `
      <section class="hero islamic-pattern">
        <div class="hero-badge">🎙️ Laboratorium Tahfidz &amp; Muroja'ah</div>
        <h1 class="font-serif">Latihan Hafalan Bait Alfiyyah</h1>
        <p>Sembunyikan syathr kedua (klik untuk mengintip), aktifkan Mode Kitab Gundul, acak urutan bait, atau gunakan Mode Flashcard untuk setoran mandiri.</p>
      </section>

      <section class="card">
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <select id="tahfidz-mod" class="input" style="width:auto;min-width:210px;">
              <option value="all">Semua Modul (${allBaits.length} Bait Inti)</option>
              ${modules.map((m) => `<option value="${m.id}">Modul ${m.slug}: ${escapeHtml(m.title)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm btn-primary" id="btn-tf-hide2">🙈 Tutup Syathr 2: ON</button>
            <button type="button" class="btn btn-sm btn-outline" id="btn-tf-hidetrans">🌐 Tutup Arti: OFF</button>
            <button type="button" class="btn btn-sm btn-outline" id="btn-tf-unmem">⏳ Belum Hafal Saja</button>
            <button type="button" class="btn btn-sm btn-outline" id="btn-tf-flash">🃏 Mode Flashcard</button>
            <button type="button" class="btn btn-sm btn-gold" id="btn-tf-shuffle">🔀 Acak Bait</button>
          </div>
          <div id="tahfidz-progress-pill" class="bait-pill"></div>
        </div>
      </section>

      <section id="tahfidz-stage" style="display:flex;flex-direction:column;gap:16px;"></section>
    `;

    function rebuildList(doShuffle) {
      currentList = allBaits.filter((b) => {
        if (filterMod !== "all" && b.moduleId !== filterMod) return false;
        if (onlyUnmem && state.memorizedBaits.includes(b.number)) return false;
        return true;
      });
      if (doShuffle) {
        for (let i = currentList.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [currentList[i], currentList[j]] = [currentList[j], currentList[i]];
        }
      }
      flashIdx = 0;
      paintStage();
    }

    function paintStage() {
      const memCount = state.memorizedBaits.length;
      document.getElementById("tahfidz-progress-pill").textContent = `Hafal: ${memCount} / ${allBaits.length} Bait`;

      const stage = document.getElementById("tahfidz-stage");
      if (!currentList.length) {
        stage.innerHTML = `<div class="card" style="text-align:center;padding:34px;">🎉 MasyaAllah! Tidak ada bait tersisa pada filter ini.</div>`;
        return;
      }

      const items = flashMode ? [currentList[flashIdx]] : currentList;

      stage.innerHTML =
        (flashMode
          ? `<div style="display:flex;justify-content:space-between;align-items:center;" class="card">
               <button type="button" class="btn btn-outline btn-sm" id="fc-prev" ${flashIdx === 0 ? "disabled" : ""}>⬅️ Sebelumnya</button>
               <strong>Kartu ${flashIdx + 1} dari ${currentList.length}</strong>
               <button type="button" class="btn btn-primary btn-sm" id="fc-next" ${flashIdx >= currentList.length - 1 ? "disabled" : ""}>Selanjutnya ➡️</button>
             </div>`
          : "") +
        items
          .map((b) => {
            const isMem = state.memorizedBaits.includes(b.number);
            const fullAr = `${b.arabicFirst}، ${b.arabicSecond}`;
            return `
              <div class="bait-card">
                <div class="bait-head">
                  <div class="bait-top-row">
                    <div>
                      <span class="bait-pill">Bait #${b.number}</span>
                      <span class="bait-subbab">Modul ${b.moduleSlug} • ${escapeHtml(b.moduleTitle)}</span>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;" data-speak="${escapeHtml(fullAr)}">🔊 Audio</button>
                      <button type="button" class="btn btn-sm ${isMem ? "btn-gold" : ""}" style="${isMem ? "" : "background:rgba(255,255,255,0.14);color:#fff;"}" data-mem="${b.number}">
                        ${isMem ? "✓ Sudah Hafal" : "☑️ Tandai Hafal"}
                      </button>
                      <a href="${p(b.moduleFile)}#bait-${b.number}" class="btn btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;">📘 Buka Syarah</a>
                    </div>
                  </div>
                  <div class="bait-matan-box arabic-bait">
                    <div class="syathr-1">${escapeHtml(formatArabic(b.arabicFirst))}</div>
                    <div class="syathr-2 ${hideSecond ? "blur-secret" : ""}" title="Klik untuk membuka/menyembunyikan">${escapeHtml(formatArabic(b.arabicSecond))}</div>
                  </div>
                  <div class="bait-trans ${hideTrans ? "blur-secret" : ""}" title="Klik untuk melihat terjemahan">
                    <strong>Arti:</strong> ${escapeHtml(b.translation)}
                  </div>
                </div>
              </div>
            `;
          })
          .join("");

      stage.querySelectorAll(".blur-secret").forEach((el) => {
        el.onclick = () => el.classList.toggle("revealed");
      });
      stage.querySelectorAll("[data-speak]").forEach((btn) => {
        btn.onclick = () => speakArabic(btn.getAttribute("data-speak"));
      });
      stage.querySelectorAll("[data-mem]").forEach((btn) => {
        btn.onclick = () => {
          const num = Number(btn.getAttribute("data-mem"));
          const i = state.memorizedBaits.indexOf(num);
          if (i >= 0) state.memorizedBaits.splice(i, 1);
          else state.memorizedBaits.push(num);
          saveState();
          paintStage();
        };
      });
      const prev = document.getElementById("fc-prev");
      const next = document.getElementById("fc-next");
      if (prev) prev.onclick = () => { flashIdx = Math.max(0, flashIdx - 1); paintStage(); };
      if (next) next.onclick = () => { flashIdx = Math.min(currentList.length - 1, flashIdx + 1); paintStage(); };
    }

    document.getElementById("tahfidz-mod").onchange = (e) => { filterMod = e.target.value; rebuildList(false); };
    document.getElementById("btn-tf-hide2").onclick = function () {
      hideSecond = !hideSecond;
      this.className = "btn btn-sm " + (hideSecond ? "btn-primary" : "btn-outline");
      this.textContent = hideSecond ? "🙈 Tutup Syathr 2: ON" : "👁️ Tutup Syathr 2: OFF";
      paintStage();
    };
    document.getElementById("btn-tf-hidetrans").onclick = function () {
      hideTrans = !hideTrans;
      this.className = "btn btn-sm " + (hideTrans ? "btn-primary" : "btn-outline");
      this.textContent = hideTrans ? "🌐 Tutup Arti: ON" : "🌐 Tutup Arti: OFF";
      paintStage();
    };
    document.getElementById("btn-tf-unmem").onclick = function () {
      onlyUnmem = !onlyUnmem;
      this.className = "btn btn-sm " + (onlyUnmem ? "btn-primary" : "btn-outline");
      rebuildList(false);
    };
    document.getElementById("btn-tf-flash").onclick = function () {
      flashMode = !flashMode;
      this.className = "btn btn-sm " + (flashMode ? "btn-primary" : "btn-outline");
      flashIdx = 0;
      paintStage();
    };
    document.getElementById("btn-tf-shuffle").onclick = () => {
      rebuildList(true);
      showToast("Urutan bait telah diacak!");
    };

    rebuildList(false);
  }

  /* ========================================================================
     4. KAMUS, MATRIKS I'RAB & INDEKS 78 BAB (pages/kamus-irab.html)
     ======================================================================== */
  function renderKamusPage() {
    const root = document.getElementById("page-root");
    if (!root) return;
    const matrix = window.MIFTAH_IRAB_MATRIX || [];
    const glossary = window.MIFTAH_GLOSSARY || [];
    const index78 = window.MIFTAH_FULL_78_INDEX || [];

    root.innerHTML = `
      <section class="hero islamic-pattern">
        <div class="hero-badge">📚 Referensi Cepat Santri</div>
        <h1 class="font-serif">Matriks Tanda I'rab, Kamus Istilah &amp; Indeks 78 Bab</h1>
        <p>Panduan cepat tanda Rafa', Nashab, Jar, dan Jazm, kamus istilah Nahwu–Shorof–Balaghah, serta peta lengkap bab-bab Alfiyyah dari Bait 1 hingga 1002.</p>
      </section>

      <section class="card">
        <h2 style="font-size:18px;font-weight:800;margin-bottom:12px;">🧭 Matriks Tanda I'rab Lengkap</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Jenis Kata</th>
                <th>Rafa' (الرفع)</th>
                <th>Nashab (النصب)</th>
                <th>Jar (الجر)</th>
                <th>Jazm (الجزم)</th>
              </tr>
            </thead>
            <tbody>
              ${matrix
                .map(
                  (row) => `
                  <tr>
                    <td><strong>${escapeHtml(row.type)}</strong></td>
                    <td><span class="irab-rafa">${escapeHtml(row.rafa)}</span></td>
                    <td><span class="irab-nashab">${escapeHtml(row.nashab)}</span></td>
                    <td><span class="irab-jar">${escapeHtml(row.jar)}</span></td>
                    <td><span class="irab-jazm">${escapeHtml(row.jazm)}</span></td>
                  </tr>
                `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
          <h2 style="font-size:18px;font-weight:800;">📖 Glosarium Nahwu, Shorof &amp; Balaghah</h2>
          <input type="search" id="kamus-search" class="input" style="max-width:260px;" placeholder="🔍 Cari istilah...">
        </div>
        <div id="kamus-grid" class="grid-2"></div>
      </section>

      <section class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
          <div>
            <h2 style="font-size:18px;font-weight:800;">🗺️ Indeks Lengkap Bab Kitab Alfiyyah (Bait 1 – 1002)</h2>
            <p style="font-size:12.5px;color:var(--text-muted);">Total ${index78.length} bab/fasal standar dalam susunan Alfiyyah Ibnu Malik.</p>
          </div>
          <input type="search" id="idx78-search" class="input" style="max-width:260px;" placeholder="🔍 Cari nama bab / nomor bait...">
        </div>
        <div id="idx78-grid" class="grid-3"></div>
      </section>
    `;

    function paintGlossary(q) {
      const term = (q || "").trim().toLowerCase();
      const filtered = glossary.filter(
        (g) => !term || g.term.toLowerCase().includes(term) || g.desc.toLowerCase().includes(term) || g.cat.toLowerCase().includes(term)
      );
      document.getElementById("kamus-grid").innerHTML = filtered
        .map(
          (g) => `
          <div class="ilmu-card">
            <span class="ilmu-tag" style="background:var(--primary-light);color:var(--primary);">${escapeHtml(g.cat)}</span>
            <h3 style="font-size:15px;font-weight:800;margin-bottom:4px;">${escapeHtml(g.term)}</h3>
            <p style="font-size:13px;color:var(--text-muted);">${escapeHtml(g.desc)}</p>
          </div>
        `
        )
        .join("");
    }

    function paintIndex78(q) {
      const term = (q || "").trim().toLowerCase();
      const filtered = index78.filter((item) => !term || item.toLowerCase().includes(term));
      document.getElementById("idx78-grid").innerHTML = filtered
        .map(
          (item) =>
            `<div style="padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface-alt);font-size:12.5px;font-weight:600;">${escapeHtml(item)}</div>`
        )
        .join("");
    }

    paintGlossary("");
    paintIndex78("");

    document.getElementById("kamus-search").addEventListener("input", (e) => paintGlossary(e.target.value));
    document.getElementById("idx78-search").addEventListener("input", (e) => paintIndex78(e.target.value));
  }

  /* ========================================================================
     5. EVALUASI & TRYOUT KOMPREHENSIF (pages/evaluasi.html)
     ======================================================================== */
  function renderEvaluasiPage() {
    const root = document.getElementById("page-root");
    if (!root) return;
    const modules = window.MIFTAH_MODULES || [];
    const allQuestions = [];
    modules.forEach((m) => {
      (m.quiz || []).forEach((q) => {
        allQuestions.push(Object.assign({ moduleSlug: m.slug, moduleTitle: m.title }, q));
      });
    });

    root.innerHTML = `
      <section class="hero islamic-pattern">
        <div class="hero-badge">📝 Ujian Komprehensif 12 Modul</div>
        <h1 class="font-serif">Evaluasi Akhir &amp; Rekap Nilai Santri</h1>
        <p>Pantau nilai per modul dan ikuti Tryout Komprehensif acak dari bank ${allQuestions.length} soal Alfiyyah Ibnu Malik.</p>
      </section>

      <section class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
          <h2 style="font-size:18px;font-weight:800;">📊 Rekap Pencapaian 12 Modul</h2>
          <a href="${p("pages/sertifikat.html")}" class="btn btn-gold btn-sm">🎓 Buka Halaman Sertifikat</a>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Modul</th>
                <th>Rentang Bait</th>
                <th>Judul Materi</th>
                <th>Nilai Kuis</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${modules
                .map((m) => {
                  const q = state.quizScores[m.id];
                  const done = state.completedModules.includes(m.id);
                  return `
                    <tr>
                      <td><strong>Modul ${m.slug}</strong></td>
                      <td>${escapeHtml(m.baitRange)}</td>
                      <td>${escapeHtml(m.title)}</td>
                      <td><strong>${q ? q.score + " / 100" : "—"}</strong></td>
                      <td>${done ? '<span class="irab-rafa">✅ Tuntas</span>' : '<span class="irab-nashab">⏳ Belum</span>'}</td>
                      <td><a href="${p(m.file)}#bagian-kuis" class="btn btn-outline btn-sm">Kerjakan</a></td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card" id="tryout-section">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
          <div>
            <h2 style="font-size:18px;font-weight:800;">🎯 Tryout Komprehensif (Bank ${allQuestions.length} Soal)</h2>
            <p style="font-size:13px;color:var(--text-muted);">
              ${
                state.finalExamBest
                  ? `Skor Tryout Terbaik Anda: <strong>${state.finalExamBest.score}/100</strong> (${state.finalExamBest.correct}/${state.finalExamBest.total} benar)`
                  : "Belum pernah mengikuti tryout komprehensif."
              }
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" data-start-exam="10">Mulai 10 Soal</button>
            <button type="button" class="btn btn-primary btn-sm" data-start-exam="20">Mulai 20 Soal</button>
            <button type="button" class="btn btn-gold btn-sm" data-start-exam="${allQuestions.length}">Ujian Penuh (${allQuestions.length} Soal)</button>
          </div>
        </div>
        <div id="exam-stage">
          <div style="padding:24px;text-align:center;color:var(--text-muted);background:var(--surface-alt);border-radius:14px;">
            Pilih jumlah soal di atas untuk memulai simulasi ujian komprehensif.
          </div>
        </div>
      </section>
    `;

    document.querySelectorAll("[data-start-exam]").forEach((btn) => {
      btn.onclick = () => {
        const count = Number(btn.getAttribute("data-start-exam"));
        const shuffled = allQuestions.slice().sort(() => Math.random() - 0.5).slice(0, count);
        runExam(shuffled);
      };
    });

    function runExam(questions) {
      const stage = document.getElementById("exam-stage");
      const answers = {};

      function paint(submitted) {
        stage.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:14px;">
            ${questions
              .map((q, qi) => {
                const picked = answers[qi];
                return `
                  <div style="padding:15px;border-radius:14px;border:1px solid var(--border);background:var(--surface-alt);">
                    <div style="font-size:11px;font-weight:700;color:var(--primary);margin-bottom:4px;">Modul ${q.moduleSlug} • ${escapeHtml(q.moduleTitle)}</div>
                    <div style="font-weight:700;font-size:14px;margin-bottom:10px;">${qi + 1}. ${escapeHtml(q.question)}</div>
                    <div style="display:flex;flex-direction:column;gap:7px;">
                      ${q.options
                        .map((opt, oi) => {
                          let bg = "var(--surface)";
                          let bd = "var(--border)";
                          if (submitted) {
                            if (oi === q.correctIndex) { bg = "var(--irab-rafa-bg)"; bd = "var(--irab-rafa)"; }
                            else if (picked === oi) { bg = "var(--danger-bg)"; bd = "var(--danger)"; }
                          } else if (picked === oi) {
                            bg = "var(--surface-tint)"; bd = "var(--primary)";
                          }
                          return `
                            <label style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;border:1.5px solid ${bd};background:${bg};cursor:pointer;font-size:13.5px;">
                              <input type="radio" name="ex-${qi}" value="${oi}" ${picked === oi ? "checked" : ""} ${submitted ? "disabled" : ""}>
                              <span>${escapeHtml(opt)}</span>
                            </label>
                          `;
                        })
                        .join("")}
                    </div>
                    ${
                      submitted
                        ? `<div style="margin-top:8px;padding:8px 12px;border-radius:8px;background:var(--gold-bg);font-size:12.5px;">
                             <strong>${picked === q.correctIndex ? "✅ Benar" : "❌ Salah"}:</strong> ${escapeHtml(q.explanation)}
                           </div>`
                        : ""
                    }
                  </div>
                `;
              })
              .join("")}
          </div>
          <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            ${
              !submitted
                ? `<button type="button" class="btn btn-primary" id="btn-finish-exam">✅ Kumpulkan &amp; Lihat Nilai</button>`
                : `<a href="${p("pages/sertifikat.html")}" class="btn btn-gold">🎓 Cetak Sertifikat Kelulusan</a>`
            }
            <div id="exam-score-out" style="font-size:15px;font-weight:800;"></div>
          </div>
        `;

        if (!submitted) {
          stage.querySelectorAll('input[type="radio"]').forEach((r) => {
            r.onchange = () => {
              answers[Number(r.name.replace("ex-", ""))] = Number(r.value);
              paint(false);
            };
          });
          document.getElementById("btn-finish-exam").onclick = () => {
            if (Object.keys(answers).length < questions.length) {
              showToast(`Masih ada ${questions.length - Object.keys(answers).length} soal belum dijawab.`, "info");
              return;
            }
            let correct = 0;
            questions.forEach((q, qi) => {
              if (answers[qi] === q.correctIndex) correct++;
            });
            const score = Math.round((correct / questions.length) * 100);
            if (!state.finalExamBest || score >= state.finalExamBest.score) {
              state.finalExamBest = { score, correct, total: questions.length, date: new Date().toISOString() };
              saveState();
            }
            paint(true);
            const out = document.getElementById("exam-score-out");
            out.style.color = score >= 70 ? "#059669" : "#be123c";
            out.textContent = `Hasil Ujian: ${score}/100 (${correct}/${questions.length} benar) — ${score >= 70 ? "LULUS 🎉" : "Belum Lulus, silakan coba lagi"}`;
            showToast(`Skor Tryout Anda: ${score}/100`);
          };
        }
      }

      paint(false);
    }
  }

  /* ========================================================================
     6. SERTIFIKAT KELULUSAN (pages/sertifikat.html)
     ======================================================================== */
  function renderSertifikatPage() {
    const root = document.getElementById("page-root");
    if (!root) return;
    const meta = window.MIFTAH_META;
    const stats = getStats();
    const finalScore = state.finalExamBest ? state.finalExamBest.score : stats.avgScore;
    const predikat = finalScore >= 90 ? "MUMTAZ (Sangat Memuaskan)" : finalScore >= 80 ? "JAYYID JIDDAN (Sangat Baik)" : finalScore >= 70 ? "JAYYID (Baik)" : "PESERTA AKTIF";
    const todayStr = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    const certNumber = `LBBA/ALF/${new Date().getFullYear()}/${String(stats.completedCount).padStart(2, "0")}${String(stats.memorizedCount).padStart(2, "0")}`;

    root.innerHTML = `
      <section class="card no-print">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
          <div>
            <h1 style="font-size:20px;font-weight:800;">🎓 Syahadah / Sertifikat Kelulusan Digital</h1>
            <p style="font-size:13px;color:var(--text-muted);">
              Progres saat ini: <strong>${stats.completedCount}/${stats.totalModules} Modul Tuntas</strong> •
              <strong>${stats.memorizedCount}/${stats.totalBaits} Bait Hafal</strong> •
              Nilai Akhir: <strong>${finalScore}</strong>
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="btn-edit-cert-name">✏️ Ubah Nama Santri</button>
            <button type="button" class="btn btn-primary" id="btn-print-cert">🖨️ Cetak / Simpan PDF</button>
          </div>
        </div>
      </section>

      <div style="overflow-x:auto;">
        <section id="certificate-printable" style="background:#fffdf7;color:#0f172a;border:12px double #064e3b;border-radius:16px;padding:40px 36px;max-width:900px;min-width:680px;margin:0 auto;position:relative;box-shadow:var(--shadow-md);text-align:center;">
          <div style="border:2px solid #d97706;border-radius:10px;padding:32px 28px;position:relative;">
            <img src="${meta.logoUrl}" alt="Logo LBBA" onerror="this.style.display='none'" style="width:74px;height:74px;object-fit:contain;margin:0 auto 10px;display:block;">
            <div style="font-size:12px;font-weight:800;letter-spacing:0.18em;color:#065f46;text-transform:uppercase;">${escapeHtml(meta.institution)}</div>
            <div class="font-arabic" style="font-size:28px;color:#b45309;margin:6px 0;">شَهَادَةُ إِتْمَامِ دِرَاسَةِ أَلْفِيَّةِ ابْنِ مَالِكٍ</div>
            <h2 class="font-serif" style="font-size:32px;color:#022c22;letter-spacing:0.04em;margin:4px 0;">SERTIFIKAT KELULUSAN</h2>
            <div style="font-size:12px;color:#64748b;margin-bottom:22px;">Nomor: ${escapeHtml(certNumber)}</div>

            <p style="font-size:14px;color:#334155;">Diberikan dengan penuh penghargaan kepada:</p>
            <div class="font-serif" style="font-size:30px;font-weight:700;color:#064e3b;border-bottom:2px solid #d97706;display:inline-block;padding:4px 28px;margin:10px 0 6px;">
              ${escapeHtml(state.studentName)}
            </div>
            <div style="font-size:13px;font-weight:600;color:#64748b;margin-bottom:18px;">${escapeHtml(state.studentClass)}</div>

            <p style="font-size:14px;color:#334155;max-width:640px;margin:0 auto;line-height:1.8;">
              Atas kesungguhan dan partisipasinya dalam mempelajari <strong>Kitab Alfiyyah Ibnu Malik &amp; Syarah Ibnu Aqil (1002 Bait)</strong>
              melalui platform pembelajaran <strong>${escapeHtml(meta.appName)}</strong>, dengan capaian
              <strong>${stats.completedCount} dari ${stats.totalModules} Modul Tuntas</strong>,
              <strong>${stats.memorizedCount} Bait Inti Terhafal</strong>,
              serta meraih predikat <strong>${escapeHtml(predikat)}</strong> (Skor: ${finalScore}/100).
            </p>

            <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px;padding:0 24px;text-align:center;">
              <div>
                <div style="font-size:12px;color:#64748b;">Diterbitkan pada</div>
                <div style="font-size:13.5px;font-weight:700;color:#0f172a;margin-top:4px;">${escapeHtml(todayStr)}</div>
                <div style="font-size:11.5px;color:#065f46;margin-top:16px;font-weight:700;">LMS Miftah Al-Alfiyyah</div>
              </div>
              <div>
                <div style="font-size:12px;color:#64748b;">Pengembang Kurikulum &amp; Pembina</div>
                <div style="height:44px;display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-style:italic;color:#065f46;font-size:20px;">Ilmi</div>
                <div style="font-size:13.5px;font-weight:800;color:#022c22;border-top:1px solid #94a3b8;padding-top:4px;">${escapeHtml(meta.developer)}</div>
                <div style="font-size:11px;color:#64748b;">${escapeHtml(meta.institution)}</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    document.getElementById("btn-print-cert").onclick = () => window.print();
    document.getElementById("btn-edit-cert-name").onclick = () => {
      document.getElementById("profile-modal").classList.add("open");
    };
  }

  /* ========================================================================
     INIT ENTRYPOINT
     ======================================================================== */
  function init(opts) {
    config = Object.assign({ page: "dashboard", moduleSlug: null, basePath: "." }, opts || {});
    applyPreferences();
    renderShell();

    if (config.page === "dashboard") renderDashboard();
    else if (config.page === "materi") renderModulePage(config.moduleSlug);
    else if (config.page === "tahfidz") renderTahfidzPage();
    else if (config.page === "kamus") renderKamusPage();
    else if (config.page === "evaluasi") renderEvaluasiPage();
    else if (config.page === "sertifikat") renderSertifikatPage();

    // Smooth highlight if URL hash points to a bait
    if (window.location.hash && window.location.hash.startsWith("#bait-")) {
      const target = document.querySelector(window.location.hash);
      if (target) {
        target.classList.add("highlight");
        setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
      }
    }
  }

  window.MiftahApp = { init };
})();
