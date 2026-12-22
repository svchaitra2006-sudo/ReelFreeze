function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const defaults = { setupComplete: false, gender: "girl", dailyLimit: 10, todayDate: todayKey(), todayCount: 0, lastRoastIdx: -1, pendingParty: null };
let selectedGender = "girl";
const $ = (id) => document.getElementById(id);
const setMsg = (t) => { $("msg").textContent = t; };
const renderGender = () => {
  $("btnGirl").classList.toggle("active", selectedGender === "girl");
  $("btnBoy").classList.toggle("active", selectedGender === "boy");
};
function notifyTab(action) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab) return;
    chrome.tabs.sendMessage(tab.id, { type: "RF_ACTION", action }, () => {
      if (chrome.runtime.lastError && action !== "refresh") {
        setMsg("Open or refresh instagram.com first.");
      }
    });
  });
}
async function load() {
  const data = Object.assign({}, defaults, await chrome.storage.local.get(null));
  selectedGender = data.gender === "boy" ? "boy" : "girl";
  $("limitInput").value = data.dailyLimit;
  $("countBox").textContent = `${data.todayCount} / ${data.dailyLimit} Reels`;
  renderGender();
}
$("btnGirl").addEventListener("click", () => { selectedGender = "girl"; renderGender(); });
$("btnBoy").addEventListener("click", () => { selectedGender = "boy"; renderGender(); });
$("saveBtn").addEventListener("click", async () => {
  const limit = Math.max(1, Math.min(100, parseInt($("limitInput").value, 10) || 10));
  await chrome.storage.local.set({ setupComplete: true, gender: selectedGender, dailyLimit: limit });
  $("limitInput").value = limit;
  await load();
  notifyTab("refresh");
  setMsg("Saved!");
});
$("resetBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ todayDate: todayKey(), todayCount: 0 });
  await load();
  notifyTab("refresh");
  setMsg("Count reset to 0.");
});
$("testFreeze").addEventListener("click", () => notifyTab("freeze"));
$("testParty").addEventListener("click", () => notifyTab("party"));
load();