import * as fs from "fs";
import * as path from "path";
import axios from "axios";
import { cachedRedis } from "./upstashCache";
import { scannedFixtures, isTopBook, FixtureOdds, fetchFixtureOdds } from "./surebets";
import { findOdds, marketProbabilityDetail, MarketOdds } from "./oddsMatcher";
import { settleFixtureBets } from "./tipEvaluator";
import { COUNTRY_NAME_SK } from "./teamNamesSk";
import { recordV2Pick } from "./tiprionV2";

// TIPREX (18. 11. 2026, Michal: „nový projekt vyhodnocovania stávok pre zahraničný trh, nie to isté ako TipRadar,
// špeciálny model, kurzy od 1,70, viac tipov denne“). Samostatný model (názov TIPREX = tip + rex, kráľ tipov, Michal 18. 11.; pracovne VERDIQ).
//
// Tip vznikne len vtedy, keď ho NEZÁVISLE potvrdia dvaja „sudcovia“:
//   1. sudca = štatistický model (šanca z predictor.ts, bez miešania so stávkovkami),
//   2. sudca = najostrejší trh – Pinnacle bez marže (od 19. 11. 2026 povinne; bez Pinnacle tip nevznikne).
// Kurz sa berie NAJVYŠŠÍ zo známych zahraničných stávkoviek (TOP_BOOKS zo surebetov: Bet365, Unibet, Betano…).
// Rozdiel oproti TipRadaru: kurz 1,70 – 3,20 (šanca zhruba 35 – 62 %), výsledná šanca 50 % model + 50 % Pinnacle,
// hodnota sa musí ukázať u OBOCH sudcov, z jedného typu trhu v zápase len 1 tip (počet tipov na zápas neobmedzený), viac tipov denne.
// Meria sa aj CLV – či sa kurz do výkopu pohol k nám (najlepší znak, či model nachádza skutočnú hodnotu).
// Zatiaľ len skúška: tipy sa ukladajú a vyhodnocujú samé, nikomu sa neposielajú, TipRadar sa nemení.

export const VQ_MIN_ODDS = 1.7;
export const VQ_MAX_ODDS = 3.2;
/** Hodnota podľa štatistického modelu aspoň +5 %. */
const MIN_EV_MODEL = 1.05;
/** Hodnota podľa Pinnacle (bez marže) aspoň +1 % – ostrý trh musí cenu tiež potvrdiť. */
const MIN_EV_SHARP = 1.01;
/** Výsledná hodnota (50 / 50) – pod +3 % to nestojí za to, nad +20 % je to skôr chyba v kurzoch. */
const MIN_EV = 1.03;
const MAX_EV = 1.2;
/** Model a Pinnacle sa nesmú rozchádzať o viac ako 12 bodov – inak model nevidí niečo podstatné. */
const MAX_GAP = 12;
/** Najvyšší kurz najviac o 8 % nad mediánom stávkoviek – vyšší býva chyba alebo starý kurz. */
const MAX_OVER_MEDIAN = 1.08;
/** 18. 11. 2026 (Michal): zo zápasu toľko tipov, koľko prejde – len nie dva z toho istého typu trhu. */
const MAX_PER_FIXTURE = 99; // 19. 11. 2026 1:53 (Michal): späť – viac tipov zo zápasu, z každého druhu 1 (najväčšia dôvera)
/** Tip musia ponúkať aspoň 3 známe zahraničné stávkovky (Bet365, Unibet, Betano…). */
const MIN_TOP_BOOKS = 2; // 19. 11. 2026 20:22 (Michal): Pinnacle + ďalšie 2 stávkovky stačia (predtým 3)
// 29. 12. 2026 (Michal): nové trhy TipRadaru („každého tímu“, všetky strely) TIPREX netipuje.
const SKIP_MARKETS = ["Góly každého tímu", "Rohy každého tímu", "Strely v zápase", "Strelec gólov", "Ofsajdy", "Vyššie držanie lopty", "Držanie lopty domácich", "Držanie lopty hostí"];

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useUpstash = Boolean(UPSTASH_URL && UPSTASH_TOKEN);
/** Čakajúce tipy (malý hash – číta sa každých 15 min) a vyhodnotené (číta sa len pri otvorení stránky). */
const PENDING_KEY = "tiprex_pending";
const DONE_KEY = "tiprex_done";
const FILE = path.join(__dirname, "..", "data", "tiprex.json");

export interface TiprexPick {
  id: string;
  fixtureId: number;
  matchDate: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  country: string;
  market: string;
  selection: string;
  /** Šanca štatistického modelu (%). */
  modelP: number;
  /** Šanca Pinnacle bez marže (%), prípadne medián stávkoviek. */
  sharpP: number;
  sharpSource: "Pinnacle" | "trh";
  /** Výsledná šanca 50 / 50 (%). */
  p: number;
  /** Najvyšší kurz zo známych stávkoviek a kde. */
  odds: number;
  book: string;
  medianOdds: number;
  /** Výsledná hodnota (p × kurz). */
  ev: number;
  recordedAt: string;
  /** Posledný férový kurz pred výkopom (Pinnacle / trh bez marže) – na CLV. */
  closingFair?: number;
  closingAt?: string;
  /** 19. 11. 2026: kontrola tipu podľa pravidiel platných od 19. 11. 20:25 (Pinnacle povinný, priemer Pinnacle + 2) – z posledného prehľadania kurzov. */
  recheck?: { pass: boolean; odds?: number; reason?: string; at: string };
  status: "pending" | "won" | "lost" | "void";
  settledAt?: string;
  /** 6. 12. 2026: kedy Michal poslal tip do Telegram kanála TIPRION (tlačidlo v app.tiprion.com). */
  sentAt?: string;
  /** 7. 12. 2026: id správy s tipom v kanáli (výsledok ide ako odpoveď na ňu) a kedy bol poslaný výsledok. */
  tgMessageId?: number;
  /** 7. 12. 2026 (Michal): poradové číslo poslaného tipu v daný deň – „TIPRION TIP 1, 2…“ */
  tipNo?: number;
  resultSentAt?: string;
  /** 12. 12. 2026: verejná skupina TIPRION Free – len text, poslané ručne tlačidlom */
  freeSentAt?: string;
  freeResultSentAt?: string;
  /** Len pri čítaní: handicap zapísaný pred opravou 26. 12. 2026 (away = opravená hranica aj výsledok, home = platí, len šanca Pinnacle nie). */
  oldHcp?: "home" | "away";
  freeTgMessageId?: number;
}

async function redis(command: (string | number)[]): Promise<any> {
  return cachedRedis(command, async (c) => {
    const res = await axios.post(UPSTASH_URL!, c, { headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }, timeout: 20000 });
    return res.data?.result;
  });
}
type Bucket = "pending" | "done";
const keyOf = (b: Bucket) => (b === "pending" ? PENDING_KEY : DONE_KEY);
function readFile(): Record<Bucket, Record<string, TiprexPick>> {
  try { const d = JSON.parse(fs.readFileSync(FILE, "utf8")); return { pending: d.pending ?? {}, done: d.done ?? {} }; }
  catch { return { pending: {}, done: {} }; }
}
function writeFile(d: Record<Bucket, Record<string, TiprexPick>>): void {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(d));
}
/** 18. 11. 2026 23:30 (Michal): ženské súťaže (ženská Liga majstrov) do TIPREXU nepatria – tipy sa nezapisujú ani nerátajú (v databáze ostávajú). */
/** Minimálny počet odohraných zápasov v sezóne pri oboch tímoch (TipRadar má 3 / 5). */
const TIPREX_MIN_GAMES = 10; // 5. 12. 2026 (Michal): 10 zápasov (predtým 8)
const isWomenLeague = (league: string) => /women|ženy|\(ž\.\)/i.test(league || "");
/**
 * 26. 12. 2026: do opravy zápisu z API (normalizeFixtureHcp) sa hranica HOSTÍ pri ázijskom handicape čítala s opačným znamienkom
 * (API ju píše z pohľadu domácich). Tipy na hostí majú preto kurz opačnej hranice a férová šanca Pinnacle je pri handicapoch
 * oboch strán zle spárovaná.
 * Michal 27. 12. 0:09 („B“): 65 vyhodnotených tipov na hostí OSTÁVA v štatistikách so správnou hranicou a výsledkom.
 * Opravuje sa len pri čítaní, v databáze je pôvodný záznam. Handicap 0 má obe hranice rovnaké.
 */
const HCP_FIX_AT = "2026-12-26T17:50:00Z";
const HCP_LINE = /^(.*) ([+−-])(\d+(?:\.\d+)?)$/;
const isOldHcp = (p: TiprexPick): boolean =>
  p.market.startsWith("Ázijský handicap") && p.recordedAt < HCP_FIX_AT && parseFloat(p.selection.match(HCP_LINE)?.[3] ?? "0") !== 0;
