// TipRadar – appka (nový vzhľad 19. 10. 2026). Čistý JavaScript bez knižníc,
// server (src/server.ts) a jeho API sa nemenili.
"use strict";

// ---- Preklad názvov reprezentácií do slovenčiny (kluby zostávajú v pôvodnom tvare) ----
const COUNTRY_NAME_SK = {
  Albania: "Albánsko", Andorra: "Andorra", Armenia: "Arménsko", Austria: "Rakúsko", Azerbaijan: "Azerbajdžan",
  Belarus: "Bielorusko", Belgium: "Belgicko", "Bosnia and Herzegovina": "Bosna a Hercegovina", Bulgaria: "Bulharsko",
  Croatia: "Chorvátsko", Cyprus: "Cyprus", "Czech Republic": "Česko", Denmark: "Dánsko", England: "Anglicko",
  Estonia: "Estónsko", "Faroe Islands": "Faerské ostrovy", Finland: "Fínsko", France: "Francúzsko", Georgia: "Gruzínsko",
  Germany: "Nemecko", Gibraltar: "Gibraltár", Greece: "Grécko", Hungary: "Maďarsko", Iceland: "Island", Israel: "Izrael",
  Italy: "Taliansko", Kazakhstan: "Kazachstan", Kosovo: "Kosovo", Latvia: "Lotyšsko", Liechtenstein: "Lichtenštajnsko",
  Lithuania: "Litva", Luxembourg: "Luxembursko", Malta: "Malta", Moldova: "Moldavsko", Montenegro: "Čierna Hora",
  Netherlands: "Holandsko", "North Macedonia": "Severné Macedónsko", "Northern Ireland": "Severné Írsko", Norway: "Nórsko",
  Poland: "Poľsko", Portugal: "Portugalsko", Romania: "Rumunsko", Russia: "Rusko", "San Marino": "San Maríno",
  Scotland: "Škótsko", Serbia: "Srbsko", Slovakia: "Slovensko", Slovenia: "Slovinsko", Spain: "Španielsko",
  Sweden: "Švédsko", Switzerland: "Švajčiarsko", Turkey: "Turecko", Ukraine: "Ukrajina", Wales: "Wales",
  // Alternatívne názvy z API a reprezentácie mimo Európy
  Czechia: "Česko", "Rep. Of Ireland": "Írsko", "Republic of Ireland": "Írsko", "FYR Macedonia": "Severné Macedónsko",
  Macedonia: "Severné Macedónsko", "Türkiye": "Turecko", Turkiye: "Turecko", "Bosnia & Herzegovina": "Bosna a Hercegovina",
  Ireland: "Írsko", Holland: "Holandsko", Kyrgyzstan: "Kirgizsko", Argentina: "Argentína", Brazil: "Brazília",
  Uruguay: "Uruguaj", Colombia: "Kolumbia", Chile: "Čile", Paraguay: "Paraguaj", Peru: "Peru", Ecuador: "Ekvádor",
  Bolivia: "Bolívia", Venezuela: "Venezuela", USA: "USA", "United States": "USA", Mexico: "Mexiko", Canada: "Kanada",
  "Costa Rica": "Kostarika", Panama: "Panama", Jamaica: "Jamajka", Honduras: "Honduras", Haiti: "Haiti",
  Curacao: "Curaçao", Morocco: "Maroko", Algeria: "Alžírsko", Tunisia: "Tunisko", Egypt: "Egypt", Senegal: "Senegal",
  Nigeria: "Nigéria", Ghana: "Ghana", Cameroon: "Kamerun", "Ivory Coast": "Pobrežie Slonoviny",
  "Cote D'Ivoire": "Pobrežie Slonoviny", "South Africa": "Južná Afrika", Mali: "Mali", "Cape Verde Islands": "Kapverdy",
  Japan: "Japonsko", "South Korea": "Južná Kórea", "Korea Republic": "Južná Kórea", Australia: "Austrália", Iran: "Irán",
  "Saudi Arabia": "Saudská Arábia", Qatar: "Katar", Iraq: "Irak", Jordan: "Jordánsko",
  "United Arab Emirates": "Spojené arabské emiráty", Uzbekistan: "Uzbekistan", China: "Čína", "China PR": "Čína",
  "New Zealand": "Nový Zéland",
};

function translateTeamName(name) {
  // Kluby aj reprezentácie po slovensky (slovník zo servera /team-names-sk.js, 10. 11. 2026).
  if (typeof window !== "undefined" && typeof window.teamSk === "function") return window.teamSk(name);
  return COUNTRY_NAME_SK[name] ?? name;
}

// ---- Preklad názvov súťaží (ligy s vlastným názvom ostávajú v pôvodnom tvare) ----
const LEAGUE_NAME_SK = {
  "UEFA Nations League": "Liga národov UEFA",
  "UEFA Champions League": "Liga majstrov UEFA",
  "UEFA Champions League Women": "Liga majstrov žien UEFA",
  "UEFA Europa League": "Európska liga UEFA",
  "UEFA Europa Conference League": "Konferenčná liga UEFA",
  "UEFA Conference League": "Konferenčná liga UEFA",
  "World Cup": "Majstrovstvá sveta",
  "World Cup - Qualification Europe": "Kvalifikácia MS – Európa",
  "Euro Championship": "Majstrovstvá Európy",
  "Euro Championship - Qualification": "Kvalifikácia ME",
  "Friendlies": "Prípravné zápasy",
  // Názvy z API pre české a slovenské ligy (26. 10. 2026).
  "Czech Liga": "Chance Liga",
  "Super Liga": "Niké liga",
  "Premiership": "Škótska Premiership",
};

function translateLeagueName(name) {
  return LEAGUE_NAME_SK[name] ?? name;
}

/**
 * Poradie a skupiny súťaží (30. 10. 2026, Michal: „nech je v tom poriadok“) – všade v appke rovnako:
 * najvyššie ligy, druhé ligy, Liga majstrov; staré súťaže (už sa netipujú) na koniec ako „Vyradené“.
 * Kľúč je názov ligy z API (tak, ako je uložený pri tipe).
 */
const LEAGUE_GROUPS = ["Najvyššie ligy", "Druhé ligy", "Európske súťaže", "Vyradené súťaže"];
const LEAGUE_ORDER = [
  ["Premier League", "Anglicko", 0],
  ["La Liga", "Španielsko", 0],
  ["Serie A", "Taliansko", 0],
  ["Bundesliga", "Nemecko", 0],
  ["Ligue 1", "Francúzsko", 0],
  ["Eredivisie", "Holandsko", 0],
  ["Jupiler Pro League", "Belgicko", 0],
  ["Süper Lig", "Turecko", 0],
  ["Superliga", "Dánsko", 0],
  ["Premiership", "Škótsko", 0],
  ["Championship", "Anglicko", 1],
  ["2. Bundesliga", "Nemecko", 1],
  ["Segunda División", "Španielsko", 1],
  ["UEFA Champions League", "", 2],
  // 10. 11. 2026 (Michal): ženská Liga majstrov a Liga národov.
  ["UEFA Champions League Women", "", 2],
  ["UEFA Nations League", "", 2],
];
const LEAGUE_INFO = new Map(LEAGUE_ORDER.map(([name, country, group], i) => [name, { country, group, order: i }]));
// Aj podľa slovenského názvu (časť tipov má uložený už preložený názov).
for (const [name, info] of [...LEAGUE_INFO]) LEAGUE_INFO.set(translateLeagueName(name), info);
function leagueInfo(name) {
  return LEAGUE_INFO.get(name) || { country: "", group: 3, order: 1000 };
}
/** Zoradí položky podľa poradia súťaží (nato podľa názvu). */
function byLeagueOrder(nameOf) {
  return (a, b) => {
    const x = leagueInfo(nameOf(a));
    const y = leagueInfo(nameOf(b));
    return x.order - y.order || translateLeagueName(nameOf(a)).localeCompare(translateLeagueName(nameOf(b)), "sk");
  };
}
/** Riadky rozdelené do skupín súťaží: [{ group, title, items }] v správnom poradí. */
function groupByLeague(items, nameOf) {
  const sorted = [...items].sort(byLeagueOrder(nameOf));
  const out = [];
  for (const it of sorted) {
    const g = leagueInfo(nameOf(it)).group;
    if (!out.length || out[out.length - 1].group !== g) out.push({ group: g, title: LEAGUE_GROUPS[g], items: [] });
    out[out.length - 1].items.push(it);
  }
  return out;
}
/** <option> zoznam súťaží rozdelený do skupín; counts = Map(názov SK → počet). */
function leagueOptionsHtml(counts, selected) {
  return groupByLeague([...counts.keys()], (n) => n)
    .map((g) => `<optgroup label="${escapeHtml(g.title)}">${g.items
      .map((n) => `<option value="${escapeHtml(n)}"${n === selected ? " selected" : ""}>${escapeHtml(n)}${leagueInfo(n).country ? ` (${escapeHtml(leagueInfo(n).country)})` : ""} · ${counts.get(n)}</option>`)
      .join("")}</optgroup>`)
    .join("");
}

/** Forma tímu z API (W/D/L) -> slovenské písmená (V/R/P). */
function translateFormLetter(letter) {
  return ({ W: "V", D: "R", L: "P" })[letter] ?? letter;
}

/**
 * Preloží mená tímov vložené priamo vo vete a „Over/Under 2.5“ na „Nad/Pod 2,5“ –
 * len na zobrazenie. Uložené dáta ostávajú v pôvodnom tvare (vyhodnocovanie
 * výsledkov porovnáva presne s nimi).
 */
function translateNamesInText(text, homeOriginal, awayOriginal) {
  if (!text) return "";
  let result = String(text);
  const homeSk = translateTeamName(homeOriginal);
  const awaySk = translateTeamName(awayOriginal);
  if (homeOriginal && homeSk !== homeOriginal) result = result.split(homeOriginal).join(homeSk);
  if (awayOriginal && awaySk !== awayOriginal) result = result.split(awayOriginal).join(awaySk);
  result = result.replace(/\bOver (\d+(?:\.\d+)?)/g, (_m, n) => "Nad " + n.replace(".", ","));
  result = result.replace(/\bUnder (\d+(?:\.\d+)?)/g, (_m, n) => "Pod " + n.replace(".", ","));
  result = result.replace(/(\d)\.(\d)/g, "$1,$2");
  return result;
}

// ---- Čísla po slovensky ----
const NB = " "; // nezlomiteľná medzera pred %
/** Číslo so slovenskou desatinnou čiarkou: fmtNum(1.845, 2) -> "1,85". */
function fmtNum(n, digits) {
  return Number(n).toFixed(digits).replace(".", ",");
}
/** Číslo so znamienkom: +1,5 / −0,8 (typografické mínus). */
function signed(n, digits) {
  return (n > 0 ? "+" : n < 0 ? "−" : "") + fmtNum(Math.abs(n), digits);
}
/** Slovenský tvar podľa počtu: plural(3, "tip", "tipy", "tipov") -> "3 tipy". */
function plural(n, one, few, many) {
  return n + " " + (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
}
function impliedOdds(probability) {
  return probability > 0 ? (100 / probability).toFixed(2) : "-";
}
/** Kurz v slovenskom zápise (1,72). */
function fmtOdds(n) {
  return Number(n).toFixed(2).replace(".", ",");
}
/** Skutočný kurz tipu, ak je známy – inak odhad z pravdepodobnosti (~1,43). */
function tipOddsLabel(t) {
  return typeof t.odds === "number" && t.odds > 1 ? fmtOdds(t.odds) : "~" + impliedOdds(t.probability).replace(".", ",");
}
function pctTxt(v, digits = 0) {
  return v == null || Number.isNaN(v) ? "–" : `${fmtNum(v, digits)}${NB}%`;
}
function clampPercent(v) {
  return Math.max(0, Math.min(100, Number(v) || 0));
}
function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function pad2(n) {
  return String(n).padStart(2, "0");
}
function isoDay(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
/** Dnešný dátum podľa miestneho času (YYYY-MM-DD). toISOString() by po polnoci vrátil ešte včerajšok. */
function localToday() {
  return isoDay(new Date());
}
function todayIso() {
  return localToday();
}
function shortDate(d) {
  return `${d.getDate()}. ${d.getMonth() + 1}.`;
}
function longDate(d) {
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
}
function timeHm(d) {
  return d.toLocaleTimeString("sk-SK", { hour: "2-digit", minute: "2-digit" });
}
function dayKeyLabel(key) {
  const [y, m, d] = String(key || "").split("-").map(Number);
  return y ? `${d}. ${m}. ${y}` : "";
}
const MONTH_NAMES = ["Január", "Február", "Marec", "Apríl", "Máj", "Jún", "Júl", "August", "September", "Október", "November", "December"];

// ---- Pravidlá tipov ----
const STRONG_TIP_MIN_PROBABILITY = 72; // STRONG_TIP_MIN_PROBABILITY v oddsMatcher.ts
let MIN_ODDS = 1.5; // 22. 11. 2026 1:24 Michal: späť 1,50; predtým predvolené: 1,50 (2. 11. 2026 20:50 späť z 1,60, spolu s pásmom 70 – 80 %); ak server pošle MIN_ODDS (/api/public/vip-seats), použije sa ten
const ALL_MARKETS_FROM = "2026-11-22T17:45:00Z"; // 22. 11. 2026 18:45: od teraz všetky trhy klientom
// 15. 12. 2026 (Michal): handicap rohov sa do štatistík nerátá nikdy (aj staré tipy) – rovnako server.ts.
const ALWAYS_EXCLUDED_STATS_MARKETS = ["Držanie lopty domácich", "Držanie lopty hostí", "Vyššie držanie lopty", "Góly"]; // 27. 12. 2026 Michal: góly v zápase zrušené aj zo štatistík (rovnako server.ts) // 15. 12. 22:05 Michal: držanie lopty zrušené aj zo štatistík // 15. 12. 22:01 Michal: handicap rohov späť aj so starými tipmi (bolo ["Handicap – rohy"])
// 27. 12. 2026 (Michal): tipy na góly v zápase sa v appke už ani nezobrazujú (Dnes, História, automatické); v databáze ostávajú.
const isHiddenMarketTip = (t) => t.market === "Góly" && !(t.legs && t.legs.length);
// 29. 12. 2026 (Michal): handicap kariet sa už neponúka na pridanie (Dnes, automatické); uložené tipy v Histórii a štatistikách ostávajú.
const isDroppedOffer = (t) => t.market === "Handicap – karty";
// 31. 12. 2026 (Michal): plusový handicap gólov (napr. „Coventry +1“) – len do sledovaných a mimo štatistík, aj staré tipy
// (v databáze ostávajú). Rovnako isGoalHcpPlus v predictor.ts.
const isGoalHcpPlus = (t) => t.market === "Handicap" && !(t.legs && t.legs.length) && /\+\s?\d+([.,]\d+)?\s*$/.test(String(t.selection || ""));
const isExcludedMarketTip = (t) => isGoalHcpPlus(t) || ALWAYS_EXCLUDED_STATS_MARKETS.includes(t.market) || (EXCLUDED_STATS_MARKETS.includes(t.market) && String(t.matchDate || "") < ALL_MARKETS_FROM) || failsRules1124(t) || failsRules1215(t);
// 15. 12. 2026 22:07 (Michal): tipy s dôverou pod 70 % alebo hodnotou pod +5 % sa do štatistík nerátajú (aj staré; v databáze ostávajú). Návrat: RETRO_1215 = false (aj server.ts).
const RETRO_1215 = true;
const failsRules1215 = (t) => RETRO_1215 && !(t.legs && t.legs.length) && typeof t.probability === "number" &&
  (t.probability < 59.95); // 15. 12. 22:18 Michal: pod 60 % alebo hodnota pod +5 %
// 24. 11. 2026 23:15 (Michal): staré tipy, ktoré nespĺňajú NOVÉ pravidlá, sa nerátajú (rovnako ako server, RETRO_1124).
const RETRO_1124 = "off"; // 24. 11. 23:19 Michal: vrátiť späť
const RETRO_1124_REMOVED = /^(Výsledok zápasu|(Góly|Rohy|Karty|Strely na bránu|Fauly) (domácich|hostí)|(Góly|Karty) v [12]\. polčase|Handicap – (karty|strely na bránu))$/;
const failsRules1124 = (t) => RETRO_1124 !== "off" && !(t.legs && t.legs.length) && !t.manualEntry &&
  (RETRO_1124_REMOVED.test(String(t.market || "")) || (RETRO_1124 === "full" && typeof t.probability === "number" && t.probability < clientMinProb(t.market) - 0.001));

const EXCLUDED_STATS_MARKETS = ["Dvojšanca", "Presný výsledok", "Čisté konto", "Handicap – strely na bránu", "Ázijský handicap – strely na bránu", "Karty v 1. polčase", "Karty v 2. polčase"]; // 22. 11. 2026: strely zrušené
const MATCH_STARTED_TEXT = "Zápas už začal – zabudnutý tip pridáš v detaile zápasu (Pridať zabudnutý tip).";
const LIVE_STATUSES = ["1H", "HT", "2H", "ET", "BT", "P", "SUSP", "INT"];
const FINISHED_STATUSES = ["FT", "AET", "PEN"];

/** 23. 11. 2026 (Michal): tip ostáva otvorený, kým ho Michal neuloží – aj počas zápasu a po zápase (predtým 15. 11.: po dohraní nie). */
function autoTipAddable(t) {
  return !!t;
}
/** Zápas už začal (alebo je odložený/zrušený) – tip z neho sa nedá pridať. */
function matchHasStarted(fixture) {
  const status = fixture?.status ?? "NS";
  if (!["NS", "TBD"].includes(status)) return true;
  const t = new Date(fixture?.date).getTime();
  return !isNaN(t) && t <= Date.now();
}
function isOverrideTip(t) {
  return !!t.overrideFilter || (Array.isArray(t.legs) && t.legs.some((l) => l.overrideFilter));
}
/** Minimálny kurz tipu: hodnota aspoň +5 % pri dôvere modelu a zároveň aspoň MIN_ODDS. */
function minOddsFor(bet) {
  if (typeof bet.minOdds === "number") return bet.minOdds;
  const p = (bet.probability ?? 0) / 100;
  return p > 0 ? Math.max(clientMinOdds(bet.market, bet.probability), Math.ceil((clientMinEv(bet.market) / p) * 100) / 100) : clientMinOdds(bet.market);
}
function evPct(ev) {
  const p = Math.round((ev - 1) * 100);
  return `${p >= 0 ? "+" : "−"}${Math.abs(p)}${NB}%`;
}
function strongTipBadge(p, market) {
  if (typeof p === "number" && p < clientMinProb(market))
    return ` <span class="badge-strong" style="opacity:.75" title="Skúšobné pásmo 65 – 69 %: tip sa uloží len na sledovanie – vyhodnotí sa, ale neposiela sa členom a nerátá sa do štatistík.">len sledovať</span>`;
  return typeof p === "number" && p >= STRONG_TIP_MIN_PROBABILITY
    ? ` <span class="badge-strong" title="Dôvera 70 % a viac.">★ 70${NB}%+</span>`
    : "";
}
/** Kurz a hodnota tipu (rovnaké pravidlá ako predtým betOddsHtml). */
function betOddsHtml(bet) {
  if (typeof bet.odds === "number" && bet.odds > 1) {
    const ev = Math.round(((bet.expectedValue ?? 0) - 1) * 100);
    const bk = bet.oddsBookmakers ? ` <span class="faint">· ${bet.oddsBookmakers} stáv.</span>` : "";
    return `<span>Kurz <b>${fmtOdds(bet.odds)}</b>${bk}</span><span>Hodnota <b class="g">${signed(ev, 0)}${NB}%</b></span>`;
  }
  if (typeof bet.minOdds === "number") {
    // Priemerný (férový) kurz podľa modelu – len orientačne; skutočný kurz Michal zadá zo stávkovky.
    return `<span>Priemerný kurz ~${impliedOdds(bet.probability).replace(".", ",")}</span><span><b>Hraj len pri kurze aspoň ${fmtOdds(bet.minOdds)}</b> <span class="faint">(kurz zadaj zo stávkovky)</span></span>`;
  }
  return `<span>Kurz ~${impliedOdds(bet.probability).replace(".", ",")} <span class="faint">(odhad – stávkovky kurz neponúkajú)</span></span>`;
}

// ---- Ikony ----
const ICON = {
  dnes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/></svg>',
  zapasy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/></svg>',
  tipy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  historia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6"/></svg>',
  clenovia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.6c2 .7 3.2 2.5 3.6 5.4"/></svg>',
  nastroje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.1 1.3 11.6c-1-.3-1.1-1 .2-1.5L20.6 2.8c.9-.3 1.6.2 1.3 1.5z"/></svg>',
  result: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M5 4l15 8-15 8 3-8z"/></svg>',
  archive: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M3 5h18v4H3zM5 9v10h14V9M10 13h4"/></svg>',
  unarchive: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M3 5h18v4H3zM5 9v10h14V9M12 17v-5M9.5 14.5 12 12l2.5 2.5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
};

/** Kruh s dôverou okolo percenta. */
/** Dôvera na celé percentá – tesne pod hranicou 68 % (67,5–67,9) s desatinou, aby nevyzerala ako 68 % (31. 10. 2026). */
function probTxt(p) {
  const v = Number(p);
  return v >= 69.5 && v < 70 ? fmtNum(Math.floor(v * 10) / 10, 1) : v.toFixed(0);
}
function ring(p, size = 64) {
  const v = clampPercent(p);
  const C = 2 * Math.PI * 26;
  return `<div class="ring" style="width:${size}px;height:${size}px" aria-label="Dôvera ${Math.round(v)} %"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="5"/><circle cx="32" cy="32" r="26" fill="none" stroke="url(#ringGrad)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${((C * v) / 100).toFixed(1)} 999"/></svg><b>${probTxt(v)}</b></div>`;
}
function crest(logo, cls = "crest") {
  return logo ? `<img class="${cls}" src="${escapeHtml(logo)}" alt="" loading="lazy" />` : `<span class="${cls}"></span>`;
}
/** Znak ligy (30. 10. 2026): keď API logo nepošle, vezme sa podľa ID ligy; ak sa nenačíta, ukáže sa začiatočné písmeno. */
function leagueLogoHtml(league) {
  const src = league.logo || (league.id ? `https://media.api-sports.io/football/leagues/${encodeURIComponent(league.id)}.png` : "");
  const initial = escapeHtml(translateLeagueName(league.name ?? "L").charAt(0));
  const ph = `<span class="lg-logo-ph" aria-hidden="true">${initial}</span>`;
  if (!src) return ph;
  return `<img class="lg-logo" src="${escapeHtml(src)}" alt="" loading="lazy" onerror="this.outerHTML='${ph.replace(/"/g, "&quot;")}'" />`;
}
function skeletonHtml(rows = 3) {
  return `<div class="skel-wrap">${Array.from({ length: rows }).map(() => `<div class="skeleton"></div>`).join("")}</div>`;
}

// ---- Toast, fetch ----
function showToast(message) {
  const isError = /zlyhal|chyba|nepodarilo|neplatn|pod minimom|nevyzerá/i.test(message);
  document.querySelectorAll(".toast").forEach((t) => t.remove()); // naraz len jedno hlásenie
  const toast = document.createElement("div");
  toast.className = `toast ${isError ? "toast-error" : "toast-success"}`;
  toast.setAttribute("role", "status");
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("toast-visible"));
  setTimeout(() => {
    toast.classList.remove("toast-visible");
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Chyba servera (${res.status})`);
  }
  return data;
}
function postJson(url, body) {
  return fetchJson(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
}

// ---- Okná (modály): Escape a klik mimo okna ich zatvoria ----
const modalStack = [];
function openModal(innerHtml, { wide = false, cls = "", onClose } = {}) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `<div class="modal${wide ? " modal-wide" : ""}${cls ? " " + cls : ""}" role="dialog" aria-modal="true">${innerHtml}</div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("modal-open");
  const entry = { overlay, el: overlay.firstElementChild, closed: false };
  entry.close = (result) => {
    if (entry.closed) return;
    entry.closed = true;
    overlay.remove();
    const i = modalStack.indexOf(entry);
    if (i >= 0) modalStack.splice(i, 1);
    if (!modalStack.length) document.body.classList.remove("modal-open");
    if (onClose) onClose(result);
  };
  let downOnBackdrop = false;
  overlay.addEventListener("mousedown", (e) => { downOnBackdrop = e.target === overlay; });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay && downOnBackdrop) entry.close();
  });
  overlay.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => entry.close()));
  modalStack.push(entry);
  return entry;
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (modalStack.length) {
    e.preventDefault();
    modalStack[modalStack.length - 1].close();
    return;
  }
  // bez otvoreného okna: na mobile Escape zatvorí analýzu zápasu
  if (document.getElementById("viewZapasy").classList.contains("an-open")) closeMobileAnalysis();
});

/**
 * Okno na zadanie textu v štýle appky (namiesto window.prompt, ktorý Mac appka
 * nepodporuje). Vráti zadaný text, alebo null pri zrušení.
 */
function promptModal(label, value = "") {
  return new Promise((resolve) => {
    const m = openModal(`
      <h3 class="modal-title-sm">${escapeHtml(label)}</h3>
      <input type="text" inputmode="decimal" class="prompt-input" />
      <div class="modal-actions">
        <button type="button" class="btn ghost" data-cancel>Zrušiť</button>
        <button type="button" class="btn" data-ok>OK</button>
      </div>`, { cls: "modal-sm", onClose: (r) => resolve(r == null ? null : r) });
    const input = m.el.querySelector(".prompt-input");
    input.value = value;
    m.el.querySelector("[data-ok]").onclick = () => m.close(input.value);
    m.el.querySelector("[data-cancel]").onclick = () => m.close(null);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); m.close(input.value); }
    });
    setTimeout(() => { input.focus(); input.select(); }, 0);
  });
}

/**
 * 31. 12. 2026 (Michal: „nech iba ja môžem pridávať tipy“): každý tip klientom treba potvrdiť v okienku.
 * Server tip klientom bez potvrdenia (clientConfirmed) neuloží. `items`: { homeTeam, awayTeam, market, selection, odds, own }.
 */
function confirmClientSave(items) {
  const row = (t) => `<li><b>${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}</b><br>${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(String(t.selection), t.homeTeam, t.awayTeam))}<br><span class="${t.own ? "muted" : "loss"} small">kurz ${fmtOdds(t.odds)} ${t.own ? "(zadaný tebou)" : "(z API – vlastný kurz si nezadal)"}</span></li>`;
  return new Promise((resolve) => {
    const m = openModal(`
      <h3 class="modal-title-sm">${items.length === 1 ? "Uložiť tento tip klientom?" : `Uložiť klientom ${plural(items.length, "tip", "tipy", "tipov")}?`}</h3>
      <ul style="list-style:none;padding:0;margin:12px 0;display:grid;gap:12px;max-height:50vh;overflow:auto">${items.map(row).join("")}</ul>
      <div class="modal-actions">
        <button type="button" class="btn ghost" data-cancel>Zrušiť</button>
        <button type="button" class="btn" data-ok>Áno, uložiť klientom</button>
      </div>`, { cls: "modal-sm", onClose: (v) => resolve(v === true) });
    m.el.querySelector("[data-ok]").onclick = () => m.close(true);
    m.el.querySelector("[data-cancel]").onclick = () => m.close(false);
  });
}

/**
 * Pri každom uložení tipu sa appka spýta na kurz stávkovky (Fortuna, Tipsport,
 * Niké – v API nie sú). Predvyplnený je kurz z API, ak je. Vráti kurz,
 * alebo null = tip neukladať (zrušené alebo kurz pod minimom).
 */
async function askRealOdds(bet) {
  const min = minOddsFor(bet);
  const pre = typeof bet.odds === "number" && bet.odds > 1 ? fmtOdds(bet.odds) : "";
  const raw = await promptModal(`Kurz tvojej stávkovky, napr. 1,85 (minimum ${fmtOdds(min)})`, pre);
  if (raw == null) return null;
  const odd = parseFloat(String(raw).replace(",", "."));
  if (!(odd > 1)) { showToast("Neplatný kurz – tip sa neuložil."); return null; }
  // Poistka: kurz nad 20 pri tipe s dôverou 68 – 80 % je takmer iste preklep (napr. hranica namiesto kurzu).
  if (odd > 20) { showToast(`${fmtOdds(odd)} nevyzerá ako kurz – tip sa neuložil. Zadaj kurz, napr. 1,85.`); return null; }
  if (odd < min) { showToast(`Kurz ${fmtOdds(odd)} je pod minimom ${fmtOdds(min)} – tip sa neuložil, radšej ho vynechaj.`); return null; }
  if (!confirmHighValue(bet, odd)) return null;
  return Math.round(odd * 100) / 100;
}

/**
 * Poistka (30. 10. 2026): hodnota nad +25 % s tvojím kurzom znamená, že kurz je oveľa vyšší ako
 * u ostatných stávkoviek – často preklep alebo iný trh. Vráti hodnotu v % (napr. 27), inak null.
 */
function highValuePct(bet, odd) {
  const p = bet?.probability;
  if (typeof p !== "number" || !(odd > 1)) return null;
  const ev = (p / 100) * odd;
  // 24. 11. 2026 23:30 (Michal): rovnaký tip s iným kurzom prejde, ak má kurz aspoň 1,50 – horná hranica +25 % neplatí,
  // upozornenie len pri zjavnom preklepe (hodnota nad +60 %, napr. 2,30 namiesto 1,30 pri 70 %).
  return ev > TYPO_EV ? Math.round((ev - 1) * 100) : null;
}
function confirmHighValue(bet, odd) {
  // 28. 11. 2026 (Michal: „prečo to nejde uložiť“): potvrdzovacie okno v appke (telefón / Mac) sa nemusí ukázať a tip sa
  // potom neuložil. Upozornenie „Skontroluj kurz“ ostáva pri políčku, uloženie už nič neblokuje.
  return true;
  const pct = highValuePct(bet, odd);
  if (pct == null) return true;
  return window.confirm(`Skontroluj kurz – je oveľa vyšší ako u ostatných stávkoviek.\n\nPri kurze ${fmtOdds(odd)} a dôvere ${fmtNum(bet.probability, 0)}${NB}% vychádza hodnota +${pct}${NB}%. Nie je to preklep alebo iný trh?\n\nUložiť tip aj tak?`);
}

const TIPS_TO_TELEGRAM_OFF = true;
/** Výber Telegram kanála: "premium", "free", alebo null = neposielať. */
function askTelegramTarget() {
  // 6. 12. 2026 (Michal): tipy sa do Telegramu už neposielajú – kanál je len na výsledky a tie posiela server sám.
  if (TIPS_TO_TELEGRAM_OFF) return Promise.resolve(null);
  return new Promise((resolve) => {
    const m = openModal(`
      <h3>Odoslať do Telegramu?</h3>
      <div class="tg-choices">
        <button type="button" class="btn" id="tgChoicePremium">◆ Členský kanál</button>
        <button type="button" class="btn" id="tgChoiceFree">★ FREE kanál</button>
        <button type="button" class="btn ghost" id="tgChoiceNone">Neposielať</button>
      </div>`, { cls: "modal-sm", onClose: (r) => resolve(r || null) });
    m.el.querySelector("#tgChoicePremium").onclick = () => m.close("premium");
    m.el.querySelector("#tgChoiceFree").onclick = () => m.close("free");
    m.el.querySelector("#tgChoiceNone").onclick = () => m.close(null);
  });
}

/** Skúšobné pásmo (21. 10. 2026): tipy pod 68 % sa ukladajú len na sledovanie (rovnako ako server). */
// 2. 11. 2026 20:50: pásmo pre klientov 70 – 80 % (predtým 68).
// 12. 11. 2026 (Michal, SKÚŠKA): 65 – 80 % – návrat: 70 (spolu s BAND_65_TRIAL = false v src/oddsMatcher.ts).
const WATCH_BELOW = 72; // 22. 11. 2026 16:42 Michal: znova 72 % (16:18 krátko 70 %); // 19. 11. 2026 (Michal): 69,6 % = zaokrúhlene 70 %; návrat 70 (aj MIN_PROBABILITY v oddsMatcher.ts)
const WATCH_BELOW_LABEL = 72; // v textoch
// 22. 11. 2026 17:29 (Michal): handicap rohov klientom od 60 %, kurz od 1,60 (= clientMinProb / clientMinOdds v oddsMatcher.ts).
const HCP_CORNERS_MARKET = "Handicap – rohy";
const clientMinProb = (market) => market === HCP_CORNERS_MARKET ? 60 : (/^(Handicap( – |$)|Držanie lopty|Fauly)/.test(market || "") ? 60 : WATCH_BELOW); // 15. 12. 22:18 Michal: späť 60 % + hodnota +5 % // 15. 12. 2026 22:06 (Michal): handicapy a fauly od 70 % (predtým 60) // 28. 11. 2026 15:44 (Michal): od 60 % (60 – 64,9 % kurz od 1,60) // 28. 11. 2026 (Michal): handicapy, držanie lopty a fauly od 65 % // 24. 11. 23:22 (Michal): 70 % LEN handicapy (gólov, rohov), všetko ostatné vrátane držania lopty od 72 %, ostatné od 72 % // 23. 11.: aj fauly v zápase a strely od 60 % // 22. 11. 19:54: aj handicap gólov od 60 %; 23. 11. (Michal): všetky handicapy od 60 %
const clientMinOdds = (market, prob) => Math.max(market === HCP_CORNERS_MARKET ? Math.max(1.5, MIN_ODDS) : MIN_ODDS, typeof prob === "number" && prob < 65 && /^(Handicap( – |$)|Držanie lopty|Fauly)/.test(market || "") ? 1.6 : 0); // 28. 11. 15:44: 60 – 64,9 % od 1,60 // 23. 11. 2026: handicap rohov od 1,50
// 28. 11. 2026 15:05 (Michal): handicapy, držanie lopty a fauly (od 65 %) stačí kurz od 1,50 – bez spodnej hranice hodnoty (ako server clientMinEv).
const clientMinEv = (_market) => MIN_EV; // 15. 12. 22:25 Michal: nové tipy aj handicapy/fauly +5 % (spätne len pod 60 %) // 15. 12. 22:18 Michal: aj handicapy a fauly +5 % // 15. 12. 22:10 Michal: pri handicapoch a fauloch bez +5 %
const MIN_EV = 1.044; // MIN_EXPECTED_VALUE v oddsMatcher.ts (69,6 % × 1,50)
const TYPO_EV = 1.6;
const MAX_EV = 1.254; // SUSPICIOUS_EXPECTED_VALUE v oddsMatcher.ts (19. 11. 2026: do +25,4 %)
const isWatchTip = (tip) => !(tip.legs && tip.legs.length) && (tip.strictFail || (!tip.manualEntry && !tip.bookLine && typeof tip.probability === "number" && tip.probability < clientMinProb(tip.market)));

async function maybeOfferTelegram(tipId, tip) {
  if (tip && tip.sameTypeMoved) {
    showToast("Zápas už má tip pre klientov (zo zápasu ide z každého druhu len 1 tip) – tento je uložený len na sledovanie, neposiela sa a nerátá do štatistík.");
    return;
  }
  if (tip && tip.strictFail) {
    showToast("Tip neprešiel kontrolou 60 / 40 – je uložený len na sledovanie, neposiela sa a nerátá do štatistík.");
    return;
  }
  if (tip && isWatchTip(tip)) {
    showToast(`Tip s dôverou pod ${WATCH_BELOW_LABEL}${NB}% je uložený len na sledovanie – neposiela sa a nerátá do štatistík.`);
    return;
  }
  const target = await askTelegramTarget();
  if (!target) return;
  try {
    await postJson(`/api/tips/${tipId}/telegram`, { target });
    showToast("Tip odoslaný do kanála na Telegrame.");
  } catch (err) {
    showToast(`Odoslanie do Telegramu zlyhalo: ${err.message}`);
  }
}

// ---- Navigácia (obrazovky) ----
let coopLinks = []; // Spolupráca – osobné odkazy pre klientov (nižšie loadCoopLinks)
let coopNew = 0;
let coopUsing = null; // odkaz, z ktorého sa práve zapisuje člen
const VIEWS = [
  { id: "dnes", label: "Dnes", short: "Dnes" },
  { id: "zapasy", label: "Zápasy", short: "Zápasy" },
  { id: "tipy", label: "Tipy dňa", short: "Tipy dňa" },
  { id: "historia", label: "História tipov", short: "História" },
  { id: "clenovia", label: "Členovia", short: "Členovia" },
  { id: "nastroje", label: "Nástroje", short: "Nástroje" },
  { id: "spolupraca", label: "Členstvo", short: "Členstvo", hidden: true, parent: "nastroje" }, // 11. 11. 2026: priečinok v Nástrojoch, nie v menu
];
let currentView = "dnes";

function renderNav() {
  const count = fixtureTotalCount ? `<span class="cnt">${fixtureTotalCount}</span>` : "";
  const navOn = (v) => v.id === currentView || VIEWS.some((x) => x.id === currentView && x.parent === v.id);
  document.getElementById("sideNav").innerHTML = VIEWS.filter((v) => !v.hidden).map(
    (v) => `<a href="#${v.id}" data-nav="${v.id}" class="${navOn(v) ? "on" : ""}">${ICON[v.id]}<span>${v.label}</span>${v.id === "zapasy" ? count : v.id === "nastroje" && coopNew ? `<span class="cnt">${coopNew}</span>` : ""}</a>`
  ).join("");
  document.getElementById("tabBar").innerHTML = VIEWS.filter((v) => !v.hidden).map(
    (v) => `<a href="#${v.id}" data-nav="${v.id}" class="${navOn(v) ? "on" : ""}">${ICON[v.id]}<span>${v.short}</span></a>`
  ).join("");
}

function showView(id) {
  if (!VIEWS.some((v) => v.id === id)) id = "dnes";
  const changed = id !== currentView;
  currentView = id;
  document.querySelectorAll(".view").forEach((s) => { s.hidden = s.dataset.view !== id; });
  renderNav();
  if (changed) window.scrollTo(0, 0);
  if (id === "dnes") void renderDnes();
  if (id === "historia") openTipsHistory();
  if (id === "clenovia") openSubscribers();
  if (id === "spolupraca") void loadCoopLinks();
  if (id === "tipy") { renderDayTipsView(); void syncDayTipSaved(); }
}
window.addEventListener("hashchange", () => showView(location.hash.slice(1)));
function goTo(id) {
  if (location.hash.slice(1) === id) showView(id);
  else location.hash = id;
}

// ---- Počet členov podľa členstva: Štart, Gold, Platinum (bez obmedzenia miest) ----
function seatsHtml(t) {
  const row = (key, label) => {
    const r = t && t[key];
    let val = "–", full = false, bar = "";
    if (r) {
      // Členstvá sú bez obmedzenia miest (total = null)
      val = r.total == null ? `${r.occupied} čl.` : `${r.occupied} / ${r.total}`;
      full = r.total != null && r.left <= 0;
      if (r.total) bar = `<div class="bar"><i style="width:${Math.min(100, Math.round((r.occupied / r.total) * 100))}%"></i></div>`;
    }
    return `<div class="r${full ? " full" : ""}">${label}<b>${val}</b></div>${bar}`;
  };
  return `<small>Členstvo</small>${["b30", "b50", "b100"].map((t) => row(t, `${MEMBER_NAME[t]} · ${MEMBER_LENGTH_LABEL[t]}`)).join("")}`;
}
function renderSeats(terms) {
  { const sb = document.getElementById("seatBox"); if (sb) sb.innerHTML = seatsHtml(terms); }
  { const sm = document.getElementById("seatBoxMobile"); if (sm) sm.innerHTML = seatsHtml(terms); }
}
async function loadSeats() {
  renderSeats(null);
  try {
    const res = await fetch("/api/public/vip-seats", { cache: "no-store" });
    if (!res.ok) throw new Error();
    const d = await res.json();
    if (typeof d.minOdds === "number" && d.minOdds > 1 && d.minOdds < 5) MIN_ODDS = d.minOdds;
    const t = d.terms;
    if (!t || !t.p100) return;
    renderSeats(t);
  } catch {
    /* pri chybe ostane „–“ */
  }
}
document.getElementById("seatBox")?.addEventListener("click", () => goTo("clenovia"));

// =====================================================================
// ZÁPASY
// =====================================================================
let selectedLeagueIds = new Set();
let currentFixtures = [];
let lastFixtureResults = [];
let fixtureTotalCount = 0;
let selectedFixtureId = null;
let fixturesLoading = false;
let fixturesPromise = null;
// Zápasy (30. 10. 2026, Michal): súťaže sú zbalené ako karty, ťuknutím na súťaž sa otvoria jej zápasy.
// Otvorené súťaže zostávajú otvorené aj po automatickom obnovení.
const openLeagues = new Set();
// Čas výkopu v Zápasoch (30. 10. 2026, Michal): ťuknutím na čas sa ukážu len zápasy s týmto výkopom. "" = všetky.
let fixtureTime = "";

const matchDateInput = document.getElementById("matchDateInput");
const fixtureListEl = document.getElementById("fixtureList");
const fixtureSearchEl = document.getElementById("fixtureSearch");
const analysisPaneEl = document.getElementById("analysisPane");
const viewZapasyEl = document.getElementById("viewZapasy");

/**
 * Odhadne sezónu (rok jej začiatku) podľa zvoleného dátumu: júl – december patrí
 * do sezóny toho istého roka, január – jún do sezóny predošlého roka.
 */
function guessSeasonFromDate(dateStr) {
  const d = new Date(dateStr);
  const month = d.getMonth() + 1;
  return month >= 7 ? d.getFullYear() : d.getFullYear() - 1;
}
function currentSeason() {
  return guessSeasonFromDate(matchDateInput.value || localToday());
}
function shiftDay(key, delta) {
  const [y, m, d] = key.split("-").map(Number);
  return isoDay(new Date(y, m - 1, d + delta));
}
function syncDayChips() {
  const today = localToday();
  const val = matchDateInput.value || today;
  let matched = false;
  document.querySelectorAll("#dayChips [data-day]").forEach((c) => {
    const on = shiftDay(today, Number(c.dataset.day)) === val;
    c.classList.toggle("on", on);
    if (on) matched = true;
  });
  const chip = document.getElementById("dateChip");
  chip.classList.toggle("on", !matched);
  const [y, m, d] = val.split("-").map(Number);
  document.getElementById("dateChipText").textContent = matched ? "" : `${d}. ${m}.${y !== new Date().getFullYear() ? " " + y : ""}`;
}
function setMatchDate(key) {
  if (!key) return;
  matchDateInput.value = key;
  syncDayChips();
  loadFixtures();
}
document.getElementById("dayChips").addEventListener("click", (e) => {
  const c = e.target.closest("[data-day]");
  if (c) setMatchDate(shiftDay(localToday(), Number(c.dataset.day)));
});
document.getElementById("dateChip").addEventListener("click", () => {
  try {
    matchDateInput.showPicker();
  } catch {
    matchDateInput.focus();
    matchDateInput.click();
  }
});
matchDateInput.addEventListener("change", () => setMatchDate(matchDateInput.value));

async function init() {
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C2B6A4"/></linearGradient></defs></svg>`
  );
  matchDateInput.value = localToday();
  syncDayChips();
  syncMemberPrice();
  document.getElementById("subStart").value = todayIso();
  updateSubEndPreview();
  showView(location.hash.slice(1) || "dnes");
  loadSeats();
  try {
    const leagues = await fetchJson("/api/leagues");
    leagues.forEach((league) => selectedLeagueIds.add(league.id)); // všetky ligy sú vždy zahrnuté
  } catch (err) {
    fixtureListEl.innerHTML = `<p class="empty">Ligy sa nepodarilo načítať: ${escapeHtml(err.message)}</p>`;
    return;
  }
  // Appka rovno pri otvorení sama načíta dnešné zápasy – netreba na nič klikať.
  loadFixtures();
}

// Počítadlo načítaní: zoznam smie vykresliť len posledné spustené načítanie
// (inak by pomalšia staršia odpoveď prepísala zvolený deň).
let fixturesRequestId = 0;

function loadFixtures(silent = false) {
  fixturesPromise = doLoadFixtures(silent);
  return fixturesPromise;
}

async function doLoadFixtures(silent) {
  const requestId = ++fixturesRequestId;
  const date = matchDateInput.value || localToday();
  const season = guessSeasonFromDate(date);
  const leagueIds = Array.from(selectedLeagueIds);
  if (!leagueIds.length) return;
  if (!silent) {
    fixturesLoading = true;
    fixtureListEl.innerHTML = skeletonHtml(6);
    updateDayTipsPromo();
  }
  try {
    const results = await Promise.all(
      leagueIds.map(async (leagueId) => {
        try {
          const fixtures = await fetchJson(`/api/fixtures?league=${encodeURIComponent(leagueId)}&season=${season}&date=${date}`);
          return { leagueId, fixtures: Array.isArray(fixtures) ? fixtures : [] };
        } catch (err) {
          return { leagueId, fixtures: [], error: String(err?.message ?? err) };
        }
      })
    );
    if (requestId !== fixturesRequestId) return; // medzitým sa spustilo novšie načítanie
    const failed = results.filter((r) => r.error);
    // Chyby API (napr. vyčerpaný denný limit) nezamlčíme – inak by to vyzeralo ako deň bez zápasov.
    if (failed.length === results.length && failed.length > 0) {
      if (!silent) {
        currentFixtures = [];
        lastFixtureResults = [];
        fixtureTotalCount = 0;
        renderNav();
        fixtureListEl.innerHTML = `<p class="empty">Zápasy sa nepodarilo načítať: ${escapeHtml(failed[0].error)}<br><span class="muted small">Skús to o chvíľu znova. Ak ide o denný limit API, obnoví sa o polnoci.</span></p>`;
      }
      return;
    }
    currentFixtures = results.flatMap((r) => r.fixtures);
    lastFixtureResults = results;
    fixtureTotalCount = currentFixtures.length;
    renderNav();
    renderFixtureList();
  } catch (err) {
    if (!silent && requestId === fixturesRequestId) fixtureListEl.innerHTML = `<p class="empty">Chyba pri načítaní: ${escapeHtml(err.message)}</p>`;
  } finally {
    if (requestId === fixturesRequestId) {
      fixturesLoading = false;
      updateDayTipsPromo();
      // Tipy dňa ešte nespustené: obnoviť počet zápasov a výber času výkopu.
      if (currentView === "tipy" && !dayTips.ran && !dayTipsRun.running && !dayTipsDetail) renderDayTipsView();
    }
  }
}

// Appka si sama každé 3 minúty potichu znova natiahne zoznam zápasov,
// aby dohraté zápasy a živé skóre boli aktuálne bez klikania.
setInterval(() => {
  if (selectedLeagueIds.size) loadFixtures(true);
}, 3 * 60 * 1000);

function normText(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function fixtureRowHtml(f) {
  const d = new Date(f.date);
  const isLive = LIVE_STATUSES.includes(f.status);
  const isDone = FINISHED_STATUSES.includes(f.status);
  const liveLabel = f.status === "HT" ? "Polčas" : f.status === "BT" ? "Prestávka" : `${f.elapsed ?? "?"}′`;
  const timeHtml = isLive
    ? `<span class="fx-time live">${liveLabel}</span>`
    : `<span class="fx-time"><time>${escapeHtml(timeHm(d))}</time>${isoDay(d) !== matchDateInput.value ? `<small>${shortDate(d)}</small>` : ""}</span>`;
  const right = isLive
    ? `<span class="live-score"><i class="live-dot"></i>${f.goalsHome ?? 0}:${f.goalsAway ?? 0}</span>`
    : isDone
      ? `<span class="done-score" title="Koniec zápasu">${f.goalsHome ?? 0}:${f.goalsAway ?? 0}</span>`
      : "";
  return `<div class="fx${f.fixtureId === selectedFixtureId ? " on" : ""}" role="button" tabindex="0" data-fid="${f.fixtureId}">
    ${timeHtml}
    <div class="t">
      <div>${crest(f.homeTeam.logo)}<span>${escapeHtml(translateTeamName(f.homeTeam.name))}</span></div>
      <div>${crest(f.awayTeam.logo)}<span>${escapeHtml(translateTeamName(f.awayTeam.name))}</span></div>
    </div>
    ${right}
  </div>`;
}

/** Riadok časov výkopu nad súťažami: Všetky · 11:30 · 13:00 … s počtom zápasov. */
function fixtureTimeBarHtml() {
  const counts = new Map();
  for (const f of currentFixtures) {
    const t = kickoffTime(f);
    if (t) counts.set(t, (counts.get(t) || 0) + 1);
  }
  if (fixtureTime && !counts.has(fixtureTime)) fixtureTime = "";
  if (counts.size < 2) return "";
  const chip = (t, label, n) =>
    `<button type="button" class="chip${fixtureTime === t ? " on" : ""}" data-fx-time="${escapeHtml(t)}">${label}<b class="dt-time-n">${n}</b></button>`;
  return `<div class="fx-times"><span class="dt-times-l">Čas výkopu</span><div class="chips">${chip("", "Všetky", currentFixtures.length)}${[...counts.keys()]
    .sort()
    .map((t) => chip(t, escapeHtml(t), counts.get(t)))
    .join("")}</div></div>`;
}

function renderFixtureList() {
  const results = lastFixtureResults;
  const failed = results.filter((r) => r.error);
  const q = normText(fixtureSearchEl.value.trim());
  const groups = results
    .filter((r) => r.fixtures.length > 0)
    .map((r) => {
      const league = r.fixtures[0].league || {};
      const leagueMatch = q && (normText(league.name).includes(q) || normText(translateLeagueName(league.name)).includes(q));
      const fixtures = !q || leagueMatch
        ? r.fixtures
        : r.fixtures.filter((f) =>
            [f.homeTeam.name, f.awayTeam.name, translateTeamName(f.homeTeam.name), translateTeamName(f.awayTeam.name)].some((n) => normText(n).includes(q))
          );
      return { league, fixtures: fixtureTime ? fixtures.filter((f) => kickoffTime(f) === fixtureTime) : fixtures };
    })
    .filter((g) => g.fixtures.length > 0)
    .sort(byLeagueOrder((g) => g.league.name));

  let html = "";
  if (failed.length) {
    html += `<p class="list-note">Pri ${failed.length} ${failed.length === 1 ? "lige" : "ligách"} sa zápasy nepodarilo načítať: ${escapeHtml(failed[0].error)}</p>`;
  }
  if (!results.some((r) => r.fixtures.length)) {
    html += `<p class="empty">Pre vybrané ligy sa v tento deň nekonajú žiadne zápasy.</p>`;
  } else if (!groups.length) {
    html += `<p class="empty">Pre „${escapeHtml(fixtureSearchEl.value.trim())}“ sa nič nenašlo.</p>`;
  }
  html += fixtureTimeBarHtml();
  // Súťaže v pevnom poradí a v skupinách (najvyššie ligy, druhé ligy, Liga majstrov).
  if (groups.length > 1 && !fixtureTime) {
    const allCollapsed = !q && groups.every((g) => !openLeagues.has(g.league.name ?? "Liga"));
    html += `<div class="lg-tools"><span class="faint small">${plural(groups.length, "súťaž", "súťaže", "súťaží")} · ${plural(groups.reduce((a, g) => a + g.fixtures.length, 0), "zápas", "zápasy", "zápasov")}</span><button type="button" class="btn ghost sm" data-lg-all="${allCollapsed ? "open" : "close"}">${allCollapsed ? "Rozbaliť všetky" : "Zbaliť všetky"}</button></div>`;
  }
  let lastGroup = -1;
  html += groups
    .map(({ league, fixtures }) => {
      const name = league.name ?? "Liga";
      const collapsed = !openLeagues.has(name) && !q && !fixtureTime && !fixtures.some((f) => f.fixtureId === selectedFixtureId);
      const info = leagueInfo(name);
      const live = fixtures.filter((f) => LIVE_STATUSES.includes(f.status)).length;
      const upcoming = fixtures.filter((f) => !LIVE_STATUSES.includes(f.status) && !FINISHED_STATUSES.includes(f.status));
      const meta = live
        ? `<span class="lg-live"><i class="live-dot"></i>${live} naživo</span>`
        : upcoming.length
          ? `prvý výkop ${escapeHtml(timeHm(new Date(Math.min(...upcoming.map((f) => new Date(f.date).getTime())))))}`
          : "odohrané";
      const head = info.group !== lastGroup ? `<div class="lg-sec">${escapeHtml(LEAGUE_GROUPS[info.group])}</div>` : "";
      lastGroup = info.group;
      return `${head}<div class="league-group${collapsed ? "" : " open"}">
        <button type="button" class="lg" data-league="${escapeHtml(name)}" aria-expanded="${!collapsed}">
          ${leagueLogoHtml(league)}
          <span class="lg-name"><b>${escapeHtml(translateLeagueName(name))}</b><small>${info.country ? `${escapeHtml(info.country)} · ` : ""}${meta}</small></span>
          <em class="lg-count">${fixtures.length}</em>
          <span class="chev" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </button>
        <div class="lg-rows"${collapsed ? " hidden" : ""}>${fixtures.map(fixtureRowHtml).join("")}</div>
      </div>`;
    })
    .join("");
  fixtureListEl.innerHTML = html;
}

fixtureSearchEl.addEventListener("input", () => renderFixtureList());

fixtureListEl.addEventListener("click", (e) => {
  const tb = e.target.closest("[data-fx-time]");
  if (tb) {
    fixtureTime = fixtureTime === tb.dataset.fxTime ? "" : tb.dataset.fxTime;
    renderFixtureList();
    updateDayTipsPromo();
    return;
  }
  const all = e.target.closest("[data-lg-all]");
  if (all) {
    const names = [...fixtureListEl.querySelectorAll(".lg")].map((b) => b.dataset.league);
    for (const n of names) all.dataset.lgAll === "close" ? openLeagues.delete(n) : openLeagues.add(n);
    if (all.dataset.lgAll === "close") selectedFixtureId = null;
    renderFixtureList();
    return;
  }
  const lg = e.target.closest(".lg");
  if (lg) {
    const name = lg.dataset.league;
    const group = lg.closest(".league-group");
    if (group?.classList.contains("open")) {
      openLeagues.delete(name);
      // súťaž so zvoleným zápasom ostáva inak otvorená – pri zbalení výber zrušíme
      if (group.querySelector(".fx.on")) selectedFixtureId = null;
    } else openLeagues.add(name);
    renderFixtureList();
    return;
  }
  const row = e.target.closest(".fx");
  if (row) openFixtureRow(row);
});
fixtureListEl.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const row = e.target.closest(".fx");
  if (row) { e.preventDefault(); openFixtureRow(row); }
});

function openFixtureRow(row) {
  const fixture = currentFixtures.find((f) => String(f.fixtureId) === row.dataset.fid);
  if (!fixture) return;
  fixtureListEl.querySelectorAll(".fx.on").forEach((n) => n.classList.remove("on"));
  row.classList.add("on");
  analyzeFixture(fixture);
}

const isMobile = () => window.matchMedia("(max-width: 899px)").matches;
let listScrollY = 0;
function openMobileAnalysis(title) {
  document.getElementById("anMobileTitle").textContent = title;
  if (!isMobile()) return;
  if (!viewZapasyEl.classList.contains("an-open")) listScrollY = window.scrollY;
  viewZapasyEl.classList.add("an-open");
  window.scrollTo(0, 0);
}
function closeMobileAnalysis() {
  viewZapasyEl.classList.remove("an-open");
  requestAnimationFrame(() => window.scrollTo(0, listScrollY));
}
document.getElementById("anBackBtn").addEventListener("click", closeMobileAnalysis);

// ---- Tipy dňa – karta v zozname zápasov ----
function updateDayTipsPromo() {
  const el = document.getElementById("dtPromoText");
  if (fixturesLoading) { el.textContent = "Načítavam zápasy…"; return; }
  const n = currentFixtures.filter((f) => !matchHasStarted(f) && (!fixtureTime || kickoffTime(f) === fixtureTime)).length;
  el.textContent = n
    ? `Naraz prejde ${plural(n, "zápas", "zápasy", "zápasov")} ${fixtureTime ? `o ${fixtureTime}` : "pred výkopom"}`
    : fixtureTime ? `O ${fixtureTime} už nie sú zápasy pred výkopom` : "V tento deň už nie sú zápasy pred výkopom";
}
document.getElementById("dtPromoBtn").addEventListener("click", () => {
  goTo("tipy");
  dayTipsTime = fixtureTime;
  showDayTips();
});

// =====================================================================
// ANALÝZA ZÁPASU
// =====================================================================
// Počítadlo zobrazení analýzy: vykresliť smie len posledná požiadavka –
// pomalšia staršia odpoveď nesmie prepísať novší výber.
let analysisViewId = 0;

async function analyzeFixture(fixture) {
  const viewId = ++analysisViewId;
  selectedFixtureId = fixture.fixtureId;
  openMobileAnalysis(`${translateTeamName(fixture.homeTeam.name)} – ${translateTeamName(fixture.awayTeam.name)}`);
  analysisPaneEl.innerHTML = skeletonHtml(5);
  if (!isMobile()) window.scrollTo({ top: 0, behavior: "smooth" });
  try {
    const result = await requestAnalysis(fixture);
    if (viewId !== analysisViewId) return; // medzitým bol vybraný iný zápas
    renderAnalysis(result, analysisPaneEl, { onRecalc: () => analyzeFixture(fixture) });
  } catch (err) {
    if (viewId !== analysisViewId) return;
    analysisPaneEl.innerHTML = `<div class="empty">Analýzu sa nepodarilo vypočítať: ${escapeHtml(err.message)}</div>`;
  }
}

function requestAnalysis(fixture) {
  return postJson("/api/analyze", { fixture, leagueId: fixture.league.id, season: fixture.league.season });
}

/** Najväčší počet stávkoviek, z ktorých pochádzajú kurzy tipov zápasu. */
function bookmakersCount(r) {
  const all = [...(r.bestBets || []), ...(r.lowValueBets || []), ...(r.allCandidates || [])];
  return all.reduce((mx, b) => Math.max(mx, Number(b.oddsBookmakers) || 0), 0);
}

function dayWord(d) {
  const key = isoDay(d), today = localToday();
  if (key === today) return "Dnes";
  if (key === shiftDay(today, 1)) return "Zajtra";
  if (key === shiftDay(today, -1)) return "Včera";
  return longDate(d);
}

function renderAnalysis(r, root, opts = {}) {
  const f = r.fixture;
  const home = translateTeamName(f.homeTeam.name);
  const away = translateTeamName(f.awayTeam.name);
  const tr = (text) => translateNamesInText(text, f.homeTeam.name, f.awayTeam.name);
  const started = matchHasStarted(f);
  const kick = new Date(f.date);
  const referee = f.referee || r.referee?.name || "";
  const topBets = r.bestBets || [];

  // --- hlavička ---
  const isLive = LIVE_STATUSES.includes(f.status);
  const isDone = FINISHED_STATUSES.includes(f.status);
  const midBig = (isLive || isDone) && f.goalsHome != null ? `${f.goalsHome}:${f.goalsAway}` : escapeHtml(isNaN(kick) ? "" : timeHm(kick));
  const midSub = [
    isNaN(kick) ? "" : dayWord(kick),
    isLive ? (f.status === "HT" ? "polčas" : `${f.elapsed ?? "?"}. minúta`) : isDone ? "koniec zápasu" : "",
    referee ? `rozhodca ${escapeHtml(referee.split(",")[0])}` : "",
  ].filter(Boolean).join(" · ");
  const header = `
    ${opts.back ? `<button type="button" class="btn ghost sm back-link" data-back>${escapeHtml(opts.back.label)}</button>` : ""}
    <div class="mh">
      <div class="team">${crest(f.homeTeam.logo, "crest crest-lg")}<span>${escapeHtml(home)}</span></div>
      <div class="mid">
        <small>${escapeHtml(translateLeagueName(f.league.name))}</small>
        <b>${midBig}</b>
        <span>${midSub}</span>
        <span class="season">sezóna ${escapeHtml(f.league.season)}</span>
      </div>
      <div class="team">${crest(f.awayTeam.logo, "crest crest-lg")}<span>${escapeHtml(away)}</span></div>
    </div>`;

  // --- stav: zostava, odpočet, odohraté zápasy, kurzy ---
  // Zostavy API zverejňuje zvyčajne asi hodinu pred výkopom. Prepočet načíta analýzu
  // znova – s aktuálnou zostavou (hráč na lavičke = čiastočne chýba) aj aktuálnymi kurzami.
  const lc = r.lineupConfirmed || {};
  const both = lc.home && lc.away;
  const chips = [];
  // Rozhodcu služba často zverejní až deň pred zápasom – dovtedy model ráta karty a fauly bez neho.
  if (referee && !r.referee && !isDone) chips.push(`<span class="st" title="Rozhodca pískal v tejto súťaži menej ako 3 zápasy, preto o ňom nie je dosť štatistík.">Rozhodca má málo zápasov v dátach · karty a fauly bez neho</span>`);
  if (!referee && !isDone) chips.push(`<span class="st" title="Rozhodcu zvyčajne zverejnia deň pred zápasom alebo v deň zápasu. Potom stačí kliknúť na „Prepočítať“.">Rozhodca zatiaľ nie je známy · karty a fauly bez neho</span>`);
  if (!started) {
    chips.push(both ? `<span class="st g">✓ Potvrdená zostava</span>` : `<span class="st">Zostava ešte nie je zverejnená</span>`);
    const mins = Math.round((kick.getTime() - Date.now()) / 60000);
    if (mins > 0 && mins < 24 * 60) chips.push(`<span class="st">Výkop o <b>${mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`}</b></span>`);
  }
  if (r.seasonGamesPlayed) {
    chips.push(`<span class="st" title="Odohratých zápasov v tejto sezóne: ${escapeHtml(home)} ${r.seasonGamesPlayed.home}, ${escapeHtml(away)} ${r.seasonGamesPlayed.away}">Odohraté zápasy: ${escapeHtml(home)} <b>${r.seasonGamesPlayed.home}</b> · ${escapeHtml(away)} <b>${r.seasonGamesPlayed.away}</b></span>`);
  }
  const bk = bookmakersCount(r);
  if (bk > 0) chips.push(`<span class="st">Kurzy z <b>${bk}</b> ${bk === 1 ? "stávkovky" : "stávkoviek"}</span>`);
  else if (r.oddsAvailable === false) chips.push(`<span class="st">Bez kurzov stávkoviek</span>`);
  const oddsBtn = `<button type="button" class="btn ghost xs" data-odds-check title="Ukáže, aké stávky na rohy posiela API stávkoviek">Kurzy rohov z API</button>`;
  const lineupBtns = started
    ? oddsBtn
    : `${oddsBtn}${both ? "" : `<button type="button" class="btn ghost xs" data-lineup-check title="Ukáže, čo k zostave vracia API">Skontrolovať API</button>`}
       <button type="button" class="btn ghost xs" data-lineup-recalc>↻ Prepočítať</button>`;
  const lineupNote = started
    ? ""
    : both
      ? "✓ Počítané s potvrdenou zostavou (hráči na lavičke sa rátajú ako čiastočne chýbajúci)."
      : "Zostava ešte nie je zverejnená – zvyčajne býva asi hodinu pred výkopom. Potom klikni na „Prepočítať“.";
  const statusHtml = `
    <div class="status">${chips.join("")}${lineupBtns}</div>
    ${lineupNote ? `<p class="note">${escapeHtml(lineupNote)}</p>` : ""}
    <p class="note" data-lineup-out></p>
    ${r.sampleSizeWarning ? `<div class="warn-box">⚠️ ${escapeHtml(tr(r.sampleSizeWarning))}</div>` : ""}
    ${started ? `<div class="locked">⏱ Zápas už začal. Zabudol si tip uložiť? Pridáš ho nižšie – s dôverou a kurzom, ktoré server zapísal pred výkopom.</div>` : ""}`;

  // --- odporúčané tipy (server vracia pásmo 68 – 80 %, max. 1 na trh) ---
  const tipsHtml = topBets.length
    ? `<div class="tips">${topBets
        .map(
          (bet, idx) => `
        <div class="tip${idx === 0 ? " first" : ""}">
          ${ring(bet.probability)}
          <div class="tip-body">
            <div class="k">${idx === 0 ? "Najsilnejší tip · " : ""}${escapeHtml(bet.market)}</div>
            <div class="s">${escapeHtml(tr(bet.selection))}${strongTipBadge(bet.probability, bet.market)}</div>
            <div class="m"><span>Dôvera <b>${probTxt(bet.probability)}${NB}%</b></span>${betOddsHtml(bet)}</div>
            ${bet.explanation ? `<div class="why">${escapeHtml(tr(bet.explanation))}</div>` : ""}
            ${bet.valueWarning ? `<div class="why warn">⚠️ ${escapeHtml(bet.valueWarning)}</div>` : ""}
          </div>
          <button type="button" class="btn${idx === 0 ? "" : " ghost"}" data-bet-idx="${idx}">Uložiť tip</button>
        </div>`
        )
        .join("")}</div>`
    : `<div class="empty-card">Pri tomto zápase nie je žiadny tip v pásme ${WATCH_BELOW_LABEL} – 80${NB}%${(r.lowValueBets || []).length > 0 ? ", ktorý by prešiel kontrolou kurzu" : ""}.</div>${rejectedBetsHtml(r)}`;

  // --- výsledok zápasu + forma ---
  const pr = r.probabilities || { homeWin: 0, draw: 0, awayWin: 0 };
  const pills = (form) =>
    (form || "").slice(-5).split("").map((x) => `<i class="${x === "W" ? "w" : x === "L" ? "l" : "d"}">${translateFormLetter(x)}</i>`).join("") ||
    `<span class="faint small">bez dát o forme</span>`;
  const outcomeCard = `
    <div class="card">
      <h4 class="ct">Výsledok zápasu</h4>
      <div class="pb">
        <div title="${escapeHtml(home)}"><small>Domáci</small><b>${pctTxt(clampPercent(pr.homeWin))}</b></div>
        <div><small>Remíza</small><b>${pctTxt(clampPercent(pr.draw))}</b></div>
        <div title="${escapeHtml(away)}"><small>Hostia</small><b>${pctTxt(clampPercent(pr.awayWin))}</b></div>
      </div>
      <h4 class="ct" style="margin-top:18px">Forma <span class="faint">posledných 5</span></h4>
      <div class="form-row">
        <div><span class="form-team">${escapeHtml(home)}</span><div class="form">${pills(r.form?.home)}</div></div>
        <div><span class="form-team">${escapeHtml(away)}</span><div class="form">${pills(r.form?.away)}</div></div>
      </div>
    </div>`;

  const calcHtml = lineCalcHtml(r);
  const gridHtml = `<div class="grid2${calcHtml ? "" : " one"}">${calcHtml}${outcomeCard}</div>`;

  // --- karty Štatistiky / Vzájomné zápasy / Tímy ---
  const tabsHtml = `
    <div class="tabs" role="tablist">
      <button type="button" class="on" data-tab="stats" role="tab">Štatistiky</button>
      <button type="button" data-tab="h2h" role="tab">Vzájomné zápasy</button>
      <button type="button" data-tab="teams" role="tab">Tímy</button>
    </div>
    <div data-panel="stats">${statsPanelHtml(r, home, away)}</div>
    <div data-panel="h2h" hidden>${h2hPanelHtml(r, f)}</div>
    <div data-panel="teams" hidden>
      <div class="grid2 even">
        ${teamStatCard(home, r.form?.home, r.form?.homeScore, r.expectedGoals?.home, r.historicalDataInfo && r.historicalDataInfo.home)}
        ${teamStatCard(away, r.form?.away, r.form?.awayScore, r.expectedGoals?.away, r.historicalDataInfo && r.historicalDataInfo.away)}
      </div>
    </div>`;

  root.innerHTML = `
    ${header}
    ${statusHtml}
    ${started ? `<h3 class="sh">Pridať zabudnutý tip <small>zapísané pred výkopom</small></h3><div class="card" data-late-add><p class="faint small">Načítavam…</p></div>` : ""}
    ${isDone
      ? `<p class="faint small">Zápas sa dohral – tipy sa pri ňom už neukazujú.</p>`
      : `<h3 class="sh">Odporúčané tipy <small>pásmo ${WATCH_BELOW_LABEL} – 80${NB}%, len s hodnotou</small></h3>
    ${tipsHtml}`}
    ${r.cupNote ? `<p class="faint small" data-cup-note>${escapeHtml(r.cupNote)}</p>` : ""}
    <div class="save-msg" data-save-msg></div>
    ${gridHtml}
    ${tabsHtml}
    <p class="disclaimer">
      Toto je štatistický odhad založený na historických dátach (forma, vzájomné zápasy,
      priemer gólov), nie garancia výsledku. Športové stávkovanie nesie finančné riziko –
      stávkuj len sumy, ktoré si môžeš dovoliť stratiť.
    </p>`;

  // --- ovládanie ---
  const back = root.querySelector("[data-back]");
  if (back && opts.back) back.onclick = opts.back.onClick;
  wireLineupBar(r, root, opts.onRecalc);
  wireSaveTipButtons(r, root);
  wireLineCalc(r, root);
  root.querySelectorAll("[data-tab]").forEach((t) => {
    t.onclick = () => {
      root.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("on", x === t));
      root.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== t.dataset.tab; });
    };
  });
  const h2hToggle = root.querySelector("[data-h2h-toggle]");
  if (h2hToggle) {
    h2hToggle.onclick = () => {
      const open = h2hToggle.dataset.open === "1";
      root.querySelectorAll(".h2h-extra").forEach((row) => { row.hidden = open; });
      h2hToggle.dataset.open = open ? "0" : "1";
      h2hToggle.textContent = open ? `+ Zobraziť ďalšie (${h2hToggle.dataset.more})` : "− Skryť";
    };
  }
  if (started) {
    root.querySelectorAll("[data-poss]").forEach((b) => {
      b.disabled = true;
      b.title = MATCH_STARTED_TEXT;
    });
    // 15. 11. 2026 (Michal): počas zápasu sa tip z analýzy dá pridať (klientom alebo do sledovaných podľa pravidiel),
    // po skončení zápasu sa tipy neukazujú vôbec.
    root.querySelectorAll("[data-bet-idx]").forEach((b) => {
      if (b.dataset.saved === "1") return;
      b.textContent = "+ Pridať (po výkope)";
      b.title = "Zápas sa hrá – tip prejde rovnakými pravidlami ako ostatné a dostane značku „doplnené po výkope“.";
    });
    void renderLateAdd(f, root.querySelector("[data-late-add]")); // 23. 11. 2026: aj po zápase
  }
}

/**
 * Zabudnutý tip priamo v detaile začatého zápasu (31. 10. 2026, Michal): ukáže tipy, ktoré server zapísal
 * asi hodinu pred výkopom (Všetky zápasy – automaticky), a pri každom „+ Pridať do histórie“.
 */
async function renderLateAdd(f, box) {
  if (!box) return;
  let entries = [];
  try {
    const [data, tips] = await Promise.all([fetchJson(`/api/auto-tips?fixtureId=${encodeURIComponent(f.fixtureId)}`), fetchJson("/api/tips").catch(() => null)]);
    entries = (data.entries || []).filter((e) => !oldHalfHcp(e)).sort((a, b) => b.probability - a.probability);
    if (Array.isArray(tips)) for (const t of tips) { if (t.autoId) autoSavedKeys.add(t.autoId); autoSavedKeys.add(`${t.fixtureId}|${t.market}|${t.selection}`); }
    if (!(data.fixtures || []).length) {
      box.innerHTML = `<p class="faint small">Tento zápas server pred výkopom neprešiel, tip sa k nemu nedá pridať.</p>`;
      return;
    }
  } catch (err) {
    box.innerHTML = `<p class="faint small">Nepodarilo sa načítať: ${escapeHtml(err.message)}</p>`;
    return;
  }
  if (!entries.length) {
    box.innerHTML = `<p class="faint small">Pred výkopom model v tomto zápase tip neodporučil.</p>`;
    return;
  }
  const res = { won: `<b class="g">vyšiel</b>`, lost: `<b class="l">nevyšiel</b>`, void: "vrátený", pending: `<span class="faint">čaká</span>` };
  box.innerHTML = `<div class="table-wrap"><table class="bt-table"><thead><tr><th>Tip</th><th class="num">Dôvera</th><th class="num">Kurz</th><th>Výsledok</th><th class="num"></th></tr></thead><tbody>${entries
    .map((t) => `<tr><td>${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}${t.strictFail && STRICT_CHECK_ON ? `<br><span class="faint small">neprejde 60 / 40 – pôjde do sledovaných</span>` : ""}</td><td class="num">${probTxt(t.probability)}${NB}%</td><td class="num">${typeof t.odds === "number" ? fmtOdds(t.odds) : "–"}</td><td>${res[t.status] || escapeHtml(t.status)}</td><td class="num">${autoInHistory(t) ? `<span class="faint small">✓ v histórii</span>` : `<button type="button" class="btn sm" data-late-id="${escapeHtml(t.id)}">+ Pridať do histórie</button>`}</td></tr>`)
    .join("")}</tbody></table></div><p class="faint small">Dôvera a kurz sú tie, ktoré server zapísal asi hodinu pred výkopom. Platia rovnaké pravidlá ako pri ostatných tipoch; tip dostane značku „⏱ doplnené po výkope“ a do Telegramu sa neposiela.</p>`;
  box.querySelectorAll("[data-late-id]").forEach((b) => {
    b.onclick = async () => {
      const t = entries.find((x) => x.id === b.dataset.lateId);
      if (!t) return;
      b.disabled = true;
      if (await addAutoTip(t)) void renderLateAdd(f, box);
      else b.disabled = false;
    };
  });
}

/** Pridá automatický tip do Histórie tipov (POST /api/auto-tips/:id/add). Vráti true, ak sa podarilo. */
async function addAutoTip(t, typedOdds) {
  let odds = typedOdds > 1 ? typedOdds : undefined;
  if (odds == null && !(typeof t.odds === "number" && t.odds > 1)) {
    // trh bez kurzu v API (napr. fauly) – kurz zadá Michal
    const raw = await promptModal(`Server pri tomto tipe kurz nemá. Zadaj kurz, ktorý si mal v stávkovke pred zápasom (napr. 1,65):`, "");
    if (raw == null) return false;
    odds = parseOddsInput(raw);
    if (odds == null || odds > 20) { showToast("Neplatný kurz – tip sa nepridal."); return false; }
  }
  if (!isGoalHcpPlus(t) && !(await confirmClientSave([{ ...t, odds: odds ?? t.odds, own: odds != null }]))) return false;
  try {
    const r = await postJson(`/api/auto-tips/${encodeURIComponent(t.id)}/add`, { ...(odds != null ? { odds } : {}), clientConfirmed: true });
    autoSavedKeys.add(t.id);
    showToast(r.watchOnly ? `✓ Pridané medzi sledované tipy (${r.reason || "nespĺňa pravidlá"})` : `✓ Pridané do Histórie tipov${r.lateAdd ? " · doplnené po výkope" : ""}`);
    return true;
  } catch (err) {
    showToast(`Nepodarilo sa pridať: ${err?.message ?? String(err)}`);
    return false;
  }
}

function wireLineupBar(r, root, onRecalc) {
  const btn = root.querySelector("[data-lineup-recalc]");
  if (btn) btn.onclick = () => (onRecalc ? onRecalc() : null);
  // Diagnostika kurzov rohov (22. 10. 2026): názvy stávok a hranice, ako ich vracia API.
  const oddsBtn = root.querySelector("[data-odds-check]");
  if (oddsBtn) oddsBtn.onclick = async () => {
    oddsBtn.disabled = true;
    try {
      const d = await fetchJson(`/api/debug/odds/${r.fixture.fixtureId}`);
      const corner = (d.odds || []).filter((o) => /corner/i.test(o.bet));
      const byBet = new Map();
      for (const o of corner) {
        if (!byBet.has(o.bet)) byBet.set(o.bet, []);
        byBet.get(o.bet).push(`${o.value} @ ${fmtOdds(o.odd)} (${o.bookmakers})`);
      }
      const text = byBet.size
        ? Array.from(byBet.entries()).map(([bet, vals]) => `${bet}:\n  ${vals.join("\n  ")}`).join("\n\n")
        : "API k tomuto zápasu nemá žiadne stávky na rohy.";
      openModal(`<h3>Kurzy rohov z API</h3><p class="muted small">Označ text, skopíruj ho a pošli ho.</p><pre style="white-space:pre-wrap;max-height:60vh;overflow:auto;font-size:12px">${escapeHtml(text)}</pre><div class="modal-actions"><button type="button" class="btn" data-close>Zavrieť</button></div>`, { wide: true });
    } catch (err) {
      showToast(`Kurzy sa nepodarilo načítať: ${err.message}`);
    } finally {
      oddsBtn.disabled = false;
    }
  };
  const check = root.querySelector("[data-lineup-check]");
  const out = root.querySelector("[data-lineup-out]");
  if (!check || !out) return;
  check.onclick = async () => {
    check.disabled = true;
    out.textContent = "Pýtam sa API…";
    try {
      const d = await fetchJson(`/api/debug/lineups/${r.fixture.fixtureId}`);
      if (d.errors?.length) out.textContent = `API vrátilo chybu: ${d.errors.join(" | ")}`;
      else if (!d.teams?.length) out.textContent = `API zostavu k tomuto zápasu zatiaľ nemá (0 tímov, čas kontroly ${timeHm(new Date())}).`;
      else
        out.textContent =
          "API zostavu má: " +
          d.teams.map((t) => `${translateTeamName(t.team)} ${t.startXI} + ${t.substitutes} náhradníkov${t.formation ? ` (${t.formation})` : ""}`).join(", ") +
          ". Klikni na „Prepočítať“.";
    } catch (err) {
      out.textContent = `Kontrola zlyhala: ${err.message}`;
    } finally {
      check.disabled = false;
    }
  };
}

/** Uloženie odporúčaného tipu: kurz zo stávkovky, POST /api/tips, potom Telegram. */
function wireSaveTipButtons(r, root) {
  const msgEl = root.querySelector("[data-save-msg]");
  root.querySelectorAll("[data-bet-idx]").forEach((btn) => {
    btn.onclick = async () => {
      const late = matchHasStarted(r.fixture);
      const bet = (r.bestBets || [])[parseInt(btn.dataset.betIdx ?? "0", 10)];
      if (!bet) return;
      // 31. 10. 2026 (Michal): ako v Tipoch dňa – ak má tip kurz z API (aspoň minimálny), uloží sa s ním bez pýtania.
      // Kurz sa pýta len pri tipoch bez kurzu v API (napr. rohy tímu, fauly, držanie lopty).
      const api = typeof bet.odds === "number" && bet.odds > 1 && bet.odds <= 20 && bet.odds >= minOddsFor(bet) ? Math.round(bet.odds * 100) / 100 : null;
      if (api != null && !confirmHighValue(bet, api)) return;
      const realOdds = api ?? (await askRealOdds(bet));
      if (realOdds == null) return;
      // 5. 11. 2026 (Michal): po výkope sa tip z analýzy pridá ako zabudnutý – len do sledovaných.
      const tip = buildTip(r, bet, realOdds, late ? { lateAdd: true } : {});
      if (!tip.watchOnly && !(await confirmClientSave([{ ...tip, own: api == null }]))) return;
      btn.disabled = true;
      try {
        const saved = await postJson("/api/tips", { ...tip, clientConfirmed: true });
        if (saved && saved.sameTypeMoved) { tip.watchOnly = true; tip.sameTypeMoved = true; }
        btn.textContent = "✓ Uložené";
        btn.dataset.saved = "1";
        autoSavedKeys.add(tipKey(r, bet));
        msgEl.innerHTML = `✓ ${late ? (saved && saved.watchOnly ? "Pridané medzi sledované tipy (nespĺňa pravidlá) · doplnené po výkope" : "Pridané do Histórie tipov · doplnené po výkope") : "Tip uložený"} (${escapeHtml(bet.market)}: ${escapeHtml(translateNamesInText(bet.selection, r.fixture.homeTeam.name, r.fixture.awayTeam.name))})`;
        if (!late) await maybeOfferTelegram(tip.id, tip);
      } catch (err) {
        msgEl.innerHTML = `<span class="loss">Uloženie zlyhalo: ${escapeHtml(err.message)}</span>`;
        btn.disabled = false;
      }
    };
  });
  // Už uložený tip sa nedá uložiť znova (31. 10. 2026, Michal).
  loadSavedTipKeys()
    .then((keys) => {
      root.querySelectorAll("[data-bet-idx]").forEach((btn) => {
        const bet = (r.bestBets || [])[parseInt(btn.dataset.betIdx ?? "0", 10)];
        if (bet && keys.has(tipKey(r, bet))) { btn.disabled = true; btn.dataset.saved = "1"; btn.textContent = "✓ Uložené"; btn.title = "Tento tip už je v Histórii tipov"; }
      });
    })
    .catch(() => {});
}

/** Meranie (20. 10. 2026): verzia modelu a odhad stávkoviek z analýzy – na tip ani správy nemá vplyv. */
function measurementFields(r, bet) {
  const m = r.marketProbs && r.marketProbs[`${bet.market}|${bet.selection}`];
  return {
    ...(r.modelVersion ? { modelVersion: r.modelVersion } : {}),
    ...(m && typeof m.prob === "number" ? { marketProb: m.prob, marketProbDevig: !!m.devig } : {}),
  };
}

/**
 * Tip s rozporom so stávkovkami, ktorý prešiel len vďaka zmierneniu filtra (22. 10. 2026):
 * s Michalovým kurzom sa rozpor prepočíta (šanca stávkovky = 1 / kurz bez ~5 % marže).
 * Ak je pod pôvodnou hranicou, tip prejde normálne, inak sa uloží len do sledovaných.
 */
function softConflictCheck(bet, odd) {
  if (!bet.softConflict || typeof bet.conflictModel !== "number" || !(odd > 1)) return { pass: !bet.softConflict, gap: null };
  const bookie = 100 / (odd * 1.05);
  const gap = Math.abs(bet.conflictModel - bookie);
  return { pass: gap < (bet.conflictLimit ?? 15), gap };
}

/**
 * Dvojitá kontrola (27. 10. 2026): tip musí prejsť aj pri 60 % model / 40 % stávkovky
 * (pásmo dôvery a hodnota +5 % s Michalovým kurzom). Rovnaké pravidlo ako passesStrict na serveri.
 */
// 31. 10. 2026 (Michal): kontrola 60 / 40 vypnutá – tipy idú klientom, len sa označia. strictCheck ostáva pre rozbory.
const STRICT_CHECK_ON = false; // 13. 11. 2026 (Michal): 60 / 40 vypnutá aj spätne (len značka strictWouldFail)
function strictCheck(bet, odd) {
  const p = bet.strictProbability;
  if (typeof p !== "number" || !(odd > 1)) return { pass: true, p: null };
  return { pass: p >= WATCH_BELOW && p <= 80 && (p / 100) * odd >= MIN_EV, p };
}

/** Text pri tipe do sledovaných kvôli 60 / 40: aký kurz treba, aby prešiel ku klientom. */
function strictHint(bet) {
  const p = bet.strictProbability;
  if (typeof p !== "number") return "Pri kurze zo stávkoviek neprejde kontrolou 60 / 40.";
  if (p < WATCH_BELOW || p > 80) return `Pri 60 / 40 má dôveru ${fmtNum(p, 0)}${NB}% – mimo pásma ${WATCH_BELOW_LABEL} – 80${NB}%, ku klientom nepôjde pri žiadnom kurze.`;
  const need = Math.ceil((MIN_EV / (p / 100)) * 100) / 100;
  return `Pri 60 / 40 má dôveru ${fmtNum(p, 0)}${NB}% – ku klientom prejde pri kurze aspoň ${fmtOdds(need)}, inak len sledovať.`;
}

function buildTip(r, bet, realOdds, extra = {}) {
  return {
    id: `${r.fixture.fixtureId}-${Date.now()}`,
    fixtureId: r.fixture.fixtureId,
    leagueId: r.fixture.league.id,
    season: r.fixture.league.season,
    leagueName: r.fixture.league.name,
    homeTeam: r.fixture.homeTeam.name,
    awayTeam: r.fixture.awayTeam.name,
    homeTeamLogo: r.fixture.homeTeam.logo,
    awayTeamLogo: r.fixture.awayTeam.logo,
    matchDate: r.fixture.date,
    market: bet.market,
    selection: bet.selection,
    probability: bet.probability,
    odds: realOdds,
    ...(typeof bet.odds === "number" ? { apiOdds: bet.odds } : {}),
    ...measurementFields(r, bet),
    // Šedá zóna ide od 1. 11. 2026 klientom (Michal) – len značka na rozbor.
    ...(bet.softConflict ? { softConflict: true } : {}),
    // 15. 11. 2026 (Michal): vzájomné zápasy protirečia tipu → len do sledovaných.
    ...(bet.h2hAgainst ? { h2hAgainst: bet.h2hAgainst, watchOnly: true } : {}),
    ...(isGoalHcpPlus(bet) ? { watchOnly: true } : {}),
    ...(typeof bet.strictProbability === "number" ? { strictProbability: bet.strictProbability } : {}),
    ...(bet.watchBand ? { watchBand: true, watchOnly: true } : !strictCheck(bet, realOdds).pass ? (STRICT_CHECK_ON ? { strictFail: true, watchOnly: true } : { strictWouldFail: true }) : {}),
    ...extra,
    savedAt: new Date().toISOString(),
    status: "pending",
  };
}

// ---- Kalkulačka hranice zo stávkovky (17. 10. 2026) ----
// Stávkovky majú často inú hranicu, ako model našiel v API. Michal zadá hranicu
// a kurzy a appka spočíta šancu rovnakým rozdelením ako model (Poisson, pri kartách
// a strelách negatívne binomické) vrátane kalibrácie trhu. Držanie lopty: normálne rozdelenie.
function normCdf(x) {
  // Abramowitz–Stegun 7.1.26
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}
function poissonUnder(mean, line) {
  let pmf = Math.exp(-mean), under = 0;
  for (let k = 0; k <= Math.floor(line); k++) {
    under += pmf;
    pmf = (pmf * mean) / (k + 1);
  }
  return Math.min(1, under);
}
function negBinUnder(mean, line, varRatio) {
  if (!(mean > 0) || varRatio <= 1.0001) return poissonUnder(Math.max(mean, 0.01), line);
  const rr = mean / (varRatio - 1);
  const p = rr / (rr + mean);
  let pmf = Math.pow(p, rr), under = 0;
  for (let k = 0; k <= Math.floor(line); k++) {
    under += pmf;
    pmf = pmf * ((k + rr) / (k + 1)) * (1 - p);
  }
  return Math.min(1, Math.max(0, under));
}
function lineMarketLabel(r, market) {
  const h = translateTeamName(r.fixture.homeTeam.name), a = translateTeamName(r.fixture.awayTeam.name);
  if (market.endsWith(" domácich")) return `${market.replace(/ domácich$/, "")} – ${h}`;
  if (market.endsWith(" hostí")) return `${market.replace(/ hostí$/, "")} – ${a}`;
  return market;
}

/** Tipy v pásme 68 – 80 %, ktoré neprešli kontrolou – s dôvodom (aby bolo vidno, prečo je deň bez tipu). */
function rejectedBetsHtml(r) {
  const list = (r.lowValueBets || []).filter((b) => b.rejectReason);
  if (!list.length) return "";
  const rows = [...list]
    .sort((a, b) => b.probability - a.probability)
    .map((b) => `<tr><td>${escapeHtml(b.market)}: ${escapeHtml(translateNamesInText(b.selection, r.fixture.homeTeam.name, r.fixture.awayTeam.name))}</td><td class="num">${b.probability.toFixed(0)}${NB}%</td><td class="num">${typeof b.odds === "number" ? fmtOdds(b.odds) : "–"}</td><td>${escapeHtml(b.rejectReason)}</td></tr>`)
    .join("");
  return `<details class="card" style="margin-top:12px"><summary class="small">Prečo tipy neprešli (${list.length})</summary>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Tip</th><th class="num">Dôvera</th><th class="num">Kurz</th><th>Dôvod</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}

function lineCalcHtml(r) {
  // 21. 11. 2026 (Michal): kalkulačka pre držanie lopty (fauly sú vyradené).
  // 22. 11. 2026 (Michal): rovnaká tabuľka aj pre rohy a karty tímov (idú klientom 70 – 80 %, kurz od 1,50).
  const models = (r.lineModels || []).filter((m) => BOOK_LINE_STD.test(m.market) && Number.isFinite(m.mean));
  // Držanie lopty len v Premier League, Bundeslige, La Lige a Serie A (26. 10. 2026).
  const poss = [39, 78, 140, 135].includes(Number(r.fixture?.league?.id)) ? r.possession : null;
  if (!models.length && !poss) return "";
  const h = translateTeamName(r.fixture.homeTeam.name), a = translateTeamName(r.fixture.awayTeam.name);
  const opts = models
    .map((m) => `<option value="${escapeHtml(m.market)}">${escapeHtml(lineMarketLabel(r, m.market))} (čaká ${fmtNum(m.mean, 1)}${m.mean2 != null ? ` : ${fmtNum(m.mean2, 1)}` : ""})</option>`)
    .join("") + (poss
    ? [["Držanie lopty domácich", h, poss.expectedHome], ["Držanie lopty hostí", a, 100 - poss.expectedHome]]
        .map(([m, name, exp]) => `<option value="${m}">Držanie lopty – ${escapeHtml(name)} (čaká ${exp.toFixed(0)} %)</option>`)
        .join("")
    : "");
  // 21. 11. 2026 (Michal): aj v detaile zápasu až 4 hranice naraz, každá so svojím trhom.
  return `
    <div class="card calc">
      <h4 class="ct">${poss ? (models.length ? "Kalkulačka – hranice a kurzy zo stávkovky" : "Kalkulačka držania lopty") : "Kalkulačka – hranice a kurzy zo stávkovky"}</h4>
      <p class="faint small calc-intro">Zadaj naraz všetky hranice a kurzy zo stávkovky (nemusíš vyplniť všetky riadky). Appka spočíta šancu rovnako ako model a ponúkne uložiť tip s najväčšou dôverou.</p>
      <div class="bookline-rows">
        ${[0, 1, 2, 3].map((k) => `<div class="bookline-f" data-lc-row="${k}">
          <label>${k === 0 ? "Trh" : ""}<select data-lc="market" aria-label="Trh">${models[k] ? opts.replace(`value="${escapeHtml(models[k].market)}"`, `value="${escapeHtml(models[k].market)}" selected`) : opts}</select></label>
          <label>${k === 0 ? "Hranica" : ""}<input type="text" data-lc="line" inputmode="decimal" placeholder="${poss && !models.length ? "napr. 55,5" : "napr. 4,5"}" /></label>
          <label>${k === 0 ? "Kurz viac ako" : ""}<input type="text" data-lc="over" inputmode="decimal" placeholder="–" /></label>
          <label>${k === 0 ? "Kurz menej ako" : ""}<input type="text" data-lc="under" inputmode="decimal" placeholder="–" /></label>
        </div>`).join("")}
      </div>
      <button type="button" class="btn ghost sm calc-btn" data-lc="calc">Vypočítať všetky</button>
      <div class="res" data-lc="result"></div>
    </div>`;
}

function wireLineCalc(r, root) {
  const btn = root.querySelector('[data-lc="calc"]');
  if (!btn) return;
  const out = root.querySelector('[data-lc="result"]');
  const oddOf = (el) => {
    const v = parseFloat(String(el.value).replace(",", "."));
    return v > 1 && v <= 20 ? Math.round(v * 100) / 100 : null;
  };
  const calc = () => {
    const rows = [], errs = [];
    root.querySelectorAll("[data-lc-row]").forEach((rowEl) => {
      const raw = String(rowEl.querySelector('[data-lc="line"]').value).trim();
      if (!raw) return;
      const market = rowEl.querySelector('[data-lc="market"]').value;
      const line = parseFloat(raw.replace(",", "."));
      const fresh = bookLineRows(r, market, line, oddOf(rowEl.querySelector('[data-lc="over"]')), oddOf(rowEl.querySelector('[data-lc="under"]')));
      if (typeof fresh === "string") { errs.push(`${raw}: ${fresh}`); return; }
      // Držanie lopty (a fauly) – kompromis od 55 % a kurz od 1,60 (ide do sledovaných); ostatné trhy 70 – 80 %, kurz od 1,50.
      const book = BOOK_LINE_MARKET.test(market);
      fresh.forEach((x) => {
        x.market = market;
        if (book) { x.minProb = clientMinProb(market); x.minOdds = clientMinOdds(market, x.probability); x.bookLine = true; } // 24. 11. 2026: prah ako klientske tipy
        if (!rows.some((y) => y.market === market && y.selection === x.selection)) rows.push(x);
      });
    });
    if (!rows.length) { out.innerHTML = `<p class="faint small">${escapeHtml(errs[0] || "Zadaj aspoň jednu hranicu.")}</p>`; return; }
    rows.sort((x, y) => y.probability - x.probability);
    renderCalcRows(out, r, rows[0].market, rows, null, { bestBy: "prob" });
    if (errs.length) out.insertAdjacentHTML("beforeend", `<p class="faint small">${errs.map(escapeHtml).join("<br>")}</p>`);
  };
  btn.onclick = calc;
  const all = [...root.querySelectorAll('[data-lc-row] input')];
  all.forEach((inp, k) => inp.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (k < all.length - 1) all[k + 1].focus(); else calc();
  }));
}

/**
 * Kurzy zo stávkovky priamo pri tipe na fauly / držanie lopty (19. 11. 2026, Michal): API kurzy na tieto
 * trhy nemá, tak Michal zadá hranicu zo stávkovky a kurzy viac / menej, model prepočíta šancu pre túto
 * hranicu a tip, ktorý prejde pravidlami, sa uloží klientom aj do štatistík s Michalovým kurzom.
 */
const BOOK_LINE_MARKET = /^(Fauly (domácich|hostí|– kto viac)|Držanie lopty)/; // 24. 11. 2026: kto viac a držanie lopty idú klientom (prah clientMinProb) // 23. 11. (Michal): fauly v zápase ako ostatné tipy
// 20. 11. 2026 (Michal: „chcem kompromis, aby to išlo“): pri fauloch a držaní lopty so skutočným kurzom zo stávkovky
// stačí šanca od 60 % (namiesto 70 %), ale kurz aspoň 1,60 a hodnota +5 až +25 %. Server má rovnaké pravidlo (BOOKLINE_*).
const BOOKLINE_MIN_PROB = 60; // 21. 11. 2026 23:41 Michal: od 60 % (predtým 55 %)
const BOOKLINE_MIN_ODDS = 1.6;
const BOOKLINE_OPTS = { minProb: BOOKLINE_MIN_PROB, minOdds: BOOKLINE_MIN_ODDS, tipExtra: { bookLine: true } };
// 21. 11. 2026 (Michal): okienko na hranice a kurzy aj pri tipoch na karty (v zápase, domácich, hostí),
// ktoré model navrhne. Tieto idú klientom podľa bežných pravidiel (70 – 80 %, kurz od 1,50).
// 22. 11. 0:10 (Michal): okienko aj pri tipoch na rohy a karty V ZÁPASE (celkovo), len keď ich model navrhne.
// Idú klientom podľa bežných pravidiel (70 – 80 %, kurz od 1,50). Rohy/karty tímov bez okienka. Výpočet modelu sa nemení.
// 22. 11. 2026 13:42 (Michal): okienko aj pri rohoch a kartách TÍMOV (tipy, ktoré model odporučí klientom).
// 22. 11. 2026 14:12 (Michal): okienko len pri rohoch a kartách TÍMOV; rohy a karty v zápase znova len model (bez zadávania).
// 22. 11. 2026 15:40 (Michal): okienko aj pri kartách v zápase (nielen tímov).
// 22. 11. 2026 16:36 (Michal): políčka pri každom klientskom tipe na rohy aj karty (zápas aj tímy).
// 22. 11. 2026 17:17 (Michal): políčka pri KAŽDOM klientskom tipe nad/pod – góly (zápas, tímy, polčasy), rohy, karty, strely.
const BOOK_LINE_STD = /^((Góly|Rohy) každého tímu|Strely v zápase|Góly( domácich| hostí| v [12]\. polčase)|Fauly|(Strely na bránu|Rohy|Karty)( domácich| hostí)?)$/; // 24. 11. 23:20 (Michal): aj góly tímov a v polčasoch; 27. 12. 2026 (Michal): góly v zápase preč // 23. 11. (Michal): aj strely tímov // 22. 11. 19:58: zápas + rohy a karty tímov
const lineThresholds = (market) => ({ minProb: clientMinProb(market), minOdds: clientMinOdds(market) }); // 24. 11. 2026: rovnaký prah pre všetky trhy
// 22. 11. 2026 17:02 (Michal): políčka aj pri handicapoch (góly, rohy) – hranica z pohľadu domácich + kurz domáci / hostia.
const HCP_BOOK = /^Handicap( – rohy)?$/; // 29. 12. 2026 (Michal): handicap kariet odstránený zo stávok (od 27. 12. bol medzi tipmi) // 22. 11. 18:45: handicap gólov späť; 23. 11. 19:32 (Michal): handicap kariet a striel zrušený
const HCP_CAL = { "Handicap": 0.85, "Handicap – rohy": 0.8, "Handicap – karty": 0.9, "Handicap – strely na bránu": 0.95 }; // = MARKET_CALIBRATION hcp_goly / hcp_rohy v predictor.ts
const fmtHcpSel = (L) => `${L > 0 ? "+" : "−"}${Math.abs(L)}`;
function hcpPmf(mean, varRatio, max) {
  const out = [];
  let prev = 0;
  for (let k = 0; k <= max; k++) { const u = negBinUnder(mean, k, varRatio); out.push(Math.max(0, u - prev)); prev = u; }
  return out;
}
/** Šanca, že domáci s handicapom L skončia lepšie (rozdiel + L > 0). */
function hcpHomeProb(r, market, L) {
  let ph, pa;
  // 1. 1. 2027: očakávané hodnoty priamo z modelu (pri rohoch aj so vzájomnými zápasmi), aby tabuľka dala rovnakú šancu ako tip.
  const hx = (r.hcpModels || []).find((m) => m.market === market);
  if (hx) {
    const max = market === "Handicap" ? 12 : 40;
    ph = hcpPmf(hx.home, hx.varRatio, max); pa = hcpPmf(hx.away, hx.varRatio, max);
  } else if (market === "Handicap") {
    if (!r.expectedGoals) return null;
    ph = hcpPmf(r.expectedGoals.home, 1, 12); pa = hcpPmf(r.expectedGoals.away, 1, 12);
  } else {
    const base = market === "Handicap – karty" ? "Karty" : market === "Handicap – strely na bránu" ? "Strely na bránu" : "Rohy";
    const hm = (r.lineModels || []).find((m) => m.market === `${base} domácich`), am = (r.lineModels || []).find((m) => m.market === `${base} hostí`);
    if (!hm || !am) return null;
    ph = hcpPmf(hm.mean, hm.varRatio, 30); pa = hcpPmf(am.mean, am.varRatio, 30);
  }
  let w = 0, push = 0;
  for (let h = 0; h < ph.length; h++) for (let a = 0; a < pa.length; a++) { if (h - a + L > 0) w += ph[h] * pa[a]; else if (h - a + L === 0) push += ph[h] * pa[a]; }
  // 13. 12. 2026 (Michal, Tipsport −1.0 / +1.0): celá hranica handicapu gólov – presný rozdiel = vrátené, šanca bez vrátených
  if (/^Handicap/.test(market) && Number.isInteger(L) && push < 1) w = w / (1 - push);
  const k = (hx ? hx.calibration * (hx.adjust ?? 1) : HCP_CAL[market]) ?? 1;
  return 50 + k * (w * 100 - 50);
}
function betHcpHomeLine(bet) {
  const m = String(bet.selection || "").match(/^(.*) ([+−-])(\d+(?:\.\d+)?)$/);
  if (!m) return "";
  const L = (m[2] === "+" ? 1 : -1) * parseFloat(m[3]);
  const home = m[1] === bet.homeTeam || m[1] === bet.fixture?.homeTeam?.name;
  const hl = home ? L : -L;
  return (hl > 0 ? "+" : "") + String(hl).replace(".", ",");
}
// 22. 11. 2026 17:12 (Michal): na telefóne sa do políčka nedá napísať mínus – handicap sa vyberá zo zoznamu.
function hcpLineSelect(sel, market) {
  const max = market === "Handicap – rohy" ? 5.5 : 3.5;
  const want = String(sel || "").replace(",", ".").replace("−", "-");
  let o = `<option value="">–</option>`;
  for (let L = -max; L <= max + 1e-9; L += 0.5) { // 22. 11. 17:15 (Michal): aj celé hranice
    if (Math.abs(L) < 1e-9 || Math.abs(Math.abs(L) - 0.5) < 1e-9) continue; // 13. 12. 2026 (Michal): handicapy bez ±0,5 (SK stávkovky nemajú)
    const v = String(L), txt = (L > 0 ? "+" : L < 0 ? "−" : "") + String(Math.abs(L)).replace(".", ",");
    o += `<option value="${v}"${want && Math.abs(parseFloat(want) - L) < 1e-9 ? " selected" : ""}>${txt}</option>`;
  }
  return `<select data-bl-line aria-label="Handicap domácich">${o}</select>`;
}
function needsBookLine(bet) {
  if (BOOK_LINE_STD.test(bet.market || "") || HCP_BOOK.test(bet.market || "")) return true;
  // „Fauly – kto viac“ nemá hranicu – kurz sa zadá do bežného políčka kurzu.
  return BOOK_LINE_MARKET.test(bet.market || "") && bet.market !== "Fauly – kto viac" && !(typeof bet.odds === "number" && bet.odds > 1);
}
function betLineOf(bet) {
  const m = String(bet.selection || "").match(/(\d+(?:[.,]\d+)?)/);
  return m ? m[1].replace(".", ",") : "";
}
function bookLineMarkets(r, market) {
  if (HCP_BOOK.test(market)) return [market];
  if (market.startsWith("Držanie lopty")) return r.possession ? ["Držanie lopty domácich", "Držanie lopty hostí"] : [market];
  const have = new Set((r.lineModels || []).map((m) => m.market));
  const base = market.replace(/ (domácich|hostí|v [12]\. polčase)$/, "");
  const kind = market === "Strely v zápase" ? "Strely na bránu" : base.replace(/ každého tímu$/, "");
  const extra = { "Góly": ["Góly každého tímu"], "Rohy": ["Rohy každého tímu"], "Strely na bránu": ["Strely v zápase"] }[kind] || []; // 29. 12. 2026 (Michal): každý tím, všetky strely
  const list = [...new Set([...(/^(Rohy|Karty|Strely na bránu)$/.test(kind) ? [kind, `${kind} domácich`, `${kind} hostí`] : /^Góly/.test(market) ? [market] : [kind]), ...extra])].filter((m) => have.has(m)); // 22. 11. 19:58: rohy a karty aj tímy
  return list.length ? list : [market];
}
function bookLineMarketLabel(r, m) {
  if (m === "Fauly" || m === "Rohy" || m === "Karty" || m === "Góly" || m === "Strely na bránu") return `${m} v zápase`;
  if (m.startsWith("Držanie lopty")) return `Držanie – ${translateTeamName(m.endsWith("domácich") ? r.fixture.homeTeam.name : r.fixture.awayTeam.name)}`;
  return lineMarketLabel(r, m);
}
function bookLineHtml(i, bet, r) {
  const poss = (bet.market || "").startsWith("Držanie lopty");
  const hcp = HCP_BOOK.test(bet.market || "");
  const pass = r ? passLinesHtml(r, bet.market, bet) : "";
  // 19. 12. 2026 (Michal): fauly len v zápase (fauly domácich / hostí z ponuky preč).
  // 21. 11. 2026 (Michal): v každom riadku sa dá vybrať trh – fauly v zápase / domácich / hostí, držanie domácich / hostí.
  const mkts = r ? bookLineMarkets(r, bet.market) : [bet.market];
  return `<div class="bookline" data-bl="${i}">
      <div class="bookline-t small">Hranica a kurzy zo stávkovky <span class="faint">· ${/^Fauly – kto viac/.test(bet.market || "") ? "uložený tip ide do sledovaných" : `tip, ktorý prejde, ide klientom (${Math.round(clientMinProb(bet.market || ""))} – 80 %, kurz od ${MIN_ODDS.toFixed(2).replace(".", ",")})`}</span></div>
      <div class="bookline-rows">
        ${[0, 1, 2, 3].map((k) => `<div class="bookline-f" data-bl-row="${k}">
          ${mkts.length > 1 ? `<label>${k === 0 ? "Trh" : ""}<select data-bl-mkt>${mkts.map((m) => `<option value="${escapeHtml(m)}"${m === bet.market ? " selected" : ""}>${escapeHtml(r ? bookLineMarketLabel(r, m) : m)}</option>`).join("")}</select></label>` : ""}
          <label>${k === 0 ? (hcp ? "Handicap domácich" : `Hranica${poss ? " %" : ""}`) : ""}${hcp ? hcpLineSelect(k === 0 ? betHcpHomeLine({ ...bet, fixture: r?.fixture }) : "", bet.market) : `<input type="text" inputmode="decimal" autocomplete="off" data-bl-line value="${k === 0 ? escapeHtml(betLineOf(bet)) : ""}" placeholder="${poss ? "napr. 55,5" : (bet.market || "").startsWith("Góly") ? "napr. 2,5" : "napr. 12,5"}" />`}</label>
          <label>${k === 0 ? (hcp ? `Kurz ${escapeHtml(r ? translateTeamName(r.fixture.homeTeam.name) : "domáci")}` : poss ? "Kurz a viac" : "Kurz viac ako") : ""}<input type="text" inputmode="decimal" autocomplete="off" data-bl-over placeholder="–" /></label>
          <label>${k === 0 ? (hcp ? `Kurz ${escapeHtml(r ? translateTeamName(r.fixture.awayTeam.name) : "hostia")}` : "Kurz menej ako") : ""}<input type="text" inputmode="decimal" autocomplete="off" data-bl-under placeholder="–" /></label>
        </div>`).join("")}
      </div>
      <p class="faint small bookline-hint">Zadaj všetky hranice zo stávkovky naraz (nemusíš vyplniť všetky riadky). Appka vyberie tip s najväčšou dôverou.</p>
      <button type="button" class="btn sm" data-bl-calc>Prepočítať všetky</button>
      ${pass}
      <div class="res" data-bl-out></div>
    </div>`;
}
/**
 * 20. 11. 2026 (Michal: „tá hranica, ktorú dáš ty, nepustí“): zoznam hraníc, pri ktorých by tip prešiel,
 * a rozpätie kurzu (od minima po hornú hranicu hodnoty +25 %). Michal hneď vidí, či ju stávkovka má.
 */
function passLinesHtml(r, market, bet) {
  if (HCP_BOOK.test(market)) return "";
  const poss = market.startsWith("Držanie lopty");
  let center;
  if (poss) {
    if (!r.possession) return "";
    center = market.endsWith("domácich") ? r.possession.expectedHome : 100 - r.possession.expectedHome;
  } else {
    const m = (r.lineModels || []).find((x) => x.market === market);
    if (!m) return "";
    center = m.mean;
  }
  const span = poss ? 15 : 8;
  const out = [];
  for (let L = Math.floor(center - span) + 0.5; L <= center + span; L += 1) {
    if (L <= 0 || (poss && L >= 100)) continue;
    const rows = bookLineRows(r, market, L, null, null);
    if (typeof rows === "string") continue;
    rows.forEach((x) => {
      const th = lineThresholds(market);
      // 1. 1. 2027: hranica samotného tipu platí s jeho dôverou (ako pri výpočte) – predtým tu chýbala a svietilo „Pri žiadnej hranici by tip neprešiel“.
      if (bet && bet.selection === x.selection && typeof bet.probability === "number") x.probability = bet.probability;
      if (x.probability < th.minProb || x.probability > 80 || h2hBlockedFor(r, market, x.selection)) return;
      const p = x.probability / 100;
      const lo = Math.max(clientMinOdds(market, x.probability), clientMinEv(market) / p), hi = MAX_EV / p;
      if (hi < lo) return;
      const up = x.selection.startsWith("Over");
      const lineTxt = String(L).replace(".", ",") + (poss ? " %" : "");
      out.push(`<span class="bookline-chip">${up ? (poss ? "a viac" : "viac ako") : "menej ako"} <b>${lineTxt}</b> · kurz ${fmtOdds(Math.ceil(lo * 100) / 100)} – ${fmtOdds(Math.floor(hi * 100) / 100)}</span>`);
    });
  }
  return out.length
    ? `<div class="bookline-pass small"><span class="faint">Tip prejde pri:</span> ${out.join(" ")}</div>`
    : `<div class="bookline-pass small faint">Pri žiadnej hranici by tip neprešiel.</div>`;
}
/** Šance pre zadanú hranicu – rovnaký výpočet ako kalkulačka v detaile zápasu. Vráti riadky alebo text chyby. */
function bookLineRows(r, market, line, overOdds, underOdds) {
  const lineTxt = String(line).replace(".", ",");
  if (HCP_BOOK.test(market)) {
    if (!Number.isFinite(line) || Math.abs((Math.abs(line) * 2) % 1) > 1e-9) return "Vyber handicap domácich, napr. −1 alebo −1,5.";
    // celá hranica: presne na hranici = prehra (ako európsky handicap v Tipsporte)
    const pH = hcpHomeProb(r, market, line);
    if (pH == null) return "Model pre tento zápas nemá výpočet handicapu.";
    const hn = r.fixture.homeTeam.name, an = r.fixture.awayTeam.name;
    const what = market === "Handicap" ? "Handicap" : market === "Handicap – karty" ? "Handicap kariet" : market === "Handicap – strely na bránu" ? "Handicap striel" : "Handicap rohov";
    return [
      { label: `${what}: ${translateTeamName(hn)} ${fmtHcpSel(line).replace(".", ",")}`, selection: `${hn} ${fmtHcpSel(line)}`, probability: pH, odds: overOdds },
      { label: `${what}: ${translateTeamName(an)} ${fmtHcpSel(-line).replace(".", ",")}`, selection: `${an} ${fmtHcpSel(-line)}`, probability: 100 - pH, odds: underOdds },
    ];
  }
  if (market.startsWith("Držanie lopty")) {
    if (!r.possession) return "Model pre tento zápas nemá odhad držania lopty.";
    if (!(line > 0 && line < 100)) return "Zadaj hranicu v %, napr. 55,5.";
    const home = market.endsWith("domácich");
    const exp = home ? r.possession.expectedHome : 100 - r.possession.expectedHome;
    const over = (1 - normCdf((line - exp) / r.possession.sd)) * 100;
    const teamName = translateTeamName(home ? r.fixture.homeTeam.name : r.fixture.awayTeam.name);
    return [
      { label: `${teamName} ${lineTxt} % a viac`, selection: `Over ${line}`, probability: over, odds: overOdds },
      { label: `${teamName} menej ako ${lineTxt} %`, selection: `Under ${line}`, probability: 100 - over, odds: underOdds },
    ];
  }
  const m = (r.lineModels || []).find((x) => x.market === market);
  if (!m) return "Model pre tento trh nemá výpočet.";
  if (!(line > 0) || Math.abs((line % 1) - 0.5) > 1e-9) return "Zadaj hranicu s ,5 – napr. 25,5.";
  // 29. 12. 2026 (Michal): „každý tím …“ – šancu, že hranicu prekonajú oba tímy, počíta server (overByLine); len strana „viac ako“.
  if (m.overByLine) {
    const raw = m.overByLine[String(line)];
    if (typeof raw !== "number") return "Pre túto hranicu model nemá výpočet.";
    if (overOdds == null && underOdds != null) return "Pri tejto stávke zadaj kurz do políčka „viac ako“.";
    return [{ label: `${m.market} viac ako ${lineTxt}`, selection: `Over ${line}`, probability: 50 + Math.min(1, m.calibration) * (m.adjust ?? 1) * (raw - 50), odds: overOdds }];
  }
  let under = negBinUnder(m.mean, line, m.varRatio) * 100;
  if (m.calibration < 1) under = 50 + m.calibration * (under - 50);
  let over = 100 - under;
  // 1. 1. 2027: rovnako ako model – góly „menej ako“ opatrnejšie a oprava presnosti trhu (ak je zapnutá).
  if (m.underCalibration && under > 50) under = 50 + m.underCalibration * (under - 50);
  if (m.adjust) { over = 50 + m.adjust * (over - 50); under = 50 + m.adjust * (under - 50); }
  const name = lineMarketLabel(r, m.market);
  return [
    { label: `${name} viac ako ${lineTxt}`, selection: `Over ${line}`, probability: over, odds: overOdds },
    { label: `${name} menej ako ${lineTxt}`, selection: `Under ${line}`, probability: under, odds: underOdds },
  ];
}

/**
 * Spoločné vyhodnotenie kalkulačky: šanca 68 – 80 %, a ak je zadaný kurz, tak aspoň
 * MIN_ODDS (od 2. 11. 2026 1,60) a výhodnosť (šanca × kurz) 1,05 – 1,25. Ak vyhovujú obe strany
 * a obe majú kurz, odporučí sa len tá výhodnejšia. rows: [{ label, selection, probability, odds }].
 */
const h2hBlockedFor = (r, market, selection) => (((r && r.h2hBlocked) || {})[market] || {})[selection];
function renderCalcRows(out, r, market, rows, onSaved, opts = {}) {
  const minProb = opts.minProb ?? WATCH_BELOW, minOdds = opts.minOdds ?? MIN_ODDS;
  const bandLabel = opts.minProb != null ? String(opts.minProb) : WATCH_BELOW_LABEL;
  rows.forEach((x) => {
    // 1. 1. 2027 (Michal): vzájomné zápasy platia aj pre hranicu zadanú v tabuľke.
    x.h2hAgainst = h2hBlockedFor(r, x.market || market, x.selection);
    if (x.odds != null) {
      x.ev = (x.probability / 100) * x.odds;
      x.ok = x.probability >= (x.minProb ?? minProb) && x.probability <= 80 && x.odds >= Math.max(x.minOdds ?? minOdds, clientMinOdds(x.market || market, x.probability)) && x.ev >= clientMinEv(x.market || market) && (x.sameAsTip || x.ev <= MAX_EV); // 24. 11. 23:30 (Michal): rovnaký tip – stačí kurz od 1,50, horná hranica neplatí
    } else {
      x.ok = x.probability >= (x.minProb ?? minProb) && x.probability <= 80;
    }
  });
  rows.forEach((x) => { if (x.h2hAgainst) { x.h2hOnly = x.ok; x.ok = false; } });
  const good = rows.filter((x) => x.ok);
  if (good.length > 1 && good.every((x) => x.ev != null)) {
    const best = opts.bestBy === "prob"
      ? good.reduce((a, b) => (b.probability > a.probability || (b.probability === a.probability && b.ev > a.ev) ? b : a))
      : good.reduce((a, b) => (b.ev > a.ev ? b : a));
    rows.forEach((x) => { x.ok = x === best; });
  }
  const whyNot = (x) => {
    if (x.h2hOnly) return `Vzájomné zápasy sú proti: ${escapeHtml(x.h2hAgainst)}. Klientom neodporúčame.`;
    if (x.probability < (x.minProb ?? minProb) || x.probability > 80) return `Mimo pásma ${x.minProb != null ? x.minProb : bandLabel} – 80${NB}% – neodporúčame.`;
    if (x.odds < Math.max(x.minOdds ?? minOdds, clientMinOdds(x.market || market, x.probability))) return `Kurz pod ${fmtOdds(Math.max(x.minOdds ?? minOdds, clientMinOdds(x.market || market, x.probability)))} – neodporúčame.`;
    if (x.ev < clientMinEv(x.market || market)) return `Kurz je na túto šancu nízky (výhodnosť ${evPct(x.ev)}) – neodporúčame.`;
    if (x.ev > MAX_EV) return `Podozrivo vysoká výhodnosť (${evPct(x.ev)}), model sa asi mýli – neodporúčame.`;
    return opts.bestBy === "prob" ? "Iná možnosť má väčšiu dôveru." : "Druhá možnosť je výhodnejšia.";
  };
  out.innerHTML = rows
    .map((x, i) => {
      const min = minOddsFor({ probability: x.probability, market: x.market || market });
      const info = x.odds != null
        ? `Odporúčame · kurz <b>${fmtOdds(x.odds)}</b> · výhodnosť <b>${evPct(x.ev)}</b>`
        : `Hraj len pri kurze aspoň <b>${fmtOdds(min)}</b>`;
      const oddsTxt = x.odds != null ? ` · kurz ${fmtOdds(x.odds)}` : "";
      return `<div class="res-row ${x.ok ? "ok" : "no"}">
          <div class="res-top"><span>${escapeHtml(x.label)}${oddsTxt}</span><b>${x.probability.toFixed(0)}${NB}%</b></div>
          ${x.ok
            ? `<div class="res-act"><span class="small">${info}</span><button type="button" class="btn sm" data-poss="${i}">Uložiť tento tip</button></div>`
            : `<div class="res-why">${whyNot(x)}</div>`}
        </div>`;
    })
    .join("");
  out.querySelectorAll("[data-poss]").forEach((b) => {
    if (matchHasStarted(r.fixture)) { b.disabled = true; b.title = MATCH_STARTED_TEXT; }
    b.onclick = async () => {
      if (matchHasStarted(r.fixture)) { showToast(MATCH_STARTED_TEXT); return; }
      const x = rows[Number(b.dataset.poss)];
      const odds = x.odds ?? (await askRealOdds({ probability: x.probability }));
      if (odds == null) return;
      const tip = {
        id: `${r.fixture.fixtureId}-${Date.now()}`,
        fixtureId: r.fixture.fixtureId,
        leagueId: r.fixture.league.id,
        season: r.fixture.league.season,
        leagueName: r.fixture.league.name,
        homeTeam: r.fixture.homeTeam.name,
        awayTeam: r.fixture.awayTeam.name,
        homeTeamLogo: r.fixture.homeTeam.logo,
        awayTeamLogo: r.fixture.awayTeam.logo,
        matchDate: r.fixture.date,
        market: x.market || market,
        selection: x.selection,
        probability: Math.round(x.probability * 10) / 10,
        odds,
        savedAt: new Date().toISOString(),
        status: "pending",
        ...(opts.tipExtra || {}),
        ...(x.bookLine ? { bookLine: true } : {}),
      };
      if (isGoalHcpPlus(tip)) tip.watchOnly = true;
      if (!tip.watchOnly && !(await confirmClientSave([{ ...tip, own: true }]))) return;
      b.disabled = true;
      try {
        const saved = await postJson("/api/tips", { ...tip, clientConfirmed: true });
        if (saved && saved.sameTypeMoved) { tip.watchOnly = true; tip.sameTypeMoved = true; }
        if (saved && saved.watchOnly) tip.watchOnly = true;
        b.textContent = saved && saved.watchOnly ? "✓ Uložené do sledovaných" : "✓ Uložené";
        if (onSaved) onSaved(tip);
        await maybeOfferTelegram(tip.id, tip);
      } catch (err) {
        showToast(`Uloženie zlyhalo: ${err?.message ?? String(err)}`);
        b.disabled = false;
      }
    };
  });
}

// ---- Štatistiky zápasu (porovnanie domácich a hostí) ----
function cmpRow(label, hv, av, digits, unit = "") {
  if (!(Number.isFinite(hv) && Number.isFinite(av))) return "";
  const sum = hv + av;
  const hp = sum > 0 ? (hv / sum) * 100 : 50;
  return `<div class="cmp-item"><div class="lb">${escapeHtml(label)}</div><div class="row"><b>${fmtNum(hv, digits)}${unit}</b><div class="dual"><i style="width:${hp.toFixed(1)}%"></i><i style="width:${(100 - hp).toFixed(1)}%"></i></div><b>${fmtNum(av, digits)}${unit}</b></div></div>`;
}

function statsPanelHtml(r, home, away) {
  const models = r.lineModels || [];
  const mean = (name) => {
    const m = models.find((x) => x.market === name);
    return m && Number.isFinite(m.mean) ? m.mean : null;
  };
  const rows = [];
  if (r.expectedGoals) rows.push(cmpRow("Očakávané góly", r.expectedGoals.home, r.expectedGoals.away, 2));
  for (const base of ["Rohy", "Karty", "Strely na bránu"]) {
    const h = mean(`${base} domácich`), a = mean(`${base} hostí`);
    if (h != null && a != null) rows.push(cmpRow(base === "Karty" ? "Žlté karty" : base, h, a, 1));
  }
  if (r.possession && Number.isFinite(r.possession.expectedHome)) {
    rows.push(cmpRow("Držanie lopty", r.possession.expectedHome, 100 - r.possession.expectedHome, 0, `${NB}%`));
  }
  if (r.form && Number.isFinite(r.form.homeScore)) rows.push(cmpRow("Vážené skóre formy (z 3,00)", r.form.homeScore, r.form.awayScore, 2));
  if (r.teamSeasonGoalsPerGame) rows.push(cmpRow("Góly na zápas v sezóne", Number(r.teamSeasonGoalsPerGame.home), Number(r.teamSeasonGoalsPerGame.away), 2));

  // očakávané hodnoty za celý zápas
  const totals = [];
  const pushTotal = (label, v, digits = 1) => { if (v != null && Number.isFinite(v)) totals.push(`<div><small>${label}</small><b>${fmtNum(v, digits)}</b></div>`); };
  pushTotal("Góly", mean("Góly") ?? (r.expectedGoals ? r.expectedGoals.home + r.expectedGoals.away : null), 2);
  pushTotal("Rohy", mean("Rohy") ?? r.corners?.expected);
  pushTotal("Žlté karty", mean("Karty") ?? r.cards?.expected);
  pushTotal("Strely na bránu", mean("Strely na bránu") ?? r.shotsOnGoal?.expected);
  pushTotal("Strely spolu", mean("Strely v zápase"));
  pushTotal("Fauly", mean("Fauly") ?? r.fouls?.expected);
  pushTotal("Ofsajdy", r.offsides?.expected);

  const ref = r.referee;
  const factor = (v) => (Number.isFinite(v) ? `${signed(Math.round((v - 1) * 100), 0)}${NB}%` : "–");
  const refHtml = ref
    ? `<div class="card ref-card">
        <h4 class="ct">Rozhodca</h4>
        <div class="ref-name">${escapeHtml(ref.name)} <span class="faint small">· ${plural(ref.games, "zápas", "zápasy", "zápasov")} v dátach</span></div>
        <div class="kv-grid">
          ${ref.avgFouls != null ? `<div><small>Priemer faulov</small><b>${fmtNum(ref.avgFouls, 1)}</b></div>` : ""}
          ${ref.avgCards != null ? `<div><small>Priemer žltých kariet</small><b>${fmtNum(ref.avgCards, 1)}</b></div>` : ""}
          <div><small>Vplyv na fauly</small><b>${factor(ref.foulsFactor)}</b></div>
          <div><small>Vplyv na karty</small><b>${factor(ref.cardsFactor)}</b></div>
        </div>
      </div>`
    : r.fixture.referee
      ? `<div class="card ref-card">
        <h4 class="ct">Rozhodca</h4>
        <div class="ref-name">${escapeHtml(String(r.fixture.referee).split(",")[0])}</div>
        <p class="muted small">V tejto súťaži pískal zatiaľ menej ako 3 zápasy, takže o ňom nie je dosť štatistík. Model pri kartách a fauloch počíta len s tímami.</p>
      </div>`
      : "";

  const cmp = rows.filter(Boolean).join("");
  if (!cmp && !totals.length && !refHtml) return `<div class="empty-card">Štatistiky pre tento zápas nie sú k dispozícii.</div>`;
  return `
    ${cmp ? `<div class="card cmp"><div class="cmp-head"><span>${escapeHtml(home)}</span><span>${escapeHtml(away)}</span></div>${cmp}<p class="faint small">Očakávania modelu na tento zápas (rohy, karty a strely podľa celej sezóny).</p></div>` : ""}
    ${totals.length ? `<div class="card"><h4 class="ct">Očakávané v celom zápase</h4><div class="kv-grid">${totals.join("")}</div></div>` : ""}
    ${refHtml}`;
}

function h2hPanelHtml(r, f) {
  const h = r.headToHead;
  if (!h) return `<div class="empty-card">Vzájomné zápasy nie sú k dispozícii.</div>`;
  const home = translateTeamName(f.homeTeam.name), away = translateTeamName(f.awayTeam.name);
  const matches = h.matches || [];
  const list = matches
    .map((m, idx) => {
      const d = new Date(m.date);
      const date = isNaN(d.getTime()) ? "" : longDate(d);
      const hn = translateTeamName(m.homeWasHome ? f.homeTeam.name : f.awayTeam.name);
      const an = translateTeamName(m.homeWasHome ? f.awayTeam.name : f.homeTeam.name);
      const hg = m.homeWasHome ? m.homeGoals : m.awayGoals;
      const ag = m.homeWasHome ? m.awayGoals : m.homeGoals;
      return `<div class="h2h-row${m.usedInModel ? "" : " h2h-old"}${idx >= 5 ? " h2h-extra" : ""}"${idx >= 5 ? " hidden" : ""}><span class="faint">${date}</span><span>${escapeHtml(hn)} <b>${hg} : ${ag}</b> ${escapeHtml(an)}</span></div>`;
    })
    .join("");
  return `<div class="card">
    <h4 class="ct">Posledných ${h.matchesConsidered} vzájomných zápasov</h4>
    <div class="pb">
      <div><small>Výhry ${escapeHtml(home)}</small><b>${h.homeWins}</b></div>
      <div><small>Remízy</small><b>${h.draws}</b></div>
      <div><small>Výhry ${escapeHtml(away)}</small><b>${h.awayWins}</b></div>
    </div>
    ${matches.length ? `<div class="h2h-list">${list}</div>
      ${matches.length > 5 ? `<button type="button" class="btn ghost xs" data-h2h-toggle data-more="${matches.length - 5}">+ Zobraziť ďalšie (${matches.length - 5})</button>` : ""}
      <p class="faint small">${
        h.usedInModel
          ? `Model započítal ${h.usedInModel} ${h.usedInModel >= 5 ? "najnovších zápasov" : "najnovšie zápasy"} za posledné 3 roky (sivé nie).`
          : "Menej ako 3 vzájomné zápasy za posledné 3 roky – do odhadu sa nezapočítali."
      }</p>` : ""}
  </div>`;
}

function teamStatCard(name, form, formScore, xg, historyInfo) {
  const pills = (form || "")
    .slice(-5)
    .split("")
    .map((x) => `<i class="${x === "W" ? "w" : x === "L" ? "l" : "d"}">${translateFormLetter(x)}</i>`)
    .join("");
  return `
    <div class="card">
      <h4 class="ct">${escapeHtml(name)}</h4>
      <div class="form">${pills || '<span class="faint small">bez dát o forme</span>'}</div>
      <div class="stat-line"><span>Vážené skóre formy</span><b>${Number.isFinite(formScore) ? fmtNum(formScore, 2) : "–"} / 3,00</b></div>
      <div class="stat-line"><span>Očakávané góly</span><b>${Number.isFinite(xg) ? fmtNum(xg, 2) : "–"}</b></div>
      <div class="stat-line"><span>Historické sezóny použité</span><b>${historyInfo ? `${historyInfo.seasonsUsed} / ${historyInfo.seasonsChecked}` : "0 (nenájdené)"}</b></div>
    </div>`;
}

// =====================================================================
// TIPY DŇA – všetky odporúčané tipy zo všetkých zápasov dňa, od najvyššej dôvery
// =====================================================================
const dayTipsPaneEl = document.getElementById("dayTipsPane");
const dtRunBtn = document.getElementById("dtRunBtn");
const dtAllBtn = document.getElementById("dtAllBtn");
let dayTips = { items: [], analyzed: 0, failed: 0, date: "", ran: false };
// Kurzy zadané v Tipoch dňa a už uložené tipy (podľa poradia v zozname); nová analýza ich vynuluje.
let dayTipOdds = {};
// Kurzy z 3 stávkoviek (31. 10. 2026, Michal): pri každom tipe Tipsport / Fortuna / Niké,
// appka vezme najvyšší kurz (dayTipOdds) a zapamätá si, z ktorej stávkovky je (dayTipBest).
const DT_BOOKS = [{ key: "tipsport", name: "Tipsport" }, { key: "fortuna", name: "Fortuna" }, { key: "nike", name: "Niké" }];
let dayTipBooks = {};
let dayTipBest = {};
function dayTipBestOf(i) {
  let best = null;
  for (const b of DT_BOOKS) {
    const o = parseOddsInput((dayTipBooks[i] || {})[b.key]);
    if (o != null && (best == null || o > best.odd)) best = { odd: o, name: b.name };
  }
  return best;
}
let dayTipSaved = new Set();
let dayTipsRun = { running: false, done: 0, total: 0, id: 0 };
let dayTipsDetail = null; // otvorený zápas z Tipov dňa
let dayTipsViewId = 0;
let dayTipsCollapsed = new Set(); // zbalené skupiny v Tipoch dňa („klienti“, „sledovane“)
let dayTipsMini = new Set(); // zbalené jednotlivé tipy (poradie v zozname); nová analýza ich vynuluje
let strongIdx = -1;
// Čas výkopu (30. 10. 2026, Michal): analyzovať len zápasy s vybraným časom výkopu, napr. len tie o 15:00. "" = všetky.
let dayTipsTime = "";
// 10. 12. 2026 (Michal): „Analyzovať aj odohrané“ – prejde všetky zápasy dňa vrátane začatých a dohratých.
// 14. 12. 2026 (Michal): zápasy pred výkopom sa analyzujú ako vždy a pod nimi sa ukážu tipy VŠETKÝCH začatých a odohraných
// zápasov dňa naraz (zapísané asi hodinu pred výkopom, ako v detaile zápasu „Pridať zabudnutý tip“) – s kurzami a uložením.
let dayTipsPlayed = false;
// Fauly len v top 5 ligách (predictor.ts FOULS_ONLY_LEAGUE_IDS).
const FOUL_EST_LEAGUES = [39, 140, 135, 78, 61];
const FOUL_EST_ON = false; // 18. 12. 2026 (Michal): skupina „Fauly – zadaj hranicu“ vypnutá; návrat: true
// Držanie lopty len PL, Bundesliga, La Liga, Serie A (predictor.ts POSSESSION_LEAGUE_IDS).
const POSS_EST_LEAGUES = [39, 78, 140, 135];
// 15. 12. 2026 22:05 (Michal): držanie lopty z projektu odstránené (model ho preceňoval: čakal 79 %, vyšlo 67 – 71 %). Návrat: true.
const POSS_EST_ON = false;

function kickoffTime(fixture) {
  const d = new Date(fixture?.date);
  return isNaN(d.getTime()) ? "" : timeHm(d);
}

/** Zápasy pred výkopom, ktoré Tipy dňa prejdú – všetky alebo len s vybraným časom výkopu. */
function dayTipsFixtures() {
  const all = currentFixtures.filter((f) => !matchHasStarted(f));
  // Čas, keď sa zápasy už hrajú/skončili, ostáva vybraný – nižšie sa ukážu ich zapísané tipy (1. 11. 2026).
  if (dayTipsTime && !currentFixtures.some((f) => kickoffTime(f) === dayTipsTime)) dayTipsTime = "";
  return dayTipsTime ? all.filter((f) => kickoffTime(f) === dayTipsTime) : all;
}

/** Výber času výkopu nad Tipmi dňa: Všetky · 13:30 · 15:00 … – ťuknutím sa spustí analýza len pre ten čas. */
function dayTipsTimeBarHtml() {
  // Aj časy začatých a odohraných zápasov (1. 11. 2026, Michal) – takýto čas je stlmený a má bodku.
  const counts = new Map();
  const upcoming = new Set();
  for (const f of currentFixtures) {
    const t = kickoffTime(f);
    if (!t) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
    if (!matchHasStarted(f)) upcoming.add(t);
  }
  if (counts.size < 2) return "";
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const chip = (t, label, n) => {
    const past = t && !upcoming.has(t);
    return `<button type="button" class="chip${dayTipsTime === t ? " on" : ""}${past ? " dt-past" : ""}" data-dt-time="${escapeHtml(t)}"${past ? ` title="Zápasy už začali – ukážu sa tipy zapísané pred výkopom"` : ""}>${label}<b class="dt-time-n">${n}</b></button>`;
  };
  return `<div class="dt-times"><span class="dt-times-l">Čas výkopu</span><div class="chips">${chip("", "Všetky", total)}${[...counts.keys()]
    .sort()
    .map((t) => chip(t, escapeHtml(t), counts.get(t)))
    .join("")}</div></div>`;
}
function bindDayTipsTimeBar() {
  dayTipsPaneEl.querySelectorAll("[data-dt-time]").forEach((btn) => {
    btn.onclick = () => {
      if (dayTipsRun.running) return;
      dayTipsMonth = ""; const ms = document.getElementById("dtMonthSel"); if (ms) ms.value = "";
      dayTipsTime = btn.dataset.dtTime;
      showDayTips();
    };
  });
}

async function showDayTips() {
  if (dayTipsRun.running) return;
  dayTipsMonth = ""; { const ms = document.getElementById("dtMonthSel"); if (ms) ms.value = ""; }
  dayTipsDetail = null;
  if (fixturesLoading && fixturesPromise) {
    dayTipsPaneEl.innerHTML = `<div class="empty-card">Zápasy sa ešte načítavajú…</div>`;
    await fixturesPromise.catch(() => {});
  }
  const fixtures = dayTipsFixtures();
  const date = matchDateInput.value || localToday();
  if (fixtures.length === 0) {
    dayTips = { items: [], analyzed: 0, failed: 0, date, ran: true, none: true, time: dayTipsTime, played: dayTipsPlayed };
    renderDayTipsView();
    return;
  }
  const runId = ++dayTipsRun.id;
  dayTipsRun = { running: true, done: 0, total: fixtures.length, id: runId };
  renderDayTipsView();
  const items = [];
  const analyzedRs = [];
  let failed = 0;
  const failedList = [];
  // Zápasy analyzujeme jeden po druhom – šetrne k limitu požiadaviek API,
  // aby boli výsledky pri každom načítaní rovnaké a úplné.
  for (const f of fixtures) {
    try {
      const r = await requestAnalysis(f);
      if (r) analyzedRs.push(r);
      for (const bet of r?.bestBets || []) items.push({ r, bet });
      // Skúšobné pásmo 65 – 69 % (28. 10. 2026): len do sledovaných, v zozname vlastná skupina.
      for (const bet of r?.watchBandBets || []) items.push({ r, bet });
    } catch (e) {
      failed++;
      failedList.push({ match: `${translateTeamName(f.homeTeam.name)} – ${translateTeamName(f.awayTeam.name)}`, why: (e && e.message) || "neznáma chyba" });
    }
    dayTipsRun.done++;
    if (currentView === "tipy" && !dayTipsDetail) renderDayTipsProgress();
  }
  items.sort((a, b) => b.bet.probability - a.bet.probability);
  // 14. 12. 2026 (Michal): fauly – model hranice nevymýšľa, len odhad (priemer aspoň 5 vzájomných × rozhodca).
  // Pri každom zápase top 5 líg s odhadom je riadok s okienkom na hranicu a kurzy zo stávkovky.
  for (const r of FOUL_EST_ON ? analyzedRs : []) { // 18. 12. 2026 (Michal): neprešlý tip na fauly sa nezobrazuje ani dole (ako ostatné tipy)
    const m = (r.lineModels || []).find((x) => x.market === "Fauly");
    if (!m || !Number.isFinite(m.mean) || !FOUL_EST_LEAGUES.includes(Number(r.fixture?.league?.id))) continue;
    if (items.some((x) => x.r === r && x.bet.market === "Fauly")) continue;
    items.push({ r, bet: { market: "Fauly", selection: "", foulEst: true, expected: m.mean } });
  }
  // 14. 12. 2026 (Michal): držanie lopty rovnako – odhad z aspoň 5 vzájomných zápasov, hranicu zadáš zo stávkovky.
  for (const r of POSS_EST_ON ? analyzedRs : []) {
    if (!r.possession || !Number.isFinite(r.possession.expectedHome) || !POSS_EST_LEAGUES.includes(Number(r.fixture?.league?.id))) continue;
    if (items.some((x) => x.r === r && /^Držanie lopty/.test(x.bet.market || ""))) continue;
    const homeFav = r.possession.expectedHome >= 50;
    items.push({ r, bet: { market: homeFav ? "Držanie lopty domácich" : "Držanie lopty hostí", selection: "", foulEst: true, possEst: true, expected: r.possession.expectedHome } });
  }
  dayTips = { items, analyzed: fixtures.length, failed, failedList, date, ran: true, time: dayTipsTime, played: dayTipsPlayed };
  dayTipOdds = {}; dayTipBooks = {}; dayTipBest = {}; dayTipSaved = new Set(); dayTipsMini = new Set();
  dayTipsRun.running = false;
  computeStrongIdx();
  if (!dayTipsDetail) renderDayTipsView();
  else updateDtRunBtn();
  void syncDayTipSaved();
}

// Kandidát na silný tip dňa: najvyššia dôvera (aspoň 70 %), pri zhode vyšší kurz, potom skorší výkop – rovnako ako na serveri.
function computeStrongIdx() {
  strongIdx = -1;
  dayTips.items.forEach(({ r, bet }, i) => {
    if (isGoalHcpPlus(bet)) return;
    if (typeof bet.probability !== "number" || bet.probability < STRONG_TIP_MIN_PROBABILITY) return;
    if (strongIdx < 0) { strongIdx = i; return; }
    const cur = dayTips.items[strongIdx];
    const a = [bet.probability, bet.odds ?? 0, -new Date(r.fixture.date).getTime()];
    const b = [cur.bet.probability, cur.bet.odds ?? 0, -new Date(cur.r.fixture.date).getTime()];
    for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) { if (a[k] > b[k]) strongIdx = i; return; }
  });
}

function updateDtRunBtn() {
  dtRunBtn.disabled = dayTipsRun.running;
  dtRunBtn.textContent = dayTipsRun.running ? "Analyzujem…" : dayTips.ran && !dayTips.played ? "Analyzovať znova" : "Spustiť analýzu";
  if (dtAllBtn) dtAllBtn.disabled = dayTipsRun.running;
  const date = dayTips.ran ? dayTips.date : matchDateInput.value || localToday();
  document.getElementById("dtDateLabel").textContent = dayKeyLabel(date);
}

function renderDayTipsProgress() {
  const p = dayTipsRun;
  const pct = p.total ? (p.done / p.total) * 100 : 0;
  dayTipsPaneEl.innerHTML = `<div class="card progress-card">
    <b>Analyzujem zápasy${dayTipsTime ? ` o ${escapeHtml(dayTipsTime)}` : " dňa"}… ${p.done} / ${p.total}</b>
    <div class="bar big"><i style="width:${pct.toFixed(1)}%"></i></div>
    <p class="faint small">Prvé načítanie chvíľu trvá, ďalšie sú rýchle. Môžeš medzitým prejsť na inú obrazovku.</p>
  </div>`;
  updateDtRunBtn();
}

function renderDayTipsView() {
  if (dayTipsMonth && !dayTipsDetail && !dayTipsRun.running) { showDayTipsMonth(dayTipsMonth); return; }
  renderDayTipsViewMain();
  // 14. 12. 2026 (Michal): pri minulom dni (napr. 5. 11.) sa odohrané zápasy ukážu vždy – aj po „Spustiť analýzu“.
  const pastDay = dayTips.date && dayTips.date < localToday();
  if (dayTipsDetail || dayTipsRun.running || !dayTips.ran || !(dayTipsTime || dayTips.played || pastDay)) return;
  const box = document.createElement("div");
  box.setAttribute("data-dt-late", "");
  dayTipsPaneEl.appendChild(box);
  void renderDayLateTips(box);
}

/**
 * Odohrané časy v Tipoch dňa (1. 11. 2026, Michal): po kliknutí na čas, keď sa zápasy už hrajú alebo skončili,
 * sa ukážu tipy, ktoré server zapísal asi hodinu pred výkopom – rozdelené ako ostatné (Pre klientov / Do sledovaných).
 * „+ Pridať“ ich uloží s dôverou a kurzom spred výkopu; server rozhodne podľa rovnakých pravidiel.
 */
let dayLateCache = null;
// Rohy a karty bez kurzu z API (1. 1. 2027, Michal): klientom pri dôvere 72 – 76 %, ako predictor.ts NO_ODDS_MAX_PROBABILITY.
const NO_ODDS_MAX = 76;
// Ostatné trhy bez kurzu (2. 11. 2026): rovnaké pravidlo ako predictor.ts manual_far_line – šanca pred kalibráciou nad 73 %
// = príliš vzdialená hranica. Pre staršie automatické záznamy (zapísané pred zmenou) sa odhaduje z kalibrácie trhu.
const FAR_LINE_K = { "Rohy každého tímu": 0.8, "Strely v zápase": 0.8 };
function farLineTip(t) {
  if (/^(Rohy|Karty)( domácich| hostí)?$/.test(t.market)) return t.probability > NO_ODDS_MAX;
  const k = FAR_LINE_K[t.market];
  if (!k) return false;
  const raw = typeof t.rawProbability === "number" ? t.rawProbability : 50 + (t.probability - 50) / k;
  return raw > 73;
}
function lateTipForClients(t) {
  // 16. 11. 2026: automatický záznam má strictFail aj pri vypnutej 60 / 40 (strictWouldFail) – rozhoduje len pri zapnutej kontrole, ako na serveri.
  if ((t.strictFail && STRICT_CHECK_ON) || t.h2hAgainst || isGoalHcpPlus(t) || t.probability < clientMinProb(t.market) || t.probability > 80) return false;
  if (typeof t.odds !== "number" && farLineTip(t)) return false; // len bez kurzu z API
  if (typeof t.odds !== "number") return true; // trh bez kurzu v API – rozhodne kurz, ktorý zadá Michal
  const value = (t.probability / 100) * t.odds;
  return t.odds >= clientMinOdds(t.market, t.probability) && value >= clientMinEv(t.market) && value <= MAX_EV;
}
async function renderDayLateTips(box, opts = {}) {
  // 23. 11. 2026 (Michal): aj dohraté zápasy – tip ostáva otvorený, kým ho Michal neuloží (15. 11. boli skryté).
  // 14. 12. 2026 (Michal): bez vybraného času (Analyzovať aj odohrané) – všetky začaté a odohrané zápasy dňa naraz.
  // 14. 12. 2026 (Michal): opts.month („2026-11“) – všetky začaté a odohrané zápasy celého mesiaca.
  const month = opts.month || "";
  const started = month ? [] : currentFixtures.filter((f) => matchHasStarted(f) && (!dayTipsTime || kickoffTime(f) === dayTipsTime));
  const when = month ? `v mesiaci ${escapeHtml(monthLabel(month))}, ktoré už začali alebo sa dohrali,` : dayTipsTime ? `o ${escapeHtml(dayTipsTime)}` : "dňa, ktoré už začali alebo sa dohrali,";
  if (!month && !started.length) {
    if (!dayTipsTime) box.innerHTML = `<div class="empty-card">V tento deň ešte žiadny zápas nezačal.</div>`;
    return;
  }
  const ids = new Set(started.map((f) => f.fixtureId));
  box.innerHTML = `<p class="faint small">Načítavam tipy zápasov ${when}…</p>`;
  let entries = [];
  try {
    if (!dayLateCache || Date.now() - dayLateCache.at > 60 * 1000) {
      const [data] = await Promise.all([fetchJson("/api/auto-tips"), loadSavedTipKeys().catch(() => null)]);
      dayLateCache = { at: Date.now(), entries: data.entries || [] };
    }
    // 14. 12. 2026 (Michal): staré záznamy s handicapom ±0,5 sa neukazujú – od 13. 12. sú handicapy od ±1,0 (SK stávkovky ±0,5 nemajú).
    const now = Date.now();
    const inMonth = (e) => { const d = new Date(e.matchDate); return !isNaN(d) && d.getTime() <= now && isoDay(d).slice(0, 7) === month; };
    entries = dayLateCache.entries.filter((e) => (month ? inMonth(e) : ids.has(e.fixtureId)) && !oldHalfHcp(e));
  } catch (err) {
    box.innerHTML = `<p class="faint small">Tipy sa nepodarilo načítať: ${escapeHtml(err.message)}</p>`;
    return;
  }
  if (!box.isConnected) return;
  if (!entries.length) {
    // Server zapisuje tipy pred výkopom až od konca októbra 2026 (29. 10.) – staršie dni záznam nemajú.
    const early = month ? month < "2026-11" : (matchDateInput.value || "") < "2026-10-29";
    box.innerHTML = `<div class="empty-card">${month ? `Pri zápasoch ${when}` : `Pri ${plural(started.length, "zápase", "zápasoch", "zápasoch")} ${when}`} server pred výkopom nenašiel žiadny tip.${early ? " Záznamy tipov spred výkopu sa robia až od 29. 10. 2026, staršie dni ich nemajú." : ""}</div>`;
    return;
  }
  const byFx = new Map(started.map((f) => [f.fixtureId, f]));
  // mesiac: po dňoch od najstaršieho, v dni podľa dôvery
  if (month) entries.sort((x, y) => isoDay(new Date(x.matchDate)).localeCompare(isoDay(new Date(y.matchDate))) || y.probability - x.probability);
  else entries.sort((x, y) => y.probability - x.probability);
  const res = { won: `<b class="g">vyšiel</b>`, lost: `<b class="l">nevyšiel</b>`, void: "vrátený", pending: "" };
  const rowHtml = (t, n) => {
    const f = byFx.get(t.fixtureId);
    const score = f && f.goalsHome != null ? ` · ${f.goalsHome}:${f.goalsAway}${FINISHED_STATUSES.includes(f.status) ? " koniec" : " hrá sa"}` : "";
    const saved = autoInHistory(t);
    return `<div class="dtip">
      <div class="rank">${n}.</div>
      ${ring(t.probability, 54)}
      <div class="dtip-body">
        <div class="dtip-match"><span class="faint">${month ? `${escapeHtml(shortDate(new Date(t.matchDate)))} ` : ""}${escapeHtml(timeHm(new Date(t.matchDate)))}</span> ${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))} <span class="faint small">· ${escapeHtml(translateLeagueName(t.league || ""))}${score}</span></div>
        <div class="s">${escapeHtml(t.market)}: <b>${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}</b>${strongTipBadge(t.probability, t.market)}</div>
        <div class="m"><span>Dôvera <b>${probTxt(t.probability)}${NB}%</b></span>${typeof t.odds === "number" ? `<span>Kurz pred výkopom <b>${fmtOdds(t.odds)}</b></span>` : `<span>Priemerný kurz ~${impliedOdds(t.probability).replace(".", ",")}</span><span><b>Hraj len pri kurze aspoň ${fmtOdds(minOddsFor(t))}</b> <span class="faint">(Kurz v API nie je – zadáš ho pri pridaní)</span></span>`}${res[t.status] ? `<span>${res[t.status]}</span>` : ""}</div>
        ${t.strictFail && STRICT_CHECK_ON ? `<div class="why warn">⚠️ neprejde pri 60 / 40</div>` : ""}
      </div>
      <div class="dtip-odds">
        ${saved ? "" : `<div class="odds-books" role="group" aria-label="Kurzy v stávkovkách – platí najvyšší">
          ${DT_BOOKS.map((b) => `<label class="odds-in odds-bk"><span>${b.name}</span><input type="text" inputmode="decimal" autocomplete="off" data-late-odds="${escapeHtml(t.id)}" data-bk="${b.key}" placeholder="${typeof t.odds === "number" ? fmtOdds(t.odds) : `min ${fmtOdds(minOddsFor(t))}`}" value="${escapeHtml((lateBooks[t.id] || {})[b.key] ?? "")}" /></label>`).join("")}
        </div>
        <span class="odds-st" data-late-st="${escapeHtml(t.id)}"></span>`}
        ${saved ? `<button type="button" class="btn sm" disabled>✓ Uložené</button>` : `<button type="button" class="btn sm${n === 1 ? "" : " ghost"}" data-dt-late-id="${escapeHtml(t.id)}">+ Pridať</button>`}
      </div>
    </div>`;
  };
  const groups = [
    { title: "Pre klientov", list: entries.filter(lateTipForClients) },
    { title: "Do sledovaných", note: "nesplnia pravidlá pre klientov – uložia sa medzi sledované", list: entries.filter((t) => !lateTipForClients(t)) },
  ];
  // Celý mesiac: sledovaných býva stovky – ukáže sa len ich počet.
  const watchHidden = month ? groups[1].list.length : 0;
  if (month) groups[1].list = [];
  let shown = 0;
  const head = month
    ? `<b>Celý mesiac ${escapeHtml(monthLabel(month))}</b> – tipy pre klientov zo začatých a odohraných zápasov${watchHidden ? ` (${plural(watchHidden, "ďalší tip by išiel", "ďalšie tipy by išli", "ďalších tipov by išlo")} len do sledovaných – neukazujú sa)` : ""}`
    : dayTipsTime
    ? `Zápasy o ${escapeHtml(dayTipsTime)} už začali`
    : `<b>Začaté a odohrané zápasy dňa</b> (${plural(started.length, "zápas", "zápasy", "zápasov")})`;
  box.innerHTML = `<p class="muted small dt-meta">${head} – dôvera a kurz sú zo záznamu asi hodinu pred výkopom. Kurz zo stávkovky môžeš zadať ako pri ostatných tipoch (inak platí kurz pred výkopom). Tip dostane značku „⏱ doplnené po výkope“ a do Telegramu sa neposiela.</p>` +
    groups
      .filter((g) => g.list.length)
      .map((g, gi) => `<div class="dt-group"><div class="dt-group-head"><span class="dt-group-title">${g.title} <b>${g.list.length}</b></span>${g.note ? `<span class="faint small">${g.note}</span>` : ""}${gi === 0 && g.title === "Pre klientov" ? `<button type="button" class="btn sm" data-late-bulk style="margin-left:auto">Pridať všetky pre klientov</button>` : ""}</div><div class="dtips">${g.list.map((t) => rowHtml(t, ++shown)).join("")}</div></div>`)
      .join("");
  // Kurz: najvyšší zo zadaných (Tipsport / Fortuna / Niké), inak kurz pred výkopom z API.
  const typedOf = (id) => {
    let best = null;
    for (const b of DT_BOOKS) { const v = parseOddsInput((lateBooks[id] || {})[b.key]); if (v != null && v <= 20 && (best == null || v > best.odd)) best = { odd: Math.round(v * 100) / 100, name: b.name }; }
    return best;
  };
  const oddOf = (t) => typedOf(t.id)?.odd ?? (typeof t.odds === "number" && t.odds > 1 ? t.odds : null);
  const clientList = groups[0].list;
  const refresh = () => {
    let n = 0;
    box.querySelectorAll("[data-late-st]").forEach((el) => {
      const t = entries.find((x) => x.id === el.dataset.lateSt);
      if (!t) return;
      const typed = typedOf(t.id), odd = oddOf(t), min = minOddsFor(t);
      if (odd == null) { el.className = "odds-st"; el.textContent = ""; return; }
      const ok = odd >= min - 1e-9;
      el.className = "odds-st " + (ok ? "ok" : "bad");
      el.textContent = ok ? `✓ ${typed ? `${typed.name} ${fmtOdds(odd)}` : `kurz pred výkopom ${fmtOdds(odd)}`}` : `✗ pod ${fmtOdds(min)}`;
    });
    for (const t of clientList) if (!autoInHistory(t) && oddOf(t) != null && oddOf(t) >= minOddsFor(t) - 1e-9) n++;
    const bulk = box.querySelector("[data-late-bulk]");
    if (bulk) { bulk.disabled = n === 0; bulk.textContent = n ? `Pridať všetky pre klientov (${n})` : "Pridať všetky pre klientov"; }
  };
  box.querySelectorAll("[data-late-odds]").forEach((inp) => {
    inp.oninput = () => {
      const id = inp.dataset.lateOdds;
      lateBooks[id] = { ...(lateBooks[id] || {}), [inp.dataset.bk]: inp.value };
      refresh();
    };
  });
  const markSaved = (id) => {
    const b = box.querySelector(`[data-dt-late-id="${CSS.escape(id)}"]`);
    if (b) { b.disabled = true; b.textContent = "✓ Uložené"; b.classList.remove("ghost"); }
    box.querySelectorAll(`[data-late-odds="${CSS.escape(id)}"]`).forEach((x) => { x.disabled = true; });
  };
  box.querySelectorAll("[data-dt-late-id]").forEach((b) => {
    b.onclick = async () => {
      const t = entries.find((x) => x.id === b.dataset.dtLateId);
      if (!t) return;
      const typed = typedOf(t.id);
      if (typed && typed.odd < minOddsFor(t) - 1e-9) { showToast(`Kurz ${fmtOdds(typed.odd)} je pod minimom ${fmtOdds(minOddsFor(t))} – tip radšej vynechaj.`); return; }
      b.disabled = true;
      if (await addAutoTip(t, typed?.odd)) { markSaved(t.id); refresh(); }
      else b.disabled = false;
    };
  });
  const bulk = box.querySelector("[data-late-bulk]");
  if (bulk) bulk.onclick = async () => {
    const todo = clientList.filter((t) => !autoInHistory(t) && oddOf(t) != null && oddOf(t) >= minOddsFor(t) - 1e-9);
    if (!todo.length) return;
    if (!(await confirmClientSave(todo.map((t) => ({ ...t, odds: oddOf(t), own: !!typedOf(t.id) }))))) return;
    bulk.disabled = true;
    let ok = 0, watch = 0, errs = 0;
    for (const t of todo) {
      bulk.textContent = `Pridávam… ${ok + watch + errs + 1} / ${todo.length}`;
      const typed = typedOf(t.id);
      try {
        const r = await postJson(`/api/auto-tips/${encodeURIComponent(t.id)}/add`, { ...(typed ? { odds: typed.odd } : {}), clientConfirmed: true });
        autoSavedKeys.add(t.id);
        markSaved(t.id);
        if (r.watchOnly) watch++; else ok++;
      } catch { errs++; }
    }
    showToast(`Pridané klientom: ${ok}${watch ? ` · do sledovaných: ${watch}` : ""}${errs ? ` · chyby: ${errs}` : ""}`);
    refresh();
  };
  refresh();
}
// 14. 12. 2026 (Michal): v odohraných zápasoch sa neukazujú ani zrušené druhy stávok zo starých záznamov
// („Fauly – kto viac“ a trhy, ktoré klientom nejdú – rovnaký zoznam ako NOT_RECOMMENDED_MARKETS v predictor.ts).
const LATE_HIDDEN_MARKETS = ["Držanie lopty domácich", "Držanie lopty hostí", "Vyššie držanie lopty", "Fauly – kto viac", "Výsledok zápasu", "Karty v 1. polčase", "Karty v 2. polčase", "Handicap – karty", "Handicap – strely na bránu", "Góly"];
function oldHalfHcp(t) {
  if (LATE_HIDDEN_MARKETS.includes(String(t.market || "")) || /kto viac/i.test(String(t.market || ""))) return true;
  // aj štvrťové hranice (1,25, 1,75 …) zo 6. 12. 2026 – v TipRadare len celé a x,5
  return /^Handicap/.test(String(t.market || "")) && (/[+\-−]\s?0[.,]5(?!\d)/.test(String(t.selection || "")) || /[+\-−]\s?\d+[.,](25|75)(?!\d)/.test(String(t.selection || "")));
}
const SK_MONTHS = ["január", "február", "marec", "apríl", "máj", "jún", "júl", "august", "september", "október", "november", "december"];
function monthLabel(key) {
  const [y, m] = String(key).split("-").map(Number);
  return `${SK_MONTHS[m - 1] || key} ${y}`;
}
/** Celý mesiac (14. 12. 2026, Michal): výber mesiaca v Tipoch dňa – od novembra 2026 (záznamy od 29. 10.) po aktuálny. */
function dtMonthOptions() {
  const out = [];
  const now = new Date();
  for (let d = new Date(2026, 9, 1); d <= now; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  return out.reverse();
}
let dayTipsMonth = "";
function showDayTipsMonth(month) {
  if (dayTipsRun.running || !month) return;
  dayTipsMonth = month;
  dayTipsDetail = null;
  dayTipsPaneEl.innerHTML = `<div data-dt-late></div>`;
  void renderDayLateTips(dayTipsPaneEl.querySelector("[data-dt-late]"), { month });
}
// Kurzy zo stávkoviek pri odohraných zápasoch (id záznamu → { tipsport, fortuna, nike }).
const lateBooks = {};

function renderDayTipsViewMain() {
  updateDtRunBtn();
  if (dayTipsDetail) { renderDayTipDetail(dayTipsDetail); return; }
  if (dayTipsRun.running) { renderDayTipsProgress(); return; }
  if (!dayTips.ran) {
    const n = currentFixtures.filter((f) => !matchHasStarted(f)).length;
    dayTipsPaneEl.innerHTML = `${dayTipsTimeBarHtml()}<div class="card intro-card">
      <h3 class="sh" style="margin-top:0">Všetky odporúčané tipy dňa naraz</h3>
      <p class="muted">Appka prejde všetky zápasy vybraného dňa pred výkopom${fixturesLoading ? "" : ` (${plural(n, "zápas", "zápasy", "zápasov")})`} a ukáže všetky tipy, ktoré prešli pravidlami (${WATCH_BELOW_LABEL} – 80${NB}% a kontrola kurzu), zoradené od najvyššej dôvery. Tipy 65 – 69${NB}% ukáže zvlášť – idú len do sledovaných.${dayTipsTimeBarHtml() ? " Hore si môžeš vybrať len jeden čas výkopu, napríklad len zápasy o 15:00." : ""}</p>
      <button type="button" class="btn" data-dt-start>Spustiť analýzu</button>
    </div>`;
    dayTipsPaneEl.querySelector("[data-dt-start]").onclick = () => { dayTipsTime = ""; showDayTips(); };
    bindDayTipsTimeBar();
    return;
  }
  if (dayTips.none) {
    dayTipsPaneEl.innerHTML = `${dayTipsTimeBarHtml()}${dayTips.time ? "" : `<div class="empty-card">V tento deň (${escapeHtml(dayKeyLabel(dayTips.date))}) už nie sú žiadne zápasy pred výkopom.${dayTips.played ? " Nižšie sú tipy začatých a odohraných zápasov." : ` Hore cez <b>Analyzovať aj odohrané</b> uvidíš tipy začatých a odohraných zápasov.`}</div>`}`;
    bindDayTipsTimeBar();
    return;
  }
  const otherDate = dayTips.date !== (matchDateInput.value || localToday());
  const rowHtml = (i, n) => {
      const { r, bet } = dayTips.items[i];
      const f = r.fixture;
      if (bet.foulEst) {
        const ref = r.referee && r.referee.name ? ` · rozhodca ${escapeHtml(r.referee.name)}` : "";
        return `<div class="dtip dtip-foul">
        <div class="rank">${n}.</div>
        <div class="dtip-body">
          <button type="button" class="dtip-match" data-open="${i}" title="Otvoriť detail zápasu">
            <span class="faint">${escapeHtml(kickoffTime(f))}</span> ${escapeHtml(translateTeamName(f.homeTeam.name))} – ${escapeHtml(translateTeamName(f.awayTeam.name))}
            <span class="faint small">· ${escapeHtml(translateLeagueName(f.league.name))}</span>
          </button>
          ${bet.possEst
            ? `<div class="s">Odhad držania lopty: <b>${escapeHtml(translateTeamName(f.homeTeam.name))} ${Math.round(bet.expected)} % : ${Math.round(100 - bet.expected)} % ${escapeHtml(translateTeamName(f.awayTeam.name))}</b> <span class="faint small">· z 5 vzájomných zápasov</span></div>`
            : `<div class="s">Odhad faulov v zápase: <b>${fmt1Sk(bet.expected)}</b><span class="faint small">${ref}</span></div>`}
          ${dayTipSaved.has(i) ? `<div class="small win">✓ Uložené</div>` : bookLineHtml(i, bet, r)}
        </div>
      </div>`;
      }
      const mini = dayTipsMini.has(i);
      return `
      <div class="dtip${i === 0 ? " first" : ""}${mini ? " mini" : ""}">
        <button type="button" class="dt-sign dtip-tg" data-tip-toggle="${i}" aria-expanded="${!mini}" title="${mini ? "Rozbaliť tip" : "Zbaliť tip"}">${mini ? "+" : "−"}</button>
        <div class="rank">${n}.</div>
        ${ring(bet.probability, 54)}
        <div class="dtip-body">
          <button type="button" class="dtip-match" data-open="${i}" title="Otvoriť detail zápasu">
            <span class="faint">${escapeHtml(kickoffTime(f))}</span> ${escapeHtml(translateTeamName(f.homeTeam.name))} – ${escapeHtml(translateTeamName(f.awayTeam.name))}
            <span class="faint small">· ${escapeHtml(translateLeagueName(f.league.name))}</span>
          </button>
          <div class="s">${escapeHtml(bet.market)}: <b>${escapeHtml(translateNamesInText(bet.selection, f.homeTeam.name, f.awayTeam.name))}</b><span class="mini-prob"> · ${probTxt(bet.probability)}${NB}%${dayTipSaved.has(i) ? " · ✓ uložené" : ""}</span>${strongTipBadge(bet.probability, bet.market)}</div>
          <div class="m"><span>Dôvera <b>${probTxt(bet.probability)}${NB}%</b></span>${betOddsHtml(bet)}</div>
          ${bet.valueWarning ? `<div class="why warn">⚠️ ${escapeHtml(bet.valueWarning)}</div>` : ""}
          ${bet.strictFail ? `<div class="why warn">⚠️ ${escapeHtml(strictHint(bet))}</div>` : ""}
          ${needsBookLine(bet) && !dayTipSaved.has(i) && (!bet.watchBand || /každého tímu$|^Strely v zápase$/.test(bet.market || "")) ? bookLineHtml(i, bet, r) : ""}
        </div>
        <div class="dtip-odds">
          <div class="odds-books" role="group" aria-label="Kurzy v stávkovkách – platí najvyšší">
            ${DT_BOOKS.map((b) => `<label class="odds-in odds-bk"><span>${b.name}</span><input type="text" inputmode="decimal" autocomplete="off" data-odds="${i}" data-bk="${b.key}" placeholder="min ${fmtOdds(minOddsFor(bet))}" value="${escapeHtml((dayTipBooks[i] || {})[b.key] ?? "")}"${dayTipSaved.has(i) ? " disabled" : ""} /></label>`).join("")}
          </div>
          <span class="odds-st" data-odds-st="${i}"></span>
          <button type="button" class="btn sm${i === 0 ? "" : " ghost"}" data-save="${i}"${dayTipSaved.has(i) ? " disabled" : ""}>${dayTipSaved.has(i) ? "✓ Uložené" : "Uložiť"}</button>
        </div>
      </div>`;
  };
  // Skupiny (25. 10. 2026, Michal): tipy pre klientov a tipy do sledovaných (šedá zóna),
  // každá sa dá zbaliť a rozbaliť tlačidlom − / +. Poradie a čísla tipov ostávajú.
  const groups = [
    { key: "klienti", title: "Pre klientov", note: "", idx: [] },
    { key: "sledovane", title: "Do sledovaných", note: "vzájomné zápasy hovoria proti tipu alebo je to plusový handicap gólov", idx: [] },
    { key: "pasmo65", title: `Pásmo 65 – 69${NB}% – len sledovať`, note: "skúška do kontroly 1. 12.: klientom nejdú, len sa vyhodnotia (História tipov → Pásmo 65 – 67 %)", idx: [] },
  ];
  // 22. 11. 2026 (Michal): fauly („kto viac“) idú len do sledovaných – ukazujú sa v skupine Do sledovaných, nie Pre klientov.
  groups.push({ key: "fauly", title: "Fauly – zadaj hranicu zo stávkovky", note: "odhad = priemer 5 posledných vzájomných zápasov × rozhodca; tip vyberie model podľa tvojej hranice a kurzu", idx: [] });
  dayTips.items.forEach(({ bet }, i) => groups[bet.foulEst ? 3 : bet.watchBand ? 2 : bet.strictFail || bet.h2hAgainst || isGoalHcpPlus(bet) ? 1 : 0].idx.push(i));
  let shown = 0;
  const rows = groups
    .filter((g) => g.idx.length)
    .map((g) => {
      const open = !dayTipsCollapsed.has(g.key);
      return `<div class="dt-group" data-dt-group="${g.key}">
        <button type="button" class="dt-group-head" data-dt-toggle="${g.key}" aria-expanded="${open}">
          <span class="dt-sign" aria-hidden="true">${open ? "−" : "+"}</span>
          <span class="dt-group-title">${g.title} <b>${g.idx.length}</b></span>
          ${g.note ? `<span class="faint small">${g.note}</span>` : ""}
        </button>
        <div class="dtips"${open ? "" : " hidden"}>${g.idx.map((i) => rowHtml(i, ++shown)).join("")}</div>
      </div>`;
    })
    .join("");
  dayTipsPaneEl.innerHTML = `${dayTipsTimeBarHtml()}
    <p class="muted small dt-meta">
      ${plural(dayTips.items.filter((x) => !x.bet.foulEst).length, "tip", "tipy", "tipov")} · analyzované: ${plural(dayTips.analyzed, "zápas", "zápasy", "zápasov")} ${dayTips.time ? `s výkopom o ${escapeHtml(dayTips.time)}` : "pred výkopom"} · zoradené od najvyššej dôvery${
        dayTips.failed ? ` · <span class="loss">${dayTips.failed} sa nepodarilo analyzovať</span>` : ""
      }${otherDate ? ` · <span class="gold">výsledky sú pre ${escapeHtml(dayKeyLabel(dayTips.date))}</span>` : ""}
    </p>
    ${(dayTips.failedList || []).length ? `<p class="muted small dt-failed">Neanalyzované: ${dayTips.failedList.map((x) => `<b>${escapeHtml(x.match)}</b> (${escapeHtml(x.why)})`).join(", ")}. Skús „Analyzovať znova“, často ide len o chvíľkový výpadok dát.</p>` : ""}
    ${rows ? `${rows}` : `<div class="empty-card">${dayTips.time ? `Pri zápasoch o ${escapeHtml(dayTips.time)}` : "V tento deň"} nie je žiadny tip, ktorý by prešiel pravidlami (${WATCH_BELOW_LABEL} – 80${NB}% a kontrola kurzu).</div>`}`;

  bindDayTipsTimeBar();
  // − / + pri každom tipe: zbalený tip ukáže len zápas, tip a dôveru.
  dayTipsPaneEl.querySelectorAll("[data-tip-toggle]").forEach((btn) => {
    btn.onclick = () => {
      const i = Number(btn.dataset.tipToggle);
      const mini = !dayTipsMini.has(i);
      if (mini) dayTipsMini.add(i); else dayTipsMini.delete(i);
      btn.closest(".dtip").classList.toggle("mini", mini);
      btn.textContent = mini ? "+" : "−";
      btn.title = mini ? "Rozbaliť tip" : "Zbaliť tip";
      btn.setAttribute("aria-expanded", String(!mini));
    };
  });
  dayTipsPaneEl.querySelectorAll("[data-dt-toggle]").forEach((btn) => {
    btn.onclick = () => {
      const key = btn.dataset.dtToggle;
      const list = btn.nextElementSibling;
      const open = list.hidden;
      list.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector(".dt-sign").textContent = open ? "−" : "+";
      if (open) dayTipsCollapsed.delete(key); else dayTipsCollapsed.add(key);
    };
  });
  dayTipsPaneEl.querySelectorAll("[data-open]").forEach((btn) => {
    btn.onclick = () => {
      const item = dayTips.items[Number(btn.dataset.open)];
      if (!item) return;
      dayTipsDetail = item.r;
      ++dayTipsViewId;
      renderDayTipDetail(item.r);
      window.scrollTo(0, 0);
    };
  });
  // Kurzy zo stávkovky: zadávajú sa priamo v riadkoch, hneď vidno, či kurz stačí.
  const oddsState = (i) => {
    const item = dayTips.items[i];
    // 31. 10. 2026 (Michal): kurzy sa netreba prepisovať – bez zadaného kurzu platí kurz z API
    // (klient dostane v správe „Hrajte len pri kurze aspoň X“). Zadaný kurz má prednosť.
    const typed = parseOddsInput(dayTipOdds[i]);
    const api = item && typeof item.bet.odds === "number" && item.bet.odds > 1 ? item.bet.odds : null;
    const odd = typed ?? api;
    if (!item || odd == null) return { ok: false, odd: null };
    const min = minOddsFor(item.bet);
    return { ok: odd >= min && odd <= 20, odd, min };
  };
  const refreshOdds = () => {
    let n = 0;
    dayTipsPaneEl.querySelectorAll("[data-odds-st]").forEach((el) => {
      const i = Number(el.dataset.oddsSt);
      if (dayTipSaved.has(i)) { el.textContent = ""; el.className = "odds-st"; return; }
      const st = oddsState(i);
      const sc = null; // šedá zóna ide od 1. 11. 2026 klientom
      const sx = st.ok && (!sc || sc.pass) && STRICT_CHECK_ON && !dayTips.items[i].bet.watchBand ? strictCheck(dayTips.items[i].bet, st.odd) : null;
      el.className = "odds-st" + (st.odd == null ? "" : (sc && !sc.pass) || (sx && !sx.pass) ? " bad" : st.ok ? " ok" : " bad");
      const hv = st.ok ? highValuePct(dayTips.items[i].bet, st.odd) : null;
      if (hv != null) { el.className = "odds-st bad"; el.textContent = `⚠ Skontroluj kurz – hodnota +${hv}${NB}%`; if (parseOddsInput(dayTipOdds[i]) != null && !matchHasStarted(dayTips.items[i].r.fixture)) n++; return; }
      el.textContent = st.odd == null ? "" : sc && !sc.pass ? `✗ rozpor ${Math.round(sc.gap)} b. – len sledovať` : sx && !sx.pass ? "✗ neprejde pri 60 / 40 – len sledovať" : sc ? `✓ rozpor ${Math.round(sc.gap)} b. – prejde` : st.ok && (dayTips.items[i].bet.watchBand || dayTips.items[i].bet.h2hAgainst || isGoalHcpPlus(dayTips.items[i].bet)) ? "✓ má hodnotu – len sledovať" : st.ok ? "✓ má hodnotu" : st.odd > 20 ? "✗ preklep?" : `✗ pod ${fmtOdds(st.min)}`;
      if (st.odd != null && dayTipBest[i]) el.textContent += ` · ${dayTipBest[i]} ${fmtOdds(st.odd)}`;
      else if (st.odd != null && parseOddsInput(dayTipOdds[i]) == null) el.textContent += ` · kurz z API ${fmtOdds(st.odd)}`;
      // 7. 12. 2026 (Michal): „Uložiť všetky“ ráta len tipy s kurzom, ktorý Michal zadal sám (nie kurz z API).
      if (st.ok && parseOddsInput(dayTipOdds[i]) != null && !matchHasStarted(dayTips.items[i].r.fixture)) n++;
    });
    const b = document.getElementById("dtBulkSave");
    if (b) { b.disabled = n === 0; b.textContent = n ? `Uložiť všetky s kurzom (${n})` : "Uložiť všetky s kurzom"; }
  };
  const inputs = [...dayTipsPaneEl.querySelectorAll("[data-odds]")];
  inputs.forEach((inp, k) => {
    inp.oninput = () => {
      const i = Number(inp.dataset.odds);
      dayTipBooks[i] = { ...(dayTipBooks[i] || {}), [inp.dataset.bk]: inp.value };
      const best = dayTipBestOf(i);
      dayTipOdds[i] = best ? String(best.odd) : "";
      dayTipBest[i] = best ? best.name : null;
      // najvyšší kurz zvýraznený zlatou
      dayTipsPaneEl.querySelectorAll(`[data-odds="${i}"]`).forEach((x) => x.closest(".odds-bk")?.classList.toggle("best", !!best && parseOddsInput(x.value) === best.odd && DT_BOOKS.filter((b) => parseOddsInput((dayTipBooks[i] || {})[b.key]) != null).length > 1));
      refreshOdds();
    };
    inp.onkeydown = (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const next = inputs.slice(k + 1).find((x) => !x.disabled && !x.closest("[hidden], .mini"));
      if (next) next.focus(); else document.getElementById("dtBulkSave")?.focus();
    };
  });
  refreshOdds();
  // Fauly / držanie lopty: hranica a kurzy zo stávkovky → prepočet modelom → uloženie tipu, ktorý prejde.
  dayTipsPaneEl.querySelectorAll("[data-bl]").forEach((box) => {
    const i = Number(box.dataset.bl);
    const item = dayTips.items[i];
    if (!item) return;
    const out = box.querySelector("[data-bl-out]");
    const odd = (sel) => {
      const v = parseOddsInput(box.querySelector(sel).value);
      return v != null && v > 1 && v <= 20 ? Math.round(v * 100) / 100 : null;
    };
    // 21. 11. 2026 (Michal): viac hraníc zo stávkovky naraz (až 4 riadky) – appka vyhodnotí všetky a uložiť
    // sa dá len tip s najväčšou dôverou spomedzi tých, ktoré prešli (z typu ide len 1 tip).
    const passes = (x) => x.odds != null && !h2hBlockedFor(item.r, x.market, x.selection) && x.probability >= (x.minProb ?? BOOKLINE_MIN_PROB) && x.probability <= 80 && x.odds >= Math.max(x.minOdds ?? BOOKLINE_MIN_ODDS, clientMinOdds(x.market, x.probability))
      && (x.probability / 100) * x.odds >= clientMinEv(x.market) && (x.sameAsTip || (x.probability / 100) * x.odds <= MAX_EV);
    const oddOf = (el) => {
      const v = parseOddsInput(el.value);
      return v != null && v > 1 && v <= 20 ? Math.round(v * 100) / 100 : null;
    };
    const calc = () => {
      const rows = [], errs = [];
      box.querySelectorAll("[data-bl-row]").forEach((rowEl) => {
        const raw = String(rowEl.querySelector("[data-bl-line]").value).trim();
        if (!raw) return;
        const line = parseFloat(raw.replace(",", ".").replace("−", "-"));
        const mkt = rowEl.querySelector("[data-bl-mkt]")?.value || item.bet.market;
        const fresh = bookLineRows(item.r, mkt, line, oddOf(rowEl.querySelector("[data-bl-over]")), oddOf(rowEl.querySelector("[data-bl-under]")));
        if (typeof fresh === "string") { errs.push(`${raw}: ${fresh}`); return; }
        // 24. 11. 2026 23:28 (Michal): rovnaká hranica a strana ako odporúčaný tip → platí dôvera tipu (tá, s ktorou tip prešiel);
        // Michalov kurz zo stávkovky stačí, ak je od min. kurzu po najvyšší kurz, ktorý dôvera dovolí (hodnota do +25 %).
        fresh.forEach((x) => { if (mkt === item.bet.market && x.selection === item.bet.selection && typeof item.bet.probability === "number") { x.probability = item.bet.probability; x.sameAsTip = true; } });
        // ak je zadaný len jeden kurz, vyhodnotí sa len tá strana
        const th = lineThresholds(mkt);
        fresh.filter((x) => x.odds != null).forEach((x) => { x.market = mkt; x.minProb = th.minProb; x.minOdds = th.minOdds; if (BOOK_LINE_MARKET.test(mkt)) x.bookLine = true; if (!rows.some((y) => y.market === mkt && y.selection === x.selection)) rows.push(x); });
      });
      if (!rows.length) { out.innerHTML = `<p class="faint small">${escapeHtml(errs[0] || "Zadaj aspoň jednu hranicu a kurz.")}</p>`; return; }
      const kept = rows.filter(passes);
      rows.sort((x, y) => (passes(y) ? 1 : 0) - (passes(x) ? 1 : 0) || y.probability - x.probability);
      renderCalcRows(out, item.r, item.bet.market, rows, (tip) => {
        // 20. 11. 2026 (Michal: „nechcem, aby to išlo pre 2“): po uložení okienko zmizne – z typu ide len 1 tip.
        box.innerHTML = `<div class="small win">✓ Uložené: ${escapeHtml(bookLineMarketLabel(item.r, tip.market))} ${escapeHtml(String(tip.selection).replace(/^Over /, "viac ako ").replace(/^Under /, "menej ako ").replace(".", ","))} · kurz ${fmtOdds(tip.odds)}${tip.watchOnly ? " (len do sledovaných)" : ""}</div>`;
        dayTipSaved.add(i);
        const main = dayTipsPaneEl.querySelector(`[data-save="${i}"]`);
        if (main) { main.disabled = true; main.textContent = "✓ Uložené"; }
        dayTipsPaneEl.querySelectorAll(`[data-odds="${i}"]`).forEach((inp) => { inp.disabled = true; });
        refreshOdds();
      }, { bestBy: "prob" });
      if (kept.length > 1) out.insertAdjacentHTML("afterbegin", `<p class="small faint">Prešlo ${kept.length} možností – uložiť sa dá tá s najväčšou dôverou (navrchu):</p>`);
      if (errs.length) out.insertAdjacentHTML("beforeend", `<p class="faint small">${errs.map(escapeHtml).join("<br>")}</p>`);
      // tip, ktorý neprejde, sa neukladá – len krátke vysvetlenie
      if (!out.querySelector("[data-poss]")) out.insertAdjacentHTML("beforeend", `<p class="faint small">Pri týchto hraniciach a kurzoch tip neprejde.</p>`);
    };
    box.querySelector("[data-bl-calc]").onclick = calc;
    box.querySelectorAll("input").forEach((inp, k, all) => {
      inp.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (k < all.length - 1) all[k + 1].focus(); else calc();
      });
    });
  });
  // null = Michal uloženie klientom nepotvrdil. Pri „Uložiť všetky“ (confirmed) je potvrdenie jedno, spoločné.
  const saveOne = async (idx, realOdds, confirmed = false, own = true) => {
    const { r, bet } = dayTips.items[idx];
    // Kandidát na ⭐ Silný tip dňa si značku nesie do Histórie tipov (server nechá max. 1 za deň).
    const tip = buildTip(r, bet, realOdds, {
      ...(idx === strongIdx ? { strongOfDay: true } : {}),
      ...(dayTipBest[idx] && parseOddsInput(dayTipOdds[idx]) === realOdds ? { bookmaker: dayTipBest[idx] } : {}),
    });
    if (!confirmed && !tip.watchOnly && !(await confirmClientSave([{ ...tip, own }]))) return null;
    const saved = await postJson("/api/tips", { ...tip, clientConfirmed: true });
    if (saved && saved.sameTypeMoved) { tip.watchOnly = true; tip.sameTypeMoved = true; }
    dayTipSaved.add(idx);
    return tip;
  };
  dayTipsPaneEl.querySelectorAll("[data-save]").forEach((btn) => {
    btn.onclick = async () => {
      const idx = Number(btn.dataset.save);
      const item = dayTips.items[idx];
      if (!item) return;
      if (matchHasStarted(item.r.fixture)) { showToast(MATCH_STARTED_TEXT); return; }
      const st = oddsState(idx);
      if (st.odd != null && !st.ok) { showToast(st.odd > 20 ? `${fmtOdds(st.odd)} nevyzerá ako kurz.` : `Kurz ${fmtOdds(st.odd)} je pod minimom ${fmtOdds(st.min)} – tip radšej vynechaj.`); return; }
      if (st.ok && !confirmHighValue(item.bet, st.odd)) return;
      const realOdds = st.ok ? Math.round(st.odd * 100) / 100 : await askRealOdds(item.bet);
      if (realOdds == null) return;
      btn.disabled = true;
      try {
        const tip = await saveOne(idx, realOdds, false, !st.ok || parseOddsInput(dayTipOdds[idx]) != null);
        if (!tip) { btn.disabled = false; return; }
        btn.textContent = "✓ Uložené";
        dayTipsPaneEl.querySelectorAll(`[data-odds="${idx}"]`).forEach((inp) => { inp.disabled = true; });
        refreshOdds();
        await maybeOfferTelegram(tip.id, tip);
      } catch (err) {
        showToast(`Uloženie zlyhalo: ${err?.message ?? String(err)}`);
        btn.disabled = false;
      }
    };
  });
  const bulk = document.getElementById("dtBulkSave");
  if (bulk) bulk.onclick = async () => {
    const target = ""; // 6. 12. 2026: tipy sa do Telegramu neposielajú
    const todo = dayTips.items.map((_, i) => i).filter((i) => !dayTipSaved.has(i) && parseOddsInput(dayTipOdds[i]) != null && oddsState(i).ok && !matchHasStarted(dayTips.items[i].r.fixture));
    if (!todo.length) return;
    const high = todo.filter((i) => highValuePct(dayTips.items[i].bet, oddsState(i).odd) != null);
    if (false && high.length && !window.confirm(`Skontroluj kurz – ${plural(high.length, "tip má", "tipy majú", "tipov má")} kurz oveľa vyšší ako u ostatných stávkoviek. Nie je to preklep?\n\nUložiť všetky aj tak?`)) return;
    const toClients = todo.filter((i) => !dayTips.items[i].bet.watchBand && !dayTips.items[i].bet.h2hAgainst && !isGoalHcpPlus(dayTips.items[i].bet));
    if (toClients.length && !(await confirmClientSave(toClients.map((i) => { const { r, bet } = dayTips.items[i]; return { homeTeam: r.fixture.homeTeam.name, awayTeam: r.fixture.awayTeam.name, market: bet.market, selection: bet.selection, odds: oddsState(i).odd, own: true }; })))) return;
    bulk.disabled = true;
    let saved = 0, sent = 0, errs = 0;
    for (const i of todo) {
      bulk.textContent = `Ukladám… ${saved + errs + 1} / ${todo.length}`;
      try {
        const tip = await saveOne(i, Math.round(oddsState(i).odd * 100) / 100, true);
        saved++;
        if (target && !isWatchTip(tip) && !tip.sameTypeMoved) { try { await postJson(`/api/tips/${tip.id}/telegram`, { target }); sent++; } catch { errs++; } }
      } catch { errs++; }
    }
    showToast(`Uložené: ${saved}${target ? ` · do Telegramu: ${sent}` : ""}${errs ? ` · chyby: ${errs}` : ""}`);
    renderDayTipsView();
  };
}

function fmt1Sk(x) {
  return Number.isFinite(x) ? x.toFixed(1).replace(".", ",") : "–";
}
/** Kurz z políčka („1,85“ aj „1.85“), inak null. */
function parseOddsInput(v) {
  const n = parseFloat(String(v ?? "").trim().replace(",", "."));
  return n > 1 ? n : null;
}

function renderDayTipDetail(r) {
  const back = {
    label: "‹ Späť na tipy dňa",
    onClick: () => {
      ++dayTipsViewId;
      dayTipsDetail = null;
      renderDayTipsView();
      void syncDayTipSaved();
      window.scrollTo(0, 0);
    },
  };
  try {
    renderAnalysis(r, dayTipsPaneEl, {
      back,
      onRecalc: async () => {
        const viewId = ++dayTipsViewId;
        dayTipsPaneEl.innerHTML = skeletonHtml(5);
        try {
          const fresh = await requestAnalysis(r.fixture);
          if (viewId !== dayTipsViewId) return;
          dayTipsDetail = fresh;
          renderDayTipDetail(fresh);
        } catch (err) {
          if (viewId !== dayTipsViewId) return;
          dayTipsPaneEl.innerHTML = `<div class="empty">Analýzu sa nepodarilo vypočítať: ${escapeHtml(err.message)}</div>`;
          dayTipsPaneEl.insertAdjacentHTML("afterbegin", `<button type="button" class="btn ghost sm back-link" data-back2>${back.label}</button>`);
          dayTipsPaneEl.querySelector("[data-back2]").onclick = back.onClick;
        }
      },
    });
  } catch (err) {
    // Tlačidlo späť na zoznam – vždy, aj keby sa detail nepodarilo vykresliť.
    dayTipsPaneEl.innerHTML = `<button type="button" class="btn ghost sm back-link" data-back2>${back.label}</button><div class="empty">Detail sa nepodarilo zobraziť: ${escapeHtml(err.message)}</div>`;
    dayTipsPaneEl.querySelector("[data-back2]").onclick = back.onClick;
  }
}

const dtMonthSel = document.getElementById("dtMonthSel");
const resetDtMonth = () => { dayTipsMonth = ""; if (dtMonthSel) dtMonthSel.value = ""; };
dtRunBtn.addEventListener("click", () => { resetDtMonth(); dayTipsPlayed = false; showDayTips(); });
if (dtAllBtn) dtAllBtn.addEventListener("click", () => { resetDtMonth(); dayTipsPlayed = true; showDayTips(); });
if (dtMonthSel) {
  dtMonthSel.innerHTML = `<option value="">Celý mesiac…</option>` + dtMonthOptions().map((m) => `<option value="${m}">${escapeHtml(monthLabel(m))}</option>`).join("");
  dtMonthSel.addEventListener("change", () => { if (dtMonthSel.value) showDayTipsMonth(dtMonthSel.value); else showDayTips(); });
}

// =====================================================================
// HISTÓRIA TIPOV
// =====================================================================
let currentHistoryTips = [];
let lastStatTips = [];
let showArchivedTips = false;
let tipsFilter = "all";
let tipsLeague = "";
const tipsListEl = document.getElementById("tipsList");
const bankrollStartInput = document.getElementById("bankrollStartInput");
const checkResultsBtn = document.getElementById("checkResultsBtn");

async function openTipsHistory() {
  void renderAutoTips();
  void renderAllMarkets();
  void renderShadowSummary();
  void renderBlendSummary();
  void renderClvSummary();
  if (!currentHistoryTips.length) tipsListEl.innerHTML = skeletonHtml(3);
  try {
    const tips = await fetchJson("/api/tips");
    renderTipsList(tips);
  } catch (err) {
    tipsListEl.innerHTML = `<p class="empty">Tipy sa nepodarilo načítať: ${escapeHtml(err.message)}</p>`;
  }
}

// Bankroll simulátor: rovnaké percento z aktuálneho bankrollu na každý tip (1, 2, 3 alebo 5 %).
let bankrollPct = 2;
// Úspešnosť, zisk a ROI pri vklade 1 jednotka na tip (zisk len z tipov s kurzom).
const CALIBRATION_MIN_TIPS = 20;
const CALIBRATION_GAP = 10;

function marketStats(list) {
  const won = list.filter((t) => t.status === "won").length;
  const withOdds = list.filter((t) => typeof t.odds === "number" && t.odds > 1);
  const profit = withOdds.reduce((sum, t) => sum + (t.status === "won" ? t.odds - 1 : -1), 0);
  const probs = list.filter((t) => typeof t.probability === "number");
  return {
    won,
    total: list.length,
    pct: list.length ? (won / list.length) * 100 : 0,
    expected: probs.length ? probs.reduce((a, t) => a + t.probability, 0) / probs.length : null,
    profit,
    roi: withOdds.length ? (profit / withOdds.length) * 100 : null,
    withOdds: withOdds.length,
  };
}

/**
 * Duplicity (1. 11. 2026): ten istý tip (zápas + trh + tip) uložený viackrát sa ukáže a ráta len raz – rovnako
 * ako na serveri (dedupeTips). Ostáva tip poslaný do Telegramu, potom zverejnený, potom uložený skôr.
 */
let hiddenDuplicates = 0;
function dedupeTips(tips) {
  const rank = (t) => [t.telegramMessages && t.telegramMessages.length ? 0 : 1, t.watchOnly ? 1 : 0, new Date(t.savedAt).getTime() || 0];
  const single = (t) => (t.legs && t.legs.length) || !(Number(t.fixtureId) > 0);
  const key = (t) => `${t.fixtureId}|${t.market}|${t.selection}`;
  const best = new Map();
  for (const t of tips) {
    if (single(t)) continue;
    const cur = best.get(key(t));
    if (!cur) { best.set(key(t), t); continue; }
    const a = rank(t), b = rank(cur);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { if (a[i] < b[i]) best.set(key(t), t); break; }
  }
  return tips.filter((t) => single(t) || best.get(key(t)) === t);
}
function renderTipsList(rawTips) {
  const allTips = dedupeTips(rawTips);
  hiddenDuplicates = rawTips.length - allTips.length;
  currentHistoryTips = allTips;
  // Tipy „len sledovať“ sa nerátajú do štatistík ani sa nezobrazujú.
  // 13. 11. 2026 (Michal): tipy z vyradených súťaží sa v Histórii už nezobrazujú (v databáze ostávajú, nič sa nemaže –
  // po vrátení súťaže do zoznamu sa ukážu a znova rátajú).
  const removedLeagueCount = allTips.filter((t) => !t.watchOnly && t.removedLeague).length;
  const tips = allTips.filter((t) => !t.watchOnly && !t.removedLeague && !isHiddenMarketTip(t));
  // Tipy na trhy, ktoré appka už neponúka, ostávajú v zozname, ale nerátajú sa do štatistík.
  // Tipy z vyradených súťaží (2. 11. 2026) ostávajú v zozname so značkou, ale nerátajú sa do štatistík.
  const statTips = tips.filter((t) => !isExcludedMarketTip(t) && !t.removedLeague);
  lastStatTips = statTips;
  renderTipsKpis(statTips);
  renderOverrideLine(statTips);
  renderMarketBreakdown(statTips);
  renderBankrollSimulation(statTips);
  renderCalibrationReport(statTips);
  renderValueReport(statTips);
  renderLeagueReport(statTips);
  renderOnePerMatch(statTips);
  const watchTips = allTips.filter((t) => t.watchOnly && !isHiddenMarketTip(t) && !(t.legs && t.legs.length));
  renderWatchBand(watchTips.filter(isWatchBandTip));
  renderWatchReport(watchTips.filter((t) => !isWatchBandTip(t)));
  void renderWatchOverview(watchTips, statTips);
  renderTipRows(tips);
  renderEv10(statTips);
  renderConf72(statTips);
  renderFoldSums(statTips, watchTips);
  renderTipsCountNote(tips, statTips, removedLeagueCount);
}

/**
 * 13. 11. 2026 (Michal: „v histórii je 100 tipov, na webe v štatistikách len 92“): vysvetlenie rozdielu.
 * Web ráta len vyhodnotené tipy (výhra / prehra) bez vyradených súťaží a trhov; čakajúce a vrátené nie.
 */
function renderTipsCountNote(tips, statTips, removedLeagueCount = 0) {
  const el = document.getElementById("tipsCountNote");
  if (!el) return;
  const onWeb = statTips.filter((t) => t.status === "won" || t.status === "lost").length;
  const parts = [];
  const add = (n, one, few, many) => { if (n) parts.push(plural(n, one, few, many)); };
  add(statTips.filter((t) => t.status === "pending").length, "čaká na výsledok", "čakajú na výsledok", "čaká na výsledok");
  add(statTips.filter((t) => t.status === "void").length, "vrátený (0 j.)", "vrátené (0 j.)", "vrátených (0 j.)");
  add(tips.filter((t) => !t.removedLeague && isExcludedMarketTip(t) && !failsRules1215(t)).length, "na zrušený trh alebo plusový handicap gólov", "na zrušené trhy alebo plusový handicap gólov", "na zrušené trhy alebo plusový handicap gólov");
  add(tips.filter((t) => !t.removedLeague && failsRules1215(t) && !isExcludedMarketTip({ ...t, probability: undefined })).length, "s dôverou pod 60 %", "s dôverou pod 60 %", "s dôverou pod 60 %");
  el.textContent =
    `V histórii ${plural(tips.length, "tip", "tipy", "tipov")} (bez sledovaných) · na webe v štatistikách ${onWeb} – rátajú sa len vyhodnotené (výhra / prehra).` +
    (parts.length ? ` Rozdiel: ${parts.join(", ")}.` : "") +
    (removedLeagueCount ? ` Tipy z vyradených súťaží (${removedLeagueCount}) sa nezobrazujú ani nerátajú.` : "") +
    "";
  // Ten istý zápas a ten istý trh s iným tipom (napr. Nad 2,5 aj Nad 3,5) – na kontrolu.
  const byKey = new Map();
  for (const t of statTips) {
    if ((t.legs && t.legs.length) || !(Number(t.fixtureId) > 0)) continue;
    const k = `${t.fixtureId}|${t.market}`;
    byKey.set(k, [...(byKey.get(k) || []), t]);
  }
  const same = [...byKey.values()].filter((l) => l.length > 1);
  if (same.length) {
    el.textContent += ` Pozor – rovnaký zápas aj trh viackrát: ${same
      .map((l) => `${translateTeamName(l[0].homeTeam)} – ${translateTeamName(l[0].awayTeam)} (${l[0].market}: ${l.map((t) => translateNamesInText(t.selection, t.homeTeam, t.awayTeam)).join(" / ")})`)
      .join("; ")}.`;
  }
}

/** Krátke čísla na kolónkach v Štatistikách a Sledovaných (1. 11. 2026). */
function renderFoldSums(statTips, watchTips) {
  const decided = statTips.filter((t) => t.status === "won" || t.status === "lost");
  const sum = (list) => {
    const d = list.filter((t) => t.status === "won" || t.status === "lost");
    const st = marketStats(d);
    return d.length ? `${st.won} z ${d.length} vyšlo${st.withOdds ? ` · ${signed(st.profit, 1)}${NB}j.` : ""}` : list.length ? `${list.length} ${list.length === 1 ? "čaká" : "čakajú"}` : "zatiaľ nič";
  };
  const markets = new Set(decided.map((t) => t.market)).size;
  const leagues = new Set(decided.map((t) => t.leagueName).filter(Boolean)).size;
  const st = marketStats(decided);
  setFoldSum("trhy", decided.length ? `${markets} ${markets === 1 ? "trh" : markets < 5 ? "trhy" : "trhov"} · ${sum(statTips)}` : null);
  setFoldSum("ligy", decided.length ? `${leagues} ${leagues === 1 ? "súťaž" : leagues < 5 ? "súťaže" : "súťaží"}` : null);
  setFoldSum("kalib", decided.length && st.expected != null ? `model ${fmtNum(st.expected, 0)}${NB}% · vyšlo ${fmtNum(st.pct, 0)}${NB}%` : null);
  const band = watchTips.filter(isWatchBandTip), rest = watchTips.filter((t) => !isWatchBandTip(t));
  setFoldSum("pasmo", band.length ? sum(band) : null);
  setFoldSum("zoznam", rest.length ? `${rest.length} ${rest.length === 1 ? "tip" : rest.length < 5 ? "tipy" : "tipov"} · ${sum(rest)}` : null);
}
function setFoldSum(key, text) {
  const el = document.querySelector(`[data-fold-sum="${key}"]`);
  if (!el) return;
  if (!el.dataset.base) el.dataset.base = el.textContent;
  el.textContent = text || el.dataset.base;
  el.classList.toggle("has-num", !!text);
}
/** Kolónky (1. 11. 2026, Michal: „História tipov je neprehľadná“): klik otvorí len danú časť, ostatné sa zatvoria. */
function openFold(key, scroll) {
  const tile = document.querySelector(`.fold-tile[data-fold="${key}"]`);
  if (!tile) return;
  const grid = tile.closest(".fold-grid"), group = grid.dataset.foldGroup, pane = grid.parentElement;
  const isOpen = tile.getAttribute("aria-expanded") === "true";
  grid.querySelectorAll(".fold-tile").forEach((b) => b.setAttribute("aria-expanded", String(!isOpen && b === tile)));
  pane.querySelectorAll(".fold-sec").forEach((sec) => (sec.hidden = isOpen || sec.dataset.foldSec !== key));
  try { localStorage.setItem("fold-" + group, isOpen ? "" : key); } catch { /* bez úložiska sa nepamätá */ }
  if (!isOpen && scroll) pane.querySelector(`[data-fold-sec="${key}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}
document.querySelectorAll(".fold-grid").forEach((grid) => {
  grid.addEventListener("click", (e) => { const b = e.target.closest(".fold-tile"); if (b) openFold(b.dataset.fold, true); });
  try { const k = localStorage.getItem("fold-" + grid.dataset.foldGroup); if (k) openFold(k, false); } catch { /* nič */ }
});
document.getElementById("viewHistoria")?.addEventListener("click", (e) => {
  const c = e.target.closest("[data-fold-close]");
  if (!c) return;
  const key = c.closest(".fold-sec")?.dataset.foldSec;
  if (key) { openFold(key, false); c.closest(".hist-pane")?.querySelector(".fold-grid")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
});

function renderTipsKpis(statTips) {
  const won = statTips.filter((t) => t.status === "won").length;
  const lost = statTips.filter((t) => t.status === "lost").length;
  const pending = statTips.filter((t) => t.status === "pending").length;
  const decided = won + lost;
  const decidedTips = statTips.filter((t) => t.status === "won" || t.status === "lost");
  const st = marketStats(decidedTips);
  const now = new Date();
  const monthTips = decidedTips.filter((t) => {
    const d = new Date(t.matchDate);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const ms = marketStats(monthTips);
  const cls = (v) => (v > 0 ? "g" : v < 0 ? "l" : "");
  document.getElementById("tipsKpis").innerHTML = `
    <div class="kpi"><small>Tipov</small><b>${statTips.length}</b><span>${pending ? `${pending} ${pending === 1 ? "čaká" : "čakajú"}` : "nič nečaká"}</span></div>
    <div class="kpi"><small>Vyšlo</small><b>${decided ? `${Math.round((won / decided) * 100)}${NB}%` : "–"}</b><span>${won} z ${decided}</span></div>
    <div class="kpi"><small>Zisk</small><b class="${cls(st.profit)}">${st.withOdds ? `${signed(st.profit, 1)}${NB}j.` : "–"}</b><span>1 jednotka na tip</span></div>
    <div class="kpi"><small>${MONTH_NAMES[now.getMonth()]}</small><b class="${cls(ms.profit)}">${ms.withOdds ? `${signed(ms.profit, 1)}${NB}j.` : "–"}</b><span>${ms.won} z ${ms.total} vyšlo</span></div>`;
}

// História tipov (29. 10. 2026): karty Tipy / Štatistiky / Sledované / Ďalšie akcie, posledná zvolená sa pamätá.
function showHistTab(tab) {
  if (!document.querySelector(`#histTabs [data-ht="${tab}"]`)) tab = "tipy";
  document.querySelectorAll("#histTabs [data-ht]").forEach((b) => b.classList.toggle("on", b.dataset.ht === tab));
  document.querySelectorAll("#viewHistoria .hist-pane").forEach((p) => (p.hidden = p.dataset.hp !== tab));
  try { localStorage.setItem("histTab", tab); } catch { /* bez úložiska sa nepamätá */ }
}
document.getElementById("histTabs")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ht]");
  if (b) showHistTab(b.dataset.ht);
});
try { showHistTab(localStorage.getItem("histTab") || "tipy"); } catch { showHistTab("tipy"); }

/** Prehľad tipov „mimo filtra“ – či sa oplatí prekonávať kontrolu kurzu. */
function renderOverrideLine(tips) {
  const el = document.getElementById("overrideLine");
  const ov = tips.filter(isOverrideTip);
  if (!ov.length) { el.innerHTML = ""; return; }
  const decided = ov.filter((t) => t.status === "won" || t.status === "lost");
  const won = decided.filter((t) => t.status === "won").length;
  const withOdds = decided.filter((t) => typeof t.odds === "number" && t.odds > 1);
  const profit = withOdds.reduce((sum, t) => sum + (t.status === "won" ? t.odds - 1 : -1), 0);
  el.innerHTML = `<span title="Tipy vyradené kontrolou kurzu, ktoré si pridal ručne">⚠️ Mimo filtra: <b>${won} z ${decided.length}</b>${
    withOdds.length > 0 ? ` · zisk <b>${signed(profit, 1)}${NB}j.</b>` : ""
  }${ov.length > decided.length ? ` · čaká ${ov.length - decided.length}` : ""}</span>`;
}

function marketBreakdownRow(label, st, bold) {
  let calib = "";
  if (st.expected != null) {
    const gap = st.pct - st.expected;
    if (st.total < CALIBRATION_MIN_TIPS) calib = `model čakal ${st.expected.toFixed(0)}${NB}%`;
    else if (gap <= -CALIBRATION_GAP) calib = `⚠️ model čakal ${st.expected.toFixed(0)}${NB}% – preceňuje`;
    else if (gap >= CALIBRATION_GAP) calib = `model čakal ${st.expected.toFixed(0)}${NB}% – podceňuje`;
    else calib = `model čakal ${st.expected.toFixed(0)}${NB}% ✓`;
  }
  const cls = st.profit > 0 ? "g" : st.profit < 0 ? "l" : "";
  const money = st.withOdds ? ` · zisk <b class="${cls}">${signed(st.profit, 1)}${NB}j.</b> · ROI <b class="${cls}">${signed(st.roi, 0)}${NB}%</b>` : "";
  return `
    <div class="mb-row${bold ? " total" : ""}">
      <div class="mb-top"><span class="mb-name">${escapeHtml(label)}</span><span class="mb-num">${st.won}/${st.total} · <b>${st.pct.toFixed(0)}${NB}%</b>${money}</span></div>
      <div class="bar mb-bar">
        <i style="width:${st.pct.toFixed(1)}%"></i>
        ${st.expected != null ? `<span class="mark" title="Model čakal ${st.expected.toFixed(0)} %" style="left:${clampPercent(st.expected)}%"></span>` : ""}
      </div>
      ${calib ? `<div class="faint small">${calib}</div>` : ""}
    </div>`;
}

function renderMarketBreakdown(tips) {
  const el = document.getElementById("marketBreakdown");
  const decidedTips = tips.filter((t) => t.status === "won" || t.status === "lost");
  if (!decidedTips.length) {
    el.innerHTML = `<p class="empty">Zatiaľ nie sú vyhodnotené žiadne tipy.</p>`;
    return;
  }
  const byMarket = {};
  for (const t of decidedTips) (byMarket[t.market] ??= []).push(t);
  const rows = Object.entries(byMarket)
    .map(([market, list]) => [market, marketStats(list)])
    .sort((a, b) => b[1].total - a[1].total);
  el.innerHTML = `
    <p class="faint small mb-intro">Zlatá čiarka = koľko model čakal. Hodnotenie modelu (preceňuje / podceňuje) sa ukáže od ${CALIBRATION_MIN_TIPS} tipov v trhu.</p>
    ${marketBreakdownRow("Spolu", marketStats(decidedTips), true)}
    ${rows.map(([market, st]) => marketBreakdownRow(market, st, false)).join("")}`;
}

function renderBankrollSimulation(tips) {
  const el = document.getElementById("bankrollResult");
  if (!el) return; // 3. 11. 2026: bankroll simulátor odstránený z appky (Michal)
  const resolved = tips
    .filter((t) => t.status === "won" || t.status === "lost")
    .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());
  if (!resolved.length) {
    el.innerHTML = `<p class="faint small">Zatiaľ nemáš žiadne vyhodnotené tipy na simuláciu.</p>`;
    return;
  }
  const startingBankroll = parseFloat(bankrollStartInput.value) || 1000;
  let bankroll = startingBankroll;
  const history = [bankroll];
  for (const t of resolved) {
    const stake = bankroll * (bankrollPct / 100);
    // Skutočný kurz, ak bol pri tipe uložený – inak „fér“ kurz z pravdepodobnosti modelu.
    const odds = typeof t.odds === "number" && t.odds > 1 ? t.odds : 100 / t.probability;
    bankroll += t.status === "won" ? stake * (odds - 1) : -stake;
    history.push(bankroll);
  }
  const totalReturn = ((bankroll - startingBankroll) / startingBankroll) * 100;
  const maxVal = Math.max(...history), minVal = Math.min(...history);
  const range = maxVal - minVal || 1;
  el.innerHTML = `
    <div class="kv-grid">
      <div><small>Použitých tipov</small><b>${resolved.length}</b></div>
      <div><small>Prvý vklad</small><b>${fmtNum(startingBankroll * bankrollPct / 100, startingBankroll * bankrollPct % 100 ? 2 : 0)}${NB}€</b></div>
      <div><small>Konečný bankroll</small><b>${bankroll.toFixed(0)}${NB}€</b></div>
      <div><small>Celková zmena</small><b class="${totalReturn >= 0 ? "g" : "l"}">${signed(totalReturn, 1)}${NB}%</b></div>
    </div>
    <div class="bankroll-chart">${history
      .map((v) => `<div style="height:${(10 + ((v - minVal) / range) * 90).toFixed(1)}%" title="${v.toFixed(0)} €"></div>`)
      .join("")}</div>`;
}

// Kalibračný report (20. 10. 2026): úzke pásma po 2,5 bodu v rozsahu 65 – 82,5 %, aby bolo
// vidno, či vyššia dôvera modelu naozaj vychádza častejšie (alebo model preceňuje).
const CALIBRATION_FROM = 65;
const CALIBRATION_TO = 82.5;
// =====================================================================
// VŠETKY ZÁPASY – AUTOMATICKY (29. 10. 2026, Michal: „ako na začiatku, keď sa vyhodnocovalo veľa zápasov denne“)
// Server sám prejde každý zápas asi hodinu pred výkopom a zapíše všetky tipy, ktoré by model odporučil.
// Klientom nejdú, nie sú na webe a nerátajú sa do štatistík – vidí ich len Michal tu.
// =====================================================================
let autoData = null;
/** Automatické tipy, ktoré už sú v Histórii tipov (id aj „zápas|trh|tip“). */
let autoSavedKeys = new Set();
/**
 * Už uložené tipy (31. 10. 2026, Michal): ten istý tip sa nedá uložiť dvakrát. Načíta uložené tipy
 * a vráti množinu „zápas|trh|tip“ (zároveň ich pridá do autoSavedKeys).
 */
async function loadSavedTipKeys() {
  const tips = await fetchJson("/api/tips");
  const keys = new Set();
  for (const t of Array.isArray(tips) ? tips : []) {
    if (t.legs && t.legs.length) continue;
    if (t.autoWatch) continue; // 22. 11. 2026: automaticky uložený len do sledovaných – Michal ho môže uložiť klientom
    keys.add(`${t.fixtureId}|${t.market}|${t.selection}`);
    if (t.autoId) autoSavedKeys.add(t.autoId);
  }
  for (const k of keys) autoSavedKeys.add(k);
  return keys;
}
const tipKey = (r, bet) => `${r.fixture.fixtureId}|${bet.market}|${bet.selection}`;
/** Tipy dňa: označí už uložené tipy ako „✓ Uložené“ (aj po obnovení stránky). */
async function syncDayTipSaved() {
  if (!dayTips || !dayTips.items || !dayTips.items.length) return;
  try {
    const keys = await loadSavedTipKeys();
    let changed = false;
    dayTips.items.forEach(({ r, bet }, i) => { if (!dayTipSaved.has(i) && keys.has(tipKey(r, bet))) { dayTipSaved.add(i); changed = true; } });
    if (changed && currentView === "tipy" && !dayTipsDetail) renderDayTipsView();
  } catch { /* bez spojenia ostane, ako je – server aj tak druhé uloženie odmietne */ }
}
const autoInHistory = (t) => autoSavedKeys.has(t.id) || autoSavedKeys.has(`${t.fixtureId}|${t.market}|${t.selection}`);
let autoStrictOnly = false;
// Filter súťaže (30. 10. 2026, Michal): „nech to nie je všetko na jednu kopu, každá liga zvlášť“.
let autoLeague = "";
async function renderAutoTips() {
  const el = document.getElementById("autoResult");
  if (!el) return;
  try {
    const [data, tips] = await Promise.all([fetchJson("/api/auto-tips"), fetchJson("/api/tips").catch(() => null)]);
    autoData = data;
    if (Array.isArray(tips)) autoSavedKeys = new Set(tips.flatMap((t) => [t.autoId, `${t.fixtureId}|${t.market}|${t.selection}`].filter(Boolean)));
  } catch (err) {
    el.innerHTML = `<p class="empty">Nepodarilo sa načítať: ${escapeHtml(err.message)}</p>`;
    return;
  }
  drawAutoTips();
}
function autoStats(list) {
  const settled = list.filter((t) => t.status === "won" || t.status === "lost");
  const won = settled.filter((t) => t.status === "won").length;
  const withOdds = settled.filter((t) => typeof t.odds === "number" && t.odds > 1);
  const profit = withOdds.reduce((a, t) => a + (t.status === "won" ? t.odds - 1 : -1), 0);
  return {
    total: list.length,
    settled: settled.length,
    won,
    pct: settled.length ? (won / settled.length) * 100 : null,
    model: settled.length ? settled.reduce((a, t) => a + Number(t.probability || 0), 0) / settled.length : null,
    profit,
    withOdds: withOdds.length,
    pending: list.filter((t) => t.status === "pending").length,
  };
}
function drawAutoTips() {
  const el = document.getElementById("autoResult");
  if (!el || !autoData) return;
  const allFixtures = autoData.fixtures || [];
  const allList = (autoData.entries || []).filter((t) => !isHiddenMarketTip(t) && !isDroppedOffer(t) && (!autoStrictOnly || !t.strictFail));
  const leagueSk = (name) => translateLeagueName(name || "Iná súťaž");
  // Súťaže podľa počtu tipov; vybraná súťaž zúži všetko nižšie (KPI, trhy, dni).
  const leagueCount = new Map();
  for (const t of allList) leagueCount.set(leagueSk(t.league), (leagueCount.get(leagueSk(t.league)) || 0) + 1);
  for (const f of allFixtures) if (f.league && !leagueCount.has(leagueSk(f.league))) leagueCount.set(leagueSk(f.league), 0);
  if (autoLeague && !leagueCount.has(autoLeague)) autoLeague = "";
  const list = autoLeague ? allList.filter((t) => leagueSk(t.league) === autoLeague) : allList;
  const fixtures = autoLeague ? allFixtures.filter((f) => f.league && leagueSk(f.league) === autoLeague) : allFixtures;
  const cls = (v) => (v > 0 ? "g" : v < 0 ? "l" : "");
  if (!allFixtures.length) {
    el.innerHTML = `<p class="faint small">Zatiaľ nič. Server prejde každý zápas zo všetkých súťaží sám, asi hodinu pred výkopom (keď už bývajú zostavy). Prvé tipy sa tu ukážu pri najbližších zápasoch, vyhodnotia sa samy po skončení zápasu.</p>`;
    return;
  }
  const st = autoStats(list);
  setFoldSum("auto", `${st.total} ${st.total === 1 ? "tip" : st.total < 5 ? "tipy" : "tipov"}${st.settled ? ` · ${st.won} z ${st.settled} vyšlo` : ""}${st.withOdds ? ` · ${signed(st.profit, 1)}${NB}j.` : ""}`);
  const dayOf = (d) => isoDay(new Date(d));
  const today = localToday();
  const first = fixtures.reduce((m, f) => (!m || f.matchDate < m ? f.matchDate : m), "") || allFixtures.reduce((m, f) => (!m || f.matchDate < m ? f.matchDate : m), "");
  const todayFx = fixtures.filter((f) => dayOf(f.matchDate) === today).length;
  const todayTips = list.filter((t) => dayOf(t.matchDate) === today).length;
  const kpis = `<div class="kpis">
    <div class="kpi"><small>Prejdené zápasy</small><b>${fixtures.length}</b><span>od ${escapeHtml(shortDate(new Date(first)))}</span></div>
    <div class="kpi"><small>Tipov</small><b>${st.total}</b><span>${st.pending ? `${st.pending} ${st.pending === 1 ? "čaká" : "čakajú"}` : "nič nečaká"}</span></div>
    <div class="kpi"><small>Vyšlo</small><b>${st.pct != null ? `${fmtNum(st.pct, 0)}${NB}%` : "–"}</b><span>${st.won} z ${st.settled}${st.model != null ? ` · model ${fmtNum(st.model, 0)}${NB}%` : ""}</span></div>
    <div class="kpi"><small>Zisk</small><b class="${cls(st.profit)}">${st.withOdds ? `${signed(st.profit, 1)}${NB}j.` : "–"}</b><span>1 jednotka na tip</span></div>
    <div class="kpi"><small>Dnes</small><b>${todayTips}</b><span>${plural(todayFx, "zápas", "zápasy", "zápasov")} prejdených</span></div>
  </div>`;
  const filter = `<div class="chips" style="margin:14px 0 4px">
    <button type="button" class="chip${autoStrictOnly ? "" : " on"}" data-auto-strict="0">Všetky tipy modelu</button>
    <button type="button" class="chip${autoStrictOnly ? " on" : ""}" data-auto-strict="1">Len tie, čo prejdú aj 60 / 40</button>
  </div>
  <div class="auto-leagues">
    <select class="lg-select" id="autoLeagueSel" aria-label="Súťaž"><option value="">Všetky súťaže · ${allList.length}</option>${leagueOptionsHtml(leagueCount, autoLeague)}</select>
    ${autoLeague ? `<button type="button" class="btn ghost sm" data-auto-league="">× Zrušiť výber</button>` : ""}
  </div>`;
  const row = (label, s) =>
    `<td class="num">${s.total}</td><td class="num">${s.settled ? `${s.won} z ${s.settled} (${fmtNum(s.pct, 0)}${NB}%)` : "–"}</td><td class="num">${s.model != null ? `${fmtNum(s.model, 0)}${NB}%` : "–"}</td><td class="num ${cls(s.profit)}">${s.withOdds ? `${signed(s.profit, 1)}${NB}j.` : "–"}</td>`;
  const byMarket = new Map();
  for (const t of list) byMarket.set(t.market, [...(byMarket.get(t.market) || []), t]);
  const marketRows = [...byMarket.entries()]
    .map(([m, l]) => [m, autoStats(l)])
    .sort((a, b) => b[1].total - a[1].total)
    .map(([m, s]) => `<tr><td>${escapeHtml(m)}</td>${row(m, s)}</tr>`)
    .join("");
  // Podľa súťaží: každá liga zvlášť, klik na riadok zobrazí len ju.
  const byLeague = new Map();
  for (const t of allList) byLeague.set(leagueSk(t.league), [...(byLeague.get(leagueSk(t.league)) || []), t]);
  const leagueRows = groupByLeague([...byLeague.entries()].map(([lg, l]) => [lg, autoStats(l)]), (x) => x[0])
    .map((g) => {
      const gs = autoStats(g.items.flatMap(([lg]) => byLeague.get(lg)));
      return `<tr class="auto-lg-head"><td>${escapeHtml(g.title)}</td>${row(g.title, gs)}</tr>` +
        g.items.map(([lg, s]) => `<tr class="auto-lg-row${autoLeague === lg ? " on" : ""}" data-auto-league="${escapeHtml(lg)}"><td>${escapeHtml(lg)}</td>${row(lg, s)}</tr>`).join("");
    })
    .join("");
  const leagueTable = autoLeague ? "" : `<h4 class="ct">Podľa súťaží</h4><div class="table-wrap"><table class="bt-table"><thead><tr><th>Súťaž</th><th class="num">Tipov</th><th class="num">Vyšlo</th><th class="num">Model</th><th class="num">Zisk</th></tr></thead><tbody>${leagueRows}</tbody></table></div><p class="faint small">Ťukni na súťaž a uvidíš len jej zápasy a tipy.</p>`;
  const marketTable = `<h4 class="ct">Podľa trhov${autoLeague ? ` – ${escapeHtml(autoLeague)}` : ""}</h4><div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Tipov</th><th class="num">Vyšlo</th><th class="num">Model</th><th class="num">Zisk</th></tr></thead><tbody>${marketRows}</tbody></table></div>`;
  // Po dňoch (posledných 30 dní): riadok dňa, po kliknutí všetky jeho tipy.
  const fxByDay = new Map();
  for (const f of fixtures) fxByDay.set(dayOf(f.matchDate), (fxByDay.get(dayOf(f.matchDate)) || 0) + 1);
  const tipsByDay = new Map();
  for (const t of list) tipsByDay.set(dayOf(t.matchDate), [...(tipsByDay.get(dayOf(t.matchDate)) || []), t]);
  const res = { won: `<b class="g">vyšiel</b>`, lost: `<b class="l">nevyšiel</b>`, void: "vrátený", pending: `<span class="faint">čaká</span>` };
  const days = [...fxByDay.keys()].sort().reverse().slice(0, 30);
  const dayHtml = days
    .map((day) => {
      const tips = (tipsByDay.get(day) || []).sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());
      const s = autoStats(tips);
      // V rámci dňa každá súťaž zvlášť (s vlastným súčtom), v poradí súťaží.
      const dayLeagues = new Map();
      for (const t of tips) dayLeagues.set(leagueSk(t.league), [...(dayLeagues.get(leagueSk(t.league)) || []), t]);
      const tipRow = (t) => `<tr><td style="white-space:nowrap">${escapeHtml(timeHm(new Date(t.matchDate)))}</td><td>${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}<br><span class="faint">${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}${t.strictFail ? " · neprejde 60 / 40" : ""}</span></td><td class="num">${probTxt(t.probability)}${NB}%</td><td class="num">${typeof t.odds === "number" ? fmtOdds(t.odds) : "–"}</td><td>${res[t.status] || escapeHtml(t.status)}</td><td class="num">${autoInHistory(t) ? `<span class="faint small" title="Tip už je v Histórii tipov">✓ v histórii</span>` : !autoTipAddable(t) ? "" : `<button type="button" class="btn ghost sm" data-auto-add="${escapeHtml(t.id)}" title="Pridať tento tip do Histórie tipov (aj keď sa zápas už hrá alebo je po zápase)">+ Pridať</button>`}</td></tr>`;
      const rows = [...dayLeagues.entries()]
        .sort(byLeagueOrder((x) => x[0]))
        .map(([lg, l]) => {
          const ls = autoStats(l);
          const head = autoLeague ? "" : `<tr class="auto-lg-head"><td colspan="6"><b>${escapeHtml(lg)}</b><span>${plural(l.length, "tip", "tipy", "tipov")}${ls.settled ? ` · vyšlo ${ls.won} z ${ls.settled}` : ""}${ls.withOdds && ls.settled ? ` · <b class="${cls(ls.profit)}">${signed(ls.profit, 1)}${NB}j.</b>` : ""}</span></td></tr>`;
          return head + l.map(tipRow).join("");
        })
        .join("");
      return `<details class="auto-day"${day === today ? " open" : ""}>
        <summary><span class="auto-d">${escapeHtml(dayKeyLabel(day))}</span><span>${plural(fxByDay.get(day) || 0, "zápas", "zápasy", "zápasov")} · ${plural(tips.length, "tip", "tipy", "tipov")}</span><span>${s.settled ? `vyšlo ${s.won} z ${s.settled}` : s.pending ? `čaká ${s.pending}` : ""}</span><span class="${cls(s.profit)}">${s.withOdds ? `${signed(s.profit, 1)}${NB}j.` : ""}</span></summary>
        ${tips.length ? `<div class="table-wrap"><table class="bt-table"><thead><tr><th>Čas</th><th>Zápas a tip</th><th class="num">Dôvera</th><th class="num">Kurz</th><th>Výsledok</th><th class="num">História</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="faint small">Model v týchto zápasoch nenašiel tip, ktorý by odporučil.</p>`}
      </details>`;
    })
    .join("");
  el.innerHTML =
    kpis +
    filter +
    (allList.length ? leagueTable : "") +
    (list.length ? marketTable : "") +
    `<h4 class="ct">Po dňoch</h4>${dayHtml}` +
    `<p class="faint small">Server každý zápas zo všetkých súťaží prejde sám, asi hodinu pred výkopom, a zapíše všetky tipy, ktoré by model odporučil (pásmo ${WATCH_BELOW_LABEL} – 80${NB}%, hodnota +5 až +25${NB}%, kurz aspoň 1,50, najviac 1 tip z typu). Kurz je zo stávkoviek v tom čase. Klientom nejdú, nie sú na webe a nerátajú sa do úspešnosti – sú len pre teba, aby si videl, ako model funguje na veľkom množstve zápasov.</p>` +
    `<p class="faint small">Zabudol si tip uložiť? Ťukni na „+ Pridať“ – tip pôjde do Histórie tipov ako ostatné, aj keď sa zápas už hrá alebo je po zápase. Berie sa dôvera a kurz, ktoré server zapísal pred výkopom, a platia rovnaké pravidlá (${WATCH_BELOW_LABEL} – 80${NB}%, kurz aspoň ${MIN_ODDS.toFixed(2).replace(".", ",")}) – čo by klientom nešlo, pôjde do sledovaných. Tip pridaný po výkope má značku „⏱ doplnené po výkope“ a do Telegramu sa neposiela. Po spustení predaja sa takéto tipy na webe nerátajú.</p>`;
  el.querySelectorAll("[data-auto-league]").forEach((b) => {
    b.onclick = () => {
      autoLeague = b.dataset.autoLeague;
      drawAutoTips();
    };
  });
  const sel = el.querySelector("#autoLeagueSel");
  if (sel) sel.onchange = () => { autoLeague = sel.value; drawAutoTips(); };
  el.querySelectorAll("[data-auto-add]").forEach((b) => {
    b.onclick = async () => {
      const t = (autoData.entries || []).find((x) => x.id === b.dataset.autoAdd);
      if (!t) return;
      b.disabled = true;
      if (!(await addAutoTip(t))) { b.disabled = false; return; }
      drawAutoTips();
      try { renderTipsList(await fetchJson("/api/tips")); } catch { /* história sa obnoví pri ďalšom otvorení */ }
    };
  });
  el.querySelectorAll("[data-auto-strict]").forEach((b) => {
    b.onclick = () => {
      autoStrictOnly = b.dataset.autoStrict === "1";
      drawAutoTips();
    };
  });
}

const CALIBRATION_STEP = 2.5;
/**
 * Skúšobné pásmo 65 – 69 % (28. 10. 2026, Michal): tipy tesne pod pásmom pre klientov majú v Histórii tipov
 * vlastnú skupinu. Patria sem aj staršie sledované tipy 65 – 67 % z modelu (skúška 21. – 24. 10. 2026).
 */
const WATCH_BAND_FROM = 65;
const isWatchBandTip = (t) =>
  !!t.watchBand ||
  (!t.manualEntry && !t.bookLine && !t.softConflict && !t.strictFail && !t.retroStrict && typeof t.probability === "number" && t.probability >= WATCH_BAND_FROM && t.probability < clientMinProb(t.market));
function renderWatchBand(list) {
  const el = document.getElementById("watchBandResult");
  if (!el) return;
  el.innerHTML =
    watchListHtml(list, `Zatiaľ žiadne. Tipy 65 – 69${NB}% sa ukážu v Tipoch dňa v skupine „Pásmo 65 – 69${NB}%“ – keď ich uložíš s kurzom, pribudnú sem.`) +
    `<p class="faint small">Klientom nejdú, nie sú na webe a nerátajú sa do úspešnosti – len sa vyhodnocujú. (Skúška 12. 11. 2026: tipy pásma, ktoré prešli aj 60 / 40, vyšli 22 zo 40, −4,1 j. – vrátené späť.)</p>`;
}
/** Sledované tipy: tipy „len sledovať“ (pásmo 65 – 67 % má od 28. 10. 2026 vlastnú skupinu – renderWatchBand). */
function renderWatchReport(list) {
  const el = document.getElementById("watchResult");
  if (!el) return;
  if (!list.length) {
    el.innerHTML = `<p class="faint small">Zatiaľ žiadne. Sem patria tipy označené „Len sledovať“.</p>`;
    return;
  }
  // Michal 27. 10. 2026: tipy, ktoré neprejdú ani pri 60 / 40, sú v samostatnej tabuľke (nič sa nemaže).
  const fails60 = (t) => t.strictFail || t.retroStrict || (retroStrictProbability(t) != null && typeof t.odds === "number" && t.odds > 1 && !strictCheck({ strictProbability: retroStrictProbability(t) }, t.odds).pass);
  const other = list.filter((t) => !fails60(t));
  const failed = list.filter(fails60);
  el.innerHTML =
    watchListHtml(other, "Zatiaľ žiadne.") +
    (failed.length ? `<h4 class="ct">Neprešli ani pri 60 / 40</h4><p class="muted small">Tipy, ktoré neprejdú ani prísnejšou kontrolou (60 % model / 40 % stávkovky). Neposielajú sa a nie sú na webe – vyhodnocujú sa len kvôli kontrole pravidla 1. 12.</p>${watchListHtml(failed, "")}` : "") +
    `<p class="faint small">Tieto tipy sa vyhodnocujú, ale neposielajú sa členom, nie sú na webe a nerátajú sa do úspešnosti. Keď budú mať aspoň 30 vyhodnotených tipov v zisku, oplatí sa ich začať posielať.</p>`;
}
function watchListHtml(list, empty) {
  if (!list.length) return empty ? `<p class="faint small">${empty}</p>` : "";
  const resolved = list.filter((t) => t.status === "won" || t.status === "lost");
  const won = resolved.filter((t) => t.status === "won").length;
  const withOdds = resolved.filter((t) => typeof t.odds === "number" && t.odds > 1);
  const profit = withOdds.reduce((a, t) => a + (t.status === "won" ? t.odds - 1 : -1), 0);
  const avgProb = resolved.length ? resolved.reduce((a, t) => a + Number(t.probability || 0), 0) / resolved.length : null;
  const pending = list.filter((t) => t.status === "pending").length;
  const res = { won: `<b class="g">vyšiel</b>`, lost: `<b class="l">nevyšiel</b>`, void: "vrátený", pending: `<span class="faint">čaká</span>` };
  const rows = [...list]
    .sort((a, b) => new Date(b.matchDate).getTime() - new Date(a.matchDate).getTime())
    .slice(0, 40)
    .map((t) => `<tr><td style="white-space:nowrap">${escapeHtml(new Date(t.matchDate).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }))}</td><td>${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}<br><span class="faint">${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}</span></td><td class="num">${probTxt(t.probability)}${NB}%</td><td class="num">${typeof t.odds === "number" ? fmtOdds(t.odds) : "–"}</td><td>${res[t.status] || t.status}</td><td><button type="button" class="ib" data-watch-edit="${escapeHtml(t.id)}" title="Upraviť kurz alebo výsledok" aria-label="Upraviť kurz alebo výsledok">${ICON.edit}</button> <button type="button" class="ib danger" data-watch-del="${escapeHtml(t.id)}" title="Odstrániť tip" aria-label="Odstrániť tip">${ICON.trash}</button></td></tr>`)
    .join("");
  return `<p class="small">${resolved.length
      ? `<b>Vyšlo ${won} z ${resolved.length}</b> (${fmtNum((won / resolved.length) * 100, 0)}${NB}%, model sľuboval ${fmtNum(avgProb, 0)}${NB}%)${withOdds.length ? `, zisk <b class="${profit >= 0 ? "g" : "l"}">${signed(profit, 1)}${NB}j.</b>` : "."}`
      : "Zatiaľ žiadny vyhodnotený."}${pending ? ` Čaká: ${pending}.` : ""}</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Deň</th><th>Zápas a tip</th><th class="num">Dôvera</th><th class="num">Kurz</th><th>Výsledok</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

// Sledované tipy – úspešnosť (25. 10. 2026): jedna interná tabuľka pre všetko, čo sa vyhodnocuje
// potichu (sledované tipy podľa druhu, vyradené tipy z tichej evidencie, skúšobný tiket dňa).
// Do štatistík, na web ani členom sa nič z toho nedostane.
function watchGroupRow(label, list) {
  const settled = list.filter((t) => t.status === "won" || t.status === "lost");
  const won = settled.filter((t) => t.status === "won").length;
  const withOdds = settled.filter((t) => typeof t.odds === "number" && t.odds > 1);
  const profit = withOdds.reduce((a, t) => a + (t.status === "won" ? t.odds - 1 : -1), 0);
  const probs = settled.filter((t) => typeof t.probability === "number");
  return {
    label,
    count: list.length,
    settled: settled.length,
    won,
    avgModel: probs.length ? probs.reduce((a, t) => a + t.probability, 0) / probs.length : null,
    withOdds: withOdds.length,
    profit,
  };
}
/**
 * Spätný rozbor 60 / 40 (27. 10. 2026): šanca zverejneného tipu prepočítaná na 60 % model / 40 % stávkovky.
 * Model sa dopočíta z uloženej dôvery a šance stávkoviek (marketProb): od 20. 10. 2026 je dôvera 70 / 30,
 * predtým čistý model. Oprava trhu (k) sa zanedbáva, takže ide o odhad. Tipy sa nikam nepresúvajú.
 */
function retroStrictProbability(t) {
  if (typeof t.strictProbability === "number") return t.strictProbability;
  const b = t.marketProb;
  if (typeof b !== "number" || typeof t.probability !== "number") return null;
  const blended = (t.savedAt || "") >= "2026-10-20";
  const model = blended ? (t.probability - 0.3 * b) / 0.7 : t.probability;
  return 0.6 * model + 0.4 * b;
}
function retroStrictSplit(statTips) {
  const pool = statTips.filter((t) => !(t.legs && t.legs.length) && !t.manualEntry && typeof t.odds === "number" && t.odds > 1 && retroStrictProbability(t) != null);
  const pass = [], fail = [];
  for (const t of pool) (strictCheck({ strictProbability: retroStrictProbability(t) }, t.odds).pass ? pass : fail).push(t);
  return { pass, fail };
}
let retroStrictFail = [], retroStrictMoved = [];
async function renderWatchOverview(watchTips, statTips = []) {
  const el = document.getElementById("watchOverview");
  if (!el) return;
  const soft = watchTips.filter((t) => t.softConflict);
  const strict = watchTips.filter((t) => !t.softConflict && t.strictFail);
  const manual = watchTips.filter((t) => !t.softConflict && !t.strictFail && t.manualEntry);
  const band = watchTips.filter(isWatchBandTip);
  const marked = watchTips.filter((t) => !t.softConflict && !t.strictFail && !t.manualEntry && !isWatchBandTip(t));
  const rows = [
    watchGroupRow(`Pásmo 65 – 69${NB}% (skúška)`, band),
    watchGroupRow("Šedá zóna – slabší rozpor so stávkovkami", soft),
    watchGroupRow("Prešli pri 70 / 30, nie pri 60 / 40", strict),
    watchGroupRow("Ručne pridané mimo pravidiel", manual),
    watchGroupRow("Označené „Len sledovať“", marked),
  ];
  const split = retroStrictSplit(statTips);
  retroStrictFail = split.fail;
  retroStrictMoved = watchTips.filter((t) => t.retroStrict);
  if (split.pass.length || split.fail.length) {
    rows.push(watchGroupRow("Zverejnené – prešli by aj pri 60 / 40 (spätne)", split.pass));
    rows.push(watchGroupRow("Zverejnené – NEprešli by pri 60 / 40 (spätne)", split.fail));
  }
  // 12. 11. 2026: skúška pásma 65 – 80 % – tipy 65 – 69 % v štatistikách zvlášť (na vyhodnotenie skúšky).
  const b65old = statTips.filter((t) => t.band65Returned), b65new = statTips.filter((t) => t.band65Trial);
  if (b65old.length) rows.push(watchGroupRow(`V štatistikách – pásmo 65 – 69${NB}% vrátené spätne (12. 11.)`, b65old));
  if (b65new.length || b65old.length) rows.push(watchGroupRow(`V štatistikách – pásmo 65 – 69${NB}% nové (od 12. 11.)`, b65new));
  // Sledované tipy (bez spätne presunutých a bez tých, čo už neprešli 60 / 40) – len rozbor, nikam sa nepresúvajú:
  // klientom nikdy nešli, preto nemôžu dodatočne pribudnúť do výsledkov na webe.
  const wsplit = retroStrictSplit(watchTips.filter((t) => !t.retroStrict && !t.strictFail && !isWatchBandTip(t)));
  if (wsplit.pass.length || wsplit.fail.length) {
    rows.push(watchGroupRow("Sledované – prešli by pri 60 / 40 (len rozbor)", wsplit.pass));
    rows.push(watchGroupRow("Sledované – neprešli by ani pri 60 / 40 (len rozbor)", wsplit.fail));
  }
  const [shadow, ticket] = await Promise.all([
    fetchJson("/api/shadow/summary").catch(() => null),
    fetchJson("/api/ticket-watch/summary").catch(() => null),
  ]);
  if (shadow && (shadow.byReason || []).length) {
    const r = shadow.byReason.reduce(
      (a, x) => {
        a.count += x.count;
        a.settled += x.settled;
        a.won += x.won;
        a.withOdds += x.withOdds;
        a.profit += x.profit;
        if (x.avgModel != null && x.settled) { a.modelSum += x.avgModel * x.settled; a.modelN += x.settled; }
        return a;
      },
      { count: 0, settled: 0, won: 0, withOdds: 0, profit: 0, modelSum: 0, modelN: 0 }
    );
    rows.push({ label: "Vyradené tipy (tichá evidencia, všetky dôvody)", count: r.count, settled: r.settled, won: r.won, avgModel: r.modelN ? r.modelSum / r.modelN : null, withOdds: r.withOdds, profit: r.profit });
  }
  if (ticket && ticket.total) {
    rows.push({ label: "Tiket dňa – skúška (2 zápasy)", count: ticket.total, settled: ticket.settled, won: ticket.won, avgModel: null, withOdds: ticket.settled, profit: ticket.profit });
  }
  const p = (v) => (v == null ? "–" : `${fmtNum(v, 0)}${NB}%`);
  const body = rows
    .map((r) => {
      const roi = r.withOdds ? (r.profit / r.withOdds) * 100 : null;
      return `<tr><td>${escapeHtml(r.label)}</td><td class="num">${r.count || "–"}</td><td class="num">${r.settled ? `${p((r.won / r.settled) * 100)} <span class="faint">(${r.won}/${r.settled})</span>` : "–"}</td><td class="num">${p(r.avgModel)}</td><td class="num ${r.withOdds ? (r.profit >= 0 ? "g" : "l") : ""}">${r.withOdds ? `${signed(r.profit, 1)}${NB}j.` : "–"}</td><td class="num ${roi == null ? "" : roi >= 0 ? "g" : "l"}">${roi == null ? "–" : `${signed(roi, 1)}${NB}%`}</td></tr>`;
    })
    .join("");
  el.innerHTML = `<div class="table-wrap"><table class="bt-table"><thead><tr><th>Čo sa sleduje</th><th class="num">Spolu</th><th class="num">Vyšlo</th><th class="num">Model sľuboval</th><th class="num">Zisk</th><th class="num">Návratnosť</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="faint small">Zisk pri vklade 1 jednotky na tip (tiket) za zaznamenaný kurz. Skupina sa oplatí zapnúť naostro, až keď má aspoň 30 vyhodnotených tipov v zisku – pri menšom počte je výsledok ešte prevažne náhoda. Nový model sa porovnáva zvlášť, v mesačnom reporte a spätným testom.</p>
    <p class="faint small">Spätná kontrola 60 / 40 je odhad: šanca sa dopočíta z uloženej dôvery a šance stávkoviek v čase tipu.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      ${retroStrictFail.length ? `<button type="button" class="btn sm ghost" id="retroStrictMove">Presunúť ${retroStrictFail.length} ${retroStrictFail.length === 1 ? "zverejnený tip, ktorý neprejde" : retroStrictFail.length <= 4 ? "zverejnené tipy, ktoré neprejdú" : "zverejnených tipov, ktoré neprejdú"} 60 / 40, do sledovaných</button>` : ""}
      ${retroStrictMoved.length ? `<button type="button" class="btn sm ghost" id="retroStrictUndo">Vrátiť spätne presunuté tipy (${retroStrictMoved.length})</button>` : ""}
    </div>`;
  const setWatch = async (list, on) => {
    for (const t of list) await postJson(`/api/tips/${encodeURIComponent(t.id)}/edit`, { watchOnly: on, retroStrict: on });
  };
  el.querySelector("#retroStrictMove")?.addEventListener("click", async () => {
    if (!window.confirm(`Presunúť ${retroStrictFail.length} zverejnených tipov do sledovaných? Zmiznú zo štatistík na webe; na stránke Výsledky pribudne poznámka o spätnom prepočte. Dá sa to vrátiť.`)) return;
    try { await setWatch(retroStrictFail, true); showToast("Tipy presunuté do sledovaných."); } catch (err) { showToast(`Presun zlyhal: ${err.message}`); }
    openTipsHistory();
  });
  el.querySelector("#retroStrictUndo")?.addEventListener("click", async () => {
    if (!window.confirm(`Vrátiť ${retroStrictMoved.length} spätne presunutých tipov medzi zverejnené?`)) return;
    try { await setWatch(retroStrictMoved, false); showToast("Tipy vrátené medzi zverejnené."); } catch (err) { showToast(`Vrátenie zlyhalo: ${err.message}`); }
    openTipsHistory();
  });
}

const onWatchListClick = async (e) => {
  const del = e.target.closest("[data-watch-del]");
  if (del) {
    if (!window.confirm("Naozaj chceš tento sledovaný tip odstrániť? Táto akcia sa nedá vrátiť späť.")) return;
    try {
      await fetchJson(`/api/tips/${encodeURIComponent(del.dataset.watchDel)}`, { method: "DELETE" });
      showToast("Tip odstránený.");
    } catch (err) {
      showToast(`Zmazanie zlyhalo: ${err?.message ?? String(err)}`);
    }
    openTipsHistory();
    return;
  }
  const btn = e.target.closest("[data-watch-edit]");
  if (!btn) return;
  const tip = currentHistoryTips.find((x) => x.id === btn.dataset.watchEdit);
  if (tip) openEditTip(tip);
};
document.getElementById("watchResult")?.addEventListener("click", onWatchListClick);
document.getElementById("watchBandResult")?.addEventListener("click", onWatchListClick);

function renderCalibrationReport(tips) {
  const el = document.getElementById("calibrationResult");
  // Tikety vynechávame (kombinovaná pravdepodobnosť), aj obnovené tipy s odhadnutou dôverou.
  const resolved = tips.filter((t) => !t.legs && !t.probabilityEstimated && (t.status === "won" || t.status === "lost"));
  if (!resolved.length) {
    el.innerHTML = `<p class="faint small">Zatiaľ nemáš dosť vyhodnotených tipov na kalibráciu.</p>`;
    return;
  }
  const pct = (v) => `${fmtNum(v, 1)}${NB}%`;
  const rows = [];
  for (let min = CALIBRATION_FROM; min < CALIBRATION_TO - 0.001; min += CALIBRATION_STEP) {
    const max = min + CALIBRATION_STEP;
    const last = max >= CALIBRATION_TO - 0.001;
    const inBucket = resolved.filter((t) => t.probability >= min && (last ? t.probability <= max : t.probability < max));
    const won = inBucket.filter((t) => t.status === "won").length;
    rows.push({
      label: `${fmtNum(min, 1).replace(",0", "")}–${fmtNum(max, 1).replace(",0", "")}${NB}%`,
      count: inBucket.length,
      won,
      predicted: inBucket.length ? inBucket.reduce((a, t) => a + Number(t.probability), 0) / inBucket.length : null,
      actual: inBucket.length ? (won / inBucket.length) * 100 : null,
    });
  }
  const outside = resolved.filter((t) => t.probability < CALIBRATION_FROM || t.probability > CALIBRATION_TO).length;
  const promised = resolved.reduce((a, t) => a + Number(t.probability), 0) / resolved.length;
  const delivered = (resolved.filter((t) => t.status === "won").length / resolved.length) * 100;
  const diff = delivered - promised;
  const verdict = Math.abs(diff) < 2 ? "sedí" : diff < 0 ? "model preceňuje" : "model podceňuje";
  const body = rows
    .map((r) => {
      const d = r.count ? r.actual - r.predicted : null;
      return `<tr><td style="white-space:nowrap">${r.label}</td><td class="num">${r.count || "–"}</td><td class="num">${r.count ? pct(r.predicted) : "–"}</td><td class="num">${r.count ? `${pct(r.actual)} <span class="faint">(${r.won}/${r.count})</span>` : "–"}</td><td class="num ${d == null ? "" : d >= 0 ? "g" : "l"}">${d == null ? "–" : signed(d, 1)}</td></tr>`;
    })
    .join("");
  el.innerHTML = `<p class="small"><b>Model sľúbil ${pct(promised)}, vyšlo ${pct(delivered)}</b> (${plural(resolved.length, "tip", "tipy", "tipov")}, rozdiel <b class="${diff >= 0 ? "g" : "l"}">${signed(diff, 1)}${NB}b.</b> – ${verdict}).</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Dôvera</th><th class="num">Tipy</th><th class="num">Model sľúbil</th><th class="num">Vyšlo</th><th class="num">Rozdiel</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="faint small">Pri pásme s menej ako 30 tipmi je rozdiel ešte prevažne náhoda.${outside ? ` Mimo pásiem ${CALIBRATION_FROM} – ${fmtNum(CALIBRATION_TO, 1)}${NB}%: ${plural(outside, "tip", "tipy", "tipov")} (započítané v celkovom riadku).` : ""}</p>`;
}
// Úspešnosť podľa hodnoty (25. 10. 2026): či viac zarábajú tipy s malou (+5 – 10 %) alebo
// veľkou hodnotou (+15 – 25 %). Podľa toho sa dá posunúť spodná hranica hodnoty (teraz +5 %).
const VALUE_BUCKETS = [
  { label: "pod +5 %", min: -Infinity, max: 5 },
  { label: "+5 – 10 %", min: 5, max: 10 },
  { label: "+10 – 15 %", min: 10, max: 15 },
  { label: "+15 – 20 %", min: 15, max: 20 },
  { label: "+20 – 25 %", min: 20, max: 25 },
  { label: "nad +25 %", min: 25, max: Infinity },
];
function renderValueReport(tips) {
  const el = document.getElementById("valueResult");
  if (!el) return;
  // Len jednotlivé tipy so skutočnou dôverou a kurzom (bez tiketov a odhadnutej dôvery).
  const resolved = tips.filter(
    (t) => !t.legs && !t.probabilityEstimated && (t.status === "won" || t.status === "lost") && typeof t.odds === "number" && t.odds > 1 && typeof t.probability === "number"
  );
  if (!resolved.length) {
    el.innerHTML = `<p class="faint small">Zatiaľ nemáš vyhodnotené tipy s kurzom.</p>`;
    return;
  }
  const valueOf = (t) => ((t.probability / 100) * t.odds - 1) * 100;
  const rows = VALUE_BUCKETS.map((b) => {
    const list = resolved.filter((t) => {
      const v = valueOf(t);
      return v >= b.min && v < b.max;
    });
    const won = list.filter((t) => t.status === "won").length;
    const profit = list.reduce((a, t) => a + (t.status === "won" ? t.odds - 1 : -1), 0);
    const avgOdds = list.length ? list.reduce((a, t) => a + t.odds, 0) / list.length : null;
    // Porovnanie s uzatváracím kurzom: kladné číslo = dostali sme lepší kurz, než bol pred výkopom.
    const clvList = list.filter((t) => typeof t.closingOdds === "number" && t.closingOdds > 1);
    const clv = clvList.length ? (clvList.reduce((a, t) => a + (t.odds / t.closingOdds - 1), 0) / clvList.length) * 100 : null;
    return { label: b.label, count: list.length, won, profit, roi: list.length ? (profit / list.length) * 100 : null, avgOdds, clv, clvCount: clvList.length };
  }).filter((r) => r.count > 0);
  const body = rows
    .map(
      (r) => `<tr><td style="white-space:nowrap">${r.label}</td><td class="num">${r.count}</td><td class="num">${fmtNum((r.won / r.count) * 100, 0)}${NB}% <span class="faint">(${r.won}/${r.count})</span></td><td class="num">${fmtOdds(r.avgOdds)}</td><td class="num ${r.profit >= 0 ? "g" : "l"}">${signed(r.profit, 1)}${NB}j.</td><td class="num ${r.roi >= 0 ? "g" : "l"}">${signed(r.roi, 1)}${NB}%</td><td class="num ${r.clv == null ? "" : r.clv >= 0 ? "g" : "l"}">${r.clv == null ? "–" : `${signed(r.clv, 1)}${NB}%`}</td></tr>`
    )
    .join("");
  el.innerHTML = `<div class="table-wrap"><table class="bt-table"><thead><tr><th>Hodnota</th><th class="num">Tipy</th><th class="num">Vyšlo</th><th class="num">Priem. kurz</th><th class="num">Zisk</th><th class="num">Návratnosť</th><th class="num">Kurz vs. pred výkopom</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="faint small">Zisk pri vklade 1 jednotky na tip. „Kurz vs. pred výkopom“ ukazuje, o koľko bol náš kurz lepší (+) alebo horší (−) ako uzatvárací kurz – dlhodobo kladné číslo znamená, že model naozaj nachádza hodnotu. Pri skupine s menej ako 30 tipmi je výsledok ešte prevažne náhoda.</p>`;
}
// 14. 12. 2026 (Michal): porovnanie – keby z každého zápasu ostal v štatistikách len tip s najväčšou dôverou
// (pri zhode vyšší kurz, potom skôr uložený). Len prepočet, nič sa nemení.
function renderOnePerMatch(tips) {
  const el = document.getElementById("onePerMatchResult");
  if (!el) return;
  const done = tips.filter((t) => !(t.legs && t.legs.length) && ["won", "lost", "void"].includes(t.status) && typeof t.odds === "number" && t.odds > 1);
  if (!done.length) { el.innerHTML = `<p class="faint small">Zatiaľ nemáš vyhodnotené tipy.</p>`; return; }
  const units = (t) => (t.status === "won" ? t.odds - 1 : t.status === "lost" ? -1 : 0);
  const byMatch = new Map();
  for (const t of done) {
    const k = Number(t.fixtureId) > 0 ? `f${t.fixtureId}` : `${String(t.matchDate || "").slice(0, 10)}|${t.homeTeam}|${t.awayTeam}`;
    (byMatch.get(k) || byMatch.set(k, []).get(k)).push(t);
  }
  const prob = (t) => (typeof t.probability === "number" ? t.probability : 0);
  const kept = [], dropped = [], multi = [];
  for (const list of byMatch.values()) {
    const sorted = list.slice().sort((a, b) => prob(b) - prob(a) || b.odds - a.odds || String(a.savedAt || "").localeCompare(String(b.savedAt || "")));
    kept.push(sorted[0]);
    dropped.push(...sorted.slice(1));
    if (list.length > 1) multi.push(sorted);
  }
  const sum = (list) => {
    const won = list.filter((t) => t.status === "won").length, lost = list.filter((t) => t.status === "lost").length;
    const profit = list.reduce((a, t) => a + units(t), 0);
    return { n: list.length, won, lost, profit, rate: won + lost ? (won / (won + lost)) * 100 : null };
  };
  const a = sum(done), b = sum(kept), d = sum(dropped);
  const row = (label, s) => `<tr><td>${label}</td><td class="num">${s.n}</td><td class="num">${s.rate == null ? "–" : `${fmtNum(s.rate, 0)}${NB}%`} <span class="faint">(${s.won}/${s.won + s.lost})</span></td><td class="num ${s.profit >= 0 ? "g" : "l"}">${signed(s.profit, 2)}${NB}j.</td></tr>`;
  const diff = b.profit - a.profit;
  const st = (t) => (t.status === "won" ? `<b class="g">✓</b>` : t.status === "lost" ? `<b class="l">✕</b>` : "vrátený");
  const lines = multi
    .sort((x, y) => String(y[0].matchDate).localeCompare(String(x[0].matchDate)))
    .map((list) => `<tr><td style="white-space:nowrap">${escapeHtml(dayKeyLabel(String(list[0].matchDate || "").slice(0, 10)))}</td><td>${escapeHtml(translateTeamName(list[0].homeTeam))} – ${escapeHtml(translateTeamName(list[0].awayTeam))}</td><td>${list
      .map((t, i) => `<div${i ? ` class="faint"` : ""}>${i ? "vypadne: " : "ostane: "}${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))} · ${probTxt(prob(t))}${NB}% · ${fmtOdds(t.odds)} ${st(t)}</div>`)
      .join("")}</td></tr>`)
    .join("");
  el.innerHTML = `<p class="small"><b>${diff >= 0 ? "Pomohlo by to" : "Uškodilo by to"}: ${signed(diff, 2)}${NB}j.</b> – viac tipov zo zápasu bolo v ${plural(multi.length, "zápase", "zápasoch", "zápasoch")}, vypadlo by ${plural(dropped.length, "tip", "tipy", "tipov")} (${d.won} vyšlo, ${d.lost} nie, spolu ${signed(d.profit, 2)}${NB}j.).</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th></th><th class="num">Tipy</th><th class="num">Vyšlo</th><th class="num">Zisk</th></tr></thead><tbody>${row("Teraz (všetky tipy)", a)}${row("Len 1 tip zo zápasu", b)}</tbody></table></div>
    ${lines ? `<h4 class="ct" style="margin-top:14px">Zápasy s viac tipmi</h4><div class="table-wrap"><table class="bt-table"><tbody>${lines}</tbody></table></div>` : ""}
    <p class="faint small">Ostane tip s najväčšou dôverou (pri zhode vyšší kurz). Je to len prepočet – štatistiky ani tipy sa nemenia. Zisk pri vklade 1 jednotky na tip.</p>`;
}
// Úspešnosť podľa líg (25. 10. 2026): liga, kde model po 30+ tipoch prerába, sa oplatí vypnúť.
const LEAGUE_WARN_MIN_TIPS = 30;
function renderLeagueReport(tips) {
  const el = document.getElementById("leagueResult");
  if (!el) return;
  const resolved = tips.filter((t) => !t.legs && (t.status === "won" || t.status === "lost") && typeof t.odds === "number" && t.odds > 1);
  if (!resolved.length) {
    el.innerHTML = `<p class="faint small">Zatiaľ nemáš vyhodnotené tipy s kurzom.</p>`;
    return;
  }
  const byLeague = {};
  for (const t of resolved) (byLeague[translateLeagueName(t.leagueName || "Iná súťaž")] ??= []).push(t);
  const rows = Object.entries(byLeague)
    .map(([league, list]) => {
      const won = list.filter((t) => t.status === "won").length;
      const profit = list.reduce((a, t) => a + (t.status === "won" ? t.odds - 1 : -1), 0);
      const avgProb = list.reduce((a, t) => a + Number(t.probability || 0), 0) / list.length;
      return { league, count: list.length, won, profit, roi: (profit / list.length) * 100, avgProb };
    });
  // V poradí a skupinách súťaží; každá skupina má vlastný súčet.
  const body = groupByLeague(rows, (r) => r.league)
    .map((g) => {
      const n = g.items.reduce((a, r) => a + r.count, 0);
      const p = g.items.reduce((a, r) => a + r.profit, 0);
      const head = `<tr class="auto-lg-head"><td colspan="5"><b>${escapeHtml(g.title)}</b><span>${plural(n, "tip", "tipy", "tipov")} · <b class="${p >= 0 ? "g" : "l"}">${signed(p, 1)}${NB}j.</b></span></td></tr>`;
      return head + g.items.map((r) => {
        const warn = g.group !== 3 && r.count >= LEAGUE_WARN_MIN_TIPS && r.roi < -5;
        return `<tr><td>${escapeHtml(r.league)}${warn ? ` <span class="l small">– zvážiť vypnutie</span>` : ""}</td><td class="num">${r.count}</td><td class="num">${fmtNum((r.won / r.count) * 100, 0)}${NB}% <span class="faint">(model ${fmtNum(r.avgProb, 0)}${NB}%)</span></td><td class="num ${r.profit >= 0 ? "g" : "l"}">${signed(r.profit, 1)}${NB}j.</td><td class="num ${r.roi >= 0 ? "g" : "l"}">${signed(r.roi, 1)}${NB}%</td></tr>`;
      }).join("");
    })
    .join("");
  el.innerHTML = `<div class="table-wrap"><table class="bt-table"><thead><tr><th>Súťaž</th><th class="num">Tipy</th><th class="num">Vyšlo</th><th class="num">Zisk</th><th class="num">Návratnosť</th></tr></thead><tbody>${body}</tbody></table></div>
    <p class="faint small">Liga s ${LEAGUE_WARN_MIN_TIPS}+ tipmi a návratnosťou pod −5${NB}% je označená. Pri menšom počte tipov je výsledok ešte prevažne náhoda. „Vyradené súťaže“ sa už netipujú, ich staré tipy ostávajú v štatistikách.</p>`;
}
bankrollStartInput?.addEventListener("input", () => renderBankrollSimulation(lastStatTips));
document.getElementById("bankrollPct")?.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pct]");
  if (!b) return;
  bankrollPct = Number(b.dataset.pct);
  document.querySelectorAll("#bankrollPct [data-pct]").forEach((x) => x.classList.toggle("on", x === b));
  renderBankrollSimulation(lastStatTips);
});

const STATUS_PILL = {
  won: `<span class="res-b w">✓ Vyšlo</span>`,
  lost: `<span class="res-b l">✕ Nevyšlo</span>`,
  void: `<span class="res-b v">↩ Vrátené</span>`,
  pending: `<span class="res-b p">Čaká</span>`,
};
const LEG_ICON = { won: "✓", lost: "✕", void: "↩", pending: "…" };

function tipBadges(t) {
  let b = "";
  if (isOverrideTip(t)) b += ` <span class="tag warn" title="Vyradené kontrolou kurzu, pridané ručne">⚠️ mimo filtra</span>`;
  if (t.manualEntry) b += ` <span class="tag" title="Tip doplnený ručne po zápase">✍ doplnené ručne</span>`;
  if (t.removedLeague) b += ` <span class="tag" title="Súťaž bola vyradená 2. 11. 2026 – tip sa neráta do štatistík ani na web.">vyradená súťaž · nerátá sa</span>`;
  if (t.retro1121) b += ` <span class="tag" title="21. 11. 2026: spätne presunuté podľa nových pravidiel (1 tip zo zápasu, bez faulov a handicapu kariet a striel).">nové pravidlá · sledovaný</span>`;
  if (t.foulPossWatch) b += ` <span class="tag" title="Fauly a držanie lopty od 20. 11. 2026 len sledujeme – vyhodnotíme na konci mesiaca.">fauly / držanie · sledovaný</span>`;
  if (t.minOddsAuto) b += ` <span class="tag" title="Stávkovky v API kurz na tento trh nemajú. Server tip uložil podľa modelu s minimálnym kurzom, pri ktorom sa ho oplatí hrať – štatistiky rátajú s týmto kurzom.">kurz = minimálny</span>`;
  if (t.autoSaved) b += ` <span class="tag" title="Tip uložil server sám 5 – 30 minút pred výkopom, po zverejnení zostáv (nebol uložený ručne). Do Telegramu nešiel.">🤖 uložené automaticky</span>`;
  // 23. 11. 2026 (Michal sa pýtal, či tip išiel klientom): sledovaný tip musí byť na prvý pohľad odlíšený.
  if (t.watchOnly && t.h2hAgainst) b += ` <span class="tag warn" title="${escapeHtml("Vzájomné zápasy – " + t.h2hAgainst)}">vzájomné zápasy proti · len sledovaný</span>`;
  else if (t.watchOnly && t.autoWatch) b += ` <span class="tag" title="Server ukladá sám len do sledovaných – klientom ide tip, až keď ho uložíte vy.">len sledovaný · klientom nešiel</span>`;
  if (isGoalHcpPlus(t)) b += ` <span class="tag" title="31. 12. 2026: plusový handicap gólov klientom nejde a do štatistík sa neráta.">góly plus · neráta sa</span>`;
  if (t.cupFoulsMoved) b += ` <span class="tag" title="9. 12. 2026: fauly z Ligy majstrov a Európskej ligy sa klientom neodporúčajú a do štatistík sa nerátajú.">fauly LM / EL · sledovaný</span>`;
  if (t.oldFoulsMoved) b += ` <span class="tag" title="8. 11. 2026: fauly majú nové hranice podľa zápasu – starý tip na fauly sa do štatistík neráta.">staré fauly · sledovaný</span>`;
  if (t.sameTypeMoved) b += ` <span class="tag" title="Zo zápasu ide klientom najviac 1 tip (od 21. 11. 2026; predtým 1 z typu) – tento je len v sledovaných.">2. tip zo zápasu · sledovaný</span>`;
  if (t.lateAdd) b += t.lateFromAnalysis
    ? ` <span class="tag" title="Doplnené po výkope priamo z analýzy zápasu (pred výkopom server nič nezapísal). Klientom nešiel.">⏱ doplnené po výkope</span>`
    : ` <span class="tag" title="Doplnené po výkope zo Všetkých zápasov – automaticky (dôvera a kurz zapísané asi hodinu pred výkopom). Klientom nešiel.">⏱ doplnené po výkope</span>`;
  if (t.edited) b += ` <span class="tag" title="Výsledok alebo kurz bol ručne opravený">✎ upravené</span>`;
  if (t.strongOfDay) b += ` <span class="tag gold" title="Silný tip dňa">⭐ silný tip dňa</span>`;
  if (t.archived) b += ` <span class="tag" title="Skrytý tip – v štatistikách aj na prezentácii ostáva">skrytý</span>`;
  return b;
}

function historyRowHtml(t) {
  const d = new Date(t.matchDate);
  const valid = !isNaN(d.getTime());
  const dateTxt = valid ? shortDate(d) : "";
  const yearTxt = valid && d.getFullYear() !== new Date().getFullYear() ? `<small>${d.getFullYear()}</small>` : "";
  const cls = (t.status === "won" ? " won" : t.status === "lost" ? " lost" : "") + (t.archived ? " is-archived" : "");
  const isTicket = Array.isArray(t.legs) && t.legs.length > 0;
  const main = isTicket
    ? `<b>🎫 Tiket (${plural(t.legs.length, "tip", "tipy", "tipov")})</b>
       <span>Kombinovaná pravdepodobnosť ${fmtNum(t.probability, 1)}${NB}%${tipBadges(t)}</span>
       ${t.legs
         .map(
           (leg) => `<span class="leg"><i class="leg-${leg.status || "pending"}">${LEG_ICON[leg.status] || "…"}</i> ${escapeHtml(translateTeamName(leg.homeTeam))} – ${escapeHtml(translateTeamName(leg.awayTeam))}: ${escapeHtml(leg.market)}: ${escapeHtml(
             translateNamesInText(leg.selection, leg.homeTeam, leg.awayTeam)
           )} · ${Number(leg.probability).toFixed(0)}${NB}%</span>`
         )
         .join("")}`
    : `<b>${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}</b>
       <span>${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}${tipBadges(t)}</span>`;
  const conf = isTicket ? `${fmtNum(t.probability, 1)}${NB}% · ${tipOddsLabel(t)}` : `Dôvera ${probTxt(t.probability)}${NB}% · ${tipOddsLabel(t)}${t.bookmaker ? ` (${escapeHtml(t.bookmaker)})` : ""}`;
  // Kontrola po zostavách (25. 10. 2026): výsledok prepočtu ~60 min pred výkopom.
  const lc = t.lineupCheck;
  // 30. 11. 2026 (Michal): pri tipe poslanom klientom sa upozornenie „Po zostavách …“ neukazuje.
  const lineupLine = lc && !lc.ok && !t.watchOnly ? "" : lc
    ? lc.ok
      ? `<br><small class="g" title="Prepočítané s potvrdenými zostavami">✓ Po zostavách${typeof lc.probability === "number" ? ` ${fmtNum(lc.probability, 0)}${NB}%` : ""} – tip platí</small>`
      : `<br><small class="l" title="Prepočítané s potvrdenými zostavami">⚠ Po zostavách${typeof lc.probability === "number" ? ` ${fmtNum(lc.probability, 0)}${NB}%` : ""}: ${escapeHtml(lc.reason || "tip už nespĺňa pravidlá")}${t.lineupMoved ? " – presunutý do sledovaných" : ""}</small>`
    : "";
  const btn = (attr, icon, title, extra = "") => `<button type="button" class="ib${extra}" ${attr}="${escapeHtml(t.id)}" title="${title}" aria-label="${title}">${icon}</button>`;
  const buttons = [btn("data-edit-id", ICON.edit, "Upraviť výsledok alebo kurz")];
  if (t.lateAdd || TIPS_TO_TELEGRAM_OFF) {
    // doplnené po výkope alebo tipy do Telegramu vypnuté (6. 12. 2026) – bez tlačidiel Telegramu
  } else if (t.status === "pending") {
    buttons.push(btn("data-send-id", ICON.send, "Poslať do kanála na Telegrame"));
  } else {
    buttons.push(btn("data-result-id", ICON.result, "Poslať výsledok do Telegramu"));
  }
  if (t.archived) buttons.push(btn("data-archive-id", ICON.unarchive, "Vrátiť späť do histórie"));
  else if (t.status !== "pending") buttons.push(btn("data-archive-id", ICON.archive, "Skryť z histórie (v štatistikách ostane)"));
  if (t.status === "pending") buttons.push(btn("data-delete-id", ICON.trash, "Odstrániť tip z histórie", " danger"));
  return `<div class="hrow${cls}" data-row-id="${escapeHtml(t.id)}">
    <span class="d" title="${valid ? escapeHtml(d.toLocaleString("sk-SK")) : ""}">${dateTxt}${yearTxt}</span>
    <span class="mt">${main}</span>
    <span class="conf">${conf}${lineupLine}</span>
    ${STATUS_PILL[t.status] || STATUS_PILL.pending}
    <span class="ic">${buttons.join("")}</span>
  </div>`;
}

function renderTipRows(tips) {
  // 2. 11. 2026 (Michal): tipy z vyradených súťaží sa v Histórii tipov neukazujú vôbec (ani medzi skrytými).
  // Na serveri ostávajú uložené – keď sa liga vráti do LEAGUE_PRESETS, znova sa ukážu aj zarátajú.
  const archivedCount = tips.filter((t) => t.archived).length;
  const toggle = document.getElementById("showArchivedToggle");
  toggle.checked = showArchivedTips;
  toggle.closest(".toggle").hidden = archivedCount === 0 && !showArchivedTips;
  document.getElementById("showArchivedLabel").textContent = `Zobraziť skryté (${archivedCount})`;
  document.querySelectorAll("#tipsFilter [data-f]").forEach((b) => b.classList.toggle("on", b.dataset.f === tipsFilter));
  // Výber súťaže (30. 10. 2026): len súťaže, v ktorých sú nejaké tipy, v poradí a skupinách ako všade.
  const leagueCounts = new Map();
  for (const t of tips) {
    const n = translateLeagueName(t.leagueName || "Iná súťaž");
    leagueCounts.set(n, (leagueCounts.get(n) || 0) + 1);
  }
  if (tipsLeague && !leagueCounts.has(tipsLeague)) tipsLeague = "";
  document.getElementById("tipsLeague").innerHTML = `<option value="">Všetky súťaže · ${tips.length}</option>${leagueOptionsHtml(leagueCounts, tipsLeague)}`;

  // Zoradené podľa času zápasu (najnovšie hore) – aj tipy doplnené dodatočne sedia na správnom mieste.
  const byMatchTime = (a, b) =>
    new Date(b.matchDate).getTime() - new Date(a.matchDate).getTime() ||
    new Date(b.savedAt || 0).getTime() - new Date(a.savedAt || 0).getTime();
  const visible = (showArchivedTips ? tips : tips.filter((t) => !t.archived))
    .filter((t) => tipsFilter === "all" || (tipsFilter === "pending" ? t.status === "pending" : t.status !== "pending"))
    .filter((t) => !tipsLeague || translateLeagueName(t.leagueName || "Iná súťaž") === tipsLeague)
    .sort(byMatchTime);
  if (!visible.length) {
    tipsListEl.innerHTML = `<p class="empty">${
      tips.length === 0 ? "Zatiaľ nemáš uložené žiadne tipy."
      : tipsFilter === "pending" ? "Žiadne tipy nečakajú na výsledok."
      : tipsLeague ? `V súťaži ${tipsLeague} tu nie je žiadny tip.`
      : tipsFilter === "resolved" ? "Žiadne vyhodnotené tipy na zobrazenie."
      : "Všetky tipy sú skryté."
    }${archivedCount && !showArchivedTips ? ` Skrytých tipov: ${archivedCount} (rátajú sa do štatistík aj na prezentácii).` : ""}</p>`;
    return;
  }
  tipsListEl.innerHTML = visible.map(historyRowHtml).join("");
}

document.getElementById("tipsFilter").addEventListener("click", (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  tipsFilter = b.dataset.f;
  renderTipRows(currentHistoryTips.filter((t) => !t.watchOnly && !t.removedLeague && !isHiddenMarketTip(t)));
});
document.getElementById("tipsLeague").addEventListener("change", (e) => {
  tipsLeague = e.target.value;
  renderTipRows(currentHistoryTips.filter((t) => !t.watchOnly && !t.removedLeague && !isHiddenMarketTip(t)));
});
document.getElementById("showArchivedToggle").addEventListener("change", (e) => {
  showArchivedTips = e.target.checked;
  renderTipRows(currentHistoryTips.filter((t) => !t.watchOnly && !t.removedLeague && !isHiddenMarketTip(t)));
});

tipsListEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const find = (id) => currentHistoryTips.find((x) => x.id === id);
  if (btn.dataset.editId) {
    const tip = find(btn.dataset.editId);
    if (tip) openEditTip(tip);
  } else if (btn.dataset.sendId) {
    const target = await askTelegramTarget();
    if (!target) return;
    try {
      await postJson(`/api/tips/${btn.dataset.sendId}/telegram`, { target });
      showToast("Tip odoslaný do kanála na Telegrame.");
    } catch (err) {
      showToast(`Odoslanie zlyhalo: ${err.message}`);
    }
  } else if (btn.dataset.resultId) {
    const target = await askTelegramTarget();
    if (!target) return;
    try {
      await postJson(`/api/tips/${btn.dataset.resultId}/telegram-result`, { target });
      showToast("Výsledok odoslaný.");
    } catch (err) {
      showToast(`Odoslanie zlyhalo: ${err.message}`);
    }
  } else if (btn.dataset.archiveId) {
    const tip = find(btn.dataset.archiveId);
    if (tip) await toggleArchive(tip);
  } else if (btn.dataset.deleteId) {
    const id = btn.dataset.deleteId;
    if (!window.confirm("Naozaj chceš odstrániť tento tip z histórie? Zmaže sa aj jeho správa v Telegrame. Táto akcia sa nedá vrátiť späť.")) return;
    try {
      const res = await fetch(`/api/tips/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(`Zmazanie zlyhalo: ${data.error || "neznáma chyba"}. Skús to prosím znova.`);
      } else {
        showToast("Tip odstránený.");
      }
    } catch {
      showToast("Zmazanie zlyhalo – skontroluj internetové pripojenie a skús to znova.");
    } finally {
      openTipsHistory();
    }
  }
});

async function setArchived(id, archived) {
  await postJson(`/api/tips/${encodeURIComponent(id)}/archive`, { archived });
}
async function toggleArchive(tip) {
  const msg = tip.archived
    ? "Vrátiť tento tip späť do histórie?"
    : "Skryť tento tip z histórie?\n\nNa prezentačnej stránke aj v štatistikách ostane – len ho tu nebudeš vidieť. Skryté tipy si môžeš kedykoľvek zobraziť.";
  if (!window.confirm(msg)) return;
  try {
    await setArchived(tip.id, !tip.archived);
  } catch (err) {
    showToast(`Nepodarilo sa: ${err?.message ?? String(err)}`);
  } finally {
    openTipsHistory();
  }
}
async function archiveAllResolved() {
  const toHide = currentHistoryTips.filter((t) => !t.archived && !t.watchOnly && t.status !== "pending");
  if (!toHide.length) { showToast("Nie sú žiadne vyhodnotené tipy na skrytie."); return; }
  const ok = window.confirm(
    `Skryť ${plural(toHide.length, "vyhodnotený tip", "vyhodnotené tipy", "vyhodnotených tipov")} z histórie?\n\nNa prezentačnej stránke aj v štatistikách ostanú. Čakajúce tipy ostanú viditeľné.`
  );
  if (!ok) return;
  for (const t of toHide) {
    try { await setArchived(t.id, true); } catch { /* pokračujeme s ďalšími */ }
  }
  showToast("Vyhodnotené tipy sú skryté.");
  openTipsHistory();
}
document.getElementById("archiveResolvedBtn").addEventListener("click", () => archiveAllResolved());
// 13. 11. 2026 (Michal): jedno tlačidlo v karte Tipy – skryje naraz všetky tipy, ktoré ešte nie sú skryté (aj čakajúce).
async function archiveAllVisible() {
  const toHide = currentHistoryTips.filter((t) => !t.archived && !t.watchOnly && !t.removedLeague);
  if (!toHide.length) { showToast("Všetky tipy sú už skryté."); return; }
  const ok = window.confirm(
    `Skryť ${plural(toHide.length, "tip", "tipy", "tipov")} z histórie?\n\nV štatistikách aj na prezentácii ostanú. Kedykoľvek si ich zobrazíš cez „Zobraziť skryté“.`
  );
  if (!ok) return;
  const btn = document.getElementById("archiveAllBtn");
  if (btn) btn.disabled = true;
  for (const t of toHide) {
    try { await setArchived(t.id, true); } catch { /* pokračujeme s ďalšími */ }
  }
  if (btn) btn.disabled = false;
  showToast("Tipy sú skryté.");
  openTipsHistory();
}
document.getElementById("archiveAllBtn")?.addEventListener("click", () => archiveAllVisible());

// Overenie vyhodnotenia (1. 11. 2026, Michal): či niektorý tip nie je vyhodnotený zle.
const auditTipsBtn = document.getElementById("auditTipsBtn");
const AUDIT_ST = { won: "✓ Vyšlo", lost: "✕ Nevyšlo", void: "↺ Vrátené" };
auditTipsBtn?.addEventListener("click", async () => {
  auditTipsBtn.disabled = true;
  auditTipsBtn.textContent = "Overujem…";
  try {
    const r = await fetchJson("/api/tips/audit", { method: "POST" });
    const rows = r.rows || [];
    const head = `<p class="muted">Skontrolované ${plural(r.checked, "vyhodnotený tip", "vyhodnotené tipy", "vyhodnotených tipov")} za posledných ${r.days} dní (aj skryté a sledované)${r.failed ? `, ${r.failed} sa nepodarilo overiť` : ""}.</p>`;
    const body = rows.length
      ? `<p><b>Nesedí ${plural(rows.length, "tip", "tipy", "tipov")}:</b> uložený výsledok je iný, než vychádza z dát API.</p><div class="table-wrap"><table class="bt-table"><thead><tr><th>Zápas a tip</th><th>Uložené</th><th>Podľa API</th><th></th></tr></thead><tbody>${rows
          .map((x) => `<tr><td>${escapeHtml(shortDate(new Date(x.matchDate)))} ${escapeHtml(translateTeamName(x.homeTeam))} – ${escapeHtml(translateTeamName(x.awayTeam))}<br><b>${escapeHtml(x.market)}: ${escapeHtml(translateNamesInText(x.selection, x.homeTeam, x.awayTeam))}</b>${x.detail ? `<br><span class="faint small">${escapeHtml(x.detail)}</span>` : ""}</td><td>${AUDIT_ST[x.saved] || escapeHtml(x.saved)}</td><td><b>${AUDIT_ST[x.api] || escapeHtml(x.api)}</b></td><td class="num"><button type="button" class="btn sm" data-audit-fix="${escapeHtml(x.id)}" data-audit-st="${escapeHtml(x.api)}">Opraviť</button></td></tr>`)
          .join("")}</tbody></table></div><p class="faint small">„Vrátené“ podľa API znamená napr. predĺženie alebo zrušený zápas. Ak si si istý, že stávkovka to vyhodnotila inak (napr. iné štatistiky), nechaj to tak.</p>`
      : `<p><b>✓ Všetko sedí</b> – každý overený tip je vyhodnotený rovnako, ako vychádza z dát API.</p>`;
    openModal(`<h3>Overenie vyhodnotenia</h3>${head}${body}<div class="modal-actions"><button type="button" class="btn" data-close>Zavrieť</button></div>`, { wide: true });
    document.querySelectorAll("[data-audit-fix]").forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          await postJson(`/api/tips/${encodeURIComponent(b.dataset.auditFix)}/edit`, { status: b.dataset.auditSt });
          b.outerHTML = `<span class="faint small">✓ opravené</span>`;
          openTipsHistory();
        } catch (err) {
          b.disabled = false;
          showToast(`Nepodarilo sa opraviť: ${err?.message ?? String(err)}`);
        }
      };
    });
  } catch (err) {
    showToast(`Overenie zlyhalo: ${err?.message ?? String(err)}`);
  } finally {
    auditTipsBtn.disabled = false;
    auditTipsBtn.textContent = "Overiť vyhodnotenie";
  }
});

// Kontrola 60 / 40 na zverejnených tipoch (2. 11. 2026, Michal): rovnaký výpočet ako „Prehľad a kontrola 60 / 40“
// v Sledovaných, ale ako samostatné tlačidlo s prehľadom a zoznamom tipov, ktoré by neprešli.
document.getElementById("strict6040Btn")?.addEventListener("click", () => {
  const statTips = lastStatTips || [];
  const { pass, fail } = retroStrictSplit(statTips);
  const checked = new Set([...pass, ...fail]);
  const unknown = statTips.filter((t) => !checked.has(t) && !(t.legs && t.legs.length));
  const moved = currentHistoryTips.filter((t) => t.retroStrict && t.watchOnly);
  const sum = (list) => {
    const d = list.filter((t) => t.status === "won" || t.status === "lost");
    const st = marketStats(d);
    return d.length ? `${st.won} z ${d.length} vyšlo${st.withOdds ? ` · ${signed(st.profit, 1)}${NB}j.` : ""}` : list.length ? "zatiaľ nevyhodnotené" : "–";
  };
  const ST = { won: "✓", lost: "✕", void: "↺", pending: "…" };
  const rows = fail
    .slice()
    .sort((a, b) => String(b.matchDate).localeCompare(String(a.matchDate)))
    .map((t) => `<tr><td>${escapeHtml(shortDate(new Date(t.matchDate)))} ${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}<br><b>${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}</b></td><td class="num">${fmtNum(t.probability, 0)}${NB}%</td><td class="num">${probTxt(retroStrictProbability(t))}${NB}%</td><td class="num">${fmtNum(t.odds, 2)}</td><td class="num">${ST[t.status] || ""}</td></tr>`)
    .join("");
  const table = fail.length
    ? `<div class="table-wrap"><table class="bt-table"><thead><tr><th>Neprešli by pri 60 / 40</th><th class="num">Dôvera</th><th class="num">60 / 40</th><th class="num">Kurz</th><th class="num"></th></tr></thead><tbody>${rows}</tbody></table></div>`
    : `<p><b>✓ Všetky overené tipy prejdú aj pri 60 / 40.</b></p>`;
  const modal = openModal(
    `<h3>Kontrola 60 / 40</h3>
    <div class="table-wrap"><table class="bt-table"><tbody>
      <tr><td>Prešli by aj pri 60 / 40</td><td class="num">${pass.length}</td><td class="num">${sum(pass)}</td></tr>
      <tr><td><b>Neprešli by pri 60 / 40</b></td><td class="num">${fail.length}</td><td class="num">${sum(fail)}</td></tr>
      ${unknown.length ? `<tr><td class="faint">Nedá sa overiť (chýba kurz alebo šanca stávkoviek)</td><td class="num">${unknown.length}</td><td class="num">${sum(unknown)}</td></tr>` : ""}
      ${moved.length ? `<tr><td class="faint">Už presunuté do sledovaných</td><td class="num">${moved.length}</td><td class="num">${sum(moved)}</td></tr>` : ""}
    </tbody></table></div>
    ${table}
    <p class="faint small">Šanca pri 60 / 40 sa dopočíta z uloženej dôvery a šance stávkoviek v čase tipu (odhad). Tip prejde, ak má pri 60 / 40 dôveru ${WATCH_BELOW_LABEL} – 80${NB}% a hodnotu aspoň +5${NB}% pri uloženom kurze. Presúvajú sa vždy všetky naraz – výherné aj prehraté – a dá sa to vrátiť.</p>
    <div class="modal-actions">
      ${fail.length ? `<button type="button" class="btn" id="s64Move">Presunúť ${fail.length} do sledovaných</button>` : ""}
      ${moved.length ? `<button type="button" class="btn ghost" id="s64Undo">Vrátiť presunuté (${moved.length})</button>` : ""}
      <button type="button" class="btn ghost" data-close>Zavrieť</button>
    </div>`,
    { wide: true }
  );
  const setWatch = async (list, on) => {
    for (const t of list) await postJson(`/api/tips/${encodeURIComponent(t.id)}/edit`, { watchOnly: on, retroStrict: on });
  };
  document.getElementById("s64Move")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    e.target.textContent = "Presúvam…";
    try { await setWatch(fail, true); showToast(`Presunuté do sledovaných: ${fail.length}`); } catch (err) { showToast(`Presun zlyhal: ${err.message}`); }
    modal?.close?.();
    openTipsHistory();
  });
  document.getElementById("s64Undo")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await setWatch(moved, false); showToast("Tipy vrátené do štatistík."); } catch (err) { showToast(`Vrátenie zlyhalo: ${err.message}`); }
    modal?.close?.();
    openTipsHistory();
  });
});

checkResultsBtn.addEventListener("click", async () => {
  checkResultsBtn.disabled = true;
  checkResultsBtn.textContent = "Kontrolujem…";
  try {
    const tips = await fetchJson("/api/tips/check-results", { method: "POST" });
    renderTipsList(tips);
    showToast("Výsledky skontrolované.");
  } catch (err) {
    showToast(`Kontrola výsledkov zlyhala: ${err.message}`);
  } finally {
    checkResultsBtn.disabled = false;
    checkResultsBtn.textContent = "Skontrolovať výsledky";
  }
});

document.getElementById("clearAllTipsBtn")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (!window.confirm("Naozaj chceš vymazať ÚPLNE VŠETKY uložené tipy (aj už vyhodnotené)? Táto akcia sa nedá vrátiť späť.")) return;
  btn.disabled = true;
  try {
    await fetchJson("/api/tips", { method: "DELETE" });
    renderTipsList([]);
  } catch (err) {
    showToast(`Vymazanie zlyhalo: ${err.message}. Skús to prosím znova.`);
  } finally {
    btn.disabled = false;
  }
});

/** Jednoduché oznamy do Telegramu: najprv výber kanála, potom odoslanie. */
function wireTelegramNotice(btnId, url) {
  const btn = document.getElementById(btnId);
  if (!btn) return; // 3. 11. 2026: tlačidlá Tipy o pár minút / Dnes bez tipu odstránené (Michal)
  btn.addEventListener("click", async () => {
    const target = await askTelegramTarget();
    if (!target) return;
    btn.disabled = true;
    try {
      await postJson(url, { target });
      showToast("Odoslané.");
    } catch (err) {
      showToast(`Odoslanie zlyhalo: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  });
}
wireTelegramNotice("tipsComingBtn", "/api/telegram/tips-coming");
wireTelegramNotice("noTipTodayBtn", "/api/telegram/no-tip-today");

// Obnova tipov z denného súhrnu (/suhrn), ktoré v histórii chýbajú (bez ohľadu na kurz).
async function restoreFromDaily() {
  try {
    const preview = await postJson("/api/tips/restore-from-daily", { dryRun: true });
    if (!preview.count) {
      const sk = preview.skipped || {};
      showToast(`V histórii nič nechýba. Zo súhrnu: už v histórii ${sk.inHistory || 0}, bez výsledku ${sk.noResult || 0}, bez kurzu ${sk.badOdds || 0}.`);
      return;
    }
    const sample = (preview.tips || []).slice(0, 8).map((t) => `${t.day} · ${t.match} · ${t.tip} · ${fmtOdds(t.odds)}`).join("\n");
    const ok = window.confirm(
      `Vrátiť do histórie ${plural(preview.count, "tip", "tipy", "tipov")} z denného súhrnu?\n\nVyhraté: ${preview.won} · Prehraté: ${preview.lost}\nPreskočené – už v histórii: ${preview.skipped?.inHistory ?? 0} · bez výsledku: ${preview.skipped?.noResult ?? 0} · bez kurzu: ${preview.skipped?.badOdds ?? 0}\n\n${sample}${preview.count > 8 ? "\n…" : ""}`
    );
    if (!ok) return;
    const done = await postJson("/api/tips/restore-from-daily", {});
    showToast(`Obnovené: ${plural(done.count, "tip", "tipy", "tipov")}.`);
  } catch (err) {
    showToast(`Obnova zlyhala: ${err.message}`);
  }
  openTipsHistory();
}
document.getElementById("restoreDailyBtn")?.addEventListener("click", () => restoreFromDaily());

// ---- Oprava tipu v histórii (výsledok, kurz, pri tikete výsledky zápasov) ----
const STATUS_OPTIONS = [
  ["won", "✓ Vyšiel"],
  ["lost", "✗ Nevyšiel"],
  ["void", "↩ Vrátený"],
  ["pending", "⏳ Čaká"],
];
const STATUS_TEXT = { won: "✓ Vyšiel", lost: "✗ Nevyšiel", void: "↩ Vrátený", pending: "⏳ Čaká" };
function statusSelect(attr, value) {
  return `<select ${attr}>${STATUS_OPTIONS.map(([v, l]) => `<option value="${v}"${v === value ? " selected" : ""}>${l}</option>`).join("")}</select>`;
}
function ticketStatusFrom(statuses) {
  if (statuses.includes("lost")) return "lost";
  if (statuses.includes("pending")) return "pending";
  if (statuses.every((x) => x === "void")) return "void";
  return "won";
}

function openEditTip(tip) {
  const isTicket = Array.isArray(tip.legs) && tip.legs.length > 0;
  const title = isTicket
    ? `🎫 Tiket (${plural(tip.legs.length, "zápas", "zápasy", "zápasov")})`
    : `${escapeHtml(translateTeamName(tip.homeTeam))} – ${escapeHtml(translateTeamName(tip.awayTeam))}<br>${escapeHtml(tip.market)}: ${escapeHtml(translateNamesInText(tip.selection, tip.homeTeam, tip.awayTeam))}`;
  const legsHtml = isTicket
    ? tip.legs
        .map(
          (l, i) => `<div class="edit-leg">
            <div>${escapeHtml(translateTeamName(l.homeTeam))} – ${escapeHtml(translateTeamName(l.awayTeam))}<br><span class="faint small">${escapeHtml(l.market)}: ${escapeHtml(translateNamesInText(l.selection, l.homeTeam, l.awayTeam))}</span></div>
            ${statusSelect(`data-leg="${i}"`, l.status)}
          </div>`
        )
        .join("")
    : "";
  const m = openModal(`
    <h3>Upraviť tip</h3>
    <p class="muted small">${title}</p>
    ${isTicket
      ? `<div class="edit-legs">${legsHtml}</div><p class="small">Výsledok tiketu: <b data-ticket-status></b> <span class="faint">(vypočíta sa zo zápasov)</span></p>`
      : `<label class="fld">Výsledok ${statusSelect("data-status", tip.status)}</label>`}
    ${isTicket || !/\d/.test(String(tip.selection || "")) ? "" : `<label class="fld">Hranica zo stávkovky <input type="text" data-line inputmode="text" value="${escapeHtml((String(tip.selection).match(/([+\-−]?\d+(?:[.,]\d+)?)(?!.*\d)/) || [])[1] || "")}" placeholder="napr. +0,5 alebo 2,5" /><span class="faint small">pri handicape so znamienkom + alebo -</span></label>`}
    <label class="fld">Kurz <input type="text" data-odds inputmode="decimal" value="${typeof tip.odds === "number" && tip.odds > 1 ? String(tip.odds).replace(".", ",") : ""}" placeholder="napr. 1,75" /></label>
    ${isTicket ? "" : `<label class="small"><input type="checkbox" data-watch${tip.watchOnly ? " checked" : ""} /> Len sledovať <span class="faint">(nerátá sa do štatistík ani na web)</span></label>`}
    <p class="faint small form-msg" data-msg></p>
    <div class="modal-actions">
      <button type="button" class="btn ghost" data-close>Zrušiť</button>
      <button type="button" class="btn" data-save>Uložiť opravu</button>
    </div>`);
  const el = m.el;
  const legStatuses = () => (isTicket ? tip.legs.map((_, i) => el.querySelector(`[data-leg="${i}"]`).value) : []);
  const refresh = () => {
    if (isTicket) el.querySelector("[data-ticket-status]").textContent = STATUS_TEXT[ticketStatusFrom(legStatuses())];
  };
  el.querySelectorAll("[data-leg]").forEach((s) => s.addEventListener("change", refresh));
  refresh();
  const saveBtn = el.querySelector("[data-save]");
  saveBtn.onclick = async () => {
    const oddsText = String(el.querySelector("[data-odds]").value).trim().replace(",", ".");
    const odds = oddsText === "" ? null : parseFloat(oddsText);
    if (odds !== null && !(odds > 1)) {
      el.querySelector("[data-msg]").textContent = "Kurz musí byť číslo väčšie ako 1 (napr. 1,75) alebo nechaj políčko prázdne.";
      return;
    }
    const edit = { odds };
    const lineEl = el.querySelector("[data-line]");
    if (lineEl && lineEl.value.trim()) edit.line = lineEl.value.trim();
    if (isTicket) edit.legs = legStatuses().map((status) => ({ status }));
    else {
      edit.status = el.querySelector("[data-status]").value;
      edit.watchOnly = el.querySelector("[data-watch]").checked;
    }
    saveBtn.disabled = true;
    try {
      await postJson(`/api/tips/${encodeURIComponent(tip.id)}/edit`, edit);
      m.close();
      showToast("Tip upravený.");
      openTipsHistory();
    } catch (err) {
      el.querySelector("[data-msg]").textContent = `Uloženie zlyhalo: ${err?.message ?? String(err)}`;
      saveBtn.disabled = false;
    }
  };
}

// ---- Doplnenie odohraného tipu (tip poslaný klientom, ktorý v TipRadare chýba) ----
const MANUAL_MARKETS = ["Góly každého tímu", "Rohy každého tímu", "Strely v zápase", "Góly domácich", "Góly hostí", "Rohy", "Rohy domácich", "Rohy hostí", "Karty", "Karty domácich", "Karty hostí", "Strely na bránu", "Strely na bránu domácich", "Strely na bránu hostí", "Fauly", "Góly v 1. polčase", "Góly v 2. polčase", "Karty v 1. polčase", "Karty v 2. polčase", "Vyššie držanie lopty"];
let manualLastDate = "";

/** Pravidlá odporúčaného tipu pre ručne doplnený tip – vráti dôvod zamietnutia alebo "". */
function manualTipProblem(p, odds, market) {
  if (!(p > 0) || !(odds > 1)) return "";
  // 1. 1. 2027: hranica podľa druhu stávky (fauly a handicapy od 60 %, ostatné od 72 %) – rovnako ako server.
  if (p < clientMinProb(market)) return `dôvera ${fmtNum(p, 0)}${NB}% je pod ${clientMinProb(market)}${NB}%`;
  if (p > 80) return `dôvera ${fmtNum(p, 0)}${NB}% je nad 80${NB}%`;
  const need = minOddsFor({ probability: p, market });
  if (odds < need) return `pri dôvere ${fmtNum(p, 0)}${NB}% treba kurz aspoň ${fmtOdds(need)}, zadaný je ${fmtOdds(odds)}`;
  if ((p / 100) * odds > MAX_EV) return "podozrivo vysoká hodnota (nad +25 %)";
  return "";
}

function openManualTip() {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const m = openModal(`
    <h3>Doplniť odohraný tip</h3>
    <p class="muted small">Pre tipy, ktoré si klientom poslal, ale v TipRadare nie sú uložené. Tip sa uloží rovno s výsledkom a započíta sa do štatistík aj do čísel na prezentačnej stránke.</p>
    <div class="form-grid">
      <label class="fld">Dátum zápasu<input type="date" data-mt="date" /></label>
      <label class="fld">Čas výkopu<input type="time" data-mt="time" title="Čas výkopu (voliteľné)" /></label>
      <label class="fld">Domáci<input type="text" data-mt="home" placeholder="napr. Česko" /></label>
      <label class="fld">Hostia<input type="text" data-mt="away" placeholder="napr. Chorvátsko" /></label>
      <label class="fld">Trh<select data-mt="market">${MANUAL_MARKETS.map((x) => `<option>${x}</option>`).join("")}</select></label>
      <label class="fld">Tip<input type="text" data-mt="selection" placeholder="napr. Nad 2,5" /></label>
      <label class="fld">Kurz<input type="text" data-mt="odds" inputmode="decimal" placeholder="napr. 1,67" /></label>
      <label class="fld">Dôvera %<input type="text" data-mt="prob" inputmode="decimal" placeholder="napr. 70" /></label>
      <label class="fld">Výsledok<select data-mt="result"><option value="won">✓ Vyšiel</option><option value="lost">✗ Nevyšiel</option><option value="void">↩ Vrátený</option></select></label>
    </div>
    <p class="small" data-mt="check"></p>
    <label class="small"><input type="checkbox" data-mt="watch" /> Len sledovať <span class="faint">(nerátá sa do štatistík ani na web)</span></label>
    <p class="small form-msg" data-mt="msg"></p>
    <div class="modal-actions">
      <button type="button" class="btn ghost" data-close>Zavrieť</button>
      <button type="button" class="btn" data-mt="save">Uložiť tip</button>
    </div>`, { wide: true, onClose: () => openTipsHistory() });
  const q = (k) => m.el.querySelector(`[data-mt="${k}"]`);
  q("date").value = manualLastDate || isoDay(y);
  // Rovnaká kontrola ako pri tipoch z modelu – tip, ktorý by model nepustil, ide len medzi sledované.
  const checkNow = () => {
    const odds = parseFloat(String(q("odds").value).replace(",", "."));
    const p = parseFloat(String(q("prob").value).replace(",", ".").replace("%", ""));
    const why = manualTipProblem(p, odds, q("market").value);
    const box = q("watch");
    if (!(odds > 1) || !(p > 0)) { q("check").textContent = ""; box.disabled = false; return; }
    // Skúšobné pásmo 65 – 69 %: kurz sa kontroluje rovnako, ale tip ide aj tak len medzi sledované.
    const trial = false;
    const need = `pri ${fmtNum(p, 0)}${NB}% treba kurz aspoň ${fmtOdds(minOddsFor({ probability: p, market: q("market").value }))}`;
    q("check").textContent = why
      ? `✗ Model by tip nepustil: ${why}. Uloží sa len medzi sledované.`
      : trial
        ? `✓ Kurz je v poriadku (${need}). Dôvera je v skúšobnom pásme 65 – 69${NB}%, tip sa uloží medzi sledované.`
        : `✓ Tip prešiel kontrolou modelu (${need}).`;
    q("check").className = `small ${why ? "loss" : "win"}`;
    box.checked = !!why || trial;
    box.disabled = !!why || trial;
  };
  q("prob").addEventListener("input", checkNow);
  q("odds").addEventListener("input", checkNow);
  q("market").addEventListener("change", checkNow);
  const msg = (t, ok) => { q("msg").textContent = t; q("msg").className = `small form-msg ${ok ? "win" : "loss"}`; };
  q("save").onclick = async () => {
    const date = q("date").value;
    const home = q("home").value.trim();
    const away = q("away").value.trim();
    const selection = q("selection").value.trim();
    const odds = parseFloat(String(q("odds").value).replace(",", "."));
    const probInput = parseFloat(String(q("prob").value).replace(",", ".").replace("%", ""));
    if (!date || !home || !away || !selection) { msg("Vyplň dátum, oba tímy a tip."); return; }
    if (!(odds > 1)) { msg("Zadaj kurz väčší ako 1 (napr. 1,67)."); return; }
    if (!(probInput > 0 && probInput <= 100)) { msg("Zadaj dôveru modelu v % (napr. 70), aby sa dal tip skontrolovať."); return; }
    const kickoff = new Date(`${date}T${q("time").value || "12:00"}:00`);
    if (kickoff.getTime() > Date.now()) { msg("Tento formulár je len pre odohrané zápasy. Tipy pred zápasom ukladaj z analýzy zápasu."); return; }
    const probability = probInput > 0 && probInput <= 100 ? probInput : Math.round(10000 / odds) / 100;
    const tip = {
      id: `manual-${Date.now()}`,
      fixtureId: 0,
      leagueId: 0,
      season: kickoff.getFullYear(),
      leagueName: "",
      homeTeam: home,
      awayTeam: away,
      matchDate: kickoff.toISOString(),
      market: q("market").value,
      selection,
      probability,
      odds: Math.round(odds * 100) / 100,
      manualEntry: true,
      savedAt: new Date().toISOString(),
      status: q("result").value,
    };
    // Dôvera pod 68 % patrí do skúšobného pásma – aj zabudnutý tip ide len medzi sledované.
    if (q("watch").checked || manualTipProblem(probInput, odds, q("market").value)) tip.watchOnly = true;
    if (!(probInput > 0 && probInput <= 100)) tip.probabilityEstimated = true;
    q("save").disabled = true;
    try {
      await postJson("/api/tips", { ...tip, clientConfirmed: true }); // ručný formulár – vypĺňa ho Michal sám
      manualLastDate = date;
      msg(`✓ Uložené${tip.watchOnly ? " medzi sledované" : " do štatistík"}: ${home} – ${away}, ${tip.market}: ${selection}. Môžeš pridať ďalší tip.`, true);
      ["home", "away", "selection", "odds", "prob"].forEach((k) => { q(k).value = ""; });
      q("watch").checked = false;
      q("watch").disabled = false;
      q("check").textContent = "";
      q("home").focus();
    } catch (err) {
      msg(`Uloženie zlyhalo: ${err?.message ?? String(err)}`);
    } finally {
      q("save").disabled = false;
    }
  };
}
document.getElementById("manualTipBtn").addEventListener("click", () => openManualTip());

// ---- Poslať tipy dňa naraz (z histórie do Telegramu) ----
function tipDayKey(iso) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bratislava" }).format(d);
}
function tipTimeLabel(iso) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleTimeString("sk-SK", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bratislava" });
}
function openSendDayTips() {
  const m = openModal(`
    <h3>Poslať tipy dňa do Telegramu</h3>
    <label class="inline-field">Deň <input type="date" data-day></label>
    <div class="send-list" data-list></div>
    <p class="faint small" data-info></p>
    <div class="modal-actions wrap">
      <button type="button" class="btn ghost" data-close>Zavrieť</button>
      <button type="button" class="btn" data-target="free">★ Poslať do FREE</button>
      <button type="button" class="btn" data-target="premium">◆ Poslať do členského kanála</button>
    </div>`, { wide: true });
  const el = m.el;
  const dayInput = el.querySelector("[data-day]");
  const listEl = el.querySelector("[data-list]");
  const infoEl = el.querySelector("[data-info]");
  // Predvolene dnešok; ak dnes nič nečaká, najbližší deň s čakajúcimi tipmi.
  const today = tipDayKey(new Date().toISOString());
  const nextDays = currentHistoryTips
    .filter((t) => t.status === "pending" && !t.archived && !t.watchOnly)
    .map((t) => tipDayKey(t.matchDate))
    .filter((d) => d >= today)
    .sort();
  dayInput.value = nextDays.includes(today) || !nextDays.length ? today : nextDays[0];
  let dayTipsList = [];
  const selected = () => Array.from(listEl.querySelectorAll("input[type=checkbox]:checked")).map((c) => c.value);
  const updateInfo = () => {
    const n = selected().length;
    infoEl.textContent = dayTipsList.length ? `Vybrané: ${n} z ${dayTipsList.length}. Pôjdu ako samostatné správy, zoradené podľa času výkopu.` : "";
    el.querySelectorAll("[data-target]").forEach((b) => (b.disabled = n === 0));
  };
  const render = () => {
    dayTipsList = currentHistoryTips
      .filter((t) => t.status === "pending" && !t.archived && !t.watchOnly && tipDayKey(t.matchDate) === dayInput.value)
      .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());
    if (!dayTipsList.length) {
      listEl.innerHTML = `<p class="empty">V tento deň nie sú v histórii žiadne čakajúce tipy.</p>`;
      updateInfo();
      return;
    }
    listEl.innerHTML = dayTipsList
      .map((t) => {
        const sent = (t.telegramMessages || []).length > 0;
        const isTicket = t.legs && t.legs.length;
        const title = isTicket
          ? `🎫 Tiket (${plural(t.legs.length, "tip", "tipy", "tipov")}) · ${fmtNum(t.probability, 1)}${NB}%`
          : `${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}`;
        const sub = isTicket
          ? t.legs.map((l) => `${escapeHtml(translateTeamName(l.homeTeam))} – ${escapeHtml(translateTeamName(l.awayTeam))}`).join(" · ")
          : `${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))} · ${Number(t.probability).toFixed(0)}${NB}%${typeof t.odds === "number" && t.odds > 1 ? ` · kurz ${fmtNum(t.odds, 2)}` : ""}`;
        return `<label class="send-row">
          <input type="checkbox" value="${escapeHtml(t.id)}" ${sent ? "" : "checked"}>
          <span><b>${tipTimeLabel(t.matchDate)} · ${title}</b>${sent ? ` <span class="faint small">· už odoslaný</span>` : ""}<br><span class="muted small">${sub}</span></span>
        </label>`;
      })
      .join("");
    listEl.querySelectorAll("input[type=checkbox]").forEach((c) => c.addEventListener("change", updateInfo));
    updateInfo();
  };
  dayInput.addEventListener("change", render);
  el.querySelectorAll("[data-target]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const ids = selected();
      if (!ids.length) return;
      const channel = btn.dataset.target === "free" ? "kanála FREE" : "členského kanála";
      if (!window.confirm(`Poslať ${plural(ids.length, "tip", "tipy", "tipov")} do ${channel}?`)) return;
      el.querySelectorAll("button").forEach((b) => (b.disabled = true));
      infoEl.textContent = "Posielam…";
      try {
        const r = await postJson("/api/telegram/send-tips", { ids, target: btn.dataset.target });
        showToast(`Odoslané: ${r.sent}.` + (r.failed ? ` Neodišlo: ${r.failed}.` : ""));
        m.close();
        openTipsHistory();
      } catch (err) {
        showToast(`Odoslanie zlyhalo: ${err.message}`);
        el.querySelectorAll("button").forEach((b) => (b.disabled = false));
        updateInfo();
      }
    })
  );
  render();
}
document.getElementById("sendDayTipsBtn")?.addEventListener("click", () => openSendDayTips());

// ---- Mesačný report (tipy daného mesiaca, s odoslaním do Telegramu) ----
function shiftMonth(month, delta) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}
function openMonthlyReport(startMonth) {
  const m = openModal(`
    <div class="monthly-head">
      <button type="button" class="btn ghost xs" data-m="-1" aria-label="Predošlý mesiac">‹</button>
      <h3 data-title>Mesačný report</h3>
      <button type="button" class="btn ghost xs" data-m="1" aria-label="Ďalší mesiac">›</button>
    </div>
    <div data-body><p class="empty">Načítavam…</p></div>
    <div class="modal-actions">
      <button type="button" class="btn ghost" data-close>Zavrieť</button>
      <button type="button" class="btn" data-send>Odoslať do Telegramu</button>
    </div>`, { wide: true });
  const body = m.el.querySelector("[data-body]");
  const title = m.el.querySelector("[data-title]");
  let current = startMonth || null;
  let loaded = null;
  async function load() {
    body.innerHTML = `<p class="empty">Načítavam…</p>`;
    try {
      const r = await fetchJson(`/api/reports/monthly${current ? `?month=${encodeURIComponent(current)}` : ""}`);
      loaded = r;
      current = r.month;
      title.textContent = `Mesačný report – ${r.label}`;
      if (!r.resolved) {
        body.innerHTML = `<p class="empty">V tomto mesiaci zatiaľ nie sú vyhodnotené žiadne tipy.${r.pending ? ` Ešte sa hrá: ${r.pending}.` : ""}</p>`;
        return;
      }
      const card = (label, value, cls) => `<div><small>${label}</small><b class="${cls || ""}">${value}</b></div>`;
      body.innerHTML = `
        <div class="kv-grid big">
          ${card("Úspešnosť", `${fmtNum(r.rate, 0)}${NB}%`)}
          ${card("Vyšlo / nevyšlo", `<span class="win">${r.won}</span> / <span class="loss">${r.lost}</span>`)}
          ${r.profit != null ? card("Zisk", `${signed(r.profit, 1)}${NB}j.`, r.profit >= 0 ? "g" : "l") : ""}
          ${r.roi != null ? card("ROI", `${signed(r.roi, 0)}${NB}%`, r.roi >= 0 ? "g" : "l") : ""}
          ${r.avgOdds != null ? card("Priemerný kurz", fmtNum(r.avgOdds, 2)) : ""}
          ${r.bestStreak >= 2 ? card("Séria výhier", r.bestStreak) : ""}
        </div>
        <p class="faint small">${r.voided ? `Vrátené: ${r.voided}. ` : ""}${r.pending ? `Ešte sa hrá: ${r.pending}. ` : ""}${r.bestDay ? `Najlepší deň: ${escapeHtml(r.bestDay.day)} (${signed(r.bestDay.profit, 1)}${NB}j.). ` : ""}${r.oddsCount < r.resolved ? `Zisk je z ${r.oddsCount} tipov so známym kurzom.` : ""}</p>
        <h4 class="ct">Podľa trhov</h4>
        ${(r.byMarket || []).map((b) => `
          <div class="mb-row">
            <div class="mb-top"><span class="mb-name">${escapeHtml(b.market)}</span><span class="mb-num">${b.promised != null ? `<span class="faint" title="Priemerná dôvera modelu pri ${b.promisedCount} tipoch">model sľuboval ${fmtNum(b.promised, 0)}${NB}% · </span>` : ""}${b.won} z ${b.total} · <b>${fmtNum(b.rate, 0)}${NB}%</b></span></div>
            <div class="bar mb-bar"><i style="width:${Math.round(b.rate)}%"></i></div>
          </div>`).join("")}
        <div data-model><p class="faint small">Načítavam stav modelu…</p></div>`;
      renderModelHealth(body.querySelector("[data-model]"));
    } catch (err) {
      body.innerHTML = `<p class="empty">Súhrn sa nepodarilo načítať: ${escapeHtml(err.message || String(err))}</p>`;
    }
  }
  m.el.querySelectorAll("[data-m]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!current) return;
      current = shiftMonth(current, Number(b.dataset.m));
      load();
    })
  );
  m.el.querySelector("[data-send]").addEventListener("click", async () => {
    if (!loaded) return;
    const target = await askTelegramTarget();
    if (!target) return;
    try {
      await postJson("/api/telegram/monthly-report", { month: loaded.month, target });
      showToast("Mesačný súhrn odoslaný.");
    } catch (err) {
      showToast(`Odoslanie zlyhalo: ${err.message}`);
    }
  });
  load();
}
/**
 * Model (21. 10. 2026) – len pre Michala, do Telegramu nejde:
 *  - nový model (xG, únava, doma/vonku) oproti súčasnému + prepínač,
 *  - stav trhov: automatické vypnutie slabého trhu (30+ tipov) a oprava presnosti (50+ tipov).
 */
async function renderModelHealth(el) {
  if (!el) return;
  try {
    const d = await fetchJson("/api/model/health");
    const nm = d.newModel || {};
    const err = (v) => (v == null ? "–" : fmtNum(v * 100, 1));
    const tipsTxt = (r) => (r.tips ? `${r.won} z ${r.tips} (${fmtNum(r.hitRate, 0)}${NB}%), ${signed(r.profit, 1)}${NB}j.` : "žiadny tip");
    const enough = (nm.settledPicks || 0) >= 300;
    let better = null;
    if (nm.current && nm.novy && nm.current.brier != null && nm.novy.brier != null)
      better = nm.novy.brier < nm.current.brier - 0.0005 ? "novy" : nm.novy.brier > nm.current.brier + 0.0005 ? "current" : "same";
    const verdict = !nm.settledPicks
      ? "Zatiaľ žiadny vyhodnotený odhad – čísla pribudnú po odohraní zápasov."
      : !enough
      ? `Vyhodnotené odhady: ${nm.settledPicks}. Na spoľahlivý záver treba aspoň 300 (asi 3 – 4 týždne).`
      : better === "novy"
      ? `<b class="g">Nový model je presnejší</b> (${nm.settledPicks} vyhodnotených odhadov).`
      : better === "current"
      ? `<b>Súčasný model je presnejší</b> – nový zatiaľ nezapínaj (${nm.settledPicks} odhadov).`
      : `Oba modely sú rovnako presné (${nm.settledPicks} odhadov).`;
    const markets = (nm.byMarket || []).filter((x) => x.picks >= 10)
      .map((x) => `<tr><td>${escapeHtml(x.market)}</td><td class="num">${x.picks}</td><td class="num">${err(x.current)}</td><td class="num ${x.novy < x.current - 0.0005 ? "bt-good" : x.novy > x.current + 0.0005 ? "bt-bad" : ""}">${err(x.novy)}</td></tr>`).join("");
    // Skúška opravy rohov domácich (29. 10. 2026) – len sledovanie, o zapnutí sa rozhodne 1. 12.
    const hc = d.homeCorners || {};
    const hcEnough = (hc.settledPicks || 0) >= 100;
    const hcBest = (hc.rows || []).filter((r) => r.brier != null).reduce((a, r) => (!a || r.brier < a.brier - 0.0005 ? r : a), null);
    const hcRows = (hc.rows || []).map((r) => {
      const label = r.k === 1 ? "dnes (bez opravy)" : `oprava × ${fmtNum(r.k, 2)}${r.k === hc.proposedK ? " – navrhnutá" : ""}`;
      const promise = r.tips ? `${fmtNum(r.promised, 0)} → ${fmtNum(r.hitRate, 0)}${NB}%` : "–";
      return `<tr><td>${label}${hcEnough && hcBest && hcBest.k === r.k ? " ★" : ""}</td><td class="num">${err(r.brier)}</td><td class="num">${promise}</td><td class="num">${tipsTxt(r)}</td></tr>`;
    }).join("");
    const hcSides = (hc.sides || []).map((x) => `${x.side === "Over" ? "nad" : "pod"} ${fmtNum(x.promised, 0)} → ${fmtNum(x.actual, 0)}${NB}% (${x.picks})`).join(", ");
    const hcVerdict = !hc.settledPicks
      ? "Zatiaľ žiadny vyhodnotený odhad rohov domácich."
      : !hcEnough
      ? `Vyhodnotené odhady: ${hc.settledPicks} – na záver treba aspoň 100.`
      : hcBest && hcBest.k < 1
      ? `<b class="g">Oprava × ${fmtNum(hcBest.k, 2)} by percentá spresnila</b> (${hc.settledPicks} odhadov).`
      : `<b>Dnešný model sedí</b> – opravu netreba (${hc.settledPicks} odhadov).`;
    const homeCornersHtml = `
      <h4 class="ct">Rohy domácich – skúška opravy</h4>
      <p class="small">Spätné testy ukázali, že rohy domácich vychádzajú o 2 – 3 body horšie, než model sľubuje. Oprava beží <b>len v sledovaní</b>, ostré tipy sa nemenia. ${hcVerdict}${hcSides ? ` Dnes po stranách: ${hcSides}.` : ""}</p>
      ${hc.settledPicks ? `<div class="table-wrap"><table class="bt-table"><thead><tr><th></th><th class="num" title="Ako ďaleko boli percentá od reality (× 100). Nižšie = presnejšie.">Chyba</th><th class="num" title="Tipy, ktoré by prešli: priemerná dôvera → skutočná úspešnosť">Sľuboval → vyšlo</th><th class="num">Tipy, ktoré by prešli</th></tr></thead><tbody>${hcRows}</tbody></table></div>` : ""}`;
    const rows = (d.rows || []).map((r) => {
      const status = r.disabled
        ? `<b class="l" title="${escapeHtml(r.disabledReason || "")}">vypnutý</b>`
        : r.window >= d.thresholds.disableMin ? `<span class="g">aktívny</span>` : `<span class="faint">zbiera dáta (${r.window}/${d.thresholds.disableMin})</span>`;
      const cal = r.k == null
        ? "–"
        : r.calibrationActive
        ? `<b>× ${fmtNum(r.k, 2)}</b>`
        : r.k === 1 ? (r.calTips >= d.thresholds.calibrationMin ? "netreba" : `<span class="faint">netreba (${r.calTips}/${d.thresholds.calibrationMin})</span>`)
        : `<span class="faint">× ${fmtNum(r.k, 2)} od ${d.thresholds.calibrationMin} tipov (${r.calTips})</span>`;
      const promise = r.promised != null ? `${fmtNum(r.promised, 0)} → ${fmtNum(r.actual, 0)}${NB}%` : "–";
      return `<tr><td>${escapeHtml(r.label)}</td><td class="num">${r.tips}</td><td class="num">${promise}</td><td class="num ${r.windowProfit >= 0 ? "g" : "l"}">${r.window ? `${signed(r.windowProfit, 1)}${NB}j.` : "–"}</td><td class="num">${r.avgClv == null ? "–" : `${signed(r.avgClv, 1)}${NB}% (${r.clvCount})`}</td><td>${status}</td><td class="num">${cal}</td></tr>`;
    }).join("");
    el.innerHTML = `
      <h4 class="ct">Model – len pre teba</h4>
      <p class="small"><b class="gold">Nový model</b> (xG, únava a rotácia, doma / vonku) beží potichu vedľa súčasného. ${verdict}</p>
      ${nm.settledPicks ? `<div class="table-wrap"><table class="bt-table"><thead><tr><th></th><th class="num" title="Ako ďaleko boli percentá od reality (× 100). Nižšie = presnejšie.">Chyba</th><th class="num">Tipy, ktoré by prešli</th></tr></thead><tbody>
        <tr><td>Súčasný model${enough && better === "current" ? " ★" : ""}</td><td class="num">${err(nm.current.brier)}</td><td class="num">${tipsTxt(nm.current)}</td></tr>
        <tr><td>Nový model${enough && better === "novy" ? " ★" : ""}</td><td class="num">${err(nm.novy.brier)}</td><td class="num">${tipsTxt(nm.novy)}</td></tr>
      </tbody></table></div>` : ""}
      ${markets ? `<details class="inner-details"><summary>Podľa trhov</summary><div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Odhady</th><th class="num">Chyba – súčasný</th><th class="num">Chyba – nový</th></tr></thead><tbody>${markets}</tbody></table></div></details>` : ""}
      <p class="small">Tipy teraz vyberá: <b>${nm.active ? "nový model" : "súčasný model"}</b>
        <button type="button" class="btn ghost xs" data-toggle-model>${nm.active ? "Vrátiť súčasný model" : "Zapnúť nový model"}</button></p>
      ${homeCornersHtml}
      <h4 class="ct">Trhy: sľuboval → vyšlo</h4>
      ${rows ? `<div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Tipy</th><th class="num" title="Priemerná dôvera modelu → skutočná úspešnosť (posledných najviac 100 tipov)">Sľuboval → vyšlo</th><th class="num" title="Posledných najviac ${d.thresholds.disableWindow} tipov">Zisk</th><th class="num" title="Priemerný uzatvárací kurz (počet tipov)">Uzatvárací kurz</th><th>Stav</th><th class="num">Oprava</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="faint small">Zatiaľ žiadne vyhodnotené tipy.</p>`}
      <p class="faint small">Trh sa sám vypne, keď má aspoň ${d.thresholds.disableMin} tipov a za posledných ${d.thresholds.disableWindow} je bez zisku a bez lepšieho uzatváracieho kurzu – a sám sa znova zapne, keď sa mu opäť darí. Oprava presnosti sa zapne sama od ${d.thresholds.calibrationMin} tipov trhu. O každej zmene ti príde správa na Telegram.</p>`;
    const btn = el.querySelector("[data-toggle-model]");
    if (btn)
      btn.addEventListener("click", async () => {
        const next = !nm.active;
        if (next && !enough && !confirm("Porovnanie ešte nemá dosť vyhodnotených odhadov (aspoň 300). Naozaj zapnúť nový model?")) return;
        btn.disabled = true;
        try {
          await postJson("/api/model/new-model", { active: next });
          showToast(next ? "Tipy odteraz vyberá nový model." : "Tipy znova vyberá súčasný model.");
          renderModelHealth(el);
        } catch (e) {
          showToast(`Nepodarilo sa: ${e.message}`);
          btn.disabled = false;
        }
      });
  } catch (e) {
    el.innerHTML = `<p class="faint small">Stav modelu sa nepodarilo načítať.</p>`;
  }
}
document.getElementById("monthlyReportBtn")?.addEventListener("click", () => openMonthlyReport());
document.getElementById("openMonthlyBtn2")?.addEventListener("click", () => openMonthlyReport());

// ---- Uzatvárací kurz (CLV): bol kurz pri zverejnení tipu lepší ako tesne pred výkopom? ----
async function renderClvSummary() {
  const el = document.getElementById("clvSummary");
  try {
    const d = await fetchJson("/api/clv/summary");
    if (!d || (!d.total && !d.pending && !(d.shadow && d.shadow.total))) { el.textContent = ""; return; }
    const sign = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1).replace(".", ",") + NB + "%";
    const tie = fmtNum(d.tieThreshold ?? 0.5, 1);
    // Meranie (20. 10. 2026): lepší / bez zmeny (pod ±0,5 %) / horší; kde sú kurzy oboch strán, bez marže.
    const split = (x) => `lepší <b class="g">${x.beat}</b> · bez zmeny <b>${x.tie ?? 0}</b> · horší <b class="l">${x.worse}</b>`;
    let t = `<b class="gold">Uzatvárací kurz:</b> `;
    if (d.total) {
      t += `z <b>${d.total}</b> tipov: ${split(d)}. `;
      t += `Priemerne sme mali o <b class="${d.avgClv >= 0 ? "g" : "l"}">${sign(d.avgClv)}</b> lepší kurz ako tesne pred zápasom`;
      t += d.byProbability ? ` (${d.byProbability} z ${d.total} porovnané bez marže stávkoviek).` : ".";
      const markets = (d.byMarket || []).filter((x) => x.total >= 3);
      if (markets.length) t += ` Podľa trhov: ${markets.map((x) => `${escapeHtml(x.market)} ${sign(x.avgClv)} (${x.total})`).join(", ")}.`;
    } else {
      t += `zatiaľ žiadny tip so zisteným kurzom tesne pred výkopom.`;
    }
    if (d.pending) t += ` Čaká: ${d.pending}.`;
    const sh = d.shadow;
    if (sh && (sh.total || sh.pending)) {
      t += `<br><b class="gold">Uzatvárací kurz vyradených tipov:</b> `;
      if (sh.total) {
        t += `z <b>${sh.total}</b>: ${split(sh)}, priemer <b class="${sh.avgClv >= 0 ? "g" : "l"}">${sign(sh.avgClv)}</b>.`;
        const reasons = (sh.byReason || []).filter((x) => x.total >= 1);
        if (reasons.length)
          t += `<details class="inner-details"><summary>Podľa dôvodu vyradenia</summary><div class="table-wrap"><table class="bt-table"><thead><tr><th>Dôvod</th><th class="num">Tipy</th><th class="num">Lepší / bez zmeny / horší</th><th class="num">Priemer</th></tr></thead><tbody>${reasons
            .map((x) => `<tr><td>${escapeHtml(shadowReasonLabel(x.reason))}</td><td class="num">${x.total}</td><td class="num">${x.beat} / ${x.tie} / ${x.worse}</td><td class="num">${x.avgClv == null ? "–" : sign(x.avgClv)}</td></tr>`)
            .join("")}</tbody></table></div></details>`;
      } else {
        t += `zatiaľ žiadny so zisteným kurzom pred výkopom.`;
      }
      if (sh.pending) t += ` Čaká: ${sh.pending}.`;
    }
    el.innerHTML = t;
    el.title = `Ak je kurz pri zverejnení tipu dlhodobo vyšší ako tesne pred výkopom, model predbieha stávkovky – to je spoľahlivejší znak kvality ako samotná úspešnosť pri malom počte tipov. Rozdiel pod ±${tie} % sa ráta ako bez zmeny.`;
  } catch {
    el.textContent = "";
  }
}

// ---- Tichá evidencia tipov vyradených pre rozpor so stávkovkami ----
// Dôvody vyradenia z tichej evidencie (kódy z predictor.ts, 20. 10. 2026).
const SHADOW_REASON_LABEL = {
  conflict: "rozpor so stávkovkami",
  ev_high: "podozrivo vysoká hodnota (nad +25 %)",
  ev_high_few_games: "vysoká hodnota pri málo dátach",
  ev_low: "nízka hodnota (pod +5 %)",
  min_odds: `kurz pod ${fmtNum(MIN_ODDS, 2)}`,
  one_bookmaker: "kurz len od jednej stávkovky",
  band_low: "dôvera pod pásmom (pod 70 %, do 2. 11. pod 68 %, 21. 10. a 23. – 24. 10. pod 65 %)",
  band_high: "dôvera nad 80 %",
  category_lower_ev: "iná hranica trhu mala vyššiu hodnotu",
  neighbor_no_value: "hodnota len na jednej hranici, susedná bez hodnoty",
  match_lower_ev: "iný tip rovnakého typu zo zápasu mal vyššiu dôveru",
  market_disabled: "trh dočasne vypnutý (slabé výsledky)",
  market_excluded: "trh neodporúčame",
  line_too_high: "príliš vysoká hranica rohov",
  manual_far_line: "rohy/karty bez kurzu – minimálny kurz sa nedá dostať",
  few_games: "málo odohraných zápasov",
  no_market_odds: "trh bez kurzu",
  no_odds: "zápas bez kurzov",
  unknown: "neznámy",
};
function shadowReasonLabel(code) {
  return SHADOW_REASON_LABEL[code] || code || "neznámy";
}
/** Kompaktná tabuľka skupín tichej evidencie (dôvod alebo rozdiel model − stávkovky). */
function shadowTableHtml(rows, firstCol, labelOf) {
  const p = (v) => (v == null ? "–" : `${Math.round(v)}${NB}%`);
  const body = rows
    .map((r) => `<tr><td>${escapeHtml(labelOf(r.key))}</td><td class="num">${r.count}</td><td class="num">${r.settled ? `${r.won}/${r.settled}` : "–"}</td><td class="num">${p(r.hitRate)}</td><td class="num">${p(r.avgModel)}</td><td class="num">${p(r.avgMarket)}</td><td class="num ${r.withOdds ? (r.profit >= 0 ? "g" : "l") : ""}">${r.withOdds ? `${signed(r.profit, 1)}${NB}j.` : "–"}</td></tr>`)
    .join("");
  return `<div class="table-wrap"><table class="bt-table"><thead><tr><th>${firstCol}</th><th class="num">Spolu</th><th class="num" title="vyšlo / vyhodnotené">Vyšlo</th><th class="num">Úspešnosť</th><th class="num">Model</th><th class="num">Stávkovky</th><th class="num" title="Zisk pri vklade 1 jednotky za zaznamenaný kurz">Zisk</th></tr></thead><tbody>${body}</tbody></table></div>`;
}

// Rozbor tipov vyradených pre rozpor (26. 10. 2026): podľa trhu, obdobia, len tipy, ktoré by inak
// prešli pravidlami, a najväčšie rozpory na ručnú kontrolu kurzov.
const CONFLICT_PERIOD_LABEL = { before: "zápasy do 21. 10. (pred opravou kurzov rohov)", after: "zápasy od 22. 10." };
function conflictDetailHtml(c) {
  if (!c || !(c.byMarket || []).length) return "";
  const passing = (c.passing || [])[0];
  const res = { won: `<b class="g">vyšiel</b>`, lost: `<b class="l">nevyšiel</b>` };
  const p = (v) => (v == null ? "–" : `${Math.round(v)}${NB}%`);
  const biggest = (c.biggest || [])
    .map((x) => `<tr><td style="white-space:nowrap">${escapeHtml(new Date(x.matchDate).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }))}</td><td>${escapeHtml(translateTeamName(x.homeTeam))} – ${escapeHtml(translateTeamName(x.awayTeam))}<br><span class="faint">${escapeHtml(x.market)}: ${escapeHtml(translateNamesInText(x.selection, x.homeTeam, x.awayTeam))}</span></td><td class="num">${p(x.model)}</td><td class="num">${p(x.bookmakers)}</td><td class="num">${typeof x.odds === "number" ? fmtOdds(x.odds) : "–"}</td><td>${res[x.status] || x.status}</td></tr>`)
    .join("");
  return `<details class="inner-details"><summary>Rozpor so stávkovkami – rozbor (kontrola pred zmenou filtra)</summary>
    ${passing ? `<p class="small"><b>Tipy, ktoré by bez rozporu prešli všetkými pravidlami</b> (${WATCH_BELOW_LABEL} – 80${NB}%, kurz aspoň ${fmtNum(MIN_ODDS, 2)}, hodnota +5 až +25${NB}%): ${passing.settled ? `vyšlo <b>${passing.won} z ${passing.settled}</b> (${p(passing.hitRate)}), zisk <b class="${passing.profit >= 0 ? "g" : "l"}">${signed(passing.profit, 1)}${NB}j.</b>` : "zatiaľ žiadny vyhodnotený"}${passing.count > passing.settled ? `, čaká ${passing.count - passing.settled}` : ""}.</p>` : `<p class="small">Žiadny tip s rozporom by inak neprešiel pravidlami.</p>`}
    ${(c.passingByPeriod || []).length ? shadowTableHtml(c.passingByPeriod, "Prešli by – obdobie", (k) => CONFLICT_PERIOD_LABEL[k] || k) : ""}
    ${(c.passingByOdds || []).length ? shadowTableHtml(c.passingByOdds, "Prešli by – kurz (zápasy od 22. 10.)", (k) => ({ below160: "kurz 1,50 – 1,59", from160: "kurz od 1,60" })[k] || k) : ""}
    ${shadowTableHtml(c.byPeriod || [], "Všetky – obdobie", (k) => CONFLICT_PERIOD_LABEL[k] || k)}
    ${shadowTableHtml(c.byMarket || [], "Trh", (k) => k)}
    ${biggest ? `<p class="small" style="margin-top:12px"><b>30 najväčších rozporov</b> – over v stávkovke, či kurz naozaj patril k tomuto tipu:</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Deň</th><th>Zápas a tip</th><th class="num">Model</th><th class="num">Stávkovky</th><th class="num">Kurz</th><th>Výsledok</th></tr></thead><tbody>${biggest}</tbody></table></div>` : ""}
    <div>Rozpor = model a stávkovky sa líšia o viac, ako dovoľuje filter. Ak by zisk pochádzal najmä zo zápasov do 21. 10. alebo z jedného trhu, ide skôr o chybne priradený kurz ako o skutočnú výhodu.</div></details>`;
}

async function renderShadowSummary() {
  const el = document.getElementById("shadowSummary");
  try {
    const d = await fetchJson("/api/shadow/summary");
    if (!d) { el.textContent = ""; return; }
    const head = `<b class="gold">Vyradené tipy (rozpor so stávkovkami):</b> `;
    const p = (v) => (v == null ? "–" : `${Math.round(v)}${NB}%`);
    let t = "";
    if (!d.settled) {
      t = d.total ? `${head}${d.total} zapísaných, zatiaľ žiadny vyhodnotený.` : "";
    } else {
      t = `${head}<b>${d.won} z ${d.settled}</b> vyšlo (<b>${p(d.hitRate)}</b>), model im dával v priemere ${p(d.avgModel)}, stávkovky ${p(d.avgMarket)}.`;
      if (d.withOdds) t += ` Keby sa na ne stavilo: <b class="${d.profit >= 0 ? "g" : "l"}">${d.profit >= 0 ? "+" : "−"}${Math.abs(d.profit).toFixed(1).replace(".", ",")}${NB}j.</b>`;
      if (d.pending) t += ` Čaká: ${d.pending}.`;
    }
    // Meranie (20. 10. 2026): všetky dôvody vyradenia a rozdiel model − stávkovky.
    if (d.all && d.all.total && (d.byReason || []).length) {
      t += `<details class="inner-details"><summary>Všetky vyradené tipy podľa dôvodu a rozdielu (${d.all.total}, vyhodnotené ${d.all.settled})</summary>
        ${shadowTableHtml(d.byReason, "Dôvod vyradenia", shadowReasonLabel)}
        ${shadowTableHtml(d.byGap || [], "Model − stávkovky", (k) => (k === "unknown" ? "neznámy" : `${k} b.`))}
        <div>Model a stávkovky = priemer pri vyhodnotených tipoch. Stávkovky bez marže, ak boli kurzy oboch strán (staršie záznamy s odhadom marže 5 %). Zisk = vklad 1 jednotky za zaznamenaný kurz. Z každého trhu zápasu sa zapisuje len hranica s najväčšou hodnotou; tipy s rozporom všetky.</div></details>`;
    }
    t += conflictDetailHtml(d.conflictDetail);
    if (d.invalidExcluded) t += `<div class="faint">Nezapočítané: ${d.invalidExcluded} záznamov s chybne priradeným kurzom rohov (napr. „pod 19,5“ z Multicorners).</div>`;
    el.innerHTML = t;
  } catch {
    el.textContent = "";
  }
}

// ---- Tiché sledovanie: model + stávkovky ako „druhý názor“ ----
async function renderBlendSummary() {
  const el = document.getElementById("blendSummary");
  try {
    const d = await fetchJson("/api/blend/summary");
    if (!d || !d.fixtures) { el.textContent = ""; return; }
    const head = `<b class="gold">Sledovanie „model + stávkovky“:</b> zapísané zápasy: ${d.fixtures}`;
    if (!d.settledPicks) {
      el.innerHTML = `${head}, zatiaľ žiadny vyhodnotený. Čísla pribudnú po odohraní zápasov.`;
      return;
    }
    const num = (v, k = 1) => Number(v).toFixed(k).replace(".", ",");
    const sign = (v) => (v >= 0 ? "+" : "−") + num(Math.abs(v));
    const best = (d.rows || []).reduce((a, r) => (r.brier != null && (a == null || r.brier < a.brier) ? r : a), null);
    const enough = d.settledPicks >= 300;
    const rows = (d.rows || []).map((r) => {
      // Ostré tipy od 20. 10. 2026 = 70 % model / 30 % stávkovky (MARKET_BLEND v predictor.ts).
      const label = r.weight === 0 ? "len model (bez stávkoviek)" : `${100 - r.weight} % model / ${r.weight} % stávkovky${r.weight === 30 ? " (dnes)" : ""}`;
      const tipsTxt = r.tips ? `${r.won} z ${r.tips} (${Math.round(r.hitRate)}${NB}%), ${sign(r.profit)}${NB}j.` : "žiadny tip";
      const mark = best && r.weight === best.weight ? " ★" : "";
      return `<tr><td>${label}${mark}</td><td class="num">${r.brier == null ? "–" : num(r.brier * 100)}</td><td class="num">${tipsTxt}</td></tr>`;
    }).join("");
    el.innerHTML = `${head}, vyhodnotené odhady: ${d.settledPicks}${d.pendingFixtures ? `, čakajúce zápasy: ${d.pendingFixtures}` : ""}.
      ${enough ? "" : `<br><em>Na spoľahlivý záver treba aspoň 300 vyhodnotených odhadov.</em>`}
      <details class="inner-details"><summary>Porovnať pomery</summary>
      <div class="table-wrap"><table class="bt-table"><thead><tr><th>Pomer</th><th class="num" title="Ako ďaleko boli percentá od reality. Nižšie = presnejšie.">Chyba</th><th class="num">Tipy, ktoré by prešli</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div>Chyba samotných stávkoviek: ${d.bookmakersBrier == null ? "–" : num(d.bookmakersBrier * 100)}. ★ = najpresnejší pomer.</div></details>`;
    el.title = "Tipy, ktoré dostávaš, sa nemenia. Appka si len potichu zapisuje odhad modelu aj stávkoviek a po zápase porovná, ktorý pomer by trafil najlepšie.";
  } catch {
    el.textContent = "";
  }
}

// =====================================================================
// ČLENOVIA (platba beží mimo appky, napr. bankovým prevodom)
// =====================================================================
// Ceny musia sedieť s členstvom na tipradar.eu (landing/index.html) a PAY_TERMS v src/payments.ts.
// Členstvo od 8. 11. 2026 23:15 (Michal): Štart p30 30 tipov 29 € (bez vernostnej zľavy), VIP p100 100 tipov 89 €. p75 / p150 odvtedy staré.
// Členstvo od 4. 11. 2026 večer: Štart p75 75 tipov 65 €, VIP p150 150 tipov 110 € (predtým od 2. 11. večer Štart p50 29 €, VIP p100 55 €) (VIP úvodný hovor + mentoring 1 na 1). p150 = staré VIP 150 tipov.
// Predtým (1. 11. 2026): Štart p50 39 €, Premium p100 75 €, VIP p150 109 € (Gold a Platinum zrušené). VIP od 2. 11. 2026 aj mentoring 1 na 1 počas celého členstva.
// Predtým (31. 10. 2026 večer): posuvník 50 – 250 tipov po 50 – Štart p50 39 €, Premium p100 75 €, VIP p150 109 €, Gold p200 139 €, Platinum p250 169 €
// (Gold a Platinum mentoring 1 na 1). Garancia: prvých 20 tipov bez rizika. Bez časového limitu (tipy počíta server v poli pkg).
// Garancia: členstvo v mínuse → 1 mesiac zadarmo (všetky tipy počas mesiaca).
// Staré p75 (Štart 75), staré balíčky tipov t75 / t150 / t300 (Štart 100, Gold 250, Onyx 500; tipy počíta server v poli pkg) a ešte staršie
// časové členstvá m1 (Gold 50 dní), m3 (Onyx 6 mesiacov) a season sa nepredávajú, ostávajú pre staršie záznamy.
// Od 11. 11. 2026 (Michal): jediné členstvo VIP Klub p100 – 100 tipov 75 €. p30 odvtedy staré.
const MEMBER_PRICES = { s75: 100, b30: 49, b50: 75, b100: 135, p100: 75, p30: 29, p50: 29, p150: 110, p200: 139, p250: 169, p300: 199, p75: 65, t75: 89, t150: 179, t300: 299, m1: 69, m3: 199, season: 219 };
const MEMBER_NAME = { s75: "Spolupráca", b30: "Štart", b50: "Klub", b100: "VIP", mesiac: "VIP Klub (mesačné, staré)", p100: "VIP Klub (na tipy)", p30: "Štart (staré)", p50: "Štart (staré)", p150: "VIP (staré)", p200: "Gold (staré)", p250: "Platinum (staré)", p300: "Platinum (staré)", p75: "Štart (staré)", t75: "Štart (starý)", t150: "Gold (starý)", t300: "Onyx (starý)", m1: "Gold (staré)", m3: "Onyx (staré)", season: "Platinum (staré)" };
const MEMBER_LENGTH_LABEL = { s75: "50 tipov", b30: "30 tipov", b50: "50 tipov", b100: "100 tipov", mesiac: "1 mesiac", p100: "100 tipov", p30: "30 tipov", p50: "50 tipov", p150: "150 tipov", p200: "200 tipov", p250: "250 tipov", p300: "300 tipov", p75: "75 tipov", t75: "100 tipov", t150: "250 tipov", t300: "500 tipov", m1: "50 dní", m3: "6 mesiacov", season: "6 mesiacov" };
const MEMBER_TIPS = { s75: 50, b30: 30, b50: 50, b100: 100, p100: 100, p30: 30, p50: 50, p150: 150, p200: 200, p250: 250, p300: 300, p75: 75, t75: 100, t150: 250, t300: 500 };
const MEMBER_MONTHS = { s75: 1200, b30: 1200, b50: 1200, b100: 1200, mesiac: 1, p100: 1200, p30: 1200, p50: 1200, p150: 1200, p200: 1200, p250: 1200, p300: 1200, p75: 1200, t75: 1200, t150: 1200, t300: 1200, m1: 1, m3: 6, season: 6 };
const MEMBER_DAYS = { m1: 50 }; // dĺžka v dňoch (staré Gold); ostatné v mesiacoch
// Letná prestávka: jún a júl sa do členstva nepočítajú (rovnako ako src/payments.ts).
const SUMMER_PAUSE = { fromMonth: 6, toMonth: 7 };
let memberFilter = "active";
let lastSubs = [];
const subscribersListEl = document.getElementById("subscribersList");
// 19. 11. 2026 (Michal): mesačné členstvo VIP Klub – 1 mesiac za 39 € (platí sa za mesiac, nie za tipy). Cena sa dá prepísať.
// Rovnaká cena je v src/payments.ts (PAY_TERMS.mesiac) a na webe. Predtým (11. – 18. 11.) spolupráca od 50 tipov, 0,98 € za tip.
// 4. 12. 2026 (Michal): členstvo na počet tipov – Štart 30 tipov 49 €, Klub 50 tipov 75 €, VIP 100 tipov 135 € (mentoring + osobné stretnutia len VIP).
// Rovnaké ceny sú v src/payments.ts (PAY_TERMS b30 / b50 / b100) a na webe. Pole „subMonths“ teraz znamená počet tipov (30 / 50 / 100).
const subMonthsInput = document.getElementById("subMonths");
const SELL_TERMS = ["b30", "b50", "b100"];
// 11. 12. 2026 (Michal): v Nástrojoch ako na webe – Spolupráca 75 tipov za 100 € (s75); staré b30 / b50 / b100 ostávajú pre starších členov.
const termForTips = (tips) => (tips === 50 ? "s75" : tips >= 100 ? "b100" : tips >= 50 ? "b50" : "b30");
const memberPriceFor = (tips) => MEMBER_PRICES[termForTips(tips)];
const subMonthsValue = () => 50; // 31. 12. 2026 (Michal): 50 tipov za 100 € // 17. 12. 2026 (Michal): 50 tipov za 75 € // // 11. 12. 2026 (Michal): ako na webe – 75 tipov za 100 € (6. – 10. 12. len 50 tipov)
const subPriceInput = document.getElementById("subPrice");
const subStartInput = document.getElementById("subStart");

function daysUntil(dateStr) {
  const diffMs = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/** Koniec členstva: od dátumu `from` pridá dĺžku, jún a júl sa nepočítajú (členstvo sa pozastaví). */
function memberEnd(from, length, months) {
  const start = new Date(`${String(from).slice(0, 10)}T23:59:00`);
  const calEnd = new Date(start);
  if (MEMBER_DAYS[length]) {
    calEnd.setDate(calEnd.getDate() + MEMBER_DAYS[length]);
  } else {
    const day = calEnd.getDate();
    calEnd.setMonth(calEnd.getMonth() + (months || MEMBER_MONTHS[length] || 1));
    if (calEnd.getDate() < day) calEnd.setDate(0); // napr. 31. 1. + 1 mesiac = 28./29. 2.
  }
  let remaining = calEnd.getTime() - start.getTime();
  let cursor = start;
  for (let guard = 0; guard < 20; guard++) {
    const y = cursor.getFullYear();
    const pauseStart = new Date(y, SUMMER_PAUSE.fromMonth - 1, 1).getTime();
    const pauseEnd = new Date(y, SUMMER_PAUSE.toMonth, 1).getTime(); // 1. 8.
    const t = cursor.getTime();
    if (t >= pauseStart && t < pauseEnd) { cursor = new Date(pauseEnd); continue; }
    const nextPause = t < pauseStart ? pauseStart : new Date(y + 1, SUMMER_PAUSE.fromMonth - 1, 1).getTime();
    if (t + remaining <= nextPause) return new Date(t + remaining);
    remaining -= nextPause - t;
    cursor = new Date(nextPause);
  }
  return calEnd;
}

/** Ďalšie členstvo po doterajšom: od 19. 11. 2026 vždy mesačný VIP Klub. */
function nextTerm(length) {
  return SELL_TERMS.includes(length) ? length : "b30";
}
function syncMemberPrice() {
  subPriceInput.value = memberPriceFor(subMonthsValue());
  updateSubEndPreview();
}
// 11. 11. 2026 (Michal): Nástroje → Spolupráca – plán pre klienta: počet tipov, jeho bank, vklad, cena.
const subBankInput = document.getElementById("subBank");
let subPct = 3;
const COOP_ROI = 0.042; // bežný zisk modelu na tip (rovnako ako web a payments.ts)
function updateSubEndPreview() {
  const start = subStartInput.value || todayIso();
  const tips = subMonthsValue();
  const term = termForTips(tips);
  const bank = Math.max(0, Number(subBankInput.value) || 0);
  const price = Number(subPriceInput.value) || 0;
  const stake = (bank * subPct) / 100;
  const model = tips * COOP_ROI; // jednotky
  const need = stake > 0 ? price / stake : 0;
  const net = model * stake - price;
  const bankBreak = price > 0 ? Math.ceil(price / (model * subPct / 100) / 50) * 50 : 0;
  const bankRec = price > 0 ? Math.ceil((1.5 * price) / (model * subPct / 100) / 50) * 50 : 0;
  document.querySelectorAll("#subMonthsPick [data-months]").forEach((b) => b.classList.toggle("on", Number(b.dataset.months) === tips));
  document.querySelectorAll("#subPctPick [data-pct]").forEach((b) => b.classList.toggle("on", Number(b.dataset.pct) === subPct));
  const eur = (n) => `${Math.round(n).toLocaleString("sk-SK")}${NB}€`;
  const kpi = (label, val, sub, cls = "") => `<div class="kpi${cls}"><small>${label}</small><b>${val}</b>${sub ? `<span>${sub}</span>` : ""}</div>`;
  document.getElementById("coopOut").innerHTML =
    kpi("Vklad na tip", `${fmtNum(stake, stake % 1 ? 2 : 0)}${NB}€`, `${subPct}${NB}% z banku ${eur(bank)}`) +
    kpi("Cena sa vráti pri", `+${fmtNum(need, 1)}${NB}j.`, `za ${tips} tipov`, need > model ? " warn" : "") +
    kpi("Bežný zisk modelu", `+${fmtNum(model, 1)}${NB}j.`, `≈ ${eur(model * stake)} · po zaplatení ${net >= 0 ? "+" : "−"}${eur(Math.abs(net))}`, net < 0 ? " warn" : "") +
    kpi("Odporúčaný bank", `od ${eur(bankRec)}`, `cena sa vráti od ${eur(bankBreak)}`, bank < bankRec ? " warn" : "");
  document.getElementById("subEndPreview").textContent =
    `${MEMBER_NAME[term]} · ${tips} tipov za ${eur(price)} · od ${new Date(start).toLocaleDateString("sk-SK")}, kým sa neminú tipy · bank ${eur(bank)}, vklad ${fmtNum(stake, stake % 1 ? 2 : 0)}${NB}€`;
}
subMonthsInput.addEventListener("input", syncMemberPrice);
subBankInput.addEventListener("input", updateSubEndPreview);
subPriceInput.addEventListener("input", updateSubEndPreview);
document.getElementById("subMonthsPick").addEventListener("click", (e) => {
  const b = e.target.closest("[data-months]");
  if (!b) return;
  subMonthsInput.value = b.dataset.months;
  syncMemberPrice();
});
document.getElementById("subPctPick").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pct]");
  if (!b) return;
  subPct = Number(b.dataset.pct);
  updateSubEndPreview();
});
document.getElementById("goSetMemberBtn").addEventListener("click", () => goTo("spolupraca"));
document.getElementById("openCoopBtn").addEventListener("click", () => goTo("spolupraca"));
subStartInput.value = todayIso();
syncMemberPrice();
subStartInput.addEventListener("change", updateSubEndPreview);

/** Členstvo ešte beží (server počíta v `pkg`; bez neho podľa dátumu). */
function memberActive(sub) {
  return sub.pkg ? !!sub.pkg.active : daysUntil(sub.nextPaymentDue) >= 0;
}
function subscriberStatus(sub) {
  const k = sub.pkg;
  if (k && k.total != null) {
    if (!k.active) return { label: k.left === 0 ? "Tipy minuté" : "Skončil", cls: "l" };
    const days = daysUntil(k.validUntil);
    if (k.left <= 5) return { label: k.left === 1 ? "Posledný tip" : `Ostáva ${k.left} tipov`, cls: "p" };
    return { label: "Aktívny", cls: "w" };
  }
  const days = daysUntil(sub.nextPaymentDue);
  if (days < 0) return { label: "Skončilo", cls: "l" };
  if (days <= 3) return { label: days === 0 ? "Končí dnes" : `Končí o ${days} d.`, cls: "p" };
  return { label: "Aktívny", cls: "w" };
}

// ---- Garancia: ak členstvo skončí v strate, člen dostane 1 mesiac zadarmo ----
let lastGuarantee = [];
const fmtDay = (iso) => new Date(iso).toLocaleDateString("sk-SK");
async function loadGuarantee() {
  try {
    lastGuarantee = await fetchJson("/api/guarantee");
  } catch (err) {
    lastGuarantee = [];
    const el = document.getElementById("guaranteeCard");
    if (el) {
      el.className = "card gar-card";
      el.innerHTML = `<p class="gar-line faint">Garanciu sa nepodarilo načítať: ${escapeHtml(err.message || String(err))}</p>`;
      el.hidden = false;
    }
    return false;
  }
  renderGuarantee();
  return true;
}
function renderGuarantee() {
  const el = document.getElementById("guaranteeCard");
  if (!el) return;
  const due = lastGuarantee.filter((r) => r.eligible);
  const refunds = lastGuarantee.filter((r) => r.refundEligible);
  el.className = `card gar-card${due.length || refunds.length ? " warn" : ""}`;
  // „20 tipov bez rizika“ (od 29. 10. 2026): člen je po prvých 20 tipoch v mínuse → vrátiť celú sumu prevodom
  const refundHtml = refunds.length
    ? `<p class="gar-line">${refunds.length === 1 ? "1 člen je" : `${refunds.length} členovia sú`} po prvých 20 tipoch v mínuse – podľa garancie ${refunds.length === 1 ? "má" : "majú"} nárok na vrátenie peňazí. Po kliknutí na Vrátiť peniaze sa členstvo ukončí a bot člena poprosí o číslo účtu – peniaze mu potom pošli prevodom.</p>
      <div class="gar-rows">${refunds.map((r) => `
        <div class="gar-row">
          <span><b>${escapeHtml(r.name)}</b> <span class="tag gold">${escapeHtml(r.tier.toUpperCase())}</span><br>
          <span class="muted small">prvých 20 tipov · <span class="l">${signed(r.refundProfit, 1)}${NB}j.</span> · vrátiť ${r.refundAmount}${NB}€</span></span>
          <button type="button" class="btn sm" data-refund-id="${escapeHtml(r.id)}">Vrátiť peniaze</button>
        </div>`).join("")}</div>`
    : "";
  if (refunds.length && !due.length) {
    el.innerHTML = `<div class="gar-head"><h4 class="ct">Garancia</h4><label class="check"><input type="checkbox" data-gar-notify checked /> Poslať správu do Telegramu</label></div>${refundHtml}`;
    el.hidden = false;
    return;
  }
  el.innerHTML = due.length
    ? `<div class="gar-head"><h4 class="ct">Garancia</h4><label class="check"><input type="checkbox" data-gar-notify checked /> Poslať správu do Telegramu</label></div>
      <p class="gar-line">${due.length === 1 ? "1 členovi skončilo" : `${due.length} členom skončilo`} členstvo v mínuse – podľa garancie ${due.length === 1 ? "má" : "majú"} nárok na mesiac zadarmo.</p>
      <div class="gar-rows">${due.map((r) => `
        <div class="gar-row">
          <span><b>${escapeHtml(r.name)}</b> <span class="tag gold">${escapeHtml(r.tier.toUpperCase())}</span><br>
          <span class="muted small">${fmtDay(r.periodStart)} – ${fmtDay(r.periodEnd)} · <span class="l">${signed(r.profit, 1)}${NB}j.</span> (${plural(r.resolved, "tip", "tipy", "tipov")})</span></span>
          <button type="button" class="btn sm" data-gar-id="${escapeHtml(r.id)}" data-gar-start="${escapeHtml(r.periodStart)}">Pridať mesiac zadarmo</button>
        </div>`).join("")}</div>${refundHtml}`
    : `<div class="gar-head"><h4 class="ct">Garancia</h4></div><p class="gar-line faint">Teraz nikto nemá nárok na mesiac zadarmo ani na vrátenie peňazí.</p>`;
  el.hidden = false;
}
/** Bežiace obdobie člena (výsledok garancie priebežne). */
function currentGuaranteeRow(id) {
  return lastGuarantee.find((r) => r.id === id && !r.ended);
}
document.getElementById("guaranteeCard")?.addEventListener("click", async (e) => {
  const rb = e.target.closest("button[data-refund-id]");
  if (rb && !rb.disabled) {
    const row = lastGuarantee.find((r) => r.id === rb.dataset.refundId && r.refundEligible);
    if (!row) return;
    const notify = !!document.querySelector("#guaranteeCard [data-gar-notify]")?.checked;
    if (!window.confirm(`Vrátiť ${row.name} ${row.refundAmount} €? Členstvo sa tým ukončí.${notify ? " Člen dostane správu do Telegramu a pošle ti číslo účtu." : ""}`)) return;
    rb.disabled = true;
    try {
      const r = await postJson("/api/guarantee/refund", { id: row.id, notify });
      showToast(`Vrátenie ${r.amount} € zapísané, členstvo ukončené. Peniaze pošli prevodom.` + (notify ? (r.notified ? " Správa odišla." : " Správa neodišla.") : ""));
      openSubscribers();
    } catch (err) {
      showToast(`Nepodarilo sa zapísať: ${err.message}`);
      rb.disabled = false;
    }
    return;
  }
  const b = e.target.closest("button[data-gar-id]");
  if (!b || b.disabled) return;
  const row = lastGuarantee.find((r) => r.id === b.dataset.garId && r.periodStart === b.dataset.garStart);
  if (!row) return;
  const notify = !!document.querySelector("#guaranteeCard [data-gar-notify]")?.checked;
  const gift = "mesiac zadarmo";
  if (!window.confirm(`Pridať ${row.name} ${gift}? Obdobie ${fmtDay(row.periodStart)} – ${fmtDay(row.periodEnd)} skončilo v strate ${signed(row.profit, 1)}${NB}j.${notify ? " Člen dostane správu do Telegramu." : ""}`)) return;
  b.disabled = true;
  try {
    const r = await postJson("/api/guarantee/apply", { id: row.id, periodStart: row.periodStart, notify });
    showToast((r.freeTips ? `${r.freeTips} tipov zadarmo pridaných.` : `Mesiac zadarmo pridaný, platí do ${fmtDay(r.freeUntil)}.`) + (notify ? (r.notified ? " Správa odišla." : " Správa neodišla.") : ""));
    openSubscribers();
  } catch (err) {
    showToast(`Garanciu sa nepodarilo pridať: ${err.message}`);
    b.disabled = false;
  }
});

async function openSubscribers() {
  const guarantee = loadGuarantee();
  void renderLeads();
  void renderPayments();
  loadSeats();
  if (!lastSubs.length) subscribersListEl.innerHTML = skeletonHtml(2);
  try {
    const subs = await fetchJson("/api/subscribers");
    await guarantee;
    renderSubscribersList(subs);
  } catch (err) {
    subscribersListEl.innerHTML = `<p class="empty">Členov sa nepodarilo načítať: ${escapeHtml(err.message)}</p>`;
  }
}

function renderSubscribersList(subs) {
  lastSubs = subs;
  const active = subs.filter(memberActive);
  const income = active.reduce((sum, s) => sum + (Number(s.priceEur) || 0), 0);
  // Končí čoskoro: ostáva ≤ 10 tipov (mesiac zadarmo a staré časové členstvá: do 7 dní).
  const ending = active.filter((s) => (s.pkg && s.pkg.left != null && s.pkg.left <= 10) || daysUntil((s.pkg && s.pkg.validUntil) || s.nextPaymentDue) <= 7).length;
  const byTerm = (t) => active.filter((s) => s.length === t).length;
  document.getElementById("subscribersSummary").innerHTML = `
    <div class="kpi"><small>Aktívni</small><b>${active.length}</b></div>
    <div class="kpi"><small>50 tipov</small><b>${byTerm("s75")}</b></div>
    <div class="kpi"><small>Staré členstvá</small><b>${active.length - byTerm("s75")}</b></div>
        <div class="kpi"><small>Zaplatené</small><b>${income}${NB}€</b><span>aktívni členovia</span></div>
    <div class="kpi${ending ? " warn" : ""}"><small>Čoskoro končí</small><b>${ending}</b><span>do 7 dní</span></div>`;
  document.querySelectorAll("#memberFilter [data-f]").forEach((b) => b.classList.toggle("on", b.dataset.f === memberFilter));

  const shown = subs
    .filter((s) => memberFilter === "all" || (memberFilter === "active" ? memberActive(s) : !memberActive(s)))
    .sort((a, b) => (memberFilter === "expired"
      ? new Date(b.nextPaymentDue) - new Date(a.nextPaymentDue)
      : new Date(a.nextPaymentDue) - new Date(b.nextPaymentDue)));
  if (!shown.length) {
    subscribersListEl.innerHTML = `<p class="empty">${
      subs.length === 0 ? "Zatiaľ nemáš žiadnych členov. Po prvej platbe ho pridaj formulárom vyššie."
      : memberFilter === "active" ? "Momentálne nemáš aktívnych členov." : "Žiadne skončené členstvá."
    }</p>`;
    return;
  }
  subscribersListEl.innerHTML = shown
    .map((s) => {
      const status = subscriberStatus(s);
      const isVip = s.tier === "group";
      const length = s.length || "m1";
      const endDate = new Date(s.nextPaymentDue).toLocaleDateString("sk-SK");
      const startDate = s.startDate ? new Date(s.startDate).toLocaleDateString("sk-SK") : null;
      const k = s.pkg;
      const tipsInfo = k && k.total != null ? `<b>${k.used} / ${k.total} tipov</b>${k.pending ? ` (${k.pending} čaká)` : ""}` : "";
      const details = [
        escapeHtml(s.contact || ""),
        tipsInfo,
        `${s.tips ? `${s.tips} tipov` : MEMBER_LENGTH_LABEL[length] || length} · ${Number(s.priceEur) || 0}${NB}€`,
        s.bankEur ? `bank ${Number(s.bankEur).toLocaleString("sk-SK")}${NB}€ · vklad ${fmtNum((s.bankEur * (s.stakePct || 3)) / 100, 0)}${NB}€` : "",
        k && k.total != null ? (startDate ? `od ${startDate}` : "") : startDate ? `${startDate} – ${endDate}` : `do ${endDate}`,
        s.note ? escapeHtml(s.note) : "",
      ].filter(Boolean).join(" · ");
      const g = currentGuaranteeRow(s.id);
      // Priebežný výsledok zaplateného obdobia (mesiac zadarmo sa do garancie nepočíta, má len štítok).
      const bar = k && k.total ? `<span class="pkg-bar" title="${k.used} z ${k.total} tipov"><i style="width:${Math.min(100, Math.round((k.used / k.total) * 100))}%"></i></span>` : "";
      const period = !g || g.free ? bar
        : !g.resolved ? `${bar}<span class="gar-run faint">Toto obdobie: zatiaľ bez vyhodnotených tipov</span>`
        : `${bar}<span class="gar-run ${g.profit < 0 ? "l" : g.profit > 0 ? "g" : "faint"}">Toto obdobie: ${signed(g.profit, 1)}${NB}j. (${plural(g.resolved, "tip", "tipy", "tipov")})</span>`;
      return `<div class="mrow">
        <span class="mt"><b>${escapeHtml(s.name)} <span class="tag gold">${escapeHtml((MEMBER_NAME[isVip ? "season" : length] || "ČLEN").toUpperCase())}</span>${s.founder ? ` <span class="tag">Prvý člen</span>` : ""}${g && g.free ? ` <span class="tag free">${g.tipsTotal != null ? "Tipy zadarmo" : "Mesiac zadarmo"}</span>` : ""}</b><span>${details}</span>${period}</span>
        <span class="res-b ${status.cls}">${status.label}</span>
        <span class="ic">
          ${s.telegramChatId ? `<button type="button" class="btn ghost xs" data-test-reminder-id="${escapeHtml(s.id)}" title="Poslať testovaciu pripomienku teraz">🔔 Test</button>` : ""}
          <button type="button" class="btn ghost xs" data-extend-id="${escapeHtml(s.id)}" title="Zapísať ďalší zaplatený mesiac (nadviaže na koniec súčasného)">Ďalšie členstvo</button>
          <button type="button" class="ib danger" data-remove-id="${escapeHtml(s.id)}" title="Zmazať člena" aria-label="Zmazať člena">${ICON.trash}</button>
        </span>
      </div>`;
    })
    .join("");
}

subscribersListEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.extendId) {
    const sub = lastSubs.find((s) => s.id === btn.dataset.extendId);
    if (!sub) return;
    // Ďalšie členstvo (rovnaké, staré → Štart / Gold / Platinum): začína dnes, tipy idú najprv do starého členstva
    // (alebo mesiaca zadarmo), kým sa nemiňú (počíta server). Iné členstvo sa dá zadať do okna.
    // 19. 11. 2026: mesačné členstvo – ďalší mesiac (alebo viac) nadviaže na koniec, ak ešte beží; inak začína dnes.
    const term = nextTerm(sub.length || "m1");
    // 4. 12. 2026: ďalší balíček tipov (30 / 50 / 100) – začína dnes, tipy idú najprv do starého členstva, kým sa neminú.
    const nTips = 50; // 17. 12.: 50 tipov za 75 € // // 11. 12. 2026: Spolupráca 75 tipov za 100 €
    const nTerm = termForTips(nTips);
    const priceIn = window.prompt(`Cena za ${nTips} tipov (€):`, String(memberPriceFor(nTips)));
    if (priceIn === null) return;
    const nPrice = Number(priceIn.replace(",", "."));
    if (!(nPrice >= 0)) { showToast("Zadaj cenu v eurách."); return; }
    const from = new Date();
    const end = memberEnd(todayIso(), nTerm);
    try {
      await fetchJson(`/api/subscribers/${sub.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextPaymentDue: end.toISOString(), periodStart: from.toISOString(), length: nTerm, tier: "individual", tips: 0, priceEur: nPrice }),
      });
      showToast("Ďalšie členstvo zapísané.");
      openSubscribers();
    } catch (err) {
      showToast(`Predĺženie zlyhalo: ${err.message}`);
    }
  } else if (btn.dataset.testReminderId) {
    btn.disabled = true;
    try {
      const res = await fetchJson(`/api/subscribers/${btn.dataset.testReminderId}/test-reminder`, { method: "POST" });
      showToast(res.ok ? "Testovacia pripomienka odoslaná – skontroluj Telegram." : "Odoslanie zlyhalo.");
    } catch (err) {
      showToast(`Odoslanie zlyhalo: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  } else if (btn.dataset.removeId) {
    if (!window.confirm("Naozaj zmazať tohto člena?")) return;
    try {
      await fetchJson(`/api/subscribers/${btn.dataset.removeId}`, { method: "DELETE" });
      showToast("Člen zmazaný.");
      openSubscribers();
    } catch (err) {
      showToast(`Zmazanie zlyhalo: ${err.message}`);
    }
  }
});

document.getElementById("memberFilter").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-f]");
  if (!b) return;
  memberFilter = b.dataset.f;
  renderSubscribersList(lastSubs);
});

document.getElementById("addSubscriberBtn").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const nameEl = document.getElementById("subName");
  const name = nameEl.value.trim();
  if (!name) { showToast("Zadaj meno člena."); nameEl.focus(); return; }
  const tipsN = subMonthsValue();
  const length = termForTips(tipsN); // 4. 12. 2026: balíček 30 / 50 / 100 tipov
  const tier = "individual";
  const start = subStartInput.value || todayIso();
  const priceRaw = subPriceInput.value.trim();
  const priceEur = priceRaw === "" ? memberPriceFor(tipsN) : Number(priceRaw);
  const end = memberEnd(start, length);
  if (end.getTime() < Date.now()) {
    if (!window.confirm(`Toto členstvo by skončilo už ${end.toLocaleDateString("sk-SK")}. Pridať aj tak?`)) return;
  }
  const subscriber = {
    id: `sub-${Date.now()}`,
    name,
    contact: document.getElementById("subContact").value.trim(),
    telegramChatId: document.getElementById("subTelegramChatId").value.trim() || undefined,
    tier,
    priceEur,
    length,
    bankEur: Math.max(0, Number(subBankInput.value) || 0) || undefined,
    stakePct: subPct,
    startDate: new Date(`${start}T12:00:00`).toISOString(),
    periodStart: new Date(`${start}T12:00:00`).toISOString(),
    nextPaymentDue: end.toISOString(),
    note: document.getElementById("subNote").value.trim() || undefined,
    createdAt: new Date().toISOString(),
  };
  btn.disabled = true;
  try {
    await postJson("/api/subscribers", subscriber);
    ["subName", "subContact", "subTelegramChatId", "subNote"].forEach((id) => { document.getElementById(id).value = ""; });
    subStartInput.value = todayIso();
    subMonthsInput.value = 75;
    subBankInput.value = 1000;
    syncMemberPrice();
    memberFilter = "active";
    if (coopUsing) { fetchJson(`/api/coop-links/${coopUsing}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ done: true, seen: true }) }).catch(() => {}); coopUsing = null; void loadCoopLinks(); }
    showToast(`${name}: členstvo ${tipsN} tipov za ${priceEur} € nastavené.`);
    goTo("clenovia");
  } catch (err) {
    showToast(`Pridanie zlyhalo: ${err.message}`);
  } finally {
    btn.disabled = false;
  }
});

// ---- Spolupráca: osobné odkazy pre klientov (11. 11. 2026, Michal) ----
// Michal vytvorí odkaz tipradar.eu/spolupraca/KÓD, pošle ho klientovi na Telegrame, klient si vyberie počet tipov.
// Výber príde Michalovi na Telegram a tu (Nástroje → Spolupráca, číslo pri Nástrojoch, upozornenie na obrazovke Dnes).
const coopUrl = (l) => `https://tipradar.eu/spolupraca/${l.token}`;
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); showToast("Odkaz skopírovaný – pošli ho klientovi na Telegram."); }
  catch { window.prompt("Skopíruj odkaz:", text); }
}
function renderCoopAlert() {
  const box = document.getElementById("coopAlert");
  const fresh = coopLinks.filter((l) => l.choice && !l.seen && !l.done);
  coopNew = fresh.length;
  renderNav();
  if (!box) return;
  box.hidden = !fresh.length;
  box.innerHTML = fresh.length
    ? `<div class="card" style="border-color:rgba(207,196,180,.55)"><b>🤝 ${fresh.length === 1 ? "Nový výber spolupráce" : `Nové výbery spolupráce (${fresh.length})`}</b>
        <p class="muted small" style="margin:6px 0 10px">${fresh.map((l) => `${escapeHtml(l.name)}: <b>${l.choice.tips} tipov</b> (${l.choice.price}${NB}€)`).join(" · ")}</p>
        <button type="button" class="btn sm" data-go-coop>Otvoriť Spoluprácu</button></div>`
    : "";
  box.querySelector("[data-go-coop]")?.addEventListener("click", () => goTo("spolupraca"));
}
function renderCoopList() {
  const el = document.getElementById("coopList");
  if (!el) return;
  if (!coopLinks.length) { el.innerHTML = `<p class="empty">Zatiaľ žiadne odkazy. Vytvor odkaz a pošli ho klientovi.</p>`; return; }
  el.innerHTML = coopLinks.map((l) => {
    const c = l.choice;
    const st = l.done ? `<span class="res-b won">Zapísaný</span>` : c ? `<span class="res-b ${l.seen ? "pending" : "won"}">${l.seen ? "Vybral" : "NOVÉ"}</span>` : `<span class="res-b pending">Čaká</span>`;
    const info = c
      ? `<b>${c.tips} tipov · ${c.price}${NB}€</b> · ${new Date(c.at).toLocaleString("sk-SK", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}${c.contact ? ` · ${escapeHtml(c.contact)}` : ""}${c.note ? ` · „${escapeHtml(c.note)}“` : ""}`
      : `čaká na výber · ${fmtNum(l.perTip, 2)}${NB}€ za tip`;
    return `<div class="mrow"><span class="mt"><b>${escapeHtml(l.name)}</b><span>${info}</span></span>${st}
      <span class="ic">
        <button type="button" class="btn ghost xs" data-coop-copy="${l.token}">Kopírovať odkaz</button>
        ${c ? `<button type="button" class="btn ghost xs" data-coop-qr="${l.token}">QR platba</button>` : ""}
        ${c && !l.done ? `<button type="button" class="btn xs" data-coop-use="${l.token}">Zapísať</button>` : ""}
        <button type="button" class="ib danger" data-coop-del="${l.token}" title="Zmazať odkaz" aria-label="Zmazať odkaz">${ICON.trash}</button>
      </span></div>`;
  }).join("");
}
async function loadCoopLinks() {
  try {
    coopLinks = await fetchJson("/api/coop-links");
  } catch { return; }
  renderCoopList();
  renderCoopAlert();
  if (currentView === "spolupraca") {
    // Na obrazovke Spolupráca sa nové výbery označia ako videné.
    for (const l of coopLinks.filter((x) => x.choice && !x.seen)) {
      l.seen = true;
      fetchJson(`/api/coop-links/${l.token}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seen: true }) }).catch(() => {});
    }
    renderCoopAlert();
    renderCoopList();
  }
}
document.getElementById("coopCreateBtn").addEventListener("click", async (e) => {
  const name = document.getElementById("coopName").value.trim();
  if (!name) { showToast("Zadaj meno klienta."); document.getElementById("coopName").focus(); return; }
  const perTip = Number(String(document.getElementById("coopPerTip").value).replace(",", ".")) || 0.98;
  e.currentTarget.disabled = true;
  try {
    const l = await postJson("/api/coop-links", { name, perTip });
    document.getElementById("coopName").value = "";
    document.getElementById("coopNewLink").innerHTML = `Odkaz pre ${escapeHtml(l.name)}: <b>${escapeHtml(coopUrl(l))}</b>`;
    await copyText(coopUrl(l));
    loadCoopLinks();
  } catch (err) {
    showToast(`Odkaz sa nepodarilo vytvoriť: ${err.message}`);
  } finally {
    e.currentTarget.disabled = false;
  }
});
document.getElementById("coopList").addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const l = coopLinks.find((x) => x.token === (b.dataset.coopCopy || b.dataset.coopUse || b.dataset.coopDel || b.dataset.coopQr));
  if (!l) return;
  if (b.dataset.coopCopy) copyText(coopUrl(l));
  else if (b.dataset.coopQr) void showCoopQr(l);
  else if (b.dataset.coopUse) {
    // Predvyplní plán aj klienta – stačí doplniť bank a kliknúť na „Uložiť spoluprácu“.
    coopUsing = l.token;
    subMonthsInput.value = 75;
    syncMemberPrice();
    document.getElementById("subName").value = l.name;
    if (l.choice.contact) document.getElementById("subContact").value = l.choice.contact;
    if (l.choice.note) document.getElementById("subNote").value = l.choice.note;
    updateSubEndPreview();
    document.getElementById("subBank").focus();
    document.getElementById("subBank").scrollIntoView({ behavior: "smooth", block: "center" });
    showToast("Údaje sú vyplnené – doplň bank a Telegram ID a klikni na „Uložiť členstvo“.");
  } else if (b.dataset.coopDel) {
    if (!window.confirm(`Zmazať odkaz pre ${l.name}? Klientovi prestane fungovať.`)) return;
    await fetchJson(`/api/coop-links/${l.token}`, { method: "DELETE" }).catch(() => {});
    loadCoopLinks();
  }
});
// 17. 11. 2026: QR kód platby na sumu, ktorú si klient vybral (PAY by square).
async function showCoopQr(l) {
  const box = document.getElementById("coopQr");
  box.innerHTML = `<p class="muted small">Pripravujem QR kód…</p>`;
  try {
    const q = await fetchJson(`/api/coop-links/${l.token}/qr`);
    box.innerHTML = `<div class="card" style="text-align:center">
      <h4 class="ct">QR platba · ${escapeHtml(l.name)} <small class="muted">${q.tips} tipov · ${q.price}${NB}€ · VS ${escapeHtml(q.vs)}</small></h4>
      <div style="background:#fff;border-radius:14px;padding:14px;width:220px;max-width:100%;margin:10px auto">${q.svg}</div>
      <p class="muted small">${q.salesOpen ? "Klient tento QR kód vidí aj na svojom odkaze." : "Klient QR kód na odkaze zatiaľ nevidí (predaj nie je spustený) – ak chceš, ulož obrázok a pošli mu ho na Telegram."}</p>
      <p style="margin-top:8px"><a class="btn sm" href="${q.png}" download="tipradar-${escapeHtml(l.name)}-${q.price}eur.png">Uložiť QR kód (obrázok)</a>
      <button type="button" class="btn ghost sm" id="coopQrClose">Zavrieť</button></p></div>`;
    document.getElementById("coopQrClose").onclick = () => { box.innerHTML = ""; };
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (err) {
    box.innerHTML = `<p class="muted small">QR kód sa nedá pripraviť: ${escapeHtml(err.message)}</p>`;
  }
}
void loadCoopLinks();
setInterval(() => void loadCoopLinks(), 5 * 60 * 1000);

// ---- Platby prevodom (QR kód) – potvrdenie ----
function fmtDayTime(iso) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `${d.getDate()}. ${d.getMonth() + 1}. ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
async function renderPayments() {
  const box = document.getElementById("paymentsBox");
  const el = document.getElementById("paymentsList");
  let list = [];
  try {
    list = await fetchJson("/api/payments");
  } catch {
    box.hidden = true;
    return;
  }
  if (!Array.isArray(list)) list = [];
  // Čakajúce: najprv tí, čo dali vedieť „Zaplatil som“; vybavené len pre prehľad (posledných 30 dní).
  const pending = list.filter((p) => p.status === "pending").sort((a, b) => (b.claimedAt ? 1 : 0) - (a.claimedAt ? 1 : 0));
  const done = list.filter((p) => p.status !== "pending").slice(0, 10);
  box.hidden = !pending.length && !done.length;
  const rowHtml = (p) => {
    const who = p.name ? `${escapeHtml(p.name)}${p.username ? ` <span class="faint">@${escapeHtml(p.username)}</span>` : ""}` : `<span class="faint">zatiaľ bez mena</span>`;
    const state =
      p.status === "pending" ? (p.claimedAt ? `🏦 dal vedieť, že zaplatil · ${fmtDayTime(p.claimedAt)}` : `otvoril platbu · ${fmtDayTime(p.createdAt)} · ešte nedal vedieť`)
      : p.status === "cancelled" ? "✖ zrušené"
      : p.status === "redeemed" ? `✅ potvrdené, pozvánka odoslaná · ${fmtDayTime(p.paidAt)}`
      : `✅ potvrdené · čaká, kým klikne „Zaplatil som“`;
    return `<div class="mrow">
      <span class="mt"><b>VS ${escapeHtml(p.vs || "")} · ${escapeHtml(p.priceEur)}${NB}€ · ${escapeHtml(p.termName || "")}</b><span>${who} · ${state}</span></span>
      <span class="ic">${p.status === "pending"
        ? `<button type="button" class="btn xs" data-pay-ok="${escapeHtml(p.token)}">Potvrdiť</button><button type="button" class="btn ghost xs" data-pay-no="${escapeHtml(p.token)}">Zrušiť</button>`
        : `<button type="button" class="btn ghost xs" data-pay-del="${escapeHtml(p.token)}">Odstrániť</button>`}</span>
    </div>`;
  };
  el.innerHTML = pending.map(rowHtml).join("") + (done.length ? `<p class="list-sub">Vybavené</p>` + done.map(rowHtml).join("") : "");
  el.querySelectorAll("[data-pay-ok]").forEach((b) => {
    b.onclick = async () => {
      const p = pending.find((x) => x.token === b.dataset.payOk);
      if (!p || !window.confirm(`Prišla na účet platba ${p.priceEur} € s variabilným symbolom ${p.vs}?`)) return;
      b.disabled = true;
      try {
        const r = await fetchJson(`/api/payments/${encodeURIComponent(p.token)}/confirm`, { method: "POST" });
        showToast(r.invited ? "Potvrdené. Bot mu poslal pozvánku a člen je zapísaný." : "Potvrdené. Pozvánku dostane, keď na stránke platby klikne „Zaplatil som“.");
      } catch (err) {
        showToast(err?.message || "Potvrdenie zlyhalo.");
      }
      void openSubscribers();
    };
  });
  el.querySelectorAll("[data-pay-del]").forEach((b) => {
    b.onclick = async () => {
      if (!window.confirm("Odstrániť tento záznam o platbe? Člen v predplatiteľoch ostane.")) return;
      b.disabled = true;
      try {
        await fetchJson(`/api/payments/${encodeURIComponent(b.dataset.payDel)}`, { method: "DELETE" });
      } catch (err) {
        showToast(err?.message || "Odstránenie zlyhalo.");
      }
      void renderPayments();
    };
  });
  el.querySelectorAll("[data-pay-no]").forEach((b) => {
    b.onclick = async () => {
      if (!window.confirm("Zrušiť túto čakajúcu platbu?")) return;
      b.disabled = true;
      try {
        await fetchJson(`/api/payments/${encodeURIComponent(b.dataset.payNo)}/cancel`, { method: "POST" });
      } catch (err) {
        showToast(err?.message || "Zrušenie zlyhalo.");
      }
      void renderPayments();
    };
  });
}

// ---- Poradovník záujemcov z webu ----
document.getElementById("salesOpenBtn").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (!window.confirm("Poslať všetkým z poradovníka správu, že predaj je otvorený? Každý ju dostane len raz.")) return;
  btn.disabled = true;
  try {
    const r = await fetchJson("/api/leads/sales-open", { method: "POST" });
    showToast(`Správa odišla ${plural(r.sent, "človeku", "ľuďom", "ľuďom")}.` + (r.failed ? ` Neodišla: ${r.failed}.` : "") + (r.skipped ? ` Preskočení (už dostali, sú členmi alebo sú z formulára): ${r.skipped}.` : ""));
  } catch (err) {
    showToast(err?.message || "Správu sa nepodarilo poslať.");
  }
  btn.disabled = false;
  renderLeads();
});
// Odkaz z bota → členstvo (rovnako ako src/telegram.ts PLAN_TERM): c50 … c250 = posuvník na webe, ostatné sú staré odkazy.
// 11. 11. 2026: všetky odkazy vedú na jediné členstvo VIP Klub (p100).
// 19. 11. 2026: mesačné členstvo (staré odkazy ostávajú v zozname so štítkom „starý odkaz“).
const LEAD_PLAN_TERM = { stat: "p100", start: "p100", seria: "p100", vip: "p100", gold: "p100", platinum: "p100", onyx: "p100", sampion: "p100", klub: "p100" };
const LEAD_PLAN_LABEL = { premium: "starý odkaz Premium", clenstvo: "nevybral", otazka: "otázka z webu" };
for (const [k, t] of Object.entries(LEAD_PLAN_TERM)) LEAD_PLAN_LABEL[k] = `VIP Klub (starý odkaz)`;
for (const n of [30, 50, 75, 80, 100, 120, 150, 200, 250]) { LEAD_PLAN_TERM["c" + n] = "p100"; LEAD_PLAN_LABEL["c" + n] = `VIP Klub (starý odkaz ${n} tipov)`; }
LEAD_PLAN_LABEL.mesiac = LEAD_PLAN_LABEL.mesacne = "VIP Klub · 1 mesiac";
async function renderLeads() {
  const el = document.getElementById("leadsList");
  try {
    const leads = await fetchJson("/api/leads");
    if (!leads.length) {
      el.innerHTML = `<p class="empty">Zatiaľ sa nikto nezapísal.</p>`;
      return;
    }
    el.innerHTML = leads
      .map((l, i) => {
        const d = new Date(l.firstAt);
        const date = isNaN(d.getTime()) ? "" : longDate(d);
        return `<div class="mrow lead">
          <span class="mt"><b>${i + 1}. ${escapeHtml(l.name || "Neznámy")}${l.username ? ` <span class="faint">@${escapeHtml(l.username)}</span>` : ""}</b>
            <span>${l.paidAt ? "✅ zaplatil · " : l.salesMsgAt ? "✉️ dostal správu o predaji · " : ""}${escapeHtml(LEAD_PLAN_LABEL[String(l.plan).replace(/_waitlist$/, "")] || l.plan)} · zapísaný ${date} · ${l.email ? `formulár na webe · ${escapeHtml(l.email)}` : `ID ${escapeHtml(l.chatId)}`}</span>
            ${l.note ? `<span class="faint">„${escapeHtml(l.note)}“</span>` : ""}</span>
          <span class="ic">
            ${l.email ? `<a class="btn ghost xs" href="mailto:${encodeURIComponent(l.email)}">Napísať e-mail</a>` : `<a class="btn ghost xs" href="tg://user?id=${encodeURIComponent(l.chatId)}">Otvoriť chat</a>`}
            <button type="button" class="btn ghost xs" data-lead-add="${escapeHtml(l.chatId)}">Pridať ako člena</button>
            <button type="button" class="ib danger" data-lead-del="${escapeHtml(l.chatId)}" title="Odstrániť z poradovníka" aria-label="Odstrániť z poradovníka">${ICON.trash}</button>
          </span></div>`;
      })
      .join("");
    el.querySelectorAll("[data-lead-add]").forEach((b) => {
      b.onclick = () => {
        const l = leads.find((x) => String(x.chatId) === b.dataset.leadAdd);
        if (!l) return;
        document.getElementById("subName").value = l.name || "";
        document.getElementById("subContact").value = l.email || (l.username ? "@" + l.username : "");
        document.getElementById("subTelegramChatId").value = l.email ? "" : l.chatId;
        syncMemberPrice();
        goTo("spolupraca");
        showToast("Údaje sú vyplnené – skontroluj cenu a bank a klikni na „Uložiť členstvo“.");
      };
    });
    el.querySelectorAll("[data-lead-del]").forEach((b) => {
      b.onclick = async () => {
        if (!window.confirm("Odstrániť záujemcu z poradovníka?")) return;
        try {
          await fetchJson(`/api/leads/${encodeURIComponent(b.dataset.leadDel)}`, { method: "DELETE" });
        } catch { /* ignorujeme */ }
        renderLeads();
      };
    });
  } catch {
    el.innerHTML = `<p class="empty">Poradovník sa nepodarilo načítať.</p>`;
  }
}

// =====================================================================
// NÁSTROJE
// =====================================================================

// ---- Spätný test modelu ----
const BT_JOB_KEY = "tipradar-backtest-job";
let btPollTimer = null;
let btModal = null;
let btLastJob = null;

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* bez úložiska */ } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* bez úložiska */ } }

function pct(v) { return v == null ? "–" : `${fmtNum(v, 0)}${NB}%`; }
function diffCell(pred, real) {
  if (pred == null || real == null) return `<td class="num">–</td>`;
  const d = real - pred;
  const cls = Math.abs(d) < 5 ? "bt-good" : d < 0 ? "bt-bad" : "";
  return `<td class="num ${cls}">${d > 0 ? "+" : d < 0 ? "−" : ""}${fmtNum(Math.abs(d), 0)} b.</td>`;
}

async function openBacktest() {
  const to = new Date(); to.setDate(to.getDate() - 1);
  const from = new Date(); from.setDate(from.getDate() - 21);
  btModal = openModal(`
    <h3>Spätný test modelu</h3>
    <p class="muted small">Model vypočíta tipy pre odohrané zápasy len z údajov, ktoré boli známe pred výkopom, a porovná ich so skutočnými výsledkami. Ukáže, pri ktorých trhoch sa percentá zhodujú s realitou a kde model preceňuje alebo podceňuje. Kurzy sa nepoužívajú – test meria presnosť percent, nie zisk.</p>
    <div class="bt-leagues" id="btLeagues"><span class="faint small">Načítavam ligy…</span></div>
    <div class="form-grid four">
      <label class="fld">Od<input type="date" id="btFrom" value="${isoDay(from)}" /></label>
      <label class="fld">Do<input type="date" id="btTo" value="${isoDay(to)}" /></label>
      <label class="fld">Sezóna<input type="number" id="btSeason" min="2000" max="2100" value="${currentSeason()}" /></label>
      <label class="fld">Max. zápasov<input type="number" id="btMax" min="5" max="300" value="60" /></label>
    </div>
    <p class="faint small" id="btCost"></p>
    <div id="btProgress" class="small"></div>
    <div id="btReport" class="bt-report"></div>
    <div class="modal-actions wrap">
      <button type="button" class="btn ghost" id="btCopyBtn" hidden title="Skopíruje celý výsledok ako text – vlož ho do správy">Kopírovať ako text</button>
      <button type="button" class="btn ghost" id="btImgBtn" hidden title="Uloží celý výsledok ako jeden obrázok">Uložiť ako obrázok</button>
      <button type="button" class="btn ghost" data-close>Zavrieť</button>
      <button type="button" class="btn" id="btStartBtn">Spustiť test</button>
    </div>`, {
    wide: true,
    onClose: () => { clearTimeout(btPollTimer); btModal = null; },
  });
  const $ = (id) => document.getElementById(id);
  const btCost = () => {
    const n = parseInt($("btMax").value, 10) || 60;
    $("btCost").textContent = `Odhad: ${n} zápasov ≈ ${n * 15}–${n * 25} požiadaviek na API pri prvom behu (opakované zápasy a tímy sú rýchlejšie). Test beží na serveri, okno môžeš zavrieť a vrátiť sa neskôr.`;
  };
  btCost();
  $("btMax").addEventListener("input", btCost);
  $("btStartBtn").addEventListener("click", startBacktest);
  $("btCopyBtn").addEventListener("click", copyBacktest);
  $("btImgBtn").addEventListener("click", saveBacktestImage);
  try {
    const leagues = await fetchJson("/api/leagues");
    if (!btModal) return;
    // Po skupinách súťaží; ťuknutím na názov skupiny ju zapneš / vypneš celú.
    $("btLeagues").innerHTML = groupByLeague(leagues, (l) => l.name)
      .map((g) => `<div class="bt-lg-group"><button type="button" class="bt-lg-title" data-bt-group>${escapeHtml(g.title)}</button>${g.items
        .map((l) => `<label class="check"><input type="checkbox" value="${l.id}" checked /> ${escapeHtml(translateLeagueName(l.name))}</label>`)
        .join("")}</div>`)
      .join("");
    $("btLeagues").querySelectorAll("[data-bt-group]").forEach((b) => {
      b.onclick = () => {
        const boxes = [...b.parentElement.querySelectorAll("input")];
        const on = !boxes.every((x) => x.checked);
        boxes.forEach((x) => { x.checked = on; });
      };
    });
  } catch {
    if (btModal) $("btLeagues").innerHTML = `<span class="faint small">Ligy sa nepodarilo načítať.</span>`;
  }
  const last = lsGet(BT_JOB_KEY);
  if (last && btModal) pollBacktest(last);
}
document.getElementById("openBacktestBtn").addEventListener("click", () => openBacktest());

async function startBacktest() {
  const $ = (id) => document.getElementById(id);
  const leagueIds = Array.from(document.querySelectorAll("#btLeagues input:checked")).map((i) => Number(i.value));
  if (!leagueIds.length) { showToast("Vyber aspoň jednu ligu."); return; }
  try {
    const job = await postJson("/api/backtest", {
      leagueIds,
      season: parseInt($("btSeason").value, 10),
      from: $("btFrom").value,
      to: $("btTo").value,
      maxFixtures: parseInt($("btMax").value, 10) || 60,
    });
    lsSet(BT_JOB_KEY, job.id);
    pollBacktest(job.id);
  } catch (err) {
    showToast(`Test sa nepodarilo spustiť: ${err.message}`);
  }
}

async function pollBacktest(id) {
  clearTimeout(btPollTimer);
  if (!btModal) return;
  try {
    const job = await fetchJson(`/api/backtest/${encodeURIComponent(id)}`);
    if (!btModal) return;
    renderBacktest(job);
    if (job.status === "running") btPollTimer = setTimeout(() => pollBacktest(id), 3000);
  } catch {
    // úloha už neexistuje (napr. server sa reštartoval)
    lsDel(BT_JOB_KEY);
    if (!btModal) return;
    document.getElementById("btProgress").textContent = "";
    document.getElementById("btStartBtn").disabled = false;
  }
}

function renderBacktest(job) {
  btLastJob = job;
  const r = job.report;
  const p = job.progress || { done: 0, total: 0 };
  const running = job.status === "running";
  document.getElementById("btProgress").innerHTML = running
    ? `Prebieha test: ${p.done} / ${p.total || "?"} zápasov…<div class="bar big"><i style="width:${p.total ? (p.done / p.total) * 100 : 3}%"></i></div>`
    : job.status === "error"
      ? `<span class="loss">Test zlyhal: ${escapeHtml(job.error || "")}</span>`
      : `Hotovo – ${plural(r ? r.fixturesAnalyzed : 0, "zápas", "zápasy", "zápasov")}${r && r.fixturesFailed ? `, ${r.fixturesFailed} sa nepodarilo spracovať` : ""}.`;
  document.getElementById("btStartBtn").disabled = running;
  const canExport = job.status === "done" && !!(r && r.samples);
  document.getElementById("btCopyBtn").hidden = !canExport;
  document.getElementById("btImgBtn").hidden = !canExport;
  const reportEl = document.getElementById("btReport");
  if (!r || !r.samples) {
    reportEl.innerHTML = running ? "" : `<p class="muted">Pre zvolené obdobie a ligy sa nenašli žiadne vyhodnotiteľné zápasy.</p>`;
    return;
  }
  const b = r.bandOverall || {};
  const summary = b.count
    ? `<div class="bt-summary">Tipy v pásme 70 – 80${NB}% (tie, ktoré by appka odporučila): <strong>${b.count}</strong>, model v priemere <strong>${pct(b.avgPredicted)}</strong>, reálne vyšlo <strong class="${b.hitRate < b.avgPredicted - 5 ? "bt-bad" : "bt-good"}">${pct(b.hitRate)}</strong>.</div>`
    : "";
  const buckets = (r.buckets || []).filter((x) => x.count > 0).map((x) =>
    `<tr><td>${escapeHtml(x.label)}</td><td class="num">${x.count}</td><td class="num">${pct(x.avgPredicted)}</td><td class="num">${pct(x.hitRate)}</td>${diffCell(x.avgPredicted, x.hitRate)}</tr>`).join("");
  const markets = (r.markets || []).map((m) =>
    `<tr><td>${escapeHtml(m.market)}</td><td class="num">${m.count}</td><td class="num">${pct(m.avgPredicted)}</td><td class="num">${pct(m.hitRate)}</td>${diffCell(m.avgPredicted, m.hitRate)}<td class="num">${m.inBand && m.inBand.count ? `${pct(m.inBand.hitRate)} <span class="muted">(${m.inBand.count})</span>` : "–"}</td></tr>`).join("");
  reportEl.innerHTML = `
    ${summary}
    <h4>Podľa dôvery modelu</h4>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Pásmo</th><th class="num">Tipov</th><th class="num">Model</th><th class="num">Realita</th><th class="num">Rozdiel</th></tr></thead><tbody>${buckets}</tbody></table></div>
    <h4>Podľa trhov</h4>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Tipov</th><th class="num">Model</th><th class="num">Realita</th><th class="num">Rozdiel</th><th class="num">V pásme 65–80 %</th></tr></thead><tbody>${markets}</tbody></table></div>
    <p class="muted small">Rozdiel = realita mínus predpoveď v percentuálnych bodoch. Zelená: model sedí (do ±5 b.). Červená: model <strong>preceňuje</strong> – tipy vychádzajú menej často, než hovorí. Pri menej ako ~50 tipoch v riadku ber čísla len orientačne.</p>
    ${renderBacktestComparison(r, job.reportLegacy)}
    ${renderBacktestComparison(job.reportNew, r, true)}
    ${running ? "" : renderAbsenceImpact(job.absenceImpact)}
    ${running ? "" : renderBacktestOptimizer(r.optimizer)}`;
}

/** Vplyv chýbajúcich hráčov (zranenia, tresty) na presnosť – len zápasy, kde niekto chýbal. */
function renderAbsenceImpact(a) {
  if (!a || !a.fixtures || !a.withAbsences || !a.withAbsences.samples) return "";
  const err = (v) => (v == null ? "–" : fmtNum(v * 100, 1));
  const band = (x) => (x && x.inBand && x.inBand.count ? `${pct(x.inBand.hitRate)} <span class="muted">(${x.inBand.count})</span>` : "–");
  const rows = a.withAbsences.markets.filter((m) => /^Góly/.test(m.market)).map((m) => {
    const o = a.withoutAbsences.markets.find((x) => x.market === m.market);
    if (!o) return "";
    const cls = Math.abs(o.brier - m.brier) < 0.0005 ? "" : m.brier < o.brier ? "bt-good" : "bt-bad";
    return `<tr><td>${escapeHtml(m.market)}</td><td class="num">${m.count}</td><td class="num">${err(o.brier)}</td><td class="num ${cls}">${err(m.brier)}</td><td class="num">${band(o)}</td><td class="num">${band(m)}</td></tr>`;
  }).join("");
  const wb = a.withAbsences.bandOverall, ob = a.withoutAbsences.bandOverall;
  return `
    <h4>Vplyv chýbajúcich hráčov</h4>
    <div class="bt-summary">Zápasy, kde niekto chýbal (zranenie, trest): <strong>${a.fixtures}</strong>. Tipy v pásme bez zohľadnenia: <strong>${ob.count}</strong>, vyšlo <strong>${pct(ob.hitRate)}</strong> · so zohľadnením: <strong>${wb.count}</strong>, vyšlo <strong>${pct(wb.hitRate)}</strong>.</div>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Tipov</th><th class="num">Chyba – bez</th><th class="num">Chyba – s chýbajúcimi</th><th class="num">V pásme – bez</th><th class="num">V pásme – s</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="muted small">Chýbajúci hráči menia len očakávané góly, preto sú tu len gólové trhy. Zelená: so zohľadnením chýbajúcich je model presnejší.</p>`;
}

/** Hľadanie najlepšieho nastavenia (kalibrácia trhov, pásmo dôvery, min. zápasov). */
function renderBacktestOptimizer(o) {
  if (!o || !o.calibration || !o.calibration.length) return "";
  const k = (v) => (v == null || Number.isNaN(v) ? "–" : fmtNum(v, 2));
  const err = (v) => (v == null || Number.isNaN(v) ? "–" : fmtNum(v * 100, 1));
  const cal = o.calibration.map((c) => {
    const enough = c.bestK != null && !Number.isNaN(c.bestK);
    const better = enough && c.brierNow - c.brierBest > 0.002;
    // Riadok s „typ:trh" = jeden trh zvlášť (rohy domácich a hostí, 29. 10. 2026), len na porovnanie.
    const name = String(c.category).includes(":") ? `<span class="muted">↳</span> ${escapeHtml(c.markets.join(", "))} <span class="muted">(zvlášť)</span>` : escapeHtml(c.markets.join(", "));
    return `<tr><td>${name}</td><td class="num">${c.count}</td><td class="num">${k(c.currentK)}</td><td class="num ${better ? "bt-good" : ""}">${enough ? k(c.bestK) : '<span class="muted">málo tipov</span>'}</td><td class="num">${err(c.brierNow)}</td><td class="num">${enough ? err(c.brierBest) : "–"}</td><td class="num">${enough ? `${pct(c.avgPredictedBest)} → ${pct(c.hitRate)}` : "–"}</td></tr>`;
  }).join("");
  const set = (o.settings || []).map((r) => {
    const label = `${r.lo}–${r.hi} %, min. ${r.minGames} ${r.minGames >= 5 ? "zápasov" : "zápasy"}`;
    const tag = r.current ? ' <span class="muted">(teraz)</span>' : r.best ? ' <strong class="bt-good">← najlepšie</strong>' : "";
    return `<tr${r.best ? ' class="bt-best"' : ""}><td>${label}${tag}</td><td class="num">${r.count}</td><td class="num">${pct(r.avgPredicted)}</td><td class="num">${pct(r.hitRate)}</td>${diffCell(r.avgPredicted, r.hitRate)}</tr>`;
  }).join("");
  const best = (o.settings || []).find((r) => r.best);
  const mk = (o.marketsInBest || []).map((m) =>
    `<tr><td>${escapeHtml(m.market)}</td><td class="num">${m.count}</td><td class="num ${m.hitRate >= 66.7 ? "bt-good" : "bt-bad"}">${pct(m.hitRate)}</td></tr>`).join("");
  return `
    <h4>Hľadanie najlepšieho nastavenia</h4>
    <p class="muted small">1. krok: pre každý trh koeficient kalibrácie k, pri ktorom percentá modelu najlepšie sedia s realitou (1,00 = bez úpravy, nižšie = model je opatrnejší). Zelená: zmena by model spresnila.</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Tipov</th><th class="num">k teraz</th><th class="num">k najlepšie</th><th class="num">Chyba teraz</th><th class="num">Chyba najlepšie</th><th class="num">Model → realita</th></tr></thead><tbody>${cal}</tbody></table></div>
    <p class="muted small">2. krok: s najlepšou kalibráciou všetky kombinácie pásma dôvery a minimálneho počtu odohraných zápasov. Najlepšie = najvyššia úspešnosť pri aspoň polovici tipov oproti terajšku.</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Nastavenie</th><th class="num">Tipov</th><th class="num">Model</th><th class="num">Realita</th><th class="num">Rozdiel</th></tr></thead><tbody>${set}</tbody></table></div>
    ${best && mk ? `<p class="muted small">Trhy v najlepšom nastavení (${best.lo}–${best.hi} %). Pri kurze 1,60 je tip v zisku od úspešnosti 62,5 % – červené trhy by pri takých kurzoch prerábali.</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Tipov</th><th class="num">Vyšlo</th></tr></thead><tbody>${mk}</tbody></table></div>` : ""}
    <p class="muted small"><strong>Pozor:</strong> nastavenie nájdené na jednom období môže sedieť len náhodou. Zmenu sa oplatí urobiť, až keď podobné čísla vyjdú aj na inom období (napr. aug. – okt. 2024 a mar. – máj 2025).</p>`;
}

/** Porovnanie nového modelu s pôvodným (do 5. 10. 2026) na tých istých zápasoch. */
function renderBacktestComparison(r, old, newModel = false) {
  if (!r || !r.samples || !old || !old.samples) return "";
  const names = newModel ? ["súčasný", "nový"] : ["pôvodný", "nový"];
  const err = (v) => (v == null ? "–" : fmtNum(v * 100, 1));
  const band = (x) => (x && x.count ? `${pct(x.hitRate)} <span class="muted">(${x.count})</span>` : "–");
  const rows = r.markets.map((m) => {
    const o = old.markets.find((x) => x.market === m.market);
    if (!o) return "";
    const same = Math.abs(o.brier - m.brier) < 0.0005 && o.inBand.count === m.inBand.count;
    const cls = same ? "" : m.brier < o.brier ? "bt-good" : "bt-bad";
    const mr = (x) => `${pct(x.avgPredicted)} → ${pct(x.hitRate)}`;
    return `<tr><td>${escapeHtml(m.market)}</td><td class="num">${mr(o)}</td><td class="num">${mr(m)}</td><td class="num">${err(o.brier)}</td><td class="num ${cls}">${err(m.brier)}</td><td class="num">${band(o.inBand)}</td><td class="num">${band(m.inBand)}</td></tr>`;
  }).join("");
  const ob = old.bandOverall, nb = r.bandOverall;
  return `
    <h4>${newModel ? "Nový model (xG, únava, doma / vonku) oproti súčasnému" : "Nový model oproti pôvodnému"} (tie isté zápasy)</h4>
    <div class="bt-summary">Pásmo 70 – 80${NB}%: ${names[0]} model <strong>${ob.count}</strong> tipov, vyšlo <strong>${pct(ob.hitRate)}</strong> · ${names[1]} model <strong>${nb.count}</strong> tipov, vyšlo <strong>${pct(nb.hitRate)}</strong>.</div>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Trh</th><th class="num">Model → realita – ${names[0]}</th><th class="num">Model → realita – ${names[1]}</th><th class="num">Chyba – ${names[0]}</th><th class="num">Chyba – ${names[1]}</th><th class="num">V pásme – ${names[0]}</th><th class="num">V pásme – ${names[1]}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="muted small">Chyba = ako ďaleko boli percentá modelu od skutočnosti (Brierovo skóre × 100). <strong>Nižšia je lepšia.</strong> Zelená: ${names[1]} model je presnejší, červená: horší. ${newModel
      ? "Nový model (21. 10. 2026) = súčasný model + xG (kvalita šancí), únava a rotácia (dni voľna, zápasy za 14 dní) a rohy, karty, strely a fauly zvlášť doma a vonku. Spätný test je bez kurzov stávkoviek."
      : "Nový model = forma z gólov + kalibrácia striel, faulov, rohov a kariet (celá sezóna) a gólov navyše na začiatku sezóny. Kalibrácia (17. 10. 2026) vznikla z testov aug. – okt. 2024 a aug. – okt. 2026 – na poctivé overenie testuj iné obdobie, napr. mar. – máj 2025 (sezóna 2024)."}</p>`;
}

/** Hlavička exportu: obdobie, sezóna, počet zápasov. */
function btExportTitle() {
  const p = (btLastJob && btLastJob.params) || {};
  const r = btLastJob && btLastJob.report;
  return `TipRadar – spätný test ${p.from || ""} až ${p.to || ""}, sezóna ${p.season || ""}, ${r ? r.fixturesAnalyzed : 0} zápasov`;
}

async function copyBacktest() {
  const text = `${btExportTitle()}\n\n${document.getElementById("btReport").innerText}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast("Výsledok je skopírovaný – vlož ho do správy (Cmd+V).");
  } catch {
    // schránka nedostupná – stiahne sa ako textový súbor
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = "spatny-test.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  }
}

let html2canvasLoading = null;
function loadHtml2canvas() {
  if (window.html2canvas) return Promise.resolve(window.html2canvas);
  if (!html2canvasLoading) {
    html2canvasLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "vendor/html2canvas.min.js";
      s.onload = () => resolve(window.html2canvas);
      s.onerror = () => { html2canvasLoading = null; reject(new Error("knižnica sa nenačítala")); };
      document.head.appendChild(s);
    });
  }
  return html2canvasLoading;
}

async function saveBacktestImage(e) {
  const btn = e.currentTarget;
  btn.disabled = true;
  const old = btn.textContent;
  btn.textContent = "Ukladám…";
  // celý výsledok (bez rolovania) do jedného širokého obrázka
  const box = document.createElement("div");
  box.className = "bt-export";
  box.style.cssText = "position:absolute;left:-10000px;top:0;width:1200px;padding:28px;background:#0E0D0C;color:#F2EFEA;";
  box.innerHTML = `<h3 style="margin:0 0 12px;font-size:20px;">${escapeHtml(btExportTitle())}</h3>${document.getElementById("btReport").innerHTML}`;
  document.body.appendChild(box);
  try {
    const h2c = await loadHtml2canvas();
    const canvas = await h2c(box, { backgroundColor: "#0E0D0C", scale: 1.5 });
    const p = (btLastJob && btLastJob.params) || {};
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `spatny-test-${p.from || ""}-${p.to || ""}.png`;
    a.click();
  } catch (err) {
    showToast(`Obrázok sa nepodarilo uložiť (${err.message}). Použi „Kopírovať ako text“.`);
  } finally {
    box.remove();
    btn.disabled = false;
    btn.textContent = old;
  }
}

// ---- Návštevnosť tipradar.eu (bez cookies) ----
const VISIT_CLICK_LABELS = {
  free: "Tipy zadarmo (Telegram kanál)",
  premium: "Premium – poradovník",
  vip: "VIP – poradovník",
  kurz: "Chcem kurz",
  formular: "Formulár",
  telegram: "Telegram (iné odkazy)",
  instagram: "Instagram",
  email: "E-mail",
};
const VISIT_SOURCE_LABELS = { priamo: "Priamo / neznámy zdroj", instagram: "Instagram", facebook: "Facebook", telegram: "Telegram", google: "Google", tiktok: "TikTok", youtube: "YouTube" };

async function openVisits() {
  const m = openModal(`
    <h3>Návštevnosť tipradar.eu</h3>
    <p class="muted small">Bez cookies. Návštevník = jeden človek za deň (podľa skráteného odtlačku, ktorý sa každý deň mení).</p>
    <p class="muted small">Aby sa nepočítali tvoje vlastné návštevy, otvor raz v každom svojom zariadení a prehliadači <a href="https://tipradar.eu/?ja=1" target="_blank" rel="noopener">tipradar.eu/?ja=1</a>. Počítanie znova zapneš cez tipradar.eu/?ja=0.</p>
    <div data-body><p class="empty">Načítavam…</p></div>
    <div class="modal-actions"><button type="button" class="btn ghost" data-close>Zavrieť</button></div>`, { wide: true });
  const body = m.el.querySelector("[data-body]");
  try {
    const { days } = await fetchJson("/api/stats/visits?days=30");
    const list = Array.isArray(days) ? days : [];
    const sum = (arr, key) => arr.reduce((s, d) => s + (d[key] || 0), 0);
    const merge = (arr, key) => {
      const out = {};
      for (const d of arr) for (const [k, v] of Object.entries(d[key] || {})) out[k] = (out[k] || 0) + v;
      return Object.entries(out).sort((a, b) => b[1] - a[1]);
    };
    const today = list.slice(0, 1), week = list.slice(0, 7);
    const card = (label, visitors, views) =>
      `<div><small>${label}</small><b>${visitors}</b><span class="faint small">${views} ${views === 1 ? "zobrazenie" : views >= 2 && views <= 4 ? "zobrazenia" : "zobrazení"}</span></div>`;
    const rows = (entries, labels, total) =>
      entries.length
        ? entries.map(([k, v]) => `
          <div class="mb-row">
            <div class="mb-top"><span class="mb-name">${escapeHtml(labels[k] || k)}</span><span class="mb-num"><b>${v}</b></span></div>
            <div class="bar mb-bar"><i style="width:${total ? Math.round((v / total) * 100) : 0}%"></i></div>
          </div>`).join("")
        : `<p class="faint small">Zatiaľ nič.</p>`;
    const sources = merge(list, "sources"), clicks = merge(list, "clicks");
    const maxDay = Math.max(1, ...list.slice(0, 14).map((d) => d.visitors || 0));
    if (!m.el.isConnected) return;
    body.innerHTML = `
      <div class="kv-grid big">
        ${card("Dnes", sum(today, "visitors"), sum(today, "views"))}
        ${card("7 dní", sum(week, "visitors"), sum(week, "views"))}
        ${card("30 dní", sum(list, "visitors"), sum(list, "views"))}
      </div>
      <h4 class="ct">Posledných 14 dní (návštevníci)</h4>
      <div class="visits-days">
        ${list.slice(0, 14).reverse().map((d) => `
          <div class="visits-day" title="${escapeHtml(d.day)}: ${d.visitors} návštevníkov, ${d.views} zobrazení">
            <i style="height:${Math.round(((d.visitors || 0) / maxDay) * 100)}%"></i>
            <span>${Number(String(d.day).slice(8, 10))}.</span>
          </div>`).join("")}
      </div>
      <h4 class="ct">Odkiaľ prišli (30 dní)</h4>
      ${rows(sources, VISIT_SOURCE_LABELS, sources.reduce((s, e) => s + e[1], 0))}
      <h4 class="ct">Kliknutia (30 dní)</h4>
      ${rows(clicks, VISIT_CLICK_LABELS, Math.max(1, ...clicks.map((e) => e[1])))}
      <p class="muted small">Tip: do odkazu v bio na Instagrame daj <b>tipradar.eu/?utm_source=instagram</b>, potom sa zdroj započíta presne aj z aplikácie Instagramu.</p>`;
  } catch (err) {
    body.innerHTML = `<p class="empty">Návštevnosť sa nepodarilo načítať: ${escapeHtml(err.message || String(err))}</p>`;
  }
}
document.getElementById("openVisitsBtn").addEventListener("click", () => openVisits());
// 7. 12. 2026: skúšobné upozornenie na tip (Telegram, bot TipRadaru)
document.getElementById("testTipAlertBtn")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const b = btn.querySelector("b");
  btn.disabled = true;
  try {
    const r = await fetch("/api/admin/test-tip-alert", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Nepodarilo sa.");
    b.textContent = "✓ Poslané – pozri Telegram";
  } catch (err) {
    b.textContent = "✕ " + (err.message || "Nepodarilo sa.");
  }
  setTimeout(() => { btn.disabled = false; b.textContent = "🔔 Skúšobné upozornenie"; }, 6000);
});

// ---- Pozývacie odkazy do kanála zadarmo podľa zdroja (23. 11. 2026, Michal) ----
document.getElementById("freeLinksBtn")?.addEventListener("click", () => openFreeLinks());
async function openFreeLinks() {
  const m = openModal(`
    <h3>Pozývacie odkazy do kanála zadarmo</h3>
    <p class="muted small">Každý zdroj má vlastný odkaz. Koľko ľudí sa cez ktorý pridalo, uvidíš v Telegrame: kanál → Spravovať kanál → Pozývacie odkazy (odkazy vytvorené botom sú v časti od iných administrátorov).</p>
    <div data-body><p class="empty">Načítavam…</p></div>
    <div class="modal-actions">
      <button type="button" class="btn ghost" data-close>Zavrieť</button>
      <button type="button" class="btn" data-create hidden>Vytvoriť odkazy</button>
    </div>`, { wide: true });
  const body = m.el.querySelector("[data-body]");
  const createBtn = m.el.querySelector("[data-create]");
  const where = { instagram: "Vlož do bio na Instagrame (Upraviť profil → Odkazy).", web: "Používajú ho tlačidlá Telegram na tipradar.eu – netreba nič robiť.", reklama: "Daj ho ako odkaz v reklame na Mete." };
  const draw = (d) => {
    const missing = d.sources.some((s) => !s.url);
    createBtn.hidden = !missing;
    body.innerHTML = d.sources.map((s) => `
      <div class="fl-row" style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line, rgba(127,127,127,.25))">
        <div style="min-width:0"><b>${escapeHtml(s.name)}</b><br><span class="muted small">${escapeHtml(where[s.key] || "")}</span>
          ${s.url ? `<br><code style="word-break:break-all">${escapeHtml(s.url)}</code>` : `<br><span class="muted small">zatiaľ nevytvorený</span>`}</div>
        ${s.url ? `<button type="button" class="btn ghost" data-copy="${escapeHtml(s.url)}">Kopírovať</button>` : ""}
      </div>`).join("") + (d.configured ? "" : `<p class="empty">Kanál zadarmo nie je na serveri nastavený.</p>`);
    body.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); showToast("Odkaz skopírovaný."); } catch { showToast("Kopírovanie sa nepodarilo – označ odkaz a skopíruj ho ručne."); }
    }));
  };
  createBtn.addEventListener("click", async () => {
    createBtn.disabled = true;
    try { draw(await postJson("/api/telegram/free-links", {})); showToast("Odkazy sú vytvorené."); }
    catch (err) { showToast(`Nepodarilo sa: ${err.message}`); }
    finally { createBtn.disabled = false; }
  });
  try {
    const r = await fetch("/api/telegram/free-links", { cache: "no-store" });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || r.statusText);
    draw(d);
  } catch (err) {
    body.innerHTML = `<p class="empty">Nepodarilo sa načítať: ${escapeHtml(err.message || String(err))}</p>`;
  }
}

// ---- Doplnenie tipov od 1. 11. do kanála zadarmo (15. 11. 2026, Michal) ----
document.getElementById("freeHistoryBtn")?.addEventListener("click", () => openFreeHistory());
async function openFreeHistory() {
  const m = openModal(`
    <h3>Kanál zadarmo – tipy od 1. 11.</h3>
    <p class="muted small">Každý zaškrtnutý deň = jedna správa v kanáli zadarmo (ako ranné vyhodnotenie: tipy dňa, výsledky, bilancia od 1. 11.). Dni so značkou „už v kanáli“ tam bot už posielal – sú nezaškrtnuté, aby sa neopakovali. Medzi správami sú 3 sekundy.</p>
    <div data-body><p class="empty">Načítavam…</p></div>
    <div class="modal-actions">
      <button type="button" class="btn ghost" data-del hidden>Zmazať poslané z kanála</button>
      <button type="button" class="btn ghost" data-close>Zavrieť</button>
      <button type="button" class="btn" data-send disabled>Odoslať do kanála</button>
    </div>`, { wide: true });
  const body = m.el.querySelector("[data-body]");
  const sendBtn = m.el.querySelector("[data-send]");
  const delBtn = m.el.querySelector("[data-del]");
  const fmtDay = (d) => { const [y, mo, da] = d.split("-").map(Number); return `${da}. ${mo}. ${y}`; };
  const tgToHtml = (t) => t.replace(/\n/g, "<br>");
  let data;
  try {
    data = await fetchJson("/api/telegram/free-history");
  } catch (err) {
    body.innerHTML = `<p class="empty">Nepodarilo sa načítať: ${escapeHtml(err.message)}</p>`;
    return;
  }
  if (!data.configured) {
    body.innerHTML = `<p class="empty">Kanál zadarmo nie je na serveri nastavený (TELEGRAM_CHAT_ID_FREE).</p>`;
    return;
  }
  if (data.sentMessages > 0) {
    delBtn.hidden = false;
    delBtn.textContent = `Zmazať poslané z kanála (${data.sentMessages})`;
  }
  const days = data.days || [];
  if (!days.length) {
    body.innerHTML = `<p class="empty">Od 1. 11. zatiaľ nie je žiadny dohraný deň s tipmi.</p>`;
  } else {
    body.innerHTML = days.map((d) => `
      <details class="card" style="margin:8px 0;padding:10px 14px">
        <summary><label class="check" onclick="event.stopPropagation()"><input type="checkbox" data-day="${d.day}" ${d.posted ? "" : "checked"} /> <b>${fmtDay(d.day)}</b></label> · ${d.tips} ${d.tips === 1 ? "tip" : d.tips < 5 ? "tipy" : "tipov"}${d.posted ? ' · <span class="tag">už v kanáli</span>' : ""}</summary>
        <div class="small" style="margin-top:8px;line-height:1.5">${tgToHtml(d.text)}</div>
      </details>`).join("");
    sendBtn.disabled = false;
  }
  sendBtn.addEventListener("click", async () => {
    const chosen = [...body.querySelectorAll("[data-day]:checked")].map((i) => i.dataset.day);
    if (!chosen.length) { showToast("Nie je zaškrtnutý žiadny deň."); return; }
    if (!window.confirm(`Odoslať ${chosen.length} ${chosen.length === 1 ? "správu" : chosen.length < 5 ? "správy" : "správ"} do kanála zadarmo?`)) return;
    sendBtn.disabled = true;
    sendBtn.textContent = "Odosielam…";
    try {
      const r = await postJson("/api/telegram/free-history", { days: chosen });
      showToast(`Odoslané: ${r.sent}${r.failed ? ` · neodišlo: ${r.failed}` : ""}`);
      m.close();
    } catch (err) {
      showToast(`Odoslanie zlyhalo: ${err.message}`);
      sendBtn.disabled = false;
      sendBtn.textContent = "Odoslať do kanála";
    }
  });
  delBtn.addEventListener("click", async () => {
    if (!window.confirm("Zmazať z kanála zadarmo všetky správy poslané týmto tlačidlom?")) return;
    delBtn.disabled = true;
    try {
      const r = await fetchJson("/api/telegram/free-history", { method: "DELETE" });
      showToast(`Zmazané: ${r.deleted}`);
      m.close();
    } catch (err) {
      showToast(`Mazanie zlyhalo: ${err.message}`);
      delBtn.disabled = false;
    }
  });
}

// ---- Vypínače Telegram kanálov (15. 11. 2026, Michal: členské vypnuté, kým nebude 100 tipov; FREE od 15. 11. zapnutý) ----
(function wireTelegramChannels() {
  const parts = [
    { key: "free", btn: document.getElementById("tgFreeBtn"), state: document.getElementById("tgFreeState"), name: "kanál zadarmo (FREE)" },
    { key: "on", btn: document.getElementById("tgChannelsBtn"), state: document.getElementById("tgChannelsState"), name: "členské kanály (Členovia, Chat členov)" },
  ].filter((p) => p.btn && p.state);
  if (!parts.length) return;
  let cur = { on: false, free: false };
  const show = () => {
    for (const p of parts) {
      const on = cur[p.key] === true;
      p.state.textContent = on ? "zapnuté" : "vypnuté";
      p.state.style.color = on ? "var(--green, #3fb27f)" : "var(--red, #e5484d)";
      p.state.style.fontStyle = "normal";
    }
  };
  fetch("/api/telegram/channels", { cache: "no-store" })
    .then((r) => r.json())
    .then((d) => { cur = { on: d.on === true, free: d.free === true }; show(); })
    .catch(() => parts.forEach((p) => (p.state.textContent = "?")));
  for (const p of parts) {
    p.btn.addEventListener("click", async () => {
      const next = !(cur[p.key] === true);
      if (!window.confirm(`${next ? "Zapnúť" : "Vypnúť"} ${p.name}?${next ? " Výsledky z obdobia vypnutia sa dodatočne neposielajú." : ""}`)) return;
      p.btn.disabled = true;
      try {
        const d = await postJson("/api/telegram/channels", { [p.key]: next });
        cur = { on: d.on === true, free: d.free === true };
        show();
        showToast(`${p.name[0].toUpperCase() + p.name.slice(1)}: ${next ? "zapnuté" : "vypnuté"}.`);
      } catch (err) {
        showToast(`Nepodarilo sa: ${err.message}`);
      } finally {
        p.btn.disabled = false;
      }
    });
  }
})();

// ---- Trhy v ligách (30. 10. 2026) ----
async function openCoverage() {
  const m = openModal(`
    <h3>Trhy v ligách</h3>
    <p class="muted small">Appka sa pri každej lige pozrie na 3 najbližšie zápasy a na kurzy v API-Football (odtiaľ ich berie aj model). ✓ = trh s kurzom aspoň od 1 stávkovky pri všetkých zápasoch, čísla = pri koľkých zápasoch z koľkých. Držanie lopty stávkovky cez API neponúkajú v žiadnej lige.</p>
    <div data-body><p class="empty">Načítavam…</p></div>
    <div class="modal-actions"><button type="button" class="btn ghost" data-close>Zavrieť</button><button type="button" class="btn" data-run>Skontrolovať teraz</button></div>`, { wide: true });
  const body = m.el.querySelector("[data-body]");
  const runBtn = m.el.querySelector("[data-run]");
  let timer = null;
  const draw = (data) => {
    const job = data.job;
    const markets = data.markets || [];
    if (!job) { body.innerHTML = `<p class="faint small">Ešte nebola spustená. Ťukni na „Skontrolovať teraz“ (trvá asi 1 – 2 minúty, stojí pár stoviek požiadaviek z denného limitu).</p>`; return; }
    const running = !job.finishedAt;
    runBtn.disabled = running;
    runBtn.textContent = running ? `Kontrolujem… ${job.done} / ${job.total}` : "Skontrolovať znova";
    const cell = (r, k) => {
      if (!r.withOdds) return `<td class="num faint">–</td>`;
      const n = r.markets[k] || 0;
      const one = (r.single || {})[k] || 0;
      const oneTxt = one ? `<br><span class="faint small">1 stávkovka: ${one}/${r.withOdds}</span>` : "";
      return n === r.withOdds ? `<td class="num g">✓</td>` : n === 0 ? `<td class="num l">✕${oneTxt}</td>` : `<td class="num">${n}/${r.withOdds}${oneTxt}</td>`;
    };
    const score = (r) => (r.withOdds ? markets.filter((mk) => (r.markets[mk.key] || 0) === r.withOdds).length : null);
    const rowHtml = (r) => {
      const sc = score(r);
      const note = r.error ? `chyba: ${escapeHtml(r.error)}` : !r.fixtures ? "žiadne zápasy" : !r.withOdds ? "kurzy ešte nie sú" : "";
      return `<tr><td>${escapeHtml(r.name)}${r.country ? ` <span class="faint">${escapeHtml(r.country)}</span>` : ""}${note ? `<br><span class="faint small">${note}</span>` : ""}</td>${markets.map((mk) => cell(r, mk.key)).join("")}<td class="num ${sc == null ? "faint" : sc >= 6 ? "g" : sc <= 3 ? "l" : ""}">${sc == null ? "–" : `${sc}/${markets.length}`}</td></tr>`;
    };
    const head = `<tr><th>Súťaž</th>${markets.map((mk) => `<th class="num">${escapeHtml(mk.label)}</th>`).join("")}<th class="num">Spolu</th></tr>`;
    const sec = (title, rows) => (rows.length ? `<tr class="auto-lg-head"><td colspan="${markets.length + 2}">${escapeHtml(title)}</td></tr>${rows.map(rowHtml).join("")}` : "");
    const mine = job.rows.filter((r) => r.inProject);
    const others = job.rows.filter((r) => !r.inProject).sort((a, b) => (score(b) ?? -1) - (score(a) ?? -1));
    const names = [...new Set(job.rows.flatMap((r) => r.betNames || []))].sort();
    const namesHtml = `<p class="faint small"><b>Stávky so strelami a faulmi, ktoré API posiela:</b> ${names.length ? names.map(escapeHtml).join(", ") : "žiadne – API-Football ich pri týchto zápasoch nemá od žiadnej stávkovky."}</p>`;
    body.innerHTML = `<div class="table-wrap"><table class="bt-table cov-table"><thead>${head}</thead><tbody>${sec("V projekte", mine)}${sec("Ligy, ktoré nemáme – od najlepšej", others)}</tbody></table></div>
      ${job.rows.some((r) => r.betNames) ? namesHtml : ""}
      <p class="faint small">${running ? "Kontrola beží na serveri, okno môžeš zavrieť a vrátiť sa neskôr." : `Skontrolované ${escapeHtml(new Date(job.finishedAt).toLocaleString("sk-SK"))}.`} Ak pri lige vidíš „kurzy ešte nie sú“, stávkovky ešte nevypísali kurzy na najbližšie zápasy – skús o deň-dva.</p>`;
    if (running && m.el.isConnected) timer = setTimeout(load, 3000);
  };
  const load = async () => {
    try { draw(await fetchJson("/api/market-coverage")); } catch (err) { body.innerHTML = `<p class="l small">Nepodarilo sa načítať: ${escapeHtml(err.message)}</p>`; }
  };
  runBtn.onclick = async () => {
    clearTimeout(timer);
    try { await postJson("/api/market-coverage", {}); } catch (err) { showToast(`Spustenie zlyhalo: ${err.message}`); }
    load();
  };
  load();
}
document.getElementById("openCoverageBtn").addEventListener("click", () => openCoverage());

// ---- Štart ----
init();


// =====================================================================
// DNES (3. 11. 2026, Michal): úvodná obrazovka – tipy na dnes, včera, mesiac, členovia
// =====================================================================
var dnesLoading = false; // var: init() beží skôr, než sa sem skript dostane
async function renderDnes() {
  const pane = document.getElementById("dnesPane");
  if (!pane || dnesLoading) return;
  dnesLoading = true;
  const now = new Date();
  document.getElementById("dnesDate").textContent = now.toLocaleDateString("sk-SK", { weekday: "long", day: "numeric", month: "numeric" });
  try {
    let vbank = null; // 24. 11. 2026: virtuálny bank (/bank)
    const [tipsRaw, auto, subs, pays, autoSave] = await Promise.all([
      fetchJson("/api/tips").catch(() => null),
      fetchJson("/api/auto-tips").catch(() => null),
      fetchJson("/api/subscribers").catch(() => null),
      fetchJson("/api/payments").catch(() => null),
      fetchJson("/api/auto-save-status").catch(() => null),
      loadSavedTipKeys().catch(() => null),
      fetchJson("/api/virtual-bank").then((v) => (vbank = v)).catch(() => null),
    ]);
    const today = tipDayKey(now.toISOString());
    const yesterday = tipDayKey(new Date(now.getTime() - 86400000).toISOString());
    const month = today.slice(0, 7);
    const all = Array.isArray(tipsRaw) ? dedupeTips(tipsRaw) : [];
    if (all.length) currentHistoryTips = all; // pre „Poslať tipy dňa“
    const client = all.filter((t) => !t.watchOnly && !t.removedLeague && !isHiddenMarketTip(t)); // 18. 11. 2026: bez tipov z vyradených súťaží
    const stat = client.filter((t) => !isExcludedMarketTip(t) && !t.removedLeague);
    const units = (l) => l.filter((t) => (t.status === "won" || t.status === "lost") && typeof t.odds === "number" && t.odds > 1).reduce((s, t) => s + (t.status === "won" ? t.odds - 1 : -1), 0);
    const sumUp = (l) => { const won = l.filter((t) => t.status === "won").length, lost = l.filter((t) => t.status === "lost").length; return { won, lost, done: won + lost, profit: units(l) }; };
    const byTime = (a, b) => new Date(a.matchDate) - new Date(b.matchDate);
    const todayTips = client.filter((t) => tipDayKey(t.matchDate) === today).sort(byTime);
    const yTips = stat.filter((t) => tipDayKey(t.matchDate) === yesterday).sort(byTime);
    const mTips = stat.filter((t) => tipDayKey(t.matchDate).slice(0, 7) === month);
    const y = sumUp(yTips), m = sumUp(mTips);
    const sent = todayTips.filter((t) => t.telegramMessages && t.telegramMessages.length).length;
    const autoToday = (auto && auto.entries ? auto.entries : [])
      .filter((t) => !isHiddenMarketTip(t) && !isDroppedOffer(t) && tipDayKey(t.matchDate) === today && new Date(t.matchDate) > now && lateTipForClients(t) && !autoInHistory(t))
      .sort((a, b) => b.probability - a.probability)
      ; // 19. 11. 2026 (Michal): limit 3 tipy denne zrušený – klientom posiela podľa uváženia
    const subsList = Array.isArray(subs) ? subs : [];
    const active = subsList.filter(memberActive);
    const ending = active.filter((s) => (s.pkg && s.pkg.left != null && s.pkg.left <= 10) || daysUntil((s.pkg && s.pkg.validUntil) || s.nextPaymentDue) <= 7);
    const payPending = Array.isArray(pays) ? pays.filter((p) => p.status === "pending").length : 0;
    const j = (n) => `${signed(n, 1)}${NB}j.`;
    const st = { won: '<span class="res-b w">✓ vyšiel</span>', lost: '<span class="res-b l">✕ nevyšiel</span>', void: '<span class="res-b v">vrátený</span>' };
    // Privé (4. 11. 2026): úvod ako „radar dňa“ + tipy ako vstupenky (funkcie rovnaké ako predtým)
    const tipRow = (t, extra) => `<div class="dn-row">
        <span class="dn-time">${escapeHtml(timeHm(new Date(t.matchDate)))}</span>
        <span class="dn-main"><b>${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}${t.actualHomeGoals != null && t.actualAwayGoals != null ? ` <span class="dn-score">${t.actualHomeGoals}:${t.actualAwayGoals}</span>` : ""}</b>
          <span class="muted small">${escapeHtml(t.market)}: <b>${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}</b> · dôvera ${probTxt(t.probability)}${NB}%${typeof t.odds === "number" ? ` · kurz ${fmtOdds(t.odds)}` : ""}</span></span>
        <span class="dn-st">${extra}</span>
      </div>`;
    const ticket = (t, extra, isAuto) => `<article class="dn-ticket${isAuto ? " auto" : ""}">
        <header><span class="dn-t-time">${escapeHtml(timeHm(new Date(t.matchDate)))}</span><span class="dn-t-lg">${escapeHtml(translateLeagueName(t.leagueName || ""))}</span><span class="dn-t-st">${extra}</span></header>
        <div class="dn-t-teams">
          <div>${crest(t.homeTeamLogo, "crest dn-crest")}<b>${escapeHtml(translateTeamName(t.homeTeam))}</b></div>
          <div>${crest(t.awayTeamLogo, "crest dn-crest")}<b>${escapeHtml(translateTeamName(t.awayTeam))}</b></div>
        </div>
        <div class="dn-t-pick"><small>${escapeHtml(t.market)}</small><b>${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}</b></div>
        <footer>
          ${ring(t.probability, 46)}
          <span class="dn-t-k"><small>Dôvera</small><b>${probTxt(t.probability)}${NB}%</b></span>
          <span class="dn-t-k"><small>Kurz</small><b>${typeof t.odds === "number" ? fmtOdds(t.odds) : "–"}</b></span>
        </footer>
      </article>`;
    const todayHtml = todayTips.length
      // 4. 11. 2026 (Michal): dnešné tipy sa vyhodnotia až po skončení dňa – tu sa „vyšiel / nevyšiel“ neukazuje (výsledok je zajtra vo „Včera“).
      ? todayTips.map((t) => ticket(t, t.telegramMessages && t.telegramMessages.length ? '<span class="res-b v">✓ poslaný</span>' : '<span class="res-b p">neposlaný</span>')).join("")
      : "";
    const autoHtml = autoToday.length
      ? autoToday.map((t) => ticket(t, `<button type="button" class="btn xs" data-dn-add="${escapeHtml(t.id)}">+ Pridať</button>`, true)).join("")
      : "";
    // Dnešné zápasy, ktoré server prešiel – pre bežiacu lištu a časovú os. Tabuľka „Automatické ukladanie dnes“ odstránená (Michal 26. 12. 2026).
    const asList = autoSave && Array.isArray(autoSave.fixtures) ? autoSave.fixtures.filter((x) => tipDayKey(x.matchDate) === today) : [];
    // Radar dňa: ciferník 24 hodín, bodka = tip v čase výkopu (bližšie k stredu = vyššia dôvera), ručička = teraz
    const dial = (() => {
      const pos = (d, r) => { const h = d.getHours() + d.getMinutes() / 60; const a = (h / 24) * 2 * Math.PI - Math.PI / 2; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; };
      const rOf = (p) => 78 - Math.max(0, Math.min(1, (Number(p) - 65) / 20)) * 46;
      const ticks = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI - Math.PI / 2; const r1 = i % 6 === 0 ? 86 : 90; return `<line x1="${(100 + r1 * Math.cos(a)).toFixed(1)}" y1="${(100 + r1 * Math.sin(a)).toFixed(1)}" x2="${(100 + 95 * Math.cos(a)).toFixed(1)}" y2="${(100 + 95 * Math.sin(a)).toFixed(1)}" class="${i % 6 === 0 ? "tk6" : ""}"/>`; }).join("");
      const labels = [[0, "0"], [6, "6"], [12, "12"], [18, "18"]].map(([h, l]) => { const a = (h / 24) * 2 * Math.PI - Math.PI / 2; return `<text x="${(100 + 76 * Math.cos(a)).toFixed(1)}" y="${(100 + 76 * Math.sin(a) + 3).toFixed(1)}">${l}</text>`; }).join("");
      const dots = [...todayTips.map((t) => [t, "tip"]), ...autoToday.map((t) => [t, "auto"])].map(([t, k]) => {
        const [x, yy] = pos(new Date(t.matchDate), rOf(t.probability));
        const cls = k; // výsledok až po skončení dňa
        return `<g class="dot ${cls}"><circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="9" class="halo"/><circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="4"/></g>`;
      }).join("");
      const [hx, hy] = pos(now, 92);
      return `<svg viewBox="0 0 200 200" class="dn-dial" aria-hidden="true">
        <circle cx="100" cy="100" r="96" class="rim"/><circle cx="100" cy="100" r="62" class="in"/><circle cx="100" cy="100" r="32" class="in"/>
        <g class="tks">${ticks}</g><g class="lbl">${labels}</g>
        <g class="sweep"><path d="M100 100 L100 8 A92 92 0 0 1 165 35 Z"/></g>
        <line x1="100" y1="100" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" class="hand"/>
        ${dots}<circle cx="100" cy="100" r="3.5" class="hub"/></svg>`;
    })();
    const hr = now.getHours();
    const hello = hr < 10 ? "Dobré ráno" : hr < 18 ? "Dobrý deň" : "Dobrý večer";
    const nextTip = todayTips.find((t) => new Date(t.matchDate) > now);
    const pctRing = (won, done) => { const v = done ? (won / done) * 100 : 0; const C = 2 * Math.PI * 20; return `<svg viewBox="0 0 48 48" class="dn-pr" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="20" class="v" stroke-dasharray="${((C * v) / 100).toFixed(1)} 999"/></svg><i>${done ? Math.round(v) + NB + "%" : "–"}</i>`; };
    // VYSIELANIE (18. 11. 2026, Michal: „úplne nový, niečo špeciálne“): bežiaca lišta zápasov, tabuľa dňa, časová os dňa
    const tickItems = [
      ...todayTips.map((t) => `<span class="tk-i tk-tip"><b>${escapeHtml(timeHm(new Date(t.matchDate)))}</b> ${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))} <em>${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}${typeof t.odds === "number" ? ` @ ${fmtOdds(t.odds)}` : ""}</em></span>`),
      ...asList.map((x) => `<span class="tk-i"><b>${escapeHtml(timeHm(new Date(x.matchDate)))}</b> ${escapeHtml(translateTeamName(x.homeTeam))} – ${escapeHtml(translateTeamName(x.awayTeam))}</span>`),
    ];
    const tickHtml = tickItems.length ? tickItems.join('<i class="tk-sep">◆</i>') : `<span class="tk-i">Dnes zatiaľ žiadne sledované zápasy</span><i class="tk-sep">◆</i><span class="tk-i">Model prepočíta zápasy po spustení analýzy</span>`;
    const H0 = 10, H1 = 24; // časová os 10:00 – 24:00
    const xOf = (d) => { const h = d.getHours() + d.getMinutes() / 60; return Math.max(0, Math.min(100, ((h - H0) / (H1 - H0)) * 100)); };
    const nowX = xOf(now);
    const tlFix = asList.map((x) => `<i class="tl-fx" style="left:${xOf(new Date(x.matchDate)).toFixed(2)}%"></i>`).join("");
    const tlTips = [...todayTips.map((t) => [t, ""]), ...autoToday.map((t) => [t, " auto"])].map(([t, k], i) => `<span class="tl-tip${k}" style="left:${xOf(new Date(t.matchDate)).toFixed(2)}%;--row:${i % 2}"><i></i><b>${escapeHtml(timeHm(new Date(t.matchDate)))} · ${escapeHtml(translateTeamName(t.homeTeam))}</b><small>${probTxt(t.probability)}${NB}%</small></span>`).join("");
    const tlHours = [10, 12, 14, 16, 18, 20, 22, 24].map((h) => `<span style="left:${(((h - H0) / (H1 - H0)) * 100).toFixed(2)}%">${h === 24 ? "24" : h}:00</span>`).join("");
    const dayNames = ["nedeľa", "pondelok", "utorok", "streda", "štvrtok", "piatok", "sobota"];
    const monNames = ["január", "február", "marec", "apríl", "máj", "jún", "júl", "august", "september", "október", "november", "december"];
    const cell = (label, val, sub, cls = "", go = "") => `<${go ? `button type="button" data-dn-go="${go}"` : "div"} class="sb-cell ${cls}"><small>${label}</small><b>${val}</b><span>${sub}</span></${go ? "button" : "div"}>`;
    pane.innerHTML = `
      <div class="tk" aria-label="Dnešné zápasy"><span class="tk-lbl"><i></i>Dnes</span><div class="tk-mask"><div class="tk-run">${tickHtml}<i class="tk-sep">◆</i>${tickHtml}<i class="tk-sep">◆</i></div></div></div>

      <section class="sb">
        <div class="sb-date"><b>${now.getDate()}</b><span>${dayNames[now.getDay()]}<br>${monNames[now.getMonth()]}</span></div>
        <div class="sb-main">
          <span class="dn-hello">${hello}, Michal</span>
          <h3 class="dn-big">${todayTips.length ? `${plural(todayTips.length, "tip", "tipy", "tipov")} <em>na dnes</em>` : `Dnes zatiaľ <em>bez tipu</em>`}</h3>
          <p class="dn-lead">${todayTips.length ? `${sent} ${sent === 1 ? "poslaný" : sent >= 2 && sent <= 4 ? "poslané" : "poslaných"} členom${nextTip ? ` · najbližší výkop o ${escapeHtml(timeHm(new Date(nextTip.matchDate)))}` : " · všetky zápasy už začali"}` : autoToday.length ? `Server našiel ${plural(autoToday.length, "tip", "tipy", "tipov")} – pridajte ${autoToday.length === 1 ? "ho" : "ich"} nižšie.` : "Spustite analýzu a model prejde všetky zápasy dňa."}</p>
          <div class="dn-hero-act"><button type="button" class="btn" data-dn-go="tipy">Nájsť tipy dňa</button><button type="button" class="btn ghost" data-dn-go="zapasy">Zápasy</button></div>
        </div>
        <div class="sb-count"><b>${todayTips.length}</b><span>${todayTips.length === 1 ? "tip" : todayTips.length >= 2 && todayTips.length <= 4 ? "tipy" : "tipov"}<br>na dnes</span><small>${asList.length} ${asList.length === 1 ? "sledovaný zápas" : asList.length >= 2 && asList.length <= 4 ? "sledované zápasy" : "sledovaných zápasov"}</small></div>
      </section>

      <section class="tl">
        <header><b>Deň v zápasoch</b><span><i class="lg-fx"></i>zápas <i class="lg-tip"></i>tip <i class="lg-now"></i>teraz</span></header>
        <div class="tl-track">${tlFix}${tlTips}${nowX > 0 && nowX < 100 ? `<span class="tl-now" style="left:${nowX.toFixed(2)}%"><b>${escapeHtml(timeHm(now))}</b></span>` : ""}</div>
        <div class="tl-hours">${tlHours}</div>
      </section>

      <section class="sb-strip">
        ${cell("Včera", y.done ? j(y.profit) : "–", y.done ? `${y.won} z ${y.done} vyšlo` : yTips.length ? "čaká na výsledky" : "bez tipu", y.profit > 0 ? "g" : y.profit < 0 ? "l" : "")}
        ${cell("Tento mesiac", m.done ? j(m.profit) : "–", m.done ? `${m.won} z ${m.done} vyšlo · ${Math.round((m.won / m.done) * 100)}${NB}%` : "zatiaľ bez výsledkov", m.profit > 0 ? "g" : m.profit < 0 ? "l" : "")}
        ${vbank && vbank.saved ? `<a class="sb-cell ${vbank.profit > 0 ? "g" : vbank.profit < 0 ? "l" : ""}" href="/bank" style="text-decoration:none"><small>Virtuálny bank</small><b>${escapeHtml(Math.round(vbank.bank).toLocaleString("sk-SK").replace(/\u00a0|\u202f/g, NB))}${NB}€</b><span>vklad na tip dnes ${escapeHtml(String(vbank.nextStake))}${NB}€</span></a>` : ""}
        ${cell("Členovia", String(active.length), `${ending.length ? `${ending.length} čoskoro končí` : "aktívnych"}${payPending ? ` · ${payPending} čaká platba` : ""}`, ending.length || payPending ? "warn" : "", "clenovia")}
      </section>

      <h3 class="sh">Tipy na dnes <small>vyhodnotenie po skončení dňa</small></h3>
      ${todayHtml || autoHtml ? `<div class="dn-tickets">${todayHtml}${autoHtml}</div>${autoHtml ? `<p class="faint small dn-note">Tip, ktorý server našiel asi hodinu pred výkopom. Server ho sám neukladá – uložíš ho cez „+ Pridať“.</p>` : ""}` : `<div class="card dn-card"><p class="empty">Na dnes zatiaľ žiadny tip.</p></div>`}

      <div class="dn-two">
        <div>
          <h3 class="sh">Včera</h3>
          <div class="card dn-card">
            ${yTips.length ? yTips.map((t) => tipRow(t, st[t.status] || '<span class="res-b v">čaká</span>')).join("") : `<p class="empty">Včera bez tipu.</p>`}
          </div>
        </div>
        <div>
          <h3 class="sh">Členovia</h3>
          <div class="card dn-card">
            ${ending.length ? ending.map((s) => `<div class="dn-row dn-m"><span class="dn-main"><b>${escapeHtml(s.name)}</b><span class="muted small">${escapeHtml(MEMBER_NAME[s.length] || "")}${s.pkg && s.pkg.left != null ? ` · ostáva ${plural(s.pkg.left, "tip", "tipy", "tipov")}` : ""}</span></span><span class="dn-st"><span class="res-b p">končí</span></span></div>`).join("") : `<p class="empty">Nikomu členstvo čoskoro nekončí.</p>`}
            ${payPending ? `<p class="small warn" style="margin:10px 0 0">${plural(payPending, "platba čaká", "platby čakajú", "platieb čaká")} na potvrdenie.</p>` : ""}
            <div class="dn-actions"><button type="button" class="btn ghost sm" data-dn-go="clenovia">Otvoriť členov</button></div>
          </div>
        </div>
      </div>`;
    pane.querySelectorAll("[data-dn-go]").forEach((b) => (b.onclick = () => goTo(b.dataset.dnGo)));
    pane.querySelectorAll("[data-dn-add]").forEach((b) => {
      b.onclick = async () => {
        const t = autoToday.find((x) => x.id === b.dataset.dnAdd);
        if (!t) return;
        b.disabled = true;
        if (await addAutoTip(t)) { dnesLoading = false; void renderDnes(); } else b.disabled = false;
      };
    });
  } catch (err) {
    pane.innerHTML = `<p class="empty">Nepodarilo sa načítať: ${escapeHtml(err.message)}</p>`;
  } finally {
    dnesLoading = false;
  }
}
document.getElementById("dnesReloadBtn")?.addEventListener("click", () => void renderDnes());
document.getElementById("dnesSendBtn")?.addEventListener("click", () => openSendDayTips());


// =====================================================================
// VŠETKY TRHY (4. 11. 2026, Michal): z každého trhu jedna predpoveď modelu (najvyššia šanca do 80 %),
// server ju po zápase vyhodnotí bez ohľadu na pravidlá pre klientov. Ukazuje, v ktorých trhoch model sedí.
// =====================================================================
// Najsilnejší tip z každého zápasu (9. 11. 2026, Michal) – server ho zapíše pri automatickej analýze
// (asi hodinu pred výkopom) a vyhodnotí po zápase. Klientom nejde, do štatistík sa neráta.
// Skúška „kurz od 2,00“ (16. 11. 2026, Michal) – rovnaká tabuľka ako Najsilnejší tip zápasu.
// Skúška „hodnota od +10 %“ (17. 11. 2026, Michal): klientom ide ďalej hranica +5 %, tu sa ticho porovnáva,
// ako by dopadli len tipy s hodnotou aspoň +10 % (pravdepodobnosť × kurz ≥ 1,10). Od 17. 11. 2026.
const EV10_SINCE = "2026-11-17";
// 22. 11. 2026 (Michal): ako by vyzerali štatistiky len s tipmi od 72 % (od 22. 11. 0:42 nová hranica pre nové tipy).
// Len porovnanie – nič sa nepresúva, tipy 70 – 72 % ostávajú v štatistikách.
function renderConf72(statTips) {
  const box = document.getElementById("conf72Result");
  if (!box) return;
  const sumEl = document.querySelector('[data-fold-sum="dovera72"]');
  const fmt2 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ",");
  const all = statTips.filter((t) => !(t.legs && t.legs.length) && typeof t.probability === "number");
  const grp = (list) => {
    const done = list.filter((t) => t.status === "won" || t.status === "lost");
    const won = done.filter((t) => t.status === "won").length;
    const withOdds = done.filter((t) => typeof t.odds === "number" && t.odds > 1);
    const profit = withOdds.reduce((a, t) => a + (t.status === "won" ? t.odds - 1 : -1), 0);
    const avgOdds = withOdds.length ? withOdds.reduce((a, t) => a + t.odds, 0) / withOdds.length : null;
    return { n: done.length, won, profit, avgOdds, pending: list.filter((t) => t.status === "pending").length };
  };
  const hi = grp(all.filter((t) => t.probability >= 72));
  // 27. 12. 2026 (Michal: „aké by boli štatistiky len od 70 %“) – len prepočet. Hranica 69,5 = tipy, ktoré appka ukazuje ako 70 %.
  const in70 = all.filter((t) => t.probability >= 69.5);
  const hi70 = grp(in70), lo70 = grp(all.filter((t) => t.probability < 69.5));
  const noProb = grp(statTips.filter((t) => !(t.legs && t.legs.length) && typeof t.probability !== "number"));
  const monthKey = (t) => new Date(t.matchDate).toLocaleDateString("sv-SE", { timeZone: "Europe/Bratislava" }).slice(0, 7);
  const months = [...new Set(in70.map(monthKey))].sort();
  const tot = grp(all);
  const line = (label, g) => `<tr><td>${label}</td><td>${g.n}</td><td>${g.n ? `${g.won} (${Math.round((g.won / g.n) * 100)}${NB}%)` : "–"}</td><td>${g.avgOdds ? g.avgOdds.toFixed(2).replace(".", ",") : "–"}</td><td class="${g.profit > 0 ? "g" : g.profit < 0 ? "l" : ""}">${g.n ? fmt2(g.profit) + " j." : "–"}</td><td>${g.pending || ""}</td></tr>`;
  if (sumEl) sumEl.textContent = hi70.n ? `od 70 %: ${hi70.n} tipov · ${Math.round((hi70.won / hi70.n) * 100)}${NB}% · ${fmt2(hi70.profit)} j.` : "Všetky tipy v štatistikách";
  box.innerHTML = `<p class="muted small">Všetky tipy zo štatistík (ako na webe). Je to len porovnanie, v štatistikách sa nič nemení. Zisk pri vklade 1 jednotka na tip.</p>
  <table class="bt-table"><thead><tr><th></th><th>Vyhodnotené</th><th>Vyšlo</th><th>Priem. kurz</th><th>Zisk</th><th>Čaká</th></tr></thead><tbody>
  ${line("<b>Všetky tipy (teraz)</b>", tot)}${line("<b>Len od 65 %</b>", grp(all.filter((t) => t.probability >= 64.5)))}${line("<b>Len od 70 %</b>", hi70)}${line("Pod 70 % (vypadli by)", lo70)}${line("Len od 72 %", hi)}${noProb.n ? line("Bez uloženej dôvery (nie sú v riadkoch vyššie)", noProb) : ""}${months.map((m) => line(`Od 70 % · ${Number(m.slice(5))}/${m.slice(0, 4)}`, grp(in70.filter((t) => monthKey(t) === m)))).join("")}</tbody></table>`;
}
function renderEv10(statTips) {
  const box = document.getElementById("ev10Result");
  if (!box) return;
  const sumEl = document.querySelector('[data-fold-sum="hodnota10"]');
  const fmt2 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ",");
  const all = statTips.filter((t) => !(t.legs && t.legs.length) && String(t.matchDate || "").slice(0, 10) >= EV10_SINCE && typeof t.odds === "number" && typeof t.probability === "number");
  const grp = (list) => {
    const done = list.filter((t) => t.status === "won" || t.status === "lost");
    const won = done.filter((t) => t.status === "won").length;
    const profit = done.reduce((a, t) => a + (t.status === "won" ? t.odds - 1 : -1), 0);
    return { n: done.length, won, profit, pending: list.filter((t) => t.status === "pending").length };
  };
  const hi = grp(all.filter((t) => (t.probability / 100) * t.odds >= 1.1));
  const lo = grp(all.filter((t) => (t.probability / 100) * t.odds < 1.1));
  const tot = grp(all);
  const line = (label, g) => `<tr><td>${label}</td><td>${g.n}</td><td>${g.n ? `${g.won} (${Math.round((g.won / g.n) * 100)}${NB}%)` : "–"}</td><td class="${g.profit > 0 ? "g" : g.profit < 0 ? "l" : ""}">${g.n ? fmt2(g.profit) + " j." : "–"}</td><td>${g.pending || ""}</td></tr>`;
  if (sumEl) sumEl.textContent = hi.n ? `${hi.n} tipov · ${Math.round((hi.won / hi.n) * 100)}${NB}% · ${fmt2(hi.profit)} j.` : "Tiché sledovanie od 17. 11.";
  box.innerHTML = `<p class="muted small">Klientom ide ďalej hranica hodnoty +5${NB}%. Tu sa ticho porovnáva, ako by dopadli len tipy s hodnotou aspoň +10${NB}% (šanca × kurz ≥ 1,10, napr. pri 70${NB}% kurz aspoň 1,58). Rátajú sa tipy zo štatistík od 17. 11. 2026, zisk pri vklade 1 jednotka na tip. Vyhodnotiť 1. 12.</p>
  <table class="bt-table"><thead><tr><th></th><th>Vyhodnotené</th><th>Vyšlo</th><th>Zisk</th><th>Čaká</th></tr></thead><tbody>
  ${line("Hodnota od +10 %", hi)}${line("Hodnota +5 – 10 % (by vypadli)", lo)}${line("Všetky tipy klientom", tot)}</tbody></table>
  ${ev10List(all)}`;
}
// 18. 11. 2026 (Michal): v dlaždici ukázať aj konkrétne tipy – zápas, tip, kurz, dôvera, hodnota, výsledok.
// Sú to tipy, ktoré UŽ išli klientom a rátajú sa v štatistikách (značka „klientom ✓“), preto bez tlačidla Pridať.
function ev10List(all) {
  const ST = { won: '<b class="g">✓ vyšiel</b>', lost: '<b class="l">✕ nevyšiel</b>', void: '<span class="faint">↺ vrátený</span>', pending: '<span class="faint">čaká</span>' };
  const rows = all.slice().sort((a, b) => new Date(b.matchDate) - new Date(a.matchDate)).map((t) => {
    const ev = (t.probability / 100) * t.odds;
    const hiT = ev >= 1.1;
    return `<tr${hiT ? "" : ' class="faint"'}><td class="faint small">${escapeHtml(new Date(t.matchDate).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }))}</td><td><b>${escapeHtml(translateTeamName(t.homeTeam))} – ${escapeHtml(translateTeamName(t.awayTeam))}</b><br><span class="small">${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, t.homeTeam, t.awayTeam))}</span></td><td>${fmtOdds(t.odds)}<br><span class="faint small">${probTxt(t.probability)}${NB}%</span></td><td class="${hiT ? "g" : ""}">${ev >= 1 ? "+" : ""}${Math.round((ev - 1) * 100)}${NB}%</td><td>${ST[t.status] || ST.pending}<br><span class="faint small">klientom ✓</span></td></tr>`;
  }).join("");
  if (!rows) return "";
  return `<details open><summary class="small">Tipy (zápas a tip) – zvýraznené sú tipy s hodnotou od +10${NB}%</summary>
    <p class="faint small">Všetky tieto tipy už išli klientom a rátajú sa v štatistikách, preto pri nich nie je tlačidlo Pridať.</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th>Dátum</th><th>Zápas a tip</th><th>Kurz · dôvera</th><th>Hodnota</th><th>Výsledok</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}
const ODDS2_TEXT = {
  boxId: "odds2Result", fold: "kurz2", emptySum: "Tiché sledovanie od 16. 11.",
  intro: `Pri každom zápase server asi hodinu pred výkopom vyberie najviac jeden tip s kurzom stávkoviek aspoň 2,00 a hodnotou +5 až +25${NB}% (pri kurze 2,00 je to šanca modelu asi 53 – 62${NB}%), bez rozporu so stávkovkami. Po zápase ho vyhodnotí. Klientom nejde a do štatistík sa neráta.`,
};
const OCT_TEXT = {
  boxId: "octResult", fold: "oktober", emptySum: "Tiché sledovanie od 19. 11.",
  intro: `Pravidlá zo začiatku štatistík (10. – 19. 10. 2026), od 22. 11. znova presne ako v októbri: dôvera len z modelu (bez zmiešania so stávkovkami), pásmo 68 – 80${NB}%, kurz z API aspoň 1,60, hodnota +5 až +25${NB}%, zo zápasu najviac 1 tip z typu (góly, rohy, karty…). Server ich vyberá asi hodinu pred výkopom a po zápase vyhodnotí. Klientom nejde a do štatistík sa neráta – na konci mesiaca porovnať so súčasnými tipmi.`,
};
// 19. 11. 2026 (Michal): ktoré tipy by spätne prešli pravidlami „Ako v októbri“ (z tichej evidencie od 20. 10.).
async function renderOctoberRetro() {
  const box = document.getElementById("octResult");
  if (!box) return;
  let d;
  try { d = await fetchJson("/api/october-retro"); } catch (err) { return; }
  const fmt2 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ",");
  const row = (label, g) => `<tr><td>${label}</td><td>${g.n}</td><td>${g.n ? `${g.won} (${Math.round((g.won / g.n) * 100)}${NB}%)` : "–"}</td><td class="${g.profit > 0 ? "g" : g.profit < 0 ? "l" : ""}">${g.n ? fmt2(g.profit) + " j." : "–"}</td><td>${g.avgOdds ? fmtOdds(g.avgOdds) : "–"}</td><td>${g.days ? (g.n / g.days).toFixed(1).replace(".", ",") : "–"}</td></tr>`;
  const ST = { won: '<b class="g">✓</b>', lost: '<b class="l">✕</b>' };
  const list = (d.noConflict.list || []).map((t) => `<tr><td class="faint small">${escapeHtml(new Date(t.matchDate).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }))}</td><td>${escapeHtml(translateTeamName(t.match.split(" – ")[0] || ""))} – ${escapeHtml(translateTeamName(t.match.split(" – ")[1] || ""))}<br><span class="small">${escapeHtml(t.market)}: ${escapeHtml(translateNamesInText(t.selection, "", ""))}</span></td><td>${fmtOdds(t.odds)}</td><td>${probTxt(t.model)}${NB}%<br><span class="faint small">stávk. ${Math.round(t.bookmakers)}${NB}%</span></td><td>${ST[t.outcome] || ""}</td></tr>`).join("");
  const html = `<div class="oct-retro"><h4>Spätne – ktoré tipy by prešli (zápasy od ${escapeHtml(new Date(d.from || Date.now()).toLocaleDateString("sk-SK"))})</h4>
    <p class="faint small">Z tichej evidencie modelu a stávkoviek: dôvera len z modelu 68 – 80${NB}%, kurz z API aspoň 1,60, hodnota +5 až +25${NB}%, zo zápasu 1 tip z typu. Zápasy zo všetkých súťaží, ktoré server prešiel – aj tie, ktoré klientom nešli. Zisk pri vklade 1 jednotka, kurz z API.</p>
    <div class="table-wrap"><table class="bt-table"><thead><tr><th></th><th>Tipy</th><th>Vyšlo</th><th>Zisk</th><th>Priem. kurz</th><th>Tipov denne</th></tr></thead><tbody>
    ${row("S filtrom rozporu so stávkovkami", d.noConflict)}${row("Bez filtra (len model, ako do 19. 10.)", d.all)}${d.noConflict70 ? row("Od 70 % (s filtrom)", d.noConflict70) : ""}${d.agree70 ? row("Návrh: od 70 %, rozdiel so stávkovkami max. 10 b.", d.agree70) : ""}</tbody></table></div>
    ${list ? `<details><summary class="small">Tipy s filtrom rozporu (posledných 150)</summary><div class="table-wrap"><table class="bt-table"><tbody>${list}</tbody></table></div></details>` : ""}</div>`;
  box.querySelector(".oct-retro")?.remove();
  box.insertAdjacentHTML("afterbegin", html);
  const kb = document.getElementById("k160Result");
  if (kb && d.cur160_70) {
    kb.querySelector(".oct-retro")?.remove();
    kb.insertAdjacentHTML("afterbegin", `<div class="oct-retro"><h4>Spätne (zápasy od ${escapeHtml(new Date(d.from || Date.now()).toLocaleDateString("sk-SK"))})</h4>
      <p class="faint small">Z tichej evidencie: dôvera 70${NB}% model + 30${NB}% stávkovky (ako pri tipoch pre klientov), kurz z API aspoň 1,60, hodnota +5 až +25${NB}%, bez rozporu, 1 tip z typu. Zo všetkých zápasov, ktoré server prešiel. Pre porovnanie: teraz klientom (kurz od 1,50, 70 – 80${NB}%).</p>
      <div class="table-wrap"><table class="bt-table"><thead><tr><th></th><th>Tipy</th><th>Vyšlo</th><th>Zisk</th><th>Priem. kurz</th><th>Tipov denne</th></tr></thead><tbody>
      ${row("Kurz od 1,60, pásmo 70 – 80 %", d.cur160_70)}</tbody></table></div></div>`);
  }
}
const K160A_TEXT = {
  boxId: "k160Result", fold: "kurz160", emptySum: "Tiché sledovanie od 19. 11.",
  intro: `Pásmo 68 – 80${NB}%: rovnaká dôvera ako pri tipoch pre klientov (model + stávkovky), kurz z API aspoň 1,60, hodnota +5 až +25${NB}%, bez rozporu so stávkovkami, zo zápasu 1 tip z typu.`,
};
const K160B_TEXT = {
  boxId: "k160Result", fold: "kurz160", emptySum: "Tiché sledovanie od 19. 11.",
  intro: `Pásmo 70 – 80${NB}% po zaokrúhlení (69,6${NB}% sa ráta ako 70${NB}%, 80,5${NB}% ako 80${NB}%) – od 23. 11. 2026 len toto pásmo, 68 – 80${NB}% zrušené: rovnaká dôvera ako pri tipoch pre klientov (model + stávkovky), kurz z API aspoň 1,60, hodnota +5 až +25${NB}%, bez rozporu so stávkovkami, zo zápasu 1 tip z typu.`,
};
const ODDS17_TEXT = {
  boxId: "odds17Result", fold: "kurz17", emptySum: "Tiché sledovanie od 16. 11.",
  intro: `Pri každom zápase server asi hodinu pred výkopom vyberie najviac jeden tip s kurzom stávkoviek aspoň 1,70 a hodnotou +5 až +25${NB}% (prednosť má vyššia šanca), bez rozporu so stávkovkami. Po zápase ho vyhodnotí. Klientom nejde a do štatistík sa neráta.`,
};
// 23. 11. 2026: súhrn skúšky prepočítaný len z tipov s dôverou aspoň minP (zo zoznamu vyhodnotených tipov).
function filterTopStats(t, minP) {
  if (!t) return t;
  const recent = (t.recent || []).filter((x) => x.probability >= minP);
  const out = { since: t.since, n: 0, won: 0, lost: 0, void: 0, sumP: 0, profit: 0, leagues: {}, recent };
  for (const x of recent) {
    if (x.status === "void") { out.void++; continue; }
    const gain = x.status === "won" ? x.odds - 1 : -1;
    out.n++; out.sumP += x.probability; out.profit += gain;
    if (x.status === "won") out.won++; else out.lost++;
    const lg = (out.leagues[x.league || "?"] ??= { n: 0, won: 0, profit: 0 });
    lg.n++; if (x.status === "won") lg.won++; lg.profit += gain;
  }
  return out;
}
function renderTopPicks(t, cfg) {
  const box = document.getElementById(cfg ? cfg.boxId : "topPickResult");
  if (!box) return;
  const sumEl = document.querySelector(`[data-fold-sum="${cfg ? cfg.fold : "najsilnejsi"}"]`);
  const fmt2 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ",");
  if (!t || !(t.n + t.void)) {
    if (sumEl) sumEl.textContent = cfg ? cfg.emptySum : "Z každého zápasu jeden tip";
    if (cfg) { box.innerHTML = `<p class="muted small">${cfg.intro}</p><p class="empty">Zatiaľ nič vyhodnotené. Prvé výsledky budú po najbližších zápasoch.</p>`; return; }
    box.innerHTML = `<p class="muted small">Pri každom zápase všetkých súťaží server asi hodinu pred výkopom vyberie jeden tip – ten s najvyššou dôverou modelu (do 80${NB}%), na ktorý stávkovky dávajú kurz aspoň 1,50 – a po zápase ho vyhodnotí. Pravidlá pre klientov (hodnota, 60 / 40) sa tu neuplatňujú. Klientom nejde a do štatistík sa neráta.</p><p class="empty">Zatiaľ nič vyhodnotené. Prvé výsledky budú po dnešných zápasoch.</p>`;
    return;
  }
  const pct = t.n ? Math.round((t.won / t.n) * 100) : 0;
  const exp = t.n ? Math.round(t.sumP / t.n) : 0;
  if (sumEl) sumEl.textContent = `${t.n} tipov · ${pct}${NB}% · ${fmt2(t.profit)} j.`;
  const ST = { won: '<b class="g">✓</b>', lost: '<b class="l">✕</b>', void: '<span class="faint">↺</span>' };
  const lg = Object.entries(t.leagues || {}).sort((a, b) => b[1].n - a[1].n);
  box.innerHTML = `
    <p class="muted small">${cfg ? cfg.intro + " Zisk pri vklade 1 jednotka na tip." : `Z každého zápasu jeden tip s najvyššou dôverou modelu (do 80${NB}%) pri kurze stávkoviek aspoň 1,50, bez pravidiel pre klientov. Zisk pri vklade 1 jednotka na tip.`} Začalo ${escapeHtml(new Date(t.since).toLocaleDateString("sk-SK"))}. Klientom nejde a do štatistík sa neráta.</p>
    <div class="table-wrap"><table class="bt-table"><tbody>
      <tr><td>Vyhodnotené tipy</td><td><b>${t.n}</b>${t.void ? ` <span class="faint">(+${t.void} vrátené)</span>` : ""}</td></tr>
      <tr><td>Vyšlo</td><td><b>${t.won}</b> z ${t.n} · ${pct}${NB}% <span class="faint">(model čakal ${exp}${NB}%)</span></td></tr>
      <tr><td>Zisk</td><td><b class="${t.profit >= 0 ? "g" : "l"}">${fmt2(t.profit)} j.</b></td></tr>
    </tbody></table></div>
    ${lg.length ? `<details><summary class="small">Podľa súťaží</summary><div class="table-wrap"><table class="bt-table"><thead><tr><th>Súťaž</th><th>Vyšlo</th><th>Zisk</th></tr></thead><tbody>${lg.map(([name, x]) => `<tr><td>${escapeHtml(name)}</td><td>${x.won}/${x.n}</td><td class="${x.profit >= 0 ? "g" : "l"}">${fmt2(x.profit)} j.</td></tr>`).join("")}</tbody></table></div></details>` : ""}
    <details open><summary class="small">Posledné tipy</summary>
      <div class="table-wrap"><table class="bt-table"><tbody>${(t.recent || []).slice(0, 100).map((x) => `<tr><td class="faint small">${escapeHtml(new Date(x.matchDate).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }))}</td><td>${escapeHtml(translateTeamName(x.match.split(" – ")[0] || ""))} – ${escapeHtml(translateTeamName(x.match.split(" – ")[1] || ""))}<br><span class="faint small">${escapeHtml(x.league || "")}</span></td><td>${escapeHtml(x.market)}: ${escapeHtml(translateNamesInText(x.selection, "", ""))}</td><td>${probTxt(x.probability)}${NB}%</td><td>${x.odds.toFixed(2).replace(".", ",")}</td><td>${ST[x.status] || ""}</td></tr>`).join("")}</tbody></table></div>
    </details>`;
}

// =====================================================================
// 23. 11. 2026 (Michal): tri nové tiché skúšky – pohyb kurzov, učiaci sa model, Pinnacle ako v TIPRIONE.
// Všetky stoja na tipoch, ktoré model vyberie podľa pravidiel pre klientov (ako v Tipoch dňa) asi hodinu
// pred výkopom – aj keď ich Michal klientom neuloží. Klientom nejde nič, do štatistík sa neráta.
// =====================================================================
function groupTestTable(t, rows) {
  const fmt2 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ",");
  const line = (label, g, strong) => {
    const n = g ? g.n : 0;
    return `<tr${strong ? ' style="font-weight:600"' : ""}><td>${label}</td><td>${n}</td><td>${n ? `${g.won} (${Math.round((g.won / n) * 100)}${NB}%)` : "–"}</td><td>${n ? Math.round(g.sumP / n) + NB + "%" : "–"}</td><td class="${n && g.profit > 0 ? "g" : n && g.profit < 0 ? "l" : ""}">${n ? fmt2(g.profit) + " j." : "–"}</td></tr>`;
  };
  return `<div class="table-wrap"><table class="bt-table"><thead><tr><th></th><th>Tipy</th><th>Vyšlo</th><th>Model čakal</th><th>Zisk</th></tr></thead><tbody>
    ${rows.map(([label, g, strong]) => line(label, g, strong)).join("")}</tbody></table></div>`;
}
function groupTestRecent(list, extraCol) {
  const ST = { won: '<b class="g">✓</b>', lost: '<b class="l">✕</b>', void: '<span class="faint">↺</span>' };
  const rows = (list || []).slice(0, 100).map((x) => `<tr><td class="faint small">${escapeHtml(new Date(x.matchDate).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }))}</td><td>${escapeHtml(translateTeamName(x.match.split(" – ")[0] || ""))} – ${escapeHtml(translateTeamName(x.match.split(" – ")[1] || ""))}<br><span class="faint small">${escapeHtml(x.league || "")}</span></td><td>${escapeHtml(x.market)}: ${escapeHtml(translateNamesInText(x.selection, "", ""))}</td><td>${probTxt(x.probability)}${NB}%</td><td>${fmtOdds(x.odds)}</td><td>${extraCol(x)}</td><td>${ST[x.status] || ""}</td></tr>`).join("");
  return rows ? `<details><summary class="small">Posledné tipy</summary><div class="table-wrap"><table class="bt-table"><tbody>${rows}</tbody></table></div></details>` : "";
}
function groupTestSum(fold, g, empty) {
  const el = document.querySelector(`[data-fold-sum="${fold}"]`);
  if (!el) return;
  const fmt2 = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2).replace(".", ",");
  el.textContent = g && g.n ? `${g.n} tipov · ${Math.round((g.won / g.n) * 100)}${NB}% · ${fmt2(g.profit)} j.` : empty;
}
const SMART_INTRO = `Rátajú sa tipy, ktoré model asi hodinu pred výkopom vyberie podľa pravidiel pre klientov (ako v Tipoch dňa: 72 – 80${NB}%, kurz od 1,50, hodnota +5 až +25${NB}%) – aj tie, ktoré ste klientom neuložili. Zisk pri vklade 1 jednotka na tip, kurz z API. Klientom nejde nič a do štatistík sa neráta. Vyhodnocovať až pri aspoň 30 tipoch v riadku.`;
function renderSmartTests(d) {
  const r = d.rules, g = (r && r.groups) || {};
  const empty = `<p class="empty">Zatiaľ nič vyhodnotené. Prvé výsledky budú po dnešných zápasoch.</p>`;
  const signed = (v) => (v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1).replace(".", ",") + " b.");
  // 1. Pohyb kurzov
  const mv = document.getElementById("moveResult");
  if (mv) {
    const best = g["move:down"];
    groupTestSum("pohyb", best, "Tiché sledovanie od 23. 11.");
    mv.innerHTML = `<p class="muted small">Server si ráno odloží kurzy Pinnacle (najpresnejšia stávkovka na svete). Keď model vyberie tip, porovná, ako sa odvtedy zmenila férová šanca Pinnacle (bez marže). Keď šanca stúpla aspoň o 1,5 bodu – kurz klesol, na tip stavili aj veľkí hráči – „trh súhlasí“. ${SMART_INTRO}</p>
      ${r && r.n ? groupTestTable(r, [["Trh súhlasí (kurz Pinnacle klesol)", g["move:down"]], ["Bez väčšej zmeny", g["move:flat"]], ["Trh proti (kurz Pinnacle stúpol)", g["move:up"]], ["Bez ranného kurzu Pinnacle", g["move:none"]], ["Všetky tipy podľa pravidiel", r, true]]) + `<p class="faint small">Ak bude riadok „Trh súhlasí“ po 30 a viac tipoch jasne lepší ako „Všetky tipy“, dá sa zvážiť posielať klientom len tieto tipy alebo ich označiť ako silnejšie.</p>` + groupTestRecent(r.recent, (x) => `<span class="small">${signed(x.move)}</span>`) : empty}`;
  }
  // 2. Učiaci sa model
  const lr = document.getElementById("learnResult");
  if (lr) {
    const l = d.learn;
    groupTestSum("ucenie", l, "Tiché sledovanie od 23. 11.");
    const t = d.learnTable || { markets: [], leagues: [] };
    const adjCell = (v) => `<td class="${v >= 1 ? "g" : v <= -1 ? "l" : "faint"}">${signed(v)}</td>`;
    const mk = t.markets.filter((x) => x.n).map((x) => `<tr><td>${escapeHtml(x.market)}</td><td>${x.n}</td>${adjCell(x.adj)}</tr>`).join("");
    const lg = t.leagues.slice(0, 20).map((x) => `<tr><td>${escapeHtml(x.league)}</td><td>${x.n}</td>${adjCell(x.adj)}</tr>`).join("");
    lr.innerHTML = `<p class="muted small">Model sa učí z vlastných výsledkov: z tisícov vyhodnotených predpovedí („Všetky trhy“) zistí, v ktorých druhoch stávok a súťažiach sústavne preceňuje alebo podceňuje, a šancu o to opraví (pri málo dátach opravuje málo, najviac o 8 bodov). Opravená šanca potom prejde rovnakými pravidlami ako tipy pre klientov. ${SMART_INTRO}</p>
      ${l && l.n ? groupTestTable(l, [["Učiaci sa model – všetky jeho tipy", l, true], ["Súčasné pravidlá – všetky tipy", r], ["Súčasné tipy, ktoré by prešli aj po oprave", g["learn:ok"]], ["Súčasné tipy, ktoré by po oprave vypadli", g["learn:out"]]]) + groupTestRecent(l.recent, (x) => `<span class="faint small">pôvodne ${x.orig != null ? probTxt(x.orig) + NB + "%" : "–"}</span>`) : empty}
      <details><summary class="small">Aktuálne opravy (pri dôvere okolo 75 %)</summary>
        <p class="faint small">+ = model tu podceňuje (šanca sa zvýši), − = preceňuje (šanca sa zníži). Opravy po súťažiach sa zbierajú od 23. 11. 2026.</p>
        <div class="table-wrap"><table class="bt-table"><thead><tr><th>Druh stávky</th><th>Predpovede</th><th>Oprava</th></tr></thead><tbody>${mk || '<tr><td colspan="3" class="faint">Zatiaľ bez dát</td></tr>'}</tbody></table></div>
        <div class="table-wrap"><table class="bt-table"><thead><tr><th>Súťaž</th><th>Predpovede</th><th>Oprava</th></tr></thead><tbody>${lg || '<tr><td colspan="3" class="faint">Zatiaľ bez dát</td></tr>'}</tbody></table></div>
      </details>`;
  }
  // 3. Ako TIPRION
  const px = document.getElementById("pinResult");
  if (px) {
    groupTestSum("akotiprex", d.tx, "Tiché sledovanie od 23. 11.");
    px.innerHTML = `<p class="muted small">Ako v TIPRIONE: tip musí potvrdiť aj Pinnacle – jeho férová šanca (bez marže) sa od šance modelu nesmie líšiť o viac ako 12 bodov a aj podľa Pinnacle musí mať tip hodnotu aspoň +1${NB}%. ${SMART_INTRO}</p>
      <h4>Tipy s pravidlami TIPRIONU (kurz od 1,60)</h4>
      <p class="faint small">Súťaže a druhy stávok TipRadaru, ale výber ako v TIPRIONE: šanca = polovica model + polovica Pinnacle, rozdiel najviac 12 bodov, kurz z API aspoň 1,60 (bez hornej hranice), hodnota podľa modelu aspoň +5${NB}%, podľa Pinnacle aspoň +1${NB}%, spolu +3 až +20${NB}%, zo zápasu 1 tip z druhu.</p>
      ${d.tx && d.tx.n ? groupTestTable(d.tx, [["Tipy ako v TIPRIONE", d.tx, true]]) + groupTestRecent(d.tx.recent, (x) => `<span class="faint small">model ${x.orig != null ? probTxt(x.orig) + NB + "%" : "–"} · Pinnacle ${x.pin != null ? probTxt(x.pin) + NB + "%" : "–"}</span>`) : empty}
      <h4>Tipy TipRadaru (od 1,50), ktoré potvrdí Pinnacle</h4>
      ${r && r.n ? groupTestTable(r, [["Pinnacle potvrdil", g["pin:ok"]], ["Pinnacle nepotvrdil", g["pin:out"]], ["Pinnacle tip neponúka", g["pin:none"]], ["Všetky tipy podľa pravidiel", r, true]]) + groupTestRecent(r.recent, (x) => `<span class="small">${x.pin != null ? "Pinnacle " + probTxt(x.pin) + NB + "%" : '<span class="faint">bez Pinnacle</span>'}</span>`) : empty}`;
  }
}

async function renderAllMarkets() {
  const box = document.getElementById("allMarketsResult");
  if (!box) return;
  let d;
  try { d = await fetchJson("/api/markets-all"); }
  catch (err) { box.innerHTML = `<p class="faint small">Nepodarilo sa načítať: ${escapeHtml(err.message)}</p>`; return; }
  renderTopPicks(d.top);
  renderTopPicks(d.oct, OCT_TEXT); // 19. 11. 2026: skúška „Ako v októbri“
  // 23. 11. 2026 (Michal): skúška „Kurz od 1,60“ len od 69,6 % (68 – 80 % zrušené) – prepočet zo zoznamu tipov.
  renderTopPicks(filterTopStats(d.k160a, 69.6), K160B_TEXT);
  renderSmartTests(d); // 23. 11. 2026: pohyb kurzov, učiaci sa model, ako TIPRION
  void renderOctoberRetro();
  const rows = Object.entries(d.markets || {}).map(([market, m]) => ({ market, ...m, pct: m.n ? (m.won / m.n) * 100 : null, exp: m.n ? m.sumP / m.n : null }))
    .sort((a, b) => b.n - a.n || a.market.localeCompare(b.market));
  const sumEl = document.querySelector('[data-fold-sum="vsetkytrhy"]');
  const totalN = rows.reduce((s, r) => s + r.n, 0);
  if (sumEl) sumEl.textContent = totalN ? `${d.fixtures} zápasov · ${totalN} predpovedí` : "Predpoveď modelu v každom trhu";
  const fmtP = (v) => (v == null ? "–" : `${Math.round(v)}${NB}%`);
  const diffCls = (r) => (r.pct == null || r.n < 10 ? "faint" : r.pct - r.exp >= -3 ? "g" : r.pct - r.exp <= -8 ? "l" : "");
  const band = (r, k) => { const b = r.bands && r.bands[k]; return b && b.n ? `${b.won}/${b.n} <span class="faint">(${Math.round((b.won / b.n) * 100)}${NB}%)</span>` : "–"; };
  const ST = { won: '<b class="g">✓</b>', lost: '<b class="l">✕</b>', void: '<span class="faint">↺</span>' };
  box.innerHTML = `
    <p class="muted small">Pri každom zápase, ktorý server prejde asi hodinu pred výkopom, sa z každého trhu zapíše jedna predpoveď (hranica s najvyššou šancou do 80${NB}%) a po zápase sa vyhodnotí. Klientom nejde a do štatistík sa neráta. Začalo ${escapeHtml(new Date(d.since).toLocaleDateString("sk-SK"))} · ${d.fixtures} vyhodnotených zápasov · ${d.pending} čaká.</p>
    ${rows.length ? `<div class="table-wrap"><table class="bt-table">
      <thead><tr><th>Trh</th><th>Vyšlo</th><th>Model čakal</th><th>Skutočne</th><th>70 – 80${NB}%</th><th>60 – 69${NB}%</th><th>pod 60${NB}%</th><th>Vrátené</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${escapeHtml(r.market)}</td><td>${r.won}/${r.n}</td><td>${fmtP(r.exp)}</td><td class="${diffCls(r)}">${fmtP(r.pct)}</td><td>${band(r, "70 – 80 %")}</td><td>${band(r, "60 – 69 %")}</td><td>${band(r, "pod 60 %")}</td><td>${r.void || "–"}</td></tr>`).join("")}</tbody>
    </table></div>
    <p class="faint small">Zelená = model sedí (rozdiel najviac 3 body), červená = model preceňuje o 8 a viac bodov. Hodnotiť až pri aspoň 30 predpovediach v trhu. Od 16. 11. pribudli trhy z modelu gólov (výsledok, dvojšanca, víťaz bez remízy, oba tímy skórujú, ázijský a európsky handicap, presný počet gólov, presný výsledok, čisté konto, párny/nepárny, výsledok 1. polčasu) – pri nich je šanca čistý model bez kalibrácie a pri trhoch ako presný výsledok je prirodzene nízka (dôležité je, či „Skutočne“ sedí s „Model čakal“). „Vrátené“ = API po zápase nemalo štatistiku (napr. fauly v niektorých ligách) alebo predĺženie.</p>
    <details><summary class="small">Posledné vyhodnotené predpovede</summary>
      <div class="table-wrap"><table class="bt-table"><tbody>${(d.recent || []).slice(0, 60).map((x) => `<tr><td class="faint small">${escapeHtml(new Date(x.matchDate).toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" }))}</td><td>${escapeHtml(translateTeamName(x.match.split(" – ")[0] || ""))} – ${escapeHtml(translateTeamName(x.match.split(" – ")[1] || ""))}</td><td>${escapeHtml(x.market)}: ${escapeHtml(translateNamesInText(x.selection, "", ""))}</td><td>${probTxt(x.probability)}${NB}%</td><td>${ST[x.status] || ""}</td></tr>`).join("")}</tbody></table></div>
    </details>` : `<p class="empty">Zatiaľ nič vyhodnotené. Prvé výsledky budú po dnešných zápasoch (server zapisuje asi hodinu pred výkopom).</p>`}`;
}
