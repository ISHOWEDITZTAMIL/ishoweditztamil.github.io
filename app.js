// ishoweditz sensi Interactive App Controller
(function () {
  const STORAGE_KEY = "ishoweditz_sensi_profiles_v1";
  const SINGLE_UNLOCK_KEY = "ishoweditz_ig_unlocked_v1";

  const IG_GATE = {
    key: SINGLE_UNLOCK_KEY,
    icon: "📸",
    title: "Follow to Unlock All Sensi",
    desc: "Follow <strong>@ishoweditztamil</strong> on Instagram once to unlock <strong>BOTH Master Sensi &amp; Pro Sensi</strong> instantly!",
    actionLabel: "1. Follow on Instagram",
    actionUrl: "https://www.instagram.com/ishoweditztamil/",
    actionClass: "btn btn-ig",
    unlockLabel: "✓ Unlock All Sensi",
    waitSeconds: 6,
    toastMsg: "Follow @ishoweditztamil on Instagram to unlock all sensi!"
  };

  const gateCountdownState = { ready: false, timer: null, left: 0 };

  function isTierUnlocked() {
    try {
      return localStorage.getItem(IG_GATE.key) === "1";
    } catch {
      return false;
    }
  }

  function setTierUnlocked(val) {
    try {
      if (val) localStorage.setItem(IG_GATE.key, "1");
      else localStorage.removeItem(IG_GATE.key);
    } catch { /* ignore */ }
  }

  function updateVipLockBadges() {
    const ok = isTierUnlocked();
    for (const id of ["masterLockTag", "proLockTag"]) {
      const tag = document.getElementById(id);
      if (tag) {
        tag.textContent = ok ? "✓ UNLOCKED" : "🔒 IG";
        tag.classList.toggle("is-unlocked", ok);
      }
    }
  }

  function requireTierUnlock(tierKey) {
    if (isTierUnlocked()) return true;
    showToast(IG_GATE.toastMsg);
    if (tierKey) state.activeRange = tierKey;
    goToStep("lock", true);
    return false;
  }

  function syncVipOverlay() {
    const overlay = document.getElementById("vipGateOverlay");
    const iconEl = document.getElementById("vipGateIcon");
    const titleEl = document.getElementById("vipGateTitle");
    const descEl = document.getElementById("vipGateDesc");
    const actionBtn = document.getElementById("vipGateActionBtn");
    const unlockBtn = document.getElementById("vipGateUnlockBtn");
    const statusEl = document.getElementById("vipGateStatus");
    if (!iconEl || !titleEl || !descEl || !actionBtn || !unlockBtn || !statusEl) return;

    const unlocked = isTierUnlocked();
    if (overlay) overlay.hidden = unlocked;

    iconEl.textContent = IG_GATE.icon;
    titleEl.textContent = IG_GATE.title;
    descEl.innerHTML = IG_GATE.desc;
    actionBtn.href = IG_GATE.actionUrl;
    actionBtn.className = IG_GATE.actionClass;
    actionBtn.textContent = IG_GATE.actionLabel;
    actionBtn.classList.toggle("is-clicked", Boolean(gateCountdownState.timer || gateCountdownState.ready));

    if (gateCountdownState.ready) {
      unlockBtn.disabled = false;
      unlockBtn.textContent = IG_GATE.unlockLabel;
      unlockBtn.classList.add("is-ready");
      statusEl.textContent = "Ready! Tap Unlock to reveal both Master & Pro Sensi.";
    } else if (gateCountdownState.timer) {
      unlockBtn.disabled = true;
      unlockBtn.classList.remove("is-ready");
      unlockBtn.textContent = `Checking... ${gateCountdownState.left}s`;
      statusEl.textContent = `Verifying Instagram follow... ${gateCountdownState.left}s`;
    } else {
      unlockBtn.disabled = true;
      unlockBtn.classList.remove("is-ready");
      unlockBtn.textContent = "2. Unlock Both Sensi";
      statusEl.textContent = "Tap step 1 above to start unlock";
    }
  }

  const STEP_ORDER = ["select", "generating", "lock", "results"];
  let genAnimTimer = null;

  function goToStep(stepName, doScroll = true) {
    if (!STEP_ORDER.includes(stepName)) stepName = "select";
    state.step = stepName;

    const panels = {
      select: document.getElementById("stepSelect"),
      generating: document.getElementById("stepGenerating"),
      lock: document.getElementById("stepLock"),
      results: document.getElementById("stepResults")
    };
    for (const [k, node] of Object.entries(panels)) {
      if (node) node.hidden = k !== stepName;
    }

    // Update stepper pills & connecting lines
    const activeIdx = STEP_ORDER.indexOf(stepName);
    document.querySelectorAll("[data-step-ind]").forEach((node) => {
      const idx = STEP_ORDER.indexOf(node.dataset.stepInd);
      node.classList.toggle("is-active", idx === activeIdx);
      node.classList.toggle("is-done", idx < activeIdx);
    });
    document.querySelectorAll("[data-step-line]").forEach((line) => {
      const idx = Number(line.dataset.stepLine);
      line.classList.toggle("is-done", activeIdx >= idx);
    });

    // Only expose Comparison Matrix, RAM Table, and Mobile Live Bar once Sensi is revealed (Step 4)
    const showResults = stepName === "results";
    const combosSec = document.getElementById("combos");
    const ramSec = document.getElementById("ram-table");
    const mlb = document.getElementById("mobileLiveBar");
    if (combosSec) combosSec.hidden = !showResults;
    if (ramSec) ramSec.hidden = !showResults;
    if (mlb) mlb.hidden = !showResults;

    // Update Step 3 preview device header
    if (stepName === "lock") {
      const phone = getActivePhone();
      const lName = document.getElementById("lockDeviceName");
      const lMeta = document.getElementById("lockDeviceMeta");
      const gameLabel = state.game === "ffmax" ? "Free Fire MAX" : "Free Fire";
      if (lName) lName.textContent = phone.fullName;
      if (lMeta) lMeta.textContent = `${state.ram} GB RAM · ${window.formatStorage(state.storage)} · ${phone.hz} Hz · ${gameLabel}`;
      syncVipOverlay();
    }

    if (doScroll) {
      const genEl = document.getElementById("generator");
      if (genEl) genEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function startGenerateFlow() {
    clearInterval(genAnimTimer);
    renderAll();

    const phone = getActivePhone();
    const gameLabel = state.game === "ffmax" ? "Free Fire MAX" : "Free Fire";
    const gTitle = document.getElementById("genDeviceTitle");
    const gMeta = document.getElementById("genDeviceMeta");
    const gStatus = document.getElementById("genStatusText");
    const gPct = document.getElementById("genPercent");
    const gFill = document.getElementById("genProgressFill");
    const checks = Array.from(document.querySelectorAll("#genChecklist li"));

    if (gTitle) gTitle.textContent = `Tuning ${phone.model}`;
    if (gMeta) gMeta.textContent = `${state.ram} GB RAM · ${window.formatStorage(state.storage)} · ${phone.hz} Hz · ${gameLabel}`;
    if (gPct) gPct.textContent = "0%";
    if (gFill) gFill.style.width = "0%";
    if (gStatus) gStatus.textContent = `Reading ${phone.hz} Hz display & touch response...`;
    checks.forEach((li) => li.classList.remove("is-done"));

    goToStep("generating", true);

    const statusSteps = [
      { at: 20, check: 0, text: `Analyzing ${state.ram} GB RAM & ${window.formatStorage(state.storage)} storage...` },
      { at: 50, check: 1, text: "Building 👑 Master Sensi (One-Tap Drag)..." },
      { at: 78, check: 2, text: "Calibrating ⚡ Pro Sensi (Zero-Overshoot)..." },
      { at: 100, check: 3, text: "Both sensi versions ready!" }
    ];

    let pct = 0;
    const tickMs = 55;
    genAnimTimer = setInterval(() => {
      pct = Math.min(100, pct + 3);
      if (gPct) gPct.textContent = `${pct}%`;
      if (gFill) gFill.style.width = `${pct}%`;

      for (const s of statusSteps) {
        if (pct >= s.at) {
          if (checks[s.check]) checks[s.check].classList.add("is-done");
          if (gStatus) gStatus.textContent = s.text;
        }
      }

      if (pct >= 100) {
        clearInterval(genAnimTimer);
        genAnimTimer = null;
        setTimeout(() => {
          if (isTierUnlocked()) {
            goToStep("results", true);
            showToast("Master Sensi & Pro Sensi ready!");
          } else {
            goToStep("lock", true);
          }
        }, 380);
      }
    }, tickMs);
  }

  const state = {
    mode: "catalog", // 'catalog' | 'custom'
    game: "ff",      // 'ff' | 'ffmax'
    brand: "Samsung",
    phoneId: "samsung-galaxy-s24-ultra",
    customPhone: {
      name: "My Custom Phone",
      hz: 120,
      tier: "mid",
      screen: 6.67,
      brand: "Custom",
      rams: [4, 6, 8, 12],
      storages: [64, 128, 256]
    },
    ram: 12,
    storage: 256,
    playstyle: "headshot",
    fingers: 2,
    activeRange: "master", // 'master' | 'pro'
    step: "select",        // 'select' | 'generating' | 'lock' | 'results'
    tuneOffset: 0,
    directoryBrand: "All"
  };

  // DOM Elements
  const el = {
    statPhoneCount: document.getElementById("statPhoneCount"),
    statBrandCount: document.getElementById("statBrandCount"),
    heroPhoneCount: document.getElementById("heroPhoneCount"),
    heroBrandCount: document.getElementById("heroBrandCount"),
    mlbDevice: document.getElementById("mlbDevice"),
    mlbNums: document.getElementById("mlbNums"),
    mlbJumpBtn: document.getElementById("mlbJumpBtn"),
    navSavedCount: document.getElementById("navSavedCount"),
    toggleCustomBtn: document.getElementById("toggleCustomBtn"),
    catalogPicker: document.getElementById("catalogPicker"),
    customPicker: document.getElementById("customPicker"),
    phoneSearch: document.getElementById("phoneSearch"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    searchResults: document.getElementById("searchResults"),
    brandSelect: document.getElementById("brandSelect"),
    modelSelect: document.getElementById("modelSelect"),
    customNameInput: document.getElementById("customNameInput"),
    customHzSelect: document.getElementById("customHzSelect"),
    customTierSelect: document.getElementById("customTierSelect"),
    customScreenSelect: document.getElementById("customScreenSelect"),
    ramChips: document.getElementById("ramChips"),
    storageChips: document.getElementById("storageChips"),
    playstyleSelect: document.getElementById("playstyleSelect"),
    fingerSelect: document.getElementById("fingerSelect"),
    deviceSpecStrip: document.getElementById("deviceSpecStrip"),
    outputDeviceName: document.getElementById("outputDeviceName"),
    outputDeviceMeta: document.getElementById("outputDeviceMeta"),
    tuneDownBtn: document.getElementById("tuneDownBtn"),
    tuneUpBtn: document.getElementById("tuneUpBtn"),
    tuneResetBtn: document.getElementById("tuneResetBtn"),
    tuneValue: document.getElementById("tuneValue"),
    comboBadge: document.getElementById("comboBadge"),
    comboTitle: document.getElementById("comboTitle"),
    comboSummary: document.getElementById("comboSummary"),
    slidersGrid: document.getElementById("slidersGrid"),
    compFireBtn: document.getElementById("compFireBtn"),
    compDpi: document.getElementById("compDpi"),
    compGraphics: document.getElementById("compGraphics"),
    weaponTags: document.getElementById("weaponTags"),
    tipTechnique: document.getElementById("tipTechnique"),
    tipHud: document.getElementById("tipHud"),
    storageTierPill: document.getElementById("storageTierPill"),
    storageAdviceText: document.getElementById("storageAdviceText"),
    copyActiveBtn: document.getElementById("copyActiveBtn"),
    copyAllBtn: document.getElementById("copyAllBtn"),
    copyMatrixBtn: document.getElementById("copyMatrixBtn"),
    saveProfileBtn: document.getElementById("saveProfileBtn"),
    shareLinkBtn: document.getElementById("shareLinkBtn"),
    comboMatrix: document.getElementById("comboMatrix"),
    popularChips: document.getElementById("popularChips"),
    brandFilterPills: document.getElementById("brandFilterPills"),
    directoryGrid: document.getElementById("directoryGrid"),
    ramTableBody: document.getElementById("ramTableBody"),
    savedList: document.getElementById("savedList"),
    clearSavedBtn: document.getElementById("clearSavedBtn"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2300);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch {
      showToast("Copy blocked — please copy manually.");
    }
    ta.remove();
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function getActivePhone() {
    if (state.mode === "custom") {
      return {
        id: "custom",
        brand: "Custom",
        model: state.customPhone.name.trim() || "Custom Mobile",
        fullName: state.customPhone.name.trim() || "Custom Mobile",
        rams: window.ALL_RAM_OPTIONS,
        storages: window.ALL_STORAGE_OPTIONS,
        hz: Number(state.customPhone.hz),
        tier: state.customPhone.tier,
        screen: Number(state.customPhone.screen)
      };
    }
    return window.ALL_PHONES.find((p) => p.id === state.phoneId) || window.ALL_PHONES[0];
  }

  function tierLabel(tier) {
    const map = {
      budget: "Budget",
      mid: "Mid-Range",
      upper: "Upper Mid",
      flagship: "Flagship",
      gaming: "Gaming Phone"
    };
    return map[tier] || "Mid-Range";
  }

  function populateBrands() {
    const brands = Object.keys(window.BRAND_GROUPS);
    el.brandSelect.innerHTML = brands
      .map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)} (${window.BRAND_GROUPS[b].length})</option>`)
      .join("");
    el.brandSelect.value = state.brand;
  }

  function populateModels(brand) {
    const models = window.ALL_PHONES.filter((p) => p.brand === brand);
    el.modelSelect.innerHTML = models
      .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.model)} (${p.hz} Hz)</option>`)
      .join("");
    if (models.some((p) => p.id === state.phoneId)) {
      el.modelSelect.value = state.phoneId;
    } else if (models.length) {
      state.phoneId = models[0].id;
      el.modelSelect.value = state.phoneId;
    }
  }

  function selectPhone(phoneId, syncRamStorage = true) {
    const phone = window.ALL_PHONES.find((p) => p.id === phoneId);
    if (!phone) return;
    state.mode = "catalog";
    state.brand = phone.brand;
    state.phoneId = phone.id;
    if (syncRamStorage) {
      // Pick the highest popular/default RAM & storage for that device
      state.ram = phone.rams.includes(8) ? 8 : phone.rams[phone.rams.length - 1];
      state.storage = phone.storages.includes(256) ? 256 : phone.storages.includes(128) ? 128 : phone.storages[phone.storages.length - 1];
    }
    syncModeUI();
    el.brandSelect.value = state.brand;
    populateModels(state.brand);
    el.modelSelect.value = state.phoneId;
    renderAll();
  }

  function syncModeUI() {
    const isCustom = state.mode === "custom";
    el.catalogPicker.hidden = isCustom;
    el.customPicker.hidden = !isCustom;
    el.toggleCustomBtn.textContent = isCustom ? "← Browse All Mobiles" : "+ Custom Mobile";
  }

  function renderRamStorageChips(phone) {
    el.ramChips.innerHTML = window.ALL_RAM_OPTIONS.map((ram) => {
      const isOfficial = state.mode === "catalog" && phone.rams.includes(ram);
      const isActive = state.ram === ram;
      return `<button type="button" class="chip ${isOfficial ? "official" : ""} ${isActive ? "active" : ""}" data-ram="${ram}" aria-pressed="${isActive}">${ram} GB</button>`;
    }).join("");

    el.storageChips.innerHTML = window.ALL_STORAGE_OPTIONS.map((gb) => {
      const isOfficial = state.mode === "catalog" && phone.storages.includes(gb);
      const isActive = state.storage === gb;
      return `<button type="button" class="chip ${isOfficial ? "official" : ""} ${isActive ? "active" : ""}" data-storage="${gb}" aria-pressed="${isActive}">${window.formatStorage(gb)}</button>`;
    }).join("");
  }

  function renderSliders(combo) {
    const rows = [
      ["General", combo.values.general],
      ["Red Dot", combo.values.redDot],
      ["2x Scope", combo.values.scope2x],
      ["4x Scope", combo.values.scope4x],
      ["Sniper Scope", combo.values.sniper],
      ["Free Look", combo.values.freeLook]
    ];
    el.slidersGrid.innerHTML = rows.map(([name, val]) => {
      const pct = Math.min(100, Math.max(0, (val / 200) * 100));
      return `
        <div class="slider-item">
          <div class="slider-top">
            <span class="slider-name">${name}</span>
            <span class="slider-val">${val}<span>/200</span></span>
          </div>
          <div class="slider-track">
            <div class="slider-fill fill-${combo.key}" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderMatrix(phone, all) {
    const keys = ["master", "pro"];
    el.comboMatrix.innerHTML = keys.map((key) => {
      const c = all[key];
      const unlocked = isTierUnlocked(key);
      const lockLabel = "🔒 Follow on Insta to Unlock";
      return `
        <div class="matrix-card is-${key} ${unlocked ? "" : "is-vip-locked"}" data-lock-msg="${escapeHtml(lockLabel)}">
          <div class="matrix-head">
            <div>
              <span class="combo-badge badge-${key}">${escapeHtml(c.tag)}</span>
              <h3>${key === "master" ? "👑 " : "⚡ "}${escapeHtml(c.label)}</h3>
            </div>
          </div>
          <div class="matrix-rows">
            <div class="matrix-row"><span>General</span><strong>${unlocked ? c.values.general : "•••"}</strong></div>
            <div class="matrix-row"><span>Red Dot</span><strong>${unlocked ? c.values.redDot : "•••"}</strong></div>
            <div class="matrix-row"><span>2x Scope</span><strong>${unlocked ? c.values.scope2x : "•••"}</strong></div>
            <div class="matrix-row"><span>4x Scope</span><strong>${unlocked ? c.values.scope4x : "•••"}</strong></div>
            <div class="matrix-row"><span>Sniper Scope</span><strong>${unlocked ? c.values.sniper : "•••"}</strong></div>
            <div class="matrix-row"><span>Free Look</span><strong>${unlocked ? c.values.freeLook : "•••"}</strong></div>
          </div>
          <div class="matrix-meta">
            <span>Fire Btn: <strong>${unlocked ? c.fireButton : "••"}</strong></span>
            <span>DPI: <strong>${unlocked ? escapeHtml(c.dpi.value) : "•••"}</strong></span>
            <span>${escapeHtml(c.weapons.slice(0, 3).join(", "))}</span>
          </div>
          <div class="matrix-actions">
            <button type="button" class="btn ${unlocked ? "btn-ghost" : "btn-primary"} btn-sm" data-focus-range="${key}">${unlocked ? "Load in Viewer" : "Unlock (Follow IG)"}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-range="${key}">Copy</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderAll() {
    const phone = getActivePhone();
    renderRamStorageChips(phone);

    const all = window.SensiEngine.calculateAllCombos({
      phone,
      ram: state.ram,
      storage: state.storage,
      game: state.game,
      playstyle: state.playstyle,
      fingers: state.fingers,
      tuneOffset: state.tuneOffset
    });

    const active = all[state.activeRange] || all.master;
    const storageStr = window.formatStorage(state.storage);
    const activeUnlocked = isTierUnlocked(active.key);

    updateVipLockBadges();
    syncVipOverlay(active.key);

    el.deviceSpecStrip.innerHTML = `
      <span class="spec-pill">${escapeHtml(tierLabel(phone.tier))}</span>
      <span class="spec-pill">${phone.hz} Hz Display</span>
      <span class="spec-pill">${phone.screen}" Screen</span>
      <span class="spec-pill">${state.ram} GB RAM</span>
      <span class="spec-pill">${storageStr} Storage</span>
      <span class="spec-pill">${all.meta.graphics.graphics} / ${all.meta.graphics.fps}</span>
    `;

    el.outputDeviceName.textContent = phone.fullName;
    el.outputDeviceMeta.textContent = `${state.ram} GB RAM · ${storageStr} · ${phone.hz} Hz · ${all.meta.gameLabel} · ${all.meta.playstyleLabel}`;
    el.tuneValue.textContent = state.tuneOffset > 0 ? `+${state.tuneOffset}` : `${state.tuneOffset}`;

    document.querySelectorAll(".range-tab").forEach((btn) => {
      const isAct = btn.dataset.range === state.activeRange;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });

    el.comboBadge.className = `combo-badge badge-${active.key}`;
    el.comboBadge.textContent = active.tag;
    el.comboTitle.textContent = active.label;
    el.comboSummary.textContent = active.summary;
    renderSliders(active);

    el.compFireBtn.textContent = active.fireButton;
    el.compDpi.textContent = active.dpi.value;
    el.compGraphics.textContent = `${active.graphics.graphics} · ${active.graphics.fps}`;
    el.weaponTags.innerHTML = active.weapons.map((w) => `<span class="weapon-tag">${escapeHtml(w)}</span>`).join("");
    el.tipTechnique.textContent = active.technique;
    el.tipHud.textContent = `${active.hudTip} ${active.dpi.note}`;
    el.storageTierPill.textContent = `${storageStr} · ${active.storageMeta.tier}`;
    el.storageAdviceText.textContent = active.storageMeta.advice;

    // Update mobile live preview bar
    if (el.mlbDevice && el.mlbNums) {
      el.mlbDevice.textContent = `${phone.model} · ${active.shortLabel}`;
      el.mlbNums.textContent = activeUnlocked
        ? `GEN ${active.values.general} · DOT ${active.values.redDot} · Btn ${active.fireButton}`
        : "Locked · Follow IG to unlock";
    }

    renderMatrix(phone, all);
    renderRamTable();
  }

  function renderPopularPhones() {
    const cards = window.POPULAR_PHONE_IDS
      .map((id) => window.ALL_PHONES.find((p) => p.id === id))
      .filter(Boolean);
    el.popularChips.innerHTML = cards.map((p) => `
      <button type="button" class="pop-card" data-select-phone="${escapeHtml(p.id)}">
        <strong>${escapeHtml(p.fullName)}</strong>
        <small>${p.rams.join("/")} GB · ${p.storages.map(window.formatStorage).slice(0, 2).join("/")} · ${p.hz} Hz</small>
      </button>
    `).join("");
  }

  function renderDirectory() {
    const brands = ["All", ...Object.keys(window.BRAND_GROUPS)];
    el.brandFilterPills.innerHTML = brands.map((b) => `
      <button type="button" class="brand-pill ${state.directoryBrand === b ? "active" : ""}" data-dir-brand="${escapeHtml(b)}">${escapeHtml(b)}</button>
    `).join("");

    const list = state.directoryBrand === "All"
      ? window.ALL_PHONES
      : window.ALL_PHONES.filter((p) => p.brand === state.directoryBrand);

    el.directoryGrid.innerHTML = list.map((p) => `
      <button type="button" class="dir-item" data-select-phone="${escapeHtml(p.id)}">
        <strong>${escapeHtml(p.fullName)}</strong>
        <small>${p.rams[0]}–${p.rams[p.rams.length - 1]} GB · ${p.hz} Hz</small>
      </button>
    `).join("");
  }

  function renderRamTable() {
    const mOk = isTierUnlocked("master");
    const pOk = isTierUnlocked("pro");
    const rows = [
      { ram: 2,  tier: "Ultra Budget", hz: 60,  pTier: "budget",   screen: 6.5 },
      { ram: 3,  tier: "Entry",        hz: 60,  pTier: "budget",   screen: 6.5 },
      { ram: 4,  tier: "Budget",       hz: 90,  pTier: "budget",   screen: 6.6 },
      { ram: 6,  tier: "Mid-Range",    hz: 120, pTier: "mid",      screen: 6.67 },
      { ram: 8,  tier: "Mid / Upper",  hz: 120, pTier: "mid",      screen: 6.7 },
      { ram: 12, tier: "Upper / Flagship", hz: 120, pTier: "flagship", screen: 6.78 },
      { ram: 16, tier: "Flagship / Gaming", hz: 144, pTier: "gaming", screen: 6.78 },
      { ram: 24, tier: "Pro Gaming",   hz: 165, pTier: "gaming",   screen: 6.8 }
    ];
    el.ramTableBody.innerHTML = rows.map((r) => {
      const dummy = { brand: "Android", tier: r.pTier, hz: r.hz, screen: r.screen };
      const all = window.SensiEngine.calculateAllCombos({
        phone: dummy, ram: r.ram, storage: 128, game: "ff", playstyle: "headshot", fingers: 2, tuneOffset: 0
      });
      return `
        <tr>
          <td class="mono">${r.ram} GB</td>
          <td>${r.tier} (${r.hz} Hz)</td>
          <td class="mono txt-master">${mOk ? `${all.master.values.general} / ${all.master.values.redDot}` : "🔒 Follow IG"}</td>
          <td class="mono txt-pro">${pOk ? `${all.pro.values.general} / ${all.pro.values.redDot}` : "🔒 Follow IG"}</td>
          <td>${all.meta.graphics.graphics} · ${all.meta.graphics.fps}</td>
        </tr>
      `;
    }).join("");
  }

  // Search dropdown
  function handleSearchInput() {
    const q = el.phoneSearch.value.trim().toLowerCase();
    el.clearSearchBtn.hidden = !q;
    if (!q) {
      el.searchResults.hidden = true;
      return;
    }
    const tokens = q.split(/\s+/);
    const matches = window.ALL_PHONES.filter((p) => {
      const hay = `${p.brand} ${p.model} ${p.fullName}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    }).slice(0, 14);

    if (!matches.length) {
      el.searchResults.innerHTML = `
        <div class="search-empty">
          No exact match for "${escapeHtml(el.phoneSearch.value.trim())}".
          <br>
          <button type="button" class="btn btn-sm btn-primary" id="useCustomFromSearch">+ Use Custom Mobile</button>
        </div>
      `;
      el.searchResults.hidden = false;
      const btn = document.getElementById("useCustomFromSearch");
      if (btn) {
        btn.addEventListener("click", () => {
          state.mode = "custom";
          state.customPhone.name = el.phoneSearch.value.trim();
          el.customNameInput.value = state.customPhone.name;
          el.searchResults.hidden = true;
          syncModeUI();
          renderAll();
          showToast("Switched to Custom Mobile mode");
        });
      }
      return;
    }

    el.searchResults.innerHTML = matches.map((p) => `
      <button type="button" class="search-item" role="option" data-search-id="${escapeHtml(p.id)}">
        <div>
          <strong>${escapeHtml(p.fullName)}</strong>
          <small>${escapeHtml(p.brand)} · ${p.rams.join("/")} GB RAM · ${p.storages.map(window.formatStorage).join("/")}</small>
        </div>
        <span class="search-item-meta">${p.hz} Hz</span>
      </button>
    `).join("");
    el.searchResults.hidden = false;
  }

  // Saved profiles (localStorage)
  function getSavedProfiles() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function setSavedProfiles(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch { /* ignore quota errors */ }
  }

  function renderSaved() {
    const list = getSavedProfiles();
    el.navSavedCount.textContent = String(list.length);
    const tabBadge = document.getElementById("tabSavedCount");
    if (tabBadge) {
      tabBadge.textContent = String(list.length);
      tabBadge.hidden = list.length === 0;
    }
    if (!list.length) {
      el.savedList.innerHTML = `<div class="saved-empty">No saved profiles yet. Pick your phone, RAM, storage, and click <strong>Save Profile</strong> to keep it here.</div>`;
      return;
    }
    el.savedList.innerHTML = list.map((item, idx) => `
      <div class="saved-card">
        <div>
          <h4>${escapeHtml(item.name)}</h4>
          <div class="meta">${item.ram} GB / ${window.formatStorage(item.storage)} · ${escapeHtml(item.gameLabel)} · ${escapeHtml(item.rangeLabel)}</div>
        </div>
        <div class="saved-nums">
          GEN ${item.values.general} · DOT ${item.values.redDot} · 2X ${item.values.scope2x} · 4X ${item.values.scope4x} · SNP ${item.values.sniper}
        </div>
        <div class="saved-btns">
          <button type="button" class="btn btn-secondary btn-sm" data-load-saved="${idx}">Load</button>
          <button type="button" class="btn btn-ghost btn-sm" data-del-saved="${idx}">Delete</button>
        </div>
      </div>
    `).join("");
  }

  function saveCurrentProfile() {
    const phone = getActivePhone();
    const all = window.SensiEngine.calculateAllCombos({
      phone, ram: state.ram, storage: state.storage, game: state.game,
      playstyle: state.playstyle, fingers: state.fingers, tuneOffset: state.tuneOffset
    });
    const combo = all[state.activeRange];
    const list = getSavedProfiles();
    list.unshift({
      name: phone.fullName,
      mode: state.mode,
      phoneId: state.phoneId,
      customPhone: state.mode === "custom" ? { ...state.customPhone } : null,
      ram: state.ram,
      storage: state.storage,
      game: state.game,
      gameLabel: all.meta.gameLabel,
      playstyle: state.playstyle,
      fingers: state.fingers,
      range: state.activeRange,
      rangeLabel: combo.label,
      tuneOffset: state.tuneOffset,
      values: combo.values,
      savedAt: Date.now()
    });
    setSavedProfiles(list.slice(0, 24));
    renderSaved();
    showToast(`Saved ${phone.fullName} (${combo.label})`);
  }

  function loadFromUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const pId = params.get("phone");
    if (pId && window.ALL_PHONES.some((p) => p.id === pId)) {
      state.mode = "catalog";
      const found = window.ALL_PHONES.find((p) => p.id === pId);
      state.brand = found.brand;
      state.phoneId = found.id;
    } else if (params.get("custom")) {
      state.mode = "custom";
      state.customPhone.name = params.get("custom").slice(0, 60);
      state.customPhone.hz = Number(params.get("hz")) || 120;
      state.customPhone.tier = params.get("tier") || "mid";
      state.customPhone.screen = Number(params.get("screen")) || 6.67;
      el.customNameInput.value = state.customPhone.name;
      el.customHzSelect.value = String(state.customPhone.hz);
      el.customTierSelect.value = state.customPhone.tier;
      el.customScreenSelect.value = String(state.customPhone.screen);
    }
    const r = Number(params.get("ram"));
    if (window.ALL_RAM_OPTIONS.includes(r)) state.ram = r;
    const s = Number(params.get("storage"));
    if (window.ALL_STORAGE_OPTIONS.includes(s)) state.storage = s;
    if (["ff", "ffmax"].includes(params.get("game"))) state.game = params.get("game");
    if (["master", "pro"].includes(params.get("range"))) state.activeRange = params.get("range");
    if (window.SensiEngine.PLAYSTYLE_MODS[params.get("style")]) state.playstyle = params.get("style");
    if ([2, 3, 4].includes(Number(params.get("fingers")))) state.fingers = Number(params.get("fingers"));
  }

  function buildShareUrl() {
    const url = new URL(window.location.href);
    url.search = "";
    if (state.mode === "custom") {
      url.searchParams.set("custom", state.customPhone.name.trim() || "Custom Mobile");
      url.searchParams.set("hz", String(state.customPhone.hz));
      url.searchParams.set("tier", state.customPhone.tier);
      url.searchParams.set("screen", String(state.customPhone.screen));
    } else {
      url.searchParams.set("phone", state.phoneId);
    }
    url.searchParams.set("ram", String(state.ram));
    url.searchParams.set("storage", String(state.storage));
    url.searchParams.set("game", state.game);
    url.searchParams.set("range", state.activeRange);
    url.searchParams.set("style", state.playstyle);
    url.searchParams.set("fingers", String(state.fingers));
    return url.toString();
  }

  function bindEvents() {
    // Game toggle
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.game = btn.dataset.game;
        document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderAll();
      });
    });

    // Toggle Custom Mode
    el.toggleCustomBtn.addEventListener("click", () => {
      state.mode = state.mode === "custom" ? "catalog" : "custom";
      syncModeUI();
      renderAll();
    });

    // Custom fields
    el.customNameInput.addEventListener("input", () => {
      state.customPhone.name = el.customNameInput.value;
      renderAll();
    });
    el.customHzSelect.addEventListener("change", () => {
      state.customPhone.hz = Number(el.customHzSelect.value);
      renderAll();
    });
    el.customTierSelect.addEventListener("change", () => {
      state.customPhone.tier = el.customTierSelect.value;
      renderAll();
    });
    el.customScreenSelect.addEventListener("change", () => {
      state.customPhone.screen = Number(el.customScreenSelect.value);
      renderAll();
    });

    // Search
    el.phoneSearch.addEventListener("input", handleSearchInput);
    el.phoneSearch.addEventListener("focus", handleSearchInput);
    el.clearSearchBtn.addEventListener("click", () => {
      el.phoneSearch.value = "";
      el.clearSearchBtn.hidden = true;
      el.searchResults.hidden = true;
      el.phoneSearch.focus();
    });
    el.searchResults.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-search-id]");
      if (!btn) return;
      selectPhone(btn.dataset.searchId, true);
      el.searchResults.hidden = true;
      el.phoneSearch.value = "";
      el.clearSearchBtn.hidden = true;
      showToast(`Loaded ${getActivePhone().fullName}`);
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-wrap")) {
        el.searchResults.hidden = true;
      }
    });

    // Brand & Model dropdowns
    el.brandSelect.addEventListener("change", () => {
      state.brand = el.brandSelect.value;
      populateModels(state.brand);
      selectPhone(el.modelSelect.value, true);
    });
    el.modelSelect.addEventListener("change", () => {
      selectPhone(el.modelSelect.value, true);
    });

    // RAM / Storage chips
    el.ramChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ram]");
      if (!btn) return;
      state.ram = Number(btn.dataset.ram);
      renderAll();
    });
    el.storageChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-storage]");
      if (!btn) return;
      state.storage = Number(btn.dataset.storage);
      renderAll();
    });

    // Playstyle & Fingers
    el.playstyleSelect.addEventListener("change", () => {
      state.playstyle = el.playstyleSelect.value;
      renderAll();
    });
    el.fingerSelect.addEventListener("change", () => {
      state.fingers = Number(el.fingerSelect.value);
      renderAll();
    });

    // Range tabs
    document.querySelectorAll(".range-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeRange = btn.dataset.range;
        renderAll();
      });
    });

    // Fine tune
    el.tuneDownBtn.addEventListener("click", () => {
      state.tuneOffset = Math.max(-25, state.tuneOffset - 5);
      renderAll();
    });
    el.tuneUpBtn.addEventListener("click", () => {
      state.tuneOffset = Math.min(25, state.tuneOffset + 5);
      renderAll();
    });
    el.tuneResetBtn.addEventListener("click", () => {
      state.tuneOffset = 0;
      renderAll();
    });

    // Copy buttons (respects Master/Pro lock gates)
    const copyActiveHandler = () => {
      if (!requireTierUnlock(state.activeRange)) return;
      const phone = getActivePhone();
      const all = window.SensiEngine.calculateAllCombos({
        phone, ram: state.ram, storage: state.storage, game: state.game,
        playstyle: state.playstyle, fingers: state.fingers, tuneOffset: state.tuneOffset
      });
      const txt = window.SensiEngine.formatComboText(phone.fullName, state.ram, state.storage, all.meta, all[state.activeRange]);
      copyText(txt, `Copied ${all[state.activeRange].label}!`);
    };
    el.copyActiveBtn.addEventListener("click", copyActiveHandler);
    el.copyAllBtn.addEventListener("click", copyActiveHandler);
    el.copyMatrixBtn.addEventListener("click", () => {
      const unlockedKeys = ["master", "pro"].filter(isTierUnlocked);
      if (!unlockedKeys.length) {
        requireTierUnlock("pro");
        return;
      }
      const phone = getActivePhone();
      const all = window.SensiEngine.calculateAllCombos({
        phone, ram: state.ram, storage: state.storage, game: state.game,
        playstyle: state.playstyle, fingers: state.fingers, tuneOffset: state.tuneOffset
      });
      const txt = unlockedKeys.map((k) => window.SensiEngine.formatComboText(phone.fullName, state.ram, state.storage, all.meta, all[k])).join("\n\n");
      copyText(txt, `Copied ${unlockedKeys.map((k) => all[k].label).join(" + ")}!`);
    });

    // Matrix actions
    el.comboMatrix.addEventListener("click", (e) => {
      const focusBtn = e.target.closest("[data-focus-range]");
      if (focusBtn) {
        state.activeRange = focusBtn.dataset.focusRange;
        renderAll();
        document.getElementById("generator").scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const copyBtn = e.target.closest("[data-copy-range]");
      if (copyBtn) {
        const key = copyBtn.dataset.copyRange;
        if (!requireTierUnlock(key)) return;
        const phone = getActivePhone();
        const all = window.SensiEngine.calculateAllCombos({
          phone, ram: state.ram, storage: state.storage, game: state.game,
          playstyle: state.playstyle, fingers: state.fingers, tuneOffset: state.tuneOffset
        });
        copyText(
          window.SensiEngine.formatComboText(phone.fullName, state.ram, state.storage, all.meta, all[key]),
          `Copied ${all[key].label}!`
        );
      }
    });

    // Save & Share
    el.saveProfileBtn.addEventListener("click", () => {
      if (!requireTierUnlock(state.activeRange)) return;
      saveCurrentProfile();
    });
    el.shareLinkBtn.addEventListener("click", () => {
      copyText(buildShareUrl(), "Shareable setup link copied!");
    });

    // Popular & Directory selection
    document.addEventListener("click", (e) => {
      const phoneBtn = e.target.closest("[data-select-phone]");
      if (phoneBtn) {
        selectPhone(phoneBtn.dataset.selectPhone, true);
        goToStep("select", true);
        showToast(`Selected ${getActivePhone().fullName} — tap Generate!`);
      }
    });

    // Wizard navigation buttons
    const genBtn = document.getElementById("generateSensiBtn");
    if (genBtn) genBtn.addEventListener("click", startGenerateFlow);
    const lockBackBtn = document.getElementById("lockBackBtn");
    if (lockBackBtn) lockBackBtn.addEventListener("click", () => goToStep("select", true));
    const changeMobileBtn = document.getElementById("changeMobileBtn");
    if (changeMobileBtn) changeMobileBtn.addEventListener("click", () => goToStep("select", true));
    const regenBtn = document.getElementById("regenSensiBtn");
    if (regenBtn) regenBtn.addEventListener("click", startGenerateFlow);

    el.brandFilterPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dir-brand]");
      if (!btn) return;
      state.directoryBrand = btn.dataset.dirBrand;
      renderDirectory();
    });

    // Saved list actions
    el.savedList.addEventListener("click", (e) => {
      const loadBtn = e.target.closest("[data-load-saved]");
      if (loadBtn) {
        const item = getSavedProfiles()[Number(loadBtn.dataset.loadSaved)];
        if (!item) return;
        state.mode = item.mode || "catalog";
        if (state.mode === "custom" && item.customPhone) {
          state.customPhone = { ...item.customPhone };
          el.customNameInput.value = state.customPhone.name;
          el.customHzSelect.value = String(state.customPhone.hz);
          el.customTierSelect.value = state.customPhone.tier;
          el.customScreenSelect.value = String(state.customPhone.screen);
        } else {
          state.phoneId = item.phoneId;
          const p = window.ALL_PHONES.find((x) => x.id === state.phoneId);
          if (p) {
            state.brand = p.brand;
            el.brandSelect.value = state.brand;
            populateModels(state.brand);
            el.modelSelect.value = state.phoneId;
          }
        }
        state.ram = item.ram;
        state.storage = item.storage;
        state.game = item.game;
        state.playstyle = item.playstyle;
        state.fingers = item.fingers;
        state.activeRange = item.range;
        state.tuneOffset = item.tuneOffset || 0;
        syncModeUI();
        el.playstyleSelect.value = state.playstyle;
        el.fingerSelect.value = String(state.fingers);
        document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.game === state.game));
        renderAll();
        if (isTierUnlocked()) {
          goToStep("results", true);
          showToast(`Loaded saved profile: ${item.name}`);
        } else {
          startGenerateFlow();
        }
        return;
      }
      const delBtn = e.target.closest("[data-del-saved]");
      if (delBtn) {
        const list = getSavedProfiles();
        list.splice(Number(delBtn.dataset.delSaved), 1);
        setSavedProfiles(list);
        renderSaved();
        showToast("Deleted saved profile");
      }
    });

    el.clearSavedBtn.addEventListener("click", () => {
      if (!getSavedProfiles().length) return;
      setSavedProfiles([]);
      renderSaved();
      showToast("Cleared all saved profiles");
    });
  }

  function initPwaAndAppNav() {
    // Register offline service worker (works on HTTPS and localhost)
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }

    // Install App prompt button
    const installBtn = document.getElementById("installAppBtn");
    let deferredPrompt = null;
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (isStandalone && installBtn) {
      installBtn.hidden = true;
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn && !isStandalone) {
        installBtn.hidden = false;
        installBtn.classList.add("is-ready");
      }
    });

    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      if (installBtn) installBtn.hidden = true;
      showToast("ishoweditz sensi installed as an app!");
    });

    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          const choice = await deferredPrompt.userChoice;
          deferredPrompt = null;
          if (choice && choice.outcome === "accepted") {
            installBtn.hidden = true;
          }
          return;
        }
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        if (isIOS) {
          showToast('Tap Share → "Add to Home Screen" to install');
        } else {
          showToast('Use browser menu → "Install app" / "Add to Home screen"');
        }
      });
    }

    // Mobile live bar button (always jumps back to Change Phone on Step 4)
    if (el.mlbJumpBtn) {
      el.mlbJumpBtn.addEventListener("click", () => {
        goToStep("select", true);
      });
    }

    // Mobile bottom tab bar active state & pre-unlock guard
    const guardHiddenSection = (e) => {
      const link = e.target.closest('a[href="#combos"], a[href="#ram-table"]');
      if (!link) return;
      const targetId = link.getAttribute("href").slice(1);
      const sec = document.getElementById(targetId);
      if (sec && sec.hidden) {
        e.preventDefault();
        goToStep(state.step === "lock" ? "lock" : "select", true);
        showToast(state.step === "lock" ? "Follow on Instagram to unlock both sensi!" : "Pick your phone and tap Generate first!");
      }
    };
    document.addEventListener("click", guardHiddenSection);

    const tabs = document.querySelectorAll(".app-tab");
    if (tabs.length) {
      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          tabs.forEach((t) => t.classList.toggle("active", t === tab));
        });
      });

      const sectionIds = ["generator", "combos", "phones", "ram-table", "saved"];
      const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
      if ("IntersectionObserver" in window && sections.length) {
        const obs = new IntersectionObserver(
          (entries) => {
            const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
            if (!visible.length) return;
            const id = visible[0].target.id;
            tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === id));
          },
          { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
        );
        sections.forEach((sec) => obs.observe(sec));
      }
    }
  }

  function initVipGates() {
    const actionBtn = document.getElementById("vipGateActionBtn");
    const unlockBtn = document.getElementById("vipGateUnlockBtn");
    if (!actionBtn || !unlockBtn) return;

    actionBtn.addEventListener("click", () => {
      if (gateCountdownState.ready || gateCountdownState.timer || isTierUnlocked()) return;
      gateCountdownState.left = IG_GATE.waitSeconds;
      syncVipOverlay();

      gateCountdownState.timer = setInterval(() => {
        gateCountdownState.left -= 1;
        if (gateCountdownState.left <= 0) {
          clearInterval(gateCountdownState.timer);
          gateCountdownState.timer = null;
          gateCountdownState.ready = true;
        }
        syncVipOverlay();
      }, 1000);
    });

    unlockBtn.addEventListener("click", () => {
      if (!gateCountdownState.ready) return;
      setTierUnlocked(true);
      renderAll();
      goToStep("results", true);
      showToast("Unlocked! Master Sensi & Pro Sensi ready.");
    });
  }

  function initIntroSplash() {
    const splash = document.getElementById("introSplash");
    const video = document.getElementById("introVideo");
    const skipBtn = document.getElementById("introSkipBtn");
    const soundBtn = document.getElementById("introSoundBtn");
    const replayBtn = document.getElementById("replayIntroBtn");
    if (!splash || !video) return;

    const INTRO_SEEN_KEY = "ishoweditz_intro_seen_v1";
    let fallbackTimer = null;

    function hideSplash() {
      clearTimeout(fallbackTimer);
      splash.classList.add("is-hidden");
      try {
        video.pause();
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch { /* ignore */ }
    }

    function playSplash(forceUnmute = false) {
      clearTimeout(fallbackTimer);
      splash.classList.remove("is-hidden");
      video.currentTime = 0;
      if (forceUnmute) {
        video.muted = false;
        if (soundBtn) soundBtn.textContent = "🔊 Sound On";
      } else {
        video.muted = true;
        if (soundBtn) soundBtn.textContent = "🔇 Sound Off";
      }
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // If unmuted replay blocked, retry muted
          video.muted = true;
          if (soundBtn) soundBtn.textContent = "🔇 Sound Off";
          video.play().catch(hideSplash);
        });
      }
      // Safety fallback so a visitor is never stuck
      fallbackTimer = setTimeout(hideSplash, 8500);
    }

    // Play once per browser session (so normal reloads/switches stay snappy)
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch { /* ignore */ }

    if (alreadySeen) {
      splash.classList.add("is-hidden");
      video.pause();
    } else {
      playSplash(false);
    }

    video.addEventListener("ended", hideSplash);
    video.addEventListener("error", hideSplash);
    if (skipBtn) skipBtn.addEventListener("click", hideSplash);
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        soundBtn.textContent = video.muted ? "🔇 Sound Off" : "🔊 Sound On";
        if (video.paused) video.play().catch(() => {});
      });
    }
    if (replayBtn) {
      replayBtn.addEventListener("click", () => playSplash(true));
    }
  }

  function init() {
    el.statPhoneCount.textContent = `${window.ALL_PHONES.length}+`;
    el.statBrandCount.textContent = `${Object.keys(window.BRAND_GROUPS).length}`;
    if (el.heroPhoneCount) el.heroPhoneCount.textContent = `${window.ALL_PHONES.length}`;
    if (el.heroBrandCount) el.heroBrandCount.textContent = `${Object.keys(window.BRAND_GROUPS).length}`;

    initIntroSplash();
    loadFromUrlParams();
    if (!["master", "pro"].includes(state.activeRange)) state.activeRange = "master";
    populateBrands();
    populateModels(state.brand);
    syncModeUI();

    el.playstyleSelect.value = state.playstyle;
    el.fingerSelect.value = String(state.fingers);
    document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.game === state.game));

    bindEvents();
    initVipGates();
    renderPopularPhones();
    renderDirectory();
    renderSaved();
    renderAll();
    goToStep("select", false);
    initPwaAndAppNav();
  }

  init();
})();