const isOldAwayHcp = (p: TiprexPick): boolean => isOldHcp(p) && p.selection.match(HCP_LINE)?.[1] === p.awayTeam;
/** Tipy, pri ktorých sa so správnou hranicou mení výsledok (prepočet z výsledkov API 26. 12. 2026); ostatné ostávajú. */
const HCP_FIXED_STATUS: Record<string, "lost" | "void"> = {
  "Eintracht Frankfurt|1899 Hoffenheim": "lost", "FC Zurich|FC ST. Gallen": "lost", "Gent|FK Crvena Zvezda": "lost",
  "Southampton|Middlesbrough": "lost", "Empoli|Hellas Verona": "lost", "Eintracht Braunschweig|VfL Wolfsburg": "lost",
  "Vitoria|Santos": "lost", "Brentford|Manchester City": "lost", "Brighton|Everton": "lost",
  "RAAL La Louvière|Antwerp": "void",
  "AZ Alkmaar|PSV Eindhoven": "lost", "Barnsley|Milton Keynes Dons": "lost", "Standard Liege|Anderlecht": "lost",
};
function fixOldHcp(p: TiprexPick): TiprexPick {
  if (!isOldHcp(p)) return p;
  const out: TiprexPick = { ...p, oldHcp: "home" };
  if (p.closingAt && p.closingAt < HCP_FIX_AT) { delete out.closingFair; delete out.closingAt; } // férový kurz zo zlej dvojice
  if (!isOldAwayHcp(p)) return out;
  out.oldHcp = "away";
  out.selection = p.selection.replace(HCP_LINE, (_m, team, sign, n) => `${team} ${sign === "+" ? "−" : "+"}${n}`);
  out.status = HCP_FIXED_STATUS[`${p.homeTeam}|${p.awayTeam}`] ?? p.status;
  return out;
}
/** 27. 12. 2026 (Michal): handicap kariet je vypnutý a jeho tipy (15, −6,55 j.) nejdú do zoznamu ani štatistík; v databáze ostávajú. Na tiprion.com je o tom poznámka. */
const isOffMarket = (p: TiprexPick): boolean => p.market === "Ázijský handicap – karty";
/** `withOff` = aj vypnuté trhy (len na vyhodnotenie čakajúcich). */
async function listPicks(b: Bucket, withOff = false): Promise<TiprexPick[]> {
  // 19. 11. 2026 22:36 (Michal): tipy spred nových pravidiel, ktoré by podľa nich neprešli, sa vymažú zo zoznamu aj štatistík
  // (v databáze ostávajú – recheck.pass === false). Nové tipy recheck nemajú, tých sa to netýka.
  const all = (await listPicksRaw(b)).filter((p) => !isWomenLeague(p.league) && !(p.recheck && !p.recheck.pass && p.recordedAt < "2026-11-19T19:35:00Z"));
  // 19. 11. 2026 (Michal): aj spätne z každého druhu trhu v zápase len 1 tip – ten s najväčšou dôverou (ostatné v databáze ostávajú).
  const best = new Map<string, TiprexPick>();
  for (const p of all) {
    const k = `${p.fixtureId}|${typeOf(p.market)}`;
    const cur = best.get(k);
    if (!cur || p.p > cur.p || (p.p === cur.p && p.ev > cur.ev)) best.set(k, p);
  }
  // čakajúce sa po vyhodnotení ukladajú späť – tie sa nemenia
  const picks = [...best.values()].filter((p) => withOff || !isOffMarket(p));
  return b === "done" ? picks.map(fixOldHcp) : picks;
}
async function listPicksRaw(b: Bucket): Promise<TiprexPick[]> {
  if (!useUpstash) return Object.values(readFile()[b]);
  const flat: string[] = (await redis(["HGETALL", keyOf(b)])) ?? [];
  const out: TiprexPick[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) { try { out.push(JSON.parse(flat[i + 1])); } catch { /* poškodený */ } }
  return out;
}
async function savePicks(b: Bucket, picks: TiprexPick[]): Promise<void> {
  if (!picks.length) return;
  if (!useUpstash) { const d = readFile(); for (const p of picks) d[b][p.id] = p; writeFile(d); return; }
  const args: string[] = [];
  for (const p of picks) args.push(p.id, JSON.stringify(p));
  await redis(["HSET", keyOf(b), ...args]);
}
async function removePending(ids: string[]): Promise<void> {
  if (!ids.length) return;
  if (!useUpstash) { const d = readFile(); for (const id of ids) delete d.pending[id]; writeFile(d); return; }
  await redis(["HDEL", PENDING_KEY, ...ids]);
}
/** Zápasy, z ktorých sa už tipy vyberali (aby sa pri opakovanej analýze nezapísali dvakrát). */
const doneFixtures = new Set<number>();
/** Stav analýzy dnešných zápasov pre stránku (18. 11. 2026): kedy sa analyzoval a koľko tipov z neho vyšlo. */
const analyzed = new Map<number, { at: string; picks: number; note?: string }>();

// ---------- Kurzy jednotlivých stávkoviek ----------

/** Kurzy zápasu rozdelené podľa stávkovky (pre findOdds: bookmakers = 1). */
function oddsByBook(f: FixtureOdds): Map<string, MarketOdds[]> {
  const out = new Map<string, MarketOdds[]>();
  for (const bet of Object.values(f.bets)) {
    for (const [value, list] of Object.entries(bet.values)) {
      for (const o of list) {
        const arr = out.get(o.book) ?? [];
        arr.push({ bet: bet.name, value, odd: o.odd, bookmakers: 1 });
        out.set(o.book, arr);
      }
    }
  }
  return out;
}
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export interface PriceView { best: number; book: string; median: number; sharpP: number; sharpSource: "Pinnacle" | "trh"; avg3?: number; avgBooks?: string }
/** 19. 11. 2026 20:23 (Michal): kurz tipu = priemer z 3 stávkoviek – Pinnacle + 2 ďalšie (2 najvyššie kurzy zo známych zahraničných). */
function avgOf3(prices: { book: string; odd: number }[], top: { book: string; odd: number }[]): { avg3?: number; avgBooks?: string } {
  const pin = prices.find((p) => /^pinnacle$/i.test(p.book.trim()));
  if (!pin || top.length < 2) return {};
  const two = [...top].sort((a, b) => b.odd - a.odd).slice(0, 2);
  return { avg3: (pin.odd + two[0].odd + two[1].odd) / 3, avgBooks: `priemer: Pinnacle ${pin.odd.toFixed(2)}, ${two.map((x) => `${x.book} ${x.odd.toFixed(2)}`).join(", ")}` };
}

function priceView(books: Map<string, MarketOdds[]>, pick: { market: string; selection: string }, home: string, away: string): PriceView | null {
  const prices: { book: string; odd: number }[] = [];
  const fairs: number[] = [];
  let pin: number | null = null;
  for (const [book, odds] of books) {
    const m = findOdds(odds, pick, home, away);
    if (!m) continue;
    prices.push({ book, odd: m.odd });
    const d = marketProbabilityDetail(odds, pick, home, away);
    if (d?.devig) {
      fairs.push(d.prob);
      if (/^pinnacle$/i.test(book.trim())) pin = d.prob;
    }
  }
  const top = prices.filter((p) => isTopBook(p.book) && !/^pinnacle$/i.test(p.book.trim()));
  // 18. 11. 2026 (Michal): len tipy, ktoré sa naozaj dajú podať v zahraničí – presne tento tip
  // musia ponúkať aspoň 3 známe zahraničné stávkovky (bez Pinnacle).
  if (top.length < MIN_TOP_BOOKS) return null;
  let sharpP: number, sharpSource: "Pinnacle" | "trh";
  if (pin != null) { sharpP = pin; sharpSource = "Pinnacle"; }
  else if (fairs.length >= 3) { sharpP = median(fairs); sharpSource = "trh"; }
  else return null;
  const bestTop = [...top].sort((a, b) => b.odd - a.odd)[0];
  return { best: bestTop.odd, book: bestTop.book, median: median(prices.map((p) => p.odd)), sharpP, sharpSource, ...avgOf3(prices, top) };
}

/** Skupina trhu – z jednej skupiny v zápase len 1 tip (handicap na rohy patrí k rohom, gólový handicap k výsledku). */
const typeOf = (market: string) => {
  const m = market.toLowerCase();
  if (m.includes("rohy")) return "Rohy";
  if (m.includes("karty")) return "Karty";
  if (m.includes("strely")) return "Strely";
  if (m === "ázijský handicap") return "Výsledok";
  return market.split(" ")[0];
};

// ---------- Ázijský handicap (18. 11. 2026, Michal: „handicapy by boli fajn – góly, rohy, karty, strely“) ----------
// Hodnota strany: „Home -1.5“ / „Away +1.5“ (API-Football). Len celé a polovičné hranice (štvrtinové sa delia na dve stávky).
type HcpKind = "goals" | "corners" | "cards" | "shots";
const HCP_MARKET: Record<HcpKind, string> = { goals: "Ázijský handicap", corners: "Ázijský handicap – rohy", cards: "Ázijský handicap – karty", shots: "Ázijský handicap – strely na bránu" };
function isHcpBet(name: string, kind: HcpKind): boolean {
  const b = name.toLowerCase();
  if (!/asian handicap|handicap asian/.test(b) || /(1st|2nd|first|second|half)/.test(b)) return false;
  if (kind === "corners") return /corner/.test(b);
  if (kind === "cards") return /card|booking/.test(b) && !/point/.test(b);
  if (kind === "shots") return /shot/.test(b) && /target|goal/.test(b);
  return !/(corner|card|booking|shot|foul|offside)/.test(b);
}
function parseHcp(v: string): { side: "home" | "away"; line: number } | null {
  const m = String(v).trim().match(/^(home|away)\s*([+-]?\d+(?:\.\d+)?)$/i);
  if (!m) return null;
  const line = parseFloat(m[2]);
  if (!isFinite(line) || Math.abs((Math.abs(line) % 1) - 0.25) < 0.01 || Math.abs((Math.abs(line) % 1) - 0.75) < 0.01) return null;
  return { side: m[1].toLowerCase() as "home" | "away", line };
}
/** Kurzy jednej stávkovky pre stranu (side, line) a opačnú stranu (druhý tím, −line). */
function hcpOdds(f: FixtureOdds, kind: HcpKind, side: "home" | "away", line: number): Map<string, { own?: number; opp?: number }> {
  const out = new Map<string, { own?: number; opp?: number }>();
  for (const bet of Object.values(f.bets)) {
    if (!isHcpBet(bet.name, kind)) continue;
    for (const [value, list] of Object.entries(bet.values)) {
      const h = parseHcp(value);
      if (!h) continue;
      const isOwn = h.side === side && Math.abs(h.line - line) < 0.001;
      const isOpp = h.side !== side && Math.abs(h.line + line) < 0.001;
      if (!isOwn && !isOpp) continue;
      for (const o of list) {
        const e = out.get(o.book) ?? {};
        if (isOwn) e.own = Math.max(e.own ?? 0, o.odd); else e.opp = Math.max(e.opp ?? 0, o.odd);
        out.set(o.book, e);
      }
    }
  }
  return out;
}
function hcpPriceView(f: FixtureOdds, kind: HcpKind, side: "home" | "away", line: number): PriceView | null {
  const books = hcpOdds(f, kind, side, line);
  const prices: { book: string; odd: number }[] = [];
  const fairs: number[] = [];
  let pin: number | null = null;
  for (const [book, o] of books) {
    if (!o.own) continue;
    prices.push({ book, odd: o.own });
    if (o.opp) {
      const fair = (1 / o.own) / (1 / o.own + 1 / o.opp) * 100;
      fairs.push(fair);
      if (/^pinnacle$/i.test(book.trim())) pin = fair;
    }
  }
  const top = prices.filter((p) => isTopBook(p.book) && !/^pinnacle$/i.test(p.book.trim()));
  if (top.length < MIN_TOP_BOOKS) return null;
  let sharpP: number, sharpSource: "Pinnacle" | "trh";
  if (pin != null) { sharpP = pin; sharpSource = "Pinnacle"; }
  else if (fairs.length >= 3) { sharpP = median(fairs); sharpSource = "trh"; }
  else return null;
  const bestTop = [...top].sort((a, b) => b.odd - a.odd)[0];
  return { best: bestTop.odd, book: bestTop.book, median: median(prices.map((p) => p.odd)), sharpP, sharpSource, ...avgOf3(prices, top) };
}
const fmtHcp = (line: number) => `${line > 0 ? "+" : "−"}${Math.abs(line)}`;

