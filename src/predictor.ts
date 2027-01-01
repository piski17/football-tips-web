import {
  MarketOdds,
  findOdds,
  marketProbability,
  offeredLines,
  offeredHcpLines,
  offeredHcpWholeLines,
  offeredEuHcpLines,
  plausibleLine,
  MIN_EXPECTED_VALUE,
  MIN_ODDS,
  clientMinProb,
  clientMinEv,
  clientMinOdds,
  SUSPICIOUS_EXPECTED_VALUE,
  MIN_GAMES_FOR_TRUST,
  MIN_GAMES_TO_RECOMMEND,
  MIN_PROBABILITY,
  MAX_PROBABILITY,
  NO_ODDS_MAX_PROBABILITY,
  WATCH_BAND_MIN_PROBABILITY,
  MIN_BOOKMAKERS,
  MIN_BOOKMAKERS_FEW_GAMES,
} from "./oddsMatcher";
import {
  Fixture,
  TeamStatistics,
  HeadToHeadMatch,
  LeagueAverages,
  TeamGoalPriorsResult,
  PredictionWeights,
  OutcomeProbabilities,
  PredictionResult,
  MarketPick,
  OverUnderMarket,
  PlayerGoalPrediction,
  RawPlayerStat, H2HStats, MissingPlayer, RefereeProfile } from "./types";

/**
 * Verzia modelu (20. 10. 2026): zapisuje sa ku každému uloženému tipu a do tichej
 * evidencie, aby sa výsledky dali porovnávať len v rámci jednej verzie. Pri každej
 * zmene modelu, kalibrácie alebo filtrov ju zmeň (napr. na dátum zmeny).
 */
export const MODEL_VERSION = "2026-10-25b"; // pásmo 68 – 80 %, minimálny kurz 1,50 (od 2. 11. 2026 MIN_ODDS 1,60)
/** Verzia, ktorá sa zapíše, keď tipy vyberá nový model (xG, únava, doma/vonku). */
export const NEW_MODEL_VERSION = `${MODEL_VERSION}-novy`;

/**
 * Nový model (21. 10. 2026, Michalovo rozhodnutie): beží potichu vedľa súčasného, kým
 * porovnanie v reporte neukáže, ktorý je presnejší. Prepnúť sa dá jedným klikom.
 *  - xg: pomer „60 % xG + 40 % góly“ ku gólom (útok a obrana) z posledných zápasov,
 *  - rest: oddych tímov (dni od posledného zápasu, počet zápasov za 14 dní),
 *  - priemery rohov, kariet, striel a faulov len z domácich / vonkajších zápasov dodá
 *    server cez bežné parametre (extraStatsAvg, homeCornersAvg…).
 */
export interface ModelVariant {
  xg?: { homeFor: number | null; homeAgainst: number | null; awayFor: number | null; awayAgainst: number | null } | null;
  rest?: { home: { restDays: number | null; games14: number } | null; away: { restDays: number | null; games14: number } | null } | null;
}

/**
 * Úpravy trhov podľa ostrých výsledkov (21. 10. 2026), počíta ich server (marketHealth.ts):
 *  - disabled: trh sa dočasne neodporúča (po 30+ tipoch bez zisku a bez lepšieho kurzu),
 *  - calibration: oprava percent trhu p' = 50 + k × (p − 50) (po 50+ tipoch).
 */
export interface MarketAdjustments {
  disabled?: Record<string, string>;
  calibration?: Record<string, number>;
}

/**
 * Typ tipu (8. 11. 2026): „karty“, „karty_timu“, „karty_1p“ → „karty“; rovnako góly, rohy, strely, fauly;
 * „drzanie_lopty“ → „drzanie“. Zo zápasu ide klientom najviac 1 tip z typu.
 */
export function tipType(category: string | null | undefined): string {
  const c = String(category || "");
  // 22. 11. 2026 (Michal): handicap gólov a handicap rohov sú rôzne druhy (predtým oba „hcp“ → 2. tip šiel do sledovaných).
  // 30. 12. 2026 (Michal): handicap rohov a rohy sú „2 rovnaké stávky“ = jeden druh (zápas, tímy, každý tím, handicap).
  if (c === "hcp_rohy") return "rohy";
  if (c.startsWith("hcp_")) return c;
  // 28. 11. 2026 (Michal): „fauly sú jeden trh“ – kto viac faulov a počet faulov (zápas aj tímy) = jeden druh.
  if (c === "viacfaulov") return "fauly";
  return c.split("_")[0];
}

/**
 * 31. 12. 2026 (Michal: „vyradiť góly plus“, 7 z 15 vyšlo, −3,1 j.): plusový handicap gólov (napr. „Coventry +1“)
 * klientom nejde – len do sledovaných – a do štatistík sa neráta (ani staré tipy; v databáze ostávajú).
 * Mínusový handicap gólov a handicap rohov ostávajú. Rovnako public/app.js.
 */
export function isGoalHcpPlus(market: unknown, selection: unknown): boolean {
  return String(market ?? "") === "Handicap" && /\+\s?\d+([.,]\d+)?\s*$/.test(String(selection ?? ""));
}

/** Kategória trhu podľa jeho názvu (rovnaká ako `category` pri tipoch modelu). */
export function marketCategory(market: string): string | null {
  const m = String(market || "");
  if (m === "Góly") return "goly";
  if (m === "Góly domácich" || m === "Góly hostí") return "goly_timu";
  // 29. 12. 2026 (Michal): každý tím dá / zahrá viac ako X, všetky strely v zápase.
  if (m === "Góly každého tímu") return "goly_kazdy";
  if (m === "Rohy každého tímu") return "rohy_kazdy";
  if (m === "Strely v zápase") return "strely_celkom";
  if (m === "Rohy") return "rohy";
  if (m === "Rohy domácich" || m === "Rohy hostí") return "rohy_timu";
  if (m === "Karty") return "karty";
  if (m === "Karty domácich" || m === "Karty hostí") return "karty_timu";
  if (m === "Strely na bránu") return "strely";
  if (m === "Strely na bránu domácich" || m === "Strely na bránu hostí") return "strely_timu";
  if (m === "Fauly") return "fauly";
  if (m === "Fauly domácich" || m === "Fauly hostí") return "fauly_timu";
  // 21. 11. 2026 (Michal): kto urobí viac faulov (domáci / hostia, pri rovnosti prehra) – len sledované.
  if (m === "Fauly – kto viac") return "viacfaulov";
  if (m === "Góly v 1. polčase") return "goly_1p";
  if (m === "Góly v 2. polčase") return "goly_2p";
  if (m === "Karty v 1. polčase") return "karty_1p";
  if (m === "Karty v 2. polčase") return "karty_2p";
  if (m.startsWith("Držanie lopty")) return "drzanie_lopty";
  if (m === "Výsledok zápasu") return "vysledok"; // 22. 11. 2026 18:45 (Michal): späť klientom
  if (m === "Oba tímy skórujú" || m === "Obaja tímy skórujú") return "btts";
  // 20. 11. 2026 (Michal): v TipRadare klasický handicap („Handicap“ = európsky, celé hranice; rohy/karty/strely x,5).
  if (m === "Ázijský handicap" || m === "Handicap") return "hcp_goly";
  if (m === "Ázijský handicap – rohy" || m === "Handicap – rohy") return "hcp_rohy";
  if (m === "Ázijský handicap – karty" || m === "Handicap – karty") return "hcp_karty";
  if (m === "Ázijský handicap – strely na bránu" || m === "Handicap – strely na bránu") return "hcp_strely";
  return null;
}

/**
 * Únava (nový model): po 2 dňoch voľna tím útočí o 6 % menej, po 3 dňoch o 3 %;
 * 4 a viac zápasov za 14 dní uberie ďalšie 2 %. Unavený tím aj o polovicu toho viac dostáva.
 */
function fatigueFactor(r: { restDays: number | null; games14: number } | null | undefined): number {
  if (!r) return 1;
  let f = 1;
  if (r.restDays != null) f *= r.restDays <= 2 ? 0.94 : r.restDays === 3 ? 0.97 : 1;
  if (r.games14 >= 4) f *= 0.98;
  return f;
}

// Predvolené váhy jednotlivých faktorov pri výsledku zápasu (1/X/2).
// Pokus z 5. 10. 2026 (len Poisson s korekciou remíz, bez formy a vzájomných
// zápasov) vyšiel v spätnom teste horšie (chyba 24,4 oproti 22,9) – model ešte
// viac preceňoval favoritov. Zmes s formou a vzájomnými zápasmi ostáva.
export const DEFAULT_WEIGHTS: PredictionWeights = {
  poisson: 0.65,
  form: 0.22,
  h2h: 0.13,
};

/** Pôvodné váhy – pre porovnanie v spätnom teste (rovnaké ako DEFAULT_WEIGHTS). */
export const LEGACY_WEIGHTS: PredictionWeights = DEFAULT_WEIGHTS;

// Kalibrácia podľa dvoch spätných testov (5. 10. 2026, po ~150 zápasoch): začiatok
// sezóny (aug. – okt. 2026) a koniec sezóny (mar. – máj 2025). Odchýlka percent
// od 50 % sa zmenší koeficientom k: p' = 50 + k × (p − 50).
//  - MARKET_CALIBRATION: trhy, kde model preceňoval istotu v OBOCH testoch
//    (fauly 69 → 64 %, strely 59 → 52 %, rohy 58 → 51 %) – platí celú sezónu.
//  - EARLY_SEASON_CALIBRATION: trhy, kde model preceňoval len na začiatku sezóny
//    (góly 71 → 64 %, karty, „oba tímy skórujú"), no na konci sezóny sedel
//    (góly 69 → 70 %). Platí naplno do 5 odohraných zápasov, potom slabne a od
//    15 zápasov sa nepoužije. Pri „oba tímy skórujú" je to navyše k BTTS_SHRINK.
// 6. 10. 2026 prepočítané podľa dvoch spätných testov po 300 zápasov
// (aug. – okt. 2024 a mar. – máj 2025, „Hľadanie najlepšieho nastavenia").
// Hodnoty, pri ktorých sa oba testy zhodli: rohy 0,70 – 0,75, rohy tímu 0,75,
// fauly 0,80, strely 0,85 – 0,95, karty 0,80 (koniec sezóny) / 0,60 (začiatok),
// góly a góly tímu 0,90 – 1,00. Pôvodná kalibrácia (strely 0,5, góly 0,67)
// bola príliš prísna – model potom podceňoval.
// 3. test (aug. – dec. 2023, 298 zápasov, mimo obdobia kalibrácie): pásmo 68 – 80 %
// model 73 % → realita 73 %. Strely tam v pásme vychádzali len na 65 % (najlepšie k
// 0,70), preto 0,8 = priemer troch testov (0,85 / 0,95 / 0,70).
// 17. 10. 2026 (po pridaní rozhodcov a väčšieho rozptylu faulov a rohov) dva spätné
// testy po 300 zápasov: aug. – okt. 2024 a aug. – okt. 2026. Model bol v oboch
// príliš opatrný (pásmo 68 – 80 %: model 73 % → realita 78 %). Zmenené len trhy,
// kde sa oba testy zhodli: fauly 0,95 / 0,90, rohy tímu 0,80 / 0,85, strely tímu
// 0,95 / 1,00, karty aj karty tímu 1,00 / 1,00 (oba testy sú zo začiatku sezóny,
// koniec sezóny overený nie je – preto karty 0,9 a bez zvláštnej úpravy na začiatku).
// Rohy (0,70 / 0,90) a strely (0,80 / 1,00) sa nezhodli – ostávajú.
const MARKET_CALIBRATION: Record<string, number> = {
  strely: 0.8,
  // Fauly 0,9: spätné testy z 20. 10. 2026 (mar. – máj 2025 a aug. – okt. 2025, po 300
  // zápasov) našli najlepšie 0,90 a 1,00, pokus s 0,8 bol príliš prísny.
  fauly: 0.9,
  rohy: 0.72,
  rohy_timu: 0.8,
  karty: 0.9,
  karty_timu: 0.9,
  strely_timu: 0.95,
  // 29. 12. 2026 (Michal): nové trhy bez spätného testu – opatrne ako príbuzné (oba tímy skórujú, rohy tímu, strely).
  goly_kazdy: 0.85,
  rohy_kazdy: 0.8,
  strely_celkom: 0.8,
  // Nové trhy (22. 10. 2026) – zatiaľ bez spätného testu, preto rovnako ako príbuzný trh.
  fauly_timu: 0.9,
  karty_1p: 0.9,
  karty_2p: 0.9,
  // Handicapy (18. 11. 2026) – zatiaľ bez spätného testu: rovnako ako trhy tímu, góly opatrnejšie (1X2 model preceňoval).
  hcp_goly: 0.85,
  // 22. 11. 2026 18:45 (Michal: všetky trhy naostro) – 1X2 model preceňoval, BTTS bez testu: opatrne.
  vysledok: 0.85,
  btts: 0.85,
  hcp_rohy: 0.8,
  hcp_karty: 0.9,
  hcp_strely: 0.95,
};
/**
 * Podiel gólov a žltých kariet v 1. polčase (22. 10. 2026). V európskych ligách padá
 * v 1. polčase približne 45 % gólov a 38 % žltých kariet (zvyšok v 2. polčase).
 */
const FIRST_HALF_GOAL_SHARE = 0.45;
const FIRST_HALF_CARD_SHARE = 0.38;
// Góly „pod“ (zápas aj tím) – 20. 10. 2026 podľa rozboru 35 ostrých tipov: model sľuboval
// ~70 %, vyšlo 7 z 13 (54 %), kým tipy „nad“ vyšli 10 z 10. Šanca „pod“ sa preto zmenší
// k 50 % (navyše k ostatnej kalibrácii) a rozpor so stávkovkami sa toleruje najviac 12 bodov.
const GOALS_UNDER_CALIBRATION = 0.85;
/**
 * Spojenie so stávkovkami (20. 10. 2026, Michalovo rozhodnutie): keď sú k tipu kurzy,
 * výsledná šanca = 70 % model + 30 % stávkovky (bez marže). Stávkovky poznajú zranenia,
 * zostavy a motiváciu, ktoré model nevidí. Pri málo dátach v sezóne platí väčšia váha trhu.
 */
const MARKET_BLEND = 0.3;
/**
 * Dvojitá kontrola (27. 10. 2026, Michalovo rozhodnutie): tip, ktorý prejde pri 70 / 30, sa overí aj pri
 * 60 % model / 40 % stávkovky (sledovanie ukázalo presnejšie percentá). Kto neprejde, ide do sledovaných.
 */
const STRICT_BLEND = 0.4;
/** 31. 10. 2026 (Michal): kontrola 60 / 40 VYPNUTÁ – tipy, ktoré by neprešli, idú klientom normálne a len sa označia (strictWouldFail) na porovnanie. */
// 6. 11. 2026 18:14 krátko vypnutá, 18:23 (Michal) ZNOVA ZAPNUTÁ: tip musí prejsť aj 60 / 40.
// 13. 11. 2026 (Michal): znova VYPNUTÁ, aj spätne – export 13. 11.: s 60/40 63 tipov +11,6 j., bez nej 96 tipov +13,2 j.
export const STRICT_CHECK_ON = false; // 13. 11. 2026 17:36 (Michal): VYPNUTÁ aj spätne – cieľ 100 tipov s aspoň 70 % (odhad 92 tipov, 72 %, +11,1 j.)
/** Prejde tip aj pri 60 / 40? Rovnaké pravidlá: pásmo dôvery a hodnota aspoň +5 % pri danom kurze. */
export function passesStrict(t: { strictProbability?: number }, odds: number | null | undefined): boolean {
  if (typeof t.strictProbability !== "number" || typeof odds !== "number" || !(odds > 1)) return true;
  const p = t.strictProbability;
  return p >= MIN_PROBABILITY && p <= MAX_PROBABILITY && (p / 100) * odds >= MIN_EXPECTED_VALUE;
}
/** Koniec štítku šedej zóny (ide klientom, ak prejde aj kontrolou 60 / 40). */
const SOFT_CONFLICT_TO_CLIENTS = "– šedá zóna, od 1. 11. 2026 ide klientom (ak prejde aj kontrolou 60 / 40).";
const GOALS_UNDER_CONFLICT_LIMIT = 12;
const isGoalsUnder = (c: { category: string; selection: string }) =>
  (c.category === "goly" || c.category === "goly_timu" || c.category === "goly_1p" || c.category === "goly_2p") && c.selection.startsWith("Under");
/**
 * Poradie tipov pri výbere hranice a tipu zápasu (20. 10. 2026): hodnota sa počíta zo
 * šance napoly modelu a napoly stávkoviek. Model tak nevyberá automaticky hranicu,
 * kde sa so stávkovkami najviac rozchádza (napr. „pod 4,5“), ale tú, kde je hodnota istejšia.
 */
function rankValue(b: MarketPick): number {
  if (typeof b.blendMarket === "number" && typeof b.odds === "number" && b.odds > 1)
    return ((b.probability + b.blendMarket) / 200) * b.odds;
  return b.expectedValue ?? 0;
}
const EARLY_SEASON_CALIBRATION: Record<string, number> = {
  goly: 0.9,
  goly_timu: 0.9,
  goly_1p: 0.9,
  goly_2p: 0.9,
  btts: 0.5,
  goly_kazdy: 0.5,
};
/**
 * Góly v Lige majstrov a Európskej lige (22. 10. 2026): dva spätné testy len z LM a EL
 * (sept. 2024 – jan. 2025 a sept. 2025 – jan. 2026, po 100 zápasov, už so silou líg) –
 * model preceňoval góly (zápas 72 → 66 % a 71 → 67 %, góly domácich 75 → 70 %,
 * 1. polčas 69 → 61 %). Najlepšie k v oboch testoch 0,80 a menej – preto navyše × 0,85.
 * Góly v 2. polčase sedeli, tie ostávajú.
 */
const CUP_GOAL_CALIBRATION: Record<string, number> = { goly: 0.85, goly_timu: 0.85, goly_1p: 0.85, goly_kazdy: 0.85 };
const CUP_LEAGUE_IDS = [2, 848]; // LM, Konferenčná liga. // 26. 11. 2026 21:00 (Michal): Európska liga (3) VYŇATÁ – štatistiky len z nej samej, ako bežná liga
/** Koeficient kalibrácie pre trh pri danom počte odohraných zápasov v sezóne. */
function calibrationFactor(category: string, gamesPlayed: number, leagueId?: number): number {
  const early = clamp((15 - gamesPlayed) / 10, 0, 1);
  const ke = EARLY_SEASON_CALIBRATION[category] ?? 1;
  const cup = leagueId != null && CUP_LEAGUE_IDS.includes(leagueId) ? CUP_GOAL_CALIBRATION[category] ?? 1 : 1;
  return (MARKET_CALIBRATION[category] ?? 1) * (1 - (1 - ke) * early) * cup;
}

/** Forma podľa gólov v posledných zápasoch (vážený priemer, novšie zápasy viac). */
export interface RecentGoals {
  goalsFor: number | null;
  goalsAgainst: number | null;
  games: number;
}
// Forma posunie očakávané góly približne o štvrtinu svojej odchýlky od sezóny
// (tím, ktorý v posledných zápasoch dáva o 40 % viac, dostane približne +9 %).
const FORM_WEIGHT = 0.25;
const FORM_MIN_GAMES = 5;
/** Pomer aktuálnej formy k sezónnemu priemeru (ohraničený, aby jeden výkyv nerozhodol). */
function formRatio(recent: number | null | undefined, seasonAvg: number, seasonGames: number, recentGames: number): number {
  if (recent == null || !isFinite(recent) || recentGames < FORM_MIN_GAMES || seasonGames < FORM_MIN_GAMES) return 1;
  return clamp(recent / Math.max(seasonAvg || 0, 0.3), 0.67, 1.5);
}

// Záložné hodnoty, ak by sa ligový priemer nepodarilo dopočítať (napr. začiatok sezóny bez dát).
const FALLBACK_LEAGUE_AVG_HOME_GOALS = 1.5;
const FALLBACK_LEAGUE_AVG_AWAY_GOALS = 1.15;

const MAX_GOALS = 7;

// Bežné bookmakerské hranice pre rohy a karty - dajú sa v budúcnosti spraviť konfigurovateľné.
const CORNERS_LINE = 9.5;
const CARDS_LINE = 3.5;
const SHOTS_ON_GOAL_LINE = 8.5;
const FOULS_LINE = 21.5;
const OFFSIDES_LINE = 3.5;
/** Hranice držania lopty (v %), ktoré model skúša pri tipoch (stávkovky ich cez API neponúkajú). */
/**
 * Držanie lopty podľa favorita (31. 10. 2026, Michal): tip sa počíta len na tím, ktorý má mať loptu viac
 * („Bayern nad 59,5“ namiesto „Dortmund pod 45,5“) – tak ho ponúka aj Tipsport. Hranice po 1 % (50,5 – 75,5),
 * aby sa dali porovnať s hranicou v stávkovke.
 */
const POSSESSION_FAVORITE_LINES = Array.from({ length: 26 }, (_, i) => 50.5 + i);

