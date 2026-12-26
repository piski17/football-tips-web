import * as fs from "fs";
import * as path from "path";
import axios from "axios";
import { cachedRedis } from "./upstashCache";
import { scannedFixtures } from "./surebets";
import { settleFixtureBets } from "./tipEvaluator";
import { closingView, tiprexPicksSince, PriceView } from "./tiprex";

// 27. 12. 2026 (Michal, karta „Áno, potichu vedľa“): NOVÝ SYSTÉM TIPRION na skúšku – beží na tých istých zápasoch ako terajší.
// Nikam sa neposiela a neráta sa do štatistík ani na web; vidí ho len Michal v app.tiprion.com. Porovnať po 100 tipoch.
//   1. rozhoduje Pinnacle bez marže, náš model môže tip len zamietnuť (keď pri tom kurze nevidí hodnotu),
//   2. len góly v zápase a ázijský handicap gólov (bez kariet a rohov),
//   3. známa stávkovka musí dávať kurz aspoň o 3 % lepší než férový kurz Pinnacle,
//   4. najviac 1 tip na zápas – ten s najväčšou hodnotou.

const V2_START = "2026-12-27T00:00:00Z";
const V2_MARKETS = ["Góly", "Ázijský handicap"];
const V2_MIN_ODDS = 1.7;
const V2_MAX_ODDS = 3.2;
const V2_MIN_EV = 1.03;
/** Nad +12 % oproti Pinnacle ide skoro vždy o starý alebo chybný kurz. */
const V2_MAX_EV = 1.12;
const V2_MAX_OVER_MEDIAN = 1.08;
const V2_TARGET = 100;

export interface V2Pick {
  fixtureId: number;
  matchDate: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  country: string;
  market: string;
  selection: string;
  /** Šanca podľa Pinnacle bez marže (%) – podľa nej sa rozhoduje. */
  sharpP: number;
  modelP: number;
  /** Najlepší kurz známej stávkovky (okrem Pinnacle). */
  odds: number;
  book: string;
  /** Priemer Pinnacle + 2 stávkovky – tak ráta kurz terajší systém, na férové porovnanie. */
  avgOdds: number | null;
  ev: number;
  recordedAt: string;
  closingFair?: number;
  closingAt?: string;
  status: "pending" | "won" | "lost" | "void";
  settledAt?: string;
}

const URL_ = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useUpstash = Boolean(URL_ && TOKEN);
/** Hash: fixtureId → tip. */
const KEY = "tiprion_v2";
const FILE = path.join(__dirname, "..", "data", "tiprion-v2.json");