/** Rozdelenie počtu (Poisson alebo negatívne binomické podľa rozptylu) – pmf[0..max]. */
function countPmf(mean: number, varRatio: number, max = 40): number[] {
  const out: number[] = [];
  if (!(varRatio > 1.02)) {
    let p = Math.exp(-mean);
    for (let k = 0; k <= max; k++) { out.push(p); p = (p * mean) / (k + 1); }
    return out;
  }
  const r = mean / (varRatio - 1), q = 1 / varRatio; // NB: priemer = r(1−q)/q
  let p = Math.pow(q, r);
  for (let k = 0; k <= max; k++) { out.push(p); p = p * ((k + r) / (k + 1)) * (1 - q); }
  return out;
}
interface LineModelLite { market: string; mean: number; varRatio: number; calibration: number }
/** Šanca (%) na handicap strany z modelov tímov – bez vrátených stávok (pri celej hranici). */
function teamHcpChance(home: LineModelLite, away: LineModelLite, side: "home" | "away", line: number): number | null {
  const ph = countPmf(home.mean, home.varRatio), pa = countPmf(away.mean, away.varRatio);
  let win = 0, push = 0, lose = 0;
  for (let h = 0; h < ph.length; h++) for (let a = 0; a < pa.length; a++) {
    const d = (side === "home" ? h - a : a - h) + line;
    const w = ph[h] * pa[a];
    if (Math.abs(d) < 1e-9) push += w; else if (d > 0) win += w; else lose += w;
  }
  if (win + lose <= 0) return null;
  const raw = (win / (win + lose)) * 100;
  const k = Math.min(1, home.calibration || 1, away.calibration || 1);
  return 50 + k * (raw - 50);
}
const TEAM_HCP: { kind: HcpKind; home: string; away: string }[] = [
  { kind: "corners", home: "Rohy domácich", away: "Rohy hostí" },
  { kind: "cards", home: "Karty domácich", away: "Karty hostí" },
  { kind: "shots", home: "Strely na bránu domácich", away: "Strely na bránu hostí" },
];
/** 27. 12. 2026 (Michal, tabuľka Podľa trhu): handicap kariet sa už netipuje (15 tipov, 4 vyšli, −6,55 j.); staré tipy ostávajú v štatistikách. */
const HCP_OFF: HcpKind[] = ["cards"];
/** Hranice handicapu, ktoré stávkovky pri zápase naozaj ponúkajú (z pohľadu domácich). */
function offeredHcpLines(f: FixtureOdds, kind: HcpKind): number[] {
  const set = new Set<number>();
  for (const bet of Object.values(f.bets)) {
    if (!isHcpBet(bet.name, kind)) continue;
    for (const value of Object.keys(bet.values)) {
      const h = parseHcp(value);
      if (h) set.add(h.side === "home" ? h.line : -h.line);
    }
  }
  return [...set];
}

type Cand = { market: string; selection: string; probability: number; blendModel?: number };

/**
 * Pri automatickej analýze zápasu (~65 min pred výkopom) vyberie tipy TIPREX a uloží ich.
 * Kurzy berie z posledného prehľadania surebetov (každú hodinu, dnešné zápasy 15 súťaží).
 */
