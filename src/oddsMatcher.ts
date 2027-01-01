/**
 * Priradenie skutočných kurzov stávkových kancelárií (z API-Football) k tipom
 * TipRadaru. Kurz je MEDIÁN všetkých stávkoviek, ktoré daný trh ponúkajú -
 * realistická hodnota, akú bežne nájdeš (nie najvyšší kurz na trhu).
 */

export interface MarketOdds {
  /** Názov stávky tak, ako ho vracia API, napr. "Goals Over/Under". */
  bet: string;
  /** Voľba, napr. "Over 2.5", "Home", "Yes". */
  value: string;
  /** Medián kurzu naprieč stávkovkami. */
  odd: number;
  /** Počet stávkoviek, z ktorých medián vznikol. */
  bookmakers: number;
}

export interface OddsMatch {
  odd: number;
  bookmakers: number;
}

/** Minimálna očakávaná hodnota tipu: pravdepodobnosť × kurz. 1,05 = +5 %. */
/** Názov trhu "oba tímy skórujú" - nový aj starší (v uložených tipoch). */
const BTTS_MARKETS = ["Oba tímy skórujú", "Obaja tímy skórujú"];

// 19. 11. 2026 (Michal): spodná hranica 69,6 % (= zaokrúhlene 70 %). Aby 69,6 % pri kurze 1,50 prešiel,
// hodnota sa kontroluje od 1,044 (69,6 % × 1,50). Pri dôvere od 70 % a kurze od 1,50 je hodnota vždy aspoň 1,05,
// takže inde sa pravidlo +5 % nemení. Návrat: 1.05.
export const MIN_EXPECTED_VALUE = 1.044;

/**
 * Minimálny kurz odporúčaného tipu: 1,60 (2. 11. 2026, Michalovo rozhodnutie; 25. 10. – 2. 11. 1,50, predtým 1,55).
 * Príliš nízky kurz aj tak vyradí kontrola hodnoty (+5 %): pri dôvere 80 % treba kurz aspoň 1,31,
 * pri 68 % aspoň 1,54.
 * Meniť LEN tu v kóde (web aj appka) – premennú MIN_ODDS v Renderi nenastavovať, prebila by kód.
 */
function parseMinOdds(raw: string | undefined): number {
  const n = Number(String(raw ?? "").trim().replace(",", "."));
  return raw && Number.isFinite(n) && n >= 1.01 && n <= 10 ? n : 1.5; // 22. 11. 2026 1:24 (Michal): späť 1,50 (1:12–1:24 skúšané 1,60 a 1,55 – pásmo 1,55–1,59 bolo v mínuse)
}
export const MIN_ODDS = parseMinOdds(typeof process !== "undefined" ? process.env.MIN_ODDS : undefined);

/**
 * Hodnota nad touto hranicou (+25 %) je podozrivá - model sa s trhom rozchádza
 * viac, než je v praxi bežné, a chyba je spravidla v modeli.
 */
// 19. 11. 2026 (Michal): do +25,4 % je to ešte „+25 %“ (zaokrúhlene). Návrat: 1.25.
export const SUSPICIOUS_EXPECTED_VALUE = 1.254;

/** Pod týmto počtom odohraných zápasov v sezóne (pri ktoromkoľvek tíme) má model málo dát. */
export const MIN_GAMES_FOR_TRUST = 5;
/**
 * Spoľahlivosť (6. 10. 2026): kým jeden z tímov neodohral v sezóne aspoň
 * MIN_GAMES_TO_RECOMMEND zápasy (typicky reprezentácie v Lige národov),
 * model o ňom vie príliš málo a tip sa neodporučí.
 */
export const MIN_GAMES_TO_RECOMMEND = 3;
/**
 * Pásmo dôvery odporúčaných tipov. Od 6. 10. 2026 68 – 80 % (predtým 65 – 75 %):
 * po novej kalibrácii vyšli v oboch spätných testoch (aug. – okt. 2024
 * a mar. – máj 2025, po 300 zápasov) tipy 68 – 80 % na 73 – 74 %, kým
 * 65 – 75 % len na 69 – 71 %.
 */