// Hranice, ktoré model skúša, keď stávkovky k zápasu ešte nemajú kurzy (a v spätnom
// teste). Keď kurzy sú, model vyhodnotí presne tie hranice, ktoré stávkovky ponúkajú.
/** Trhy faulov – hranice podľa očakávaných faulov zápasu (8. 11. 2026), kurz len ručne. */
const FOUL_MARKETS = ["Fauly", "Fauly domácich", "Fauly hostí"];
/** 7. 12. 2026 (Michal): hranice faulov najviac 3 fauly od odhadu (predtým ±4 v zápase, ±3 pri tíme; Michal 20:33). */
const FOUL_LINE_SPAN = 1.5; // 13. 12. 2026 (Michal, karta): ±1,5 od priemeru vzájomných (predtým 3)
/** 7. 12. 2026 (Michal): fauly zo vzájomných zápasov stačia aj 3 (najviac 5 najnovších za 3 roky), inak fauly tímov v tejto lige. */
const FOULS_H2H_MIN = 3;
/** 14. 12. 2026 (Michal): fauly v zápase LEN z priemeru posledných vzájomných zápasov × rozhodca (bez ligy, bez zmiešania). */
const FOULS_MATCH_H2H_MIN = 3; // 1. 1. 2027 (Michal): znova stačia 3 vzájomné zápasy (14. 12. – 1. 1. bolo 5). Návrat: 5.
/** Držanie lopty ostáva z aspoň 5 vzájomných zápasov (1. 1. 2027 oddelené od faulov). */
const POSS_H2H_MIN = 5;
/** 14. 12. 2026 (Michal): model sám hranice faulov (±1,5 od odhadu) nevymýšľa – hranicu a kurzy zadáva Michal zo stávkovky. Návrat: true. */
const FOUL_AUTO_LINES = true; // 18. 12. 2026 (Michal): ako predtým – tip na fauly, ktorý prejde, ide Pre klientov s okienkom na hranicu a kurzy
/** 14. 12. 2026 (Michal): ani pri držaní lopty model hranice nevymýšľa. Návrat: true (a odhad cez blendH2H). */
const POSS_AUTO_LINES = false;
/** 7. 12. 2026 (Michal): vzájomné vs. liga – pri rozdiele nad 4 fauly sa odhad zmieša 50/50. */
const FOULS_MIX_DIFF = 4;
/** 7. 12. 2026 (Michal): karty počítané ako fauly – pri rozdiele vzájomné vs. liga nad 1,5 karty odhad 50/50. */
const CARDS_MIX_DIFF = 1.5;
/** 29. 12. 2026 (Michal): hranice všetkých striel v zápase najviac 5 striel od odhadu. */
const TOTAL_SHOTS_LINE_SPAN = 5;
/** Hranice „každý tím zahrá viac ako X rohov“. */
const EACH_CORNERS_LINES = [1.5, 2.5, 3.5, 4.5, 5.5];
/**
 * 1. 1. 2027 (Michal: „pridaj karty a rohy“): keď stávkovky v API na karty / rohy kurz nemajú, model skúsi
 * hranice x,5 najviac toľkoto od odhadu a kurz (aspoň 1,50) zadá Michal zo stávkovky.
 * Predtým také tipy nemohli prejsť nikdy (73 % pred kalibráciou = najviac 70,7 % po nej, prah je 72 %).
 */
const NO_ODDS_LINE_SPAN: Record<string, number> = { "Karty": 2, "Karty domácich": 1.5, "Karty hostí": 1.5, "Rohy": 3, "Rohy domácich": 2, "Rohy hostí": 2 };
const DEFAULT_LINES: Record<string, number[]> = {
  "Góly": [1.5, 2.5, 3.5],
  "Góly domácich": [0.5, 1.5, 2.5],
  "Góly hostí": [0.5, 1.5, 2.5],
  "Rohy": [8.5, 9.5, 10.5],
  "Rohy domácich": [3.5, 4.5, 5.5, 6.5],
  "Rohy hostí": [3.5, 4.5, 5.5, 6.5],
  "Karty": [2.5, 3.5, 4.5],
  "Karty domácich": [0.5, 1.5, 2.5],
  "Karty hostí": [0.5, 1.5, 2.5],
  "Strely na bránu": [7.5, 8.5, 9.5],
  "Strely na bránu domácich": [2.5, 3.5, 4.5, 5.5],
  "Strely na bránu hostí": [2.5, 3.5, 4.5, 5.5],
  "Fauly": [20.5, 21.5, 22.5],
  "Fauly domácich": [9.5, 10.5, 11.5, 12.5],
  "Fauly hostí": [9.5, 10.5, 11.5, 12.5],
  "Góly každého tímu": [0.5, 1.5],
  "Góly v 1. polčase": [0.5, 1.5],
  "Góly v 2. polčase": [0.5, 1.5, 2.5],
  "Karty v 1. polčase": [0.5, 1.5, 2.5],
  "Karty v 2. polčase": [1.5, 2.5, 3.5],
};

// Koľko "váhy" má ligový priemer oproti tímovým dátam na začiatku sezóny.
const SHRINKAGE_PRIOR_GAMES = 5;

function shrinkAverage(observed: number, gamesPlayed: number, leagueAvg: number): number {
  if (gamesPlayed <= 0) return leagueAvg;
  const weightObserved = gamesPlayed;
  const weightPrior = SHRINKAGE_PRIOR_GAMES;
  return (observed * weightObserved + leagueAvg * weightPrior) / (weightObserved + weightPrior);
}

function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

/** Všeobecný Over/Under odhad z Poissonovho rozdelenia - použiteľný pre rohy aj karty. */
function poissonOverUnder(lambda: number, line: number, maxCount: number = 30): { over: number; under: number } {
  let underCumulative = 0;
  for (let k = 0; k <= Math.floor(line); k++) {
    underCumulative += poissonPmf(k, lambda);
  }
  const cappedUnder = Math.min(1, underCumulative);
  return { over: (1 - cappedUnder) * 100, under: cappedUnder * 100 };
}

/**
 * Nad/pod pre štatistiky, ktoré kolíšu viac, ako predpokladá Poissonovo
 * rozdelenie (karty, strely, ofsajdy). Negatívne binomické rozdelenie
 * s rozptylom = priemer × varRatio. Spätný test ukázal, že pri týchto trhoch
 * Poisson preceňoval istotu.
 */
function overdispersedOverUnder(mean: number, line: number, varRatio: number): { over: number; under: number } {
  if (!(mean > 0) || varRatio <= 1.0001) return poissonOverUnder(Math.max(mean, 0.01), line);
  const r = mean / (varRatio - 1);
  const p = r / (r + mean);
  let pmf = Math.pow(p, r);
  let under = 0;
  const maxK = Math.floor(line);
  for (let k = 0; k <= maxK; k++) {
    under += pmf;
    pmf = pmf * ((k + r) / (k + 1)) * (1 - p);
  }
  under = Math.min(1, Math.max(0, under)) * 100;
  return { over: 100 - under, under };
}
// Pomer rozptylu k priemeru (z väčšej nestability týchto štatistík).
// Fauly a rohy kolíšu viac, ako predpokladá čistý Poisson (raz 18, raz 32 faulov),
// preto aj pri nich počítame s väčším rozptylom – inak model tipy nadhodnocuje.
const VAR_RATIO = { cards: 1.4, shotsOnGoal: 1.35, totalShots: 1.4, offsides: 1.3, fouls: 1.3, corners: 1.2 };

/** Počet zápasov, z ktorých sa počítajú priemery štatistík (rohy, karty, strely, fauly). */
// 18. 11. 2026 (Michal): rohy, karty, strely, fauly z posledných 5 zápasov tímu (predtým 10).
const STAT_WINDOW_GAMES = 5;
function scaleVarRatio(v: typeof VAR_RATIO, k: number): typeof VAR_RATIO {
  return { cards: v.cards * k, shotsOnGoal: v.shotsOnGoal * k, totalShots: v.totalShots * k, offsides: v.offsides * k, fouls: v.fouls * k, corners: v.corners * k };
}

/**
 * Nový model – rozdelenie gólov (25. 10. 2026):
 *  - Dixon–Coles: výsledky 0:0 a 1:1 padajú častejšie a 1:0 / 0:1 menej, než hovorí
 *    nezávislý Poisson (DC_RHO je bežná hodnota z európskych líg),
 *  - neistota: očakávané góly z mála zápasov nie sú presné – počítame s tým, že môžu byť
 *    o ±d vyššie alebo nižšie (d klesá s počtom odohraných zápasov).
 * Vráti rozdelenie súčtu gólov a gólov domácich a hostí (index = počet gólov).
 */
const DC_RHO = -0.08;
function goalsJoint(lh: number, la: number, gamesPlayed: number): { total: number[]; home: number[]; away: number[]; grid: number[][] } {
  const n = Math.max(3, Math.min(gamesPlayed || 0, 30));
  const d = Math.min(0.45, Math.sqrt(1.5 / (n * Math.max(lh + la, 0.5))) * Math.SQRT2);
  const scales: [number, number][] = [[1 - d, 0.25], [1, 0.5], [1 + d, 0.25]];
  const max = MAX_GOALS + 3;
  const total = new Array(2 * max + 1).fill(0), home = new Array(max + 1).fill(0), away = new Array(max + 1).fill(0);
  const joint: number[][] = Array.from({ length: max + 1 }, () => new Array(max + 1).fill(0));
  for (const [sh, wh] of scales) {
    for (const [sa, wa] of scales) {
      const h0 = lh * sh, a0 = la * sa;
      let sum = 0;
      const grid: number[][] = [];
      for (let h = 0; h <= max; h++) {
        grid[h] = [];
        for (let a = 0; a <= max; a++) {
          let tau = 1;
          if (h === 0 && a === 0) tau = 1 - h0 * a0 * DC_RHO;
          else if (h === 0 && a === 1) tau = 1 + h0 * DC_RHO;
          else if (h === 1 && a === 0) tau = 1 + a0 * DC_RHO;
          else if (h === 1 && a === 1) tau = 1 - DC_RHO;
          const p = Math.max(0, poissonPmf(h, h0) * poissonPmf(a, a0) * tau);
          grid[h][a] = p;
          sum += p;
        }
      }
      for (let h = 0; h <= max; h++)
        for (let a = 0; a <= max; a++) {
          const p = (grid[h][a] / (sum || 1)) * wh * wa;
          total[h + a] += p;
          home[h] += p;
          away[a] += p;
          joint[h][a] += p;
        }
    }
  }
  return { total, home, away, grid: joint };
}

/** Rozdelenie výsledkov (grid[h][a]) z čistého Poissona – pre súčasný model bez Dixon–Coles. */
function poissonGrid(lh: number, la: number): number[][] {
  const max = MAX_GOALS + 3;
  const g: number[][] = [];
  let sum = 0;
  for (let h = 0; h <= max; h++) { g[h] = []; for (let a = 0; a <= max; a++) { g[h][a] = poissonPmf(h, lh) * poissonPmf(a, la); sum += g[h][a]; } }
  for (let h = 0; h <= max; h++) for (let a = 0; a <= max; a++) g[h][a] /= sum || 1;
  return g;
}

/**
 * Ďalšie trhy z modelu gólov – LEN tiché sledovanie (16. 11. 2026, Michal: „kompletne všetko, čo dokáže model nájsť“).
 * Z rozdelenia výsledkov (grid = celý zápas, ht = 1. polčas) vypočíta šancu modelu pre trhy, ktoré klientom
 * nejdú: výsledok, dvojitá šanca, víťaz bez remízy, oba tímy skórujú, ázijský a európsky handicap, presný počet
 * gólov (zápas aj tím), presný výsledok, čisté konto, párny/nepárny počet gólov, výsledok 1. polčasu.
 * Bez kalibrácie a bez kurzov – čistá predpoveď modelu, aby sa pri kontrole 1. 12. ukázalo, či sedí.
 * Do odporúčaní, štatistík ani na web sa nedostanú (nie sú v allCandidates).
 */
export function goalMarketsTrackOnly(grid: number[][], ht: number[][], homeName: string, awayName: string): MarketPick[] {
  const out: MarketPick[] = [];
  const pct = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 1000) / 10;
  const add = (market: string, selection: string, p: number) =>
    out.push({ market, selection, probability: pct(p), category: "sledovanie", explanation: "Len tiché sledovanie – trh z modelu gólov." });
  const sumWhere = (g: number[][], f: (h: number, a: number) => boolean) => {
    let s = 0;
    for (let h = 0; h < g.length; h++) for (let a = 0; a < g[h].length; a++) if (f(h, a)) s += g[h][a];
    return s;
  };
  const pH = sumWhere(grid, (h, a) => h > a), pD = sumWhere(grid, (h, a) => h === a), pA = sumWhere(grid, (h, a) => h < a);
  add("Výsledok zápasu", `Výhra ${homeName}`, pH);
  add("Výsledok zápasu", "Remíza", pD);
  add("Výsledok zápasu", `Výhra ${awayName}`, pA);
  add("Dvojšanca", `${homeName} alebo remíza`, pH + pD);
  add("Dvojšanca", `${awayName} alebo remíza`, pA + pD);
  add("Dvojšanca", `${homeName} alebo ${awayName}`, pH + pA);
  // Víťaz bez remízy: pri remíze sa stávka vracia – šanca je podiel z rozhodnutých zápasov.
  if (pH + pA > 0) { add("Víťaz bez remízy", homeName, pH / (pH + pA)); add("Víťaz bez remízy", awayName, pA / (pH + pA)); }
  const btts = sumWhere(grid, (h, a) => h > 0 && a > 0);
  add("Oba tímy skórujú", "Áno", btts);
  add("Oba tímy skórujú", "Nie", 1 - btts);
  add("Čisté konto", `${homeName} – čisté konto`, sumWhere(grid, (_h, a) => a === 0));
  add("Čisté konto", `${awayName} – čisté konto`, sumWhere(grid, (h) => h === 0));
  const even = sumWhere(grid, (h, a) => (h + a) % 2 === 0);
  add("Párny / nepárny počet gólov", "Párny", even);
  add("Párny / nepárny počet gólov", "Nepárny", 1 - even);
  // Ázijský handicap (hranica pre domácich; hostia majú opačnú). Pri celej hranici (−1, +1…) sa pri rozdiele
  // presne na hranici stávka vracia – šanca je preto len z nevrátených zápasov.
  for (const line of [-2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5]) {
    const win = sumWhere(grid, (h, a) => h - a + line > 0), push = sumWhere(grid, (h, a) => h - a + line === 0);
    const lose = 1 - win - push;
    if (win + lose <= 0) continue;
    add("Ázijský handicap", `${homeName} ${fmtHcp(line)}`, win / (win + lose));
    add("Ázijský handicap", `${awayName} ${fmtHcp(-line)}`, lose / (win + lose));
  }
  // Európsky handicap (3 možnosti, celé hranice): napr. domáci −1 = výhra o 2+ góly, remíza = výhra presne o 1.
  for (const line of [-2, -1, 1, 2]) {
    add("Európsky handicap", `${homeName} ${fmtHcp(line)}`, sumWhere(grid, (h, a) => h - a + line > 0));
    add("Európsky handicap", `Remíza (${homeName} ${fmtHcp(line)})`, sumWhere(grid, (h, a) => h - a + line === 0));
    add("Európsky handicap", `${awayName} ${fmtHcp(-line)}`, sumWhere(grid, (h, a) => h - a + line < 0));
  }
  // Presný počet gólov: zápas 0 – 5+, tím 0 – 3+.
  for (let k = 0; k <= 5; k++) add("Presný počet gólov", k === 5 ? "5+" : String(k), sumWhere(grid, (h, a) => (k === 5 ? h + a >= 5 : h + a === k)));
  for (let k = 0; k <= 3; k++) {
    add("Presný počet gólov domácich", k === 3 ? "3+" : String(k), sumWhere(grid, (h) => (k === 3 ? h >= 3 : h === k)));
    add("Presný počet gólov hostí", k === 3 ? "3+" : String(k), sumWhere(grid, (_h, a) => (k === 3 ? a >= 3 : a === k)));
  }
  for (let h = 0; h <= 4; h++) for (let a = 0; a <= 4; a++) add("Presný výsledok", `${h}:${a}`, grid[h]?.[a] ?? 0);
  // Výsledok 1. polčasu.
  add("Výsledok 1. polčasu", `Výhra ${homeName}`, sumWhere(ht, (h, a) => h > a));
  add("Výsledok 1. polčasu", "Remíza", sumWhere(ht, (h, a) => h === a));
  add("Výsledok 1. polčasu", `Výhra ${awayName}`, sumWhere(ht, (h, a) => h < a));
  return out;
}
/** Hranica handicapu s mínusom (−1.5, +0.5). */
function fmtHcp(line: number): string {
  return `${line > 0 ? "+" : "−"}${Math.abs(line)}`;
}
/** Hranice handicapu pre analýzu bez kurzov (z pohľadu domácich), len x,5. */
const HCP_DEFAULT_LINES: Record<string, number[]> = {
  "Ázijský handicap": [-1.5, -0.5, 0.5, 1.5],
  "Handicap": [-2.5, -1.5, 1.5, 2.5], // 13. 12. 2026 (Michal): bez ±0,5. 21. 11. 2026: hranice ,5 (Barcelona −1,5 = výhra aspoň o 2)
  "Handicap – rohy": [-3.5, -2.5, -1.5, 1.5, 2.5, 3.5], // 13. 12. 2026: bez ±0,5
  "Handicap – karty": [-2.5, -1.5, 1.5, 2.5], // 27. 12. 2026: bez ±0,5
  "Handicap – strely na bránu": [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5],
};
/** 13. 12. 2026: celé hranice handicapov TipRadaru bez kurzov (z pohľadu domácich) a druh pre kurzy z API. */
const HCP_WHOLE_DEFAULT: Record<string, number[]> = {
  "Handicap": [-2, -1, 1, 2],
  "Handicap – rohy": [-4, -3, -2, -1, 1, 2, 3, 4],
  "Handicap – karty": [-2, -1, 1, 2],
  "Handicap – strely na bránu": [-3, -2, -1, 1, 2, 3],
};
const HCP_KIND: Record<string, "goals" | "corners" | "cards" | "shots"> = { "Handicap": "goals", "Handicap – rohy": "corners", "Handicap – karty": "cards", "Handicap – strely na bránu": "shots" };
/** Rozdelenie počtu (Poisson alebo negatívne binomické podľa rozptylu) – pmf[0..max]. */
function countPmf(mean: number, varRatio: number, max = 40): number[] {
  const out: number[] = [];
  if (!(varRatio > 1.02)) {
    let p = Math.exp(-mean);
    for (let k = 0; k <= max; k++) { out.push(p); p = (p * mean) / (k + 1); }
    return out;
  }
  const r = mean / (varRatio - 1), q = 1 / varRatio;
  let p = Math.pow(q, r);
  for (let k = 0; k <= max; k++) { out.push(p); p = p * ((k + r) / (k + 1)) * (1 - q); }
  return out;
}
/** Nad/pod z rozdelenia počtov (pmf[k] = pravdepodobnosť k). */
function overUnderFromPmf(pmf: number[], line: number): { over: number; under: number } {
  let under = 0;
  for (let k = 0; k <= Math.floor(line) && k < pmf.length; k++) under += pmf[k];
  under = Math.min(1, Math.max(0, under)) * 100;
  return { over: 100 - under, under };
}

// Vplyv chýbajúcich hráčov (6. 10. 2026). Útok: podiel chýbajúcich na góloch
// a asistenciách tímu (asistencia = pol gólu) × ATTACK_WEIGHT, najviac −15 %.
// Obrana: podiel chýbajúcich obrancov a brankára na ich odohraných minútach
// × DEFENSE_WEIGHT, súperovi najviac +10 %. Ak by hráči chýbali celú sezónu,
// ich góly v štatistikách tímu aj tak nie sú – preto sa rátajú len hráči,
// ktorí v sezóne naozaj hrali.
const ABSENCE_ATTACK_WEIGHT = 0.5;
const ABSENCE_ATTACK_MIN = 0.85;
const ABSENCE_DEFENSE_WEIGHT = 0.35;
const ABSENCE_DEFENSE_MAX = 1.1;

interface TeamAbsence { attack: number; defense: number; names: string[]; benched: string[] }

// Hráč z potvrdenej zostavy, ktorý začína na lavičke, sa počíta ako chýbajúci na polovicu
// (môže prísť na ihrisko). Hráči úplne mimo zostavy sa nepočítajú – mohli medzitým prestúpiť.
const BENCH_ABSENCE_SHARE = 0.5;

function teamAbsence(players: RawPlayerStat[] | undefined, missingIds: Set<number>, benchIds: Set<number> = new Set()): TeamAbsence {
  const none = { attack: 1, defense: 1, names: [] as string[], benched: [] as string[] };
  if (!players || players.length === 0 || (missingIds.size === 0 && benchIds.size === 0)) return none;
  const contrib = (p: RawPlayerStat) => (p.goals ?? 0) + 0.5 * (p.assists ?? 0);
  const share = (p: RawPlayerStat) => (missingIds.has(p.id) ? 1 : benchIds.has(p.id) ? BENCH_ABSENCE_SHARE : 0);
  const total = players.reduce((a, p) => a + contrib(p), 0);
  const missing = players.filter((p) => share(p) > 0 && (p.appearances ?? 0) > 0);
  if (missing.length === 0) return none;
  const attackShare = total > 0 ? missing.reduce((a, p) => a + share(p) * contrib(p), 0) / total : 0;
  const isDef = (p: RawPlayerStat) => p.position === "Defender" || p.position === "Goalkeeper";
  const defMinutes = players.filter(isDef).reduce((a, p) => a + (p.minutes ?? 0), 0);
  // pomer k jednej základnej zostave (4 obrancovia + brankár), nie k celému kádru
  const games = Math.max(1, ...players.map((p) => p.appearances ?? 0));
  const defLineupMinutes = Math.min(defMinutes, 5 * 90 * games);
  const defShare = defLineupMinutes > 0 ? missing.filter(isDef).reduce((a, p) => a + share(p) * (p.minutes ?? 0), 0) / defLineupMinutes : 0;
  const byImportance = (a: RawPlayerStat, b: RawPlayerStat) => contrib(b) - contrib(a) || (b.minutes ?? 0) - (a.minutes ?? 0);
  // Na lavičke vypíšeme len hráčov, ktorí niečo znamenajú (góly/asistencie alebo veľa minút).
  const notable = (p: RawPlayerStat) => contrib(p) >= 1 || (p.minutes ?? 0) >= 45 * games;
  return {
    attack: clamp(1 - ABSENCE_ATTACK_WEIGHT * attackShare, ABSENCE_ATTACK_MIN, 1),
    defense: clamp(1 + ABSENCE_DEFENSE_WEIGHT * defShare, 1, ABSENCE_DEFENSE_MAX),
    names: missing.filter((p) => missingIds.has(p.id)).sort(byImportance).map((p) => p.name),
    benched: missing.filter((p) => !missingIds.has(p.id) && notable(p)).sort(byImportance).map((p) => p.name),
  };
}

