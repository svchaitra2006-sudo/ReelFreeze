(() => {
  if (window.__RF_LOADED__) return;
  window.__RF_LOADED__ = true;
  const CONFESSION = "I admit I have zero self-control and I am begging for 3 more reels";
  const REALITY = ["made Maggi and ate it hot", "finished a 15-min revision sprint", "drank water and rested your eyes", "replied to friends you left on seen", "sketched a new project idea"];

  let state = RFShared.DEFAULT_STATE();
  let root, pillEl, toastEl, overlayEl, toastTimer, countdownTimer = null, pollId = null;
  let previewMode = null, ready = false, loadingState = false, pendingReload = false;
  let seenKeys = new Set(), seenVideos = new WeakSet(), mutedByRF = new WeakSet();
  let lastReelKey = null, lastReelEnterAt = 0, fastSkipStreak = 0;
  let lastVideoTime = new WeakMap(), loopCounts = new WeakMap();

  const isContextAlive = () => Boolean(typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id);

  function resetSeenTracking() {
    seenKeys.clear();
    seenVideos = new WeakSet();
    lastReelKey = null;
    lastReelEnterAt = 0;
    fastSkipStreak = 0;
    lastVideoTime = new WeakMap();
    loopCounts = new WeakMap();
  }

  function applyIncomingState(next) {
    const limitOrModeChanged =
      next.dailyLimit !== state.dailyLimit ||
      next.tempLimit !== state.tempLimit ||
      next.bonusReels !== state.bonusReels ||
      next.studyMode !== state.studyMode ||
      next.enabled !== state.enabled;
    if (next.todayDate !== state.todayDate || (next.todayCount === 0 && state.todayCount > 0)) {
      resetSeenTracking();
      previewMode = null;
    } else if (limitOrModeChanged) {
      previewMode = null;
    }
    state = next;
  }

  const isReelsPath = () => /^\/reels?(\/|$)/.test(location.pathname);
  const isDirectPath = () => /^\/direct(\/|$)/.test(location.pathname);
  const isCurfew = () => state.nightCurfew && RFShared.isCurfewTime();
  const isFrozen = () => {
    if (!state.enabled) return false;
    if (previewMode === "freeze") return true;
    if (previewMode === "party" || isDirectPath() || !isReelsPath()) return false;
    return state.setupComplete && (state.studyMode || state.todayCount >= RFShared.getEffectiveLimit(state));
  };

  function ensureRoot() {
    if (!document.body) return false;
    if (!root) { root = document.createElement("div"); root.id = "rf-root"; document.body.appendChild(root); }
    return true;
  }

  function applyGrayscale() {
    if (!document.body) return;
    if (!state.enabled || previewMode === "party" || !state.grayscaleEnabled || isDirectPath() || !isReelsPath() || !state.setupComplete) {
      document.body.classList.remove("rf-gray-on");
      document.body.style.removeProperty("--rf-filter");
      return;
    }
    const eff = RFShared.getEffectiveLimit(state);
    const ratio = state.studyMode || eff <= 0 ? 1 : state.todayCount / eff;
    const f = ratio >= 1 ? "grayscale(100%) brightness(0.6)" : ratio >= 0.7 ? "grayscale(75%) brightness(0.9)" : ratio >= 0.4 ? "grayscale(35%)" : "none";
    document.body.style.setProperty("--rf-filter", f);
    document.body.classList.toggle("rf-gray-on", f !== "none");
  }

  function nextRoast() {
    const base = isCurfew()
      ? RFAvatars.CURFEW_ROASTS.concat(state.customRoasts, RFAvatars.DEFAULT_ROASTS)
      : state.customRoasts.concat(RFAvatars.DEFAULT_ROASTS);
    const pool = base.length ? base : RFAvatars.DEFAULT_ROASTS;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === state.lastRoastIdx) idx = (idx + 1) % pool.length;
    state.lastRoastIdx = idx;
    if (isContextAlive()) {
      try { chrome.storage.local.set({ lastRoastIdx: idx }); } catch (_) {}
    }
    return pool[idx];
  }

  function showToast(tag, msg) {
    if (!ensureRoot()) return;
    if (toastEl) toastEl.remove();
    toastEl = document.createElement("div");
    toastEl.className = "rf-toast";
    toastEl.innerHTML = `<div class="rf-mini-sm">${RFAvatars.getAvatarSvg(state.avatar, "sweat", state.streak, isCurfew())}</div><div><div class="rf-toast-tag"></div><div class="rf-toast-msg"></div></div>`;
    toastEl.querySelector(".rf-toast-tag").textContent = tag;
    toastEl.querySelector(".rf-toast-msg").textContent = msg;
    root.appendChild(toastEl);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (toastEl) { toastEl.remove(); toastEl = null; } }, 4800);
  }

  const pauseVideos = () => document.querySelectorAll("video").forEach((v) => {
    try { if (!v.muted) { mutedByRF.add(v); v.muted = true; } v.pause(); } catch (_) {}
  });
  const unmuteVideos = () => document.querySelectorAll("video").forEach((v) => {
    try { if (mutedByRF.has(v)) { v.muted = false; mutedByRF.delete(v); } } catch (_) {}
  });

  function clearOverlay() {
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (overlayEl) { overlayEl.remove(); overlayEl = null; }
  }

  function teardownOrphan() {
    if (pollId) { clearInterval(pollId); pollId = null; }
    clearOverlay();
    if (toastEl) { toastEl.remove(); toastEl = null; clearTimeout(toastTimer); }
    if (pillEl) { pillEl.remove(); pillEl = null; }
    if (document.body) {
      document.body.classList.remove("rf-gray-on");
      document.body.style.removeProperty("--rf-filter");
    }
    unmuteVideos();
  }

  function renderPill() {
    if (!ensureRoot()) return;
    if (!state.setupComplete || (!isReelsPath() && !isDirectPath() && !previewMode)) {
      if (pillEl) { pillEl.remove(); pillEl = null; }
      return;
    }
    const eff = RFShared.getEffectiveLimit(state);
    const ratio = state.studyMode || eff <= 0 ? 1 : state.todayCount / eff;
    const mood = isFrozen() ? "frozen" : ratio >= 0.5 ? "sweat" : "happy";
    const sub = isDirectPath() ? "DMs Rescue OK" : state.studyMode ? "Study Focus ON" : `Streak ${state.streak}d | Resets 12 AM${isCurfew() ? " | Curfew" : ""}`;
    if (!pillEl) { pillEl = document.createElement("div"); pillEl.className = "rf-pill"; root.appendChild(pillEl); }
    const canParty = !state.studyMode && state.todayCount <= RFShared.getBaseLimit(state);
    pillEl.innerHTML = `<div class="rf-mini-sm">${RFAvatars.getAvatarSvg(state.avatar, mood, state.streak, isCurfew())}</div><div><div class="rf-pill-count">${state.studyMode ? "STUDY LOCK" : `${state.todayCount} / ${eff} Reels`}</div><div class="rf-pill-sub">${sub}</div></div><button class="rf-pill-btn" id="rf-pill-act" type="button">${canParty ? "Party" : "Lock"}</button>`;
    pillEl.querySelector("#rf-pill-act").addEventListener("click", () => {
      previewMode = canParty ? "party" : "freeze";
      syncUI();
    });
  }

  function renderSetup() {
    if (!ensureRoot()) return;
    clearOverlay();
    let pick = state.avatar || "girl";
    overlayEl = document.createElement("div"); overlayEl.className = "rf-overlay rf-setup"; overlayEl.dataset.mode = "setup";
    const opts = [["girl", "Girl"], ["boy", "Boy"], ["cat", "Cat"], ["student", "Student"]];
    overlayEl.innerHTML = `<div class="rf-card"><div class="rf-title">Welcome to ReelFreeze</div><div class="rf-desc">Choose your miniature and daily Reel limit. Your count resets daily at 12:00 AM local time.</div><div class="rf-grid-4">${opts.map(([k, l]) => `<button class="rf-pick ${pick === k ? "active" : ""}" data-av="${k}" type="button"><div style="width:58px;height:58px;">${RFAvatars.getAvatarSvg(k, "happy", 0, false)}</div>${l}</button>`).join("")}</div><input class="rf-input" id="rf-s-limit" type="number" min="1" max="100" value="${state.dailyLimit}" placeholder="Daily Reel limit" /><button class="rf-btn rf-btn-pink" id="rf-s-save" type="button">Start Tracking</button></div>`;
    root.appendChild(overlayEl);
    overlayEl.querySelectorAll(".rf-pick").forEach((b) => b.addEventListener("click", () => {
      pick = b.dataset.av;
      overlayEl.querySelectorAll(".rf-pick").forEach((x) => x.classList.toggle("active", x === b));
    }));
    overlayEl.querySelector("#rf-s-save").addEventListener("click", async () => {
      if (!isContextAlive()) { teardownOrphan(); return; }
      const limit = Math.max(1, Math.min(100, parseInt(overlayEl.querySelector("#rf-s-limit").value, 10) || 10));
      state.setupComplete = true; state.enabled = true; state.avatar = pick; state.dailyLimit = limit; state.tempLimit = null;
      await chrome.storage.local.set({ setupComplete: true, enabled: true, avatar: pick, dailyLimit: limit, tempLimit: null });
      clearOverlay(); syncUI();
    });
  }

  function renderFreeze() {
    if (!ensureRoot()) return;
    clearOverlay(); pauseVideos();
    RFAvatars.playSound("whistle", state.soundEnabled);
    const eff = RFShared.getEffectiveLimit(state);
    const mins = Math.max(1, Math.round(state.todayCount * 0.75));
    const alt = REALITY[Math.floor(Math.random() * REALITY.length)];
    const freezeMsg = state.studyMode
      ? "Study Focus is active. Uncheck it in the toolbar popup to unlock Reels."
      : (state.todayCount > 0 && state.todayCount % 10 === 0)
      ? nextRoast()
      : "Daily limit reached. Your count resets automatically at 12:00 AM.";
    overlayEl = document.createElement("div"); overlayEl.className = "rf-overlay rf-freeze"; overlayEl.dataset.mode = "freeze";
    overlayEl.innerHTML = `<div class="rf-card">
      <div class="rf-badge rf-badge-red">${state.studyMode ? "STUDY FOCUS LOCK" : isCurfew() ? "CURFEW FREEZE" : "LIMIT REACHED"}</div>
      <div class="rf-hero">${RFAvatars.getAvatarSvg(state.avatar, "frozen", state.streak, isCurfew())}</div>
      <div class="rf-title">Reels Frozen!</div>
      <div class="rf-desc" id="rf-freeze-roast"></div>
      <div class="rf-stat"><strong>${state.todayCount} / ${eff} Reels</strong> (~${mins} min).<br/>In that time, you could have ${alt}.</div>
      <div class="rf-actions">
        <button class="rf-btn rf-btn-blue" id="rf-dm-pass" type="button">Open DMs Only</button>
        <button class="rf-btn rf-btn-green" id="rf-go-home" type="button">Leave Reels</button>
        <button class="rf-btn rf-btn-pink" id="rf-shame-card" type="button">Download Shame Card</button>
        ${!state.studyMode && previewMode !== "freeze" ? '<button class="rf-btn rf-btn-dark" id="rf-ap-toggle" type="button">Emergency +3 Reels (Apology Lock)</button>' : ""}
        ${previewMode === "freeze" ? '<button class="rf-btn rf-btn-dark" id="rf-exit-prev" type="button">Close Preview (Esc)</button>' : ""}
      </div>
      <div class="rf-note">${state.studyMode ? "Study Focus is ON. Uncheck it in the popup to unlock Reels." : "Resets daily at 12:00 AM local time."}</div>
      <div class="rf-apology" id="rf-ap-box" style="display:none;">
        <div class="rf-quote" id="rf-ap-quote"></div>
        <input class="rf-input" id="rf-ap-in" type="text" autocomplete="off" spellcheck="false" placeholder="Type the confession word-for-word (no paste)" />
        <div class="rf-note" id="rf-ap-stat">0 / ${CONFESSION.length} chars</div>
        <button class="rf-btn rf-btn-pink" id="rf-ap-go" type="button" disabled style="margin-top:6px;">Unlock +3 Reels</button>
      </div>
    </div>`;
    root.appendChild(overlayEl);
    overlayEl.querySelector("#rf-freeze-roast").textContent = freezeMsg;
    overlayEl.querySelector("#rf-ap-quote").textContent = `Type: "${CONFESSION}"`;
    overlayEl.querySelector("#rf-dm-pass").addEventListener("click", () => { previewMode = null; unmuteVideos(); location.href = "https://www.instagram.com/direct/inbox/"; });
    overlayEl.querySelector("#rf-go-home").addEventListener("click", () => { previewMode = null; unmuteVideos(); location.href = "https://www.instagram.com/"; });
    overlayEl.querySelector("#rf-shame-card").addEventListener("click", () => RFAvatars.downloadShareCard({ mode: "shame", avatar: state.avatar, count: state.todayCount, limit: eff, streak: state.streak, dateStr: state.todayDate }));
    const exitPrev = overlayEl.querySelector("#rf-exit-prev");
    if (exitPrev) exitPrev.addEventListener("click", () => { previewMode = null; clearOverlay(); unmuteVideos(); syncUI(); });
    const apToggle = overlayEl.querySelector("#rf-ap-toggle");
    if (apToggle) {
      const apBox = overlayEl.querySelector("#rf-ap-box"), apIn = overlayEl.querySelector("#rf-ap-in"), apStat = overlayEl.querySelector("#rf-ap-stat"), apGo = overlayEl.querySelector("#rf-ap-go"), apQuote = overlayEl.querySelector("#rf-ap-quote");
      apToggle.addEventListener("click", () => { apBox.style.display = apBox.style.display === "none" ? "block" : "none"; });
      apQuote.addEventListener("copy", (e) => e.preventDefault());
      ["paste", "drop"].forEach((ev) => apIn.addEventListener(ev, (e) => e.preventDefault()));
      apIn.addEventListener("input", () => {
        const val = apIn.value.trim();
        const ok = val === CONFESSION;
        apStat.textContent = ok ? "Exact match! Ready for 10s countdown." : `${val.length} / ${CONFESSION.length} chars (exact match required)`;
        apGo.disabled = !ok || Boolean(countdownTimer);
      });
      apGo.addEventListener("click", () => {
        if (countdownTimer) return;
        let left = 10; apGo.disabled = true; apIn.disabled = true;
        apGo.textContent = `Unlocking in ${left}s...`;
        countdownTimer = setInterval(async () => {
          left -= 1;
          if (left > 0) { apGo.textContent = `Unlocking in ${left}s...`; return; }
          clearInterval(countdownTimer); countdownTimer = null;
          if (!isContextAlive()) { teardownOrphan(); return; }
          state.bonusReels = (Number(state.bonusReels) || 0) + 3;
          await chrome.storage.local.set({ bonusReels: state.bonusReels });
          clearOverlay(); unmuteVideos(); syncUI();
        }, 1000);
      });
    }
  }

  function renderParty(info) {
    if (!ensureRoot()) return;
    clearOverlay();
    RFAvatars.playSound("party", state.soundEnabled);
    const normalLimit = Math.max(1, Number(state.tempLimit || state.dailyLimit) || 10);
    const c = info ? info.count : state.todayCount;
    const l = info ? info.limit : (state.studyMode ? normalLimit : Math.max(1, RFShared.getBaseLimit(state)));
    const st = info ? info.streak : state.streak;
    const dStr = info ? info.date : state.todayDate;
    const perk = st >= 7 ? "Disco Dance + Halo unlocked!" : st >= 5 ? "Golden Crown unlocked!" : st >= 3 ? "Cool Sunglasses unlocked!" : "Reach Day 3 streak for Sunglasses!";
    const lead = info ? `Only <strong>${c} / ${l}</strong> Reels watched.` : `Preview: <strong>${c} / ${l}</strong> Reels today.`;
    const colors = ["#fde047", "#34d399", "#38bdf8", "#f472b6", "#fb923c", "#ffffff"];
    let conf = "";
    for (let i = 0; i < 42; i++) conf += `<div class="rf-confetti" style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-duration:${2.3 + Math.random() * 2.4}s;animation-delay:${Math.random() * 1.8}s;"></div>`;
    overlayEl = document.createElement("div"); overlayEl.className = "rf-overlay rf-party"; overlayEl.dataset.mode = "party";
    overlayEl.innerHTML = `${conf}<div class="rf-card">
      <div class="rf-badge rf-badge-gold">STREAK: ${st} DAY${st === 1 ? "" : "S"}</div>
      <div class="rf-hero">${RFAvatars.getAvatarSvg(state.avatar, "dance", st, false)}</div>
      <div class="rf-title">Woohoo! You Did It!</div>
      <div class="rf-desc">${lead} ${perk}</div>
      <div class="rf-actions">
        <button class="rf-btn rf-btn-pink" id="rf-flex-card" type="button">Download Flex Card</button>
        <button class="rf-btn rf-btn-green" id="rf-party-ok" type="button">Yay, Close</button>
      </div>
    </div>`;
    root.appendChild(overlayEl);
    overlayEl.querySelector("#rf-flex-card").addEventListener("click", () => RFAvatars.downloadShareCard({ mode: "win", avatar: state.avatar, count: c, limit: l, streak: st, dateStr: dStr }));
    overlayEl.querySelector("#rf-party-ok").addEventListener("click", async () => {
      previewMode = null;
      if (state.pendingParty && isContextAlive()) {
        state.pendingParty = null;
        await chrome.storage.local.set({ pendingParty: null });
      }
      clearOverlay(); unmuteVideos(); syncUI();
    });
  }

  function syncUI() {
    if (!ready) return;
    if (!state.enabled) {
      previewMode = null;
      applyGrayscale();
      if (toastEl) { toastEl.remove(); toastEl = null; clearTimeout(toastTimer); }
      if (pillEl) { pillEl.remove(); pillEl = null; }
      clearOverlay();
      unmuteVideos();
      return;
    }
    applyGrayscale();
    if (previewMode === "party") { if (!overlayEl || overlayEl.dataset.mode !== "party") renderParty(null); return; }
    if (previewMode === "freeze") { if (!overlayEl || overlayEl.dataset.mode !== "freeze") renderFreeze(); return; }
    renderPill();
    if (!state.setupComplete) { if (!overlayEl || overlayEl.dataset.mode !== "setup") renderSetup(); return; }
    if (isDirectPath()) {
      if (overlayEl) clearOverlay();
      unmuteVideos();
      return;
    }
    if (state.pendingParty) { if (!overlayEl || overlayEl.dataset.mode !== "party") renderParty(state.pendingParty); return; }
    if (isFrozen()) { pauseVideos(); if (!overlayEl || overlayEl.dataset.mode !== "freeze") renderFreeze(); }
    else {
      if (overlayEl) clearOverlay();
      unmuteVideos();
    }
  }

  async function incrementCount(reelKey) {
    if (!isContextAlive()) { teardownOrphan(); return; }
    if (!state.enabled || !state.setupComplete || state.studyMode || state.todayCount >= RFShared.getEffectiveLimit(state)) return;
    const now = Date.now();
    if (lastReelKey !== null && lastReelKey !== reelKey) {
      fastSkipStreak = now - lastReelEnterAt < 2000 ? fastSkipStreak + 1 : 0;
      if (fastSkipStreak >= 3) {
        fastSkipStreak = 0;
        showToast("Quick Heads-Up", "3 fast skips in a row.");
      }
    }
    lastReelKey = reelKey; lastReelEnterAt = now;
    state.todayCount += 1;
    await chrome.storage.local.set({ todayCount: state.todayCount, todayDate: state.todayDate });
    RFAvatars.playSound("pop", state.soundEnabled);
    const eff = RFShared.getEffectiveLimit(state);
    if (state.todayCount >= eff) syncUI();
    else {
      applyGrayscale(); renderPill();
      if (state.todayCount > 0 && state.todayCount % 10 === 0) {
        showToast(isCurfew() ? "Curfew Check (10 Reels)" : "10-Reel Check", nextRoast());
      }
    }
  }

  function checkReelChange() {
    if (!isContextAlive()) { teardownOrphan(); return; }
    if (!ready || !state.setupComplete) return;
    if (state.todayDate !== RFShared.todayKey()) { loadState(); return; }
    if (!state.enabled || !isReelsPath() || isDirectPath() || isFrozen()) { syncUI(); return; }
    const m = location.pathname.match(/^\/reels?\/([^/]+)/);
    if (m && m[1]) {
      if (!seenKeys.has(m[1])) { seenKeys.add(m[1]); incrementCount(m[1]); }
      return;
    }
    const active = Array.from(document.querySelectorAll("video")).find((v) => {
      const r = v.getBoundingClientRect();
      return r.height > 200 && r.top >= -r.height * 0.4 && r.bottom <= window.innerHeight + r.height * 0.4;
    });
    if (active && !seenVideos.has(active)) { seenVideos.add(active); incrementCount(`v-${Math.random()}`); }
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && previewMode) {
      previewMode = null;
      clearOverlay();
      unmuteVideos();
      syncUI();
    }
  });

  document.addEventListener("play", (e) => {
    if (!isContextAlive()) return;
    if (isFrozen() && e.target && e.target.tagName === "VIDEO") {
      try { if (!e.target.muted) { mutedByRF.add(e.target); e.target.muted = true; } e.target.pause(); } catch (_) {}
    }
  }, true);

  document.addEventListener("timeupdate", (e) => {
    if (!isContextAlive() || !ready || !state.enabled || isFrozen() || !isReelsPath() || !e.target || e.target.tagName !== "VIDEO") return;
    const v = e.target, curr = v.currentTime || 0, prev = lastVideoTime.get(v) || 0;
    if (v.duration > 3 && prev > v.duration * 0.7 && curr < 1.5) {
      const loops = (loopCounts.get(v) || 1) + 1;
      loopCounts.set(v, loops);
      if (loops >= 3 && loops % 3 === 0) showToast("Loop Check", `You rewatched this Reel ${loops} times.`);
    }
    lastVideoTime.set(v, curr);
  }, true);

  document.addEventListener("visibilitychange", () => {
    if (isContextAlive() && !document.hidden && ready && state.todayDate !== RFShared.todayKey()) loadState();
  });
  window.addEventListener("focus", () => {
    if (isContextAlive() && ready && state.todayDate !== RFShared.todayKey()) loadState();
  });

  if (window.navigation && typeof window.navigation.addEventListener === "function") {
    window.navigation.addEventListener("currententrychange", () => {
      if (isContextAlive()) setTimeout(checkReelChange, 120);
    });
  }

  chrome.storage.onChanged.addListener(async (_, area) => {
    if (!isContextAlive()) { teardownOrphan(); return; }
    if (area === "local" && ready) {
      applyIncomingState(RFShared.normalizeState(await chrome.storage.local.get(null)));
      syncUI();
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (!isContextAlive()) { teardownOrphan(); return; }
    if (!msg || msg.type !== "RF_ACTION") return;
    if (msg.action === "freeze") {
      if (state.enabled) { previewMode = "freeze"; syncUI(); }
    } else if (msg.action === "party") {
      if (state.enabled) { previewMode = "party"; syncUI(); }
    } else if (msg.action === "refresh") {
      previewMode = null;
      loadState();
    }
  });

  async function loadState() {
    if (!isContextAlive()) { teardownOrphan(); return; }
    if (loadingState) { pendingReload = true; return; }
    loadingState = true;
    try {
      try {
        await new Promise((res) => {
          chrome.runtime.sendMessage({ type: "RF_ROLLOVER" }, () => { void chrome.runtime.lastError; res(); });
        });
      } catch (_) {}
      if (!isContextAlive()) { teardownOrphan(); return; }
      const raw = await chrome.storage.local.get(null);
      const { data, patch, changed } = RFShared.rolloverIfNeeded(raw);
      if (changed) await chrome.storage.local.set(patch);
      applyIncomingState(data);
      ready = true;
      syncUI();
    } finally {
      loadingState = false;
      if (pendingReload) {
        pendingReload = false;
        loadState();
      }
    }
  }

  loadState();
  pollId = setInterval(() => {
    if (!isContextAlive()) { teardownOrphan(); return; }
    checkReelChange();
  }, 700);
})();