// 21. 10. 2026 (Michalovo rozhodnutie): spodná hranica 65 % namiesto 68 %, aby bolo viac tipov
// aj cez týždeň. Minimálny kurz ostáva 1,55; tip s dôverou 65 % prejde len pri kurze aspoň
// ~1,62 (hodnota +5 %). Po 2 – 3 týždňoch overiť, ako vychádzajú tipy 65 – 68 %.
// (22. 10. 2026 nakrátko späť na 68 %, 23. 10. 2026 Michalovo rozhodnutie: opäť 65 – 80 %.)
// 24. 10. 2026 ráno späť na 68 – 80 %; v ten deň opäť 65 – 80 % (65 – 67 % len sledovať).
// 25. 10. 2026 (Michalovo rozhodnutie): tipy 65 – 67 % vyšli 1 z 5 – definitívne 68 – 80 %
// a minimálny kurz 1,60 (MIN_ODDS).
// 2. 11. 2026 20:50 (Michalovo rozhodnutie, skúška): pásmo 70 – 80 % pri kurze od 1,50 (kontrola 60 / 40 tiež od 70 %).
// Návrat: MIN_PROBABILITY 68, WATCH_BELOW_PROBABILITY 68, MIN_ODDS 1,6.
// 12. 11. 2026 (Michalovo rozhodnutie, SKÚŠKA): pásmo 65 – 80 % – tipy 65 – 69 % idú klientom a do štatistík
// (aj spätne), ale musia prejsť aj kontrolou 60 / 40 (tiež od 65 %).
// NÁVRAT na 70 – 80 %: BAND_65_TRIAL = false (a v public/app.js WATCH_BELOW = 70) – server pri štarte
// vráti tipy 65 – 69 % (band65Returned aj band65Trial) späť do sledovaných.
export const BAND_65_TRIAL = false; // 12. 11. 2026 ~18:30 VRÁTENÉ (42 vrátených tipov 55 %, −4,1 j.)
// 19. 11. 2026 (Michal): „69,6 je už 70 %“ – spodná hranica 69,6 (len nové tipy). Návrat: 70 (aj public/app.js WATCH_BELOW).
export const MIN_PROBABILITY = BAND_65_TRIAL ? 65 : 72; // 22. 11. 2026 16:42 (Michal): znova 72 % (16:18 krátko 70 %); // 22. 11. 2026 0:42 (Michal): spodná hranica 72 % (pásmo 70 – 72 % bolo 62,5 % zo 64 tipov); návrat 69.6
/**
 * Skúšobné pásmo (21. 10. 2026, Michalovo rozhodnutie): tipy s dôverou pod touto hranicou
 * (65 – 68 %) sa ukladajú len na sledovanie – vyhodnotia sa, ale neposielajú sa členom
 * a nerátajú sa do štatistík. Keď sa ukážu ako dobré, stačí hranicu znížiť na MIN_PROBABILITY.
 */
export const WATCH_BELOW_PROBABILITY = MIN_PROBABILITY;
/**
 * Skúšobné pásmo 65 – 67 % (28. 10. 2026, Michalovo rozhodnutie): tipy od tejto dôvery po MIN_PROBABILITY
 * appka ukáže zvlášť a ukladajú sa len do sledovaných (vlastná skupina v Histórii tipov). Pri kontrole
 * 1. 12. sa podľa nich rozhodne, či rozšíriť pásmo pre klientov.
 */
export const WATCH_BAND_MIN_PROBABILITY = 65;
/** 22. 11. 2026 17:29 (Michal): handicap rohov ide klientom už od 60 %, ale kurz aspoň 1,60. */
export const HCP_CORNERS_MARKET = "Handicap – rohy";
export const HCP_CORNERS_MIN_PROBABILITY = 60; // 15. 12. 22:18 Michal: späť 60 %, ale s hodnotou +5 % // // 15. 12. 2026 22:06 (Michal): handicapy a fauly od 70 % (predtým 60) // // 28. 11. 2026 15:44 (Michal): od 60 %, pri 60 – 64,9 % kurz aspoň 1,60
export const LOW_BAND_160_BELOW = 65; // 28. 11. 2026 (Michal): 65 % // 24. 11. 2026 23:15 (Michal): handicapy a držanie lopty od 70 % (predtým 60 %)
export const HCP_CORNERS_MIN_ODDS = 1.5; // 23. 11. 2026 19:17 (Michal): handicap rohov tiež od kurzu 1,50 (predtým 1,60)
export function clientMinProb(market: unknown): number {
  // 15. 12. 2026 22:01 (Michal): handicap rohov klientom od 70 % (predtým 60 %).
  if (market === HCP_CORNERS_MARKET) return HCP_CORNERS_MIN_PROBABILITY;
  // 22. 11. 2026 19:54 (Michal): aj handicap gólov od 60 % (kurz od 1,50 ako ostatné).
  // 23. 11. 2026 19:31 (Michal): všetky handicapy (góly, rohy, karty, strely) od 60 %, ostatné od 72 %.
  // 23. 11. 2026 (Michal): od 60 % aj fauly v zápase a strely na bránu (zápas, domácich, hostí).
  // 24. 11. 2026 23:15 (Michal): handicapy (góly, rohy) a držanie lopty od 70 %, všetko ostatné (aj fauly, kto viac, strely) od 72 %.
  return /^(Handicap( – |$)|Držanie lopty|Fauly)/.test(String(market ?? "")) ? HCP_CORNERS_MIN_PROBABILITY : WATCH_BELOW_PROBABILITY; // 24. 11. 23:22 (Michal): 70 % len handicapy
}
/** 28. 11. 2026 15:05 (Michal): handicapy, držanie lopty a fauly (od 65 %) stačí kurz od 1,50 – bez spodnej hranice hodnoty +5 %. */
export const LOW_BAND_MARKET_RE = /^(Handicap( – |$)|Držanie lopty|Fauly)/;
export function clientMinEv(market: unknown): number {
  return MIN_EXPECTED_VALUE; void market; // 15. 12. 22:25 Michal: nové tipy aj pri handicapoch/fauloch +5 % (spätne sa hodnota nekontroluje) // 15. 12. 22:18 Michal: aj handicapy a fauly hodnota +5 % // 15. 12. 22:10 Michal: pri handicapoch a fauloch +5 % späť zrušené (len 70 %)
}
export function clientMinOdds(market: unknown, probability?: number): number {
  const base = market === HCP_CORNERS_MARKET ? Math.max(HCP_CORNERS_MIN_ODDS, MIN_ODDS) : MIN_ODDS;
  // 28. 11. 2026 15:44 (Michal): handicapy, držanie lopty a fauly s dôverou 60 – 64,9 % len pri kurze od 1,60.
  if (typeof probability === "number" && probability < LOW_BAND_160_BELOW && LOW_BAND_MARKET_RE.test(String(market ?? ""))) return Math.max(base, 1.6);
  return base;
}
export const MAX_PROBABILITY = 80;
/** 1. 1. 2027 (Michal): karty a rohy bez kurzu z API idú klientom pri dôvere 72 – 76 % (aj public/app.js). */
export const NO_ODDS_MAX_PROBABILITY = 76;
/**
 * Od tejto dôvery je odporúčaný tip označený „★ Silný tip“. V troch spätných
 * testoch vyšli tipy 70 – 80 % o ~3 body častejšie ako celé pásmo 68 – 80 %.
 */
