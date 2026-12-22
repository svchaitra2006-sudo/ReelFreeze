(() => {
  if (window.__RF_LOADED__) return;
  window.__RF_LOADED__ = true;
  const ROASTS = [
    "Plot twist: none of these Reels are paying your bills.",
    "Another Reel? Your brain just asked for a refund.",
    "Blink twice if the algorithm kidnapped your thumb.",
    "Quick check: did you actually remember the last 3 Reels?",
    "That 'just one more' turned into a whole documentary.",
    "Your future self is watching you scroll and sighing.",
    "Go drink water. Even your phone wants a break.",
    "Do you remember why you opened Instagram? Me neither.",
    "Brake pedals still exist, you know.",
    "One more swipe and you lose bragging rights today!"
  ];
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  let state = { setupComplete: false, gender: "girl", dailyLimit: 10, todayDate: todayKey(), todayCount: 0, lastRoastIdx: -1, pendingParty: null };
  let root, pillEl, toastEl, overlayEl, toastTimer, previewMode = null, ready = false;
  let seenKeys = new Set(), seenVideos = new WeakSet();
  const isReelsPage = () => /^\/reels?(\/|$)/.test(location.pathname);
  const isFrozen = () => previewMode === "freeze" ? true : previewMode === "party" ? false : (state.setupComplete && isReelsPage() && state.todayCount >= state.dailyLimit);
  function ensureRoot() {
    if (!document.body) return false;
    if (!root) { root = document.createElement("div"); root.id = "rf-root"; document.body.appendChild(root); }
    return true;
  }
  function getAvatarSvg(gender, mood) {
    const cls = mood === "dance" ? "rf-dance" : mood === "sweat" ? "rf-sweat" : mood === "frozen" ? "rf-frozen" : "rf-happy";
    const shirt = gender === "boy" ? "#38bdf8" : "#f472b6", hair = gender === "boy" ? "#1e293b" : "#3b2314", skin = "#f8cfb2";
    const head = gender === "boy"
      ? `<circle cx="60" cy="52" r="21" fill="${skin}"/><path d="M38,48 Q42,24 60,26 Q78,24 82,48 L74,39 L65,34 L58,41 L49,34 L42,42 Z" fill="${hair}"/>`
      : `<circle cx="60" cy="49" r="26" fill="${hair}"/><circle cx="60" cy="52" r="21" fill="${skin}"/><path d="M39,47 Q60,26 81,47 Q72,38 60,40 Q48,38 39,47 Z" fill="${hair}"/><path d="M39,28 L52,35 L41,40 Z" fill="#ec4899"/><path d="M62,33 L52,35 L60,25 Z" fill="#ec4899"/>`;
    const mouth = mood === "dance" ? `<path d="M51,60 Q60,71 69,60 Z" fill="#e11d48"/>`
      : mood === "frozen" ? `<ellipse cx="60" cy="63" rx="5" ry="4" fill="#1e293b"/>`
      : mood === "sweat" ? `<path d="M53,63 Q60,58 67,63" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M53,61 Q60,67 67,61" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>`;
    const sweat = mood === "sweat" ? `<path d="M84,38 Q89,47 84,51 Q79,47 84,38 Z" fill="#38bdf8"/>` : "";
    const armL = mood === "dance" ? `<line x1="40" y1="80" x2="20" y2="56" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>` : `<line x1="40" y1="80" x2="26" y2="94" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>`;
    const armR = mood === "dance" ? `<line x1="80" y1="80" x2="100" y2="56" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>` : `<line x1="80" y1="80" x2="94" y2="94" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>`;
    return `<svg class="${cls}" viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">${armL}${armR}<rect x="38" y="72" width="44" height="30" rx="14" fill="${shirt}"/><rect x="46" y="100" width="10" height="14" rx="5" fill="#1e293b"/><rect x="64" y="100" width="10" height="14" rx="5" fill="#1e293b"/>${head}<circle cx="44" cy="59" r="3" fill="#fda4af" opacity="0.7"/><circle cx="76" cy="59" r="3" fill="#fda4af" opacity="0.7"/><circle cx="51" cy="52" r="2.8" fill="#0f172a"/><circle cx="69" cy="52" r="2.8" fill="#0f172a"/>${mouth}${sweat}</svg>`;
  }
  function nextRoast() {
    let idx = Math.floor(Math.random() * ROASTS.length);
    if (idx === state.lastRoastIdx) idx = (idx + 1) % ROASTS.length;
    state.lastRoastIdx = idx;
    chrome.storage.local.set({ lastRoastIdx: idx });
    return ROASTS[idx];
  }
  function showToast(msg) {
    if (!ensureRoot()) return;
    if (toastEl) toastEl.remove();
    toastEl = document.createElement("div");
    toastEl.className = "rf-toast";
    toastEl.innerHTML = `<div class="rf-mini-sm">${getAvatarSvg(state.gender, "sweat")}</div><div><div class="rf-toast-tag">Guilt Check</div><div class="rf-toast-msg">${msg}</div></div>`;
    root.appendChild(toastEl);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (toastEl) { toastEl.remove(); toastEl = null; } }, 4800);
  }
  const pauseVideos = () => document.querySelectorAll("video").forEach((v) => { try { v.pause(); v.muted = true; } catch (_) {} });
  const clearOverlay = () => { if (overlayEl) { overlayEl.remove(); overlayEl = null; } };
  function renderPill() {
    if (!ensureRoot()) return;
    if (!state.setupComplete || !isReelsPage()) { if (pillEl) { pillEl.remove(); pillEl = null; } return; }
    const mood = isFrozen() ? "frozen" : (state.todayCount / Math.max(1, state.dailyLimit)) >= 0.5 ? "sweat" : "happy";
    if (!pillEl) { pillEl = document.createElement("div"); pillEl.className = "rf-pill"; root.appendChild(pillEl); }
    pillEl.innerHTML = `<div class="rf-mini-sm">${getAvatarSvg(state.gender, mood)}</div><div><div class="rf-pill-count">${state.todayCount} / ${state.dailyLimit} Reels</div><div class="rf-pill-sub">${isFrozen() ? "Frozen!" : "Keep it under limit"}</div></div>`;
  }
  function renderSetup() {
    if (!ensureRoot()) return;
    clearOverlay();
    let pick = state.gender === "boy" ? "boy" : "girl";
    overlayEl = document.createElement("div");
    overlayEl.className = "rf-overlay rf-setup";
    overlayEl.innerHTML = `<div class="rf-card"><div class="rf-title">Welcome to ReelFreeze</div><div class="rf-desc">Pick your miniature and daily Reel limit. Everything stays locally in your browser.</div><div class="rf-row"><button class="rf-pick ${pick === "girl" ? "active" : ""}" id="rf-p-girl" type="button"><div style="width:68px;height:68px;">${getAvatarSvg("girl", "happy")}</div>Girl</button><button class="rf-pick ${pick === "boy" ? "active" : ""}" id="rf-p-boy" type="button"><div style="width:68px;height:68px;">${getAvatarSvg("boy", "happy")}</div>Boy</button></div><input class="rf-input" id="rf-s-limit" type="number" min="1" max="100" value="${state.dailyLimit}" placeholder="Daily Reel limit" /><button class="rf-btn rf-btn-pink" id="rf-s-save" type="button">Start Tracking</button></div>`;
    root.appendChild(overlayEl);
    const gBtn = overlayEl.querySelector("#rf-p-girl"), bBtn = overlayEl.querySelector("#rf-p-boy");
    gBtn.addEventListener("click", () => { pick = "girl"; gBtn.classList.add("active"); bBtn.classList.remove("active"); });
    bBtn.addEventListener("click", () => { pick = "boy"; bBtn.classList.add("active"); gBtn.classList.remove("active"); });
    overlayEl.querySelector("#rf-s-save").addEventListener("click", async () => {
      const limit = Math.max(1, Math.min(100, parseInt(overlayEl.querySelector("#rf-s-limit").value, 10) || 10));
      state.setupComplete = true; state.gender = pick; state.dailyLimit = limit;
      await chrome.storage.local.set({ setupComplete: true, gender: pick, dailyLimit: limit });
      clearOverlay(); syncUI();
    });
  }
  function renderFreeze() {
    if (!ensureRoot()) return;
    clearOverlay(); pauseVideos();
    overlayEl = document.createElement("div");
    overlayEl.className = "rf-overlay rf-freeze";
    overlayEl.innerHTML = `<div class="rf-card"><div class="rf-hero">${getAvatarSvg(state.gender, "frozen")}</div><div class="rf-title">Reels Frozen!</div><div class="rf-desc">You hit <strong>${state.todayCount} / ${state.dailyLimit}</strong> Reels today.<br/>${nextRoast()}</div><button class="rf-btn rf-btn-green" id="rf-go-home" type="button">Leave Reels</button>${previewMode === "freeze" ? '<button class="rf-btn rf-btn-dark" id="rf-exit-prev" type="button">Close Preview</button>' : ""}</div>`;
    root.appendChild(overlayEl);
    overlayEl.querySelector("#rf-go-home").addEventListener("click", () => { previewMode = null; location.href = "https://www.instagram.com/"; });
    const prevBtn = overlayEl.querySelector("#rf-exit-prev");
    if (prevBtn) prevBtn.addEventListener("click", () => { previewMode = null; clearOverlay(); syncUI(); });
  }
  function renderParty(info) {
    if (!ensureRoot()) return;
    clearOverlay();
    overlayEl = document.createElement("div");
    overlayEl.className = "rf-overlay rf-party";
    const colors = ["#fde047", "#34d399", "#38bdf8", "#f472b6", "#fb923c", "#ffffff"];
    let confetti = "";
    for (let i = 0; i < 42; i++) {
      confetti += `<div class="rf-confetti" style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-duration:${2.4 + Math.random() * 2.5}s;animation-delay:${Math.random() * 2}s;"></div>`;
    }
    const c = info ? info.prevCount : state.todayCount, l = info ? info.prevLimit : state.dailyLimit;
    overlayEl.innerHTML = `${confetti}<div class="rf-card"><div class="rf-hero">${getAvatarSvg(state.gender, "dance")}</div><div class="rf-title">Woohoo! You Did It!</div><div class="rf-desc">Only <strong>${c} / ${l}</strong> Reels watched. Huge self-control energy!</div><button class="rf-btn rf-btn-green" id="rf-party-ok" type="button">Yay, Close</button></div>`;
    root.appendChild(overlayEl);
    overlayEl.querySelector("#rf-party-ok").addEventListener("click", async () => {
      previewMode = null;
      if (state.pendingParty) { state.pendingParty = null; await chrome.storage.local.set({ pendingParty: null }); }
      clearOverlay(); syncUI();
    });
  }
  function syncUI() {
    if (!ready) return;
    renderPill();
    if (previewMode === "party") return renderParty(null);
    if (previewMode === "freeze") return renderFreeze();
    if (!state.setupComplete) { if (!overlayEl || !overlayEl.classList.contains("rf-setup")) renderSetup(); return; }
    if (state.pendingParty) { if (!overlayEl || !overlayEl.classList.contains("rf-party")) renderParty(state.pendingParty); return; }
    if (isFrozen()) { pauseVideos(); if (!overlayEl || !overlayEl.classList.contains("rf-freeze")) renderFreeze(); }
    else if (overlayEl) clearOverlay();
  }
  async function incrementCount() {
    if (!state.setupComplete || state.todayCount >= state.dailyLimit) return;
    state.todayCount += 1;
    await chrome.storage.local.set({ todayCount: state.todayCount, todayDate: state.todayDate });
    if (state.todayCount >= state.dailyLimit) syncUI();
    else {
      renderPill();
      if (state.todayCount >= Math.max(1, Math.ceil(state.dailyLimit / 2))) showToast(nextRoast());
    }
  }
  function checkReelChange() {
    if (!ready || !state.setupComplete) return;
    if (!isReelsPage() || isFrozen()) { syncUI(); return; }
    const match = location.pathname.match(/^\/reels?\/([^/]+)/);
    if (match && match[1]) {
      if (!seenKeys.has(match[1])) { seenKeys.add(match[1]); incrementCount(); }
      return;
    }
    const active = Array.from(document.querySelectorAll("video")).find((v) => {
      const r = v.getBoundingClientRect();
      return r.height > 200 && r.top >= -r.height * 0.4 && r.bottom <= window.innerHeight + r.height * 0.4;
    });
    if (active && !seenVideos.has(active)) { seenVideos.add(active); incrementCount(); }
  }
  document.addEventListener("play", (e) => { if (isFrozen() && e.target && e.target.tagName === "VIDEO") { e.target.pause(); e.target.muted = true; } }, true);
  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "RF_ACTION") return;
    if (msg.action === "freeze") { previewMode = "freeze"; syncUI(); }
    else if (msg.action === "party") { previewMode = "party"; syncUI(); }
    else if (msg.action === "refresh") loadState();
  });
  async function loadState() {
    state = Object.assign(state, await chrome.storage.local.get(null));
    const now = todayKey();
    if (state.todayDate !== now) {
      if (state.setupComplete && state.todayCount < state.dailyLimit) state.pendingParty = { prevCount: state.todayCount, prevLimit: state.dailyLimit };
      state.todayDate = now; state.todayCount = 0; seenKeys.clear();
      await chrome.storage.local.set({ todayDate: now, todayCount: 0, pendingParty: state.pendingParty });
    }
    ready = true;
    syncUI();
  }
  loadState();
  setInterval(checkReelChange, 700);
})();