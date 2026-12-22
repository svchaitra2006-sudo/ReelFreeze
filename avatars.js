(() => {
  const DEFAULT_ROASTS = [
    "10 Reels down! Plot twist: none of them are paying your bills.",
    "Another 10 Reels? Your brain just asked for a quick refund.",
    "Blink twice if the algorithm kidnapped your thumb.",
    "10-Reel check: do you even remember the last 3 you watched?",
    "That 'just one more' quietly became a mini documentary.",
    "Your future self is watching you scroll and sighing.",
    "Go drink water. Even your screen wants a quick breather.",
    "Do you remember why you opened Instagram? Me neither.",
    "Brake pedals still exist, you know.",
    "Nice thumb cardio. Time to stretch your eyes for a minute.",
    "Dopamine tank running low—good spot to pause!",
    "10 more scrolled! Future-you will thank you for stopping here."
  ];
  const CURFEW_ROASTS = [
    "Past 11:30 PM! Night-Owl Curfew cut your limit in half.",
    "Reels hit harder at midnight, and so does regret at 7 AM.",
    "Your miniature is in pajamas reminding you to get some sleep.",
    "Late-night scrolling steals tomorrow's morning. Good time to log off!"
  ];
  const PALETTES = {
    girl: { shirt: "#f472b6", hair: "#3b2314", skin: "#f8cfb2" },
    boy: { shirt: "#38bdf8", hair: "#1e293b", skin: "#f5c7a3" },
    cat: { shirt: "#fb923c", hair: "#f59e0b", skin: "#ffedd5" },
    student: { shirt: "#818cf8", hair: "#27272a", skin: "#f7ceb2" }
  };

  function getAvatarSvg(avatar, mood = "happy", streak = 0, curfew = false) {
    const cls = mood === "dance" ? (streak >= 7 ? "rf-disco" : "rf-dance")
      : mood === "sweat" ? "rf-sweat" : mood === "frozen" ? "rf-frozen" : "rf-happy";
    const p = PALETTES[avatar] || PALETTES.girl;
    let head = "";
    if (avatar === "cat") {
      head = `<polygon points="34,44 38,20 55,34" fill="${p.hair}"/><polygon points="86,44 82,20 65,34" fill="${p.hair}"/><polygon points="40,40 42,27 51,35" fill="#fecaca"/><polygon points="80,40 78,27 69,35" fill="#fecaca"/><circle cx="60" cy="52" r="24" fill="${p.skin}" stroke="${p.hair}" stroke-width="2.5"/><line x1="27" y1="53" x2="43" y2="55" stroke="#92400e" stroke-width="1.8"/><line x1="93" y1="53" x2="77" y2="55" stroke="#92400e" stroke-width="1.8"/>`;
    } else if (avatar === "boy") {
      head = `<circle cx="60" cy="52" r="21" fill="${p.skin}"/><path d="M38,48 Q42,24 60,26 Q78,24 82,48 L74,39 L65,34 L58,41 L49,34 L42,42 Z" fill="${p.hair}"/>`;
    } else if (avatar === "student") {
      head = `<rect x="33" y="71" width="54" height="32" rx="10" fill="#475569"/><circle cx="60" cy="52" r="21" fill="${p.skin}"/><path d="M38,50 Q60,24 82,50 Q74,36 60,38 Q46,36 38,50 Z" fill="${p.hair}"/><circle cx="51" cy="52" r="7" fill="none" stroke="#1e293b" stroke-width="2.2"/><circle cx="69" cy="52" r="7" fill="none" stroke="#1e293b" stroke-width="2.2"/><line x1="58" y1="52" x2="62" y2="52" stroke="#1e293b" stroke-width="2.2"/>`;
    } else {
      head = `<circle cx="60" cy="49" r="26" fill="${p.hair}"/><circle cx="60" cy="52" r="21" fill="${p.skin}"/><path d="M39,47 Q60,26 81,47 Q72,38 60,40 Q48,38 39,47 Z" fill="${p.hair}"/><path d="M39,28 L52,35 L41,40 Z" fill="#ec4899"/><path d="M62,33 L52,35 L60,25 Z" fill="#ec4899"/>`;
    }
    const mouth = mood === "dance" ? `<path d="M51,60 Q60,71 69,60 Z" fill="#e11d48"/>`
      : mood === "frozen" ? `<ellipse cx="60" cy="63" rx="5" ry="4" fill="#1e293b"/>`
      : mood === "sweat" ? `<path d="M53,63 Q60,58 67,63" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M53,61 Q60,67 67,61" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>`;
    const sweat = mood === "sweat" ? `<path d="M84,38 Q89,47 84,51 Q79,47 84,38 Z" fill="#38bdf8"/>` : "";
    const shades = streak >= 3 ? `<rect x="42" y="47" width="16" height="9" rx="3" fill="#0f172a"/><rect x="62" y="47" width="16" height="9" rx="3" fill="#0f172a"/><line x1="58" y1="50" x2="62" y2="50" stroke="#0f172a" stroke-width="2.5"/>` : "";
    const crown = streak >= 5 ? `<polygon points="44,30 48,14 60,24 72,14 76,30" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"/>` : "";
    const halo = streak >= 7 ? `<circle cx="60" cy="58" r="50" fill="none" stroke="#fde047" stroke-width="2.5" stroke-dasharray="6 6"/>` : "";
    const zzz = curfew && mood !== "dance" ? `<path d="M37,33 Q60,12 83,33 Z" fill="#6366f1"/><circle cx="84" cy="28" r="4" fill="#e0e7ff"/><text x="90" y="24" font-size="11" font-weight="800" fill="#a5b4fc">Z</text>` : "";
    const armL = mood === "dance" ? `<line x1="40" y1="80" x2="20" y2="56" stroke="${p.skin}" stroke-width="7" stroke-linecap="round"/>` : `<line x1="40" y1="80" x2="26" y2="94" stroke="${p.skin}" stroke-width="7" stroke-linecap="round"/>`;
    const armR = mood === "dance" ? `<line x1="80" y1="80" x2="100" y2="56" stroke="${p.skin}" stroke-width="7" stroke-linecap="round"/>` : `<line x1="80" y1="80" x2="94" y2="94" stroke="${p.skin}" stroke-width="7" stroke-linecap="round"/>`;
    return `<svg class="${cls}" viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">${halo}${armL}${armR}<rect x="38" y="72" width="44" height="30" rx="14" fill="${p.shirt}"/><rect x="46" y="100" width="10" height="14" rx="5" fill="#1e293b"/><rect x="64" y="100" width="10" height="14" rx="5" fill="#1e293b"/>${head}<circle cx="44" cy="59" r="3" fill="#fda4af" opacity="0.7"/><circle cx="76" cy="59" r="3" fill="#fda4af" opacity="0.7"/><circle cx="51" cy="52" r="2.8" fill="#0f172a"/><circle cx="69" cy="52" r="2.8" fill="#0f172a"/>${shades}${mouth}${sweat}${crown}${zzz}</svg>`;
  }

  let audioCtx = null;
  function playSound(kind, enabled) {
    if (!enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const now = audioCtx.currentTime;
      const beep = (freq, start, dur, type = "sine", vol = 0.06) => {
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = type; osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(vol, now + start);
        gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(now + start); osc.stop(now + start + dur);
      };
      if (kind === "pop") beep(520, 0, 0.08, "sine", 0.05);
      else if (kind === "whistle") { beep(880, 0, 0.14, "triangle", 0.08); beep(600, 0.14, 0.24, "triangle", 0.08); }
      else if (kind === "party") { beep(523, 0, 0.14, "triangle", 0.07); beep(659, 0.12, 0.14, "triangle", 0.07); beep(784, 0.24, 0.18, "triangle", 0.08); beep(1046, 0.36, 0.3, "sine", 0.09); }
    } catch (_) {}
  }

  function roundBox(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function downloadShareCard({ mode, avatar, count, limit, streak, dateStr }) {
    const win = mode === "win";
    const p = PALETTES[avatar] || PALETTES.girl;
    const c = document.createElement("canvas"); c.width = 600; c.height = 760;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 600, 760);
    if (win) { g.addColorStop(0, "#312e81"); g.addColorStop(0.5, "#be185d"); g.addColorStop(1, "#f59e0b"); }
    else { g.addColorStop(0, "#0f172a"); g.addColorStop(1, "#7f1d1d"); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 600, 760);
    roundBox(ctx, 42, 54, 516, 652, 32); ctx.fillStyle = "rgba(15,23,42,0.88)"; ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = win ? "#fde68a" : "#fca5a5"; ctx.font = "bold 18px sans-serif";
    ctx.fillText(win ? "REELFREEZE FLEX CARD" : "REELFREEZE SHAME CARD", 300, 114);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 36px sans-serif";
    ctx.fillText(win ? "DISCIPLINE WIN!" : "LIMIT REACHED", 300, 166);
    ctx.save(); ctx.translate(300, 300);
    ctx.fillStyle = p.shirt; roundBox(ctx, -46, 26, 92, 68, 28); ctx.fill();
    if (avatar === "cat") {
      ctx.fillStyle = p.hair;
      ctx.beginPath(); ctx.moveTo(-48, -28); ctx.lineTo(-40, -76); ctx.lineTo(-10, -48); ctx.fill();
      ctx.beginPath(); ctx.moveTo(48, -28); ctx.lineTo(40, -76); ctx.lineTo(10, -48); ctx.fill();
    }
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(0, -14, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.arc(-18, -14, 6, 0, Math.PI * 2); ctx.arc(18, -14, 6, 0, Math.PI * 2); ctx.fill();
    if (streak >= 3) { ctx.fillRect(-36, -25, 30, 18); ctx.fillRect(6, -25, 30, 18); }
    ctx.strokeStyle = win ? "#e11d48" : "#cbd5e1"; ctx.lineWidth = 5; ctx.beginPath();
    if (win) ctx.arc(0, -4, 18, 0.2, Math.PI - 0.2);
    else ctx.ellipse(0, 10, 10, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (streak >= 5) {
      ctx.fillStyle = "#fbbf24"; ctx.beginPath();
      ctx.moveTo(-34, -56); ctx.lineTo(-28, -94); ctx.lineTo(0, -68); ctx.lineTo(28, -94); ctx.lineTo(34, -56); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 54px sans-serif";
    ctx.fillText(`${count} / ${limit} Reels`, 300, 488);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "22px sans-serif";
    ctx.fillText(`Streak: ${streak} day${streak === 1 ? "" : "s"}  |  ${dateStr}`, 300, 538);
    ctx.fillStyle = win ? "#6ee7b7" : "#fca5a5"; ctx.font = "bold 20px sans-serif";
    ctx.fillText(win ? "Self-control level: LEGENDARY" : "Resets automatically at 12:00 AM", 300, 594);
    ctx.fillStyle = "#94a3b8"; ctx.font = "16px sans-serif";
    ctx.fillText("Tracked locally with ReelFreeze", 300, 666);
    c.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = `reelfreeze-${mode}-${dateStr}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  }

  globalThis.RFAvatars = { DEFAULT_ROASTS, CURFEW_ROASTS, getAvatarSvg, playSound, downloadShareCard };
})();