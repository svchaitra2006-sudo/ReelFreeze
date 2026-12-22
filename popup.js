const $ = (id) => document.getElementById(id);
const setMsg = (t) => { $("msg").textContent = t; };
const AVATARS = [["girl", "Girl"], ["boy", "Boy"], ["cat", "Cat"], ["student", "Student"]];
let selectedAvatar = "girl";
let current = RFShared.DEFAULT_STATE();

function notifyInstagramTabs(action) {
  chrome.tabs.query({ url: "https://www.instagram.com/*" }, (tabs) => {
    if (chrome.runtime.lastError || !tabs || !tabs.length) {
      if (action !== "refresh") setMsg("Open or refresh instagram.com first.");
      return;
    }
    let delivered = 0;
    let pending = tabs.length;
    tabs.forEach((tab) => {
      chrome.tabs.sendMessage(tab.id, { type: "RF_ACTION", action }, () => {
        if (!chrome.runtime.lastError) delivered += 1;
        pending -= 1;
        if (pending === 0 && delivered === 0 && action !== "refresh") {
          setMsg("Refresh your Instagram tab (F5) and try again.");
        }
      });
    });
  });
}

function renderAvatars() {
  $("avatarGrid").innerHTML = AVATARS.map(([k, label]) =>
    `<button class="av ${selectedAvatar === k ? "active" : ""}" data-av="${k}" type="button"><div class="av-box">${RFAvatars.getAvatarSvg(k, "happy", current.streak, false)}</div>${label}</button>`
  ).join("");
  $("avatarGrid").querySelectorAll(".av").forEach((b) => b.addEventListener("click", () => {
    selectedAvatar = b.dataset.av;
    renderAvatars();
  }));
}

function renderChart(data) {
  const days = [];
  let maxVal = 1;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = RFShared.todayKey(d);
    const dayLbl = ["S", "M", "T", "W", "T", "F", "S"][d.getDay()];
    const rec = i === 0
      ? { count: data.todayCount, freeCount: data.freeCount, limit: Math.max(1, Number(data.tempLimit || data.dailyLimit) || 10) }
      : data.history[key] || null;
    if (rec) {
      const tot = (Number(rec.count) || 0) + (Number(rec.freeCount) || 0);
      if (tot > maxVal) maxVal = tot;
    }
    days.push({ dayLbl, rec });
  }
  $("chart").innerHTML = days.map(({ dayLbl, rec }) => {
    const fc = rec ? (Number(rec.freeCount) || 0) : 0;
    const lc = rec ? (Number(rec.count) || 0) : 0;
    const tot = lc + fc;
    const h = rec ? Math.max(5, Math.round((tot / maxVal) * 32)) : 3;
    const cls = !rec ? "" : lc <= rec.limit ? "win" : "loss";
    const tip = rec ? `Limit: ${lc}/${rec.limit} | Free: ${fc}` : "No data";
    const numCls = rec ? "bar-num" : "bar-num empty";
    return `<div class="bar-col" title="${tip}"><span class="${numCls}">${rec ? tot : "–"}</span><div class="bar ${cls}" style="height:${h}px;"></div><span class="bar-day">${dayLbl}</span></div>`;
  }).join("");
}

async function load() {
  const raw = await chrome.storage.local.get(null);
  const { data, patch, changed } = RFShared.rolloverIfNeeded(raw);
  if (changed) await chrome.storage.local.set(patch);
  current = data;
  selectedAvatar = data.avatar || "girl";
  const isOn = Boolean(data.enabled);
  const isFree = data.mode === "free";
  const normalLimit = Math.max(1, Number(data.tempLimit || data.dailyLimit) || 10);
  const eff = isFree ? normalLimit : RFShared.getEffectiveLimit(data);
  const curfewOn = !isFree && data.nightCurfew && RFShared.isCurfewTime();
  const total = data.todayCount + data.freeCount;

  const pBtn = $("powerBtn");
  pBtn.classList.toggle("on", isOn);
  pBtn.classList.toggle("off", !isOn);
  pBtn.textContent = isOn ? "ReelFreeze: ON (Click to Turn Off)" : "ReelFreeze: OFF (Click to Turn On)";

  $("modeLimit").classList.toggle("active-lim", isOn && !isFree);
  $("modeFree").classList.toggle("active-free", isOn && isFree);
  $("limitBox").classList.toggle("active-lim", isOn && !isFree);
  $("freeBox").classList.toggle("active-free", isOn && isFree);

  $("limitCountBox").textContent = data.studyMode && !isFree
    ? `STUDY (${data.todayCount}/${normalLimit})`
    : `${data.todayCount} / ${eff}`;
  $("freeCountBox").textContent = `${data.freeCount} Reels`;

  const stateTag = !isOn ? "PAUSED · " : isFree ? "No limit active · " : "";
  $("resetNote").textContent = data.tempLimit
    ? `${stateTag}Total: ${total} · Temp ${data.tempLimit} (default ${data.dailyLimit} at 12 AM)`
    : `${stateTag}Total today: ${total} · Both reset at 12:00 AM`;

  $("streakBadge").textContent = `${data.streak}d streak${curfewOn ? " | Curfew" : ""}`;
  $("limitInput").value = data.tempLimit || data.dailyLimit;
  $("togTempOnly").checked = Boolean(data.tempLimit);
  $("togGray").checked = Boolean(data.grayscaleEnabled);
  $("togCurfew").checked = Boolean(data.nightCurfew);
  $("togStudy").checked = Boolean(data.studyMode);
  $("togSound").checked = Boolean(data.soundEnabled);
  $("roastInfo").textContent = `${data.customRoasts.length} custom roast${data.customRoasts.length === 1 ? "" : "s"} loaded`;
  renderAvatars();
  renderChart(data);
}