/** Model trhu nad/pod pre kalkulačku: priemer, rozptyl/priemer (1 = Poisson) a kalibrácia. */
export interface LineModel {
  market: string;
  category: string;
  mean: number;
  varRatio: number;
  calibration: number;
  /** Trhy „každý tím“: očakávanie hostí (mean = domáci) a šanca v % (pred kalibráciou), že OBA tímy hranicu prekonajú. */
  mean2?: number;
  overByLine?: Record<string, number>;
  /** Góly: dodatočné stlmenie strany „menej ako“ (GOALS_UNDER_CALIBRATION). */
  underCalibration?: number;
  /** Oprava presnosti trhu podľa ostrých výsledkov (od 50 tipov). */
  adjust?: number;
}

export interface LineupInfo {
  homeIds?: number[] | null;
  awayIds?: number[] | null;
  homeStartIds?: number[] | null;
  awayStartIds?: number[] | null;
}

function absenceEffects(
  fixture: Fixture,
  homePlayers: RawPlayerStat[] | undefined,
  awayPlayers: RawPlayerStat[] | undefined,
  missing: MissingPlayer[] | undefined,
  lineup?: LineupInfo | null
): { home: TeamAbsence; away: TeamAbsence; text: string } | null {
  const ids = (teamId: number) => new Set((missing ?? []).filter((m) => m.teamId === teamId).map((m) => m.playerId));
  // Lavička = hráči v zápisnici, ktorí nie sú v základnej jedenástke (len keď je zostava potvrdená).
  const bench = (all?: number[] | null, start?: number[] | null) =>
    new Set(all && start ? all.filter((id) => !start.includes(id)) : []);
  const home = teamAbsence(homePlayers, ids(fixture.homeTeam.id), bench(lineup?.homeIds, lineup?.homeStartIds));
  const away = teamAbsence(awayPlayers, ids(fixture.awayTeam.id), bench(lineup?.awayIds, lineup?.awayStartIds));
  if (!home.names.length && !away.names.length && !home.benched.length && !away.benched.length) return null;
  const list = (names: string[]) => names.slice(0, 3).join(", ") + (names.length > 3 ? ` a ďalší (${names.length - 3})` : "");
  const part = (name: string, t: TeamAbsence) => {
    if (!t.names.length && !t.benched.length) return null;
    const bits = [
      t.names.length ? `chýbajú ${list(t.names)}` : null,
      t.benched.length ? `na lavičke ${list(t.benched)}` : null,
    ].filter(Boolean);
    const eff = t.attack < 0.995 ? ` (útok −${Math.round((1 - t.attack) * 100)} %)` : "";
    return `${name}: ${bits.join(", ")}${eff}`;
  };
  const parts = [part(fixture.homeTeam.name, home), part(fixture.awayTeam.name, away)].filter(Boolean);
  return { home, away, text: `Zostavy – ${parts.join("; ")}.` };
}

/** Očakávané góly domáceho a hosťujúceho tímu na základe sily útoku/obrany a skutočného ligového priemeru. */
export function expectedGoals(
  home: TeamStatistics,
  away: TeamStatistics,
  leagueAvg: LeagueAverages,
  homePriorsResult?: TeamGoalPriorsResult | null,
  awayPriorsResult?: TeamGoalPriorsResult | null
): { home: number; away: number } {
  const avgHome = leagueAvg.home || FALLBACK_LEAGUE_AVG_HOME_GOALS;
  const avgAway = leagueAvg.away || FALLBACK_LEAGUE_AVG_AWAY_GOALS;

  const homePriors = homePriorsResult?.priors;
  const awayPriors = awayPriorsResult?.priors;

  const homeForBase = homePriors?.forHome ?? avgHome;
  const homeAgainstBase = homePriors?.againstHome ?? avgAway;
  const awayForBase = awayPriors?.forAway ?? avgAway;
  const awayAgainstBase = awayPriors?.againstAway ?? avgHome;

  const homeGoalsForAvg = shrinkAverage(home.goals.for.average.home, home.fixtures.played.home, homeForBase);
  const homeGoalsAgainstAvg = shrinkAverage(
    home.goals.against.average.home,
    home.fixtures.played.home,
    homeAgainstBase
  );
  const awayGoalsForAvg = shrinkAverage(away.goals.for.average.away, away.fixtures.played.away, awayForBase);
  const awayGoalsAgainstAvg = shrinkAverage(
    away.goals.against.average.away,
    away.fixtures.played.away,
    awayAgainstBase
  );

  const homeAttack = safeDiv(homeGoalsForAvg, avgHome);
  const awayDefense = safeDiv(awayGoalsAgainstAvg, avgAway);
  const awayAttack = safeDiv(awayGoalsForAvg, avgAway);
  const homeDefense = safeDiv(homeGoalsAgainstAvg, avgHome);

  const homeExpected = homeAttack * awayDefense * avgHome;
  const awayExpected = awayAttack * homeDefense * avgAway;

  return {
    home: clamp(homeExpected, 0.15, 5),
    away: clamp(awayExpected, 0.15, 5),
  };
}

function safeDiv(a: number, b: number): number {
  if (!b || Number.isNaN(a) || Number.isNaN(b)) return 1;
  return a / b;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function poissonOutcomes(
  homeExpected: number,
  awayExpected: number
): {
  probs: OutcomeProbabilities;
  over25: number;
  under25: number;
  over15: number;
  under15: number;
  over35: number;
  under35: number;
  bttsYes: number;
  bttsNo: number;
  homeCleanSheet: number;
  awayCleanSheet: number;
  correctScore: { home: number; away: number; probability: number };
  doubleChance: { oneX: number; xTwo: number; oneTwo: number };
} {
  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;
  let over15 = 0;
  let over25 = 0;
  let over35 = 0;
  let bttsYes = 0;
  let homeCleanSheet = 0; // súper (away) nedal gól
  let awayCleanSheet = 0; // súper (home) nedal gól
  let bestScoreProb = -1;
  let bestScoreHome = 0;
  let bestScoreAway = 0;

  for (let h = 0; h <= MAX_GOALS; h++) {
    for (let a = 0; a <= MAX_GOALS; a++) {
      const p = poissonPmf(h, homeExpected) * poissonPmf(a, awayExpected);
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;

      if (h + a > 1) over15 += p;
      if (h + a > 2) over25 += p;
      if (h + a > 3) over35 += p;
      if (h > 0 && a > 0) bttsYes += p;
      if (a === 0) homeCleanSheet += p;
      if (h === 0) awayCleanSheet += p;

      if (p > bestScoreProb) {
        bestScoreProb = p;
        bestScoreHome = h;
        bestScoreAway = a;
      }
    }
  }

  const total = homeWin + draw + awayWin || 1;
  const probs: OutcomeProbabilities = {
    homeWin: (homeWin / total) * 100,
    draw: (draw / total) * 100,
    awayWin: (awayWin / total) * 100,
  };

  return {
    probs,
    over25: over25 * 100,
    under25: (1 - over25) * 100,
    over15: over15 * 100,
    under15: (1 - over15) * 100,
    over35: over35 * 100,
    under35: (1 - over35) * 100,
    bttsYes: bttsYes * 100,
    bttsNo: (1 - bttsYes) * 100,
    homeCleanSheet: homeCleanSheet * 100,
    awayCleanSheet: awayCleanSheet * 100,
    correctScore: { home: bestScoreHome, away: bestScoreAway, probability: bestScoreProb * 100 },
    doubleChance: {
      oneX: probs.homeWin + probs.draw,
      xTwo: probs.draw + probs.awayWin,
      oneTwo: probs.homeWin + probs.awayWin,
    },
  };
}

export function formToScore(form: string): number {
  if (!form) return 1.3;

  const matches = form.slice(-5).split("");
  const weights = [1, 1.5, 2, 2.5, 3].slice(-matches.length);
  let weightedSum = 0;
  let weightTotal = 0;

  matches.forEach((result, idx) => {
    const points = result === "W" ? 3 : result === "D" ? 1 : 0;
    const w = weights[idx];
    weightedSum += points * w;
    weightTotal += w;
  });

  return weightTotal > 0 ? weightedSum / weightTotal : 1.3;
}

function formOutcomes(homeScore: number, awayScore: number): OutcomeProbabilities {
  const diff = homeScore - awayScore;
  const shift = (2 / (1 + Math.exp(-diff)) - 1) * 25;

  let homeWin = 40 + shift;
  let awayWin = 32 - shift;
  let draw = 100 - homeWin - awayWin;

  return normalizeProbs({ homeWin, draw, awayWin });
}

/** Odhad pravdepodobností 1/X/2 z reálnej histórie vzájomných zápasov. */
function headToHeadOutcomes(
  h2h: HeadToHeadMatch[],
  homeTeamId: number
): { probs: OutcomeProbabilities; homeWins: number; draws: number; awayWins: number } {
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;

  for (const match of h2h) {
    if (match.homeGoals === null || match.awayGoals === null) continue;
    const homeTeamWasHome = match.homeTeamId === homeTeamId;
    const homeTeamGoals = homeTeamWasHome ? match.homeGoals : match.awayGoals;
    const awayTeamGoals = homeTeamWasHome ? match.awayGoals : match.homeGoals;

    if (homeTeamGoals > awayTeamGoals) homeWins++;
    else if (homeTeamGoals === awayTeamGoals) draws++;
    else awayWins++;
  }

  const consideredTotal = homeWins + draws + awayWins;
  if (consideredTotal === 0) {
    return { probs: { homeWin: 40, draw: 28, awayWin: 32 }, homeWins, draws, awayWins };
  }

  const smoothing = 1;
  const denom = consideredTotal + 3 * smoothing;
  return {
    probs: {
      homeWin: ((homeWins + smoothing) / denom) * 100,
      draw: ((draws + smoothing) / denom) * 100,
      awayWin: ((awayWins + smoothing) / denom) * 100,
    },
    homeWins,
    draws,
    awayWins,
  };
}

function normalizeProbs(p: OutcomeProbabilities): OutcomeProbabilities {
  const total = p.homeWin + p.draw + p.awayWin || 1;
  return {
    homeWin: (p.homeWin / total) * 100,
    draw: (p.draw / total) * 100,
    awayWin: (p.awayWin / total) * 100,
  };
}

function combineProbs(
  poisson: OutcomeProbabilities,
  form: OutcomeProbabilities,
  h2h: OutcomeProbabilities,
  weights: PredictionWeights
): OutcomeProbabilities {
  const combined: OutcomeProbabilities = {
    homeWin: poisson.homeWin * weights.poisson + form.homeWin * weights.form + h2h.homeWin * weights.h2h,
    draw: poisson.draw * weights.poisson + form.draw * weights.form + h2h.draw * weights.h2h,
    awayWin: poisson.awayWin * weights.poisson + form.awayWin * weights.form + h2h.awayWin * weights.h2h,
  };
  return normalizeProbs(combined);
}

function confidenceFromMargin(sorted: number[]): "nízka" | "stredná" | "vysoká" {
  const margin = sorted[0] - sorted[1];
  if (margin >= 20) return "vysoká";
  if (margin >= 10) return "stredná";
  return "nízka";
}

/** Distribučná funkcia normovaného normálneho rozdelenia (aproximácia, presnosť ~1e-7). */
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}


// ---- Vzájomné zápasy: doplnok k odhadu z dlhodobých priemerov ----
// Váha rastie s počtom zápasov (za posledných 5 rokov, najviac 5 najnovších):
// 3 zápasy = 15 %, 4 = 20 %, 5 = 25 %; menej ako 3 = nepoužijú sa.
// Novšie zápasy majú väčšiu váhu (každý starší × 0,85).
// 18. 11. 2026 23:19 (Michal): vzájomné zápasy sa použijú až pri aspoň 5 za posledné 3 roky (predtým 3). Štatistiky tímu ostávajú z 5 zápasov.
const H2H_MIN = 5;
/** 26. 11. 2026 21:00 (Michal): Európska liga ako ostatné súťaže – bez výnimky. Výnimka pre súťaž: { id: min }. */
const H2H_MIN_BY_LEAGUE: Record<number, number> = {};
export function h2hMinFor(leagueId: number | null | undefined): number {
  return (leagueId != null && H2H_MIN_BY_LEAGUE[Number(leagueId)]) || H2H_MIN;
}

const H2H_CHECK: Record<string, (x: H2HStats) => number | null | undefined> = {
    "Rohy": (x) => x.corners,
    "Rohy každého tímu": (x) => (typeof x.homeCorners === "number" && typeof x.awayCorners === "number" ? Math.min(x.homeCorners, x.awayCorners) : null),
    "Strely v zápase": (x) => x.totalShots,
    "Rohy domácich": (x) => x.homeCorners,
    "Rohy hostí": (x) => x.awayCorners,
    "Karty": (x) => x.cards,
    "Karty domácich": (x) => x.homeCards,
    "Karty hostí": (x) => x.awayCards,
    "Strely na bránu": (x) => x.shotsOnGoal,
    "Strely na bránu domácich": (x) => x.homeShots,
    "Strely na bránu hostí": (x) => x.awayShots,
    "Fauly": (x) => x.fouls,
    "Fauly domácich": (x) => x.homeFouls,
    "Fauly hostí": (x) => x.awayFouls,
    // 20. 11. 2026 (Michal): aj držanie lopty – posledných 5 vzájomných zápasov (percentá z pohľadu tímu v tipe).
    "Držanie lopty domácich": (x) => x.homePossession,
    "Držanie lopty hostí": (x) => (typeof x.homePossession === "number" ? 100 - x.homePossession : null),
  };

// 1. 1. 2027 (Michal, Leeds – Everton +2,5): kontrola aj pre handicap rohov, góly a handicap gólov.
// Pozerá sa na posledných 5 vzájomných zápasov a zvlášť na posledných 5 na rovnakom ihrisku; stačí, že tip nesedí v jednej skupine.
const HCP_CORNERS = "Handicap – rohy";
const HCP_H2H_MIN = 3; // len pre odhad (priemer vzájomných zápasov); kontrola platí od H2H_CHECK_MIN
/**
 * 1. 1. 2027 22:43 (Michal, po prepočte štatistík): prísna kontrola – už od 1. vzájomného zápasu a zvlášť aj na rovnakom
 * ihrisku – platí LEN pri handicape na rohy. Ostatné stávky ako predtým: od 5 vzájomných, bez ihriska, góly a handicap
 * gólov bez kontroly. Návrat ku všetkým: STRICT_H2H_ALL = true.
 */
const STRICT_H2H_ALL = false;
const H2H_CHECK_MIN = 1;
type CornerPair = { h: number; a: number };
function cornerPairs(list: H2HStats[] | undefined | null, venue: boolean): CornerPair[] {
  return (list ?? [])
    .filter((x) => (venue ? x.sameVenue : !x.venueOnly) && typeof x.homeCorners === "number" && typeof x.awayCorners === "number")
    .slice(0, 5)
    .map((x) => ({ h: x.homeCorners as number, a: x.awayCorners as number }));
}
/** Góly vo vzájomných zápasoch (1. 1. 2027, Michal: kontrola pre všetky stávky) – z pohľadu dnešného domáceho tímu. */
const H2H_GOAL_CHECK: Record<string, (g: { h: number; a: number; first: number | null }) => number | null> = {
  "Góly": (g) => g.h + g.a,
  "Góly domácich": (g) => g.h,
  "Góly hostí": (g) => g.a,
  "Góly každého tímu": (g) => Math.min(g.h, g.a),
  "Góly v 1. polčase": (g) => g.first,
  "Góly v 2. polčase": (g) => (g.first == null ? null : g.h + g.a - g.first),
};
const HCP_GOALS = "Handicap";
export interface H2HCheckContext {
  homeTeam?: string;
  homeTeamId?: number;
  /** Vzájomné zápasy (góly) – len odohrané pred týmto zápasom. */
  matches?: HeadToHeadMatch[];
}

/**
 * Kontrola vzájomných zápasov pre jeden tip (zdieľaná modelom aj serverom pri ukladaní – 23. 11. 2026, Michal:
 * tip Bröndby – Midtjylland uložený z tabuľky hraníc obišiel kontrolu). Vráti text dôvodu, ak by tip vo väčšine
 * vzájomných zápasov neprešiel; inak undefined.
 */
export function h2hAgainstFor(market: string, selection: string, h2hStats: H2HStats[] | undefined | null, ctx?: H2HCheckContext): string | undefined {
  const strict = STRICT_H2H_ALL || market === HCP_CORNERS;
  if (!strict && !H2H_CHECK[market]) return undefined;
  const reasons: string[] = [];
  // 1. 1. 2027 22:25 (Michal: „hlavne vzájomné zápasy hrané doma a vonku“): pri prísnej kontrole dve skupiny –
  // posledných 5 vzájomných a posledných 5 na rovnakom ihrisku. Stačí, že tip vo väčšine nesedí v jednej z nich.
  for (const venue of strict ? [false, true] : [false]) {
    const r = h2hGroup(market, selection, h2hStats, ctx, venue);
    // Žiadny vzájomný zápas so štatistikou → rozhoduje model (19. 11. 2026, Michal).
    if (!r || r.lost.length < (strict ? H2H_CHECK_MIN : H2H_MIN)) continue;
    const lost = r.lost.filter(Boolean).length;
    if (lost * 2 > r.lost.length) reasons.push(`${venue ? "na rovnakom ihrisku" : "vo vzájomných zápasoch"} by tip neprešiel ${lost}× z ${r.lost.length} (${r.shown.join(", ")})`);
  }
  return reasons.length ? reasons.join("; ") : undefined;
}
/** Jedna skupina vzájomných zápasov: pri každom, či by tip prehral (presne na hranici = neprehral). null = trh sa nedá overiť. */
function h2hGroup(market: string, selection: string, h2hStats: H2HStats[] | undefined | null, ctx: H2HCheckContext | undefined, venue: boolean): { lost: boolean[]; shown: string[] } | null {
  const goals = () => [...(ctx?.matches ?? [])]
    .filter((m) => m.homeGoals !== null && m.awayGoals !== null && (!venue || m.homeTeamId === ctx?.homeTeamId))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5)
    .map((m) => {
      const same = m.homeTeamId === ctx?.homeTeamId;
      return { h: (same ? m.homeGoals : m.awayGoals) as number, a: (same ? m.awayGoals : m.homeGoals) as number, first: m.firstHalfGoals ?? null };
    });
  if (market === HCP_CORNERS || market === HCP_GOALS) {
    const m = /^(.*) ([+−-])(\d+(?:[.,]\d+)?)$/.exec(selection);
    if (!m || !ctx?.homeTeam) return null;
    const isHome = m[1] === ctx.homeTeam, hcp = (m[2] === "+" ? 1 : -1) * Number(m[3].replace(",", "."));
    const rows: CornerPair[] = market === HCP_GOALS ? goals() : cornerPairs(h2hStats, venue);
    return { lost: rows.map((x) => (isHome ? x.h - x.a : x.a - x.h) + hcp < 0), shown: rows.map((x, i) => `${i ? "" : market === HCP_GOALS ? "góly " : "rohy "}${x.h}:${x.a}`) };
  }
  const m = /^(Over|Under)\s+([\d.]+)/.exec(selection), get = H2H_CHECK[market], getGoals = H2H_GOAL_CHECK[market];
  if (!m || (!get && !getGoals)) return null;
  const line = Number(m[2]);
  const vals = (getGoals ? goals().map(getGoals) : (h2hStats ?? []).filter((x) => (venue ? x.sameVenue : !x.venueOnly)).map(get))
    .filter((v): v is number => typeof v === "number" && isFinite(v));
  return { lost: vals.map((v) => (m[1] === "Over" ? v < line : v > line)), shown: vals.map(String) };
}
export const H2H_CHECK_MARKETS = [...Object.keys(H2H_CHECK), ...(STRICT_H2H_ALL ? [...Object.keys(H2H_GOAL_CHECK), HCP_GOALS] : []), HCP_CORNERS];
function h2hWeight(n: number): number {
  return n >= 5 ? 0.25 : n === 4 ? 0.2 : n === 3 ? 0.15 : 0;
}
function recencyAverage(values: (number | null)[], minN: number = H2H_MIN): { avg: number; n: number } | null {
  let sum = 0, wsum = 0, n = 0;
  values.forEach((v, i) => {
    if (v === null || v === undefined || !isFinite(v)) return;
    const w = Math.pow(0.85, i);
    sum += v * w; wsum += w; n++;
  });
  return n >= minN ? { avg: sum / wsum, n } : null;
}
interface H2HGoals { n: number; weight: number; home: number; away: number; total: number }
/** Vzájomné zápasy sa berú za posledné 3 roky (18. 11. 2026, Michal; predtým od 21. 10. 5 rokov) – staršie už pre dnešné tímy veľa nehovoria. */
export const H2H_YEARS = 3;
function h2hRecent(h2h: HeadToHeadMatch[]): HeadToHeadMatch[] {
  const since = Date.now() - H2H_YEARS * 365 * 24 * 60 * 60 * 1000;
  return h2h
    .filter((m) => m.homeGoals !== null && m.awayGoals !== null && new Date(m.date).getTime() >= since)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);
}
function h2hGoals(h2h: HeadToHeadMatch[], homeTeamId: number, minN: number = H2H_MIN): H2HGoals | null {
  const recent = h2hRecent(h2h)
  ;
  const home = recencyAverage(recent.map((m) => (m.homeTeamId === homeTeamId ? m.homeGoals : m.awayGoals)), minN);
  const away = recencyAverage(recent.map((m) => (m.homeTeamId === homeTeamId ? m.awayGoals : m.homeGoals)), minN);
  if (!home || !away) return null;
  return { n: home.n, weight: h2hWeight(home.n), home: home.avg, away: away.avg, total: home.avg + away.avg };
}
const fmt1 = (n: number) => n.toFixed(1).replace(".", ",");

