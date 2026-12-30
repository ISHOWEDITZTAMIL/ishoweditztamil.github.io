// ishoweditz sensi Calculation Engine
// Pure client-side math using the modern Free Fire 0-200 sensitivity scale.
// Produces dedicated Short Range, Mid Range, and Long Range sensitivity combos.

(function () {
  const clamp = (n, min = 60, max = 200) => Math.max(min, Math.min(max, Math.round(n)));

  const TIER_BASE = {
    budget:   { general: 142, redDot: 140, scope2x: 132, scope4x: 118, sniper: 100, freeLook: 128 },
    mid:      { general: 154, redDot: 151, scope2x: 142, scope4x: 128, sniper: 108, freeLook: 139 },
    upper:    { general: 160, redDot: 156, scope2x: 147, scope4x: 133, sniper: 112, freeLook: 144 },
    flagship: { general: 164, redDot: 160, scope2x: 151, scope4x: 137, sniper: 116, freeLook: 148 },
    gaming:   { general: 167, redDot: 163, scope2x: 154, scope4x: 140, sniper: 119, freeLook: 151 }
  };

  // Range combo offsets (the core Short / Mid / Long combo system)
  const RANGE_PROFILES = {
    short: {
      id: "short",
      label: "Short Range",
      shortLabel: "Short",
      tag: "Close Combat · 0–15 m",
      summary: "Built for fast 180° flicks, aggressive jump-shots, and snappy upward drags in close-quarters fights.",
      weapons: ["M1887", "M1014", "MP40", "UMP", "MAG-7"],
      technique: "Fast straight-up or short J-drag from chest height immediately after the opponent locks movement.",
      hudTip: "Keep the fire button slightly lower on the thumb arc so you have maximum upward drag room.",
      deltas: { general: 16, redDot: 15, scope2x: 4, scope4x: -6, sniper: -8, freeLook: 13 },
      fireBtnDelta: -6, // smaller button = snappier drag speed
      dpiDelta: 80
    },
    mid: {
      id: "mid",
      label: "Mid Range",
      shortLabel: "Mid",
      tag: "Versatile AR · 15–45 m",
      summary: "Balanced control for consistent head-locks with assault rifles and fast switches between hip-fire and Red Dot / 2x.",
      weapons: ["SCAR", "M4A1", "AK47", "Groza", "XM8", "MP5"],
      technique: "Smooth medium-arc drag: pull steadily upward for 30–40% of thumb height, then tap-reset on recoil bloom.",
      hudTip: "Place crouch/gloo wall buttons near your left thumb for rapid peek-and-cover mid-range trades.",
      deltas: { general: 2, redDot: 3, scope2x: 10, scope4x: 3, sniper: 0, freeLook: 2 },
      fireBtnDelta: 0,
      dpiDelta: 20
    },
    long: {
      id: "long",
      label: "Long Range",
      shortLabel: "Long",
      tag: "Precision & Sniper · 45 m+",
      summary: "Steadier 4x and Sniper scope values that prevent crosshair overshoot during micro-adjustments and tap-shots.",
      weapons: ["AWM", "M82B", "AC80", "SVD", "SKS", "Woodpecker"],
      technique: "Slow micro-drag and deliberate quick-scope swap; pause half a beat before flicking on moving targets.",
      hudTip: "Raise your scope button transparency only after muscle memory locks, and widen fire button for stable taps.",
      deltas: { general: -13, redDot: -9, scope2x: -4, scope4x: 11, sniper: 14, freeLook: -8 },
      fireBtnDelta: 7, // slightly larger for crisp tap accuracy
      dpiDelta: -40
    },
    master: {
      id: "master",
      label: "Master Sensi",
      shortLabel: "Master",
      tag: "YouTube Exclusive · Tournament Drag",
      summary: "Aggressive high-ceiling Master sensitivity tuned for lightning one-tap headshots, fast gloo walls, and instant 360° flicks.",
      weapons: ["M1887", "Desert Eagle", "MP40", "Woodpecker", "AC80"],
      technique: "Master J-drag: lock crosshair slightly left/right of the chest, whip down 10%, then snap upward rapidly into the head.",
      hudTip: "Pair with a tight 39–44% fire button placed low-right, disable shadows, and warm up 5 min in Training Ground.",
      deltas: { general: 20, redDot: 19, scope2x: 14, scope4x: 9, sniper: 7, freeLook: 18 },
      fireBtnDelta: -7,
      dpiDelta: 90
    },
    pro: {
      id: "pro",
      label: "Pro Sensi",
      shortLabel: "Pro",
      tag: "Instagram Exclusive · Zero-Overshoot Esports",
      summary: "Balanced esports Pro configuration crafted for laser head-locks across close, mid, and long fights with zero wobble.",
      weapons: ["UMP", "MP40", "SCAR", "Groza", "M82B", "AWM"],
      technique: "Controlled vertical ramp: steady 45° drag matching enemy strafe speed so bullets glue cleanly at head level.",
      hudTip: "Use a comfortable 44–49% fire button and keep consistent finger grip / dry screen powder for repeatable aim.",
      deltas: { general: 11, redDot: 13, scope2x: 12, scope4x: 11, sniper: 12, freeLook: 10 },
      fireBtnDelta: -3,
      dpiDelta: 50
    }
  };

  const PLAYSTYLE_MODS = {
    balanced: { label: "Balanced",        general: 0,  redDot: 0,  scope2x: 0,  scope4x: 0,  sniper: 0,  freeLook: 0 },
    headshot: { label: "One-Tap Headshot",general: 8,  redDot: 10, scope2x: 6,  scope4x: 3,  sniper: 0,  freeLook: 4 },
    rush:     { label: "Fast Rush / Drag",general: 11, redDot: 8,  scope2x: 3,  scope4x: -2, sniper: -5, freeLook: 10 },
    spray:    { label: "Spray Control",   general: -6, redDot: -4, scope2x: -8, scope4x: -10,sniper: -6, freeLook: -4 },
    sniper:   { label: "Sniper Precision",general: -8, redDot: -5, scope2x: -6, scope4x: 8,  sniper: 14, freeLook: -4 }
  };

  const FINGER_MODS = {
    2: { label: "2 Finger (Thumb)", general: 0,  redDot: 0,  scope2x: 0,  scope4x: 0,  sniper: 0,  freeLook: 0,  btnBase: 50 },
    3: { label: "3 Finger Claw",    general: 5,  redDot: 4,  scope2x: 3,  scope4x: 2,  sniper: 2,  freeLook: 6,  btnBase: 46 },
    4: { label: "4 Finger Claw",    general: 9,  redDot: 7,  scope2x: 5,  scope4x: 3,  sniper: 3,  freeLook: 10, btnBase: 43 }
  };

  function getRamOffset(ram) {
    if (ram <= 2) return -14;
    if (ram === 3) return -10;
    if (ram === 4) return -5;
    if (ram === 6) return 0;
    if (ram === 8) return 4;
    if (ram === 12) return 7;
    if (ram === 16) return 9;
    return 11; // 24 GB
  }

  function getStorageMeta(storageGb, ram) {
    if (storageGb <= 32) {
      return {
        offset: -4,
        tier: "Tight Cache",
        advice: "32 GB fills quickly—keep at least 5 GB free and clear shader cache weekly to prevent drag stutters."
      };
    }
    if (storageGb === 64) {
      return {
        offset: -2,
        tier: "Basic Headroom",
        advice: "Keep 10+ GB free storage and disable HD texture downloads if aiming feels choppy in rank matches."
      };
    }
    if (storageGb === 128) {
      return {
        offset: 0,
        tier: "Balanced",
        advice: "128 GB offers smooth caching for Free Fire / MAX assets when under ~80% storage usage."
      };
    }
    if (storageGb === 256) {
      return {
        offset: 2,
        tier: "Fast UFS Headroom",
        advice: "256 GB models typically pair faster flash storage—ideal for consistent frame pacing and fast asset loads."
      };
    }
    if (storageGb === 512) {
      return {
        offset: 3,
        tier: "Pro Headroom",
        advice: "Plenty of room for high-res packs, screen recording, and zero thermal cache throttling."
      };
    }
    return {
      offset: 4,
      tier: "Ultra Headroom",
      advice: "1 TB flagship storage keeps background loading and high-FPS recording rock solid."
    };
  }

  function getHzOffset(hz) {
    if (hz <= 60) return -4;
    if (hz <= 90) return 0;
    if (hz <= 120) return 4;
    if (hz <= 144) return 6;
    return 8; // 165 / 185 Hz
  }

  function getScreenOffset(screenInches) {
    if (screenInches <= 5.8) return 5;
    if (screenInches <= 6.3) return 2;
    if (screenInches <= 6.85) return 0;
    if (screenInches <= 8.5) return -5;
    return -9; // large tablet
  }

  function getGraphicsPreset(tier, ram, storageGb, hz) {
    if (ram <= 3 || storageGb <= 32) {
      return { graphics: "Smooth", fps: "Normal", shadow: "Off", note: "Prioritize steady FPS over visuals for predictable drag response." };
    }
    if (ram === 4 || (tier === "budget" && storageGb <= 64)) {
      return { graphics: "Smooth / Standard", fps: "High", shadow: "Off", note: "Smooth graphics with High FPS avoids frame-drop overshoot." };
    }
    if (tier === "budget" || ram === 6) {
      return { graphics: "Standard", fps: "High", shadow: "Off", note: "Great balance of enemy visibility and zero touch delay." };
    }
    if (tier === "gaming" || tier === "flagship" || ram >= 12) {
      return {
        graphics: "Ultra",
        fps: hz >= 120 ? "High (Max Refresh)" : "High",
        shadow: "Off (Competitive)",
        note: "Disable shadows even on flagships for clearer enemy contrast and cooler thermals."
      };
    }
    return { graphics: "Standard / Ultra", fps: "High", shadow: "Off", note: "Keep FPS locked high during scrims and classic rank pushes." };
  }

  function getRecommendedDpi(phone, ram, rangeDelta) {
    const isApple = phone.brand === "Apple";
    if (isApple) {
      return {
        value: "Default (iOS)",
        note: "iPhones don't expose Android DPI. Instead tune Settings → Accessibility → Touch → Tracking/Cursor speed to Comfortable."
      };
    }
    let baseDpi = 411;
    if (phone.tier === "budget") baseDpi = 460;
    else if (phone.tier === "mid") baseDpi = 500;
    else if (phone.tier === "upper") baseDpi = 540;
    else if (phone.tier === "flagship") baseDpi = 580;
    else baseDpi = 600;

    if (ram <= 4) baseDpi -= 40;
    if (phone.screen >= 8.0) baseDpi = Math.max(420, baseDpi - 90);

    const safeDpi = Math.max(380, Math.min(720, Math.round((baseDpi + rangeDelta) / 10) * 10));
    return {
      value: `${safeDpi}`,
      note: `Optional Android Developer DPI (test safely—default ${phone.screen >= 8 ? "tablet" : "stock"} DPI works fine too). Never exceed what keeps UI readable.`
    };
  }

  function calculateRangeProfile(params, rangeKey) {
    const { phone, ram, storage, game, playstyle, fingers, tuneOffset = 0 } = params;
    const base = TIER_BASE[phone.tier] || TIER_BASE.mid;
    const range = RANGE_PROFILES[rangeKey];
    const style = PLAYSTYLE_MODS[playstyle] || PLAYSTYLE_MODS.balanced;
    const finger = FINGER_MODS[fingers] || FINGER_MODS[2];
    const ramOff = getRamOffset(ram);
    const storageMeta = getStorageMeta(storage, ram);
    const hzOff = getHzOffset(phone.hz);
    const screenOff = getScreenOffset(phone.screen);
    // Free Fire MAX has slightly heavier feel; subtle +2 on General/Red Dot for crispness
    const maxOff = game === "ffmax" ? 2 : 0;

    const totalBase = ramOff + storageMeta.offset + hzOff + screenOff + tuneOffset;

    const values = {
      general:  clamp(base.general  + range.deltas.general  + style.general  + finger.general  + totalBase + maxOff),
      redDot:   clamp(base.redDot   + range.deltas.redDot   + style.redDot   + finger.redDot   + totalBase + maxOff),
      scope2x:  clamp(base.scope2x  + range.deltas.scope2x  + style.scope2x  + finger.scope2x  + Math.round(totalBase * 0.85)),
      scope4x:  clamp(base.scope4x  + range.deltas.scope4x  + style.scope4x  + finger.scope4x  + Math.round(totalBase * 0.72)),
      sniper:   clamp(base.sniper   + range.deltas.sniper   + style.sniper   + finger.sniper   + Math.round(totalBase * 0.6)),
      freeLook: clamp(base.freeLook + range.deltas.freeLook + style.freeLook + finger.freeLook + Math.round(totalBase * 0.8))
    };

    const fireBtnBase = finger.btnBase + (phone.screen >= 6.8 ? 3 : phone.screen <= 6.0 ? -3 : 0);
    const fireButton = Math.max(36, Math.min(62, Math.round(fireBtnBase + range.fireBtnDelta)));
    const dpi = getRecommendedDpi(phone, ram, range.dpiDelta);
    const graphics = getGraphicsPreset(phone.tier, ram, storage, phone.hz);

    return {
      key: rangeKey,
      ...range,
      values,
      fireButton: `${fireButton}%`,
      dpi,
      graphics,
      storageMeta
    };
  }

  function calculateAllCombos(params) {
    return {
      short: calculateRangeProfile(params, "short"),
      mid: calculateRangeProfile(params, "mid"),
      long: calculateRangeProfile(params, "long"),
      master: calculateRangeProfile(params, "master"),
      pro: calculateRangeProfile(params, "pro"),
      meta: {
        storageMeta: getStorageMeta(params.storage, params.ram),
        graphics: getGraphicsPreset(params.phone.tier, params.ram, params.storage, params.phone.hz),
        playstyleLabel: (PLAYSTYLE_MODS[params.playstyle] || PLAYSTYLE_MODS.balanced).label,
        fingerLabel: (FINGER_MODS[params.fingers] || FINGER_MODS[2]).label,
        gameLabel: params.game === "ffmax" ? "Free Fire MAX" : "Free Fire"
      }
    };
  }

  function formatComboText(phoneName, ram, storage, meta, combo) {
    const storageStr = window.formatStorage(storage);
    return [
      `ishoweditz sensi · ${combo.label.toUpperCase()} COMBO`,
      `Device: ${phoneName} (${ram} GB RAM / ${storageStr})`,
      `Game: ${meta.gameLabel} | Style: ${meta.playstyleLabel} | ${meta.fingerLabel}`,
      `────────────────────`,
      `General:      ${combo.values.general}`,
      `Red Dot:      ${combo.values.redDot}`,
      `2x Scope:     ${combo.values.scope2x}`,
      `4x Scope:     ${combo.values.scope4x}`,
      `Sniper Scope: ${combo.values.sniper}`,
      `Free Look:    ${combo.values.freeLook}`,
      `────────────────────`,
      `Fire Button:  ${combo.fireButton}`,
      `DPI Tip:      ${combo.dpi.value}`,
      `Graphics:     ${combo.graphics.graphics} / ${combo.graphics.fps} FPS`,
      `Best Weapons: ${combo.weapons.join(", ")}`
    ].join("\n");
  }

  function formatAllCombosText(phoneName, ram, storage, all) {
    const storageStr = window.formatStorage(storage);
    const line = (label, v) =>
      `${label.padEnd(13)} ${String(v.values.general).padStart(3)} | ${String(v.values.redDot).padStart(3)} | ${String(v.values.scope2x).padStart(3)} | ${String(v.values.scope4x).padStart(3)} | ${String(v.values.sniper).padStart(3)} | ${String(v.values.freeLook).padStart(3)} | Btn ${v.fireButton}`;
    return [
      `ishoweditz sensi · ALL-RANGE SENSITIVITY PACK`,
      `Device: ${phoneName} (${ram} GB RAM / ${storageStr})`,
      `Game: ${all.meta.gameLabel} | Style: ${all.meta.playstyleLabel} | ${all.meta.fingerLabel}`,
      `──────────────────────────────────────────────`,
      `Combo         GEN | DOT |  2X |  4X | SNP | FLK | Fire`,
      line("Short Range", all.short),
      line("Mid Range", all.mid),
      line("Long Range", all.long),
      `──────────────────────────────────────────────`,
      `Graphics: ${all.meta.graphics.graphics} / ${all.meta.graphics.fps} FPS`,
      `Short Weapons: ${all.short.weapons.join(", ")}`,
      `Mid Weapons:   ${all.mid.weapons.join(", ")}`,
      `Long Weapons:  ${all.long.weapons.join(", ")}`
    ].join("\n");
  }

  window.SensiEngine = {
    RANGE_PROFILES,
    PLAYSTYLE_MODS,
    FINGER_MODS,
    calculateAllCombos,
    calculateRangeProfile,
    formatComboText,
    formatAllCombosText
  };
})();