export const STRONG_TIP_MIN_PROBABILITY = 72; // 19. 11. 2026: = MIN_PROBABILITY (69,6 % = 70 %)
/**
 * Kurz pre odporúčaný tip musí ponúkať aspoň toľko stávkoviek.
 * 30. 10. 2026 (Michalovo rozhodnutie, naostro): pri všetkých trhoch stačí 1 stávkovka – v API-Football
 * ponúka napr. strely na bránu a karty vo väčšine líg len jedna (Nástroje → Trhy v ligách). Kurz aj tak
 * stráži filter rozporu so stávkovkami, hranica podozrivej hodnoty (+25 %) a poistka hraníc rohov.
 * Pri tíme s málo zápasmi v sezóne ostávajú 2 stávkovky (MIN_BOOKMAKERS_FEW_GAMES), ako v Mac appke.
 */
export const MIN_BOOKMAKERS = 1;
export const MIN_BOOKMAKERS_FEW_GAMES = 2;

// Stávky na polčasy, jednotlivé tímy, handicapy a pod. - tie nechceme.
// „Multicorners“ = rohy v 1. polčase × rohy v 2. polčase (22. 10. 2026: appka ho brala ako rohy
// v zápase, odtiaľ falošné „Rohy pod 19,5“ s kurzom 1,83); „range“ = pásma, „between“ = časové úseky.
const EXCLUDED = /(1st|2nd|first|second|half|home|away|team|exact|asian|handicap|odd\/even|european|double|draw no|interval|minute|min\b|1x2|race|highest|player|&|\/ ?both|result\/|multi|range|between|3 way)/i;

const OU_PATTERNS: Record<string, RegExp> = {
  "Góly": /^goals? over\s*\/?\s*under$/i,
  "Rohy": /corner/i,
  "Karty": /card/i,
  "Strely na bránu": /shot.*(goal|target)|shotongoal/i,
  // 29. 12. 2026 (Michal): všetky strely v zápase – len presný názov, aby sa nepomýlili so strelami na bránu.
  "Strely v zápase": /^(total |match )?shots?( total)?( over\s*\/?\s*under)?$/i,
  "Fauly": /foul/i,
  "Ofsajdy": /offside/i,
};

/** Trhy na jeden tím: názov trhu v TipRadare -> strana a druh štatistiky. */
type TeamKind = "goals" | "corners" | "cards" | "shots" | "fouls";
export const TEAM_OU_MARKETS: Record<string, { side: "home" | "away"; kind: TeamKind }> = {
  "Góly domácich": { side: "home", kind: "goals" },
  "Góly hostí": { side: "away", kind: "goals" },
  "Rohy domácich": { side: "home", kind: "corners" },
  "Rohy hostí": { side: "away", kind: "corners" },
  "Karty domácich": { side: "home", kind: "cards" },
  "Karty hostí": { side: "away", kind: "cards" },
  "Strely na bránu domácich": { side: "home", kind: "shots" },
  "Strely na bránu hostí": { side: "away", kind: "shots" },
  "Fauly domácich": { side: "home", kind: "fouls" },
  "Fauly hostí": { side: "away", kind: "fouls" },
};

/** Trhy na polčas (22. 10. 2026): názov v TipRadare -> polčas a druh štatistiky. */
export const HALF_OU_MARKETS: Record<string, { half: 1 | 2; kind: "goals" | "cards" }> = {
  "Góly v 1. polčase": { half: 1, kind: "goals" },
  "Góly v 2. polčase": { half: 2, kind: "goals" },
  "Karty v 1. polčase": { half: 1, kind: "cards" },
  "Karty v 2. polčase": { half: 2, kind: "cards" },
};