/**
 * Rozdiel (v percentuálnych bodoch) medzi modelom a stávkovkami, od ktorého sa tip
 * pri málo dátach vyradí. Čím viac vzájomných zápasov model započítal, tým lepšie
 * pozná vzťah tímov a tým väčší rozdiel toleruje: bez nich 15, 3 – 4 zápasy 20, 5+ 25.
 */
/** Kategória tipu -> štatistika vzájomných zápasov, ktorú pre ňu model používa. */
const H2H_STAT_KEY: Record<string, keyof H2HStats> = {
  rohy: "corners",
  karty: "cards",
  strely: "shotsOnGoal",
  strely_celkom: "totalShots",
  fauly: "fouls",
  ofsajdy: "offsides",
  drzanie_lopty: "homePossession",
};
// 22. 10. 2026 (Michalovo rozhodnutie): zmiernené o 5 bodov (predtým 15 / 20 / 25) – tiché
// sledovanie: tipy vyradené pre rozpor vyšli 38 z 51 (75 %, stávkovky čakali 63 %, +7,1 j.).
function marketConflictLimit(h2hMatchesUsed: number): number {
  return h2hMatchesUsed >= 5 ? 30 : h2hMatchesUsed >= 3 ? 25 : 20;
}

/**
 * Držanie lopty sa ponúka len v týchto ligách (26. 10. 2026, Michalovo rozhodnutie):
 * Premier League (39), Bundesliga (78), La Liga (140), Serie A (135). Inde sa tipy
 * na držanie lopty nepočítajú (predtým len bez Ligy majstrov a Európskej ligy).
 */
export const POSSESSION_LEAGUE_IDS = [39, 78, 140, 135];

/**
 * Fauly (9. 11. 2026, Michalovo rozhodnutie): tipy na fauly (zápas aj tím) sa odporúčajú len v najvyšších
 * súťažiach – Premier League (39), La Liga (140), Serie A (135), Bundesliga (78), Ligue 1 (61) a Liga majstrov (2).
 * V ostatných ligách ostávajú fauly len v analýze (ručne sa dajú uložiť) a v „Všetky trhy“ na mesačnú kontrolu.
 */
/** 20. 11. 2026 (Michal): fauly a držanie lopty klientom neodporúčať. Návrat: false. */
/** 22. 11. 2026 (Michal): strely na bránu (zápas, tím) a karty v polčasoch zrušené. */
export const REMOVED_1122 = false; // 22. 11. 2026 18:45 (Michal): späť – strely a karty v polčasoch znova (všetky trhy naostro)
export const FOUL_POSS_TRACK_ONLY = false; // 20. 11. 2026 0:05 nahradené kompromisom (BOOKLINE v server.ts)
/** 21. 11. 2026 (Michal): fauly domácich / hostí len Premier League a Bundesliga. */
/** 21. 11. 2026 (Michal): zo zápasu najviac 1 tip (najväčšia dôvera). */
export const ONE_TIP_PER_MATCH = false; // 22. 11. 2026 16:18 (Michal): späť – zo zápasu viac tipov, z každého druhu najviac 1
export const TEAM_FOUL_LEAGUE_IDS = [39, 140, 135, 78, 61]; // 15. 12. 2026 (Michal): fauly tímov klientom v top 5 ligách (predtým len PL a BL)
/** Top 5 líg + Liga majstrov – handicap rohov. */
export const FOUL_LEAGUE_IDS = [39, 140, 135, 78, 61, 2];
/** 24. 11. 2026 (Michal): fauly len v top 5 ligách – Liga majstrov vyradená. */
export const FOULS_ONLY_LEAGUE_IDS = [39, 140, 135, 78, 61]; // 9. 12. 2026 (Michal): Liga majstrov aj Európska liga BEZ faulov (CUP_FOUL_LEAGUE_IDS) // 24. 11. 2026 19:30 (Michal): Liga majstrov späť – fauly zo vzájomných zápasov / 5 zápasov v súťaži
/** 9. 12. 2026 (Michal): tipy na fauly z Ligy majstrov (2) a Európskej ligy (3) klientom nejdú a do štatistík sa nerátajú. */
export const CUP_FOUL_LEAGUE_IDS = [2, 3];
const STAT_GAMES_FOR_FOULS = 5;
export const isFoulMarketName = (market: string): boolean => market === "Fauly" || market.startsWith("Fauly ");
const isFoulMarket = (market: string): boolean => market === "Fauly" || market.startsWith("Fauly ");

