const $ = (id) => document.getElementById(id);
const setMsg = (t) => { $("msg").textContent = t; };
const AVATARS = [["girl", "Girl"], ["boy", "Boy"], ["cat", "Cat"], ["student", "Student"]];
let selectedAvatar = "girl";
let current = RFShared.DEFAULT_STATE();

function notifyTab(action) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab) return;
    chrome.tabs.sendMessage(tab.id, { type: "RF_ACTION", action }, () => {
      if (chrome.runtime.lastError && action !== "refresh") setMsg("Open or refresh instagram.com first.");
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
    const rec = i === 0 ? { count: data.todayCount, limit: Math.max(1, RFShared.getEffectiveLimit(data)) } : data.history[key] || null;
    if (rec && rec.count > maxVal) maxVal = rec.count;
    days.push({ dayLbl, rec });
  }
  $("chart").innerHTML = days.map(({ dayLbl, rec }) => {
    const h = rec ? Math.max(6, Math.round((rec.count / maxVal) * 44)) : 4;
    const cls = !rec ? "" : rec.count <= rec.limit ? "win" : "loss";
    return `<div class="bar-col"><span class="bar-num">${rec ? rec.count : "-"}</span><div class="bar ${cls}" style="height:${h}px;"></div><span class="bar-day">${dayLbl}</span></div>`;
  }).join("");
}

async function load() {
  const raw = await chrome.storage.local.get(null);
  const { data, patch, changed } = RFShared.rolloverIfNeeded(raw);
  if (changed) await chrome.storage.local.set(patch);
  current = data;
  selectedAvatar = data.avatar || "girl";
  const eff = RFShared.getEffectiveLimit(data);
  const curfewOn = data.nightCurfew && RFShared.isCurfewTime();
  $("countBox").textContent = data.studyMode ? "STUDY LOCK (0 limit)" : `${data.todayCount} / ${eff} Reels`;
  $("streakBadge").textContent = `${data.streak}d streak${curfewOn ? " | Curfew" : ""}`;
  $("limitInput").value = data.dailyLimit;
  $("togGray").checked = Boolean(data.grayscaleEnabled);
  $("togCurfew").checked = Boolean(data.nightCurfew);
  $("togStudy").checked = Boolean(data.studyMode);
  $("togSound").checked = Boolean(data.soundEnabled);
  $("roastInfo").textContent = `${data.customRoasts.length} custom roast${data.customRoasts.length === 1 ? "" : "s"} loaded`;
  renderAvatars();
  renderChart(data);
}

[["togGray", "grayscaleEnabled"], ["togCurfew", "nightCurfew"], ["togStudy", "studyMode"], ["togSound", "soundEnabled"]].forEach(([id, key]) => {
  $(id).addEventListener("change", async () => {
    await chrome.storage.local.set({ [key]: $(id).checked });
    await load();
    setMsg("Updated!");
  });
});

$("saveBtn").addEventListener("click", async () => {
  const limit = Math.max(1, Math.min(100, parseInt($("limitInput").value, 10) || 10));
  await chrome.storage.local.set({
    setupComplete: true, avatar: selectedAvatar, dailyLimit: limit,
    grayscaleEnabled: $("togGray").checked, nightCurfew: $("togCurfew").checked,
    studyMode: $("togStudy").checked, soundEnabled: $("togSound").checked
  });
  await load(); notifyTab("refresh"); setMsg("Saved!");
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
  await chrome.storage.local.set({ todayDate: RFShared.todayKey(), todayCount: 0, bonusReels: 0 });
  await load(); notifyTab("refresh"); setMsg("Count reset to 0.");
});

$("testFreeze").addEventListener("click", () => notifyTab("freeze"));
$("testParty").addEventListener("click", () => notifyTab("party"));
load();