/**
 * Stávka na polčas, napr. „Goals Over/Under First Half“, „Goals Over/Under - Second Half“,
 * „Cards Over/Under 1st Half“. Názvy sa u API-Football líšia, preto voľnejšie porovnanie:
 * správny polčas, žiadny tím a pri góloch žiadna iná štatistika.
 */
function isHalfBet(bet: string, half: 1 | 2, kind: "goals" | "cards"): boolean {
  const b = bet.trim().toLowerCase();
  const first = /(1st|first)\s*half/.test(b);
  const second = /(2nd|second)\s*half/.test(b);
  if (half === 1 ? !first || second : !second || first) return false;
  if (/(home|away|team|player|asian|handicap|exact|odd\/even|european|race|interval|minute|both|result|winner|draw|&)/.test(b)) return false;
  if (kind === "cards") return /(card|yellow)/.test(b) && !/(red|point|booking)/.test(b);
  if (/(corner|card|booking|shot|foul|offside|throw|goal ?kick|tackle|save|possession)/.test(b)) return false;
  return /(goal|total|over)/.test(b);
}

// Pri trhoch jedného tímu nechceme polčasy, handicapy, preteky a kombinácie.
const TEAM_EXCLUDED = /(1st|2nd|first|second|half|asian|handicap|exact|odd\/even|european|race|interval|minute|min\b|player|&|both|result|winner|draw)/i;

/**
 * Stávka jedného tímu, napr. „Total - Home“ (góly domácich), „Home Corners Over/Under“.
 * Názvy sa u API-Football líšia, preto je porovnanie voľnejšie: musí obsahovať
 * stranu (home/away, nie obe) a pri rohoch slovo corner, pri góloch žiadnu inú štatistiku.
 */
function isTeamBet(bet: string, side: "home" | "away", kind: TeamKind): boolean {
  const b = bet.trim().toLowerCase();
  const other = side === "home" ? "away" : "home";
  if (!b.includes(side) || b.includes(other) || TEAM_EXCLUDED.test(b)) return false;
  if (kind === "corners") return /corner/.test(b);
  // Karty tímu: len žlté alebo všeobecné karty, nie červené ani body za karty.
  if (kind === "cards") return /(card|yellow)/.test(b) && !/(red|point|booking)/.test(b);
  if (kind === "shots") return /shot/.test(b) && /(target|goal)/.test(b);
  if (kind === "fouls") return /foul/.test(b);
  if (/(corner|card|booking|shot|foul|offside|throw|goal ?kick|tackle|save|possession)/.test(b)) return false;
  return /^total\s*-\s*(home|away)$/.test(b) || /(goal|total|over)/.test(b);
}

/**
 * Karty počítame len žlté (17. 10. 2026). Ak stávkovky ponúkajú trh so žltými
 * kartami, berieme kurzy len z neho; inak všeobecný trh kariet (nie červené ani body).
 */
function cardOdds(odds: MarketOdds[]): MarketOdds[] {
  // 1. 1. 2027: len trh nad/pod – „Yellow Cards 1x2“, „Yellow Asian Handicap“ a pod. predtým vyradili bežný trh kariet.
  const yellow = odds.filter((o) => /yellow/i.test(o.bet) && !!parseOverUnder(o.value) && !/asian|handicap|exact|range/i.test(o.bet) && !/red|point|1st|2nd|first|second|half|home|away|team|player/i.test(o.bet));
  if (yellow.length) return yellow;
  return odds.filter((o) => isOverUnderBet(o.bet, "Karty") && !/red|point|booking/i.test(o.bet));
}

/** Patrí stávka z API k trhu nad/pod v TipRadare (bez ohľadu na hranicu)? */
function isOverUnderBet(bet: string, market: string): boolean {
  const team = TEAM_OU_MARKETS[market];
  if (team) return isTeamBet(bet, team.side, team.kind);
  const half = HALF_OU_MARKETS[market];
  if (half) return isHalfBet(bet, half.half, half.kind);
  const pattern = OU_PATTERNS[market];
  if (!pattern || !pattern.test(bet) || EXCLUDED.test(bet)) return false;
  if (market === "Góly" && !/^goals? over\s*\/?\s*under$/i.test(bet.trim())) return false;
  return true;
}

/**
 * Poistka (26. 10. 2026): rozumné hranice rohov. Rohy v zápase najviac 15,5, rohy jedného
 * tímu najviac 9,5. Vyššie hranice (napr. „pod 19,5“ s kurzom 1,91) patria k iným stávkam,
 * napríklad Multicorners (rohy v 1. polčase × rohy v 2. polčase), a nesmú sa brať ako rohy.
 */
const MAX_LINE: Record<string, number> = { "Rohy": 15.5, "Rohy domácich": 9.5, "Rohy hostí": 9.5 };
export function plausibleLine(market: string, line: number): boolean {
  const max = MAX_LINE[market];
  return max == null || line <= max;
}

