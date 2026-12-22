importScripts("shared.js");
let rolling = null;
function scheduleMidnightAlarm() { chrome.alarms.create("rf-midnight", { when: RFShared.nextMidnightMs() }); }
async function updateBadge(data) {
  if (!data.enabled) {
    await chrome.action.setBadgeText({ text: "OFF" });
    await chrome.action.setBadgeBackgroundColor({ color: "#64748b" });
    return;
  }
  if (data.mode === "free") {
    const f = Number(data.freeCount) || 0;
    await chrome.action.setBadgeText({ text: f <= 999 ? `F${f}` : String(f) });
    await chrome.action.setBadgeBackgroundColor({ color: "#2563eb" });
    return;
  }
  const count = Number(data.todayCount) || 0, eff = RFShared.getEffectiveLimit(data);
  if (data.studyMode) {
    await chrome.action.setBadgeText({ text: "LOCK" });
    await chrome.action.setBadgeBackgroundColor({ color: "#7c3aed" });
  } else if (count >= eff) {
    await chrome.action.setBadgeText({ text: "STOP" });
    await chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
  } else {
    const label = `${count}/${eff}`;
    await chrome.action.setBadgeText({ text: label.length <= 4 ? label : String(count) });
    await chrome.action.setBadgeBackgroundColor({ color: eff > 0 && count / eff >= 0.8 ? "#f59e0b" : "#10b981" });
  }
}
function ensureRollover() {
  if (rolling) return rolling;
  rolling = (async () => {
    try {
      const raw = await chrome.storage.local.get(null);
      const { data, patch, changed } = RFShared.rolloverIfNeeded(raw);
      if (changed) await chrome.storage.local.set(patch);
      await updateBadge(data);
      return data;
    } finally { rolling = null; }
  })();
  return rolling;
}
chrome.runtime.onInstalled.addListener(async () => {
  await ensureRollover(); scheduleMidnightAlarm();
  chrome.alarms.create("rf-rollover", { periodInMinutes: 15 });
});
chrome.runtime.onStartup.addListener(async () => {
  await ensureRollover(); scheduleMidnightAlarm();
  if (!(await chrome.alarms.get("rf-rollover"))) chrome.alarms.create("rf-rollover", { periodInMinutes: 15 });
});
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "rf-midnight" || alarm.name === "rf-rollover") {
    await ensureRollover();
    if (alarm.name === "rf-midnight" || !(await chrome.alarms.get("rf-midnight"))) scheduleMidnightAlarm();
  }
});
chrome.storage.onChanged.addListener(async (_, area) => {
  if (area === "local") await updateBadge(RFShared.normalizeState(await chrome.storage.local.get(null)));
});
chrome.runtime.onMessage.addListener((msg, _, sendResponse) => {
  if (msg && msg.type === "RF_ROLLOVER") {
    ensureRollover().then((data) => sendResponse({ ok: true, data })).catch(() => sendResponse({ ok: false }));
    return true;
  }
});
ensureRollover();