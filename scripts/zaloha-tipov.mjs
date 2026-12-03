// Záloha histórie tipov TipRadaru (GitHub Actions, vetva zaloha-tipov).
// Stiahne verejné vyhodnotené tipy z tipradar.eu a vytvorí README.md (stránka na GitHube),
// tipy.csv (otvorí Excel) a tipy.json. Čakajúce tipy API nezverejňuje, takže tu nikdy nie sú.
import { writeFileSync } from "node:fs";

const URL = process.env.TR_URL || "https://tipradar.eu/api/public/track-record";
const out = process.argv[2] || ".";

async function load() {
  let last;
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(URL, { signal: AbortSignal.timeout(120000) });
      if (r.ok) return await r.json();
      last = new Error("HTTP " + r.status);
    } catch (e) { last = e; }
    await new Promise((res) => setTimeout(res, 30000)); // bezplatný Render sa môže prebúdzať
  }
  throw last;
}

const d = await load();
const cal = Array.isArray(d.calendar) ? d.calendar : [];
const rows = [];
for (const day of cal) for (const t of day.tips || []) {
  const odds = typeof t.odds === "number" ? t.odds : null;
  const profit = t.status === "won" ? (odds ? odds - 1 : 0) : t.status === "lost" ? -1 : 0;
  rows.push({ day: day.day, match: t.match, bet: t.bet, odds, score: t.score || "", status: t.status, profit: Math.round(profit * 100) / 100 });
}
if (!rows.length) throw new Error("API nevrátilo žiadne tipy – zálohu neprepisujem");

const st = { won: "vyšiel", lost: "nevyšiel", void: "vrátený" };
const ic = { won: "✅", lost: "❌", void: "↩️" };
const fmt = (n) => (n > 0 ? "+" : "") + n.toFixed(2).replace(".", ",");
const dSk = (k) => { const [y, m, dd] = k.split("-"); return `${+dd}. ${+m}. ${y}`; };
const won = rows.filter((r) => r.status === "won").length;
const lost = rows.filter((r) => r.status === "lost").length;
const voids = rows.length - won - lost;
const total = rows.reduce((s, r) => s + r.profit, 0);
const now = new Date().toLocaleString("sk-SK", { timeZone: "Europe/Bratislava" });

const tipW = (n) => (n === 1 ? "tip" : n >= 2 && n <= 4 ? "tipy" : "tipov");
const esc = (s) => String(s ?? "").replace(/\|/g, "/");
let md = `# TipRadar – história všetkých tipov\n\n`;
md += `Automatická záloha z tipradar.eu · naposledy aktualizované **${now}**\n\n`;
md += `| Tipov | Vyšlo | Nevyšlo | Vrátené | Úspešnosť | Zisk |\n|---|---|---|---|---|---|\n`;
md += `| ${rows.length} | ${won} | ${lost} | ${voids} | ${won + lost ? Math.round((won / (won + lost)) * 100) : 0} % | **${fmt(total)} j.** |\n\n`;
md += `Zisk je v jednotkách (1 jednotka = vklad na jeden tip). Súbory: [tipy.csv](tipy.csv) (Excel) · [tipy.json](tipy.json)\n\n`;
const byMonth = new Map();
for (const r of rows) { const k = r.day.slice(0, 7); if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push(r); }
const mn = ["január","február","marec","apríl","máj","jún","júl","august","september","október","november","december"];
for (const [k, list] of [...byMonth.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))) {
  const w = list.filter((r) => r.status === "won").length, p = list.reduce((s, r) => s + r.profit, 0);
  md += `## ${mn[+k.slice(5) - 1]} ${k.slice(0, 4)} · ${list.length} ${tipW(list.length)} · ${w} vyšlo · ${fmt(p)} j.\n\n`;
  md += `| Deň | Zápas | Tip | Kurz | Skóre | Výsledok | Zisk |\n|---|---|---|---|---|---|---|\n`;
  for (const r of [...list].sort((a, b) => (a.day < b.day ? 1 : -1)))
    md += `| ${dSk(r.day)} | ${esc(r.match)} | ${esc(r.bet)} | ${r.odds ? r.odds.toFixed(2).replace(".", ",") : ""} | ${r.score} | ${ic[r.status] || ""} ${st[r.status] || r.status} | ${fmt(r.profit)} |\n`;
  md += `\n`;
}
writeFileSync(`${out}/README.md`, md);
const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
const csv = "﻿Deň;Zápas;Tip;Kurz;Skóre;Výsledok;Zisk (j.)\n" +
  rows.map((r) => [dSk(r.day), q(r.match), q(r.bet), r.odds ? String(r.odds).replace(".", ",") : "", r.score, st[r.status] || r.status, String(r.profit).replace(".", ",")].join(";")).join("\n") + "\n";
writeFileSync(`${out}/tipy.csv`, csv);
writeFileSync(`${out}/tipy.json`, JSON.stringify({ updated: new Date().toISOString(), summary: { tips: rows.length, won, lost, void: voids, profit: Math.round(total * 100) / 100 }, tips: rows }, null, 1));
console.log(`OK: ${rows.length} tipov, ${fmt(total)} j.`);