/** 29. 12. 2026 (Michal): „každý tím dá viac ako X gólov“. */
export const EACH_GOALS_MARKET = "Góly každého tímu";
const BTTS_BET = /^both teams (to )?score$/i;

/**
 * Hranice (napr. 8,5 / 9,5 / 10,5), ktoré stávkovky pre daný trh nad/pod ponúkajú.
 * Model potom vyhodnotí každú z nich a vyberie tú s najväčšou hodnotou.
 */
export function offeredLines(odds: MarketOdds[] | undefined, market: string): number[] {
  if (!odds || odds.length === 0) return [];
  // „Každý tím dá gól“ = „oba tímy skórujú“ (API: Both Teams Score), hranica 0,5.
  if (market === EACH_GOALS_MARKET) return odds.some((o) => BTTS_BET.test(o.bet.trim())) ? [0.5] : [];
  const lines = new Set<number>();
  if (market === "Karty") odds = cardOdds(odds);
  for (const o of odds) {
    if (market !== "Karty" && !isOverUnderBet(o.bet, market)) continue;
    const v = parseOverUnder(o.value);
    // len polovičné hranice (x,5) – pri celých číslach (napr. 10) sa stávka môže vracať
    if (v && Math.abs((v.line % 1) - 0.5) < 0.001 && plausibleLine(market, v.line)) lines.add(v.line);
  }
  return Array.from(lines).sort((a, b) => a - b);
}

function parseOverUnder(text: string): { dir: "over" | "under"; line: number } | null {
  const m = String(text).trim().match(/^(over|under)\s*([\d]+(?:[.,]\d+)?)$/i);
  if (!m) return null;
  return { dir: m[1].toLowerCase() as "over" | "under", line: parseFloat(m[2].replace(",", ".")) };
}


// ---------- Ázijský handicap (18. 11. 2026, Michal: handicapy naostro – góly, rohy, karty, strely na bránu) ----------
// Po normalizeHcpOdds: „Home -1.5“ / „Away +1.5“ (hranica z pohľadu daného tímu). Len polovičné hranice (x,5) – bez vrátených stávok, ako pri nad/pod.
export type HcpKind = "goals" | "corners" | "cards" | "shots";
export const HCP_MARKETS: Record<string, HcpKind> = {
  "Ázijský handicap": "goals",
  "Ázijský handicap – rohy": "corners",
  "Ázijský handicap – karty": "cards",
  "Ázijský handicap – strely na bránu": "shots",
  // 20. 11. 2026 (TipRadar, Michal: „klasické handicapy“): pri polovičných hraniciach je klasický = ázijský, kurzy z tých istých stávok.
  "Handicap": "goals", // 21. 11. 2026: handicap gólov s hranicami ,5 (celé hranice = starý európsky)
  "Handicap – rohy": "corners",
  "Handicap – karty": "cards",
  "Handicap – strely na bránu": "shots",
};

// ---------- Klasický (európsky) handicap gólov (20. 11. 2026) ----------
// API-Football „Handicap Result“: hodnoty „Home -1“, „Draw -1“, „Away -1“ – hranica je vždy z pohľadu DOMÁCICH.
// Tip „Tím −1“ vyhrá len pri výhre o 2+ góly; pri rozdiele presne 1 vyhráva „remíza na handicap“.
function isEuHcpBet(name: string): boolean {
  const b = name.toLowerCase().trim();
  return /^handicap result$|^european handicap$/.test(b);
}
function parseEuValue(v: string): { out: "home" | "draw" | "away"; homeLine: number } | null {
  const m = String(v).trim().match(/^(home|draw|away)\s*([+-]?\d+(?:\.\d+)?)$/i);
  if (!m) return null;
  const homeLine = parseFloat(m[2]);
  if (!isFinite(homeLine) || Math.abs(homeLine % 1) > 0.001 || homeLine === 0) return null; // len celé hranice
  return { out: m[1].toLowerCase() as "home" | "draw" | "away", homeLine };
}
/** Celé hranice klasického handicapu, ktoré stávkovky ponúkajú (z pohľadu domácich). */
export function offeredEuHcpLines(odds: MarketOdds[] | undefined): number[] {
  const set = new Set<number>();
  for (const o of odds ?? []) {
    if (!isEuHcpBet(o.bet)) continue;
    const v = parseEuValue(o.value);
    if (v && Math.abs(v.homeLine) <= 3) set.add(v.homeLine);
  }
  return [...set].sort((a, b) => a - b);
}
function findEuHcpOdds(odds: MarketOdds[], out: "home" | "draw" | "away", homeLine: number): OddsMatch | null {
  return best(odds.filter((o) => {
    if (!isEuHcpBet(o.bet)) return false;
    const v = parseEuValue(o.value);
    return !!v && v.out === out && Math.abs(v.homeLine - homeLine) < 0.001;
  }));
}
export function isHcpBet(name: string, kind: HcpKind): boolean {
  const b = name.toLowerCase();
  if (!/asian handicap|handicap asian/.test(b) || /(1st|2nd|first|second|half)/.test(b)) return false;
  if (kind === "corners") return /corner/.test(b);
  if (kind === "cards") return /card|booking/.test(b) && !/point/.test(b);
  if (kind === "shots") return /shot/.test(b) && /target|goal/.test(b);
  return !/(corner|card|booking|shot|foul|offside)/.test(b);
}
/**
 * 26. 12. 2026 (Hull – Liverpool, handicap rohov: appka „Liverpool +1,5“ za 1,56, Tipsport „Liverpool −1,5“ za 1,56):
 * API-Football pri ázijskom handicape píše hranicu HOSTÍ z pohľadu DOMÁCICH – „Home +1.5“ a „Away +1.5“ sú dve strany
 * tej istej stávky, teda „Away +1.5“ = hostia −1,5. Kód všade čaká hranicu z pohľadu daného tímu, preto sa hodnoty hostí
 * hneď po načítaní prepíšu. Zápis sa neháda – overí sa z kurzov (dve strany tej istej stávky majú spolu 1/k1 + 1/k2 ≈ 1).
 * Vráti „home“ (hranica z pohľadu domácich), „own“ (z pohľadu tímu) alebo null (nedá sa zistiť).
 */