export function predictMatch(
  fixture: Fixture,
  homeStats: TeamStatistics,
  awayStats: TeamStatistics,
  h2h: HeadToHeadMatch[],
  leagueAvg: LeagueAverages,
  weights: PredictionWeights = DEFAULT_WEIGHTS,
  homePriorsResult?: TeamGoalPriorsResult | null,
  awayPriorsResult?: TeamGoalPriorsResult | null,
  homeCornersAvg?: number | null,
  awayCornersAvg?: number | null,
  homePlayers?: RawPlayerStat[],
  awayPlayers?: RawPlayerStat[],
  homeLineupIds?: number[] | null,
  awayLineupIds?: number[] | null,
  extraStatsAvg?: {
    homeShotsOnGoal?: number | null;
    awayShotsOnGoal?: number | null;
    /** Všetky strely tímu (aj mimo bránky). */
    homeTotalShots?: number | null;
    awayTotalShots?: number | null;
    homeFouls?: number | null;
    awayFouls?: number | null;
    homeOffsides?: number | null;
    awayOffsides?: number | null;
    homePossession?: number | null;
    awayPossession?: number | null;
    homeCards?: number | null;
    awayCards?: number | null;
    /** 24. 11. 2026: menší z počtov posledných zápasov oboch tímov v tejto súťaži (undefined = neznáme, napr. spätný test). */
    foulsLeagueGames?: number;
  },
  marketOdds?: MarketOdds[],
  h2hStats?: H2HStats[],
  recentGoals?: { home?: RecentGoals | null; away?: RecentGoals | null },
  /** true = pôvodný model (bez formy z gólov a bez kalibrácie trhov) – len pre spätný test. */
  legacy: boolean = false,
  /** Hráči, ktorí v zápase chýbajú (zranenia, tresty). */
  missingPlayers?: MissingPlayer[],
  /**
   * Pri pohárových súťažiach (Liga majstrov): menší z počtov zápasov oboch tímov
   * v tejto sezóne vo VŠETKÝCH súťažiach. Pravidlo „aspoň 3 zápasy" sa potom
   * posudzuje podľa neho, nie podľa 1 – 2 zápasov v skupine/ligovej fáze.
   */
  seasonGamesAnyCompetition?: number | null,
  /** Vplyv rozhodcu na fauly a karty (null = rozhodca neznámy alebo málo dát). */
  referee?: RefereeProfile | null,
  /** Potvrdená zostava so základnou jedenástkou (ak je už zverejnená). */
  lineup?: LineupInfo | null,
  /** Nový model (xG, únava) – bez neho súčasný model. */
  variant?: ModelVariant | null,
  /** Vypnuté trhy a oprava percent podľa ostrých výsledkov. */
  adjust?: MarketAdjustments | null
): PredictionResult {
  // Nový model – neistota priemeru (25. 10. 2026): priemer z posledných 10 zápasov nie je presný,
  // preto sa rozptyl štatistík zväčší o 1/10 (menej zápasov = opatrnejšie percentá).
  const VR = variant ? scaleVarRatio(VAR_RATIO, 1 + 1 / STAT_WINDOW_GAMES) : VAR_RATIO;
  // Nový model – únava: menej rohov a striel unaveného tímu (zvyšok nižšie pri góloch).
  const tiredHome = fatigueFactor(variant?.rest?.home);
  const tiredAway = fatigueFactor(variant?.rest?.away);
  if (variant && (tiredHome < 1 || tiredAway < 1)) {
    if (homeCornersAvg != null) homeCornersAvg *= tiredHome;
    if (awayCornersAvg != null) awayCornersAvg *= tiredAway;
    if (extraStatsAvg) {
      extraStatsAvg = { ...extraStatsAvg };
      if (extraStatsAvg.homeShotsOnGoal != null) extraStatsAvg.homeShotsOnGoal *= tiredHome;
      if (extraStatsAvg.awayShotsOnGoal != null) extraStatsAvg.awayShotsOnGoal *= tiredAway;
      if (extraStatsAvg.homeTotalShots != null) extraStatsAvg.homeTotalShots *= tiredHome;
      if (extraStatsAvg.awayTotalShots != null) extraStatsAvg.awayTotalShots *= tiredAway;
    }
  }
  const xg = expectedGoals(homeStats, awayStats, leagueAvg, homePriorsResult, awayPriorsResult);
  // Aktuálna forma podľa gólov: útok tímu v posledných zápasoch oproti sezóne
  // a to, koľko v nich dostáva súper.
  const rh = legacy ? null : recentGoals?.home;
  const ra = legacy ? null : recentGoals?.away;
  const homeAttackForm = formRatio(rh?.goalsFor, homeStats.goals.for.average.total, homeStats.fixtures.played.total, rh?.games ?? 0);
  const homeDefenseForm = formRatio(rh?.goalsAgainst, homeStats.goals.against.average.total, homeStats.fixtures.played.total, rh?.games ?? 0);
  const awayAttackForm = formRatio(ra?.goalsFor, awayStats.goals.for.average.total, awayStats.fixtures.played.total, ra?.games ?? 0);
  const awayDefenseForm = formRatio(ra?.goalsAgainst, awayStats.goals.against.average.total, awayStats.fixtures.played.total, ra?.games ?? 0);
  xg.home = clamp(xg.home * Math.pow(homeAttackForm * awayDefenseForm, FORM_WEIGHT), 0.15, 5);
  xg.away = clamp(xg.away * Math.pow(awayAttackForm * homeDefenseForm, FORM_WEIGHT), 0.15, 5);
  // Nový model – xG: góly sa doplnia o kvalitu šancí (60 % xG + 40 % góly) a únavu.
  if (variant) {
    const vx = variant.xg;
    const r = (x: number | null | undefined) => (x == null || !isFinite(x) ? 1 : x);
    const homeX = vx ? clamp(r(vx.homeFor) * r(vx.awayAgainst), 0.8, 1.25) : 1;
    const awayX = vx ? clamp(r(vx.awayFor) * r(vx.homeAgainst), 0.8, 1.25) : 1;
    xg.home = clamp(xg.home * homeX * tiredHome * (1 + (1 - tiredAway) / 2), 0.15, 5);
    xg.away = clamp(xg.away * awayX * tiredAway * (1 + (1 - tiredHome) / 2), 0.15, 5);
  }
  // Vzájomné zápasy spresnia očakávané góly (výsledok, góly, oba tímy skórujú…).
  // Zápasy pridané len kvôli rovnakému ihrisku (venueOnly) berie len kontrola a handicap rohov, odhady ostatných trhov ostávajú bez zmeny.
  const h2hAll = h2hStats;
  h2hStats = h2hStats?.filter((x) => !x.venueOnly);
  const h2hMin = h2hMinFor(fixture.league?.id);
  const h2hG = h2hGoals(h2h, fixture.homeTeam.id, h2hMin);
  if (h2hG && h2hG.weight > 0) {
    xg.home = (1 - h2hG.weight) * xg.home + h2hG.weight * h2hG.home;
    xg.away = (1 - h2hG.weight) * xg.away + h2hG.weight * h2hG.away;
  }
  // Chýbajúci hráči (zranenia, tresty): útok tímu oslabí podiel chýbajúcich na
  // góloch a asistenciách, súperovi pridá výpadok obrancov a brankára.
  const absences = legacy ? null : absenceEffects(fixture, homePlayers, awayPlayers, missingPlayers, lineup);
  if (absences) {
    xg.home = clamp(xg.home * absences.home.attack * absences.away.defense, 0.15, 5);
    xg.away = clamp(xg.away * absences.away.attack * absences.home.defense, 0.15, 5);
  }
  // Štatistiky vzájomných zápasov spresnia rohy, karty, strely, fauly, ofsajdy a držanie lopty.
  const h2hStat = (key: keyof H2HStats) => recencyAverage((h2hStats ?? []).filter((x) => !x.old).map((x) => (typeof x[key] === "number" ? (x[key] as number) : null)), h2hMin);
  // 7. 12. 2026 (Michal): fauly a karty zo vzájomných zápasov ako obyčajný priemer (každý zápas rovnakou váhou), nie s väčšou váhou novších.
  const h2hPlain = (key: keyof H2HStats, min = FOULS_H2H_MIN): { avg: number; n: number } | null => {
    const v = (h2hStats ?? []).filter((x) => !x.old).map((x) => x[key]).filter((x): x is number => typeof x === "number" && isFinite(x));
    return v.length >= min ? { avg: v.reduce((a, b) => a + b, 0) / v.length, n: v.length } : null;
  };
  const blendH2H = (expected: number, key: keyof H2HStats): { value: number; h2h: { avg: number; n: number } | null } => {
    const h = h2hStat(key);
    if (!h) return { value: expected, h2h: null };
    const w = h2hWeight(h.n);
    return { value: (1 - w) * expected + w * h.avg, h2h: h };
  };
  const h2hNotes: Record<string, string> = {};
  const poisson = poissonOutcomes(xg.home, xg.away);

  const homeFormScore = formToScore(homeStats.form);
  const awayFormScore = formToScore(awayStats.form);
  const formProbs = formOutcomes(homeFormScore, awayFormScore);

  const h2hResult = headToHeadOutcomes(h2h, fixture.homeTeam.id);

  const finalProbs = combineProbs(poisson.probs, formProbs, h2hResult.probs, weights);

  const sorted = [finalProbs.homeWin, finalProbs.draw, finalProbs.awayWin].slice().sort((a, b) => b - a);
  const confidence = confidenceFromMargin(sorted);

  let outcome: "1" | "X" | "2" = "X";
  let outcomeLabel = "Remíza";
  if (finalProbs.homeWin === sorted[0]) {
    outcome = "1";
    outcomeLabel = `Výhra ${fixture.homeTeam.name}`;
  } else if (finalProbs.awayWin === sorted[0]) {
    outcome = "2";
    outcomeLabel = `Výhra ${fixture.awayTeam.name}`;
  }

  const minGamesPlayed = Math.min(homeStats.fixtures.played.total, awayStats.fixtures.played.total);

  const describeHistory = (
    label: string,
    r?: TeamGoalPriorsResult | null
  ): string =>
    r ? `${label}: ${r.seasonsUsed}/${r.seasonsChecked} minulých sezón` : `${label}: žiadne historické dáta`;

  const sampleSizeWarning =
    minGamesPlayed < 6
      ? `Pozor: v tejto sezóne je odohraných len málo zápasov (min. ${minGamesPlayed}). Použité historické dáta – ${describeHistory(
          fixture.homeTeam.name,
          homePriorsResult
        )}, ${describeHistory(fixture.awayTeam.name, awayPriorsResult)}.`
      : undefined;

  // ---- Rohy (ak sú dáta k dispozícii) ----
  let corners: OverUnderMarket | undefined;
  // 24. 11. 2026 (Michal): rohy v zápase ako fauly – z posledných 5 vzájomných zápasov (aspoň 3), inak z posledných
  // 5 zápasov oboch tímov v tejto súťaži; ak ani tie nie sú, rohy v zápase sa neponúkajú.
  const cornersH2H = h2hStat("corners");
  const cornersFromH2H = !!cornersH2H && cornersH2H.n >= 3;
  const cornersLeagueOk = extraStatsAvg?.foulsLeagueGames === undefined || extraStatsAvg.foulsLeagueGames >= STAT_GAMES_FOR_FOULS;
  if (homeCornersAvg != null && awayCornersAvg != null && (cornersFromH2H || cornersLeagueOk)) {
    const expected = cornersFromH2H ? cornersH2H!.avg : homeCornersAvg + awayCornersAvg;
    h2hNotes.rohy = cornersFromH2H
      ? `Rohy z posledných ${cornersH2H!.n} vzájomných zápasov: v priemere ${fmt1(cornersH2H!.avg)}.`
      : `Vzájomných zápasov so štatistikou je menej ako 3 – rohy z posledných ${STAT_GAMES_FOR_FOULS} zápasov oboch tímov v tejto súťaži.`;
    const { over, under } = overdispersedOverUnder(expected, CORNERS_LINE, VR.corners);
    corners = { expected, line: CORNERS_LINE, over, under };
  }

  // ---- Karty (priemer oboch tímov spolu) ----
  // Prednostne z posledných 10 zápasov (s doplnením z minulej sezóny / iných súťaží).
  // Súhrn sezóny sa použije len pri aspoň 3 odohraných zápasoch oboch tímov – inak
  // (napr. začiatok sezóny) sa tip na karty radšej neponúkne.
  let cards: OverUnderMarket | undefined;
  const baseCards =
    extraStatsAvg?.homeCards != null && extraStatsAvg?.awayCards != null
      ? extraStatsAvg.homeCards + extraStatsAvg.awayCards
      : (homeStats.fixtures.played.total ?? 0) >= 3 && (awayStats.fixtures.played.total ?? 0) >= 3
        ? homeStats.cardsPerGame + awayStats.cardsPerGame
        : null;
  if (baseCards !== null && baseCards > 0) {
    // 7. 12. 2026 (Michal: „nech sa karty aj fauly vyhodnocujú rovnako“): karty ako fauly – obyčajný priemer
    // vzájomných zápasov (stačia 3, najviac 5 za 3 roky); ak sa od priemerov tímov v lige líši o viac ako
    // CARDS_MIX_DIFF, polovica z každého; bez vzájomných zápasov priemery tímov. Rozhodca ostáva.
    const cardsH2H = h2hPlain("cards");
    const cardsMixed = !!cardsH2H && Math.abs(cardsH2H.avg - baseCards) > CARDS_MIX_DIFF;
    const cardsBase = cardsH2H ? (cardsMixed ? (cardsH2H.avg + baseCards) / 2 : cardsH2H.avg) : baseCards;
    const expectedCards = cardsBase * (referee?.cardsFactor ?? 1);
    if (cardsH2H) h2hNotes.karty = `Karty z posledných ${cardsH2H.n} vzájomných zápasov: v priemere ${fmt1(cardsH2H.avg)}.` +
      (cardsMixed ? ` Tímy v lige v priemere ${fmt1(baseCards)} – rozdiel je viac ako ${fmt1(CARDS_MIX_DIFF)}, preto odhad ${fmt1(cardsBase)} (polovica z každého).` : "");
    const cardsOU = overdispersedOverUnder(expectedCards, CARDS_LINE, VR.cards);
    cards = { expected: expectedCards, line: CARDS_LINE, ...cardsOU };
  }

  // ---- Strely na bránu (ak sú dáta k dispozícii) ----
  let shotsOnGoal: OverUnderMarket | undefined;
  if (!REMOVED_1122 && extraStatsAvg?.homeShotsOnGoal != null && extraStatsAvg?.awayShotsOnGoal != null) {
    const b = blendH2H(extraStatsAvg.homeShotsOnGoal + extraStatsAvg.awayShotsOnGoal, "shotsOnGoal");
    const expected = b.value;
    if (b.h2h) h2hNotes.strely = `Vo vzájomných zápasoch (${b.h2h.n}) v priemere ${fmt1(b.h2h.avg)} striel na bránu.`;
    const { over, under } = overdispersedOverUnder(expected, SHOTS_ON_GOAL_LINE, VR.shotsOnGoal);
    shotsOnGoal = { expected, line: SHOTS_ON_GOAL_LINE, over, under };
  }

  // ---- Fauly (ak sú dáta k dispozícii) ----
  // 24. 11. 2026 (Michal): fauly sa počítajú z posledných 5 vzájomných zápasov (aspoň 3). Ak ich nie je dosť,
  // z posledných 5 zápasov oboch tímov v TEJTO súťaži; ak ani tie nie sú, fauly sa neponúkajú.
  // 14. 12. 2026 (Michal): odhad = priemer posledných vzájomných zápasov × rozhodca. Bez FOULS_MATCH_H2H_MIN vzájomných (od 1. 1. 2027 3) sa fauly neponúkajú.
  const foulsH2H = h2hPlain("fouls", FOULS_MATCH_H2H_MIN);
  const foulsFromH2H = !!foulsH2H && foulsH2H.n >= FOULS_MATCH_H2H_MIN;
  const foulsLeagueOk = false && (extraStatsAvg?.foulsLeagueGames === undefined || (extraStatsAvg?.foulsLeagueGames ?? 0) >= STAT_GAMES_FOR_FOULS);
  const foulsTeamH2H = (key: "homeFouls" | "awayFouls") => { const h = h2hPlain(key); return h && h.n >= 3 ? h : null; };
  let fouls: OverUnderMarket | undefined;
  if (extraStatsAvg?.homeFouls != null && extraStatsAvg?.awayFouls != null && (foulsFromH2H || foulsLeagueOk)) {
    const leagueFouls = extraStatsAvg.homeFouls + extraStatsAvg.awayFouls;
    // 7. 12. 2026 (Michal, karta): keď sa priemer vzájomných zápasov líši od priemerov tímov v lige o viac ako
    // FOULS_MIX_DIFF faulu, odhad = 50 % vzájomné + 50 % liga (jeden-dva „tvrdé“ vzájomné zápasy ho nevychýlia).
    const foulsMixed = false && foulsFromH2H && Math.abs(foulsH2H!.avg - leagueFouls) > FOULS_MIX_DIFF; // 14. 12. 2026: bez zmiešania s ligou
    const base = foulsFromH2H ? (foulsMixed ? (foulsH2H!.avg + leagueFouls) / 2 : foulsH2H!.avg) : leagueFouls;
    const expected = base * (referee?.foulsFactor ?? 1);
    h2hNotes.fauly = foulsFromH2H
      ? `Fauly z posledných ${foulsH2H!.n} vzájomných zápasov: v priemere ${fmt1(foulsH2H!.avg)}.` +
        (foulsMixed ? ` Tímy v lige v priemere ${fmt1(leagueFouls)} – rozdiel je viac ako ${FOULS_MIX_DIFF}, preto odhad ${fmt1(base)} (polovica z každého).` : "")
      : `Vzájomných zápasov so štatistikou je menej ako 3 – fauly z posledných ${STAT_GAMES_FOR_FOULS} zápasov oboch tímov v tejto súťaži.`;
    const { over, under } = overdispersedOverUnder(expected, FOULS_LINE, VR.fouls);
    fouls = { expected, line: FOULS_LINE, over, under };
  }

  // ---- Ofsajdy (ak sú dáta k dispozícii) ----
  let offsides: OverUnderMarket | undefined;
  if (extraStatsAvg?.homeOffsides != null && extraStatsAvg?.awayOffsides != null) {
    const b = blendH2H(extraStatsAvg.homeOffsides + extraStatsAvg.awayOffsides, "offsides");
    const expected = b.value;
    if (b.h2h) h2hNotes.ofsajdy = `Vo vzájomných zápasoch (${b.h2h.n}) v priemere ${fmt1(b.h2h.avg)} ofsajdov.`;
    const { over, under } = overdispersedOverUnder(expected, OFFSIDES_LINE, VR.offsides);
    offsides = { expected, line: OFFSIDES_LINE, over, under };
  }

  // ---- Vysvetlenia ("prečo tento tip") pre jednotlivé skupiny trhov ----
  const homeFormText = homeStats.form ? `forma: ${homeStats.form} (skóre ${homeFormScore.toFixed(1)})` : "forma zatiaľ neznáma (odohraných 0 zápasov, použitý priemerný odhad)";
  const awayFormText = awayStats.form ? `forma: ${awayStats.form} (skóre ${awayFormScore.toFixed(1)})` : "forma zatiaľ neznáma (odohraných 0 zápasov, použitý priemerný odhad)";

  const recentLine = (name: string, r?: RecentGoals | null) =>
    r && r.games >= FORM_MIN_GAMES && r.goalsFor != null && r.goalsAgainst != null
      ? `${name} ${fmt1(r.goalsFor)}:${fmt1(r.goalsAgainst)}`
      : null;
  const recentParts = [recentLine(fixture.homeTeam.name, rh), recentLine(fixture.awayTeam.name, ra)].filter(Boolean);
  const recentGoalsText =
    (recentParts.length ? ` Góly v posledných zápasoch (priemer, dané:dostané): ${recentParts.join(", ")}.` : "") +
    (absences?.text ? ` ${absences.text}` : "");

  const resultExplanation = `${fixture.homeTeam.name} ${homeFormText}, ${
    fixture.awayTeam.name
  } ${awayFormText}. Posledných ${h2hResult.homeWins + h2hResult.draws + h2hResult.awayWins} vzájomných zápasov: ${
    h2hResult.homeWins
  }-${h2hResult.draws}-${h2hResult.awayWins} (výhry domácich – remízy – výhry hostí). Očakávané góly ${xg.home.toFixed(
    1
  )}:${xg.away.toFixed(1)}.${recentGoalsText}`;

  const golyExplanation = `Očakávaný súčet gólov v zápase je ${(xg.home + xg.away).toFixed(1)} (${
    fixture.homeTeam.name
  } ${xg.home.toFixed(1)}, ${fixture.awayTeam.name} ${xg.away.toFixed(1)}).${absences?.text ? ` ${absences.text}` : ""}`;

  const bttsExplanation = `Očakávané góly: ${fixture.homeTeam.name} ${xg.home.toFixed(1)}, ${
    fixture.awayTeam.name
  } ${xg.away.toFixed(1)} – oba tímy majú reálnu šancu skórovať.`;

  // Rozhodca (17. 10. 2026): pri faulov a kartách krátka poznámka, o koľko ich posunul.
  const refereeNote = (kind: "fouls" | "cards"): string => {
    if (!referee) return "";
    const f = kind === "fouls" ? referee.foulsFactor : referee.cardsFactor;
    const pct = Math.round((f - 1) * 100);
    const eff = pct === 0 ? "bez úpravy" : `${pct > 0 ? "+" : "−"}${Math.abs(pct)} %`;
    const avg = kind === "fouls" ? referee.avgFouls : referee.avgCards;
    const what = kind === "fouls" ? "faulu" : "žltej karty"; // desatinné číslo -> gen. sg. (23,4 faulu)
    return ` Rozhodca ${referee.name}: v posledných ${referee.games} zápasoch ligy v priemere ${avg != null ? fmt1(avg) : "?"} ${what} (${eff}).`;
  };
  const statExplanation = (expected: number, line: number): string =>
    `Priemer oboch tímov v tejto štatistike za posledné zápasy je ${expected.toFixed(
      1
    )}, oproti hranici ${line} ide o jasný rozdiel.`;


  // Každý kandidát má aj "kategóriu" - tipy z rovnakej kategórie sú si
  // navzájom podobné/prekrývajúce sa (napr. rôzne hranice gólov),
  // takže appka pri výbere viacerých tipov na zápas berie max. 1 z každej
  // kategórie, aby dostal rôznorodý, nie opakujúci sa výber.
  const candidates: MarketPick[] = [];

  // 22. 11. 2026 18:45 (Michal, karta „Pustiť naostro klientom“): klientom tipy z akéhokoľvek trhu, ktorý prejde
  // modelom a stávkovkou – späť výsledok zápasu (1X2) a „oba tímy skórujú“ (kurzy z API, rovnaké pravidlá).
  {
    const hn = fixture.homeTeam.name, an = fixture.awayTeam.name;
    const resNote = `Očakávané góly ${fmt1(xg.home)} : ${fmt1(xg.away)}.`;
    candidates.push({ market: "Výsledok zápasu", selection: `Výhra ${hn}`, probability: Math.round(poisson.probs.homeWin * 10) / 10, category: "vysledok", explanation: `${resNote} Šanca na výhru ${hn}.` });
    candidates.push({ market: "Výsledok zápasu", selection: "Remíza", probability: Math.round(poisson.probs.draw * 10) / 10, category: "vysledok", explanation: `${resNote} Šanca na remízu.` });
    candidates.push({ market: "Výsledok zápasu", selection: `Výhra ${an}`, probability: Math.round(poisson.probs.awayWin * 10) / 10, category: "vysledok", explanation: `${resNote} Šanca na výhru ${an}.` });
    // 23. 11. 2026 19:30 (Michal): „oba tímy skórujú“ odstránené z TipRadaru (klientom ani v Tipoch dňa). Ostáva len v tichom sledovaní „Všetky trhy“ a v TIPREXE (goalMarketsTrackOnly).
    // candidates.push({ market: "Oba tímy skórujú", selection: "Áno", probability: Math.round(poisson.bttsYes * 10) / 10, category: "btts", explanation: bttsExplanation });
    // candidates.push({ market: "Oba tímy skórujú", selection: "Nie", probability: Math.round(poisson.bttsNo * 10) / 10, category: "btts", explanation: `${resNote} Aspoň jeden tím podľa modelu neskóruje.` });
  }

  // Nad/pod: pri každom trhu všetky hranice, ktoré stávkovky ponúkajú (bez kurzov
  // predvolené hranice). Pri každej hranici ide do úvahy strana, ktorú model vidí ako
  // pravdepodobnejšiu; z jednej kategórie sa nakoniec vyberie hranica s najväčšou hodnotou.
  const hasOdds = !!marketOdds && marketOdds.length > 0;
  const linesFor = (market: string, mean?: number): number[] => {
    // Fauly (8. 11. 2026, Michal): API-Football kurzy na fauly nemá, takže pri zápase s kurzami model fauly
    // vôbec nepočítal. Hranice sa teraz určia podľa očakávaných faulov v TOMTO zápase (priemery tímov v ich
    // lige, súper aj rozhodca). Kurz sa zadáva ručne.
    // 7. 12. 2026 (Michal, tip „Fiorentina – Cagliari, Fauly: Pod 36,5“): predtým ±4 (tím ±3) fauly okolo odhadu –
    // model potom vyberal nezmyselne vzdialené hranice (takmer istý tip, ktorý stávkovky s normálnym kurzom
    // neponúkajú). Teraz len hranice x,5 najviac FOUL_LINE_SPAN faulu od odhadu (napr. odhad 33 → 30,5 – 35,5).
    if (FOUL_MARKETS.includes(market) && !FOUL_AUTO_LINES) return [];
    if (FOUL_MARKETS.includes(market) && mean != null && isFinite(mean) && mean > 0) {
      const out: number[] = [];
      for (let line = Math.floor(mean - FOUL_LINE_SPAN) + 0.5; line <= mean + FOUL_LINE_SPAN; line++) {
        if (line > 0 && Math.abs(line - mean) <= FOUL_LINE_SPAN) out.push(line);
      }
      return out;
    }
    // Keď stávkovky k zápasu kurzy majú, počítame LEN hranice, ktoré ponúkajú
    // (17. 10. 2026) – pevné hranice nižšie sú len pre analýzu bez kurzov a spätný test.
    // 29. 12. 2026 (Michal): rohy každého tímu a všetky strely API spravidla nemá – hranice okolo odhadu, kurz zadá Michal.
    if (market === "Strely v zápase" && mean != null && mean > 0) {
      const offered = hasOdds ? offeredLines(marketOdds, market) : [];
      if (offered.length) return offered;
      const out: number[] = [];
      for (let line = Math.max(0.5, Math.floor(mean - TOTAL_SHOTS_LINE_SPAN) + 0.5); line <= mean + TOTAL_SHOTS_LINE_SPAN; line++) out.push(line);
      return out;
    }
    if (hasOdds) {
      const offered = offeredLines(marketOdds, market);
      const span = NO_ODDS_LINE_SPAN[market];
      if (offered.length || !span || mean == null || !(mean > 0)) return offered;
      const out: number[] = [];
      for (let line = Math.max(0.5, Math.floor(mean - span) + 0.5); line <= mean + span; line++) if (Math.abs(line - mean) <= span) out.push(line);
      return out;
    }
    return DEFAULT_LINES[market] ?? [];
  };
  // Model každého trhu nad/pod (priemer a rozptyl) – appka z neho v kalkulačke počíta
  // šancu na hranicu, ktorú Michal zadá zo svojej stávkovky (17. 10. 2026).
  const lineModels: LineModel[] = [];
  // 1. 1. 2027: to isté pre handicapy – kalkulačka predtým pri rohoch nepoznala vzájomné zápasy a dávala inú šancu ako model.
  const hcpModels: NonNullable<PredictionResult["hcpModels"]> = [];
  const addOverUnder = (
    market: string,
    category: string,
    dist: (line: number) => { over: number; under: number },
    explain: (line: number) => string,
    model?: { mean: number; varRatio?: number }
  ) => {
    if (model && isFinite(model.mean)) lineModels.push({ market, category, mean: model.mean, varRatio: model.varRatio ?? 1, calibration: 1 });
    for (const line of linesFor(market, model?.mean)) {
      const { over, under } = dist(line);
      const isOver = over >= under;
      candidates.push({
        market,
        selection: `${isOver ? "Over" : "Under"} ${line}`,
        probability: isOver ? over : under,
        category,
        explanation: explain(line),
      });
    }
  };

  // Nový model (25. 10. 2026): góly z rozdelenia s opravou nízkych skóre (Dixon–Coles)
  // a s neistotou očakávaných gólov podľa počtu odohraných zápasov. Súčasný model: čistý Poisson.
  const gj = variant ? goalsJoint(xg.home, xg.away, minGamesPlayed) : null;
  // Tiché sledovanie ďalších trhov z modelu gólov (16. 11. 2026) – klientom nejdú.
  let trackOnlyCandidates: MarketPick[] = [];
  try {
    trackOnlyCandidates = goalMarketsTrackOnly(
      gj ? gj.grid : poissonGrid(xg.home, xg.away),
      poissonGrid(xg.home * FIRST_HALF_GOAL_SHARE, xg.away * FIRST_HALF_GOAL_SHARE),
      fixture.homeTeam.name,
      fixture.awayTeam.name
    );
  } catch { /* sledovanie nesmie zhodiť analýzu */ }
  const goalsOU = (kind: "total" | "home" | "away", line: number) =>
    gj ? overUnderFromPmf(gj[kind], line) : poissonOverUnder(kind === "total" ? xg.home + xg.away : kind === "home" ? xg.home : xg.away, line);
  addOverUnder("Góly", "goly", (line) => goalsOU("total", line), () => golyExplanation, { mean: xg.home + xg.away });
  // Góly jedného tímu: Poissonovo rozdelenie z očakávaných gólov tímu.
  // Z oboch tímov spolu najviac jeden tip (kategória „goly_timu“).
  addOverUnder("Góly domácich", "goly_timu", (line) => goalsOU("home", line), () =>
    `Očakávané góly ${fixture.homeTeam.name}: ${xg.home.toFixed(1)} (súper ${fixture.awayTeam.name} ${xg.away.toFixed(1)}).${absences?.text ? ` ${absences.text}` : ""}`,
    { mean: xg.home }
  );
  addOverUnder("Góly hostí", "goly_timu", (line) => goalsOU("away", line), () =>
    `Očakávané góly ${fixture.awayTeam.name}: ${xg.away.toFixed(1)} (súper ${fixture.homeTeam.name} ${xg.home.toFixed(1)}).${absences?.text ? ` ${absences.text}` : ""}`,
    { mean: xg.away }
  );

  if (corners) {
    const exp = corners.expected;
    addOverUnder("Rohy", "rohy", (line) => overdispersedOverUnder(exp, line, VR.corners), (line) => statExplanation(exp, line), { mean: exp, varRatio: VR.corners });
  }
  // Nevyrovnané zápasy (18. 11. 2026, Michal – naostro): keď je jeden tím oveľa silnejší, rohy, strely a fauly
  // JEDNÉHO tímu sa od priemerov odchyľujú viac (favorit po vedení prestane tlačiť, outsider sa len bráni).
  // Pri pomere očakávaných gólov nad 1,6 sa preto zväčší rozptyl týchto trhov – model je opatrnejší a tip vypadne skôr.
  const xgRatio = Math.max(xg.home, xg.away) / Math.max(0.15, Math.min(xg.home, xg.away));
  const mismatch = Math.max(0, Math.min(1, (xgRatio - 1.6) / 1.4)); // 0 pri pomere ≤1,6, 1 pri pomere ≥3
  const MM_VAR = 1 + 0.8 * mismatch; // rozptyl až 1,8×
  const mmNote = mismatch > 0 ? ` Nevyrovnaný zápas (očakávané góly ${fmt1(xg.home)} : ${fmt1(xg.away)}) – model počíta s väčším rozptylom.` : "";
  const VRT = { corners: VR.corners * MM_VAR, shotsOnGoal: VR.shotsOnGoal * MM_VAR, fouls: VR.fouls * MM_VAR };
  // Rohy jedného tímu: vlastné rohy tímu zmiešané s tým, koľko rohov dovolí súper.
  if (homeCornersAvg != null && awayCornersAvg != null) {
    const hc = homeCornersAvg, ac = awayCornersAvg;
    addOverUnder("Rohy domácich", "rohy_timu", (line) => overdispersedOverUnder(hc, line, VRT.corners), (line) =>
      `${fixture.homeTeam.name} má v priemere ${fmt1(hc)} rohu na zápas (aj s ohľadom na súpera), hranica ${line}.${mmNote}`,
      { mean: hc, varRatio: VRT.corners }
    );
    addOverUnder("Rohy hostí", "rohy_timu", (line) => overdispersedOverUnder(ac, line, VRT.corners), (line) =>
      `${fixture.awayTeam.name} má v priemere ${fmt1(ac)} rohu na zápas (aj s ohľadom na súpera), hranica ${line}.${mmNote}`,
      { mean: ac, varRatio: VRT.corners }
    );
  }

  // 29. 12. 2026 (Michal): „každý tím dá v zápase viac ako X gólov“ a „každý tím zahrá viac ako X rohov“ – hranicu musia prekonať
  // OBA tímy, preto len strana „nad“ (slovenské stávkovky ponúkajú „každý z tímov …“).
  const addEachTeam = (market: string, category: string, means: [number, number], varRatio: number, joint: (line: number) => number, lines: number[], what: string) => {
    const overByLine: Record<string, number> = {};
    for (let l = 0.5; l <= 9.5; l++) overByLine[String(l)] = Math.round(joint(l) * 1000) / 10;
    lineModels.push({ market, category, mean: means[0], mean2: means[1], varRatio, calibration: 1, overByLine });
    for (const line of lines) {
      candidates.push({
        market,
        selection: `Over ${line}`,
        probability: overByLine[String(line)],
        category,
        explanation: `Očakávané ${what}: ${fixture.homeTeam.name} ${fmt1(means[0])}, ${fixture.awayTeam.name} ${fmt1(means[1])}. Tip vyjde, len keď hranicu ${String(line).replace(".", ",")} prekonajú oba tímy.${mmNote}`,
      });
    }
  };
  {
    const g = gj ? gj.grid : poissonGrid(xg.home, xg.away);
    addEachTeam("Góly každého tímu", "goly_kazdy", [xg.home, xg.away], 1, (line) => {
      let w = 0;
      for (let h = 0; h < g.length; h++) for (let a = 0; a < g[h].length; a++) if (h > line && a > line) w += g[h][a];
      return w;
    }, linesFor("Góly každého tímu"), "góly");
    if (homeCornersAvg != null && awayCornersAvg != null && homeCornersAvg > 0 && awayCornersAvg > 0) {
      const ch = countPmf(homeCornersAvg, VRT.corners), ca = countPmf(awayCornersAvg, VRT.corners);
      addEachTeam("Rohy každého tímu", "rohy_kazdy", [homeCornersAvg, awayCornersAvg], VRT.corners,
        (line) => (overUnderFromPmf(ch, line).over * overUnderFromPmf(ca, line).over) / 10000, EACH_CORNERS_LINES, "rohy");
    }
    // Všetky strely v zápase (aj mimo bránky a zblokované) – iný trh ako „Strely na bránu“.
    if (extraStatsAvg?.homeTotalShots != null && extraStatsAvg?.awayTotalShots != null) {
      const hs = extraStatsAvg.homeTotalShots, as = extraStatsAvg.awayTotalShots;
      const b = blendH2H(hs + as, "totalShots");
      if (b.h2h) h2hNotes.strely_celkom = `Vo vzájomných zápasoch (${b.h2h.n}) v priemere ${fmt1(b.h2h.avg)} striel.`;
      if (b.value > 0) addOverUnder("Strely v zápase", "strely_celkom", (line) => overdispersedOverUnder(b.value, line, VR.totalShots), (line) =>
        `Očakávané všetky strely v zápase (aj mimo bránky): ${fmt1(b.value)} (${fixture.homeTeam.name} ${fmt1(hs)}, ${fixture.awayTeam.name} ${fmt1(as)}), hranica ${String(line).replace(".", ",")}.`,
        { mean: b.value, varRatio: VR.totalShots });
    }
  }

  // Góly v polčasoch (22. 10. 2026): rovnaké očakávané góly, rozdelené na 1. a 2. polčas.
  {
    const total = xg.home + xg.away;
    const g1 = total * FIRST_HALF_GOAL_SHARE, g2 = total * (1 - FIRST_HALF_GOAL_SHARE);
    addOverUnder("Góly v 1. polčase", "goly_1p", (line) => poissonOverUnder(g1, line), (line) =>
      `Očakávané góly v 1. polčase: ${fmt1(g1)} (z ${fmt1(total)} v celom zápase), hranica ${line}.`,
      { mean: g1 }
    );
    addOverUnder("Góly v 2. polčase", "goly_2p", (line) => poissonOverUnder(g2, line), (line) =>
      `Očakávané góly v 2. polčase: ${fmt1(g2)} (z ${fmt1(total)} v celom zápase), hranica ${line}.`,
      { mean: g2 }
    );
  }

  if (cards) {
    const exp = cards.expected;
    // Žlté karty v polčasoch (22. 10. 2026): v 1. polčase ich padá menej (asi 38 %).
    const c1 = exp * FIRST_HALF_CARD_SHARE, c2 = exp * (1 - FIRST_HALF_CARD_SHARE);
    // 22. 11. 2026 (Michal): karty v polčasoch zrušené (ani do sledovaných). Návrat: REMOVED_1122 = false.
    if (!REMOVED_1122) addOverUnder("Karty v 1. polčase", "karty_1p", (line) => overdispersedOverUnder(c1, line, VR.cards), (line) =>
      `Očakávané žlté karty v 1. polčase: ${fmt1(c1)} (z ${fmt1(exp)} v celom zápase), hranica ${line}.${refereeNote("cards")}`,
      { mean: c1, varRatio: VR.cards }
    );
    if (!REMOVED_1122) addOverUnder("Karty v 2. polčase", "karty_2p", (line) => overdispersedOverUnder(c2, line, VR.cards), (line) =>
      `Očakávané žlté karty v 2. polčase: ${fmt1(c2)} (z ${fmt1(exp)} v celom zápase), hranica ${line}.${refereeNote("cards")}`,
      { mean: c2, varRatio: VR.cards }
    );
    addOverUnder("Karty", "karty", (line) => overdispersedOverUnder(exp, line, VR.cards), (line) =>
      `Očakávané žlté karty oboch tímov spolu: ${fmt1(exp)}, hranica ${line}.${refereeNote("cards")}`,
      { mean: exp, varRatio: VR.cards }
    );
  }

  // 22. 11. 2026 (Michal): strely na bránu (zápas aj tím) zrušené – model ich už neponúka ani nesleduje.
  if (shotsOnGoal && !REMOVED_1122) {
    const exp = shotsOnGoal.expected;
    addOverUnder("Strely na bránu", "strely", (line) => overdispersedOverUnder(exp, line, VR.shotsOnGoal), (line) => statExplanation(exp, line), { mean: exp, varRatio: VR.shotsOnGoal });
  }

  // Žlté karty a strely na bránu jedného tímu (17. 10. 2026): vlastný priemer tímu
  // zmiešaný s tým, koľko dovolí súper (ako pri rohoch tímu); karty aj s rozhodcom.
  if (extraStatsAvg?.homeCards != null && extraStatsAvg?.awayCards != null && cards) {
    const rf = referee?.cardsFactor ?? 1;
    // 7. 12. 2026: karty tímu ako fauly tímu – priemer vzájomných (aspoň 3), pri rozdiele nad polovicu CARDS_MIX_DIFF 50/50 s ligou.
    const hkH = h2hPlain("homeCards"), akH = h2hPlain("awayCards");
    const mixC = (h: number, l: number) => (Math.abs(h - l) > CARDS_MIX_DIFF / 2 ? (h + l) / 2 : h);
    const hk = (hkH && akH ? mixC(hkH.avg, extraStatsAvg.homeCards) : extraStatsAvg.homeCards) * rf;
    const ak = (hkH && akH ? mixC(akH.avg, extraStatsAvg.awayCards) : extraStatsAvg.awayCards) * rf;
    addOverUnder("Karty domácich", "karty_timu", (line) => overdispersedOverUnder(hk, line, VR.cards), (line) =>
      `${fixture.homeTeam.name}: očakávané žlté karty ${fmt1(hk)} (aj s ohľadom na súpera), hranica ${line}.${refereeNote("cards")}`,
      { mean: hk, varRatio: VR.cards }
    );
    addOverUnder("Karty hostí", "karty_timu", (line) => overdispersedOverUnder(ak, line, VR.cards), (line) =>
      `${fixture.awayTeam.name}: očakávané žlté karty ${fmt1(ak)} (aj s ohľadom na súpera), hranica ${line}.${refereeNote("cards")}`,
      { mean: ak, varRatio: VR.cards }
    );
  }
  if (!REMOVED_1122 && extraStatsAvg?.homeShotsOnGoal != null && extraStatsAvg?.awayShotsOnGoal != null) {
    const hs = extraStatsAvg.homeShotsOnGoal, as = extraStatsAvg.awayShotsOnGoal;
    addOverUnder("Strely na bránu domácich", "strely_timu", (line) => overdispersedOverUnder(hs, line, VRT.shotsOnGoal), (line) =>
      `${fixture.homeTeam.name} má v priemere ${fmt1(hs)} striel na bránu (aj s ohľadom na súpera), hranica ${line}.${mmNote}`,
      { mean: hs, varRatio: VRT.shotsOnGoal }
    );
    addOverUnder("Strely na bránu hostí", "strely_timu", (line) => overdispersedOverUnder(as, line, VRT.shotsOnGoal), (line) =>
      `${fixture.awayTeam.name} má v priemere ${fmt1(as)} striel na bránu (aj s ohľadom na súpera), hranica ${line}.${mmNote}`,
      { mean: as, varRatio: VRT.shotsOnGoal }
    );
  }

  if (fouls) {
    const exp = fouls.expected;
    addOverUnder("Fauly", "fauly", (line) => overdispersedOverUnder(exp, line, VR.fouls), (line) => statExplanation(exp, line) + refereeNote("fouls"), { mean: exp, varRatio: VR.fouls });
    // Fauly jedného tímu (22. 10. 2026): vlastný priemer zmiešaný s tým, koľko faulov
    // súper vynúti (ako pri rohoch a kartách tímu), aj s vplyvom rozhodcu.
    const rf = referee?.foulsFactor ?? 1;
    // 24. 11. 2026: fauly tímu tiež zo vzájomných zápasov (aspoň 3), inak z posledných zápasov v súťaži.
    const hfH = foulsTeamH2H("homeFouls"), afH = foulsTeamH2H("awayFouls");
    // 7. 12. 2026: rovnaké zmiešanie 50/50 aj pri fauloch tímu (rozdiel nad polovicu FOULS_MIX_DIFF na tím).
    const mixT = (h: number, l: number) => (Math.abs(h - l) > FOULS_MIX_DIFF / 2 ? (h + l) / 2 : h);
    const hf = (hfH && afH ? mixT(hfH.avg, extraStatsAvg!.homeFouls!) : extraStatsAvg!.homeFouls!) * rf, af = (hfH && afH ? mixT(afH.avg, extraStatsAvg!.awayFouls!) : extraStatsAvg!.awayFouls!) * rf;
    addOverUnder("Fauly domácich", "fauly_timu", (line) => overdispersedOverUnder(hf, line, VRT.fouls), (line) =>
      `${fixture.homeTeam.name}: očakávané fauly ${fmt1(hf)} (aj s ohľadom na súpera), hranica ${line}.${refereeNote("fouls")}${mmNote}`,
      { mean: hf, varRatio: VRT.fouls }
    );
    addOverUnder("Fauly hostí", "fauly_timu", (line) => overdispersedOverUnder(af, line, VRT.fouls), (line) =>
      `${fixture.awayTeam.name}: očakávané fauly ${fmt1(af)} (aj s ohľadom na súpera), hranica ${line}.${refereeNote("fouls")}${mmNote}`,
      { mean: af, varRatio: VRT.fouls }
    );
  }

  // Ázijský handicap (18. 11. 2026, Michal – naostro): góly, rohy, karty a strely na bránu. Šanca z rozdelenia
  // počtu pre každý tím (góly z mriežky výsledkov). Len polovičné hranice (bez vrátených stávok); pri zápase
  // s kurzami len hranice, ktoré stávkovky ponúkajú. Typ „hcp“ – zo zápasu najviac 1 tip na handicap.
  try {
    const addHcp = (market: string, category: string, joint: (homeLine: number) => number, note: string) => {
      // 13. 12. 2026 (Michal): handicapy ±0,5 slovenské stávkovky nemajú – v TipRadare („Handicap…“) od ±1,0.
      const sk = market.startsWith("Handicap");
      const lines = (hasOdds ? offeredHcpLines(marketOdds, market) : HCP_DEFAULT_LINES[market] ?? []).filter((l) => !(sk && Math.abs(l) === 0.5))
        // 14. 12. 2026 (Michal): v TipRadare len hranice 1,0 · 1,5 · 2,0 · 2,5 · 3,0 … – žiadne štvrťové (1,25, 1,75).
        .filter((l) => !sk || Math.abs(Math.abs(l) % 1 - 0.5) < 1e-9);
      // 13. 12. 2026 (Michal: Tipsport −1.0 / +1.0, −2.0 / +2.0 …): aj celé hranice – presne na hranici sa vklad vracia,
      // šanca = výhra / (výhra + prehra), teda bez vrátených (hodnota tipu sedí s kurzom).
      if (sk) {
        const whole = (hasOdds ? offeredHcpWholeLines(marketOdds, HCP_KIND[market] ?? "goals") : HCP_WHOLE_DEFAULT[market] ?? []).filter((l) => Math.abs(l) >= 1 && Number.isInteger(l));
        for (const homeLine of whole) {
          const pW = joint(homeLine), pP = joint(homeLine + 0.5) - pW, pL = 1 - pW - pP;
          if (!isFinite(pW) || !isFinite(pP) || !(pW + pL > 0)) continue;
          const pHome = pW / (pW + pL);
          const homeSide = pHome >= 0.5;
          const line = homeSide ? homeLine : -homeLine;
          const tm = homeSide ? fixture.homeTeam.name : fixture.awayTeam.name;
          candidates.push({
            market,
            selection: `${tm} ${fmtHcp(line)}`,
            probability: Math.round((homeSide ? pHome : 1 - pHome) * 1000) / 10,
            category,
            explanation: `${note} Handicap ${tm} ${fmtHcp(line)}: tím musí po pripočítaní hranice skončiť lepšie než súper; presne na hranici sa vklad vracia (šanca bez vrátených, vrátenie ${Math.round(pP * 100)} %).${mmNote}`,
          });
        }
      }
      for (const homeLine of lines) {
        const pHome = joint(homeLine);
        if (!isFinite(pHome)) continue;
        const homeSide = pHome >= 0.5;
        const line = homeSide ? homeLine : -homeLine;
        candidates.push({
          market,
          selection: `${homeSide ? fixture.homeTeam.name : fixture.awayTeam.name} ${fmtHcp(line)}`,
          probability: Math.round((homeSide ? pHome : 1 - pHome) * 1000) / 10,
          category,
          explanation: `${note} Handicap ${homeSide ? fixture.homeTeam.name : fixture.awayTeam.name} ${fmtHcp(line)}: tím musí po pripočítaní hranice skončiť lepšie než súper.${mmNote}`,
        });
      }
    };
    const grid = gj ? gj.grid : poissonGrid(xg.home, xg.away);
    const gridSum = (f: (d: number) => boolean) => {
      let w = 0;
      for (let h = 0; h < grid.length; h++) for (let a = 0; a < grid[h].length; a++) if (f(h - a)) w += grid[h][a];
      return w;
    };
    // 21. 11. 2026 (Michal): handicap gólov s hranicami ,5 – napr. Barcelona −1,5 = musí vyhrať aspoň o 2 góly,
    // +1,5 = nesmie prehrať o 2 a viac. Bez remízy na handicap; kurzy z ázijského handicapu (pri ,5 je to to isté).
    const goalNote = `Očakávané góly ${fmt1(xg.home)} : ${fmt1(xg.away)}.`;
    // 22. 11. 2026 17:26 (Michal): handicap gólov (na zápas) odstránený – ostáva len handicap rohov. Návrat: odkomentovať.
    hcpModels.push({ market: "Handicap", category: "hcp_goly", home: xg.home, away: xg.away, varRatio: 1, calibration: 1 });
    addHcp("Handicap", "hcp_goly", (L) => gridSum((d) => d + L > 0), goalNote); // 22. 11. 18:45: späť (všetky trhy naostro)
    // Ázijský handicap gólov ostáva len v tichom sledovaní (goalMarketsTrackOnly) – z neho ho berie aj TIPREX.
    const team = (hMarket: string, aMarket: string) => {
      const hm = lineModels.find((m) => m.market === hMarket), am = lineModels.find((m) => m.market === aMarket);
      return hm && am && hm.mean > 0 && am.mean > 0 ? { hm, am } : null;
    };
    const teamJoint = (hm: LineModel, am: LineModel) => {
      const ph = countPmf(hm.mean, hm.varRatio), pa = countPmf(am.mean, am.varRatio);
      return (L: number) => {
        let w = 0;
        for (let h = 0; h < ph.length; h++) for (let a = 0; a < pa.length; a++) if (h - a + L > 0) w += ph[h] * pa[a];
        return w;
      };
    };
    // 21. 11. 2026 (Michal): rohy a „kto viac faulov“ – posledných 5 vzájomných zápasov so štatistikou (ak ich je menej,
    // koľko ich je, ale aspoň 3), k tomu posledných 5 zápasov tímov v súťaži (odhad modelu); polovica a polovica.
    // Pri menej ako 3 vzájomných len posledných 5 zápasov. Handicap kariet a striel zrušený (Michal 21. 11.).
    const h2hBlendTeam = (t: { hm: LineModel; am: LineModel }, hk: keyof H2HStats, ak: keyof H2HStats, wH2H = 0.5) => {
      const v = (h2hStats ?? [])
        .filter((x) => typeof x[hk] === "number" && typeof x[ak] === "number")
        .slice(0, 5);
      if (v.length < 3) return { hm: t.hm, am: t.am, n: 0, h: 0, a: 0, w: 0 };
      const h = v.reduce((s2, x) => s2 + (x[hk] as number), 0) / v.length, a = v.reduce((s2, x) => s2 + (x[ak] as number), 0) / v.length;
      return { hm: { ...t.hm, mean: (1 - wH2H) * t.hm.mean + wH2H * h }, am: { ...t.am, mean: (1 - wH2H) * t.am.mean + wH2H * a }, n: v.length, h, a, w: wH2H };
    };
    const h2hTxt = (b: { n: number; h: number; a: number; w?: number }, what: string) =>
      b.n ? ` Vo vzájomných zápasoch (${b.n}) ${what} ${fmt1(b.h)} : ${fmt1(b.a)} – ${b.w && b.w > 0.5 ? `váha ${Math.round(b.w * 100)} % vzájomné, zvyšok posledných 5 zápasov` : "započítané napoly s posledných 5 zápasmi"}.` : " Vzájomných zápasov so štatistikou je menej ako 3 – len posledných 5 zápasov.";
    // 1. 1. 2027 (Michal): vzájomná polovica odhadu = napoly posledných 5 vzájomných a napoly posledných 5 na rovnakom
    // ihrisku (ak sú aspoň 3 so štatistikou rohov; inak len všetky vzájomné).
    const avgPair = (v: CornerPair[]): CornerPair => ({ h: v.reduce((s2, x) => s2 + x.h, 0) / v.length, a: v.reduce((s2, x) => s2 + x.a, 0) / v.length });
    const cornersH2HBlend = (t: { hm: LineModel; am: LineModel }) => {
      const all = cornerPairs(h2hAll, false), ven = cornerPairs(h2hAll, true);
      if (all.length < HCP_H2H_MIN) return { ...t, txt: " Vzájomných zápasov so štatistikou je menej ako 3 – len posledných 5 zápasov." };
      const A = avgPair(all), V = ven.length >= HCP_H2H_MIN ? avgPair(ven) : null;
      const h = V ? (A.h + V.h) / 2 : A.h, a = V ? (A.a + V.a) / 2 : A.a;
      return {
        hm: { ...t.hm, mean: (t.hm.mean + h) / 2 }, am: { ...t.am, mean: (t.am.mean + a) / 2 },
        txt: ` Vo vzájomných zápasoch (${all.length}) rohy v priemere ${fmt1(A.h)} : ${fmt1(A.a)}${V ? `, na rovnakom ihrisku (${ven.length}) ${fmt1(V.h)} : ${fmt1(V.a)}` : ""} – započítané napoly s posledných 5 zápasmi.`,
      };
    };
    const tc0 = team("Rohy domácich", "Rohy hostí");
    // 22. 11. 2026 18:09 (Michal): handicap rohov len v najvyšších súťažiach (top 5 líg + Liga majstrov).
    if (tc0 && FOUL_LEAGUE_IDS.includes(Number(fixture.league?.id))) {
      const tc = cornersH2HBlend(tc0);
      hcpModels.push({ market: "Handicap – rohy", category: "hcp_rohy", home: tc.hm.mean, away: tc.am.mean, varRatio: tc.hm.varRatio, calibration: 1 });
      addHcp("Handicap – rohy", "hcp_rohy", teamJoint(tc.hm, tc.am), `Očakávané rohy ${fmt1(tc.hm.mean)} : ${fmt1(tc.am.mean)}.${tc.txt}`);
    }
    // 27. 12. 2026 (Michal): handicap kariet medzi tipmi (top 5 líg + Liga majstrov), šanca z očakávaných kariet oboch tímov.
    // 29. 12. 2026 (Michal): ODSTRÁNENÝ zo stávok. Návrat: HCP_CARDS = true, trh von z NOT_RECOMMENDED_MARKETS a app.js (HCP_BOOK, LATE_HIDDEN_MARKETS).
    const HCP_CARDS = false;
    const tk0 = team("Karty domácich", "Karty hostí");
    if (HCP_CARDS && tk0 && FOUL_LEAGUE_IDS.includes(Number(fixture.league?.id))) {
      // Očakávané karty tímov už vzájomné zápasy (aj rozhodcu) obsahujú, preto sa tu druhýkrát nepriratávajú.
      addHcp("Handicap – karty", "hcp_karty", teamJoint(tk0.hm, tk0.am), `Očakávané žlté karty ${fmt1(tk0.hm.mean)} : ${fmt1(tk0.am.mean)}.${refereeNote("cards")}`);
    }
    // 21. 11. 2026 (Michal): „kto urobí viac faulov v zápase“ – tím s viac faulmi; pri rovnosti tip prehrá.
    // 14. 12. 2026 (Michal): druh stávky „Fauly – kto viac“ ÚPLNE ODSTRÁNENÝ (klientom aj do sledovaných). Návrat: WHO_MORE_FOULS = true.
    const WHO_MORE_FOULS = false;
    const tf0 = WHO_MORE_FOULS ? team("Fauly domácich", "Fauly hostí") : null;
    if (tf0) {
      // 22. 11. 2026 (Michal): „ber to hlavne zo vzájomných zápasov, max 5“ – 80 % vzájomné (3 – 5), 20 % posledných 5 zápasov.
      const tf = h2hBlendTeam(tf0, "homeFouls", "awayFouls", 0.8);
      const j = teamJoint(tf.hm, tf.am);
      const pHome = j(0), pAway = 1 - j(0.5);
      const note = `Očakávané fauly ${fmt1(tf.hm.mean)} : ${fmt1(tf.am.mean)} (pri rovnakom počte tip neprejde).${h2hTxt(tf, "fauly v priemere")}${refereeNote("fouls")}`;
      for (const [name, p] of [[fixture.homeTeam.name, pHome], [fixture.awayTeam.name, pAway]] as const) {
        if (!isFinite(p)) continue;
        candidates.push({ market: "Fauly – kto viac", selection: name, probability: Math.round(p * 1000) / 10, category: "viacfaulov", explanation: `${note} ${name} urobí viac faulov.${mmNote}` });
      }
    }
  } catch (err) {
    console.error("Handicapy – výpočet zlyhal:", err); // handicap nesmie zhodiť analýzu zápasu
  }

  // Očakávané držanie lopty domácich (v %) a rozptyl – appka z nich počíta šancu
  // na hranicu, ktorú zadá Michal zo stávkovky (napr. Arsenal 55,5 % a viac).
  let possessionInfo: { expectedHome: number; sd: number } | null = null;
  // Vyššie držanie lopty - odhad z priemerného držania lopty oboch tímov.
  // Odhad domácich = priemer (ich držanie, 100 - držanie súpera). Skutočné
  // držanie v zápase kolíše okolo odhadu približne o ±8 percentuálnych bodov
  // (smerodajná odchýlka), z toho sa počíta pravdepodobnosť cez normálne rozdelenie.
  // 14. 12. 2026 (Michal: „držanie lopty nastav ako fauly“): odhad = obyčajný priemer aspoň 5 posledných vzájomných
  // zápasov (držanie domácich), bez priemerov z ligy; bez 5 vzájomných sa držanie lopty neponúka.
  // Model hranice nevymýšľa – hranicu a kurzy zadáva Michal zo stávkovky (POSS_AUTO_LINES = false).
  const possH2H = h2hPlain("homePossession", POSS_H2H_MIN);
  if (possH2H) {
    const expectedHome = possH2H.avg;
    h2hNotes.drzanie_lopty = `Vo vzájomných zápasoch (${possH2H.n}) mali domáci loptu v priemere ${possH2H.avg.toFixed(0)} %.`;
    const POSSESSION_SD = 8;
    possessionInfo = { expectedHome, sd: POSSESSION_SD };
    // Od 20. 10. 2026 (Michalovo rozhodnutie) je držanie lopty aj medzi bežnými tipmi.
    // Stávkovky ho cez API neponúkajú, preto model skúša hranice po 5 % (30,5 – 70,5)
    // pre domácich aj hostí a kurz zadá Michal pri uložení tipu (minimálny kurz ukáže appka).
    const possTeams: [string, string, number][] = [
      ["Držanie lopty domácich", fixture.homeTeam.name, expectedHome],
      ["Držanie lopty hostí", fixture.awayTeam.name, 100 - expectedHome],
    ];
    // Len pri zápase, kde jeden tím jasne dominuje (odhad aspoň 58 %), inak by držanie
    // lopty vyšlo takmer pri každom zápase a zaplavilo Tipy dňa.
    // Len Premier League, Bundesliga, La Liga a Serie A (26. 10. 2026, Michalovo rozhodnutie).
    const possOffered = POSSESSION_LEAGUE_IDS.includes(Number(fixture.league?.id));
    const possDominant = possOffered && Math.abs(expectedHome - 50) >= 8;
    // Len favorit zápasu (tím s vyšším očakávaným držaním).
    const possFavorite = possTeams.filter(([, , exp]) => exp > 50);
    for (const [market, team, exp] of POSS_AUTO_LINES && possDominant ? possFavorite : []) {
      for (const line of POSSESSION_FAVORITE_LINES) {
        const over = (1 - normalCdf((line - exp) / POSSESSION_SD)) * 100;
        const isOver = over >= 50;
        candidates.push({
          market,
          selection: `${isOver ? "Over" : "Under"} ${line}`,
          probability: isOver ? over : 100 - over,
          category: "drzanie_lopty",
          explanation: `${team} (favorit držania lopty): očakávané držanie ${exp.toFixed(0)} %, hranica ${String(line).replace(".", ",")} %. Kurz zadajte zo stávkovky.`,
        });
      }
    }
  }

  for (const c of candidates) {
    c.rawProbability = c.probability;
    c.minGamesPlayed = minGamesPlayed;
  }
  if (!legacy) {
    for (const c of candidates) {
      const k = calibrationFactor(c.category, minGamesPlayed, Number(fixture.league?.id));
      if (k < 1) c.probability = 50 + k * (c.probability - 50);
      if (isGoalsUnder(c)) c.probability = 50 + GOALS_UNDER_CALIBRATION * (c.probability - 50);
    }
    for (const m of [...lineModels, ...hcpModels]) m.calibration = Math.min(1, calibrationFactor(m.category, minGamesPlayed, Number(fixture.league?.id)));
    for (const m of lineModels) if (/^goly(_timu|_1p|_2p)?$/.test(m.category)) m.underCalibration = GOALS_UNDER_CALIBRATION;
    for (const m of [...lineModels, ...hcpModels]) {
      const k = adjust?.calibration?.[m.category];
      if (typeof k === "number" && isFinite(k) && k !== 1) m.adjust = k;
    }
  }

  const sortedBets = candidates.sort((a, b) => b.probability - a.probability);

  // Appka odporúča len tipy v pásme MIN_PROBABILITY – MAX_PROBABILITY:
  // - pod 68 % tipy vychádzajú príliš nepravidelne (dlhé série prehier),
  // - nad 80 % má tip v stávkovej kancelárii spravidla príliš nízky kurz
  //   (férový kurz pod 1,33 a po marži bookmakera ešte menej).
  // Ak žiadny tip zápasu nespadá do pásma, zápas ostane BEZ odporúčania -
  // appka radšej nič neodporučí, ako by ponúkla horší tip.
  // Skutočné kurzy stávkoviek: ku každému tipu priradíme kurz (ak ho stávkovky
  // ponúkajú) a očakávanú hodnotu = pravdepodobnosť × kurz. Tip s kurzom,
  // ktorý nedosahuje MIN_EXPECTED_VALUE, nemá hodnotu a do odporúčaní sa
  // nedostane. Tip BEZ dostupného kurzu ostáva (nevieme ho posúdiť) -
  // v appke je pri ňom len odhadovaný kurz.
  if (h2hG && h2hG.weight > 0) {
    const g = `V posledných ${h2hG.n} vzájomných zápasoch padlo v priemere ${fmt1(h2hG.total)} gólu.`;
    h2hNotes.goly = g;
    h2hNotes.btts = g;
    h2hNotes.vysledok = `Vzájomné zápasy (${h2hG.n}) sú započítané do odhadu gólov.`;
  }
  for (const c of candidates) {
    const note = h2hNotes[c.category];
    if (note) c.explanation = (c.explanation ? c.explanation + " " : "") + note;
  }

  const oddsAvailable = !!marketOdds && marketOdds.length > 0;

  // Málo dát v sezóne (napr. reprezentácie na začiatku Ligy národov): odhad
  // modelu zmiešame s odhadom stávkoviek. Stávkovky poznajú silu súperov,
  // ktorú model z malého množstva zápasov nevidí. Váha trhu klesá s počtom
  // odohraných zápasov: 0 zápasov = 50 % model / 50 % trh, 4 zápasy = 90 / 10,
  // od 5 zápasov sa odhad modelu nemení.
  // (minGamesPlayed = menší z počtov odohraných zápasov oboch tímov, vypočítaný vyššie)
  const marketWeight = minGamesPlayed >= MIN_GAMES_FOR_TRUST ? 0 : 0.5 * (1 - minGamesPlayed / MIN_GAMES_FOR_TRUST);

  // Odhad stávkoviek (bez marže) pre každý tip - pre kontrolu rozporu a tichú evidenciu.
  const marketPct = new Map<MarketPick, number>();
  for (const c of candidates) {
    const match = oddsAvailable ? findOdds(marketOdds!, c, fixture.homeTeam.name, fixture.awayTeam.name) : null;
    c.odds = match ? match.odd : null;
    c.oddsBookmakers = match ? match.bookmakers : 0;
    if (match) {
      const pMarket = marketProbability(marketOdds!, c, fixture.homeTeam.name, fixture.awayTeam.name);
      if (pMarket !== null) {
        const modelPct = c.probability;
        marketPct.set(c, pMarket * 100);
        c.blendModel = modelPct;
        c.blendMarket = pMarket * 100;
        // Rozpor so stávkovkami (pri KAŽDOM zápase, nielen pri málo dátach): rozdiel
        // 15+ bodov znamená, že model pravdepodobne nevidí niečo podstatné (zranenie,
        // zostava, sila súpera). Takýto tip sa neodporučí a ide do tichej evidencie.
        // Hranica podľa vzájomných zápasov, ktoré model naozaj použil PRE TENTO trh:
        // pri štatistikách (rohy, karty…) len tie, ku ktorým sú štatistiky k dispozícii.
        const statKey = H2H_STAT_KEY[c.category];
        const h2hUsed = statKey ? h2hStat(statKey)?.n ?? 0 : h2hG ? h2hG.n : 0;
        const conflictLimit = isGoalsUnder(c) ? GOALS_UNDER_CONFLICT_LIMIT : marketConflictLimit(h2hUsed);
        if (Math.abs(modelPct - pMarket * 100) >= conflictLimit) {
          c.marketConflict = `model a stávkovky sa výrazne rozchádzajú (model ${modelPct.toFixed(0)} %, stávkovky ${(pMarket * 100).toFixed(0)} %)`;
          c.modelProbability = modelPct;
          c.marketProbability = pMarket * 100;
        } else if (!isGoalsUnder(c) && Math.abs(modelPct - pMarket * 100) >= conflictLimit - 5) {
          // Prešiel len vďaka zmierneniu filtra (22. 10. 2026) – šedá zóna, od 1. 11. 2026 ide klientom (Michal).
          c.valueWarning = `Rozpor so stávkovkami ${Math.abs(modelPct - pMarket * 100).toFixed(0)} bodov (model ${modelPct.toFixed(0)} %, stávkovky ${(pMarket * 100).toFixed(0)} %) ${SOFT_CONFLICT_TO_CLIENTS}`;
          c.softConflict = true;
          c.conflictModel = modelPct;
          c.conflictLimit = conflictLimit - 5;
        }
        const blendW = legacy ? marketWeight : Math.max(marketWeight, MARKET_BLEND);
        if (!legacy) {
          const strictW = Math.max(marketWeight, STRICT_BLEND);
          c.strictProbability = (1 - strictW) * modelPct + strictW * pMarket * 100;
        }
        if (blendW > 0) {
          c.probability = (1 - blendW) * modelPct + blendW * pMarket * 100;
          const lead = blendW > MARKET_BLEND ? "Málo dát v sezóne – odhad upravený podľa kurzov stávkoviek" : "Šanca spojená so stávkovkami";
          c.explanation =
            (c.explanation ? c.explanation + " " : "") +
            `(${lead}: model ${modelPct.toFixed(0)} %, stávkovky ${(pMarket * 100).toFixed(0)} %.)`;
        }
      }
    }
    // Oprava presnosti trhu podľa ostrých výsledkov (zapne sa sama po 50+ tipoch trhu).
    const k = adjust?.calibration?.[c.category];
    if (typeof k === "number" && isFinite(k) && k !== 1) {
      c.probability = 50 + k * (c.probability - 50);
      if (c.strictProbability != null) c.strictProbability = 50 + k * (c.strictProbability - 50);
      c.marketCalibration = k;
    }
    c.expectedValue = match ? (c.probability / 100) * match.odd : null;
  }
  // Po úprave podľa trhu sa poradie tipov mohlo zmeniť.
  sortedBets.sort((a, b) => b.probability - a.probability);

  // 21. 11. 2026 (Michal): „Fauly – kto viac“ (len sledované) od 60 % – kurz od 1,60 a hodnota rieši min. kurz.
  const inBand = sortedBets.filter(
    (b) => b.probability >= clientMinProb(b.market) && b.probability <= MAX_PROBABILITY // 24. 11. 2026: aj kto viac faulov od 72 %
  );
  // Posúdenie hodnoty podľa skutočného kurzu:
  //  - stávkovky k zápasu zatiaľ nemajú kurzy -> vyradiť (hodnota sa nedá overiť;
  //    odhadovaný kurz z dôvery 68 – 80 % by bol vždy len 1,25 – 1,47),
  //  - pod +5 %: tip nemá hodnotu -> vyradiť,
  //  - kurz pod MIN_ODDS (predvolene 1,55) -> vyradiť,
  //  - nad +25 % a málo odohraných zápasov v sezóne: model stojí na slabých
  //    dátach a rozdiel oproti trhu je takmer iste jeho chyba -> vyradiť,
  //  - nad +25 % a dát je dosť: tiež vyradiť (rozpor s trhom) -> tichá evidencia,
  //  - inak normálny tip. Keď sa kurzy objavia, pri ďalšej analýze tip prejde bežne.
  // Trhy mimo Michalovho zoznamu (6. 10. 2026): odporúčajú sa len góly zápasu a tímu,
  // držanie lopty, rohy zápasu a tímu, karty, strely na bránu a fauly.
  // 21. 11. 2026 (Michal): fauly v zápase, domácich a hostí vyradené – z faulov ostáva len „Fauly – kto viac“.
  // 22. 11. 2026 13:42 (Michal): tipy na držanie lopty (percentá) z tipov odstránené – ostáva len kalkulačka v detaile zápasu (sledované).
  // 22. 11. 2026 19:58 (Michal): + rohy a karty tímov späť. 19:54: klientom len góly, oba tímy skórujú, handicap gólov, rohy, handicap rohov, karty a strely
  // v ZÁPASE – trhy tímov, polčasy a 1X2 preč; „Fauly – kto viac“ ani do sledovaných.
  // 24. 11. 2026 23:15 (Michal): klientom len góly, rohy, karty, strely na bránu, fauly (v zápase), kto viac faulov, držanie lopty,
  // handicap gólov a rohov. Preč: 1X2, góly/rohy/karty/strely/fauly tímov, polčasy, handicap kariet a striel.
  const NOT_RECOMMENDED_MARKETS = ["Výsledok zápasu", "Karty v 1. polčase", "Karty v 2. polčase", "Handicap – karty", "Handicap – strely na bránu", "Držanie lopty domácich", "Držanie lopty hostí", "Vyššie držanie lopty", "Fauly domácich", "Fauly hostí", "Góly"]; // 27. 12. 2026 (Michal): góly v zápase preč (góly tímov, v polčasoch a handicap gólov ostávajú) // 19. 12. 2026 (Michal): fauly tímov preč, len fauly v zápase // 15. 12. 22:05 (Michal): držanie lopty preč // 15. 12. 22:01 (Michal): handicap rohov späť, od 70 % (clientMinProb) // 24. 11. 2026 23:20 (Michal): späť klientom góly/rohy/karty/strely domácich a hostí, góly v 1./2. polčase (od 72 %) // 23. 11. 19:32 (Michal): handicapy len góly a rohy; 21:20 strely domácich/hostí späť klientom (s tabuľkou)
  const fewGames =
    Math.min(homeStats.fixtures.played.total ?? 0, awayStats.fixtures.played.total ?? 0) < MIN_GAMES_FOR_TRUST;
  // Liga majstrov: tímy majú v ligovej fáze 1 – 2 zápasy, ale v domácej lige ich
  // odohrali dosť a forma aj štatistiky sa doplnia zo všetkých súťaží (apiClient).
  const gamesForRecommend = Math.max(minGamesPlayed, seasonGamesAnyCompetition ?? 0);
  const ouParts = (sel: string): { dir: string; line: number } | null => {
    const m = sel.match(/^(Over|Under) (\d+(?:\.\d+)?)$/);
    return m ? { dir: m[1], line: parseFloat(m[2]) } : null;
  };
  const neighborLacksValue = (b: MarketPick): boolean => {
    const me = ouParts(b.selection);
    if (!me) return false;
    const near = candidates.filter((c) => {
      if (c === b || c.market !== b.market || c.expectedValue == null) return false;
      const x = ouParts(c.selection);
      return !!x && x.dir === me.dir && Math.abs(Math.abs(x.line - me.line) - 1) < 0.01;
    });
    return near.length > 0 && near.every((c) => (c.expectedValue ?? 0) < 0.98);
  };
  const lowValueBets: MarketPick[] = [];
  // Trhy, pri ktorých tip bez kurzu z API ide do výberu s minimálnym kurzom (kurz sa zadá ručne).
  const MANUAL_ODDS_CATEGORIES = ["drzanie_lopty", "fauly", "fauly_timu", "viacfaulov", "rohy", "rohy_timu", "strely", "strely_timu", "karty", "karty_timu", "rohy_kazdy", "strely_celkom"];
  // Rohy a karty bez kurzu z API (2. 11. 2026): rozhoduje šanca modelu PRED kalibráciou (tak to vidia stávkovky).
  // Nad 73 % je férový kurz pod ~1,37 a stávkovky (s maržou) dávajú okolo 1,15 – 1,30, takže kurz aspoň 1,50
  // sa takmer nikdy nedá dostať. Príklad: Las Palmas priemer 4,8 rohu, „Under 6,5“ – po kalibrácii 72 %, pred ňou ~78 %.
  const MANUAL_FAR_LINE_CATEGORIES = ["rohy", "rohy_timu", "karty", "karty_timu", "rohy_kazdy", "strely_celkom"];
  const MANUAL_MAX_PROBABILITY = 73; // od 1. 1. 2027 už len rohy každého tímu a všetky strely
  // 1. 1. 2027 (Michal): karty a rohy bez kurzu z API idú klientom pri výslednej dôvere 72 – 76 % (NO_ODDS_MAX_PROBABILITY);
  // nad ňou by stávkovka kurz 1,50 takmer určite nedala. Pod 72 % sa bez kurzu neukladajú ani do sledovaných.
  const isNoOddsCardsCorners = (b: MarketPick) => b.expectedValue == null && NO_ODDS_LINE_SPAN[b.market] != null;
  const MAX_RECOMMEND_LINE: Record<string, number> = {}; // 24. 11. 2026 (Michal): hranice rohov v zápase zrušené (predtým max 12,5 / tím 6,5)
  const lineTooHigh = (b: MarketPick): boolean => {
    const x = ouParts(b.selection), max = MAX_RECOMMEND_LINE[b.market];
    return !!x && max != null && x.line > max + 0.001;
  };
  // Poistka rohov (max. 15,5 zápas / 9,5 tím) platí aj pre ručný kurz.
  const manualLineOk = (b: MarketPick): boolean => {
    const x = ouParts(b.selection);
    return !x || plausibleLine(b.market, x.line);
  };
  // Kontrola vzájomných zápasov (15. 11. 2026, Michal – po tipe „Rohy hostí nad 1,5“ pri San Maríne, ktoré malo
  // vo vzájomných zápasoch 0, 2 a 1 roh): pri rohoch, kartách, strelách a fauloch (zápas aj tím) sa tip porovná
  // s posledným vzájomnými zápasmi (aspoň 5; handicap na rohy od 1. 1. 2027 stačí 1). Ak by vo väčšine z nich neprešiel, ide len do
  // sledovaných (h2hAgainst). Odhad modelu sa nemení. Od 20. 11. 2026 aj držanie lopty.
  const h2hCtx: H2HCheckContext = { homeTeam: fixture.homeTeam.name, homeTeamId: fixture.homeTeam.id, matches: h2h };
  for (const c of candidates) {
    const against = h2hAgainstFor(c.market, c.selection, h2hAll, h2hCtx);
    if (against) {
      c.h2hAgainst = against;
      c.explanation = (c.explanation ? c.explanation + " " : "") + `⚠️ Vzájomné zápasy: ${c.h2hAgainst} – len do sledovaných.`;
    }
  }

  // 1. 1. 2027: rovnaká kontrola aj pre hranice, ktoré Michal zadá v tabuľke – { trh: { tip: dôvod } }, len tie, čo neprejdú.
  const h2hBlocked: Record<string, Record<string, string>> = {};
  const blockIf = (market: string, selection: string) => {
    const why = h2hAgainstFor(market, selection, h2hAll, h2hCtx);
    if (why) (h2hBlocked[market] ??= {})[selection] = why;
  };
  for (const m of lineModels) {
    if (!H2H_CHECK_MARKETS.includes(m.market) || !(m.mean > 0)) continue;
    for (let line = Math.max(0.5, Math.floor(m.mean - 8) + 0.5); line <= m.mean + 8; line++) { blockIf(m.market, `Over ${line}`); blockIf(m.market, `Under ${line}`); }
  }
  if (hcpModels.some((m) => m.market === HCP_CORNERS)) {
    for (let L = -6; L <= 6; L += 0.5) if (L !== 0) for (const t of [fixture.homeTeam.name, fixture.awayTeam.name]) blockIf(HCP_CORNERS, `${t} ${fmtHcp(L)}`);
  }

  // Výber tipov podľa pravidiel (hodnota, kurz, rozpor, najviac 1 tip z typu).
  // Rovnaký postup ide aj pre skúšobné pásmo 65 – 67 % (len sledovať, 28. 10. 2026).
  const selectPicks = (pool: MarketPick[], lowValueBets: MarketPick[], watchBand: boolean): MarketPick[] => {
    const pickPool: MarketPick[] = [];
    for (const b of pool) {
      const ev = b.expectedValue;
      if (NOT_RECOMMENDED_MARKETS.includes(b.market)) {
        // Ofsajdy model v spätných testoch preceňoval (čakal 61 %, vyšlo 45 %); výsledok
        // zápasu a „oba tímy skórujú" nie sú v zozname trhov. V analýze ostávajú viditeľné,
        // ručne sa dajú uložiť.
        b.rejectReason = "tento trh neodporúčame";
        b.rejectCode = "market_excluded";
        lowValueBets.push(b);
      } else if (isFoulMarket(b.market) && !FOULS_ONLY_LEAGUE_IDS.includes(Number(fixture.league?.id))) {
        // Fauly len v top súťažiach (9. 11. 2026, Michal); 24. 11. 2026 bez Ligy majstrov – pozri FOULS_ONLY_LEAGUE_IDS.
        b.rejectReason = "fauly odporúčame len v top 5 ligách";
        b.rejectCode = "market_excluded";
        lowValueBets.push(b);
      } else if (FOUL_POSS_TRACK_ONLY && (isFoulMarket(b.market) || b.market.startsWith("Držanie lopty")) && !(typeof b.odds === "number" && b.odds > 1)) {
        // 20. 11. 2026 (Michal): fauly a držanie lopty klientom neodporúčame – API nemá kurzy, model nevie, akú
        // hranicu dá stávkovka, a pri jej hranici tip takmer nikdy neprejde. Len tiché sledovanie, rozhodnúť 1. 12.
        b.rejectReason = "fauly a držanie lopty zatiaľ len sledujeme (stávkovky ich v API neponúkajú)";
        b.rejectCode = "market_excluded";
        lowValueBets.push(b);
      } else if ((b.market === "Fauly domácich" || b.market === "Fauly hostí") && !TEAM_FOUL_LEAGUE_IDS.includes(Number(fixture.league?.id))) {
        // 21. 11. 2026 (Michal): fauly jedného tímu len v Premier League a Bundeslige (fauly v zápase bez zmeny).
        b.rejectReason = "fauly tímu odporúčame len v Premier League a Bundeslige";
        b.rejectCode = "market_excluded";
        lowValueBets.push(b);
      } else if (lineTooHigh(b)) {
        // Prísnejšie rohy (31. 10. 2026, Michal): klientom len bežné hranice – zápas najviac 12,5,
        // jeden tím najviac 6,5 rohu. Vyššie hranice ostávajú len v analýze.
        b.rejectReason = "príliš vysoká hranica rohov";
        b.rejectCode = "line_too_high";
        lowValueBets.push(b);
      } else if (gamesForRecommend < MIN_GAMES_TO_RECOMMEND) {
        // Príliš málo zápasov v sezóne (napr. začiatok Ligy národov) - odhad stojí
        // hlavne na minulých sezónach a kurzoch, nie na aktuálnej forme.
        b.rejectReason = `málo odohraných zápasov v sezóne (${gamesForRecommend}, treba aspoň ${MIN_GAMES_TO_RECOMMEND})`;
        b.rejectCode = "few_games";
        lowValueBets.push(b);
      } else if (b.marketConflict) {
        b.rejectReason = b.marketConflict;
        b.rejectCode = "conflict";
        lowValueBets.push(b);
      } else if (ev == null && b.category === "drzanie_lopty" && adjust?.disabled?.[b.category]) {
        b.rejectReason = `trh je dočasne vypnutý (${adjust.disabled[b.category]})`;
        b.rejectCode = "market_disabled";
        lowValueBets.push(b);
      } else if (isNoOddsCardsCorners(b) && (watchBand || b.probability > NO_ODDS_MAX_PROBABILITY)) {
        b.rejectReason = watchBand ? "bez kurzu zo stávkoviek len od 72 %" : "príliš vzdialená hranica – kurz 1,50 sa nedá reálne dostať";
        b.rejectCode = "manual_far_line";
        lowValueBets.push(b);
      } else if (!isNoOddsCardsCorners(b) && ev == null && MANUAL_FAR_LINE_CATEGORIES.includes(b.category) && (b.rawProbability ?? b.probability) > MANUAL_MAX_PROBABILITY) {
        // 2. 11. 2026 15:10 skúšobne aj pri kurze z API – 15:25 VRÁTENÉ: z Michalových tipov by také pravidlo vyradilo
        // 24 tipov na rohy/karty s reálnym kurzom 1,50+, z ktorých vyšlo 21 (+9,0 j.). Keď stávkovka dá 1,50+,
        // tip je hrateľný a model mal pravdu. Platí len pre tipy BEZ kurzu z API.
        // Rohy a karty bez kurzu z API (2. 11. 2026, Michal): pri vysokej istote (napr. „Rohy hostí Under 6,5“
        // pri priemere 4 rohy) stávkovky dávajú kurz okolo 1,15 – 1,30 a minimálny kurz 1,50 sa v praxi
        // nedá dostať. Taký tip klientom neodporúčame (v analýze ostáva).
        const fair = 100 / (b.rawProbability ?? b.probability);
        b.rejectReason = ev == null
          ? `pri tejto hranici stávkovky dávajú nízky kurz (férový ~${fair.toFixed(2).replace(".", ",")}), kurz ${MIN_ODDS.toFixed(2).replace(".", ",")} sa nedá reálne dostať`
          : `príliš vzdialená hranica – model si je istý (${Math.round(b.rawProbability ?? b.probability)} % pred kalibráciou), stávkovky vôbec nie; pri rohoch a kartách sa v takom prípade mýli skôr model`;
        b.rejectCode = "manual_far_line";
        lowValueBets.push(b);
      } else if (ev == null && MANUAL_ODDS_CATEGORIES.includes(b.category) && manualLineOk(b)) {
        // Rohy, strely a karty (31. 10. 2026, Michal): keď API kurz na túto hranicu nemá (Tipsport v API
        // nie je), tip ide do výberu rovnako ako fauly – s minimálnym kurzom, ktorý sa doplní ručne.
        // Držanie lopty a fauly (fauly od 30. 10. 2026, Michal): kurz cez API nie je (API-Football má len
        // fauly hráčov), tip ide do výberu s minimálnym kurzom, ktorý Michal porovná so stávkovkou
        // (Tipsport) a kurz zadá ručne – uloží sa len pri hodnote +5 % a aspoň MIN_ODDS.
        b.minOdds = Math.max(clientMinOdds(b.market, b.probability), Math.ceil((clientMinEv(b.market) / (b.probability / 100)) * 100) / 100);
        pickPool.push(b);
      } else if (ev == null && oddsAvailable) {
        // Stávkovky k zápasu kurzy majú, ale tento trh (alebo túto hranicu) neponúkajú -
        // na tip sa reálne nedá staviť. Ručne ho stále možno pridať ("Uložiť aj tak").
        b.rejectReason = "stávkovky tento trh neponúkajú";
        b.rejectCode = "no_market_odds";
        lowValueBets.push(b);
      } else if (ev == null) {
        // Pre zápas zatiaľ nie sú žiadne kurzy - hodnotu ani minimálny kurz nevieme
        // overiť, preto tip neodporučíme. Ručne ho stále možno pridať ("Uložiť aj tak").
        b.rejectReason = "stávkovky zatiaľ neponúkajú kurz";
        b.rejectCode = "no_odds";
        lowValueBets.push(b);
      } else if (ev < clientMinEv(b.market)) {
        b.rejectReason = "nízky kurz, bez hodnoty";
        b.rejectCode = "ev_low";
        lowValueBets.push(b);
      } else if (b.odds != null && b.odds < clientMinOdds(b.market, b.probability)) {
        // Kurz pod minimom (predvolene 1,60) - tip má hodnotu, ale zisk z výhry je malý.
        b.rejectReason = `kurz pod ${clientMinOdds(b.market, b.probability).toFixed(2).replace(".", ",")}`;
        b.rejectCode = "min_odds";
        lowValueBets.push(b);
      } else if ((b.oddsBookmakers ?? 0) < (fewGames ? MIN_BOOKMAKERS_FEW_GAMES : MIN_BOOKMAKERS)) {
        // Málo dát v sezóne a kurz len od jednej stávkovky - hodnota sa nedá spoľahlivo overiť.
        b.rejectReason = "kurz len od jednej stávkovky pri málo dátach v sezóne";
        b.rejectCode = "one_bookmaker";
        lowValueBets.push(b);
      } else if (ev > SUSPICIOUS_EXPECTED_VALUE && fewGames) {
        b.rejectReason = "podozrivo vysoká hodnota pri malom množstve dát v sezóne";
        b.rejectCode = "ev_high_few_games";
        lowValueBets.push(b);
      } else if (ev > SUSPICIOUS_EXPECTED_VALUE) {
        // Hodnota nad +25 % znamená, že model vidí šancu oveľa vyššie ako stávkovky.
        // Predtým tip ostal s upozornením „over zostavy a správy"; teraz sa neodporučí
        // a ide do tichej evidencie ako každý iný rozpor (raz mesačne sa vyhodnotí).
        b.marketConflict = `podozrivo vysoká hodnota (+${((ev - 1) * 100).toFixed(0)} %) – model a stávkovky sa výrazne rozchádzajú`;
        b.modelProbability = b.probability;
        const mp = marketPct.get(b);
        if (mp != null) b.marketProbability = mp;
        b.rejectReason = b.marketConflict;
        b.rejectCode = "ev_high";
        lowValueBets.push(b);
      } else if (adjust?.disabled?.[b.category]) {
        // Trh vypnutý automaticky (21. 10. 2026: po 30+ tipoch bez zisku a bez lepšieho kurzu).
        // Až tu, aby „market_disabled“ dostali len tipy, ktoré by inak prešli všetkými filtrami –
        // tie sa zapisujú do tichej evidencie a keď sa trhu znova darí, zapne sa sám.
        b.rejectReason = `trh je dočasne vypnutý (${adjust.disabled[b.category]})`;
        b.rejectCode = "market_disabled";
        lowValueBets.push(b);
      } else if (variant && neighborLacksValue(b)) {
        // Nový model (25. 10. 2026): hodnota len na jednej hranici, kým susedná hranica toho istého
        // smeru (napr. rohy nad 9,5 a nad 10,5) je jasne bez hodnoty – skôr chyba odhadu než príležitosť.
        b.rejectReason = "hodnota len na jednej hranici, susedná je bez hodnoty";
        b.rejectCode = "neighbor_no_value";
        lowValueBets.push(b);
      } else {
        // Dvojitá kontrola 60 / 40: tip ostáva vo výbere, ale ak neprejde, uloží sa len do sledovaných.
        // (Pásmo 65 – 67 % ide celé len do sledovaných, kontrola 60 / 40 sa pri ňom nerobí.)
        if (!watchBand && !passesStrict(b, b.odds)) { if (STRICT_CHECK_ON) b.strictFail = true; else b.strictWouldFail = true; }
        // 10. 11. 2026 (Michal): štítok šedej zóny nesmie tvrdiť „ide klientom“, keď tip zastaví kontrola 60 / 40.
        if (b.softConflict && b.strictFail && b.valueWarning) {
          b.valueWarning = b.valueWarning.replace(SOFT_CONFLICT_TO_CLIENTS, "– šedá zóna. Tento tip však pri kurze zo stávkoviek neprejde kontrolou 60 / 40, preto klientom nepôjde, uloží sa len do sledovaných.");
        }
        if (isGoalHcpPlus(b.market, b.selection)) {
          b.hcpPlusWatch = true;
          b.valueWarning = (b.valueWarning ? b.valueWarning + " " : "") + "Plusový handicap gólov – klientom nejde, uloží sa len do sledovaných.";
        }
        pickPool.push(b);
      }
    }

    // Appka ukáže tipy zápasu v pásme - NAJVIAC JEDEN Z KAŽDÉHO TYPU (8. 11. 2026, Michal:
    // karty + karty domácich + karty hostí sú jeden typ, lebo spolu súvisia a prehrávajú spolu).
    // Typy: góly (zápas, tím, polčasy), rohy, karty, strely, fauly, držanie lopty. V type vyhráva
    // najvyššia dôvera, tip prešlý aj pri 60 / 40 má prednosť. Zoradené od najvyššej pravdepodobnosti.
    const bestInCategory = new Map<string, MarketPick>();
    const catKey = (b: MarketPick) => tipType(b.category); // 8. 11. 2026: kľúč = typ (predtým 4. 11. trh)
    for (const bet of pickPool) {
      const cur = bestInCategory.get(catKey(bet));
      const ev = rankValue(bet), curEv = cur ? rankValue(cur) : 0;
      // 29. 12. 2026 (Michal): nový trh bez kurzu z API nesmie vytlačiť tip rovnakého typu, ktorý kurz má.
      const newNoOdds = (b: MarketPick) => (b.category === "rohy_kazdy" || b.category === "strely_celkom" || NO_ODDS_LINE_SPAN[b.market] != null) && b.expectedValue == null; // 1. 1. 2027: aj karty a rohy bez kurzu
      // 1. 1. 2027: tip s kurzom z API, ktorý aj tak ide len do sledovaných (vzájomné zápasy), nesmie vytlačiť čistý tip bez kurzu.
      if (cur && !!bet.h2hAgainst !== !!cur.h2hAgainst) { if (cur.h2hAgainst) bestInCategory.set(catKey(bet), bet); continue; }
      if (cur && newNoOdds(bet) !== newNoOdds(cur)) { if (newNoOdds(cur)) bestInCategory.set(catKey(bet), bet); continue; }
      // Držanie lopty (bez kurzu): hranica s dôverou najbližšie k spodku pásma má najväčšiu
      // šancu, že kurz v stávkovke dosiahne minimum.
      const better = typeof bet.minOdds === "number" && ev === curEv ? bet.probability < (cur?.probability ?? 101) : bet.probability > (cur?.probability ?? -1);
      // Tip, ktorý prejde aj pri 60 / 40, má prednosť pred tipom len pre sledované.
      if (cur && !!bet.strictFail !== !!cur.strictFail) { if (cur.strictFail) bestInCategory.set(catKey(bet), bet); continue; }
      // 31. 12. 2026: plusový handicap gólov (len sledovaný) nesmie vytlačiť mínusový, ktorý ide klientom.
      if (cur && !!bet.hcpPlusWatch !== !!cur.hcpPlusWatch) { if (cur.hcpPlusWatch) bestInCategory.set(catKey(bet), bet); continue; }
      // 4. 11. 2026 (Michal): z trhu ide hranica s NAJVYŠŠOU DÔVEROU (predtým s najväčšou hodnotou);
      // držanie lopty (bez kurzu) ostáva podľa pravidla vyššie.
      // 8. 11. 2026: rovnako fauly (kurz len ručne) – hranica najbližšie k spodku pásma má najlepší kurz.
      const manualPoss = typeof bet.minOdds === "number" && (bet.category === "drzanie_lopty" || bet.category === "fauly" || bet.category === "fauly_timu");
      const wins = !cur || (manualPoss ? ev > curEv || (ev === curEv && better) : bet.probability > cur.probability || (bet.probability === cur.probability && ev > curEv));
      if (wins) bestInCategory.set(catKey(bet), bet);
    }
    const diversifiedPicks = Array.from(bestInCategory.values()).sort((a, b) => (a.h2hAgainst ? 1 : 0) - (b.h2hAgainst ? 1 : 0) || b.probability - a.probability);
    // 21. 11. 2026 (Michal): zo zápasu len 1 tip – z každého typu ten s najväčšou dôverou a z nich zase ten
    // s najväčšou dôverou (tip, proti ktorému hovoria vzájomné zápasy, má nižšiu prednosť). Návrat: ONE_TIP_PER_MATCH = false.
    if (ONE_TIP_PER_MATCH && diversifiedPicks.length > 1) {
      for (const b of diversifiedPicks.slice(1)) { bestInCategory.delete(catKey(b)); b.rejectCode = "match_lower_ev"; }
      diversifiedPicks.length = 1;
    }
    // Meranie (20. 10. 2026): ostatné hranice toho istého trhu dostanú len kód dôvodu
    // pre tichú evidenciu (medzi neodporúčané sa nepresúvajú, výber sa nemení).
    for (const bet of pickPool) if (bestInCategory.get(catKey(bet)) !== bet && bet.rejectCode !== "match_lower_ev") bet.rejectCode = "category_lower_ev";

    // 8. 11. 2026 (Michal): späť na „najviac 1 tip z typu“ (nahrádza „1 z trhu“ zo 4. 11.) –
    // napr. Karty pod 5,5 + Karty hostí pod 3,5 + Karty domácich pod 2,5 v jednom zápase už nejdú spolu.
    return diversifiedPicks;
  };
  const bestBets = selectPicks(inBand, lowValueBets, false);

  // Skúšobné pásmo 65 – 67 % (28. 10. 2026, Michalovo rozhodnutie): tipy tesne pod pásmom prejdú
  // rovnakými pravidlami, ale klientom nejdú – appka ich ukáže zvlášť a uložia sa len do sledovaných
  // (vlastná skupina v Histórii tipov). Kópie, aby sa nezmenili dôvody v tichej evidencii.
  // Typ, z ktorého už zápas má tip v pásme 68 – 80 %, sa nepridáva (najviac 1 tip z typu).
  const bandTypes = new Set(bestBets.map((b) => tipType(b.category))); // 8. 11. 2026: podľa typu
  const watchBandBets = selectPicks(
    sortedBets.filter((b) => b.probability >= WATCH_BAND_MIN_PROBABILITY && b.probability < clientMinProb(b.market)).map((b) => ({ ...b })),
    [],
    true
  )
    .filter((b) => !bandTypes.has(tipType(b.category)))
    .map((b) => ({ ...b, watchBand: true }));

  const homeTopScorer = homePlayers
    ? predictTopScorer(filterByLineup(homePlayers, homeLineupIds), xg.home, homeStats.goals.for.average.total, homeLineupIds)
    : null;
  const awayTopScorer = awayPlayers
    ? predictTopScorer(filterByLineup(awayPlayers, awayLineupIds), xg.away, awayStats.goals.for.average.total, awayLineupIds)
    : null;

  let bestScorer: { team: string; prediction: PlayerGoalPrediction } | null = null;
  if (homeTopScorer && awayTopScorer) {
    bestScorer =
      homeTopScorer.probabilityToScore >= awayTopScorer.probabilityToScore
        ? { team: fixture.homeTeam.name, prediction: homeTopScorer }
        : { team: fixture.awayTeam.name, prediction: awayTopScorer };
  } else if (homeTopScorer) {
    bestScorer = { team: fixture.homeTeam.name, prediction: homeTopScorer };
  } else if (awayTopScorer) {
    bestScorer = { team: fixture.awayTeam.name, prediction: awayTopScorer };
  }

  return {
    fixture,
    expectedGoals: xg,
    probabilities: finalProbs,
    overUnder25: { over: poisson.over25, under: poisson.under25 },
    btts: { yes: poisson.bttsYes, no: poisson.bttsNo },
    form: {
      home: homeStats.form,
      away: awayStats.form,
      homeScore: homeFormScore,
      awayScore: awayFormScore,
    },
    headToHead: {
      matchesConsidered: h2hResult.homeWins + h2hResult.draws + h2hResult.awayWins,
      homeWins: h2hResult.homeWins,
      draws: h2hResult.draws,
      awayWins: h2hResult.awayWins,
      matches: h2h
        .filter((m) => m.homeGoals !== null && m.awayGoals !== null)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 8)
        .map((m) => {
          const homeWasHome = m.homeTeamId === fixture.homeTeam.id;
          const used = h2hG !== null && h2hRecent(h2h).some((r) => r.fixtureId === m.fixtureId);
          return {
            date: m.date,
            homeGoals: (homeWasHome ? m.homeGoals : m.awayGoals) as number,
            awayGoals: (homeWasHome ? m.awayGoals : m.homeGoals) as number,
            homeWasHome,
            usedInModel: used,
          };
        }),
      usedInModel: h2hG ? h2hG.n : 0,
    },
    corners,
    cards,
    shotsOnGoal,
    fouls,
    offsides,
    bestBets,
    lowValueBets,
    watchBandBets,
    oddsAvailable,
    modelVersion: variant ? NEW_MODEL_VERSION : MODEL_VERSION,
    allCandidates: candidates,
    trackOnlyCandidates,
    teamSeasonGoalsPerGame: {
      home: homeStats.goals.for.average.total,
      away: awayStats.goals.for.average.total,
    },
    topScorers: {
      home: homeTopScorer,
      away: awayTopScorer,
    },
    bestScorer,
    referee: referee ?? null,
    possession: possessionInfo,
    lineModels,
    hcpModels,
    h2hBlocked,
    lineupConfirmed: {
      home: Boolean(homeLineupIds && homeLineupIds.length > 0),
      away: Boolean(awayLineupIds && awayLineupIds.length > 0),
    },
    historicalDataInfo: {
      home: homePriorsResult
        ? { seasonsUsed: homePriorsResult.seasonsUsed, seasonsChecked: homePriorsResult.seasonsChecked }
        : null,
      away: awayPriorsResult
        ? { seasonsUsed: awayPriorsResult.seasonsUsed, seasonsChecked: awayPriorsResult.seasonsChecked }
        : null,
    },
    tip: {
      outcome,
      outcomeLabel,
      confidence,
      goalsMarket: poisson.over25 >= 50 ? "Over 2.5" : "Under 2.5",
    },
    sampleSizeWarning,
    seasonGamesPlayed: {
      home: homeStats.fixtures.played.total,
      away: awayStats.fixtures.played.total,
    },
  };
}

