/* 2. 1. 2027 (Michal): rok 2026 TIPRION do Telegramu v obrázkoch – prehľad roka a kalendár každého mesiaca. Vzhľad ako obrázky v app.tiprion.com. */
window.TiprionYear = (() => {
  const W = 1080, H = 1350, GREEN = "#4ADE9B", RED = "#FF7A6B", WHITE = "#F5F3EE", GREY = "#A6A39B", DIM = "#8C897F";
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const u = (n, d = 2) => (n > 0.004 ? "+" : n < -0.004 ? "−" : "") + Math.abs(n).toFixed(d);
  const color = (n) => (n > 0.004 ? GREEN : n < -0.004 ? RED : GREY);
  const sum = (days) => days.reduce((a, d) => ({ n: a.n + d.n, won: a.won + d.won, lost: a.lost + d.lost, void: a.void + d.void, profit: a.profit + d.profit, odds: a.odds + d.odds }), { n: 0, won: 0, lost: 0, void: 0, profit: 0, odds: 0 });
  const dayEn = (k, y) => { const [yy, m, d] = k.split("-").map(Number); return `${d} ${MONTHS[m - 1].slice(0, 3)}${y ? " " + yy : ""}`; };
  const gold = (c, x0, x1) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, "#B8903F"); g.addColorStop(0.5, "#F6DFA0"); g.addColorStop(1, "#C9A24A"); return g; };
  const box = (c, x, y, w, h, r, fill, stroke) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } };
  const text = (c, t, x, y, font, fill, align = "center") => { c.font = font; c.fillStyle = fill; c.textAlign = align; c.fillText(t, x, y); };
  const spaced = (c, t, x, y, sp) => { c.textAlign = "left"; const w = [...t].reduce((a, k) => a + c.measureText(k).width + sp, -sp); let cx = x - w / 2; for (const k of t) { c.fillText(k, cx, y); cx += c.measureText(k).width + sp; } };
  let crest;
  async function base(seed) {
    await Promise.all(["800 80px Sora", "700 40px Sora", "600 30px Figtree", "500 30px Figtree"].map((f) => document.fonts.load(f)));
    crest = crest || await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "/tiprion-web/logo-crest.png"; });
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    c.fillStyle = "#0A0A0B"; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(W / 2, -60, 10, W / 2, -60, 1000); g.addColorStop(0, "rgba(201,162,74,.24)"); g.addColorStop(1, "rgba(201,162,74,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < 95; i++) { c.globalAlpha = 0.12 + rnd() * 0.4; c.fillStyle = "#F6E7C0"; c.beginPath(); c.arc(rnd() * W, rnd() * H, rnd() > 0.9 ? 2 : 1.1, 0, 6.3); c.fill(); }
    c.globalAlpha = 1;
    if (crest) c.drawImage(crest, W / 2 - 60, 50, 120, 120);
    c.font = "800 34px Sora"; c.fillStyle = WHITE; spaced(c, "TIPRION", W / 2, 218, 11);
    text(c, "tiprion.com", W / 2, H - 80, "700 32px Sora", gold(c, W / 2 - 110, W / 2 + 110));
    text(c, "18+ · Bet responsibly · Past results do not guarantee profit", W / 2, H - 42, "500 23px Figtree", DIM);
    return { cv, c };
  }
  function tiles(c, y, list) {
    const gap = 20, w = (W - 160 - gap * (list.length - 1)) / list.length;
    list.forEach(([label, value], i) => { const x = 80 + i * (w + gap); box(c, x, y, w, 138, 24, "#141416", "rgba(227,194,122,.28)"); text(c, label, x + w / 2, y + 44, "600 23px Figtree", GREY); text(c, value, x + w / 2, y + 106, "800 50px Sora", WHITE); });
  }
  async function year(days) {
    const { cv, c } = await base(11), s = sum(days);
    text(c, "2026 in numbers", W / 2, 318, "800 62px Sora", gold(c, 250, 830));
    text(c, `${dayEn(days[0].day)} – ${dayEn(days[days.length - 1].day, true)}`, W / 2, 366, "500 30px Figtree", GREY);
    text(c, `${u(s.profit)}u`, W / 2, 530, "800 138px Sora", color(s.profit));
    text(c, "PROFIT  ·  1 UNIT (u) ON EVERY TIP", W / 2, 580, "600 25px Figtree", DIM);
    // krivka zisku deň po dni
    const x = 80, y = 625, w = W - 160, h = 400; box(c, x, y, w, h, 30, "#141416", "rgba(227,194,122,.28)");
    let run = 0; const pts = [0, ...days.map((d) => (run += d.profit))];
    const lo = Math.min(...pts), hi = Math.max(...pts), px = (i) => x + 50 + (i / (pts.length - 1)) * (w - 100), py = (v) => y + h - 75 - ((v - lo) / (hi - lo || 1)) * (h - 145);
    c.setLineDash([6, 8]); c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 50, py(0)); c.lineTo(x + w - 50, py(0)); c.stroke(); c.setLineDash([]);
    c.beginPath(); pts.forEach((v, i) => c[i ? "lineTo" : "moveTo"](px(i), py(v))); c.lineWidth = 6; c.lineJoin = "round"; c.strokeStyle = gold(c, x, x + w); c.stroke();
    c.lineTo(px(pts.length - 1), py(lo)); c.lineTo(px(0), py(lo)); c.closePath(); const f = c.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, "rgba(227,194,122,.28)"); f.addColorStop(1, "rgba(227,194,122,0)"); c.fillStyle = f; c.fill();
    c.beginPath(); c.arc(px(pts.length - 1), py(run), 10, 0, 6.3); c.fillStyle = "#F6DFA0"; c.fill();
    text(c, dayEn(days[0].day), x + 50, y + h - 26, "500 24px Figtree", DIM, "left"); text(c, dayEn(days[days.length - 1].day), x + w - 50, y + h - 26, "500 24px Figtree", DIM, "right");
    tiles(c, 1055, [["TIPS", s.n], ["WON", s.won], ["LOST", s.lost], ["AVG ODDS", (s.odds / s.n).toFixed(2)]]);
    return cv;
  }
  async function month(key, all) {
    const days = all.filter((d) => d.day.startsWith(key)), [y, m] = key.split("-").map(Number), s = sum(days), { cv, c } = await base(m * 37);
    text(c, `${MONTHS[m - 1]} ${y}`, W / 2, 318, "800 62px Sora", gold(c, 250, 830));
    text(c, `${u(s.profit)}u`, W / 2, 428, "800 88px Sora", color(s.profit));
    text(c, `${s.n} tips  ·  ${s.won} won  ·  ${s.lost} lost${s.void ? `  ·  ${s.void} void` : ""}`, W / 2, 480, "500 31px Figtree", GREY);
    const gap = 12, w = (W - 120 - gap * 6) / 7, first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, count = new Date(Date.UTC(y, m, 0)).getUTCDate(), skip = Math.floor((first + Number(days[0].day.slice(8)) - 1) / 7), rows = Math.ceil((first + count) / 7) - skip; // týždne pred prvým tipom sa nekreslia
    const h = Math.min(rows <= 3 ? 170 : 122, (H - 130 - 570 - gap * (rows - 1)) / rows);
    ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].forEach((d, i) => text(c, d, 60 + i * (w + gap) + w / 2, 548, "600 22px Figtree", DIM));
    for (let d = 1; d <= count; d++) {
      const i = first + d - 1 - skip * 7;
      if (i < 0) continue;
      const x = 60 + (i % 7) * (w + gap), yy = 566 + Math.floor(i / 7) * (h + gap), t = days.find((z) => z.day === `${key}-${String(d).padStart(2, "0")}`);
      const pos = t && t.profit > 0.004, neg = t && t.profit < -0.004;
      box(c, x, yy, w, h, 18, pos ? "rgba(46,170,105,.30)" : neg ? "rgba(214,64,52,.30)" : t ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.025)", pos ? "rgba(74,222,155,.7)" : neg ? "rgba(255,122,107,.7)" : t ? "rgba(255,255,255,.3)" : "rgba(255,255,255,.06)");
      text(c, d, x + 14, yy + 32, "600 23px Figtree", t ? WHITE : "#5B5952", "left");
      if (t) { text(c, u(t.profit) || "0.00", x + w / 2, yy + h / 2 + 18, "800 31px Sora", color(t.profit)); text(c, `${t.won}–${t.lost}`, x + w / 2, yy + h - 14, "500 22px Figtree", "#C9C6BD"); }
    }
    return cv;
  }
  return async (days) => [await year(days), ...(await Promise.all([...new Set(days.map((d) => d.day.slice(0, 7)))].map((k) => month(k, days))))];
})();