export async function recordTiprexPicks(
  fixture: { fixtureId: number; matchDate: string; homeTeam: string; awayTeam: string; league: string },
  candidates: Cand[],
  trackOnly: Cand[] = [],
  lineModels: LineModelLite[] = [],
  seasonGames?: { home?: number; away?: number }
): Promise<number> {
  if (isWomenLeague(fixture.league)) return 0;
  // 18. 11. 2026 23:35 (Michal): TIPREX len pri tímoch s dostatkom dát – oba tímy aspoň TIPREX_MIN_GAMES zápasov v sezóne.
  const minGames = Math.min(Number(seasonGames?.home ?? 0), Number(seasonGames?.away ?? 0));
  if (seasonGames && minGames < TIPREX_MIN_GAMES) {
    analyzed.set(fixture.fixtureId, { at: new Date().toISOString(), picks: 0, note: `málo dát – ${minGames} zápasov v sezóne (treba aspoň ${TIPREX_MIN_GAMES})` });
    return 0;
  }
  const scanned = scannedFixtures().find((x) => x.fixtureId === fixture.fixtureId);
  if (!scanned) { analyzed.set(fixture.fixtureId, { at: new Date().toISOString(), picks: 0, note: "bez kurzov zahraničných stávkoviek" }); return 0; }
  if (doneFixtures.has(fixture.fixtureId)) return 0;
  doneFixtures.add(fixture.fixtureId);
  // 27. 12. 2026: kurzy si pred výberom tipu vypýtame nanovo – hodinové prehľadanie môže byť až 60 minút staré. Keď to nejde, platí prehľadanie.
  const fresh = await fetchFixtureOdds({ fixtureId: fixture.fixtureId, league: scanned.league, country: scanned.country, date: scanned.date, home: scanned.home, away: scanned.away }).catch(() => null);
  const f = fresh ?? scanned;
  const books = oddsByBook(f);
  const seen = new Set<string>();
  const found: TiprexPick[] = [];
  const now = new Date().toISOString();
  // Kandidáti: trhy modelu (s kurzami cez findOdds) + ázijské handicapy (góly z modelu gólov, rohy/karty/strely z modelov tímov).
  const priced: { market: string; selection: string; modelP: number; pv: PriceView }[] = [];
  for (const c of [...(candidates ?? []), ...(trackOnly ?? [])]) {
    if (!c?.market || SKIP_MARKETS.includes(c.market) || c.market.startsWith("Handicap")) continue; // 20. 11. 2026: TIPREX ostáva pri ázijských handicapoch
    const key = `${c.market}|${c.selection}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const modelP = typeof c.blendModel === "number" ? c.blendModel : Number(c.probability);
    if (!isFinite(modelP) || modelP <= 0 || modelP >= 100) continue;
    let pv: PriceView | null = null;
    if (c.market === "Ázijský handicap") {
      const m = String(c.selection).match(/^(.*) ([+−-])(\d+(?:\.\d+)?)$/);
      if (!m) continue;
      const side = m[1] === fixture.homeTeam ? "home" : m[1] === fixture.awayTeam ? "away" : null;
      if (!side) continue;
      pv = hcpPriceView(f, "goals", side, (m[2] === "+" ? 1 : -1) * parseFloat(m[3]));
    } else {
      pv = priceView(books, c, fixture.homeTeam, fixture.awayTeam);
    }
    if (pv) priced.push({ market: c.market, selection: String(c.selection), modelP, pv });
  }
  for (const t of TEAM_HCP) {
    if (HCP_OFF.includes(t.kind)) continue;
    const hm = lineModels.find((m) => m.market === t.home), am = lineModels.find((m) => m.market === t.away);
    if (!hm || !am || !(hm.mean > 0) || !(am.mean > 0)) continue;
    for (const homeLine of offeredHcpLines(f, t.kind)) {
      for (const side of ["home", "away"] as const) {
        const line = side === "home" ? homeLine : -homeLine;
        const modelP = teamHcpChance(hm, am, side, line);
        const pv = modelP == null ? null : hcpPriceView(f, t.kind, side, line);
        if (modelP == null || !pv) continue;
        priced.push({ market: HCP_MARKET[t.kind], selection: `${side === "home" ? fixture.homeTeam : fixture.awayTeam} ${fmtHcp(line)}`, modelP, pv });
      }
    }
  }
  // 27. 12. 2026: nový systém na tichú skúšku (src/tiprionV2.ts) – terajšie tipy neovplyvňuje
  await recordV2Pick({ ...fixture, league: fixture.league || f.league }, f.country, priced).catch((err) => console.error("TIPRION – nový systém:", err?.message ?? err));
  for (const { market, selection, modelP, pv } of priced) {
    // 19. 11. 2026 20:21 (Michal): Pinnacle POVINNE – tip len z trhov, ktoré má Pinnacle; ten istý tip (rovnaká hranica)
    // musia mať aj aspoň 2 ďalšie zahraničné stávkovky (MIN_TOP_BOOKS). Medián „trh“ bez Pinnacle sa už na nové tipy nepoužíva (len na CLV starých).
    if (pv.sharpSource !== "Pinnacle" || pv.avg3 == null) continue;
    const odds = pv.avg3; // 19. 11. 2026 20:23 (Michal): priemer Pinnacle + 2 stávkovky, nie najvyšší kurz
    if (odds < VQ_MIN_ODDS || odds > VQ_MAX_ODDS) continue;
    if (odds > pv.median * MAX_OVER_MEDIAN) continue;
    if (Math.abs(modelP - pv.sharpP) > MAX_GAP) continue;
    if ((modelP / 100) * odds < MIN_EV_MODEL) continue;
    if ((pv.sharpP / 100) * odds < MIN_EV_SHARP) continue;
    const p = (modelP + pv.sharpP) / 2;
    const ev = (p / 100) * odds;
    if (ev < MIN_EV || ev > MAX_EV) continue;
    found.push({
      id: `${fixture.fixtureId}|${market}|${selection}`,
      fixtureId: fixture.fixtureId, matchDate: fixture.matchDate, homeTeam: fixture.homeTeam, awayTeam: fixture.awayTeam,
      league: fixture.league || f.league, country: f.country,
      market, selection,
      modelP: Math.round(modelP * 10) / 10, sharpP: Math.round(pv.sharpP * 10) / 10, sharpSource: pv.sharpSource,
      p: Math.round(p * 10) / 10, odds: Math.round(odds * 100) / 100, book: pv.avgBooks ?? pv.book, medianOdds: Math.round(pv.median * 100) / 100,
      ev: Math.round(ev * 1000) / 1000, recordedAt: now, status: "pending",
    });
  }
  // 19. 11. 2026 (Michal): z každého druhu trhu (góly, rohy, karty…) len 1 tip – ten s najväčšou dôverou (p), pri zhode vyššia hodnota.
  found.sort((a, b) => b.p - a.p || b.ev - a.ev);
  const types = new Set<string>();
  const chosen: TiprexPick[] = [];
  for (const pk of found) {
    const t = typeOf(pk.market);
    if (types.has(t)) continue;
    types.add(t);
    chosen.push(pk);
    if (chosen.length >= MAX_PER_FIXTURE) break;
  }
  await savePicks("pending", chosen);
  analyzed.set(fixture.fixtureId, { at: now, picks: chosen.length });
  // 7. 12. 2026 (Michal): upozornenie adminovi, že je nový tip TIPRION na poslanie klientom.
  if (chosen.length) void tiprionAlert(tiprexAlertText(chosen)).catch(() => {});
  return chosen.length;
}

/** 7. 12. 2026: text upozornenia pre Michala (nový tip TIPRION na poslanie). */
function tiprexAlertText(picks: TiprexPick[], test = false): string {
  const p0 = picks[0];
  const ko = new Date(p0.matchDate).toLocaleTimeString("sk-SK", { timeZone: "Europe/Bratislava", hour: "2-digit", minute: "2-digit" });
  const e = (t: string) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = picks.map((pk) => `• ${e(pk.market)}: ${e(pk.selection)} @ ${Number(pk.odds).toFixed(2).replace(".", ",")}`).join("\n");
  return `${test ? "🧪 <b>SKÚŠKA</b> (tento tip už bol)\n" : ""}⭐ <b>TIPRION – nový tip na poslanie</b>\n${e(p0.homeTeam)} – ${e(p0.awayTeam)}\n${e(p0.league)} · výkop ${ko}\n${lines}\n\nPošli ho klientom: app.tiprion.com`;
}

/** 7. 12. 2026 (Michal „vyskúšať na nečisto“): skúšobné upozornenie s posledným tipom. */
export async function tiprexTestAlert(): Promise<boolean> {
  const all = [...(await listPicks("pending")), ...(await listPicks("done"))].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  if (!all.length) throw new Error("Zatiaľ nie je žiadny tip na ukážku.");
  const picks = all.filter((p) => p.fixtureId === all[0].fixtureId);
  return tiprionAlert(tiprexAlertText(picks, true), true);
}

/** 7. 12. 2026 (Michal „prečo TipRadaru“): upozornenie posiela bot TIPRION do Michalovho súkromného chatu
 *  (TELEGRAM_ADMIN_CHAT_ID – ID používateľa je rovnaké pre všetkých botov; Michal musí v @TiprionBot stlačiť Štart).
 *  19. 12. 2026 (Michal „prečo mi chodia do bota TipRadar aj tipy pre tiprion“): záloha cez bota TipRadaru ZRUŠENÁ –
 *  správy TIPRION idú LEN cez bota TIPRION; keď to nejde, nepošle sa nič (chyba sa zapíše do logu). */
export async function tiprionAlert(text: string, strict = false): Promise<boolean> {
  const admin = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!process.env.TIPRION_TELEGRAM_BOT_TOKEN || !admin) {
    if (strict) throw new Error("V Renderi chýba TIPRION_TELEGRAM_BOT_TOKEN alebo TELEGRAM_ADMIN_CHAT_ID.");
    console.warn("[TIPRION] upozornenie neodoslané – chýba TIPRION_TELEGRAM_BOT_TOKEN alebo TELEGRAM_ADMIN_CHAT_ID");
    return false;
  }
  try { await tgApi("sendMessage", { chat_id: admin, text, parse_mode: "HTML", disable_web_page_preview: true }); return true; }
  catch (e: any) {
    if (strict) {
      let bot = "bota TIPRION"; try { const me = await tgApi("getMe"); if (me?.username) bot = "@" + me.username; } catch { /* nič */ }
      throw new Error(`Bot ${bot} ti ešte nemôže písať – otvor ho v Telegrame a stlač Štart (Start), potom skús znova.`);
    }
    console.warn("[TIPRION] upozornenie neodoslané:", e?.message);
    return false;
  }
}

/** Pravidlá výberu (od 19. 11. 2026 20:23): vráti dôvod vyradenia, alebo null keď tip prejde. */
function ruleFail(modelP: number, pv: PriceView): string | null {
  if (pv.sharpSource !== "Pinnacle") return "Pinnacle tip neponúka";
  if (pv.avg3 == null) return "chýba Pinnacle + 2 stávkovky";
  const odds = pv.avg3;
  if (odds < VQ_MIN_ODDS) return "priemerný kurz pod 1,70";
  if (odds > VQ_MAX_ODDS) return "priemerný kurz nad 3,20";
  if (Math.abs(modelP - pv.sharpP) > MAX_GAP) return "model a Pinnacle sa rozchádzajú";
  if ((modelP / 100) * odds < MIN_EV_MODEL) return "malá hodnota podľa modelu";
  if ((pv.sharpP / 100) * odds < MIN_EV_SHARP) return "malá hodnota podľa Pinnacle";
  const ev = (((modelP + pv.sharpP) / 2) / 100) * odds;
  if (ev < MIN_EV) return "malá hodnota";
  if (ev > MAX_EV) return "podozrivo vysoká hodnota";
  return null;
}

export function closingView(f: FixtureOdds, p: Pick<TiprexPick, "market" | "selection" | "homeTeam" | "awayTeam">): PriceView | null {
  const kind = (Object.keys(HCP_MARKET) as HcpKind[]).find((k) => HCP_MARKET[k] === p.market);
  if (!kind) return priceView(oddsByBook(f), p, p.homeTeam, p.awayTeam);
  const m = p.selection.match(/^(.*) ([+−-])(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const side = m[1] === p.homeTeam ? "home" : m[1] === p.awayTeam ? "away" : null;
  return side ? hcpPriceView(f, kind, side, (m[2] === "+" ? 1 : -1) * parseFloat(m[3])) : null;
}

/** Po každom prehľadaní kurzov: posledný férový kurz pred výkopom (na CLV). */
export async function updateTiprexClosing(): Promise<void> {
  const fixtures = scannedFixtures();
  if (!fixtures.length) return;
  const pending = (await listPicks("pending")).filter((p) => new Date(p.matchDate).getTime() > Date.now());
  const changed: TiprexPick[] = [];
  for (const p of pending) {
    const f = fixtures.find((x) => x.fixtureId === p.fixtureId);
    if (!f) continue;
    const pv = closingView(f, p);
    if (!pv) { p.recheck = { pass: false, reason: "tip už neponúkajú 2 stávkovky", at: new Date().toISOString() }; changed.push(p); continue; }
    const fail = ruleFail(p.modelP, pv);
    p.recheck = { pass: !fail, ...(pv.avg3 ? { odds: Math.round(pv.avg3 * 100) / 100 } : {}), ...(fail ? { reason: fail } : {}), at: new Date().toISOString() };
    if (!(pv.sharpP > 0)) { changed.push(p); continue; }
    p.closingFair = Math.round((100 / pv.sharpP) * 100) / 100;
    p.closingAt = new Date().toISOString();
    changed.push(p);
  }
  // 18. 12. 2026: férový kurz pred výkopom sa doteraz NEUKLADAL (CLV mal 1 tip zo 131) – uloží sa len closingFair/closingAt
  // do čerstvo načítaného tipu, aby sa neprepísalo nič iné (napr. poslanie do Telegramu v tej istej chvíli).
  const withClose = changed.filter((p) => p.closingFair);
  if (withClose.length) {
    const fresh = new Map((await listPicksRaw("pending")).map((x) => [x.id, x] as const));
    const upd = withClose.map((p): TiprexPick | null => { const x = fresh.get(p.id); return x && x.status === "pending" ? { ...x, closingFair: p.closingFair, closingAt: p.closingAt } : null; }).filter((x): x is TiprexPick => !!x);
    await savePicks("pending", upd);
  }
  // 19. 11. 2026 (Michal: „nevieš zistiť, či by prešli“): tipy z doby pred novými pravidlami, ktorých zápas sa začal skôr,
  // než prebehla kontrola – dopočíta sa z posledných predzápasových kurzov priamo z API (každý zápas raz).
  const old = (await listPicks("pending")).concat(await listPicks("done").catch(() => [] as TiprexPick[]))
    .filter((p) => !p.recheck && p.recordedAt < "2026-11-19T19:35:00Z" && Date.now() - new Date(p.matchDate).getTime() < 3 * 24 * 3600 * 1000)
    .slice(0, 20);
  const byFx = new Map<number, FixtureOdds | null>();
  const late: TiprexPick[] = [];
  for (const p of old) {
    if (!byFx.has(p.fixtureId)) {
      byFx.set(p.fixtureId, await fetchFixtureOdds({ fixtureId: p.fixtureId, league: p.league, country: p.country, date: p.matchDate, home: p.homeTeam, away: p.awayTeam }).catch(() => null));
    }
    const f = byFx.get(p.fixtureId);
    const pv = f ? closingView(f, p) : null;
    const fail = pv ? ruleFail(p.modelP, pv) : "kurzy pred výkopom sa nedajú zistiť";
    p.recheck = { pass: !fail, ...(pv?.avg3 ? { odds: Math.round(pv.avg3 * 100) / 100 } : {}), ...(fail ? { reason: fail } : {}), at: new Date().toISOString() };
    late.push(p);
  }
  if (late.length) {
    await savePicks("pending", late.filter((p) => p.status === "pending"));
    const doneOnes = late.filter((p) => p.status !== "pending");
    if (doneOnes.length) await savePicks("done", doneOnes);
  }
}

let settling = false;
/** Vyhodnotí odohrané zápasy (každých 15 minút). */
/** 22. 11. 2026: raz prepočíta už vyhodnotené TIPREX tipy na karty – aj s druhými žltými (API ich ráta ako červené). */
// v2: prvý beh (s prvou verziou opravy) nastavil príznak skôr, než sa druhé žlté rátali správne.
const RESETTLE_CARDS_KEY = "tiprex_migr_second_yellow_1122_v2";
let resettledCards = false;
export async function resettleTiprexCardsOnce(): Promise<number> {
  if (resettledCards) return 0;
  resettledCards = true;
  if (useUpstash && (await redis(["GET", RESETTLE_CARDS_KEY]))) return 0;
  const done = (await listPicksRaw("done")).filter((p) => /karty|Karty/.test(p.market) && (p.status === "won" || p.status === "lost"));
  const byFixture = new Map<number, TiprexPick[]>();
  for (const p of done) byFixture.set(p.fixtureId, [...(byFixture.get(p.fixtureId) ?? []), p]);
  let changed = 0;
  for (const [, picks] of byFixture) {
    try {
      const out = await settleFixtureBets(picks[0], picks);
      if (!out) continue;
      const upd = picks.filter((p, i) => out[i] !== p.status && (p.status = out[i], true));
      if (upd.length) { await savePicks("done", upd); changed += upd.length; }
    } catch { /* ďalší zápas */ }
  }
  if (useUpstash) await redis(["SET", RESETTLE_CARDS_KEY, new Date().toISOString()]);
  return changed;
}

/**
 * 22. 11. 2026 20:55 (Michal): Bahia – Coritiba (21. 11.) malo 5 žltých (hráč s 2 žltými), API udalosti druhú žltú
 * neukázali, takže automatický prepočet tip „Karty: Under 4.5“ neopravil → ručne na prehru (raz).
 */
const FIX_BAHIA_KEY = "tiprex_fix_bahia_coritiba_1121";
export async function fixBahiaCoritibaOnce(): Promise<number> {
  if (useUpstash && (await redis(["GET", FIX_BAHIA_KEY]))) return 0;
  const picks = (await listPicksRaw("done")).filter((p) => /bahia/i.test(p.homeTeam) && /coritiba/i.test(p.awayTeam)
    && p.market === "Karty" && /under\s*4[.,]5/i.test(p.selection) && String(p.matchDate).startsWith("2026-11-2") && p.status !== "lost");
  picks.forEach((p) => { p.status = "lost"; });
  if (picks.length) await savePicks("done", picks);
  if (useUpstash) await redis(["SET", FIX_BAHIA_KEY, new Date().toISOString()]);
  return picks.length;
}

export async function settleTiprex(): Promise<number> {
  if (settling) return 0;
  settling = true;
  let done = 0;
  try {
    const due = (await listPicks("pending", true)).filter((p) => Date.now() >= new Date(p.matchDate).getTime() + 110 * 60 * 1000);
    const byFixture = new Map<number, TiprexPick[]>();
    for (const p of due) byFixture.set(p.fixtureId, [...(byFixture.get(p.fixtureId) ?? []), p]);
    for (const [, picks] of [...byFixture].slice(0, 20)) {
      try {
        const first = picks[0];
        let out = await settleFixtureBets(first, picks);
        if (!out) {
          if (Date.now() < new Date(first.matchDate).getTime() + 3 * 24 * 3600 * 1000) continue;
          out = picks.map(() => "void" as const);
        }
        const at = new Date().toISOString();
        picks.forEach((p, i) => { p.status = out![i]; p.settledAt = at; });
        await savePicks("done", picks);
        await removePending(picks.map((p) => p.id));
        done += picks.length;
      } catch { /* skúsi sa znova o 15 minút */ }
    }
  } finally {
    settling = false;
  }
  return done;
}

// ---------- Súhrn pre stránku /tiprex ----------

interface Agg { n: number; won: number; lost: number; void: number; profit: number; sumOdds: number; pN: number; sumP: number; clvN: number; clvSum: number; clvPlus: number }
const agg = (): Agg => ({ n: 0, won: 0, lost: 0, void: 0, profit: 0, sumOdds: 0, pN: 0, sumP: 0, clvN: 0, clvSum: 0, clvPlus: 0 });
function add(a: Agg, p: TiprexPick): void {
  if (p.closingFair && p.closingFair > 1) {
    const clv = p.odds / p.closingFair - 1;
    a.clvN++; a.clvSum += clv; if (clv > 0) a.clvPlus++;
  }
  if (p.status === "void") { a.void++; return; }
  if (p.status !== "won" && p.status !== "lost") return;
  a.n++; a.sumOdds += p.odds;
  if (!p.oldHcp) { a.pN++; a.sumP += p.p; }
  if (p.status === "won") { a.won++; a.profit += p.odds - 1; } else { a.lost++; a.profit -= 1; }
}
function fin(a: Agg) {
  return {
    n: a.n, won: a.won, lost: a.lost, void: a.void,
    profit: Math.round(a.profit * 100) / 100,
    hit: a.n ? Math.round((a.won / a.n) * 1000) / 10 : null,
    expected: a.pN ? Math.round((a.sumP / a.pN) * 10) / 10 : null,
    avgOdds: a.n ? Math.round((a.sumOdds / a.n) * 100) / 100 : null,
    clv: a.clvN ? Math.round((a.clvSum / a.clvN) * 1000) / 10 : null,
    clvPlus: a.clvN ? Math.round((a.clvPlus / a.clvN) * 100) : null,
    clvN: a.clvN,
  };
}
const ODDS_BANDS: [string, number, number][] = [["1,70 – 1,99", 1.7, 2], ["2,00 – 2,49", 2, 2.5], ["2,50 – 3,20", 2.5, 9]];
const skDay = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Bratislava" });

/** Dnešné zápasy z posledného prehľadania kurzov: tímy, výkop, zahraničné stávkovky, stav analýzy. */
function todayFixtures() {
  return scannedFixtures()
    .map((f) => {
      const books = new Set<string>();
      for (const bet of Object.values(f.bets)) for (const list of Object.values(bet.values)) for (const o of list)
        if (isTopBook(o.book) && !/^pinnacle$/i.test(o.book.trim())) books.add(o.book);
      const a = analyzed.get(f.fixtureId);
      return {
        fixtureId: f.fixtureId, league: f.league, country: f.country, extra: !!f.extra, date: f.date, home: f.home, away: f.away,
        books: books.size, analyzedAt: a?.at ?? null, picks: a ? a.picks : null, note: a?.note ?? null,
        analyzeAt: new Date(new Date(f.date).getTime() - 65 * 60 * 1000).toISOString(),
      };
    })
    .sort((x, y) => x.date.localeCompare(y.date) || x.league.localeCompare(y.league));
}

/** Súťaže TipRadaru v poslednom prehľadaní kurzov: koľko známych zahraničných stávkoviek ich ponúka. */
function leagueCoverage() {
  const map = new Map<string, { league: string; country: string; fixtures: number; books: Set<string>; extra: boolean }>();
  for (const f of scannedFixtures()) {
    const e = map.get(f.league + "|" + f.country) ?? { league: f.league, country: f.country, fixtures: 0, books: new Set<string>(), extra: !!f.extra };
    e.fixtures++;
    for (const bet of Object.values(f.bets)) for (const list of Object.values(bet.values)) for (const o of list)
      if (isTopBook(o.book) && !/^pinnacle$/i.test(o.book.trim())) e.books.add(o.book);
    map.set(f.league + "|" + f.country, e);
  }
  return [...map.values()].map((e) => ({ league: e.league, country: e.country, extra: e.extra, fixtures: e.fixtures, books: [...e.books].sort() })).sort((a, b) => b.books.length - a.books.length);
}

/**
 * 27. 12. 2026 (Michal): od 1. 1. 2027 nová sezóna – hlavné čísla idú za rok 2027 od nuly, rok 2026 (18. 11. – 31. 12.) ostáva
 * viditeľný pod nimi. Prepne sa samo podľa dátumu zápasu v slovenskom čase; do 31. 12. 2026 sa nič nemení.
 */
const FIRST_SEASON = 2027;
const yearOf = (p: TiprexPick): number => Number(skDay(p.matchDate).slice(0, 4));
const seasonNow = (now: Date): number | null => { const y = Number(skDay(now.toISOString()).slice(0, 4)); return y >= FIRST_SEASON ? y : null; };
const aggOf = (picks: TiprexPick[]): Agg => { const a = agg(); picks.forEach((p) => add(a, p)); return a; };
/** Predošlé roky (najnovší prvý). */
function pastSeasons(picks: TiprexPick[], year: number | null) {
  if (year == null) return [];
  return [...new Set(picks.map(yearOf))].filter((y) => y < year).sort((a, b) => b - a).map((y) => {
    const t = fin(aggOf(picks.filter((p) => yearOf(p) === y)));
    return { year: y, n: t.n, won: t.won, profit: t.profit, avgOdds: t.avgOdds };
  });
}

export async function tiprexSummary(now = new Date()) {
  const all = [...(await listPicks("done")), ...(await listPicks("pending"))].sort((a, b) => b.matchDate.localeCompare(a.matchDate));
  // 27. 12. 2026 (Michal: „pošli mi aj tie tipy, čo boli na handicap karty“): vyradené tipy len na pozretie, nikde sa nerátajú.
  const off = [...(await listPicks("done", true)), ...(await listPicks("pending", true))].filter(isOffMarket).sort((a, b) => b.matchDate.localeCompare(a.matchDate));
  const total = agg();
  const byMarket = new Map<string, Agg>();
  const byBand = new Map<string, Agg>();
  const byDay = new Map<string, Agg>();
  for (const p of all) {
    add(total, p);
    const m = byMarket.get(p.market) ?? agg(); add(m, p); byMarket.set(p.market, m);
    const band = (ODDS_BANDS.find(([, lo, hi]) => p.odds >= lo && p.odds < hi) ?? ODDS_BANDS[2])[0];
    const b = byBand.get(band) ?? agg(); add(b, p); byBand.set(band, b);
    const d = skDay(p.matchDate);
    const dd = byDay.get(d) ?? agg(); add(dd, p); byDay.set(d, dd);
  }
  return {
    since: all.length ? all[all.length - 1].matchDate : null,
    rules: { minTopBooks: MIN_TOP_BOOKS, minOdds: VQ_MIN_ODDS, maxOdds: VQ_MAX_ODDS, minEvModel: MIN_EV_MODEL, minEvSharp: MIN_EV_SHARP, minEv: MIN_EV, maxEv: MAX_EV, maxGap: MAX_GAP, perFixture: MAX_PER_FIXTURE },
    total: fin(total),
    season: seasonNow(now) == null ? null : { year: seasonNow(now), ...fin(aggOf(all.filter((p) => yearOf(p) === seasonNow(now)))) },
    past: pastSeasons(all, seasonNow(now)),
    pending: all.filter((p) => p.status === "pending").length,
    byMarket: [...byMarket].map(([k, a]) => ({ key: k, ...fin(a) })).sort((x, y) => y.n - x.n),
    byBand: ODDS_BANDS.map(([k]) => ({ key: k, ...fin(byBand.get(k) ?? agg()) })),
    byDay: [...byDay].map(([k, a]) => ({ key: k, ...fin(a) })).sort((x, y) => y.key.localeCompare(x.key)),
    offMarket: { total: fin(aggOf(off)), picks: off.map((p) => ({ matchDate: p.matchDate, homeTeam: p.homeTeam, awayTeam: p.awayTeam, league: p.league, country: p.country, selection: p.selection, odds: p.odds, status: p.status, fixed: p.oldHcp === "away" })) },
    leagues: leagueCoverage(),
    fixtures: todayFixtures(),
    picks: all.slice(0, 3000).map((p) => ({ ...p, marketEn: marketEn(p.market), countryEn: countryEn(p.country), selectionEn: selectionEn(p.selection, p.homeTeam, p.awayTeam) })), // 6. 12. 2026: výber dňa od 18. 11. – všetky tipy; 7. 12.: anglické názvy pre obrázky IG
  };
}

// ---------- Verejný web tiprex.eu (18. 11. 2026) ----------

/**
 * Verejné čísla pre tiprex.eu – LEN vyhodnotené tipy (čakajúce nie, tie budú pre platiacich členov).
 * Bez mena stávkovky a šancí modelu – návštevník vidí zápas, tip, kurz a výsledok.
 */
export async function tiprexPublicStats(now = new Date()) {
  const every = (await listPicks("done")).filter((p) => p.status !== "pending").sort((a, b) => b.matchDate.localeCompare(a.matchDate));
  const year = seasonNow(now);
  const done = year == null ? every : every.filter((p) => yearOf(p) === year); // hlavné čísla = aktuálna sezóna
  // Úvodná obloha a stávkovky potrebujú aspoň 20 tipov – kým ich nová sezóna nemá, idú za celé obdobie.
  const wide = done.length >= 20 ? done : every;
  const h = fin(aggOf(wide));
  const total = agg();
  const byMonth = new Map<string, Agg>();
  for (const p of done) {
    add(total, p);
    const m = skDay(p.matchDate).slice(0, 7);
    const a = byMonth.get(m) ?? agg(); add(a, p); byMonth.set(m, a);
  }
  const t = fin(total);
  // 6. 12. 2026: graf zisku na tiprion.com – súčet jednotiek po dňoch (od najstaršieho)
  const perDay = new Map<string, number>();
  for (const p of done) {
    const g = p.status === "won" ? p.odds - 1 : p.status === "lost" ? -1 : 0;
    const k = skDay(p.matchDate); perDay.set(k, (perDay.get(k) ?? 0) + g);
  }
  let run = 0;
  const series = [...perDay].sort((a, b) => a[0].localeCompare(b[0])).map(([d, g]) => { run += g; return { d, u: Math.round(run * 100) / 100 }; });
  // 20. 12. 2026 (Michal): na tiprion.com „kde podať naše tipy“ – Pinnacle (v každom tipe) + 3 stávkovky, ktoré dávajú kurz najčastejšie
  const bookCnt = new Map<string, number>(); let bookN = 0;
  for (const p of wide) {
    const names = String(p.book || "").replace(/^priemer:\s*/i, "").split(",").map((x) => x.trim().replace(/\s+\d+(?:[.,]\d+)?$/, "")).filter((x) => x && !/^pinnacle$/i.test(x));
    if (!names.length) continue; bookN++; for (const b of names) bookCnt.set(b, (bookCnt.get(b) ?? 0) + 1);
  }
  const books = [...bookCnt].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, c]) => ({ name, share: Math.round((c / bookN) * 100) }));
  return {
    startedAt: year == null ? "2026-11-18" : `${year}-01-01`,
    season: year,
    past: pastSeasons(every, year),
    hero: { n: h.n, won: h.won, profit: h.profit, season: year != null && wide === done },
    books,
    series,
    total: { n: t.n, won: t.won, lost: t.lost, void: t.void, profit: t.profit, hit: t.hit, avgOdds: t.avgOdds, clvPlus: t.clvPlus, clvN: t.clvN },
    byMonth: [...byMonth].map(([k, a]) => ({ key: k, ...fin(a) })).sort((x, y) => y.key.localeCompare(x.key)).map((r) => ({ key: r.key, n: r.n, won: r.won, profit: r.profit })),
    // 6. 12. 2026: „nočná obloha“ na tiprion.com – každý vyhodnotený tip je hviezda (od najstaršieho)
    stars: wide.slice(0, 600).reverse().map((p) => ({
      date: p.matchDate, league: p.league, home: p.homeTeam, away: p.awayTeam, market: marketEn(p.market), selection: selectionEn(p.selection, p.homeTeam, p.awayTeam), odds: p.odds, status: p.status,
    })),
    recent: every.slice(0, 30).map((p) => ({
      date: p.matchDate, league: p.league, home: p.homeTeam, away: p.awayTeam, market: marketEn(p.market), selection: selectionEn(p.selection, p.homeTeam, p.awayTeam), odds: p.odds, status: p.status,
    })),
  };
}

const MARKET_EN: Record<string, string> = {
  "Góly": "Total goals", "Góly domácich": "Home team goals", "Góly hostí": "Away team goals",
  "Góly v 1. polčase": "1st half goals", "Góly v 2. polčase": "2nd half goals",
  "Rohy": "Total corners", "Rohy domácich": "Home team corners", "Rohy hostí": "Away team corners",
  "Karty": "Total cards", "Karty domácich": "Home team cards", "Karty hostí": "Away team cards",
  "Karty v 1. polčase": "1st half cards", "Karty v 2. polčase": "2nd half cards",
  "Strely na bránu": "Shots on target", "Strely na bránu domácich": "Home shots on target", "Strely na bránu hostí": "Away shots on target",
  "Fauly": "Total fouls", "Fauly domácich": "Home team fouls", "Fauly hostí": "Away team fouls",
  "Výsledok zápasu": "Match result", "Ázijský handicap": "Asian handicap", "Ázijský handicap – rohy": "Corners handicap",
  "Ázijský handicap – karty": "Cards handicap", "Ázijský handicap – strely na bránu": "Shots on target handicap", "Oba tímy skórujú": "Both teams to score", "Obaja tímy skórujú": "Both teams to score",
};
export function marketEn(m: string): string { return MARKET_EN[m] ?? m; }
// 7. 12. 2026: krajiny sú uložené po slovensky (Saudská Arábia) – do Telegramu a na IG po anglicky
const COUNTRY_EN: Record<string, string> = Object.fromEntries([...Object.entries(COUNTRY_NAME_SK).map(([en, sk]) => [sk, en]), ["Európa", "Europe"], ["Svet", "World"], ["USA", "USA"], ["Česko", "Czechia"]]);
export function countryEn(c: string): string { return COUNTRY_EN[c] ?? c; }
export function selectionEn(sel: string, home: string, away: string): string {
  if (sel === "Remíza") return "Draw";
  if (sel === "Áno") return "Yes";
  if (sel === "Nie") return "No";
  if (sel.startsWith("Výhra ")) return `${sel.slice(6)} to win`;
  return sel.replace(/−/g, "-").replace(/^Viac ako /, "Over ").replace(/^Menej ako /, "Under ").replace(/(\d),(\d)/g, "$1.$2");
}

// ---------- 6. 12. 2026 (Michal): posielanie tipov TIPRION do Telegramu z app.tiprion.com ----------
/** Nájde tip podľa id (čakajúce aj vyhodnotené). */
async function findPick(id: string): Promise<{ b: Bucket; p: TiprexPick } | null> {
  for (const b of ["pending", "done"] as Bucket[]) {
    const p = (await listPicksRaw(b)).find((x) => x.id === id);
    if (p && b === "done" && isOldAwayHcp(p)) throw new Error("Tento starý tip na handicap hostí mal zlú hranicu (opravené 26. 12. 2026), znova sa neposiela.");
    if (p) return { b, p };
  }
  return null;
}
/** Anglická správa pre Telegram – kurz presne ako ho TIPRION vyhodnocuje (priemer Pinnacle + 2 stávkovky). */
export function tiprexTelegramText(p: TiprexPick): string {
  const e = (x: string) => String(x ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] as string));
  const ko = new Date(p.matchDate).toLocaleTimeString("en-GB", { timeZone: "Europe/Bratislava", hour: "2-digit", minute: "2-digit" });
  // 10. 12. 2026 (Michal): aj deň zápasu, napr. „Thu 10 Dec“
  const dt = new Date(p.matchDate).toLocaleDateString("en-GB", { timeZone: "Europe/Bratislava", weekday: "short", day: "numeric", month: "short" }).replace(",", "");
  // 7. 12. 2026 (Michal): po zápase sa posiela výsledok tipu
  if (p.status === "won" || p.status === "lost" || p.status === "void") {
    const head = p.status === "won" ? `✅ <b>WON</b> · +${(p.odds - 1).toFixed(2)}u` : p.status === "lost" ? "❌ <b>LOST</b> · −1.00u" : "↺ <b>VOID</b> · stake returned";
    return [
      `⭐ <b>TIPRION TIP${p.tipNo ? " " + p.tipNo : ""} · RESULT</b>`,
      "",
      head,
      "",
      `⚽ <b>${e(p.homeTeam)} – ${e(p.awayTeam)}</b>`,
      `🏆 ${e(p.league)}${p.country ? ` (${e(countryEn(p.country))})` : ""}`,
      `🎯 ${e(marketEn(p.market))}: <b>${e(selectionEn(p.selection, p.homeTeam, p.awayTeam))}</b> @ <b>${p.odds.toFixed(2)}</b>`,
      "",
      "📊 Every result is public: tiprion.com",
    ].join("\n");
  }
  return [
    `⭐ <b>TIPRION TIP${p.tipNo ? " " + p.tipNo : ""}</b>`,
    `📅 ${dt} · kick-off ${ko} CET`,
    "",
    `⚽ <b>${e(p.homeTeam)} – ${e(p.awayTeam)}</b>`,
    `🏆 ${e(p.league)}${p.country ? ` (${e(countryEn(p.country))})` : ""}`,
    "",
    `🎯 ${e(marketEn(p.market))}: <b>${e(selectionEn(p.selection, p.homeTeam, p.awayTeam))}</b>`,
    `💰 Odds: <b>${p.odds.toFixed(2)}</b>`,
    "📊 Stake: 2–3 % of your bankroll",
    "",
    "<i>18+ · Bet responsibly.</i>",
  ].join("\n");
}
// 7. 12. 2026 (Michal): TIPRION má vlastného Telegram bota (TIPRION_TELEGRAM_BOT_TOKEN v Renderi).
// Kanál sa pripojí sám tlačidlom v app.tiprion.com (getUpdates nového bota → uloží sa do Upstash),
// netreba kopírovať ID do Renderu. TIPRION_TELEGRAM_CHAT_ID v Renderi má prednosť, ak je nastavené.
const TG_CHAT_KEY = "tiprion_tg_chat";
let tgChatMem: { id: string; title: string } | null = null;
const tgToken = (): string | undefined => process.env.TIPRION_TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
async function storedTgChat(): Promise<{ id: string; title: string } | null> {
  if (process.env.TIPRION_TELEGRAM_CHAT_ID) return { id: process.env.TIPRION_TELEGRAM_CHAT_ID, title: "(z Renderu)" };
  if (tgChatMem) return tgChatMem;
  if (!useUpstash) return null;
  try { const v = await redis(["GET", TG_CHAT_KEY]); tgChatMem = v ? JSON.parse(v) : null; } catch { /* nič */ }
  return tgChatMem;
}
const tgApi = async (method: string, params: Record<string, unknown> = {}) => {
  const token = tgToken(); if (!token) throw new Error("Na serveri chýba token bota (TIPRION_TELEGRAM_BOT_TOKEN).");
  try { return (await axios.post(`https://api.telegram.org/bot${token}/${method}`, params, { timeout: 15000 })).data?.result; }
  catch (err: any) { throw new Error("Telegram: " + (err?.response?.data?.description || err?.message || "neznáma chyba")); }
};
/** Stav Telegramu TIPRION pre appku: ktorý bot a ktorý kanál. */
export async function tiprionTelegramStatus(): Promise<{ ownBot: boolean; bot: string | null; chat: { id: string; title: string } | null; error?: string }> {
  const ownBot = !!process.env.TIPRION_TELEGRAM_BOT_TOKEN;
  let bot: string | null = null, error: string | undefined;
  try { const me = await tgApi("getMe"); bot = me?.username ?? null; } catch (e: any) { error = e.message; }
  return { ownBot, bot, chat: await storedTgChat(), error };
}
/** ID kanála, do ktorého Michal (nikto iný) naposledy pridal bota TIPRION ako správcu – Telegram to drží 24 hodín. */
export async function tiprionLastChannel(): Promise<string | null> {
  const admin = process.env.TELEGRAM_ADMIN_CHAT_ID;
  const ups: any[] = (await tgApi("getUpdates", { allowed_updates: ["my_chat_member", "channel_post"], limit: 100 })) || [];
  const mine = ups.map((u) => u.my_chat_member).filter((m) => m?.chat?.type === "channel" && m.new_chat_member?.status === "administrator" && admin && String(m.from?.id) === admin);
  return mine.length ? String(mine[mine.length - 1].chat.id) : null;
}
/** Nájde kanál, do ktorého Michal pridal bota TIPRION ako správcu, a uloží ho. */
export async function tiprionTelegramConnect(): Promise<{ id: string; title: string }> {
  if (!process.env.TIPRION_TELEGRAM_BOT_TOKEN) throw new Error("Najprv vlož token nového bota do Renderu (TIPRION_TELEGRAM_BOT_TOKEN).");
  const ups: any[] = (await tgApi("getUpdates", { allowed_updates: ["my_chat_member", "channel_post"], limit: 100 })) || [];
  let found: { id: string; title: string } | null = null;
  for (const u of ups) {
    const m = u.my_chat_member, c = m?.chat ?? u.channel_post?.chat;
    if (!c || c.type !== "channel") continue; // 12. 12. 2026: VIP = len kanál (skupina TIPRION Free sa sem nesmie pripojiť)
    if (m && !["administrator", "member", "creator"].includes(m.new_chat_member?.status)) continue;
    found = { id: String(c.id), title: c.title ?? "" };
  }
  if (!found) throw new Error("Bot zatiaľ nevidí žiadny kanál. Pridaj ho do kanála TIPRION ako správcu (s právom posielať správy) a skús znova. Ak už je pridaný, napíš do kanála ľubovoľnú správu a klikni znova.");
  tgChatMem = found;
  if (useUpstash) await redis(["SET", TG_CHAT_KEY, JSON.stringify(found)]);
  return found;
}

/** Pošle tip do kanála TIPRION a zapíše, kedy bol poslaný. */
export async function sendTiprexPick(id: string, imageDataUrl?: string, tipNo?: number, asTip = false): Promise<TiprexPick> {
  const token = tgToken();
  const chat = (await storedTgChat())?.id;
  if (!token) throw new Error("Na serveri chýba token bota.");
  if (!chat) throw new Error("Telegram kanál TIPRION ešte nie je pripojený – hore klikni na „Pripojiť kanál“.");
  const f = await findPick(id);
  if (!f) throw new Error("Tip sa nenašiel.");
  if (tipNo && tipNo > 0 && tipNo < 100) f.p.tipNo = Math.round(tipNo); // 9. 12.: číslo podľa poradia výkopu v deň
  try {
    // 7. 12. 2026 (Michal): ak appka pošle obrázok tipu (ten istý ako na IG), ide do kanála fotka s textom pod ňou
    // 9. 12. 2026 (Michal): pri odohranom zápase sa dá poslať aj samotný tip (ako pred zápasom), výsledok potom ako odpoveď
    var isResult = !asTip && (f.p.status === "won" || f.p.status === "lost" || f.p.status === "void");
    const txt = tiprexTelegramText(asTip ? { ...f.p, status: "pending" } as TiprexPick : f.p);
    var msgId: number | undefined;
    const m = /^data:image\/(png|jpeg);base64,(.+)$/.exec(imageDataUrl || "");
    if (m) {
      const fd = new FormData();
      fd.append("chat_id", String(chat));
      fd.append("caption", txt);
      fd.append("parse_mode", "HTML");
      fd.append("photo", new Blob([Buffer.from(m[2], "base64")], { type: `image/${m[1]}` }), `tiprion-tip.${m[1] === "png" ? "png" : "jpg"}`);
      if (isResult && f.p.tgMessageId) { fd.append("reply_to_message_id", String(f.p.tgMessageId)); fd.append("allow_sending_without_reply", "true"); }
      msgId = (await axios.post(`https://api.telegram.org/bot${token}/sendPhoto`, fd, { timeout: 30000 })).data?.result?.message_id;
    } else {
      msgId = (await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id: chat, text: txt, parse_mode: "HTML", disable_web_page_preview: true,
        ...(isResult && f.p.tgMessageId ? { reply_to_message_id: f.p.tgMessageId, allow_sending_without_reply: true } : {}) }, { timeout: 15000 })).data?.result?.message_id;
    }
  } catch (err: any) {
    throw new Error("Telegram správu neprijal: " + (err?.response?.data?.description || err?.message || "neznáma chyba"));
  }
  if (isResult) f.p.resultSentAt = new Date().toISOString();
  else { f.p.sentAt = new Date().toISOString(); if (msgId) f.p.tgMessageId = msgId; }
  await savePicks(f.b, [f.p]);
  return f.p;
}