/** Typický počet gólov na 90 minút podľa pozície – s ním sa vyrovná malá vzorka zápasov. */
const SCORER_POSITION_PRIOR: Record<string, number> = { Attacker: 0.3, Midfielder: 0.1, Defender: 0.035, Goalkeeper: 0 };
/** Koľko „90-minútových zápasov“ váži odhad podľa pozície (čím viac odohral, tým menej). */
const SCORER_PRIOR_WEIGHT = 6;
/** Približne každá tretia strela na bránu skončí gólom. */
const SHOT_ON_CONVERSION = 0.32;
/** Penaltový exekútor má navyše asi 0,05 očakávaného gólu na zápas. */
const PENALTY_BONUS = 0.05;

/** Doplnkové údaje hráča pre presnejší odhad strelca (všetky nepovinné). */
export interface ScorerExtra {
  minutes?: number;
  position?: string;
  shotsOn?: number;
  penaltyScored?: number;
  inLineup?: boolean;
}

/**
 * Odhadne pravdepodobnosť, že konkrétny hráč v tomto zápase skóruje aspoň raz.
 * Nová logika (19. 10. 2026), bez pevného minima zápasov:
 * 1) góly na 90 minút, pri malej vzorke vyrovnané typickou hodnotou pre jeho pozíciu,
 * 2) skombinované so strelami na bránu (tie sú stabilnejšie než samotné góly),
 * 3) vynásobené tým, koľko minút asi odohrá (základ vs. striedajúci hráč),
 * 4) upravené podľa toho, koľko gólov má jeho tím dať práve v tomto zápase,
 * 5) bonus pre penaltového exekútora.
 */