async function redis(command: (string | number)[]): Promise<any> {
  return cachedRedis(command, async (c) => {
    const res = await axios.post(URL_!, c, { headers: { Authorization: `Bearer ${TOKEN}` }, timeout: 20000 });
    return res.data?.result;
  });
}
function readFile(): Record<string, V2Pick> {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return {}; }
}
function writeFile(d: Record<string, V2Pick>): void {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(d));
}
async function listAll(): Promise<V2Pick[]> {
  if (!useUpstash) return Object.values(readFile());
  const flat: string[] = (await redis(["HGETALL", KEY])) ?? [];
  const out: V2Pick[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) { try { out.push(JSON.parse(flat[i + 1])); } catch { /* poškodený */ } }
  return out;
}
async function save(picks: V2Pick[]): Promise<void> {
  if (!picks.length) return;
  if (!useUpstash) { const d = readFile(); for (const p of picks) d[p.fixtureId] = p; writeFile(d); return; }
  await redis(["HSET", KEY, ...picks.flatMap((p) => [String(p.fixtureId), JSON.stringify(p)])]);
}
/** Prvý zapísaný tip zápasu platí – opakovaná analýza ho neprepíše. */
async function saveNew(p: V2Pick): Promise<boolean> {
  if (!useUpstash) { const d = readFile(); if (d[p.fixtureId]) return false; d[p.fixtureId] = p; writeFile(d); return true; }
  return Number(await redis(["HSETNX", KEY, String(p.fixtureId), JSON.stringify(p)])) === 1;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

type Priced = { market: string; selection: string; modelP: number; pv: PriceView };

/** Vyberie tip nového systému z už ocenených možností zápasu; null = nič neprešlo. */
export function pickV2(priced: Priced[]): (Priced & { ev: number }) | null {
  let best: (Priced & { ev: number }) | null = null;
  for (const c of priced) {
    if (!V2_MARKETS.includes(c.market) || c.pv.sharpSource !== "Pinnacle") continue;
    const odds = c.pv.best;
    if (odds < V2_MIN_ODDS || odds > V2_MAX_ODDS || odds > c.pv.median * V2_MAX_OVER_MEDIAN) continue;
    const ev = (c.pv.sharpP / 100) * odds;
    if (ev < V2_MIN_EV || ev > V2_MAX_EV) continue;
    if ((c.modelP / 100) * odds < 1) continue; // model zamietol
    if (!best || ev > best.ev) best = { ...c, ev };
  }
  return best;
}

export async function recordV2Pick(
  fixture: { fixtureId: number; matchDate: string; homeTeam: string; awayTeam: string; league: string },
  country: string,
  priced: Priced[]
): Promise<boolean> {
  if (new Date(fixture.matchDate).getTime() <= Date.now()) return false;
  const c = pickV2(priced);
  if (!c) return false;
  return saveNew({
    fixtureId: fixture.fixtureId, matchDate: fixture.matchDate, homeTeam: fixture.homeTeam, awayTeam: fixture.awayTeam,
    league: fixture.league, country, market: c.market, selection: c.selection,
    sharpP: r1(c.pv.sharpP), modelP: r1(c.modelP), odds: r2(c.pv.best), book: c.pv.book,
    avgOdds: c.pv.avg3 == null ? null : r2(c.pv.avg3), ev: Math.round(c.ev * 1000) / 1000,
    recordedAt: new Date().toISOString(), status: "pending",
  });
}

/** Po každom prehľadaní kurzov: posledný férový kurz Pinnacle pred výkopom. */
export async function updateV2Closing(): Promise<void> {
  const fixtures = scannedFixtures();
  if (!fixtures.length) return;
  const upd: V2Pick[] = [];
  for (const p of await listAll()) {
    if (p.status !== "pending" || new Date(p.matchDate).getTime() <= Date.now()) continue;
    const f = fixtures.find((x) => x.fixtureId === p.fixtureId);
    const pv = f ? closingView(f, p) : null;
    if (!pv || pv.sharpSource !== "Pinnacle" || !(pv.sharpP > 0)) continue;
    upd.push({ ...p, closingFair: r2(100 / pv.sharpP), closingAt: new Date().toISOString() });
  }
  await save(upd);
}

let settling = false;
/** Vyhodnotí odohrané zápasy (každých 15 minút). */
export async function settleV2(): Promise<number> {
  if (settling) return 0;
  settling = true;
  let done = 0;
  try {
    const due = (await listAll()).filter((p) => p.status === "pending" && Date.now() >= new Date(p.matchDate).getTime() + 110 * 60 * 1000);
    for (const p of due.slice(0, 20)) {
      try {
        let status = (await settleFixtureBets(p, [p]))?.[0];
        if (!status) {
          if (Date.now() < new Date(p.matchDate).getTime() + 3 * 24 * 3600 * 1000) continue;
          status = "void";
        }
        await save([{ ...p, status, settledAt: new Date().toISOString() }]);
        done++;
      } catch { /* skúsi sa znova o 15 minút */ }
    }
  } finally {
    settling = false;
  }
  return done;
}

interface Row { status: V2Pick["status"]; odds: number; closingFair?: number }
function sum(rows: Row[]) {
  const s = rows.filter((p) => p.status === "won" || p.status === "lost");
  const c = rows.filter((p) => p.status !== "pending" && p.closingFair && p.closingFair > 1);
  return {
    n: s.length, won: s.filter((p) => p.status === "won").length,
    pending: rows.filter((p) => p.status === "pending").length,
    profit: r2(s.reduce((a, p) => a + (p.status === "won" ? p.odds - 1 : -1), 0)),
    clvN: c.length,
    /** O koľko % bol náš kurz lepší než férový kurz tesne pred výkopom (priemer). */
    clv: c.length ? r1((c.reduce((a, p) => a + p.odds / p.closingFair! - 1, 0) / c.length) * 100) : null,
  };
}

/** Porovnanie nového a terajšieho systému od rovnakého dňa (pre app.tiprion.com). */
export async function v2Summary() {
  const all = (await listAll()).sort((a, b) => b.matchDate.localeCompare(a.matchDate));
  const withAvg = all.filter((p) => p.avgOdds != null).map((p) => ({ ...p, odds: p.avgOdds! }));
  return { startedAt: V2_START, target: V2_TARGET, novy: sum(all), novyAvg: sum(withAvg), terajsi: sum(await tiprexPicksSince(V2_START)), picks: all.slice(0, 500) };
}