// 12. 12. 2026 (Michal): verejná skupina TIPRION Free (t.me/tiprion) – ten istý text ako do VIP, BEZ obrázka,
// posiela sa LEN po kliknutí v app.tiprion.com (nič automaticky). Bot @TiprionBot musí byť v skupine správca.
const freeChat = (): string => process.env.TIPRION_FREE_CHAT_ID || "@tiprion";
// 19. 12. 2026 (Michal, karta „Jeden album za deň“): do TIPRION Free večer jedna správa – album obrázkov výsledkov dňa
// (po 10 v jednom albume, Telegram viac nedovolí) a pod prvým albumom súhrn dňa. Len po kliknutí v app.tiprion.com.
export async function sendTiprexFreeAlbum(items: { id: string; image: string; tipNo?: number }[]): Promise<TiprexPick[]> {
  const token = tgToken();
  if (!token) throw new Error("Na serveri chýba token bota.");
  if (!items.length) throw new Error("Žiadne výsledky na poslanie.");
  if (items.length > 30) throw new Error("Naraz najviac 30 výsledkov.");
  const found: { b: Bucket; p: TiprexPick; img: { mime: string; b64: string } }[] = [];
  for (const it of items) {
    const f = await findPick(String(it.id));
    if (!f) throw new Error("Tip sa nenašiel.");
    if (!(f.p.status === "won" || f.p.status === "lost" || f.p.status === "void")) throw new Error(`${f.p.homeTeam} – ${f.p.awayTeam}: tip ešte nie je vyhodnotený.`);
    const m = /^data:image\/(png|jpeg);base64,(.+)$/.exec(String(it.image || ""));
    if (!m) throw new Error("Chýba obrázok výsledku.");
    if (it.tipNo && it.tipNo > 0 && it.tipNo < 100) f.p.tipNo = Math.round(it.tipNo);
    found.push({ ...f, img: { mime: `image/${m[1]}`, b64: m[2] } });
  }
  const ps = found.map((x) => x.p);
  const won = ps.filter((p) => p.status === "won").length, lost = ps.filter((p) => p.status === "lost").length, voids = ps.length - won - lost;
  const profit = ps.reduce((a, p) => a + (p.status === "won" ? p.odds - 1 : p.status === "lost" ? -1 : 0), 0);
  const u = (x: number) => (x > 0.004 ? "+" : x < -0.004 ? "−" : "") + Math.abs(x).toFixed(2) + "u";
  const e = (x: string) => String(x ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] as string));
  const dt = new Date(ps[0].matchDate).toLocaleDateString("en-GB", { timeZone: "Europe/Bratislava", weekday: "short", day: "numeric", month: "short" }).replace(",", "");
  const head = [`📊 <b>TIPRION · Results ${dt}</b>`, "", `✅ ${won} won · ❌ ${lost} lost${voids ? ` · ↺ ${voids} void` : ""}`, `💰 Day: <b>${u(profit)}</b> (1 unit per tip)`, ""];
  const lines = ps.map((p) => `${p.status === "won" ? "✅" : p.status === "lost" ? "❌" : "↺"} ${e(p.homeTeam)} – ${e(p.awayTeam)} · ${e(marketEn(p.market))}: ${e(selectionEn(p.selection, p.homeTeam, p.awayTeam))} @ ${p.odds.toFixed(2)}`);
  const tail = ["", "🌐 tiprion.com"];
  let caption = [...head, ...lines, ...tail].join("\n");
  if (caption.replace(/<[^>]+>/g, "").length > 1000) caption = [...head.slice(0, -1), ...tail].join("\n"); // Telegram: popis najviac 1024 znakov
  try {
    for (let i = 0; i < found.length; i += 10) {
      const chunk = found.slice(i, i + 10), fd = new FormData();
      fd.append("chat_id", freeChat());
      if (chunk.length === 1) {
        if (i === 0) { fd.append("caption", caption); fd.append("parse_mode", "HTML"); }
        fd.append("photo", new Blob([Buffer.from(chunk[0].img.b64, "base64")], { type: chunk[0].img.mime }), "tiprion-result-1.jpg");
        await axios.post(`https://api.telegram.org/bot${token}/sendPhoto`, fd, { timeout: 60000 });
      } else {
        fd.append("media", JSON.stringify(chunk.map((x, k) => ({ type: "photo", media: `attach://p${k}`, ...(i === 0 && k === 0 ? { caption, parse_mode: "HTML" } : {}) }))));
        chunk.forEach((x, k) => fd.append(`p${k}`, new Blob([Buffer.from(x.img.b64, "base64")], { type: x.img.mime }), `tiprion-result-${i + k + 1}.jpg`));
        await axios.post(`https://api.telegram.org/bot${token}/sendMediaGroup`, fd, { timeout: 60000 });
      }
    }
  } catch (err: any) {
    const d = err?.response?.data?.description || err?.message || "neznáma chyba";
    throw new Error(/chat not found|not enough rights|have no rights|not a member|kicked/i.test(d)
      ? "Bot @TiprionBot nemôže písať do kanála TIPRION Free. Pridaj ho do kanála ako správcu (právo uverejňovať správy) a skús znova. (" + d + ")"
      : "Telegram správu neprijal: " + d);
  }
  const at = new Date().toISOString();
  for (const b of ["pending", "done"] as Bucket[]) { const l = found.filter((x) => x.b === b).map((x) => { x.p.freeResultSentAt = at; return x.p; }); if (l.length) await savePicks(b, l); }
  return ps;
}
export async function sendTiprexFree(id: string, asTip = false, tipNo?: number): Promise<TiprexPick> {
  const token = tgToken();
  if (!token) throw new Error("Na serveri chýba token bota.");
  const f = await findPick(id);
  if (!f) throw new Error("Tip sa nenašiel.");
  if (tipNo && tipNo > 0 && tipNo < 100) f.p.tipNo = Math.round(tipNo);
  const isResult = !asTip && (f.p.status === "won" || f.p.status === "lost" || f.p.status === "void");
  const txt = tiprexTelegramText(asTip ? { ...f.p, status: "pending" } as TiprexPick : f.p);
  let msgId: number | undefined;
  try {
    msgId = (await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id: freeChat(), text: txt, parse_mode: "HTML", disable_web_page_preview: true,
      ...(isResult && f.p.freeTgMessageId ? { reply_to_message_id: f.p.freeTgMessageId, allow_sending_without_reply: true } : {}) }, { timeout: 15000 })).data?.result?.message_id;
  } catch (err: any) {
    const d = err?.response?.data?.description || err?.message || "neznáma chyba";
    throw new Error(/chat not found|not enough rights|have no rights|not a member|kicked/i.test(d)
      ? "Bot @TiprionBot nemôže písať do skupiny TIPRION Free. Pridaj ho do skupiny ako správcu (právo posielať správy) a skús znova. (" + d + ")"
      : "Telegram správu neprijal: " + d);
  }
  if (isResult) f.p.freeResultSentAt = new Date().toISOString();
  else { f.p.freeSentAt = new Date().toISOString(); if (msgId) f.p.freeTgMessageId = msgId; }
  await savePicks(f.b, [f.p]);
  return f.p;
}