export function predictPlayerGoal(
  playerName: string,
  playerId: number,
  seasonGoals: number,
  appearances: number,
  teamExpectedGoalsThisMatch: number,
  teamSeasonGoalsPerGame: number,
  extra: ScorerExtra = {}
): PlayerGoalPrediction {
  const goalsPerGame = appearances > 0 ? seasonGoals / appearances : 0;
  const minutes = extra.minutes && extra.minutes > 0 ? extra.minutes : appearances * 70;
  const n90 = minutes / 90;
  const prior = SCORER_POSITION_PRIOR[extra.position ?? ""] ?? 0.12;
  const k = SCORER_PRIOR_WEIGHT;
  const goalsPer90 = (seasonGoals + prior * k) / (n90 + k);
  const hasShots = typeof extra.shotsOn === "number" && extra.shotsOn > 0;
  const shotsOnPer90 = hasShots && n90 > 0 ? extra.shotsOn! / n90 : undefined;
  const shotRate = hasShots ? (extra.shotsOn! * SHOT_ON_CONVERSION + prior * k) / (n90 + k) : goalsPer90;
  const rate = hasShots ? 0.65 * goalsPer90 + 0.35 * shotRate : goalsPer90;

  const avgMinutes = appearances > 0 ? Math.min(90, minutes / appearances) : 60;
  const expectedMinutes = extra.inLineup ? Math.min(90, Math.max(avgMinutes, 78)) : avgMinutes;
  const matchFactor =
    teamSeasonGoalsPerGame > 0 && teamExpectedGoalsThisMatch > 0
      ? clamp(teamExpectedGoalsThisMatch / teamSeasonGoalsPerGame, 0.5, 1.8)
      : 1;
  const penaltyTaker = (extra.penaltyScored ?? 0) >= 1;
  const lambda = rate * (expectedMinutes / 90) * matchFactor + (penaltyTaker ? PENALTY_BONUS * matchFactor : 0);
  const probabilityToScore = (1 - poissonPmf(0, lambda)) * 100;

  return {
    player: { id: playerId, name: playerName },
    seasonGoals,
    appearances,
    goalsPerGame,
    probabilityToScore,
    minutes: extra.minutes && extra.minutes > 0 ? extra.minutes : undefined,
    goalsPer90: Math.round(goalsPer90 * 100) / 100,
    shotsOnPer90: shotsOnPer90 != null ? Math.round(shotsOnPer90 * 100) / 100 : undefined,
    penaltyTaker,
    expectedMinutes: Math.round(expectedMinutes),
    inLineup: Boolean(extra.inLineup),
  };
}