async function setMode(nextMode) {
  await chrome.storage.local.set({ mode: nextMode, enabled: true, setupComplete: true });
  await load();
  notifyInstagramTabs("refresh");
  setMsg(nextMode === "free" ? "Free Count ON — no limit, no roasts, no freeze." : "Limit Mode ON — tracking against your limit.");
}

async function saveSettings() {
  const limit = Math.max(1, Math.min(100, parseInt($("limitInput").value, 10) || 10));
  const tempOnly = $("togTempOnly").checked;
  const prevLimit = Number(current.tempLimit || current.dailyLimit) || 10;
  const limitChanged = limit !== prevLimit || tempOnly !== Boolean(current.tempLimit);

  const payload = {
    setupComplete: true,
    avatar: selectedAvatar,
    grayscaleEnabled: $("togGray").checked,
    nightCurfew: $("togCurfew").checked,
    studyMode: $("togStudy").checked,
    soundEnabled: $("togSound").checked
  };
  if (tempOnly) { payload.tempLimit = limit; } else { payload.dailyLimit = limit; payload.tempLimit = null; }
  if (limitChanged) {
    payload.todayDate = RFShared.todayKey();
    payload.todayCount = 0;
    payload.bonusReels = 0;
    payload.pendingParty = null;
  }

  await chrome.storage.local.set(payload);
  await load();
  notifyInstagramTabs("refresh");

  const curfewOn = current.mode !== "free" && payload.nightCurfew && RFShared.isCurfewTime();
  const activeEff = curfewOn ? Math.max(1, Math.floor(limit / 2)) : limit;
  if (payload.studyMode && current.mode === "limit") setMsg("Saved! Uncheck Study Focus to unlock Reels.");
  else if (limitChanged) setMsg(`Limit renewed to 0 / ${activeEff} (Free Count kept at ${current.freeCount}).`);
  else setMsg("Settings saved!");
}

function triggerPreview(action) {
  if (!current.enabled) { setMsg("Turn ReelFreeze ON first to preview."); return; }
  notifyInstagramTabs(action);
}

$("powerBtn").addEventListener("click", async () => {
  const next = !current.enabled;
  await chrome.storage.local.set({ enabled: next });
  await load();
  notifyInstagramTabs("refresh");
  setMsg(next ? "ReelFreeze turned ON." : "ReelFreeze turned OFF (both counts paused).");
});

$("modeLimit").addEventListener("click", () => setMode("limit"));
$("modeFree").addEventListener("click", () => setMode("free"));

[["togGray", "grayscaleEnabled"], ["togCurfew", "nightCurfew"], ["togStudy", "studyMode"], ["togSound", "soundEnabled"]].forEach(([id, key]) => {
  $(id).addEventListener("change", async () => {
    await chrome.storage.local.set({ [key]: $(id).checked });
    await load();
    notifyInstagramTabs("refresh");
    setMsg("Updated!");
  });
});

$("saveBtn").addEventListener("click", saveSettings);
$("limitInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); saveSettings(); }
});

$("importBtn").addEventListener("click", () => $("importInput").click());
$("importInput").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.roasts) ? parsed.roasts : null);
    if (!arr) throw new Error("Invalid format");
    const clean = arr.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 200);
    await chrome.storage.local.set({ customRoasts: clean });
    await load(); setMsg(`Loaded ${clean.length} custom roasts!`);
  } catch (_) {
    setMsg("Use a JSON array like [\"Roast 1\", \"Roast 2\"].");
  }
  e.target.value = "";
});

$("exportBtn").addEventListener("click", () => {
  const payload = current.customRoasts.length ? current.customRoasts : RFAvatars.DEFAULT_ROASTS;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "reelfreeze-roasts.json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setMsg("Exported reelfreeze-roasts.json!");
});

$("clearRoastsBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ customRoasts: [] });
  await load(); setMsg("Cleared custom roasts.");
});

$("resetBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ todayDate: RFShared.todayKey(), todayCount: 0, freeCount: 0, bonusReels: 0, tempLimit: null, pendingParty: null });
  await load(); notifyInstagramTabs("refresh"); setMsg("Both counts reset to 0.");
});

$("testFreeze").addEventListener("click", () => triggerPreview("freeze"));
$("testParty").addEventListener("click", () => triggerPreview("party"));
load();