const WAITLIST_KEY = "tiprex_waitlist";
/** Poradovník záujemcov z tiprex.eu (e-mail + voliteľne Telegram). Vráti false, ak už bol zapísaný. */
export async function addTiprexWaitlist(email: string, telegram: string, country: string): Promise<boolean> {
  const id = email.trim().toLowerCase();
  const entry = JSON.stringify({ email: id, telegram: telegram.trim().slice(0, 64), country: country.trim().slice(0, 64), at: new Date().toISOString() });
  if (!useUpstash) {
    const f = path.join(__dirname, "..", "data", "tiprex-waitlist.json");
    let d: Record<string, string> = {};
    try { d = JSON.parse(fs.readFileSync(f, "utf8")); } catch { /* prázdny */ }
    if (d[id]) return false;
    d[id] = entry;
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(d));
    return true;
  }
  const res = await redis(["HSETNX", WAITLIST_KEY, id, entry]);
  return Number(res) === 1;
}
export async function tiprexWaitlistCount(): Promise<number> {
  if (!useUpstash) {
    try { return Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "tiprex-waitlist.json"), "utf8"))).length; } catch { return 0; }
  }
  return Number(await redis(["HLEN", WAITLIST_KEY])) || 0;
}

/** Virtuálny bank TIPREXU (25. 11. 2026, Michal): všetky tipy (vyhodnotené aj čakajúce), rovnaké ako v prehľade. */
export async function tiprexBankPicks(): Promise<TiprexPick[]> {
  return [...(await listPicks("done")), ...(await listPicks("pending"))];
}

/** Tipy terajšieho systému zapísané od daného času (na porovnanie s novým systémom). */
export async function tiprexPicksSince(from: string): Promise<TiprexPick[]> {
  return [...(await listPicks("done")), ...(await listPicks("pending"))].filter((p) => p.recordedAt >= from);
}