/**
 * Ak je k dispozícii potvrdená zostava (lineupIds), obmedzí zoznam hráčov len
 * na tých, ktorí sú v nej - inak vráti celú súpisku bez zmeny (zostava zatiaľ
 * nie je známa, napr. zápas je ešte pár dní/týždňov dopredu).
 */
function filterByLineup(players: RawPlayerStat[], lineupIds?: number[] | null): RawPlayerStat[] {
  if (!lineupIds || lineupIds.length === 0) return players;
  const filtered = players.filter((p) => lineupIds.includes(p.id));
  return filtered.length > 0 ? filtered : players;
}

/**
 * Z celej súpisky tímu vyberie hráča s najvyššou pravdepodobnosťou gólu v tomto zápase.
 * Pevné minimum zápasov už nie je (19. 10. 2026) – malú vzorku vyrovná odhad podľa pozície.
 * Brankári a hráči bez jedinej odohranej minúty sa vynechajú.
 */
export function predictTopScorer(
  players: RawPlayerStat[],
  teamExpectedGoalsThisMatch: number,
  teamSeasonGoalsPerGame: number,
  lineupIds?: number[] | null
): PlayerGoalPrediction | null {
  const eligible = players.filter((p) => p.appearances >= 1 && p.position !== "Goalkeeper");
  if (eligible.length === 0) return null;

  const predictions = eligible.map((p) =>
    predictPlayerGoal(p.name, p.id, p.goals, p.appearances, teamExpectedGoalsThisMatch, teamSeasonGoalsPerGame, {
      minutes: p.minutes,
      position: p.position,
      shotsOn: p.shotsOn,
      penaltyScored: p.penaltyScored,
      inLineup: Boolean(lineupIds && lineupIds.includes(p.id)),
    })
  );

  predictions.sort((a, b) => b.probabilityToScore - a.probabilityToScore);
  return predictions[0];
}
