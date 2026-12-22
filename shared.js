(() => {
  const todayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const nextMidnightMs = (d = new Date()) => {
    const n = new Date(d); n.setHours(24, 0, 0, 500); return n.getTime();
  };
  const DEFAULT_STATE = () => ({
    enabled: true, mode: "limit", setupComplete: false, avatar: "girl",
    dailyLimit: 10, tempLimit: null, grayscaleEnabled: true, nightCurfew: false,
    studyMode: false, soundEnabled: true, customRoasts: [],
    todayDate: todayKey(), todayCount: 0, freeCount: 0, bonusReels: 0,
    streak: 0, lastRoastIdx: -1, pendingParty: null, history: {}
  });
  const isCurfewTime = (d = new Date()) => (d.getHours() === 23 && d.getMinutes() >= 30) || d.getHours() < 5;
  const getBaseLimit = (s) => {
    if (s.mode === "free") return Infinity;
    if (s.studyMode) return 0;
    const base = Math.max(1, Number(s.tempLimit || s.dailyLimit) || 10);
    return s.nightCurfew && isCurfewTime() ? Math.max(1, Math.floor(base / 2)) : base;
  };
  const getEffectiveLimit = (s) => (s.mode === "free" ? Infinity : s.studyMode ? 0 : getBaseLimit(s) + (Number(s.bonusReels) || 0));
  const esc = (str) => String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function normalizeState(raw) {
    const data = Object.assign(DEFAULT_STATE(), raw || {});
    if (typeof data.enabled !== "boolean") data.enabled = true;
    data.mode = data.mode === "free" ? "free" : "limit";
    if (!raw || !raw.avatar) data.avatar = (raw && raw.gender) || "girl";
    data.dailyLimit = Math.max(1, Math.min(100, Number(data.dailyLimit) || 10));
    data.tempLimit = Number(data.tempLimit) > 0 ? Math.max(1, Math.min(100, Number(data.tempLimit))) : null;
    data.todayCount = Math.max(0, Number(data.todayCount) || 0);
    data.freeCount = Math.max(0, Number(data.freeCount) || 0);
    if (!data.history || typeof data.history !== "object") data.history = {};
    if (!Array.isArray(data.customRoasts)) data.customRoasts = [];
    return data;
  }
  function rolloverIfNeeded(raw) {
    const data = normalizeState(raw);
    const nowKey = todayKey();
    const patch = {};
    let changed = !raw || Object.keys(raw).length === 0;
    if (raw && !raw.avatar && raw.gender) { patch.avatar = raw.gender; changed = true; }
    if (data.todayDate !== nowKey) {
      const prevDate = data.todayDate, prevCount = data.todayCount, prevFree = data.freeCount;
      const prevLimit = Math.max(1, Number(data.tempLimit || data.dailyLimit) || 10);
      const hist = Object.assign({}, data.history);
      hist[prevDate] = { count: prevCount, freeCount: prevFree, limit: prevLimit };
      const keys = Object.keys(hist).sort();
      while (keys.length > 30) delete hist[keys.shift()];
      if (data.setupComplete) {
        if (prevCount <= prevLimit) {
          data.streak = (Number(data.streak) || 0) + 1;
          data.pendingParty = { date: prevDate, count: prevCount, freeCount: prevFree, limit: prevLimit, streak: data.streak };
        } else { data.streak = 0; data.pendingParty = null; }
      }
      data.history = hist; data.todayDate = nowKey; data.todayCount = 0; data.freeCount = 0; data.bonusReels = 0; data.tempLimit = null;
      Object.assign(patch, { history: hist, todayDate: nowKey, todayCount: 0, freeCount: 0, bonusReels: 0, tempLimit: null, streak: data.streak, pendingParty: data.pendingParty });
      changed = true;
    }
    return { data, patch: Object.keys(patch).length ? patch : data, changed };
  }
  globalThis.RFShared = { todayKey, nextMidnightMs, DEFAULT_STATE, isCurfewTime, getBaseLimit, getEffectiveLimit, esc, normalizeState, rolloverIfNeeded };
})();