const HCP_ANY_RE = /^(home|away)\s*([+-]?\d+(?:\.\d+)?)$/i;
export function hcpAwayNotation(values: { value: string; odd: number }[]): "home" | "own" | null {
  const home = new Map<number, number>(), away = new Map<number, number>();
  for (const v of values) {
    const m = String(v.value).trim().match(HCP_ANY_RE);
    if (!m || !(v.odd > 1)) continue;
    (m[1].toLowerCase() === "home" ? home : away).set(parseFloat(m[2]), v.odd);
  }
  let votes = 0;
  const pair = (h: number, a: number | undefined) => { if (!a) return false; const sum = 1 / h + 1 / a; return sum > 0.97 && sum < 1.18; };
  for (const [line, h] of home) {
    if (line === 0) continue;
    const same = pair(h, away.get(line)), opposite = pair(h, away.get(-line));
    if (same !== opposite) votes += same ? 1 : -1;
  }
  // Pri hranici z pohľadu tímu kurz hostí s vyššou hranicou klesá, pri hranici z pohľadu domácich stúpa.
  const lines = [...away.keys()].sort((a, b) => a - b);
  for (let i = 1; i < lines.length; i++) {
    const d = away.get(lines[i])! - away.get(lines[i - 1])!;
    if (Math.abs(d) > 0.02) votes += d > 0 ? 1 : -1;
  }
  return votes > 0 ? "home" : votes < 0 ? "own" : null;
}
const isAsianHcpName = (name: string) => /asian handicap|handicap asian/i.test(name);
/** „Away +1.5“ → „Away -1.5“. */
export function flipHcpAwayValue(value: string): string {
  const m = String(value).trim().match(/^away\s*([+-]?)(\d+(?:\.\d+)?)$/i);
  if (!m || parseFloat(m[2]) === 0) return value;
  return `Away ${m[1] === "-" ? "+" : "-"}${m[2]}`;
}
/** Hranice hostí v ázijských handicapoch z pohľadu hostí; ak sa zápis nedá zistiť, kurzy hostí sa vynechajú. */
export function normalizeHcpOdds(odds: MarketOdds[]): MarketOdds[] {
  const mode = new Map<string, "home" | "own" | null>();
  for (const name of new Set(odds.filter((o) => isAsianHcpName(o.bet)).map((o) => o.bet))) mode.set(name, hcpAwayNotation(odds.filter((o) => o.bet === name)));
  const out: MarketOdds[] = [];
  for (const o of odds) {
    const m = mode.get(o.bet);
    if (m === undefined || !/^away/i.test(o.value.trim())) { out.push(o); continue; }
    if (m === null) continue;
    out.push(m === "home" ? { ...o, value: flipHcpAwayValue(o.value) } : o);
  }
  return out;
}
function parseHcpValue(v: string): { side: "home" | "away"; line: number } | null {
  const m = String(v).trim().match(/^(home|away)\s*([+-]?\d+(?:\.\d+)?)$/i);
  if (!m) return null;
  const line = parseFloat(m[2]);
  if (!isFinite(line) || Math.abs((Math.abs(line) % 1) - 0.5) > 0.001) return null; // len x,5
  return { side: m[1].toLowerCase() as "home" | "away", line };
}
/** 13. 12. 2026 (Michal): celé hranice ázijského handicapu gólov (Tipsport −1.0 / +1.0 – presný rozdiel = vrátené). */
function parseHcpWholeValue(v: string): { side: "home" | "away"; line: number } | null {
  const m = String(v).trim().match(/^(home|away)\s*([+-]?\d+(?:\.0+)?)$/i);
  if (!m) return null;
  const line = parseFloat(m[2]);
  if (!isFinite(line) || line === 0 || Math.abs(line) > 6) return null;
  return { side: m[1].toLowerCase() as "home" | "away", line };
}
export function offeredHcpWholeLines(odds: MarketOdds[] | undefined, kind: HcpKind = "goals"): number[] {
  const set = new Set<number>();
  for (const o of odds ?? []) {
    if (!isHcpBet(o.bet, kind)) continue;
    const h = parseHcpWholeValue(o.value);
    if (h) set.add(h.side === "home" ? h.line : -h.line);
  }
  return [...set].sort((a, b) => a - b);
}
function findHcpWholeOdds(odds: MarketOdds[], side: "home" | "away", line: number, kind: HcpKind = "goals"): OddsMatch | null {
  return best(odds.filter((o) => {
    if (!isHcpBet(o.bet, kind)) return false;
    const h = parseHcpWholeValue(o.value);
    return !!h && h.side === side && Math.abs(h.line - line) < 0.001;
  }));
}
/** Tip handicapu „Tím −1.5“ → strana a hranica. */
export function parseHcpSelection(sel: string, homeTeam: string, awayTeam: string): { side: "home" | "away"; line: number } | null {
  const m = String(sel).match(/^(.*) ([+−-])(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const side = m[1] === homeTeam ? "home" : m[1] === awayTeam ? "away" : null;
  if (!side) return null;
  return { side, line: (m[2] === "+" ? 1 : -1) * parseFloat(m[3]) };
}
/** Polovičné hranice handicapu, ktoré stávkovky ponúkajú (z pohľadu domácich). */
export function offeredHcpLines(odds: MarketOdds[] | undefined, market: string): number[] {
  const kind = HCP_MARKETS[market];
  if (!kind || !odds) return [];
  const set = new Set<number>();
  for (const o of odds) {
    if (!isHcpBet(o.bet, kind)) continue;
    const h = parseHcpValue(o.value);
    if (h) set.add(h.side === "home" ? h.line : -h.line);
  }
  return [...set].sort((a, b) => a - b);
}
function findHcpOdds(odds: MarketOdds[], kind: HcpKind, side: "home" | "away", line: number): OddsMatch | null {
  return best(odds.filter((o) => {
    if (!isHcpBet(o.bet, kind)) return false;
    const h = parseHcpValue(o.value);
    return !!h && h.side === side && Math.abs(h.line - line) < 0.001;
  }));
}

function best(candidates: MarketOdds[]): OddsMatch | null {
  if (candidates.length === 0) return null;
  const top = [...candidates].sort((a, b) => b.bookmakers - a.bookmakers)[0];
  return { odd: top.odd, bookmakers: top.bookmakers };
}

/**
 * Nájde kurz pre tip (trh + voľba). Vráti null, ak stávkovky daný trh
 * alebo presne túto hranicu (napr. rohy 9,5) neponúkajú.
 */
export function findOdds(
  odds: MarketOdds[],
  pick: { market: string; selection: string },
  homeTeam: string,
  awayTeam: string
): OddsMatch | null {
  if (!odds || odds.length === 0) return null;

  if (pick.market === "Výsledok zápasu") {
    const want =
      pick.selection === "Remíza" ? "draw" : pick.selection === `Výhra ${homeTeam}` ? "home" : pick.selection === `Výhra ${awayTeam}` ? "away" : null;
    if (!want) return null;
    return best(odds.filter((o) => /^match winner$/i.test(o.bet.trim()) && o.value.trim().toLowerCase() === want));
  }

  if (pick.market === "Handicap" && Number.isInteger(parseHcpSelection(pick.selection, homeTeam, awayTeam)?.line ?? 0.5)) {
    const h = parseHcpSelection(pick.selection, homeTeam, awayTeam);
    return h ? findHcpWholeOdds(odds, h.side, h.line) : null; // 13. 12. 2026: ako Tipsport (ázijský, celá hranica)
  }
  if (HCP_MARKETS[pick.market]) {
    const h = parseHcpSelection(pick.selection, homeTeam, awayTeam);
    // 13. 12. 2026 (Michal): celé hranice „Handicap – rohy …“ ako Tipsport (ázijský, presne = vrátené)
    if (h && pick.market.startsWith("Handicap") && Number.isInteger(h.line)) return findHcpWholeOdds(odds, h.side, h.line, HCP_MARKETS[pick.market]);
    return h ? findHcpOdds(odds, HCP_MARKETS[pick.market], h.side, h.line) : null;
  }

  if (pick.market === EACH_GOALS_MARKET) {
    const want = pick.selection === "Over 0.5" ? "yes" : pick.selection === "Under 0.5" ? "no" : null;
    return want ? best(odds.filter((o) => BTTS_BET.test(o.bet.trim()) && o.value.trim().toLowerCase() === want)) : null;
  }

  if (BTTS_MARKETS.includes(pick.market)) {
    const want = pick.selection === "Áno" ? "yes" : pick.selection === "Nie" ? "no" : null;
    if (!want) return null;
    return best(
      odds.filter((o) => /^both teams (to )?score$/i.test(o.bet.trim()) && o.value.trim().toLowerCase() === want)
    );
  }

  if (OU_PATTERNS[pick.market] || TEAM_OU_MARKETS[pick.market] || HALF_OU_MARKETS[pick.market]) {
    const target = parseOverUnder(pick.selection);
    if (!target) return null;
    const pool = pick.market === "Karty" ? cardOdds(odds) : odds;
    return best(
      pool.filter((o) => {
        if (pick.market !== "Karty" && !isOverUnderBet(o.bet, pick.market)) return false;
        const v = parseOverUnder(o.value);
        return !!v && v.dir === target.dir && Math.abs(v.line - target.line) < 0.001 && plausibleLine(pick.market, v.line);
      })
    );
  }

  // Držanie lopty, strelci a staré trhy - stávkovky ich cez API spravidla neponúkajú.
  return null;
}

/**
 * Pravdepodobnosť (0–1), ktorú tipu pripisujú stávkovky - z kurzov všetkých
 * možností daného trhu, s odrátanou maržou (napr. nad/pod 2,5 alebo 1/X/2).
 * Ak chýba kurz na niektorú z možností, marža sa odhadne na 5 %.
 */
export function marketProbability(
  odds: MarketOdds[],
  pick: { market: string; selection: string },
  homeTeam: string,
  awayTeam: string
): number | null {
  const own = findOdds(odds, pick, homeTeam, awayTeam);
  if (!own) return null;

  const others = opposingOdds(odds, pick, homeTeam, awayTeam);

  const ownImplied = 1 / own.odd;
  if (others.length > 0 && others.every((o) => o !== null)) {
    const total = ownImplied + others.reduce((sum, o) => sum + 1 / o!.odd, 0);
    return ownImplied / total;
  }
  return ownImplied / 1.05;
}

/** Kurzy ostatných možností toho istého trhu (pri nad/pod opačná strana, pri 1/X/2 zvyšné dve). */
function opposingOdds(
  odds: MarketOdds[],
  pick: { market: string; selection: string },
  homeTeam: string,
  awayTeam: string
): (OddsMatch | null)[] {
  let others: (OddsMatch | null)[] = [];
  if (pick.market === "Výsledok zápasu") {
    others = [`Výhra ${homeTeam}`, "Remíza", `Výhra ${awayTeam}`]
      .filter((sel) => sel !== pick.selection)
      .map((sel) => findOdds(odds, { market: pick.market, selection: sel }, homeTeam, awayTeam));
  } else if (pick.market === "Handicap" && Number.isInteger(parseHcpSelection(pick.selection, homeTeam, awayTeam)?.line ?? 0.5)) {
    const h = parseHcpSelection(pick.selection, homeTeam, awayTeam);
    if (h) {
      others = [findHcpWholeOdds(odds, h.side === "home" ? "away" : "home", -h.line)]; // 13. 12. 2026: dvojcestný ako Tipsport
    }
  } else if (HCP_MARKETS[pick.market]) {
    const h = parseHcpSelection(pick.selection, homeTeam, awayTeam);
    if (h) others = [pick.market.startsWith("Handicap") && Number.isInteger(h.line)
      ? findHcpWholeOdds(odds, h.side === "home" ? "away" : "home", -h.line, HCP_MARKETS[pick.market])
      : findHcpOdds(odds, HCP_MARKETS[pick.market], h.side === "home" ? "away" : "home", -h.line)];
  } else if (BTTS_MARKETS.includes(pick.market)) {
    others = [findOdds(odds, { market: pick.market, selection: pick.selection === "Áno" ? "Nie" : "Áno" }, homeTeam, awayTeam)];
  } else {
    const ou = parseOverUnder(pick.selection);
    if (ou) {
      const opposite = `${ou.dir === "over" ? "Under" : "Over"} ${ou.line}`;
      others = [findOdds(odds, { market: pick.market, selection: opposite }, homeTeam, awayTeam)];
    }
  }
  return others;
}

/**
 * Meranie (20. 10. 2026): pravdepodobnosť stávkoviek v % pre zápis k tipom a do tichej
 * evidencie. Ak sú kurzy všetkých možností trhu, marža sa odráta (devig = true),
 * inak je to len 1 / kurz (devig = false) – bez odhadu marže, aby sa dalo neskôr
 * rozlíšiť, čo je presné. Na výber tipov nemá vplyv (ten používa marketProbability).
 */
export function marketProbabilityDetail(
  odds: MarketOdds[],
  pick: { market: string; selection: string },
  homeTeam: string,
  awayTeam: string
): { prob: number; devig: boolean } | null {
  if (!odds || odds.length === 0) return null;
  const own = findOdds(odds, pick, homeTeam, awayTeam);
  if (!own) return null;
  const others = opposingOdds(odds, pick, homeTeam, awayTeam);
  const ownImplied = 1 / own.odd;
  if (others.length > 0 && others.every((o) => o !== null)) {
    const total = ownImplied + others.reduce((sum, o) => sum + 1 / o!.odd, 0);
    return { prob: (ownImplied / total) * 100, devig: true };
  }
  return { prob: ownImplied * 100, devig: false };
}
