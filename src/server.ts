import { plausibleLine, offeredLines, offeredHcpLines, MIN_BOOKMAKERS, MIN_ODDS, MAX_PROBABILITY, NO_ODDS_MAX_PROBABILITY, MIN_PROBABILITY, MIN_EXPECTED_VALUE, SUSPICIOUS_EXPECTED_VALUE, findOdds, marketProbabilityDetail, STRONG_TIP_MIN_PROBABILITY, WATCH_BELOW_PROBABILITY, WATCH_BAND_MIN_PROBABILITY, BAND_65_TRIAL, clientMinProb, clientMinOdds, clientMinEv } from "./oddsMatcher";
import { teamNamesBrowserScript } from "./teamNamesSk";
import { listLeads, deleteLead, recordLead } from "./leadsStore";
import { getMeta, setMeta } from "./metaStore";
import { computeVirtualBank, parseBankSettings, validBankSettings, VIRTUAL_BANK_META } from "./virtualBank";
import { listCoopLinks, getCoopLink, createCoopLink, updateCoopLink, deleteCoopLink, chooseCoop, coopPage, coopPayHtml, coopNote, CoopLink, CoopPay } from "./coopLinks";
import * as crypto from "crypto";
import { recordShadow, listShadow, updateShadow, shadowEntriesFrom, shadowReasonCode, ShadowEntry } from "./shadowStore";
import { recordBlend, listBlend, updateBlend, blendEntryFrom, blendSummary, newModelSummary, homeCornersSummary, octoberRetro } from "./blendStore";
import { recordLegs, listLegs, updateLeg, legCandidatesFrom, legQualifies, buildTickets, TicketLegCandidate, TICKET_RULES } from "./ticketWatchStore";
import { startBacktest, getBacktest } from "./backtest";
import { applyCupGoals } from "./cupAdjust";
import { getDay, getAllDays, setDay } from "./dailyStore";
import { saveSlip, deleteSlip, listSlipIds, getSlipImage, MAX_SLIP_CHARS } from "./slipStore";
import { recordMarketPredictions, settleMarketPredictions, marketSummary } from "./marketTracker";
import { snapshotOpeningOdds } from "./oddsMove";
import { settleV2, updateV2Closing, v2Summary } from "./tiprionV2";
import { tiprexTestAlert, tiprionAlert, sendTiprexPick, sendTiprexFree, sendTiprexFreeAlbum, tiprionTelegramStatus, tiprionTelegramConnect, recordTiprexPicks, updateTiprexClosing, settleTiprex, resettleTiprexCardsOnce, fixBahiaCoritibaOnce, tiprexSummary, tiprexBankPicks, tiprexPublicStats, addTiprexWaitlist, tiprexWaitlistCount } from "./tiprex";
import { scanSurebets, computeSurebets, fixtureResult, topBooksPresent, TOP_BOOKS, surebetStatus, surebetLog, getMyBooks, setMyBooks, startSurebetScanner, setOnScan } from "./surebets";
import { recordAutoFixture, listAuto, listAutoFixtures, autoFixtureDone, updateAuto, pruneAuto, AutoEntry } from "./autoStore";
import "dotenv/config";
import axios from "axios";
import express, { NextFunction, Request, Response } from "express";
import path from "path";
import {
  getFixturesByLeague,
  getAllFixturesByDate,
  getFixtureReferee,
  getRefereeProfile,
  getTeamStatistics,
  getHeadToHead,
  getLeagueAverages,
  getHistoricalGoalPriors,
  getTeamExtendedStatsAverages,
  getTeamSquad,
  getPlayerSeasonStats,
  getTeamPlayersWithStats,
  getFixtureLineupPlayerIds,
  getFixtureById,
  getFixtureLineupsDebug,
  getFixtureMissingPlayers,
  getFixtureOdds,
  getRecentFormAnyCompetition,
  getSeasonGamesAnyCompetition,
  getHeadToHeadStats,
  getRestInfo,
  getFixtureCornersAndCards,
} from "./apiClient";
import { FOULS_ONLY_LEAGUE_IDS, CUP_FOUL_LEAGUE_IDS, isFoulMarketName, predictMatch, predictPlayerGoal, DEFAULT_WEIGHTS, MODEL_VERSION, MarketAdjustments, marketCategory, tipType, isGoalHcpPlus, h2hAgainstFor, h2hCheckCounts, H2H_CHECK_MARKETS, passesStrict, STRICT_CHECK_ON, ONE_TIP_PER_MATCH } from "./predictor";
import { newModelInputs } from "./newModel";
import { computeMarketHealth, marketChangesText, clvOf, CLV_TIE } from "./marketHealth";
import { LeaguePreset, SavedTip } from "./types";
import { saveTip, listTips, updateTip, deleteTip, clearAllTips, splitMarketText, restoreBelow160AndBand70Once, moveLateAddsOnce, restoreLateMovedOnce, returnStrictFailedOnce, moveStrictFailedBackOnce, moveSameTypeOnce, SAME_TYPE_KEY_1123, moveOldFoulTipsOnce, moveFoulPossWatchOnce, deleteAutoFoulPossOnce, moveLmFoulsToWatchOnce, restoreLmFoulsOnce, moveCupFoulsToWatchOnce, deleteLateAdds1214Once, restoreTodayLate1214Once, retroApplyRules1121Once, deleteFoulWatchOnce, deleteAllFoulWatchOnce, deleteConferenceTipsOnce, restoreHcpTypeOnce, deleteWatch1122Once, syncBand65Trial, restoreDeletedWatchOnce } from "./tipsStore";
import { computeTicketStatus, settleBet, settleFixtureBets, tipHasStartedMatch, MATCH_STARTED_MESSAGE, buildTipEdit, isStatsMarket } from "./tipEvaluator";
import {
  sendTipToTelegram,
  deleteTelegramMessages,
  isTelegramEnabled,
  availableTelegramTargets,
  TelegramTarget,
  isFreeChat,
  handleTelegramUpdate,
  setTelegramWebhook,
  notifyAdminExpiringSubscribers,
  sendCustomMessage,
  sendTipResultToTelegram, notifyAdmin, buildDailyResultsText, translateTeamName, translateNamesInText, refreshTelegramWebhookSecret, redeemPayment, sendSalesOpenToWaitlist, confirmBankPaymentAndInvite, sendMemberMessage, isMemberChannel, memberChannelConfigured, sendPackageLowReminder, freeChannelConfigured, sendFreeResult, sendFreeDaySummary, buildFreeDaySummaryText, freeBalanceLine, deleteTelegramMessages as deleteTgMessages, tipUnits, minOddsFor, FreeBalance, normalizeTelegramUrl, setAskRadarHandler, AskRadarAnswer } from "./telegram";
import { paymentsEnabled, bankEnabled, isTerm, planKeyTerm, sellableTerm, SellableTerm, SELLABLE_TERMS, PAY_TERMS, BANK, bankNote, createBankPayment, getPayment, listPayments, cancelPayment, deletePayment, Payment, termLabel, tierName, addActiveMonths, SUMMER_PAUSE } from "./payments";
import { payBySquareString } from "./payBySquare";
import QRCode from "qrcode";
import { sendAdminEmail } from "./mailer";
import { listSubscribers, addSubscriber, updateSubscriber, deleteSubscriber } from "./subscribersStore";
import { recordHit, readStats, sourceFrom } from "./statsStore";
import { Subscriber } from "./types";
import { memberTerm, memberTips, newPeriodUpdates, currentPeriodStart, periodUsage, PeriodUsage, REFUND_TIPS } from "./guarantee";

/** Slovenský tvar podľa počtu: plural(3, "tip", "tipy", "tipov") -> "3 tipy". */
/** Číslo so slovenskou desatinnou čiarkou: fmtNum(1.845, 2) -> "1,85". */
function fmtNum(n: number, digits: number): string {
  return Number(n).toFixed(digits).replace(".", ",");
}

/** Číslo so znamienkom: +1,5 / −0,8 (typografické mínus). */
function signed(n: number, digits: number): string {
  return (n > 0 ? "+" : n < 0 ? "−" : "") + fmtNum(Math.abs(n), digits);
}

function plural(n: number, one: string, few: string, many: string): string {
  return n + " " + (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
}

// Globálna poistka - nečakaná chyba (napr. výpadok siete pri volaní na
// JSONBin.io alebo API-Football) nesmie zhodiť celý server. Bez tohto by
// aj jedna nezachytená chyba reštartovala celú appku na Renderi.
process.on("unhandledRejection", (reason) => {
  console.error("Nezachytená chyba (unhandledRejection):", reason);
});
process.on("uncaughtException", (err) => {
  console.error("Nezachytená výnimka (uncaughtException):", err);
});

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Top ligy dostupné s API-Football Pro plánom.
// Trhy, ktoré appka už neponúka - staré uložené tipy na ne sa nerátajú do
// úspešnosti, reportov ani pripomienok (v histórii ostávajú viditeľné).
// 22. 11. 2026 (Michal): strely na bránu (zápas, tím, handicap) zrušené – staré tipy sa nerátajú (v databáze ostávajú).
// 22. 11. 2026 18:45: zrušené trhy sa nerátajú len pri starých tipoch – od teraz idú klientom všetky trhy.
const ALL_MARKETS_FROM = "2026-11-22T17:45:00Z";
// 15. 12. 2026 (Michal): handicap rohov zrušený a jeho tipy sa nerátajú do štatistík nikdy (aj staré, v databáze ostávajú).
const ALWAYS_EXCLUDED_STATS_MARKETS: string[] = ["Držanie lopty domácich", "Držanie lopty hostí", "Vyššie držanie lopty", "Góly"]; // 27. 12. 2026 Michal: góly v zápase zrušené aj so starými tipmi (v databáze ostávajú) // 15. 12. 22:05 Michal: držanie lopty zrušené aj so starými tipmi // 15. 12. 22:01 Michal: handicap rohov späť aj so starými tipmi
const isExcludedMarketTip = (t: { market: string; matchDate?: string; selection?: string; legs?: unknown[] }) => (!(t.legs && t.legs.length) && isGoalHcpPlus(t.market, t.selection)) || ALWAYS_EXCLUDED_STATS_MARKETS.includes(t.market) || (EXCLUDED_STATS_MARKETS.includes(t.market) && String(t.matchDate || "") < ALL_MARKETS_FROM);
const EXCLUDED_STATS_MARKETS = ["Dvojšanca", "Presný výsledok", "Čisté konto", "Handicap – strely na bránu", "Ázijský handicap – strely na bránu", "Karty v 1. polčase", "Karty v 2. polčase"];

/**
 * 24. 11. 2026 23:15 (Michal): staré tipy, ktoré nespĺňajú NOVÉ pravidlá, sa do štatistík nerátajú (v databáze ostávajú).
 * RETRO_1124: "full" = zrušené trhy aj dôvera pod prahom (72 %, handicapy a držanie lopty 70 %), "markets" = len zrušené trhy, "off" = nič.
 */
const RETRO_1124: "full" | "markets" | "off" = "off"; // 24. 11. 23:19 Michal: vrátiť späť
const RETRO_1124_REMOVED = /^(Výsledok zápasu|(Góly|Rohy|Karty|Strely na bránu|Fauly) (domácich|hostí)|(Góly|Karty) v [12]\. polčase|Handicap – (karty|strely na bránu))$/;
function failsRules1124(t: SavedTip): boolean {
  if (RETRO_1124 === "off" || (t.legs && t.legs.length) || t.manualEntry) return false;
  if (RETRO_1124_REMOVED.test(String(t.market || ""))) return true;
  return RETRO_1124 === "full" && typeof t.probability === "number" && t.probability < clientMinProb(t.market) - 0.001;
}
/** 15. 12. 2026 22:07 (Michal): tipy s dôverou pod 70 % alebo hodnotou pod +5 % sa do štatistík nerátajú (aj staré, v databáze ostávajú). Návrat: false (aj app.js). */
const RETRO_1215 = true;
function failsRules1215(t: SavedTip): boolean {
  if (!RETRO_1215 || (t.legs && t.legs.length) || typeof t.probability !== "number") return false;
  return t.probability < 59.95; // 15. 12. 22:18 Michal: pod 60 % alebo hodnota pod +5 %
}
function statsTips(tips: SavedTip[]): SavedTip[] {
  // Tipy „Len sledovať“ (napr. Liga majstrov na skúšku) sa vyhodnocujú, ale nerátajú sa
  // do štatistík, na web ani do vyhodnotení pre členov.
  // Tip doplnený po výkope zo „Všetkých zápasov – automaticky“: klientom nikdy neprišiel, od 4. 11. 2026
  // (Michal) sa do štatistík neráta vôbec (predtým len pri SALES_OPEN=true).
  // 5. 11. 2026 (Michal): znova sa ráta normálne, ak prejde pravidlami – nerátá sa až po spustení predaja (SALES_OPEN=true).
  const salesOpen = process.env.SALES_OPEN === "true";
  return dedupeTips(tips).filter((t) => !isExcludedMarketTip(t) && !t.watchOnly && !(t.lateAdd && salesOpen) && !isRemovedLeagueTip(t) && !failsRules1124(t) && !failsRules1215(t));
}

/**
 * 2. 11. 2026 (Michal): tipy zo súťaží, ktoré už nie sú v LEAGUE_PRESETS (Eredivisie, Portugalsko, Belgicko,
 * Turecko, Dánsko, Škótsko, Rumunsko, staršie Európska liga, Chance Liga…), sa nerátajú do štatistík,
 * na web ani do súhrnov. V Histórii tipov ostávajú so značkou „vyradená súťaž“ – nič sa nemaže,
 * stačí vrátiť ligu do LEAGUE_PRESETS a tipy sa znova rátajú. Tikety (legs) sa nevyraďujú.
 */
/** Rohy a karty bez kurzu z API (1. 1. 2027, Michal): klientom len do dôvery NO_ODDS_MAX_PROBABILITY, ako predictor.ts. */
const NO_ODDS_MARKET_RE = /^(Rohy|Karty)( domácich| hostí)?$/;
function isFarLineTip(market: string, probability: number): boolean {
  return NO_ODDS_MARKET_RE.test(market) && probability > NO_ODDS_MAX_PROBABILITY;
}

// 2. 11. 2026 15:15 (Michal): všetky súťaže vrátené a staré tipy sa majú rátať ako predtým → vypnuté.
const HIDE_REMOVED_LEAGUE_TIPS = true;
function isRemovedLeagueTip(t: SavedTip): boolean {
  if (!HIDE_REMOVED_LEAGUE_TIPS) return false;
  if (t.legs && t.legs.length) return false;
  if (!t.leagueId) return false;
  const preset = LEAGUE_PRESETS.find((l) => l.id === t.leagueId);
  if (!preset) return true;
  // Súťaž vrátená do projektu – staré tipy z obdobia, keď vyradená bola, sa nerátajú (len nové od dátumu návratu).
  if (preset.since && t.matchDate && t.matchDate.slice(0, 10) < preset.since) return true;
  return false;
}

/**
 * Duplicity (1. 11. 2026): ten istý tip (zápas + trh + tip) uložený viackrát – napr. po „Analyzovať znova“
 * v Tipoch dňa pred poistkou z 31. 10. – sa ráta len raz. Ostáva tip poslaný do Telegramu, potom zverejnený
 * (nie len sledovaný), potom ten uložený skôr. Nič sa nemaže.
 */
export function dedupeTips(tips: SavedTip[]): SavedTip[] {
  const rank = (t: SavedTip) => [t.telegramMessages?.length ? 0 : 1, t.watchOnly ? 1 : 0, new Date(t.savedAt).getTime() || 0];
  const best = new Map<string, SavedTip>();
  for (const t of tips) {
    if ((t.legs && t.legs.length) || !(Number(t.fixtureId) > 0)) continue;
    const k = `${t.fixtureId}|${t.market}|${t.selection}`;
    const cur = best.get(k);
    if (!cur) { best.set(k, t); continue; }
    const a = rank(t), b = rank(cur);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { if (a[i] < b[i]) best.set(k, t); break; }
  }
  return tips.filter((t) => (t.legs && t.legs.length) || !(Number(t.fixtureId) > 0) || best.get(`${t.fixtureId}|${t.market}|${t.selection}`) === t);
}

/** Súhrn tipov pri rovnakom vklade 1 jednotka na tip (zisk a ROI len z tipov s kurzom). */
function summarizeTips(list: SavedTip[]) {
  const resolved = list.filter((t) => t.status === "won" || t.status === "lost");
  const won = resolved.filter((t) => t.status === "won").length;
  const withOdds = resolved.filter((t) => typeof t.odds === "number" && t.odds > 1);
  const profit = withOdds.reduce((sum, t) => sum + (t.status === "won" ? t.odds! - 1 : -1), 0);
  return {
    totalResolved: resolved.length,
    won,
    winRate: resolved.length > 0 ? Math.round((won / resolved.length) * 100) : null,
    withOdds: withOdds.length,
    profit: Math.round(profit * 100) / 100,
    roi: withOdds.length > 0 ? Math.round((profit / withOdds.length) * 1000) / 10 : null,
  };
}

/**
 * Výsledky po mesiacoch (podľa dňa zápasu v slovenskom čase), najstarší prvý. Rovnaké čísla ukazuje
 * web (stránka Výsledky) aj garancia „mesiac v strate = mesiac zadarmo“.
 */
function monthlyResults(tips: SavedTip[]) {
  const resolvedAll = statsTips(tips).filter((t) => t.status === "won" || t.status === "lost");
  const monthGroups = new Map<string, SavedTip[]>();
  for (const t of resolvedAll) {
    const mk = (tipDayKey(t) ?? "").slice(0, 7);
    if (!mk) continue;
    if (!monthGroups.has(mk)) monthGroups.set(mk, []);
    monthGroups.get(mk)!.push(t);
  }
  return Array.from(monthGroups.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([key, list]) => ({ key, ...summarizeTips(list) }));
}

/** Pohárové súťaže: tímy v nich hrajú málo zápasov, ale v domácej lige majú dosť dát. */
const CUP_LEAGUE_IDS = [2, 848]; // Liga majstrov, Konferenčná liga. // 26. 11. 2026 21:00 (Michal): Európska liga (3) VYŇATÁ – štatistiky len z nej samej, ako bežná liga

/**
 * TIPREX (18. 11. 2026, Michal): ďalšie súťaže LEN pre TIPREX – TipRadar ani ARBREX ich nepoužívajú.
 * Tip z nich vznikne len vtedy, keď presne ten tip ponúkajú aspoň 3 známe zahraničné stávkovky (src/tiprex.ts).
 */
const TIPREX_EXTRA_LEAGUES: { id: number; name: string; country: string }[] = [
  // 26. 11. 2026: Európska liga je späť v TipRadare (LEAGUE_PRESETS), TIPREX ju berie odtiaľ.
  { id: 62, name: "Ligue 2", country: "Francúzsko" }, // 22. 11. 2026: z TipRadaru vyradená, TIPREX ju berie ďalej
  { id: 94, name: "Primeira Liga", country: "Portugalsko" }, // 22. 11. 2026: z TipRadaru vyradená, TIPREX ju berie ďalej
  { id: 848, name: "UEFA Conference League", country: "Európa" },
  { id: 136, name: "Serie B", country: "Taliansko" },
  { id: 41, name: "League One", country: "Anglicko" },
  { id: 218, name: "Bundesliga", country: "Rakúsko" },
  { id: 207, name: "Super League", country: "Švajčiarsko" },
  { id: 197, name: "Super League 1", country: "Grécko" },
  { id: 106, name: "Ekstraklasa", country: "Poľsko" },
  { id: 345, name: "Chance Liga", country: "Česko" },
  { id: 210, name: "HNL", country: "Chorvátsko" },
  { id: 253, name: "MLS", country: "USA" },
  { id: 71, name: "Serie A", country: "Brazília" },
  { id: 128, name: "Liga Profesional", country: "Argentína" },
  { id: 262, name: "Liga MX", country: "Mexiko" },
  { id: 307, name: "Pro League", country: "Saudská Arábia" },
  { id: 98, name: "J1 League", country: "Japonsko" },
];

const LEAGUE_PRESETS: LeaguePreset[] = [
  // 22. 11. 2026 0:25 Michal 7 súťaží vyradil, o 0:27 VRÁTIL aj s tipmi – 17 súťaží.
  // 10. 11. 2026 (Michal): + ženská Liga majstrov (525) a Liga národov (5) – 18 súťaží.
  // 8. 11. 2026 22:16 (Michal): Rumunská Liga I ODSTRÁNENÁ – 16 súťaží; jej tipy sa nerátajú (HIDE_REMOVED_LEAGUE_TIPS).
  // 5. 11. 2026 19:45 (Michal): Európska liga a Konferenčná liga ODSTRÁNENÉ – späť 17 súťaží (ich tipy sa nerátajú, HIDE_REMOVED_LEAGUE_TIPS).
  // 2. 11. 2026 15:15 (Michal): vrátených všetkých 17 súťaží (ráno skúšobne 10).
  // 30. 10. 2026 večer (Michal): 17 súťaží – pribudlo 5 najvyšších líg Belgicko, Turecko, Dánsko,
  // Škótsko, Rumunsko (v Trhoch v ligách 5/7 trhov), tipy normálne medzi odporúčané.
  // 30. 10. 2026 dopoludnia (Michalovo rozhodnutie, podľa nástroja Trhy v ligách): 12 súťaží – 7 najvyšších líg,
  // 4 druhé ligy a Liga majstrov. Belgicko, Škótsko a Serie B vyradené (Serie B má kurzy len na góly).
  // (Predtým v ten deň Chance Liga a Niké liga nahradené Belgickom a Škótskom.)
  // Odstránené: Európska liga, Belgicko, Turecko, Poľsko (a skúšané Rakúsko, Švajčiarsko, Dánsko, Škótsko, Chorvátsko).
  { id: 39, name: "Premier League", country: "Anglicko" },
  { id: 140, name: "La Liga", country: "Španielsko" },
  { id: 135, name: "Serie A", country: "Taliansko" },
  { id: 78, name: "Bundesliga", country: "Nemecko" },
  { id: 61, name: "Ligue 1", country: "Francúzsko" },
  { id: 88, name: "Eredivisie", country: "Holandsko" },
  // 22. 11. 2026 20:10 (Michal): Primeira Liga VYRADENÁ (3 z 6, −3,0 j.) – 15 súťaží; tipy sa nerátajú. TIPREX ju má v extras.
  { id: 144, name: "Jupiler Pro League", country: "Belgicko" },
  { id: 203, name: "Süper Lig", country: "Turecko" },
  { id: 119, name: "Superliga", country: "Dánsko" },
  { id: 179, name: "Premiership", country: "Škótsko" },
  { id: 40, name: "Championship", country: "Anglicko" },
  { id: 79, name: "2. Bundesliga", country: "Nemecko" },
  { id: 141, name: "Segunda División", country: "Španielsko" },
  // 22. 11. 2026 20:04 (Michal): Ligue 2 VYRADENÁ (1 tip, prehra) – 16 súťaží; tipy sa nerátajú (isRemovedLeagueTip). TIPREX ju má v extras.
  { id: 2, name: "UEFA Champions League", country: "Európa" },
  // 26. 11. 2026 (Michal): Európska liga VRÁTENÁ – aj jej staré tipy sa znova rátajú do štatistík. 
  // 21:00: štatistiky len z Európskej ligy (nie je v CUP_LEAGUE_IDS); vzájomné zápasy ako ostatné súťaže (H2H_MIN v predictor.ts).
  { id: 3, name: "UEFA Europa League", country: "Európa" },
  // 10. 11. 2026 (Michal): pridaná ženská Liga majstrov a znova Liga národov – 18 súťaží.
  // Liga národov bola 6. 10. 2026 odstránená; jej staré tipy (pred 10. 11.) sa nerátajú (since).
  // Bežné pravidlá platia: tím s <3 zápasmi v sezóne súťaže sa neodporúča, pri <5 kurz aspoň od 2 stávkoviek,
  // tip len so skutočným kurzom stávkoviek.
  // 18. 11. 2026 23:21 (Michal): ženská Liga majstrov (525) VYRADENÁ – 3 tipy, 2 nevyšli; jej tipy sa nerátajú (isRemovedLeagueTip). 17 súťaží.
  { id: 5, name: "UEFA Nations League", country: "Európa", since: "2026-11-10" },
];

/**
 * Voliteľná ochrana heslom (HTTP Basic Auth). Ak nenastavíš APP_USER a
 * APP_PASSWORD, appka beží bez hesla.
 */
/** Porovnanie reťazcov v konštantnom čase (heslo sa nedá uhádnuť podľa rýchlosti odpovede). */
function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function basicAuth(req: Request, res: Response, next: NextFunction): void {
  // Telegram servery a verejná prezentačná stránka volajú tieto endpointy
  // priamo, bez znalosti hesla appky - musia zostať verejne prístupné.
  if (
    req.path === "/api/telegram/webhook" ||
    req.path === "/health" ||
    req.path === "/api/public/track-record" ||
    req.path === "/api/public/vip-seats" ||
    req.path === "/api/public/h2h-retro" ||
    req.path === "/api/public/waitlist" ||
    req.path === "/api/public/hit" ||
    req.path.startsWith("/api/public/slip/") ||
    req.path === "/prezentacia" ||
    req.path === "/prezentacia/"
  ) {
    next();
    return;
  }

  const user = process.env.APP_USER;
  const pass = process.env.APP_PASSWORD;
  if (!user || !pass) {
    next();
    return;
  }

  const header = req.headers.authorization ?? "";
  const token = header.split(" ")[1] ?? "";
  const decoded = Buffer.from(token, "base64").toString("utf-8");
  // Heslo môže obsahovať dvojbodku – delíme len podľa prvej.
  const sep = decoded.indexOf(":");
  const u = sep >= 0 ? decoded.slice(0, sep) : decoded;
  const p = sep >= 0 ? decoded.slice(sep + 1) : "";

  if (safeEqual(u, user) && safeEqual(p, pass)) {
    next();
    return;
  }

  res.set("WWW-Authenticate", TIPRION_HOSTS.includes((req.hostname || "").toLowerCase()) ? 'Basic realm="TIPRION"' : 'Basic realm="TipRadar"');
  res.status(401).send("Autentifikácia zlyhala.");
}

// Vlastná doména: tipradar.eu (a www) zobrazuje priamo prezentačnú stránku bez hesla,
// appka s heslom beží na app.tipradar.eu (adresa .onrender.com na ňu presmeruje).
const LANDING_HOSTS = (process.env.LANDING_HOSTS || "tipradar.eu,www.tipradar.eu")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

// Stará adresa *.onrender.com: návštevníkov stránok trvalo (301) presmerujeme na
// vlastnú doménu – úvod a podstránky na tipradar.eu, všetko ostatné na app.tipradar.eu.
// API (vrátane Telegram webhooku a synchronizácie Mac appky), /health a POST
// požiadavky necháme bez zmeny, aby nič neprestalo fungovať.
app.use((req, res, next) => {
  const host = (req.hostname || "").toLowerCase();
  const isPage = (req.method === "GET" || req.method === "HEAD") && !req.path.startsWith("/api/") && req.path !== "/health";
  if (!host.endsWith(".onrender.com") || !isPage) {
    next();
    return;
  }
  const toLanding = ["/", "/video", "/video/", "/kurz", "/kurz/", "/metoda", "/metoda/", "/vysledky", "/vysledky/", "/otazky", "/otazky/", "/formular", "/formular/", "/o-mne", "/o-mne/", "/clenstvo", "/clenstvo/", "/zaplatit", "/platba"].includes(req.path);
  res.redirect(301, (toLanding ? "https://tipradar.eu" : "https://app.tipradar.eu") + req.originalUrl);
});

// ---- TIPREX – verejný anglický web tiprex.eu (18. 11. 2026), bez hesla ----
// Doména tiprex.eu (a www) ukazuje len landing-tiprex/; náhľad pred prepojením domény: app.tipradar.eu/tiprex-web.
const TIPREX_HOSTS = (process.env.TIPREX_HOSTS || "tiprex.eu,www.tiprex.eu").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
const TIPREX_LANDING = path.join(__dirname, "..", "landing-tiprex");
app.get("/api/tiprex-public/stats", async (_req, res) => {
  try { res.set("Cache-Control", "public, max-age=300"); res.json(await tiprexPublicStats()); }
  catch { res.status(500).json({ error: "Stats are temporarily unavailable." }); }
});
app.post("/api/tiprex-public/waitlist", express.json({ limit: "5kb" }), async (req, res) => {
  try {
    const b = req.body ?? {};
    const email = String(b.email ?? "").trim();
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(email)) { res.status(400).json({ error: "Please enter a valid e-mail address." }); return; }
    const isNew = await addTiprexWaitlist(email, String(b.telegram ?? ""), String(b.country ?? ""));
    if (isNew) {
      const n = await tiprexWaitlistCount().catch(() => 0);
      const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      void tiprionAlert(`⭐ <b>TIPRION – nový záujemca</b>\n${esc(email)}${b.telegram ? `\nTelegram: ${esc(String(b.telegram).slice(0, 64))}` : ""}${b.country ? `\nKrajina: ${esc(String(b.country).slice(0, 64))}` : ""}\n\nV poradovníku spolu: ${n}`).catch(() => {});
    }
    res.json({ ok: true, already: !isNew });
  } catch {
    res.status(500).json({ error: "Something went wrong. Please try again later." });
  }
});
// 6. 12. 2026 (Michal): nový názov TIPRION – verejný web tiprion.com (a www) ukazuje landing-tiprion/; náhľad app.tipradar.eu/tiprion-web/.
// Starý tiprex.eu presmeruje na tiprion.com. API (stats, waitlist) ostáva pod /api/tiprex-public/.
const TIPRION_HOSTS = (process.env.TIPRION_HOSTS || "tiprion.com,www.tiprion.com,app.tiprion.com").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
const TIPRION_LANDING = path.join(__dirname, "..", "landing-tiprion");
app.use((req, res, next) => {
  const host = (req.hostname || "").toLowerCase();
  if (TIPREX_HOSTS.includes(host) && !req.path.startsWith("/api/tiprex-public/")) { res.redirect(301, "https://tiprion.com/"); return; }
  // 6. 12. 2026: app.tiprion.com = appka TIPRION (ako app.tipradar.eu), úvodná stránka = /app
  if (host === "app.tiprion.com" && (req.path === "/" || req.path === "/index.html")) { req.url = "/app"; }
  if (!TIPRION_HOSTS.includes(host)) { next(); return; }
  if (req.path.startsWith("/api/tiprex-public/")) { next(); return; }
  // 6. 12. 2026 (Michal): vlastná appka TIPRION na tiprion.com/app (heslo ako app.tipradar.eu) – len stránka TIPRION, jej bank a API.
  const isBank = req.path === "/bank" || req.path === "/bank/" || req.path === "/api/virtual-bank";
  if (isBank && String(req.query.src ?? "") !== "tiprex") { res.status(404).end(); return; }
  if (isBank || req.path === "/app" || req.path === "/app/" || req.path === "/api/tiprex" || req.path === "/api/tiprex/v2" || req.path === "/api/tiprex/send" || req.path === "/api/tiprex/send-free" || req.path === "/api/tiprex/send-free-album" || req.path.startsWith("/api/tiprex/telegram") || req.path === "/favicon.svg") { next(); return; }
  if (req.method !== "GET" && req.method !== "HEAD") { res.status(404).end(); return; }
  if (req.path === "/" || req.path === "/index.html") {
    res.set("Cache-Control", "no-cache"); res.sendFile(path.join(TIPRION_LANDING, "index.html"));
    return;
  }
  express.static(TIPRION_LANDING, { maxAge: "7d", index: false })(req, res, () => res.redirect(302, "/"));
});
app.use("/tiprion-web", express.static(TIPRION_LANDING, { maxAge: "1h", setHeaders: (res, fp) => { if (fp.endsWith(".html")) res.setHeader("Cache-Control", "no-cache"); } }));
app.use((req, res, next) => {
  if (!TIPREX_HOSTS.includes((req.hostname || "").toLowerCase())) { next(); return; }
  if (req.path.startsWith("/api/tiprex-public/")) { next(); return; }
  if (req.method !== "GET" && req.method !== "HEAD") { res.status(404).end(); return; }
  if (req.path === "/" || req.path === "/index.html") {
    res.set("Cache-Control", "no-cache"); res.sendFile(path.join(TIPREX_LANDING, "index.html"));
    return;
  }
  // obrázky a ikony webu; všetko ostatné (appka TipRadaru, API) na tiprex.eu nie je
  express.static(TIPREX_LANDING, { maxAge: "7d", index: false })(req, res, () => res.redirect(302, "/"));
});
app.use("/tiprex-web", express.static(TIPREX_LANDING, { maxAge: "1h", setHeaders: (res, fp) => { if (fp.endsWith(".html")) res.setHeader("Cache-Control", "no-cache"); } })); // 20. 11. 2026: stránka bez 1 h cache, aby sa zmeny ukázali hneď // náhľad (za heslom appky nižšie by nebol – preto len statické súbory)

app.get("/", (req, res, next) => {
  if (LANDING_HOSTS.includes((req.hostname || "").toLowerCase())) {
    res.set("Cache-Control", "no-cache"); res.sendFile(path.join(__dirname, "..", "landing", "index.html"));
    return;
  }
  next();
});
// Video prezentácia bola zrušená – staré odkazy na /video presmeruje na úvod.
app.get(["/video", "/video/"], (_req, res) => {
  res.redirect(301, "/");
});
// Podstránky prezentácie (tipradar.eu/metoda, /vysledky, /otazky, /formular) – bez hesla.
// Je to ten istý súbor ako úvod, podľa adresy sa v ňom zobrazí iná časť.
// tipradar.eu/clenstvo = samostatná stránka Členstvo (aj odkazy z Instagramu a Telegramu).
// /metoda (29. 10. 2026) zrušená – bola kópia úvodu, staré odkazy vedú na úvod.
app.get(["/metoda", "/metoda/"], (_req, res) => res.redirect(301, "/"));
app.get(["/vysledky", "/vysledky/", "/otazky", "/otazky/", "/formular", "/formular/", "/o-mne", "/o-mne/", "/clenstvo", "/clenstvo/"], (_req, res) => {
  res.set("Cache-Control", "no-cache"); res.sendFile(path.join(__dirname, "..", "landing", "index.html"));
});
// ---- Platba za členstvo (prevod cez QR kód) – bez hesla ----
/** Členstvá sú bez obmedzenia miest – čísla slúžia len na prehľad (aktívni členovia a poradovník). */
type TermSeats = Record<SellableTerm, { occupied: number; total: null; left: null }>;
/** Plán z bota (t.me/…?start=…) → členstvo: c50 … c250 = posuvník na webe (Štart / Premium / VIP / Gold / Platinum). Staré odkazy:
 *  stat / start = Štart, seria = Premium, vip = VIP, gold = Gold, platinum / onyx / sampion = Platinum. Rovnako v src/telegram.ts (PLAN_TERM). */
// 11. 11. 2026: všetky odkazy (aj staré c30 / c100) vedú na jediné členstvo VIP Klub.
const LEAD_PLAN_TERM: Record<string, SellableTerm> = Object.fromEntries(["stat", "start", "seria", "vip", "gold", "platinum", "onyx", "sampion", "klub", "c30", "c50", "c75", "c80", "c100", "c120", "c150", "c200", "c250", "mesiac", "mesacne", "b30", "b50", "b100"].map((k) => [k, planKeyTerm(k)])) as Record<string, SellableTerm>; // 19. 11. 2026: mesačné členstvo
for (const k of Object.keys(LEAD_PLAN_TERM)) LEAD_PLAN_TERM[k + "_waitlist"] = LEAD_PLAN_TERM[k];
/** Aktívni členovia (členstvo ešte neskončilo) podľa členstva + záujemcovia v poradovníku (pred spustením predaja). */
async function termSeats(): Promise<TermSeats> {
  const subs = await listSubscribers();
  const statuses = await memberStatuses(subs);
  const active = subs.filter((s) => statuses.get(s.id)?.active);
  const count = Object.fromEntries(SELLABLE_TERMS.map((t) => [t, 0])) as Record<SellableTerm, number>;
  for (const s of active) {
    const t = sellableTerm(memberTerm(s));
    if (t) count[t]++;
  }
  if (process.env.SALES_OPEN !== "true") {
    const members = new Set(active.map((s) => String(s.telegramChatId || "")).filter(Boolean));
    for (const l of await listLeads().catch(() => [])) {
      const t = LEAD_PLAN_TERM[l.plan];
      if (t && !members.has(String(l.chatId))) count[t]++;
    }
  }
  const row = (n: number) => ({ occupied: n, total: null, left: null });
  return Object.fromEntries(SELLABLE_TERMS.map((t) => [t, row(count[t])])) as TermSeats;
}
/** Vracanie peňazí po prvých 20 tipoch (zrušené 2. 11. 2026). */
const REFUND_ON = false;
const BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || "TipRadarAiBot";

// tipradar.eu/zaplatit?term=p50|p100|p150|p200|p250 (&c=Telegram ID z bota; staré odkazy prevedie sellableTerm) → založí platbu a presmeruje na stránku s QR kódom.
app.get("/zaplatit", async (req, res) => {
  const term = sellableTerm(String(req.query.term ?? ""));
  const c = String(req.query.c ?? "");
  if (!paymentsEnabled() || !term) {
    res.redirect(302, "/clenstvo");
    return;
  }
  try {
    const chatId = /^\d{3,20}$/.test(c) ? c : undefined;
    const p = await createBankPayment(term, chatId);
    res.redirect(303, `/platba?t=${p.token}`);
  } catch (err: any) {
    console.error("Platbu sa nepodarilo pripraviť:", err?.response?.data ?? err?.message ?? err);
    res.status(502).send(paymentPage("Platba sa teraz nedá spustiť", "Skúste to, prosím, o chvíľu znova. Ak to nepôjde, napíšte mi na Telegram a vyriešime to.", `https://t.me/${BOT_USERNAME}`, "Napísať na Telegram"));
  }
});

// Platba prevodom: QR kód PAY by square + údaje na skopírovanie + tlačidlo „Zaplatil som" (do Telegramu).
app.get("/platba", async (req, res) => {
  const token = String(req.query.t ?? "");
  try {
    const p = await getPayment(token);
    if (!p || p.method !== "bank") {
      res.status(404).send(paymentPage("Platbu sme nenašli", "Vyberte si, prosím, členstvo znova.", "/clenstvo", "Späť na členstvo"));
      return;
    }
    if (p.status === "cancelled") {
      res.send(paymentPage("Platba bola zrušená", "Ak chcete členstvo, vyberte si ho, prosím, znova.", "/clenstvo", "Späť na členstvo"));
      return;
    }
    const tg = `https://t.me/${BOT_USERNAME}?start=paid_${p.token}`;
    if (p.status !== "pending") {
      res.send(paymentPage("Platba prijatá, ďakujem!", `${termLabel(p.term)} TipRadar je zaplatené. Pozvánku do súkromného kanála nájdete v Telegrame.`, tg, "Otvoriť Telegram"));
      return;
    }
    if (!BANK.iban || !BANK.name) {
      res.status(503).send(paymentPage("Platba sa teraz nedá spustiť", "Napíšte mi, prosím, na Telegram a vyriešime to.", `https://t.me/${BOT_USERNAME}`, "Napísať na Telegram"));
      return;
    }
    const price = PAY_TERMS[p.term].price;
    const qrText = payBySquareString({ iban: BANK.iban, bic: BANK.bic, amount: price, variableSymbol: p.vs || "", note: bankNote(p.term), beneficiaryName: BANK.name });
    const svg = await QRCode.toString(qrText, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#0C0B0A", light: "#FFFFFF" } });
    const png = await QRCode.toDataURL(qrText, { errorCorrectionLevel: "M", margin: 3, width: 720, color: { dark: "#0C0B0A", light: "#FFFFFF" } });
    res.set("Cache-Control", "no-store");
    res.send(bankPage(p, price, svg, png, tg));
  } catch (err: any) {
    console.error("Stránka platby zlyhala:", err?.message ?? err);
    res.status(502).send(paymentPage("Platba sa teraz nedá zobraziť", "Skúste stránku obnoviť. Ak to nepôjde, napíšte mi na Telegram.", `https://t.me/${BOT_USERNAME}`, "Napísať na Telegram"));
  }
});

function bankPage(p: Payment, price: number, svg: string, png: string, tg: string): string {
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const ibanNice = BANK.iban.replace(/(.{4})/g, "$1 ").trim();
  const term = termLabel(p.term);
  const row = (label: string, value: string, copy: string) =>
    `<div class="row"><span class="k">${esc(label)}</span><span class="v">${esc(value)}</span><button type="button" class="cp" data-copy="${esc(copy)}">Kopírovať</button></div>`;
  return `<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Platba prevodom · TipRadar</title>
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@700;800&display=swap">
<style>html{font-size-adjust:.5}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:repeating-linear-gradient(90deg,rgba(217,192,138,.035) 0 1px,transparent 1px 64px),#120E0A;color:#F4EEE2;font-family:'Barlow',Arial,sans-serif;font-weight:500;padding:32px 16px}
.box{max-width:560px;margin:0 auto;border:1px solid rgba(217,192,138,.3);border-radius:20px;background:#1D1711;padding:40px 32px}
.lab{font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#D9C08A;font-weight:600;text-align:center}
h1{font-family:'Barlow Condensed',Arial,sans-serif;font-weight:800;font-size:40px;letter-spacing:.01em;text-transform:uppercase;margin:12px 0 6px;line-height:1.15;text-align:center}
.price{font-family:'Barlow Condensed',Arial,sans-serif;font-weight:800;font-size:56px;text-align:center;margin:4px 0 22px;color:#D9C08A}
.step{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#D9C08A;font-weight:700;margin:26px 0 12px}
p{color:#BFB6A6;font-size:15px;line-height:1.6;margin:0 0 14px}
.qr{background:#fff;border-radius:14px;padding:18px;width:260px;max-width:100%;margin:0 auto 12px;border:1px solid #D9C08A}.qr svg{display:block;width:100%;height:auto}
.center{text-align:center}
.save{display:inline-block;color:#D9C08A;font-size:14px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.rows{border-top:1px solid rgba(217,192,138,.2)}
.row{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid rgba(217,192,138,.2)}
.k{flex:0 0 118px;color:#8C8476;font-size:13px}.v{flex:1;font-weight:600;font-size:15px;word-break:break-word}
.cp{flex:0 0 auto;border-radius:999px;background:transparent;border:1px solid rgba(217,192,138,.5);color:#D9C08A;font:700 12px 'Barlow',Arial,sans-serif;padding:7px 10px;cursor:pointer}
.cp.ok{border-color:#7FBF9A;color:#7FBF9A}
a.btn{display:block;text-align:center;border-radius:999px;background:#D9C08A;color:#17130A;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:.12em;text-transform:uppercase;padding:17px 20px;margin-top:6px}
.small{font-size:13px;color:#8C8476}
a.back{display:block;text-align:center;margin-top:22px;color:#8C8476;font-size:14px}
.gar{margin:18px 0 0;padding:14px 16px;border-radius:14px;border:1px solid rgba(217,192,138,.45);background:rgba(217,192,138,.08);color:#F4EEE2;font-size:14px;text-align:center}.gar b{display:block;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#D9C08A;margin-bottom:4px}
@media(max-width:480px){.box{padding:30px 18px}.k{flex-basis:96px}h1{font-size:28px}}</style></head>
<body><div class="box">
<div class="lab">TipRadar ${esc(term)}</div>
<h1>Platba prevodom</h1>
<div class="price">${price} €</div>
<div class="step">1. Zaplaťte cez QR kód</div>
<p>Otvorte appku svojej banky, zvoľte platbu cez QR kód a naskenujte ho. Všetky údaje sa vyplnia samy.</p>
<div class="qr">${svg}</div>
<p class="center small">Platíte z tohto mobilu? <a class="save" href="${png}" download="tipradar-platba-${esc(p.vs || "")}.png">Uložte si QR kód</a> a v appke banky ho načítajte z galérie alebo údaje skopírujte:</p>
<div class="rows">
${row("Suma", `${price},00 €`, `${price},00`)}
${row("IBAN", ibanNice, BANK.iban)}
${row("Variabilný symbol", p.vs || "", p.vs || "")}
${row("Príjemca", BANK.name, BANK.name)}
${row("Správa", bankNote(p.term), bankNote(p.term))}
</div>
<p class="small" style="margin-top:12px">Variabilný symbol je len váš, podľa neho platbu spoznám.</p>
<div class="step">2. Dajte mi vedieť</div>
<p>Po zaplatení kliknite nižšie. Otvorí sa Telegram a hneď ako platba príde na účet, pošlem vám tam osobnú pozvánku do kanála.</p>
<a class="btn" href="${esc(tg)}">Zaplatil som · pokračovať v Telegrame</a>
<p class="small" style="margin-top:14px">Okamžitá platba príde do pár minút, bežný prevod zvyčajne do jedného pracovného dňa. Tipy sa vám začnú rátať odo dňa, keď platbu potvrdím. Členstvo sa samo nepredlžuje.</p>
<p class="gar"><b>Garancia</b>Ak vaše členstvo skončí v mínuse, dostanete 1 mesiac zadarmo.</p>
<a class="back" href="/clenstvo">Späť na členstvo</a>
</div>
<script>document.querySelectorAll(".cp").forEach(function(b){b.addEventListener("click",function(){var t=b.getAttribute("data-copy");var done=function(){b.textContent="Skopírované";b.classList.add("ok");setTimeout(function(){b.textContent="Kopírovať";b.classList.remove("ok")},1800)};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){prompt("Skopírujte:",t)})}else{prompt("Skopírujte:",t)}})});</script>
</body></html>`;
}

function paymentPage(title: string, text: string, href: string, button: string, refresh = false): string {
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">${refresh ? '<meta http-equiv="refresh" content="4">' : ""}<title>${esc(title)} · TipRadar</title>
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@700;800&display=swap">
<style>html{font-size-adjust:.5}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(90deg,rgba(217,192,138,.035) 0 1px,transparent 1px 64px),#120E0A;color:#F4EEE2;font-family:'Barlow',Arial,sans-serif;font-weight:500;padding:24px;box-sizing:border-box}
.box{max-width:520px;width:100%;border:1px solid rgba(217,192,138,.3);border-radius:20px;padding:48px 36px;text-align:center;background:#1D1711}
.lab{font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#D9C08A;font-weight:600}
h1{font-family:'Barlow Condensed',Arial,sans-serif;font-weight:800;font-size:42px;text-transform:uppercase;letter-spacing:.01em;margin:14px 0 14px;line-height:1.15}
p{color:#BFB6A6;font-size:16px;line-height:1.6;margin:0 0 28px}
a.btn{display:inline-block;border-radius:999px;background:#D9C08A;color:#17130A;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:.14em;text-transform:uppercase;padding:16px 28px}
a.back{display:block;margin-top:22px;color:#8C8476;font-size:14px}</style></head>
<body><div class="box"><div class="lab">Členstvo TipRadar</div><h1>${esc(title)}</h1><p>${esc(text)}</p>
${href ? `<a class="btn" href="${esc(href)}">${esc(button)}</a>` : ""}<a class="back" href="/">Späť na tipradar.eu</a></div></body></html>`;
}

// Kurz Škola stávkovania sa od 11. 12. 2026 nepredáva (Michal bude o ňom točiť) – predajná stránka tipradar.eu/kurz (99 €) zrušená,
// staré odkazy vedú na úvod. Celý kurz je len za heslom v app.tipradar.eu/skola-stavkovania (Nástroje).
app.get(["/kurz", "/kurz/"], (_req, res) => {
  res.redirect(302, "/");
});
// Ikonka stránky a obrázok náhľadu pri zdieľaní musia byť dostupné aj bez hesla.
app.get(["/favicon.svg", "/favicon-32.png", "/favicon-256.png", "/og-image.png"], (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", req.path.slice(1)));
});

// Slovenské názvy tímov pre webové stránky (10. 11. 2026) – bez hesla, rovnaký slovník ako server a Telegram.
const TEAM_NAMES_JS = teamNamesBrowserScript();
app.get("/team-names-sk.js", (_req, res) => {
  res.type("application/javascript").setHeader("Cache-Control", "public, max-age=3600");
  res.send(TEAM_NAMES_JS);
});

// Obrázky prezentácie (zlaté svetlo v úvode) – bez hesla.
app.use("/obrazky", express.static(path.join(__dirname, "..", "landing", "obrazky"), { maxAge: "30d" }));

// Zásady ochrany osobných údajov (tipradar.eu/ochrana-udajov) – bez hesla.
app.get(["/ochrana-udajov", "/ochrana-udajov/"], (_req, res) => {
  res.set("Cache-Control", "no-cache"); res.sendFile(path.join(__dirname, "..", "landing", "ochrana-udajov.html"));
});

// Formulár „Máte otázku?" na tipradar.eu (bez hesla): meno, e-mail, téma a otázka.
// Uloží sa do zoznamu záujemcov ako „otázka z webu" (nepočíta sa do VIP miest) a admin dostane e-mail (odpoveď ide priamo pisateľovi).
const waitlistHits = new Map<string, number[]>();
// Návštevnosť verejných stránok (bez cookies) – stránka sem pošle zobrazenie alebo kliknutie.
const hitLimiter = new Map<string, { n: number; at: number }>();
app.post("/api/public/hit", express.text({ limit: "2kb", type: "*/*" }), async (req, res) => {
  res.status(204).end();
  try {
    const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "").split(",")[0].trim();
    const ua = String(req.headers["user-agent"] ?? "");
    if (/bot|crawl|spider|preview|headless|lighthouse/i.test(ua)) return;
    // Poistka proti zahlteniu: najviac 60 záznamov za minútu z jednej adresy.
    const now = Date.now();
    const lim = hitLimiter.get(ip);
    if (lim && now - lim.at < 60000) { if (++lim.n > 60) return; } else hitLimiter.set(ip, { n: 1, at: now });
    if (hitLimiter.size > 5000) hitLimiter.clear();
    const body = typeof req.body === "string" && req.body ? JSON.parse(req.body) : {};
    await recordHit({
      page: String(body.p ?? ""),
      source: sourceFrom(String(body.r ?? ""), String(body.u ?? "")),
      click: body.c ? String(body.c) : undefined,
      ip,
      ua,
    });
  } catch { /* návštevnosť nesmie nič pokaziť */ }
});

app.get("/api/stats/visits", async (req, res) => {
  try {
    res.json({ days: await readStats(Number(req.query.days) || 30) });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/public/waitlist", express.json({ limit: "10kb" }), async (req, res) => {
  const ip = String(req.headers["x-forwarded-for"] ?? req.ip ?? "").split(",")[0].trim();
  const now = Date.now();
  const hits = (waitlistHits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  if (hits.length >= 10) {
    res.status(429).json({ error: "Príliš veľa pokusov. Skúste to, prosím, o hodinu." });
    return;
  }
  hits.push(now);
  waitlistHits.set(ip, hits);
  const b = req.body ?? {};
  const clean = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
  if (clean(b.web, 200)) {
    res.json({ ok: true }); // pasca na roboty – tichý úspech
    return;
  }
  const name = clean(b.name, 80);
  const email = clean(b.email, 120).toLowerCase();
  const note = clean(b.note, 500);
  const plan = ["clenstvo", "vip", "premium", "kurz", "spolupraca", "otazka"].includes(b.plan) ? String(b.plan) : "";
  if (name.length < 2) { res.status(400).json({ error: "Napíšte, prosím, svoje meno." }); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { res.status(400).json({ error: "Skontrolujte, prosím, e-mail." }); return; }
  if (!plan) { res.status(400).json({ error: "Vyberte, prosím, čo vás zaujíma." }); return; }
  if (note.length < 3) { res.status(400).json({ error: "Napíšte, prosím, svoju otázku." }); return; }
  if (b.consent !== true) { res.status(400).json({ error: "Bez súhlasu so spracovaním údajov vás nemôžeme zapísať." }); return; }
  try {
    // Otázka z dotazníka sa nepočíta do poradovníka VIP – téma ide len do poznámky.
    const topic = plan === "clenstvo" || plan === "vip" || plan === "premium" ? "Členstvo: " : plan === "kurz" ? "Kurz stávkovania: " : plan === "spolupraca" ? "Spolupráca (50 tipov / 100 €): " : "";
    await recordLead({ chatId: `web:${email}`, plan: "otazka", name, email, note: topic + note, source: "web" });
    const topicLabel = plan === "clenstvo" || plan === "vip" || plan === "premium" ? "Členstvo" : plan === "kurz" ? "Kurz stávkovania (99 €)" : plan === "spolupraca" ? "Spolupráca – 50 tipov za 100 €" : "Všeobecná otázka";
    sendAdminEmail(`Nová správa z formulára na tipradar.eu – ${name}`, [
      ["Meno", name],
      ["E-mail", email],
      ["Téma", topicLabel],
      ["Správa", note],
    ], email).catch(() => {});
    res.json({ ok: true });
  } catch {
    res.status(502).json({ error: "Zápis sa nepodaril. Skúste to, prosím, o chvíľu znova." });
  }
});

// Osobný odkaz na výber dĺžky spolupráce (11. 11. 2026, Michal) – tipradar.eu/spolupraca/KÓD, bez hesla.
// 17. 11. 2026 (Michal): po výbere počtu tipov QR kód platby na presnú sumu – klientovi len pri zapnutom predaji (SALES_OPEN),
// Michal ho vidí vždy v app.tipradar.eu (Spolupráca → QR platba) a môže ho poslať sám.
async function coopPayFor(link: CoopLink | null): Promise<CoopPay | null> {
  if (!link?.choice || !link.vs || !bankEnabled()) return null;
  const price = link.choice.price;
  const note = coopNote(link.choice.tips);
  const qrText = payBySquareString({ iban: BANK.iban, bic: BANK.bic, amount: price, variableSymbol: link.vs, note, beneficiaryName: BANK.name });
  const svg = await QRCode.toString(qrText, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#0C0B0A", light: "#FFFFFF" } });
  const png = await QRCode.toDataURL(qrText, { errorCorrectionLevel: "M", margin: 3, width: 720, color: { dark: "#0C0B0A", light: "#FFFFFF" } });
  return { svg, png, price, iban: BANK.iban, name: BANK.name, vs: link.vs, note };
}
app.get("/spolupraca/:token", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const link = await getCoopLink(String(req.params.token)).catch(() => null);
  const pay = paymentsEnabled() && link && !link.done ? await coopPayFor(link).catch(() => null) : null;
  res.status(link ? 200 : 404).send(coopPage(link, pay));
});
app.post("/api/public/coop/:token", express.json({ limit: "10kb" }), async (req, res) => {
  try {
    const b = req.body ?? {};
    const link = await chooseCoop(String(req.params.token), Number(b.tips), typeof b.contact === "string" ? b.contact : undefined, typeof b.note === "string" ? b.note : undefined);
    if (!link || !link.choice) {
      res.status(400).json({ error: "Výber sa nedá uložiť. Skontrolujte počet tipov (od 50) alebo mi napíšte na Telegram." });
      return;
    }
    const c = link.choice;
    const escT = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    void notifyAdmin(
      `🤝 <b>Spolupráca – výber klienta</b>\n\n${escT(link.name)} si vybral(a) <b>${c.tips} tipov</b> (${c.price} €).` +
        (c.contact ? `\nKontakt: ${escT(c.contact)}` : "") + (c.note ? `\nPoznámka: ${escT(c.note)}` : "") +
        (link.vs ? `\nVariabilný symbol: ${link.vs}` : "") +
        `\n\nZapíšeš v app.tipradar.eu → Nástroje → Spolupráca.`
    ).catch(() => {});
    const pay = paymentsEnabled() ? await coopPayFor(link).catch(() => null) : null;
    res.json({ ok: true, tips: c.tips, price: c.price, ...(pay ? { payHtml: coopPayHtml(pay, c.tips) } : {}) });
  } catch {
    res.status(502).json({ error: "Uloženie sa nepodarilo. Skúste to, prosím, o chvíľu znova." });
  }
});

app.use(basicAuth);
const jsonBody = express.json({ limit: "2mb" });
app.use((req, res, next) => (req.path === "/api/tiprex/send-free-album" ? next() : jsonBody(req, res, next))); // 19. 12. 2026: album výsledkov TIPRION Free má vlastný väčší limit
app.use(express.static(path.join(__dirname, "..", "public")));
// Celý kurz Škola stávkovania (11. 12. 2026, Michal) – len v app.tipradar.eu za heslom, aj PDF na stiahnutie.
app.get(["/skola-stavkovania", "/skola-stavkovania/"], (_req, res) => {
  res.set("Cache-Control", "no-cache"); res.sendFile(path.join(__dirname, "..", "public", "skola-stavkovania.html"));
});

// ---- Virtuálny bank (24. 11. 2026, Michal): počiatočný bank + % vkladu, appka „stavia“ na každý tip pre klientov ----
// Len tipy, ktoré sa rátajú do štatistík (statsTips: bez sledovaných, duplicít a vyradených súťaží). Nič sa nestavia naozaj.
app.get(["/bank", "/bank/"], (_req, res) => {
  res.set("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "..", "public", "bank.html"));
});
function bankDescribe(t: SavedTip) {
  const isTicket = Array.isArray(t.legs) && t.legs.length > 0;
  return {
    match: isTicket ? `Tiket (${plural(t.legs!.length, "zápas", "zápasy", "zápasov")})` : `${translateTeamName(t.homeTeam)} – ${translateTeamName(t.awayTeam)}`,
    bet: isTicket
      ? t.legs!.map((l) => `${translateTeamName(l.homeTeam)} – ${translateTeamName(l.awayTeam)}: ${translateNamesInText(l.selection, l.homeTeam, l.awayTeam)}`).join(" · ")
      : `${t.market}: ${translateNamesInText(t.selection, t.homeTeam, t.awayTeam)}`,
  };
}
// 25. 11. 2026 (Michal): ten istý virtuálny bank aj pre TIPREX (?src=tiprex, vlastné nastavenie v meta virtual_bank_tiprex).
type BankSrc = "tipradar" | "tiprex";
const bankSrcOf = (q: unknown): BankSrc => (String(q ?? "") === "tiprex" ? "tiprex" : "tipradar");
const bankMetaKey = (src: BankSrc) => (src === "tiprex" ? VIRTUAL_BANK_META + "_tiprex" : VIRTUAL_BANK_META);
async function bankTips(src: BankSrc): Promise<SavedTip[]> {
  if (src === "tipradar") return statsTips(await listTips());
  return (await tiprexBankPicks()).map((p) => ({
    id: p.id, fixtureId: p.fixtureId, matchDate: p.matchDate, homeTeam: p.homeTeam, awayTeam: p.awayTeam,
    market: p.market, selection: p.selection, probability: p.p, odds: p.odds, status: p.status,
  } as unknown as SavedTip));
}
const tiprexBankDescribe = (t: SavedTip) => ({ match: `${t.homeTeam} – ${t.awayTeam}`, bet: `${t.market}: ${t.selection}` });
async function virtualBankView(override?: { start: number; pct: number; from: string }, src: BankSrc = "tipradar") {
  const today = dayKeySk(new Date());
  const { settings, saved } = parseBankSettings(await getMeta(bankMetaKey(src)).catch(() => null), today);
  const tips = await bankTips(src);
  const firstDay = tips.map((t) => tipDayKey(t) ?? "").filter(Boolean).sort()[0] ?? today;
  const view = computeVirtualBank(tips, override ?? settings, today, tipDayKey, tipKickMs, src === "tiprex" ? tiprexBankDescribe : bankDescribe);
  return { ...view, saved, savedSettings: settings, firstDay, src };
}
app.get("/api/virtual-bank", async (req, res) => {
  try {
    // Náhľad bez uloženia: ?start=1000&pct=3&from=2026-11-01
    const preview = req.query.start != null ? validBankSettings({ start: req.query.start, pct: req.query.pct, from: req.query.from }) : null;
    res.json(await virtualBankView(preview ?? undefined, bankSrcOf(req.query.src)));
  } catch (err) {
    res.status(500).json({ error: "Virtuálny bank sa nepodarilo načítať: " + (err as Error).message });
  }
});
app.post("/api/virtual-bank", express.json(), async (req, res) => {
  const v = validBankSettings(req.body);
  if (!v) {
    res.status(400).json({ error: "Skontrolujte údaje: bank aspoň 10 €, vklad 0,5 – 20 % a dátum začiatku." });
    return;
  }
  try {
    const src = bankSrcOf(req.query.src);
    await setMeta(bankMetaKey(src), JSON.stringify({ ...v, savedAt: new Date().toISOString() }));
    res.json(await virtualBankView(undefined, src));
  } catch (err) {
    res.status(502).json({ error: "Uloženie sa nepodarilo: " + (err as Error).message });
  }
});

app.get("/api/leagues", (_req, res) => {
  res.json(LEAGUE_PRESETS);
});

/**
 * Trhy v ligách (30. 10. 2026, Michal): ktoré naše druhy stávok stávkovky v lige naozaj ponúkajú.
 * Pre každú ligu sa pozrie na najbližšie zápasy a ich kurzy v API-Football (rovnaký zdroj ako model)
 * a spočíta, pri koľkých zápasoch je trh s kurzom aspoň od MIN_BOOKMAKERS stávkoviek.
 * Okrem súťaží v projekte aj ligy, ktoré by sa dali pridať (alebo sme ich vyradili). Držanie lopty API neponúka nikde.
 */
const COVERAGE_CANDIDATES: (LeaguePreset & { calendar?: boolean })[] = [
  { id: 136, name: "Serie B", country: "Taliansko" },
  { id: 218, name: "Bundesliga", country: "Rakúsko" },
  { id: 207, name: "Super League", country: "Švajčiarsko" },
  { id: 210, name: "HNL", country: "Chorvátsko" },
  { id: 106, name: "Ekstraklasa", country: "Poľsko" },
  { id: 197, name: "Super League 1", country: "Grécko" },
  { id: 345, name: "Chance Liga", country: "Česko" },
  { id: 332, name: "Niké liga", country: "Slovensko" },
  { id: 286, name: "Super Liga", country: "Srbsko" },
  { id: 271, name: "NB I", country: "Maďarsko" },
  { id: 333, name: "Premier League", country: "Ukrajina" },
  { id: 103, name: "Eliteserien", country: "Nórsko", calendar: true },
  { id: 113, name: "Allsvenskan", country: "Švédsko", calendar: true },
];
const COVERAGE_MARKETS: { key: string; label: string; markets: string[] }[] = [
  { key: "goals", label: "Góly v zápase", markets: ["Góly"] },
  { key: "teamGoals", label: "Góly tímu", markets: ["Góly domácich", "Góly hostí"] },
  { key: "corners", label: "Rohy v zápase", markets: ["Rohy"] },
  { key: "teamCorners", label: "Rohy tímu", markets: ["Rohy domácich", "Rohy hostí"] },
  { key: "cards", label: "Karty", markets: ["Karty", "Karty domácich", "Karty hostí"] },
  { key: "shots", label: "Strely na bránu", markets: ["Strely na bránu", "Strely na bránu domácich", "Strely na bránu hostí"] },
  { key: "eachGoals", label: "Góly každého tímu", markets: ["Góly každého tímu"] },
  { key: "totalShots", label: "Strely v zápase", markets: ["Strely v zápase"] },
  { key: "fouls", label: "Fauly", markets: ["Fauly", "Fauly domácich", "Fauly hostí"] },
  { key: "hcp", label: "Handicapy", markets: ["Handicap", "Handicap – rohy", "Handicap – karty", "Handicap – strely na bránu", "Ázijský handicap", "Ázijský handicap – rohy", "Ázijský handicap – karty", "Ázijský handicap – strely na bránu"] },
];
type CoverageRow = { order: number; id: number; name: string; country: string; inProject: boolean; fixtures: number; withOdds: number; markets: Record<string, number>; single: Record<string, number>; betNames: string[]; error?: string };
let coverageJob: { startedAt: string; finishedAt?: string; done: number; total: number; rows: CoverageRow[] } | null = null;
const COVERAGE_FIXTURES = 3;

async function runMarketCoverage() {
  const now = new Date();
  const season = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const leagues = [
    ...LEAGUE_PRESETS.map((l) => ({ ...l, inProject: true, calendar: false })),
    ...COVERAGE_CANDIDATES.map((l) => ({ ...l, inProject: false, calendar: !!l.calendar })),
  ].map((l, order) => ({ ...l, order }));
  const job = { startedAt: now.toISOString(), done: 0, total: leagues.length, rows: [] as CoverageRow[] };
  coverageJob = job;
  const queue = [...leagues];
  const worker = async () => {
    for (let l = queue.shift(); l; l = queue.shift()) {
      const row: CoverageRow = { order: l.order, id: l.id, name: l.name, country: l.country, inProject: l.inProject, fixtures: 0, withOdds: 0, markets: {}, single: {}, betNames: [] };
      try {
        const fixtures = await getFixturesByLeague(l.id, l.calendar ? now.getFullYear() : season, COVERAGE_FIXTURES);
        row.fixtures = fixtures.length;
        for (const f of fixtures) {
          const all = await getFixtureOdds(f.fixtureId);
          const odds = all.filter((o) => o.bookmakers >= MIN_BOOKMAKERS);
          if (!all.length) continue;
          row.withOdds++;
          for (const m of COVERAGE_MARKETS) {
            if (m.markets.some((market) => offeredLines(odds, market).length > 0 || offeredHcpLines(odds, market).length > 0)) row.markets[m.key] = (row.markets[m.key] || 0) + 1;
            // Trh, ktorý ponúka len 1 stávkovka (model ho kvôli MIN_BOOKMAKERS neberie).
            else if (m.markets.some((market) => offeredLines(all, market).length > 0 || offeredHcpLines(all, market).length > 0)) row.single[m.key] = (row.single[m.key] || 0) + 1;
          }
          // Názvy stávok so strelami a faulmi, ako ich API posiela (či ich appka správne rozpozná).
          for (const o of all) {
            if (/shot|foul|handicap/i.test(o.bet) && !row.betNames.includes(o.bet)) row.betNames.push(o.bet);
          }
        }
      } catch (err: any) {
        row.error = String(err?.message ?? err);
      }
      job.rows.push(row);
      job.rows.sort((a, b) => a.order - b.order);
      job.done++;
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  (job as any).finishedAt = new Date().toISOString();
}

// GET = stav posledného prehľadu; POST = spustiť nový (beží na serveri asi 1 – 2 minúty).
app.get("/api/market-coverage", (_req, res) => {
  res.json({ job: coverageJob, markets: COVERAGE_MARKETS.map(({ key, label }) => ({ key, label })) });
});
app.post("/api/market-coverage", (_req, res) => {
  if (coverageJob && !coverageJob.finishedAt) return res.json({ job: coverageJob });
  void runMarketCoverage().catch((err) => console.error("[trhy v ligách]", err));
  res.json({ job: coverageJob });
});

app.get("/api/fixtures", async (req, res) => {
  try {
    const league = parseInt(String(req.query.league ?? ""), 10);
    const season = parseInt(String(req.query.season ?? ""), 10);
    if (Number.isNaN(league) || Number.isNaN(season)) {
      res.status(400).json({ error: "Chýba parameter league alebo season." });
      return;
    }
    const date = String(req.query.date ?? "") || new Date().toISOString().slice(0, 10);
    // Aj odohrané zápasy (1. 11. 2026) – aby sa dal pridať zabudnutý tip aj po skončení.
    const fixtures = await getFixturesByLeague(league, season, 30, date, true);
    res.json(fixtures);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

/**
 * Očakávaná hodnota štatistiky tímu v zápase: priemer toho, čo tím sám robí
 * (napr. koľko rohov získava), a toho, čo súper dovoľuje (koľko rohov púšťa).
 * Ak údaj o súperovi chýba, použije sa len vlastný priemer tímu.
 */
function mixStat(own: number | null | undefined, opponentAllows: number | null | undefined): number | null {
  if (own == null) return opponentAllows ?? null;
  if (opponentAllows == null) return own;
  return (own + opponentAllows) / 2;
}

// ---- Nový model a automatické úpravy trhov (21. 10. 2026) ----
/** Prepínač „tipy vyberá nový model“ (xG, únava, doma/vonku) – v appke jedným klikom. */
const NEW_MODEL_META = "newModelActive";
let newModelCache: { value: boolean; at: number } | null = null;
async function isNewModelActive(): Promise<boolean> {
  if (newModelCache && Date.now() - newModelCache.at < 60 * 1000) return newModelCache.value;
  const value = (await getMeta(NEW_MODEL_META).catch(() => null)) === "1";
  newModelCache = { value, at: Date.now() };
  return value;
}

/**
 * Vypnuté trhy a oprava presnosti podľa ostrých výsledkov (marketHealth.ts). Prepočíta sa
 * najviac raz za 30 minút; pri zmene oproti minulému stavu príde Michalovi správa na Telegram.
 */
const MARKET_STATE_META = "marketAdjustments";
let adjustCache: { value: MarketAdjustments; at: number } | null = null;
let adjustRefresh: Promise<MarketAdjustments> | null = null;
async function getMarketAdjustments(force = false): Promise<MarketAdjustments> {
  if (!force && adjustCache && Date.now() - adjustCache.at < 30 * 60 * 1000) return adjustCache.value;
  if (adjustRefresh) return adjustRefresh;
  adjustRefresh = (async () => {
    try {
      const health = computeMarketHealth(dedupeTips(await listTips()), await listShadow().catch(() => []));
      const next = health.adjustments;
      let prev: MarketAdjustments | null = null;
      try { prev = JSON.parse((await getMeta(MARKET_STATE_META)) ?? "null"); } catch { prev = null; }
      const text = marketChangesText(prev, next, health.rows);
      if (text) {
        await setMeta(MARKET_STATE_META, JSON.stringify(next));
        void notifyAdmin(text);
      }
      adjustCache = { value: next, at: Date.now() };
      return next;
    } catch {
      // pri chybe ostane posledný známy stav (alebo žiadna úprava)
      return adjustCache?.value ?? {};
    } finally {
      adjustRefresh = null;
    }
  })();
  return adjustRefresh;
}

/**
 * Analýza jedného zápasu (rovnaká pre tlačidlo v appke aj kontrolu po zostavách).
 * record = false: nič sa nezapisuje do tichej evidencie ani sledovania (kontrola pred výkopom).
 */
async function analyzeFixture(fixture: any, leagueId: any, season: any, record = true) {

  // Prvá vlna - rovnaké volania, ktoré boli predtým otestované ako stabilné.
  let [homeStats, awayStats, h2h, leagueAvg, homePriors, awayPriors, homeExtStats, awayExtStats] =
    await Promise.all([
      getTeamStatistics(leagueId, season, fixture.homeTeam.id),
      getTeamStatistics(leagueId, season, fixture.awayTeam.id),
      getHeadToHead(fixture.homeTeam.id, fixture.awayTeam.id, 10),
      getLeagueAverages(leagueId, season),
      getHistoricalGoalPriors(leagueId, season, fixture.homeTeam.id),
      getHistoricalGoalPriors(leagueId, season, fixture.awayTeam.id),
      getTeamExtendedStatsAverages(leagueId, season, fixture.homeTeam.id),
      getTeamExtendedStatsAverages(leagueId, season, fixture.awayTeam.id),
    ]);

  // Tím v tejto sezóne súťaže ešte nehral (typicky reprezentácie na začiatku
  // Ligy národov) -> forma z posledných zápasov vo všetkých súťažiach.
  if (!homeStats.form) {
    const form = await getRecentFormAnyCompetition(fixture.homeTeam.id);
    if (form) homeStats = { ...homeStats, form };
  }
  if (!awayStats.form) {
    const form = await getRecentFormAnyCompetition(fixture.awayTeam.id);
    if (form) awayStats = { ...awayStats, form };
  }

  // Liga majstrov a Európska liga (22. 10. 2026, Michalovo rozhodnutie): góly sa počítajú
  // ako v ostatných ligách – z posledných 10 zápasov tímu vo všetkých súťažiach (hlavne
  // domáca liga), prepočítané podľa sily domácich líg. Staré pohárové sezóny sa nepoužijú.
  let cupNote: string | null = null;
  if (CUP_LEAGUE_IDS.includes(Number(leagueId))) {
    const cup = await applyCupGoals(fixture.homeTeam.id, fixture.awayTeam.id, Number(season), leagueAvg, homeStats, awayStats, homeExtStats, awayExtStats);
    ({ homeStats, awayStats } = cup);
    homeExtStats = cup.homeExt;
    awayExtStats = cup.awayExt;
    if (cup.homeOk) homePriors = null;
    if (cup.awayOk) awayPriors = null;
    cupNote = cup.note;
  }

  // Druhá vlna - súpisky hráčov + potvrdená zostava (ak je k dispozícii),
  // spustené AŽ PO prvej vlne.
  const [homePlayers, awayPlayers, lineup, marketOdds0] = await Promise.all([
    getTeamPlayersWithStats(fixture.homeTeam.id, season, leagueId),
    getTeamPlayersWithStats(fixture.awayTeam.id, season, leagueId),
    getFixtureLineupPlayerIds(fixture.fixtureId),
    getFixtureOdds(fixture.fixtureId),
  ]);
  // 13. 12. 2026: pri prázdnych kurzoch (možná chyba API) sa skúsi ešte raz čerstvo – pozri poistku noBookOdds nižšie.
  const marketOdds = marketOdds0.length ? marketOdds0 : await getFixtureOdds(fixture.fixtureId, true).catch(() => marketOdds0);
  const missingPlayers = await getFixtureMissingPlayers(fixture.fixtureId);
  // Rozhodca: z údajov zápasu, inak ho dočítame z API (pri chybe sa jednoducho nepoužije).
  const refereeName = fixture.referee ?? (await getFixtureReferee(fixture.fixtureId).catch(() => null));
  const referee = await getRefereeProfile(Number(leagueId), Number(season), refereeName).catch(() => null);

  // Štatistiky posledných vzájomných zápasov (rohy, karty…) – pri chybe sa jednoducho nepoužijú.
  const h2hStats = await getHeadToHeadStats(h2h, fixture.homeTeam.name, fixture.homeTeam.id).catch(() => []);
  // Liga majstrov: pravidlo „aspoň 3 zápasy v sezóne" podľa všetkých súťaží tímu.
  let seasonGamesAny: number | null = null;
  if (CUP_LEAGUE_IDS.includes(Number(leagueId))) {
    const [h, a] = await Promise.all([
      getSeasonGamesAnyCompetition(fixture.homeTeam.id, season),
      getSeasonGamesAnyCompetition(fixture.awayTeam.id, season),
    ]);
    if (h != null && a != null) seasonGamesAny = Math.min(h, a);
  }
  // Nový model (21. 10. 2026): oddych tímov – pri chybe sa únava jednoducho nepoužije.
  const [restHome, restAway, adjust, useNewModel] = await Promise.all([
    getRestInfo(fixture.homeTeam.id, season, fixture.date).catch(() => null),
    getRestInfo(fixture.awayTeam.id, season, fixture.date).catch(() => null),
    getMarketAdjustments(),
    isNewModelActive(),
  ]);
  const nm = newModelInputs(homeExtStats, awayExtStats, restHome, restAway);
  const extraNow = {
    homeShotsOnGoal: mixStat(homeExtStats.shotsOnGoal, awayExtStats.shotsOnGoalAgainst),
    awayShotsOnGoal: mixStat(awayExtStats.shotsOnGoal, homeExtStats.shotsOnGoalAgainst),
    homeTotalShots: mixStat(homeExtStats.totalShots ?? null, awayExtStats.totalShotsAgainst),
    awayTotalShots: mixStat(awayExtStats.totalShots ?? null, homeExtStats.totalShotsAgainst),
    homeFouls: mixStat(homeExtStats.fouls, awayExtStats.foulsAgainst),
    awayFouls: mixStat(awayExtStats.fouls, homeExtStats.foulsAgainst),
    homeOffsides: mixStat(homeExtStats.offsides, awayExtStats.offsidesAgainst),
    awayOffsides: mixStat(awayExtStats.offsides, homeExtStats.offsidesAgainst),
    homePossession: homeExtStats.possession,
    awayPossession: awayExtStats.possession,
    homeCards: mixStat(homeExtStats.cards, awayExtStats.cardsAgainst),
    awayCards: mixStat(awayExtStats.cards, homeExtStats.cardsAgainst),
    // 24. 11. 2026 (Michal): fauly bez vzájomných zápasov len keď oba tímy majú aspoň 5 zápasov v tejto súťaži.
    foulsLeagueGames: Math.min(homeExtStats.leagueStatGames ?? 0, awayExtStats.leagueStatGames ?? 0),
  };
  // Súčasný a nový model z tých istých údajov; tipy vyberá ten, ktorý je zapnutý.
  const run = (isNew: boolean) => predictMatch(
    fixture,
    homeStats,
    awayStats,
    h2h,
    leagueAvg,
    DEFAULT_WEIGHTS,
    homePriors,
    awayPriors,
    isNew ? nm.homeCorners : mixStat(homeExtStats.corners, awayExtStats.cornersAgainst),
    isNew ? nm.awayCorners : mixStat(awayExtStats.corners, homeExtStats.cornersAgainst),
    homePlayers,
    awayPlayers,
    lineup.homeIds,
    lineup.awayIds,
    isNew ? nm.extra : extraNow,
    marketOdds,
    h2hStats,
    { home: { goalsFor: homeExtStats.goalsFor ?? null, goalsAgainst: homeExtStats.goalsAgainst ?? null, games: homeExtStats.goalsGames ?? 0 }, away: { goalsFor: awayExtStats.goalsFor ?? null, goalsAgainst: awayExtStats.goalsAgainst ?? null, games: awayExtStats.goalsGames ?? 0 } },
    false,
    missingPlayers,
    seasonGamesAny,
    referee,
    lineup,
    isNew ? nm.variant : null,
    adjust
  );
  const current = run(false);
  let novy: ReturnType<typeof predictMatch> | null = null;
  try {
    novy = run(true);
  } catch {
    novy = null; // nový model nesmie zablokovať analýzu
  }
  const result = useNewModel && novy ? novy : current;

  // 13. 12. 2026 (Michal, karta „pridať poistku“): zápas, ku ktorému API nemá ani jeden kurz stávkovky, sa
  // pravdepodobne nehrá (presunutý, API ešte nezapísalo – Twente – Sparta 13. 12. → 6. 2.). Do 48 h pred výkopom
  // sa z neho žiadny tip neponúkne ani neuloží.
  let noBookOdds = false;
  if (!marketOdds.length && new Date(fixture.date).getTime() - Date.now() < 48 * 3600 * 1000) {
    noBookOdds = true;
    for (const k of ["bestBets", "watchBandBets", "lowValueBets"]) if (Array.isArray((result as any)[k])) (result as any)[k] = [];
    (result as any).noBookOdds = true;
    cupNote = (cupNote ? cupNote + " " : "") + "⚠️ Žiadna stávkovka tento zápas neponúka – pravdepodobne je presunutý alebo zrušený, preto bez tipov.";
  }

  // Meranie (20. 10. 2026): pravdepodobnosť stávkoviek (bez marže, ak sú kurzy oboch strán)
  // pre odporúčané aj vyradené tipy – appka ju pri uložení tipu zapíše k nemu.
  const marketDetail = (p: { market: string; selection: string }) =>
    marketOdds && marketOdds.length ? marketProbabilityDetail(marketOdds, p, fixture.homeTeam.name, fixture.awayTeam.name) : null;
  const marketProbs: Record<string, { prob: number; devig: boolean }> = {};
  for (const p of [...((result as any).bestBets ?? []), ...((result as any).lowValueBets ?? []), ...((result as any).watchBandBets ?? [])]) {
    const d = marketDetail(p);
    if (d) marketProbs[`${p.market}|${p.selection}`] = { prob: Math.round(d.prob * 10) / 10, devig: d.devig };
  }
  if (record) {
    // Tichá evidencia vyradených tipov (na pozadí, nič neblokuje): od 20. 10. 2026 všetky
    // dôvody vyradenia (pásmo, hodnota, kurz, rozpor…) pre kandidátov 60 – 85 % s kurzom.
    void recordShadow(
      shadowEntriesFrom(fixture, (result as any).allCandidates ?? [], {
        bestBets: (result as any).bestBets ?? [],
        marketDetail,
        modelVersion: (result as any).modelVersion ?? MODEL_VERSION,
      })
    ).catch(() => {});
    // Tiché sledovanie miešania modelu so stávkovkami (na tipy nemá vplyv).
    // Od 21. 10. 2026 aj odhad nového modelu (xG, únava, doma/vonku) – porovnanie v reporte.
    void recordBlend(blendEntryFrom(fixture, (current as any).allCandidates ?? [], (novy as any)?.allCandidates ?? null)).catch(() => {});
    // Tiché sledovanie tiketu dňa: kandidáti z odporúčaných aj vyradených tipov (na pozadí).
    void recordLegs(
      legCandidatesFrom(fixture, [...((result as any).bestBets ?? []), ...((result as any).lowValueBets ?? [])])
    ).catch(() => {});
  }
  return { result, marketProbs, cupNote, lineup };
}

app.post("/api/analyze", async (req, res) => {
  try {
    const { fixture, leagueId, season } = req.body ?? {};
    if (!fixture || !leagueId || !season) {
      res.status(400).json({ error: "Chýbajú údaje zápasu, ligy alebo sezóny." });
      return;
    }
    const { result, marketProbs, cupNote } = await analyzeFixture(fixture, leagueId, season);
    res.json({ ...result, marketProbs, cupNote });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/squad", async (req, res) => {
  try {
    const teamId = parseInt(String(req.query.teamId ?? ""), 10);
    if (Number.isNaN(teamId)) {
      res.status(400).json({ error: "Chýba parameter teamId." });
      return;
    }
    const squad = await getTeamSquad(teamId);
    res.json(squad);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/player-goal", async (req, res) => {
  try {
    const { playerId, playerName, leagueId, season, teamExpectedGoalsThisMatch, teamSeasonGoalsPerGame } =
      req.body ?? {};
    if (!playerId || !leagueId || !season) {
      res.status(400).json({ error: "Chýbajú údaje hráča, ligy alebo sezóny." });
      return;
    }

    const stats = await getPlayerSeasonStats(playerId, season, leagueId);
    if (!stats) {
      res.status(404).json({
        error: `Pre hráča ${playerName ?? ""} sa nenašli sezónne štatistiky v tejto súťaži (možno málo minút/zápasov).`,
      });
      return;
    }

    const prediction = predictPlayerGoal(
      playerName ?? "",
      playerId,
      stats.goals,
      stats.appearances,
      teamExpectedGoalsThisMatch ?? 0,
      teamSeasonGoalsPerGame ?? 0
    );
    res.json(prediction);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Uložené tipy (spätné vyhodnotenie) ----

/**
 * Kurz pri uložení pre uzatvárací kurz: porovnávame kurz z API pri uložení s kurzom
 * z API pred výkopom (rovnaký zdroj). `odds` je od 17. 10. kurz Michalovej stávkovky.
 */
function clvOpen(t: SavedTip): number | null | undefined {
  return t.apiOdds ?? t.odds;
}

/**
 * Meranie (20. 10. 2026): k novému tipu doplní verziu modelu, čas uloženia pred výkopom
 * a pravdepodobnosť stávkoviek (appka ju posiela z analýzy; ak chýba, dopočíta sa
 * z kurzov v pamäti). Na tip samotný, kurz ani správy v Telegrame to nemá vplyv.
 */
async function addMeasurement(tip: SavedTip): Promise<void> {
  try {
    if (!tip.modelVersion) tip.modelVersion = MODEL_VERSION;
    // Oprava presnosti trhu, ktorá platila pri analýze – aby sa ďalšia oprava počítala z pôvodných percent.
    if (tip.marketCalibration === undefined && !(tip.legs && tip.legs.length)) {
      const cat = marketCategory(tip.market);
      const k = cat ? (await getMarketAdjustments()).calibration?.[cat] : undefined;
      if (typeof k === "number" && k !== 1) tip.marketCalibration = k;
    }
    const kickoff = new Date(tip.matchDate).getTime();
    if (tip.hoursBeforeKickoff === undefined && isFinite(kickoff) && kickoff > Date.now())
      tip.hoursBeforeKickoff = Math.round(((kickoff - Date.now()) / 3600000) * 10) / 10;
    const valid = typeof tip.marketProb === "number" && tip.marketProb > 0 && tip.marketProb < 100;
    if (!valid) {
      delete tip.marketProb;
      delete tip.marketProbDevig;
      if (!(tip.legs && tip.legs.length) && tip.fixtureId > 0 && typeof tip.apiOdds === "number") {
        const odds = await getFixtureOdds(tip.fixtureId);
        const d = odds.length ? marketProbabilityDetail(odds, tip, tip.homeTeam, tip.awayTeam) : null;
        if (d) {
          tip.marketProb = Math.round(d.prob * 10) / 10;
          tip.marketProbDevig = d.devig;
        }
      }
    } else if (typeof tip.marketProbDevig !== "boolean") {
      tip.marketProbDevig = false;
    }
  } catch {
    // meranie nesmie zablokovať uloženie tipu
  }
}

/**
 * 8. 11. 2026: chybová správa aj s odpoveďou služby (Upstash, API-Football, Telegram), aby bolo vidieť príčinu –
 * napr. „Request failed with status code 403 · ERR max requests limit exceeded“. Zapíše sa aj do Logs na Renderi.
 */
function errText(err: any): string {
  const base = err?.message ?? String(err);
  const d = err?.response?.data;
  const detail = typeof d === "string" ? d.slice(0, 300) : d?.error ?? d?.description ?? d?.message;
  const url = String(err?.config?.url ?? "").replace(/^https?:\/\/([^/]+).*$/, "$1");
  const text = `${base}${detail ? ` · ${typeof detail === "string" ? detail : JSON.stringify(detail).slice(0, 300)}` : ""}${url ? ` (${url})` : ""}`;
  console.error("Chyba API:", text);
  return text;
}

/**
 * 8. 11. 2026 (Michal): najviac 1 tip z typu na zápas (karty / karty domácich / karty hostí = jeden typ).
 * Ak už zápas má v štatistikách tip toho istého typu, nový tip sa uloží len do sledovaných (sameTypeMoved).
 */
async function fixtureHasTip(tip: SavedTip): Promise<boolean> {
  // 22. 11. 2026 15:40 (Michal): pravidlo 1 tipu zo zápasu len pre klientov – sledovaný tip sa uloží vždy.
  if (tip.watchOnly || (tip.legs && tip.legs.length) || !(Number(tip.fixtureId) > 0)) return false;
  // 22. 11. 2026: rátajú sa len tipy pre klientov – sledovaný tip zo zápasu (napr. pásmo 65 – 72 %) uloženie klientskeho nezablokuje.
  return (await listTips()).some((t) => t.id !== tip.id && !t.watchOnly && !(t.legs && t.legs.length) && t.fixtureId === tip.fixtureId);
}
// 1. 1. 2027 (Michal: „skontroluj všetky tipy zo štatistík, aké by boli čísla“): jednorazový prepočet, nič v tipoch nemení.
const H2H_RETRO_KEY = "h2hRetro0101a";
let h2hRetro: { done: boolean; total: number; checked: number; rows: any[]; error?: string } = { done: false, total: 0, checked: 0, rows: [] };
async function runH2hRetro(): Promise<void> {
  const saved = await getMeta(H2H_RETRO_KEY).catch(() => null);
  if (saved) { try { h2hRetro = JSON.parse(String(saved)); return; } catch { /* prepočíta sa znova */ } }
  const list = statsTips(await listTips()).filter((t) => t.status === "won" || t.status === "lost" || t.status === "void");
  h2hRetro = { done: false, total: list.length, checked: 0, rows: [] };
  const queue = [...list];
  const worker = async () => { for (let t = queue.shift(); t; t = queue.shift()) {
    const row: any = { day: tipDayKey(t), match: `${t.homeTeam} – ${t.awayTeam}`, market: t.market, selection: t.selection, odds: t.odds ?? null, status: t.status, probability: t.probability, n: null };
    try {
      if (Number(t.fixtureId) > 0 && !(t.legs && t.legs.length)) {
        const fixture = await getFixtureById(Number(t.fixtureId));
        if (fixture) {
          const kick = new Date(t.matchDate).getTime();
          const h2h = (await getHeadToHead(fixture.homeTeam.id, fixture.awayTeam.id, 10))
            .filter((m) => m.fixtureId !== Number(t.fixtureId) && !(new Date(m.date).getTime() >= kick));
          const stats = await getHeadToHeadStats(h2h, fixture.homeTeam.name, fixture.homeTeam.id);
          row.n = h2hCheckCounts(String(t.market), String(t.selection), stats, { homeTeam: t.homeTeam, homeTeamId: fixture.homeTeam.id, matches: h2h });
          row.against = h2hAgainstFor(String(t.market), String(t.selection), stats, { homeTeam: t.homeTeam, homeTeamId: fixture.homeTeam.id, matches: h2h }) ?? null;
        }
      }
    } catch (err) { row.err = String((err as Error)?.message ?? err).slice(0, 80); }
    h2hRetro.rows.push(row);
    h2hRetro.checked++;
  } };
  await Promise.all([worker(), worker()]); // dva naraz – limit API je 450 požiadaviek za minútu
  h2hRetro.done = true;
  await setMeta(H2H_RETRO_KEY, JSON.stringify(h2hRetro));
}
app.get("/api/public/h2h-retro", (_req, res) => { res.json(h2hRetro); });

/** Kontrola vzájomných zápasov priamo na serveri (23. 11. 2026). Pri chybe API sa tip nezablokuje. */
async function serverH2hAgainst(tip: SavedTip): Promise<string | undefined> {
  if (!(Number(tip.fixtureId) > 0) || !H2H_CHECK_MARKETS.includes(String(tip.market))) return undefined;
  try {
    const fixture = await getFixtureById(Number(tip.fixtureId));
    if (!fixture) return undefined;
    // Len zápasy pred týmto zápasom (pri spätnej kontrole sa nesmie rátať samotný zápas tipu).
    const kick = new Date(tip.matchDate).getTime();
    const h2h = (await getHeadToHead(fixture.homeTeam.id, fixture.awayTeam.id, 10))
      .filter((m) => m.fixtureId !== Number(tip.fixtureId) && !(new Date(m.date).getTime() >= kick));
    const stats = await getHeadToHeadStats(h2h, fixture.homeTeam.name, fixture.homeTeam.id);
    return h2hAgainstFor(String(tip.market), String(tip.selection), stats, { homeTeam: tip.homeTeam, homeTeamId: fixture.homeTeam.id, matches: h2h });
  } catch (err) {
    console.error("Kontrola vzájomných zápasov pri ukladaní zlyhala:", err);
    return undefined;
  }
}
async function applySameTypeRule(tip: SavedTip): Promise<boolean> {
  if ((tip.legs && tip.legs.length) || tip.watchOnly || !(Number(tip.fixtureId) > 0)) return false;
  const cat = marketCategory(tip.market);
  if (!cat) return false;
  const type = tipType(cat);
  const taken = (await listTips()).some((t) => {
    if (t.id === tip.id || t.watchOnly || (t.legs && t.legs.length) || t.fixtureId !== tip.fixtureId) return false;
    // 21. 11. 2026 (Michal): zo zápasu len 1 tip klientom – akýkoľvek ďalší tip ide do sledovaných.
    if (ONE_TIP_PER_MATCH) return true;
    const c = marketCategory(t.market);
    return !!c && tipType(c) === type;
  });
  if (!taken) return false;
  tip.watchOnly = true;
  tip.sameTypeMoved = true;
  tip.strongOfDay = undefined;
  return true;
}

const CLIENT_CONFIRM_MESSAGE = "Tip pre klientov treba potvrdiť – obnov stránku a ulož ho znova.";
app.post("/api/tips", async (req, res) => {
  try {
    const tip: SavedTip = req.body;
    // 30. 11. 2026: Michal tip ukladá do sledovaných sám (zaškrtnutie / skupina Do sledovaných) – inak ide klientom.
    const askedWatch = tip.watchOnly === true;
    // 31. 12. 2026 (Michal: „nech iba ja môžem pridávať tipy“): klientom len po potvrdení v okienku appky.
    const clientConfirmed = (tip as any).clientConfirmed === true;
    delete (tip as any).clientConfirmed;
    if (!askedWatch && !clientConfirmed) {
      res.status(400).json({ error: CLIENT_CONFIRM_MESSAGE });
      return;
    }
    // Ručne doplnený odohraný tip (už s výsledkom) smie mať dátum v minulosti.
    const isManualResult = tip.manualEntry === true && ["won", "lost", "void"].includes(tip.status);
    // 5. 11. 2026 (Michal): zabudnutý tip k začatému/odohranému zápasu sa dá pridať aj priamo z analýzy
    // (keď server pred výkopom nič nezapísal). Rovnaké pravidlá ako ostatné tipy, značka lateAdd + lateFromAnalysis.
    // 15. 11. 2026 (Michal): len kým sa zápas hrá (do 2 h od výkopu) – k dohratému zápasu sa tip pridať nedá.
    const stillPlaying = Date.now() < new Date(tip.matchDate).getTime() + 120 * 60 * 1000;
    const lateFromAnalysis = stillPlaying && !isManualResult && tip.lateAdd === true && !(tip.legs && tip.legs.length) && tipHasStartedMatch(tip);
    if (!lateFromAnalysis) { tip.lateAdd = undefined; tip.lateFromAnalysis = undefined; }
    if (!isManualResult && !lateFromAnalysis && tipHasStartedMatch(tip)) {
      res.status(400).json({ error: MATCH_STARTED_MESSAGE });
      return;
    }
    // Ten istý tip (zápas + trh + tip) sa nedá uložiť dvakrát (31. 10. 2026, Michal).
    // 22. 11. 2026: automaticky uložený tip (len do sledovaných) sa Michalovým uložením nahradí.
    if (!(tip.legs && tip.legs.length) && Number(tip.fixtureId) > 0) {
      for (const t of await listTips()) {
        if (t.id !== tip.id && t.autoWatch && t.fixtureId === tip.fixtureId && t.market === tip.market && t.selection === tip.selection) await deleteTip(t.id);
      }
    }
    if (!(tip.legs && tip.legs.length) && Number(tip.fixtureId) > 0 && (await listTips()).some((t) => t.id !== tip.id && !(t.legs && t.legs.length) && t.fixtureId === tip.fixtureId && t.market === tip.market && t.selection === tip.selection)) {
      res.status(409).json({ error: "Tento tip už máš uložený v Histórii tipov." });
      return;
    }
    // ⭐ Silný tip dňa z Tipov dňa: najviac jeden za deň – ak už v ten deň iný tip značku má, nový ju nedostane.
    if (tip.strongOfDay) {
      const day = dayKeySk(new Date(tip.matchDate));
      const taken = !!tip.legs?.length || (await listTips()).some((t) => t.id !== tip.id && t.strongOfDay && t.status !== "void" && dayKeySk(new Date(t.matchDate)) === day);
      tip.strongOfDay = taken ? undefined : true;
    }
    if (!isManualResult && !lateFromAnalysis) await addMeasurement(tip);
    // Skúšobné pásmo 65 – 67 %: tip sa automaticky uloží len na sledovanie (bez Telegramu a štatistík).
    // Od 28. 10. 2026 má v Histórii tipov vlastnú skupinu (watchBand).
    // Kompromis 20. 11. 2026 (Michal): fauly / držanie lopty s kurzom zo stávkovky (okienko v Tipoch dňa) – stačí
    // šanca od 60 %, ak je kurz aspoň 1,60 a hodnota +5 až +25 %. Vyhodnotiť zvlášť 1. 12. (značka bookLine).
    const bookLineOk = tip.bookLine === true && FOUL_POSS_WATCH_RE.test(String(tip.market)) && typeof tip.probability === "number" && typeof tip.odds === "number"
      && tip.probability >= Math.max(BOOKLINE_MIN_PROB, clientMinProb(tip.market)) && tip.probability <= MAX_PROBABILITY && tip.odds >= Math.max(BOOKLINE_MIN_ODDS, clientMinOdds(tip.market, tip.probability))
      && (tip.probability / 100) * tip.odds >= clientMinEv(tip.market) && (tip.probability / 100) * tip.odds <= SUSPICIOUS_EXPECTED_VALUE;
    if (!bookLineOk && !(tip.legs && tip.legs.length) && !tip.manualEntry && typeof tip.probability === "number" && tip.probability < clientMinProb(tip.market)) {
      tip.watchOnly = true;
      tip.strongOfDay = undefined;
      if (tip.probability >= WATCH_BAND_MIN_PROBABILITY) tip.watchBand = true;
    }
    // Rozpor so stávkovkami, ktorý prešiel len vďaka zmierneniu filtra (22. 10. 2026, Michalovo
    // rozhodnutie): tip sa uloží len na sledovanie, klientom nejde.
    // 1. 11. 2026 (Michal): šedá zóna ide od teraz klientom – značka softConflict ostáva len na rozbor.
    // Dvojitá kontrola (27. 10. 2026, Michalovo rozhodnutie): tip musí prejsť aj pri 60 % model / 40 % stávkovky
    // s kurzom, ktorý Michal zadal. Ak neprejde, uloží sa len na sledovanie.
    // 31. 10. 2026 (Michal): kontrola vypnutá (STRICT_CHECK_ON) – tip sa len označí strictWouldFail na porovnanie.
    const failsStrict = !(tip.legs && tip.legs.length) && !tip.manualEntry && !tip.overrideFilter && !tip.watchBand && !passesStrict(tip, tip.odds);
    tip.strictWouldFail = !STRICT_CHECK_ON && failsStrict ? true : undefined;
    if (STRICT_CHECK_ON && failsStrict) {
      tip.watchOnly = true;
      tip.strictFail = true;
      tip.strongOfDay = undefined;
    } else if (tip.strictFail) {
      tip.strictFail = undefined;
    }
    // Kontrola vzájomných zápasov (15. 11. 2026, Michal): vo väčšine vzájomných zápasov by tip neprešiel → len sledovať.
    if (typeof tip.h2hAgainst === "string" && tip.h2hAgainst && !(tip.legs && tip.legs.length)) {
      tip.watchOnly = true;
      tip.strongOfDay = undefined;
    } else {
      tip.h2hAgainst = undefined;
      // 23. 11. 2026 (Michal, Bröndby – Midtjylland karty hostí): tip uložený z tabuľky hraníc a kurzov kontrolu
      // nemal – server ju teraz urobí sám pri každom klientskom tipe na rohy, karty, strely (fauly, držanie).
      const against = !tip.watchOnly && !(tip.legs && tip.legs.length) && !tip.manualEntry ? await serverH2hAgainst(tip) : undefined;
      if (against) {
        tip.h2hAgainst = against;
        tip.watchOnly = true;
        tip.strongOfDay = undefined;
      }
    }
    // 24. 11. 2026 (Michal): fauly v Lige majstrov (a mimo top 5 líg) klientom nejdú – len do sledovaných.
    if (!(tip.legs && tip.legs.length) && isFoulMarketName(String(tip.market)) && !FOULS_ONLY_LEAGUE_IDS.includes(Number(tip.leagueId))) {
      tip.watchOnly = true;
      tip.strongOfDay = undefined;
    }
    // 20. 11. 2026 (Michal): fauly a držanie lopty len do sledovaných – vyhodnotiť na konci mesiaca (aj tip z okienka).
    if (FOUL_POSS_WATCH && !(tip.legs && tip.legs.length) && FOUL_POSS_WATCH_RE.test(String(tip.market))) {
      tip.watchOnly = true;
      tip.foulPossWatch = true;
      tip.strongOfDay = undefined;
    }
    // Ručne doplnený tip prejde rovnakou kontrolou ako tipy z modelu (dôvera, kurz, hodnota) –
    // ak by ho model nepustil, uloží sa len medzi sledované.
    if (tip.manualEntry && !(tip.legs && tip.legs.length) && !tip.probabilityEstimated && typeof tip.probability === "number" && typeof tip.odds === "number") {
      const ev = (tip.probability / 100) * tip.odds;
      if (tip.probability < clientMinProb(tip.market) || tip.probability > MAX_PROBABILITY || tip.odds < clientMinOdds(tip.market, tip.probability) || ev < clientMinEv(tip.market) || ev > SUSPICIOUS_EXPECTED_VALUE) {
        tip.watchOnly = true;
      }
    }
    // Kurz od 1,60 (2. 11. 2026, Michal): tip s kurzom pod minimom klientom nejde – len do sledovaných.
    if (!(tip.legs && tip.legs.length) && typeof tip.odds === "number" && tip.odds > 1 && tip.odds < clientMinOdds(tip.market, tip.probability) - 1e-9) {
      tip.watchOnly = true;
    }
    if (lateFromAnalysis) {
      // Rovnaké pravidlá ako pri ostatných tipoch (vyššie); ak prejde, ide normálne do Histórie tipov.
      tip.lateAdd = true;
      tip.lateFromAnalysis = true;
      tip.strongOfDay = undefined;
    }
    // 21. 11. 2026 22:30 (Michal): druhý tip zo zápasu sa vôbec neuloží – zo zápasu ide len 1 tip.
    if (ONE_TIP_PER_MATCH && await fixtureHasTip(tip)) {
      res.status(409).json({ error: "Z tohto zápasu už je uložený tip – zo zápasu ide len 1 tip (s najväčšou dôverou)." });
      return;
    }
    // 30. 11. 2026 (Michal): tip uložený klientom ostáva klientom – pravidlá ho nepresúvajú (dôvod len na info).
    if (CLIENT_TIP_STAYS && !askedWatch && !(tip.legs && tip.legs.length)) {
      if (typeof tip.odds === "number" && tip.odds > 1 && tip.odds < MIN_ODDS - 1e-9) {
        res.status(400).json({ error: `Kurz ${String(tip.odds).replace(".", ",")} je pod ${String(MIN_ODDS).replace(".", ",")} – taký tip klientom neukladám.` });
        return;
      }
      if (tip.watchOnly) {
        tip.keptForClients = [tip.h2hAgainst ? `vzájomné zápasy – ${tip.h2hAgainst}` : "", tip.foulPossWatch ? "fauly / držanie lopty" : "", tip.strictFail ? "kontrola 60 / 40" : "", tip.watchBand ? "dôvera pod hranicou" : ""].filter(Boolean).join(", ") || "pravidlá modelu";
        tip.watchOnly = undefined; tip.foulPossWatch = undefined; tip.strictFail = undefined; tip.watchBand = undefined;
      }
    } else {
      await applySameTypeRule(tip);
    }
    // 9. 12. 2026 (Michal): fauly z Ligy majstrov a Európskej ligy klientom nikdy – vždy len do sledovaných (platí aj pri CLIENT_TIP_STAYS).
    if (!(tip.legs && tip.legs.length) && isFoulMarketName(String(tip.market)) && CUP_FOUL_LEAGUE_IDS.includes(Number(tip.leagueId))) {
      tip.watchOnly = true;
      tip.cupFoulsMoved = true;
      tip.strongOfDay = undefined;
      tip.keptForClients = undefined;
    }
    // 31. 12. 2026 (Michal): plusový handicap gólov klientom nikdy – vždy len do sledovaných.
    if (!(tip.legs && tip.legs.length) && isGoalHcpPlus(tip.market, tip.selection)) {
      tip.watchOnly = true;
      tip.strongOfDay = undefined;
      tip.keptForClients = undefined;
    }
    // 12. 11. 2026: skúška pásma 65 – 80 % – tip 65 – 69 %, ktorý ide klientom, dostane značku (na vyhodnotenie / návrat).
    if (BAND_65_TRIAL && !tip.watchOnly && !(tip.legs && tip.legs.length) && typeof tip.probability === "number" && tip.probability < 70) tip.band65Trial = true;
    await saveTip(tip);
    // Odohraný zápas sa vyhodnotí hneď (inak do 15 minút sám).
    if (lateFromAnalysis) await checkPendingResults().catch(() => {});
    res.json({ ok: true, telegramAvailable: false, watchOnly: tip.watchOnly === true, sameTypeMoved: tip.sameTypeMoved === true, lateAdd: lateFromAnalysis });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.get("/api/tips", async (_req, res) => {
  try {
    res.json((await listTips()).map((t) => (isRemovedLeagueTip(t) ? { ...t, removedLeague: true } : t)));
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Odošle už uložený tip do Telegramu (len na výslovné vyžiadanie, s potvrdením v UI)
// a uloží si ID tej správy, aby sa dala neskôr zmazať spolu s tipom.
app.post("/api/tips/:id/telegram", async (req, res) => {
  try {
    const tips = await listTips();
    const tip = tips.find((t) => t.id === req.params.id);
    if (!tip) {
      res.status(404).json({ error: "Tip sa nenašiel." });
      return;
    }
    if (tip.lateAdd) {
      res.status(400).json({ error: "Tip bol doplnený až po výkope – klientom nešiel, do Telegramu sa neposiela." });
      return;
    }
    if (tip.watchOnly) {
      res.status(400).json({ error: "Tento tip je len na sledovanie, do Telegramu sa neposiela." });
      return;
    }
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }
    const target = parseTarget(req.body?.target);
    const sent = await sendSavedTip(tip, tips, target, req.body?.asStrongOfDay === true);
    res.json({ ok: sent > 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

function parseTarget(v: unknown): TelegramTarget {
  return v === "premium" || v === "vip" || v === "both" || v === "free" ? v : "premium";
}

// ---- Telegram (6. 12. 2026, Michal): TipRadar nie je pre klientov – kanály na tipy zrušené ----
// Ostáva jeden kanál, kam server sám posiela len výsledky (postFreeResults). Ručné posielanie tipov a oznámení je vypnuté.
const TIPS_TO_CHANNELS_OFF = true;
const CHANNELS_OFF_ERROR = "Tipy sa do Telegramu už neposielajú – Telegram kanál je len na výsledky a tie posiela server sám.";

/** Pošle jeden uložený tip do Telegramu a zapamätá si odoslané správy. Vráti počet odoslaných správ. */
async function sendSavedTip(tip: SavedTip, tips: SavedTip[], target: TelegramTarget, forceStrong = false): Promise<number> {
  // Ručne zvolený „Silný tip dňa“ z histórie tipov: ide do VIP a nahradí automatický výber v ten deň.
  const isTicket = !!tip.legs && tip.legs.length > 0;
  const headerOverride = forceStrong && isTicket ? `⭐ <b>SILNÝ TIKET DŇA</b>` : undefined;
  const strong = forceStrong || isStrongTipOfDay(tip, tips);
  if (forceStrong) {
    const day = dayKeySk(new Date(tip.matchDate));
    for (const t of tips) {
      if (t.id !== tip.id && t.strongOfDay && dayKeySk(new Date(t.matchDate)) === day) await updateTip(t.id, { strongOfDay: false });
    }
  }
  const sent = await sendTipToTelegram(tip, forceStrong ? "vip" : target, headerOverride, strong);
  if (sent.length > 0) {
    const existing = tip.telegramMessages ?? [];
    await updateTip(tip.id, {
      telegramMessages: [...existing, ...sent],
      ...(strong ? { strongOfDay: true } : {}),
      ...(target === "free" ? { sentFree: true } : {}),
    });
  }
  return sent.length;
}

// Viac tipov naraz (napr. všetky tipy dňa z histórie): pošle ich jeden po druhom v poradí podľa času výkopu.
app.post("/api/telegram/send-tips", async (req, res) => {
  try {
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }
    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids.map(String).slice(0, 30) : [];
    const target = parseTarget(req.body?.target);
    const tips = await listTips();
    const chosen = ids
      .map((id) => tips.find((t) => t.id === id))
      .filter((t): t is SavedTip => !!t && !t.watchOnly && !t.lateAdd)
      .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());
    let sent = 0;
    let failed = 0;
    for (const tip of chosen) {
      if ((await sendSavedTip(tip, tips, target)) > 0) sent++;
      else failed++;
      await new Promise((r) => setTimeout(r, 400)); // nech správy v kanáli prídu v správnom poradí a bez limitu Telegramu
    }
    res.json({ sent, failed, missing: ids.length - chosen.length });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/tips/:id/telegram-result", async (req, res) => {
  try {
    const tips = await listTips();
    const tip = tips.find((t) => t.id === req.params.id);
    if (!tip) {
      res.status(404).json({ error: "Tip sa nenašiel." });
      return;
    }
    if (tip.lateAdd) {
      res.status(400).json({ error: "Tip bol doplnený až po výkope – klientom nešiel, do Telegramu sa neposiela." });
      return;
    }
    if (tip.watchOnly) {
      res.status(400).json({ error: "Tento tip je len na sledovanie, do Telegramu sa neposiela." });
      return;
    }
    if (tip.status !== "won" && tip.status !== "lost") {
      res.status(400).json({ error: "Tento tip/tiket ešte nie je vyhodnotený." });
      return;
    }
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }
    const target =
      req.body?.target === "premium" || req.body?.target === "vip" || req.body?.target === "both" || req.body?.target === "free"
        ? req.body.target
        : "both";
    const sent = await sendTipResultToTelegram(tip, target);
    if (sent.length > 0) {
      const free = sent.filter((m) => isFreeChat(m.chatId));
      const other = sent.filter((m) => !isFreeChat(m.chatId));
      await updateTip(tip.id, {
        ...(other.length ? { telegramMessages: [...(tip.telegramMessages ?? []), ...other] } : {}),
        ...(free.length ? { freeResultSent: true, freeResultMessages: [...(tip.freeResultMessages ?? []), ...free] } : {}),
      });
    }
    res.json({ ok: sent.length > 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Verejná (bez hesla) štatistika úspešnosti - používa ju prezentačná stránka,
// ktorá beží na inej doméne (claude.ai), preto povoľujeme CORS len pre tento
// jeden konkrétny endpoint. Neobsahuje žiadne citlivé dáta, len súhrnné čísla.
app.get("/api/public/track-record", async (_req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  try {
    const tips = await listTips();
    const summarize = summarizeTips;
    const all = statsTips(tips);
    // Podané tikety (snímky) – len pri vyhodnotených tipoch, čakajúci tip sa nesmie prezradiť.
    const slipIds = await listSlipIds().catch(() => new Map<string, number | null>());
    const settled = (t: SavedTip) => t.status === "won" || t.status === "lost" || t.status === "void";
    // Aktuálny mesiac (podľa slovenského času a dňa zápasu).
    const monthKey = dayKeySk(new Date()).slice(0, 7);
    const inMonth = all.filter((t) => (tipDayKey(t) ?? "").startsWith(monthKey));
    // Posledných 7 dní (dnes a 6 dní dozadu) – riadok pri členstve na webe.
    const weekAgoKey = dayKeySk(new Date(Date.now() - 6 * 24 * 3600 * 1000));
    const inLast7 = all.filter((t) => (tipDayKey(t) ?? "") >= weekAgoKey);
    // Aktuálny týždeň (pondelok – nedeľa, slovenský čas) – web: štatistiky Tento týždeň / Tento mesiac / Celé obdobie.
    const todayKey = dayKeySk(new Date());
    const wkStart = (() => {
      const [y, m, d] = todayKey.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
      return dt.toISOString().slice(0, 10);
    })();
    const wkEnd = (() => {
      const [y, m, d] = wkStart.split("-").map(Number);
      return new Date(Date.UTC(y, m - 1, d + 6)).toISOString().slice(0, 10);
    })();
    const inWeek = all.filter((t) => { const k = tipDayKey(t) ?? ""; return k >= wkStart && k <= wkEnd; });
    // Posledné VYHODNOTENÉ tipy (po skončení zápasu) - na ukážku, z čoho čísla vznikli.
    // Čakajúce tipy sa nikdy nezverejňujú, tie patria len platiacim klientom.
    const recent = all
      .filter((t) => t.status === "won" || t.status === "lost" || t.status === "void")
      .map((t) => ({ t, day: tipDayKey(t) ?? "", kick: tipKickMs(t) }))
      // najnovší zápas hore: podľa času výkopu, pri rovnakom čase podľa uloženia
      .sort((a, b) => b.kick - a.kick || String(b.t.savedAt || "").localeCompare(String(a.t.savedAt || "")))
      .slice(0, 50)
      .map(({ t, day, kick }) => {
        const isTicket = Array.isArray(t.legs) && t.legs.length > 0;
        return {
          day,
          time: kick ? timeSk(new Date(kick)) : "",
          match: isTicket
            ? `Tiket (${plural(t.legs!.length, "zápas", "zápasy", "zápasov")})`
            : `${translateTeamName(t.homeTeam)} – ${translateTeamName(t.awayTeam)}`,
          bet: isTicket
            ? t.legs!.map((l) => `${translateTeamName(l.homeTeam)} – ${translateTeamName(l.awayTeam)}: ${translateNamesInText(l.selection, l.homeTeam, l.awayTeam)}`).join(" · ")
            : `${t.market}: ${translateNamesInText(t.selection, t.homeTeam, t.awayTeam)}`,
          odds: typeof t.odds === "number" && t.odds > 1 ? Math.round(t.odds * 100) / 100 : null,
          status: t.status,
          slip: slipIds.has(t.id) ? t.id : null,
          // úvod (3D ihrisko): súťaž, dôvera a skóre vyhodnoteného tipu
          league: isTicket ? null : t.leagueName ?? null,
          probability: typeof t.probability === "number" ? Math.round(t.probability) : null,
          score: !isTicket && typeof t.actualHomeGoals === "number" && typeof t.actualAwayGoals === "number" ? `${t.actualHomeGoals}:${t.actualAwayGoals}` : null,
        };
      });
    const slips = tips
      .filter((t) => slipIds.has(t.id) && settled(t) && !t.watchOnly)
      .map((t) => ({ t, day: tipDayKey(t) ?? "" }))
      .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
      .slice(0, 12)
      .map(({ t, day }) => {
        const isTicket = Array.isArray(t.legs) && t.legs.length > 0;
        return {
          id: t.id,
          day,
          match: isTicket
            ? `Tiket (${plural(t.legs!.length, "zápas", "zápasy", "zápasov")})`
            : `${translateTeamName(t.homeTeam)} – ${translateTeamName(t.awayTeam)}`,
          bet: isTicket
            ? t.legs!.map((l) => `${translateTeamName(l.homeTeam)} – ${translateTeamName(l.awayTeam)}`).join(" · ")
            : `${t.market}: ${translateNamesInText(t.selection, t.homeTeam, t.awayTeam)}`,
          odds: typeof t.odds === "number" && t.odds > 1 ? Math.round(t.odds * 100) / 100 : null,
          stake: slipIds.get(t.id) ?? null,
          status: t.status,
        };
      });
    // Vývoj v čase: po dňoch (keď je dní s tipmi najviac 14), inak po týždňoch (od pondelka).
    const resolvedAll = all.filter((t) => t.status === "won" || t.status === "lost");
    const days = Array.from(new Set(resolvedAll.map((t) => tipDayKey(t) ?? "").filter(Boolean))).sort();
    const byWeek = days.length > 14;
    const weekStart = (day: string) => {
      const [y, m, d] = day.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      const dow = (dt.getUTCDay() + 6) % 7; // pondelok = 0
      dt.setUTCDate(dt.getUTCDate() - dow);
      return dt.toISOString().slice(0, 10);
    };
    const groups = new Map<string, SavedTip[]>();
    for (const t of resolvedAll) {
      const day = tipDayKey(t);
      if (!day) continue;
      const key = byWeek ? weekStart(day) : day;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(t);
    }
    const timeline = Array.from(groups.entries())
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([key, list]) => {
        const sm = summarize(list);
        return { key, won: sm.won, total: sm.totalResolved, rate: sm.winRate, profit: sm.profit, withOdds: sm.withOdds };
      });
    // Prehľad po mesiacoch (stránka Výsledky): každý mesiac zvlášť, najstarší prvý.
    const months = monthlyResults(tips);
    // Uzatvárací kurz: o koľko bol kurz pri tipe vyšší než kurz tesne pred výkopom.
    const withClosing = all.filter(
      (t) => typeof clvOpen(t) === "number" && clvOpen(t)! > 1 && typeof t.closingOdds === "number" && t.closingOdds > 1
    );
    const clvAvg = withClosing.length
      ? withClosing.reduce((sum, t) => sum + (clvOpen(t)! / t.closingOdds! - 1) * 100, 0) / withClosing.length
      : null;
    // „Včerajší tip“ na úvod stránky: posledný deň s vyhodnotenými tipmi. Vyberá sa bez ohľadu
    // na výsledok (zápas s najneskorším výkopom), aby to nebolo vyberanie len výhier.
    let latest: any = null;
    const lastDay = resolvedAll.map((t) => tipDayKey(t) ?? "").filter(Boolean).sort().pop();
    if (lastDay) {
      const dayTips = resolvedAll.filter((t) => tipDayKey(t) === lastDay);
      // Posledný vyhodnotený tip = zápas s najneskorším výkopom (bez ohľadu na výsledok).
      const kick = (t: SavedTip) =>
        Math.max(...(t.legs && t.legs.length > 0 ? t.legs.map((l) => l.matchDate) : [t.matchDate]).map((d) => new Date(d).getTime() || 0));
      const pick = [...dayTips].sort((a, b) => kick(b) - kick(a))[0];
      const isTicket = Array.isArray(pick.legs) && pick.legs.length > 0;
      const hasScore = !isTicket && typeof pick.actualHomeGoals === "number" && typeof pick.actualAwayGoals === "number";
      latest = {
        day: lastDay,
        league: isTicket ? null : pick.leagueName,
        match: isTicket
          ? `Tiket (${plural(pick.legs!.length, "zápas", "zápasy", "zápasov")})`
          : `${translateTeamName(pick.homeTeam)} – ${translateTeamName(pick.awayTeam)}`,
        bet: isTicket
          ? pick.legs!.map((l) => `${translateTeamName(l.homeTeam)} – ${translateTeamName(l.awayTeam)}: ${translateNamesInText(l.selection, l.homeTeam, l.awayTeam)}`).join(" · ")
          : `${pick.market}: ${translateNamesInText(pick.selection, pick.homeTeam, pick.awayTeam)}`,
        probability: Math.round(pick.probability),
        odds: typeof pick.odds === "number" && pick.odds > 1 ? Math.round(pick.odds * 100) / 100 : null,
        score: hasScore ? `${pick.actualHomeGoals}:${pick.actualAwayGoals}` : null,
        status: pick.status,
        strong: !!pick.strongOfDay,
        dayWon: dayTips.filter((t) => t.status === "won").length,
        dayTotal: dayTips.length,
      };
    }
    // „Tip zadarmo“ na úvod stránky: posledný tip poslaný do free kanála, ak je zápas dnes alebo včera.
    let freeTip: any = null;
    const freeRecent = tips
      .filter((t) => !t.watchOnly && (t.sentFree || (t.telegramMessages ?? []).some((m) => isFreeChat(m.chatId))) && t.status !== "void" && Date.now() - new Date(t.matchDate).getTime() < 36 * 3600 * 1000)
      .sort((a, b) => new Date(b.matchDate).getTime() - new Date(a.matchDate).getTime())[0];
    if (freeRecent) {
      const isTicket = Array.isArray(freeRecent.legs) && freeRecent.legs.length > 0;
      freeTip = {
        day: dayKeySk(new Date(freeRecent.matchDate)),
        kickoff: freeRecent.matchDate,
        league: isTicket ? null : freeRecent.leagueName,
        match: isTicket
          ? `Tiket (${plural(freeRecent.legs!.length, "zápas", "zápasy", "zápasov")})`
          : `${translateTeamName(freeRecent.homeTeam)} – ${translateTeamName(freeRecent.awayTeam)}`,
        bet: isTicket
          ? freeRecent.legs!.map((l) => `${translateTeamName(l.homeTeam)} – ${translateTeamName(l.awayTeam)}: ${translateNamesInText(l.selection, l.homeTeam, l.awayTeam)}`).join(" · ")
          : `${freeRecent.market}: ${translateNamesInText(freeRecent.selection, freeRecent.homeTeam, freeRecent.awayTeam)}`,
        probability: Math.round(freeRecent.probability),
        odds: typeof freeRecent.odds === "number" && freeRecent.odds > 1 ? Math.round(freeRecent.odds * 100) / 100 : null,
        status: freeRecent.status,
        score:
          !isTicket && typeof freeRecent.actualHomeGoals === "number" && typeof freeRecent.actualAwayGoals === "number"
            ? `${freeRecent.actualHomeGoals}:${freeRecent.actualAwayGoals}`
            : null,
      };
    }
    // Presnosť modelu: v pásmach dôvery porovná priemernú šancu podľa modelu so skutočnosťou.
    // Len jednotlivé tipy (tiket má kombinovanú šancu), vrátené tipy sa nerátajú.
    const singles = resolvedAll.filter((t) => !(t.legs && t.legs.length > 0) && typeof t.probability === "number");
    const bands = [
      { label: "do 71 %", test: (p: number) => p < 72 },
      { label: "72 – 75 %", test: (p: number) => p >= 72 && p < 76 },
      { label: "76 % a viac", test: (p: number) => p >= 76 },
    ];
    const calibRow = (list: SavedTip[]) => ({
      n: list.length,
      predicted: list.length ? Math.round((list.reduce((s, t) => s + t.probability, 0) / list.length) * 10) / 10 : null,
      actual: list.length ? Math.round((list.filter((t) => t.status === "won").length / list.length) * 1000) / 10 : null,
    });
    const calibration = {
      overall: calibRow(singles),
      bands: bands.map((b) => ({ label: b.label, ...calibRow(singles.filter((t) => b.test(t.probability))) })),
    };
    // Kalendár tipov (stránka Výsledky, 27. 10. 2026 namiesto kalkulačky balíčka): každý deň zvlášť.
    const dayGroups = new Map<string, SavedTip[]>();
    for (const t of all.filter(settled)) { // aj vrátené (void), nech sú v kalendári všetky tipy z Výsledkov
      const day = tipDayKey(t);
      if (!day) continue;
      if (!dayGroups.has(day)) dayGroups.set(day, []);
      dayGroups.get(day)!.push(t);
    }
    const calendarDays = Array.from(dayGroups.entries())
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([day, list]) => {
        const sm = summarize(list);
        // tipy dňa pre okienko pri prechode myšou (len vyhodnotené, nič čakajúce)
        const dayTips = [...list].sort((a, b) => tipKickMs(a) - tipKickMs(b)).map((t) => {
          const isTicket = Array.isArray(t.legs) && t.legs.length > 0;
          return {
            match: isTicket
              ? `Tiket (${plural(t.legs!.length, "zápas", "zápasy", "zápasov")})`
              : `${translateTeamName(t.homeTeam)} – ${translateTeamName(t.awayTeam)}`,
            bet: isTicket
              ? t.legs!.map((l) => `${translateTeamName(l.homeTeam)} – ${translateTeamName(l.awayTeam)}`).join(" · ")
              : `${t.market}: ${translateNamesInText(t.selection, t.homeTeam, t.awayTeam)}`,
            odds: typeof t.odds === "number" && t.odds > 1 ? Math.round(t.odds * 100) / 100 : null,
            // 31. 12. 2026: dôvera aj pri starších tipoch (posledných 50 ju už má v `recent`) – na prepočty hraníc dôvery.
            probability: typeof t.probability === "number" ? Math.round(t.probability * 10) / 10 : null,
            score: !isTicket && typeof t.actualHomeGoals === "number" && typeof t.actualAwayGoals === "number" ? `${t.actualHomeGoals}:${t.actualAwayGoals}` : null,
            status: t.status,
            // 31. 12. 2026: web zobrazuje všetky zápasy naraz s filtrami – súťaž a čas výkopu pri každom tipe
            league: isTicket ? null : t.leagueName ?? null,
            time: tipKickMs(t) ? timeSk(new Date(tipKickMs(t))) : "",
          };
        });
        return { day, won: sm.won, total: sm.totalResolved, profit: sm.profit, tips: dayTips };
      });
    res.json({
      ...summarize(all),
      // Koľko zverejnených tipov bolo spätne presunutých do sledovaných (kontrola 60 / 40) – web to priznáva.
      retroStrictExcluded: tips.filter((t) => t.retroStrict && t.watchOnly).length,
      calibration,
      calendar: calendarDays,
      month: { key: monthKey, ...summarize(inMonth) },
      last7: summarize(inLast7),
      week: { start: wkStart, end: wkEnd, ...summarize(inWeek) },
      latest,
      freeTip,
      clv: {
        total: withClosing.length,
        beat: withClosing.filter((t) => clvOpen(t)! > t.closingOdds!).length,
        avg: clvAvg === null ? null : Math.round(clvAvg * 10) / 10,
      },
      recent,
      slips,
      timeline: { unit: byWeek ? "week" : "day", points: timeline },
      months,
    });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});


// ---- Podané tikety: snímky tiketov pri tipoch z Histórie tipov ----
// Verejne sa obrázok ukáže len pri vyhodnotenom tipe (čakajúci tip patrí len členom).
app.get("/api/public/slip/:id", async (req, res) => {
  try {
    const tip = (await listTips()).find((t) => t.id === req.params.id);
    if (!tip || tip.watchOnly || !(tip.status === "won" || tip.status === "lost" || tip.status === "void")) {
      res.status(404).send("Nenájdené.");
      return;
    }
    const img = await getSlipImage(tip.id);
    const m = img && /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(img);
    if (!m) {
      res.status(404).send("Nenájdené.");
      return;
    }
    res.set("Content-Type", m[1]);
    res.set("Cache-Control", "public, max-age=86400");
    res.set("Access-Control-Allow-Origin", "*");
    res.send(Buffer.from(m[2], "base64"));
  } catch (err: any) {
    res.status(502).send("Chyba.");
  }
});

app.get("/api/slips", async (_req, res) => {
  try {
    const ids = await listSlipIds();
    res.json(Object.fromEntries(ids));
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.get("/api/tips/:id/slip", async (req, res) => {
  const img = await getSlipImage(req.params.id).catch(() => null);
  const m = img && /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(img);
  if (!m) {
    res.status(404).send("Nenájdené.");
    return;
  }
  res.set("Content-Type", m[1]);
  res.set("Cache-Control", "no-store");
  res.send(Buffer.from(m[2], "base64"));
});

app.post("/api/tips/:id/slip", async (req, res) => {
  try {
    const image = String(req.body?.image ?? "");
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > MAX_SLIP_CHARS) {
      res.status(400).json({ error: "Obrázok sa nepodarilo načítať alebo je príliš veľký." });
      return;
    }
    const tip = (await listTips()).find((t) => t.id === req.params.id);
    if (!tip) {
      res.status(404).json({ error: "Tip sa nenašiel." });
      return;
    }
    const stakeNum = Number(String(req.body?.stake ?? "").replace(",", "."));
    const stake = isFinite(stakeNum) && stakeNum > 0 && stakeNum < 100000 ? Math.round(stakeNum * 100) / 100 : null;
    await saveSlip(tip.id, image, stake);
    res.json({ ok: true, stake });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.delete("/api/tips/:id/slip", async (req, res) => {
  try {
    await deleteSlip(req.params.id);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Verejné údaje pre stránku Členstvo (len čísla, žiadne mená): stav predaja a počty podľa dĺžky členstva (bez obmedzenia miest).
app.get("/api/public/vip-seats", async (_req, res) => {
  res.set("Access-Control-Allow-Origin", "*");
  try {
    // Predaj: SALES_OPEN=true na Renderi (kým nie je živnosť, len poradovník).
    // Odkaz na bezplatný Telegram kanál: premenná TELEGRAM_FREE_CHANNEL_URL na Renderi (napr. https://t.me/tipradar_free).
    const freeChannelUrl = normalizeTelegramUrl(process.env.TELEGRAM_FREE_CHANNEL_URL) || "https://t.me/TipRadarAiBot?start=free";
    const terms = await termSeats();
    res.json({ salesOpen: process.env.SALES_OPEN === "true", payOpen: paymentsEnabled(), minOdds: MIN_ODDS, freeChannelUrl, terms });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Verejná prezentačná stránka (bez hesla). Zobrazuje len texty a súhrnné čísla.
app.get(["/prezentacia", "/prezentacia/"], (_req, res) => {
  res.set("Cache-Control", "no-cache"); res.sendFile(path.join(__dirname, "..", "landing", "index.html"));
});

// Diagnostika: aké kurzy vracia API-Football pre zápas (názvy stávok a volieb).
app.get("/api/debug/odds/:fixtureId", async (req, res) => {
  try {
    const fixtureId = parseInt(req.params.fixtureId, 10);
    const odds = await getFixtureOdds(fixtureId);
    res.json({ count: odds.length, bets: Array.from(new Set(odds.map((o) => o.bet))).sort(), odds });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Kontrola zostavy z Histórie/analýzy: čo k zápasu vracia API-Football (17. 10. 2026).
app.get("/api/debug/lineups/:fixtureId", async (req, res) => {
  try {
    const fixtureId = parseInt(req.params.fixtureId, 10);
    res.json(await getFixtureLineupsDebug(fixtureId));
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.get("/api/telegram/targets", (_req, res) => {
  res.json({ targets: availableTelegramTargets() });
});

// Ohlásenie v kanáli: tipy prídu o pár minút (tlačidlo v Histórii tipov, 17. 10. 2026).
app.post("/api/telegram/tips-coming", async (req, res) => {
  try {
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }
    const target = parseTarget(req.body?.target ?? "both");
    const text =
      `⏳ <b>Dnešné tipy pridáme o pár minút</b>\n\n` +
      `Model práve prechádza zápasy a kurzy. Zapnite si upozornenia, nech vám nič neujde. 🔔`;
    const sent = await sendCustomMessage(text, target);
    res.json({ ok: sent.length > 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/telegram/no-tip-today", async (req, res) => {
  try {
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }
    const target =
      req.body?.target === "premium" || req.body?.target === "vip" || req.body?.target === "both" || req.body?.target === "free"
        ? req.body.target
        : "both";
    const text =
      `📭 <b>Dnes bez tipu</b>\n\n` +
      `Model dnes nenašiel žiadnu stávku s dostatočnou hodnotou. Radšej žiadny tip než zlý tip.\n\n` +
      `Uvidíme sa nabudúce! 👋`;
    const sent = await sendCustomMessage(text, target);
    res.json({ ok: sent.length > 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

/**
 * Silný tip dňa: každý deň najviac jeden – tip s najvyššou dôverou (aspoň 70 %)
 * spomedzi uložených jednotlivých tipov s výkopom v ten istý deň (slovenský čas).
 * Pri rovnakej dôvere rozhodne vyšší kurz, potom skorší výkop.
 * Ak už bol v ten deň iný tip odoslaný ako silný, ďalší sa ním nestane.
 */
function isStrongTipOfDay(tip: SavedTip, all: SavedTip[]): boolean {
  if (tip.legs?.length || tip.probability < STRONG_TIP_MIN_PROBABILITY) return false;
  if (tip.strongOfDay) return true;
  const day = dayKeySk(new Date(tip.matchDate));
  const sameDay = all.filter((t) => !t.legs?.length && t.status !== "void" && dayKeySk(new Date(t.matchDate)) === day);
  if (sameDay.some((t) => t.id !== tip.id && t.strongOfDay)) return false;
  const rank = (t: SavedTip) => [t.probability, t.odds ?? 0, -new Date(t.matchDate).getTime()];
  const better = (a: SavedTip, b: SavedTip) => {
    const ra = rank(a), rb = rank(b);
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] > rb[i];
    return a.savedAt < b.savedAt;
  };
  return sameDay.every((t) => t.id === tip.id || !better(t, tip));
}

// ---- Denné vyhodnotenie: všetky tipy a tikety dňa v jednej správe ----
/** Deň (YYYY-MM-DD) podľa slovenského času. */
function dayKeySk(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bratislava" }).format(date);
}

/** Čas výkopu v Bratislave, napríklad „20:45“. */
function timeSk(date: Date): string {
  return new Intl.DateTimeFormat("sk-SK", { timeZone: "Europe/Bratislava", hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
}

/** Výkop tipu v ms; pri tikete výkop posledného zápasu. 0, ak dátum chýba. */
function tipKickMs(t: SavedTip): number {
  const dates = t.legs && t.legs.length > 0 ? t.legs.map((l) => l.matchDate) : [t.matchDate];
  const times = dates.map((d) => new Date(d).getTime()).filter((n) => !isNaN(n));
  return times.length ? Math.max(...times) : 0;
}

/** Tip patrí k dňu výkopu; tiket k dňu posledného zápasu (vtedy sa dohrá). */
function tipDayKey(t: SavedTip): string | null {
  const dates = t.legs && t.legs.length > 0 ? t.legs.map((l) => l.matchDate) : [t.matchDate];
  const times = dates.map((d) => new Date(d).getTime()).filter((n) => !isNaN(n));
  if (times.length === 0) return null;
  return dayKeySk(new Date(Math.max(...times)));
}

app.post("/api/telegram/daily-results", async (req, res) => {
  try {
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }
    const day =
      typeof req.body?.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.day) ? req.body.day : dayKeySk(new Date());
    const force = req.body?.force === true;
    const target =
      req.body?.target === "premium" || req.body?.target === "vip" || req.body?.target === "both" || req.body?.target === "free"
        ? req.body.target
        : "both";

    // Najprv vyhodnotíme, čo sa medzitým dohralo.
    await checkPendingResults();

    const tips = statsTips(await listTips()).filter((t) => tipDayKey(t) === day);
    if (tips.length === 0) {
      res.json({ ok: false, empty: true });
      return;
    }
    const pendingCount = tips.filter((t) => t.status === "pending").length;
    if (pendingCount > 0 && !force) {
      res.json({ ok: false, pendingCount });
      return;
    }

    const text = buildDailyResultsText(tips, day);
    const sent = await sendCustomMessage(text, target);
    if (target === "free" && sent.length > 0) await setMeta(`freeDaySummary:${day}`, new Date().toISOString());
    res.json({ ok: sent.length > 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/telegram/weekly-report", async (req, res) => {
  try {
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }

    const tips = await listTips();
    const resolvedAll = statsTips(tips).filter((t) => t.status === "won" || t.status === "lost");

    // Týždeň = tipy na zápasy za posledných 7 dní (podľa dátumu zápasu).
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const inLastWeek = (t: SavedTip) => {
      const d = new Date(t.matchDate).getTime();
      return !isNaN(d) && d >= weekAgo;
    };
    const resolvedWeek = resolvedAll.filter(inLastWeek);
    const voidWeek = statsTips(tips).filter((t) => t.status === "void" && inLastWeek(t)).length;

    const wonWeek = resolvedWeek.filter((t) => t.status === "won").length;
    const lostWeek = resolvedWeek.length - wonWeek;
    const rateWeek = resolvedWeek.length > 0 ? ((wonWeek / resolvedWeek.length) * 100).toFixed(0) : null;

    // Zisk v jednotkách (1 jednotka na tip) - len z tipov, pri ktorých poznáme skutočný kurz.
    const withOdds = resolvedWeek.filter((t) => typeof t.odds === "number" && t.odds > 1);
    const profitWeek = withOdds.reduce((sum, t) => sum + (t.status === "won" ? t.odds! - 1 : -1), 0);
    const roiWeek = withOdds.length > 0 ? (profitWeek / withOdds.length) * 100 : null;

    const wonAll = resolvedAll.filter((t) => t.status === "won").length;
    const rateAll = resolvedAll.length > 0 ? ((wonAll / resolvedAll.length) * 100).toFixed(0) : null;

    // Najlepší trh týždňa (aspoň 3 vyhodnotené tipy, inak nemá porovnanie zmysel).
    const byMarket: Record<string, { won: number; total: number }> = {};
    for (const t of resolvedWeek) {
      if (!byMarket[t.market]) byMarket[t.market] = { won: 0, total: 0 };
      byMarket[t.market].total++;
      if (t.status === "won") byMarket[t.market].won++;
    }
    let bestMarket: string | null = null;
    let bestRate = -1;
    for (const [market, stats] of Object.entries(byMarket)) {
      if (stats.total < 3) continue;
      const rate = stats.won / stats.total;
      if (rate > bestRate) {
        bestRate = rate;
        bestMarket = market;
      }
    }

    const text =
      `📊 <b>Týždenný report</b> (posledných 7 dní)\n\n` +
      (resolvedWeek.length > 0
        ? `✅ Vyšlo: <b>${wonWeek}</b>   ❌ Nevyšlo: <b>${lostWeek}</b>\n` +
          `Úspešnosť týždňa: <b>${rateWeek} %</b>\n` +
          (voidWeek > 0 ? `↩ Vrátené: ${voidWeek}\n` : "") +
          (roiWeek !== null
            ? `Zisk: <b>${signed(profitWeek, 1)} j.</b> (ROI ${signed(roiWeek, 0)} %${
                withOdds.length < resolvedWeek.length ? `, z ${plural(withOdds.length, "tipu", "tipov", "tipov")} so známym kurzom` : ""
              })\n`
            : "") +
          (bestMarket ? `Najlepší trh: <b>${bestMarket}</b> (${(bestRate * 100).toFixed(0)} %)\n` : "")
        : `Tento týždeň zatiaľ nie sú vyhodnotené žiadne tipy.\n`) +
      (rateAll !== null ? `\nCelkovo od začiatku: <b>${rateAll} %</b> (${wonAll} z ${resolvedAll.length})\n` : "") +
      `\n<i>Poctivá história – vrátane prehratých tipov.</i>`;

    const target =
      req.body?.target === "premium" || req.body?.target === "vip" || req.body?.target === "both" || req.body?.target === "free"
        ? req.body.target
        : "both";
    const sent = await sendCustomMessage(text, target);
    res.json({ ok: sent.length > 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Mesačný súhrn: všetky tipy daného mesiaca (podľa dátumu zápasu) ----
const MONTH_NAMES = ["január", "február", "marec", "apríl", "máj", "jún", "júl", "august", "september", "október", "november", "december"];

/** Mesiac vo formáte RRRR-MM; bez neho aktuálny mesiac (prvé 3 dni mesiaca ešte predošlý). */
function reportMonth(input: unknown): string {
  if (typeof input === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(input)) return input;
  const today = dayKeySk(new Date());
  if (Number(today.slice(8, 10)) > 3) return today.slice(0, 7);
  const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 2, 1));
  return d.toISOString().slice(0, 7);
}

function buildMonthlyReport(tips: SavedTip[], month: string) {
  const [y, m] = month.split("-").map(Number);
  const label = `${MONTH_NAMES[m - 1]} ${y}`;
  // Deň zápasu podľa slovenského času (tiket = deň posledného zápasu).
  const inMonth = (t: SavedTip) => (tipDayKey(t) ?? "").slice(0, 7) === month;
  const all = statsTips(tips).filter(inMonth);
  const resolved = all.filter((t) => t.status === "won" || t.status === "lost");
  const won = resolved.filter((t) => t.status === "won").length;
  const lost = resolved.length - won;
  const voided = all.filter((t) => t.status === "void").length;
  const pending = all.filter((t) => t.status === "pending").length;
  const rate = resolved.length > 0 ? (won / resolved.length) * 100 : null;
  const withOdds = resolved.filter((t) => typeof t.odds === "number" && t.odds > 1);
  const profit = withOdds.reduce((sum, t) => sum + (t.status === "won" ? t.odds! - 1 : -1), 0);
  const roi = withOdds.length > 0 ? (profit / withOdds.length) * 100 : null;
  const avgOdds = withOdds.length > 0 ? withOdds.reduce((s, t) => s + t.odds!, 0) / withOdds.length : null;

  // Pri každom trhu aj to, koľko model v priemere sľuboval (len tipy so známou dôverou) –
  // „model sľuboval / naozaj vyšlo“ (21. 10. 2026, len v appke, do Telegramu nejde).
  const byMarketMap: Record<string, { won: number; total: number; probSum: number; probN: number }> = {};
  for (const t of resolved) {
    const key = t.legs && t.legs.length > 1 ? "Tikety" : t.market;
    if (!byMarketMap[key]) byMarketMap[key] = { won: 0, total: 0, probSum: 0, probN: 0 };
    byMarketMap[key].total++;
    if (t.status === "won") byMarketMap[key].won++;
    if (!(t.legs && t.legs.length > 1) && typeof t.probability === "number" && !t.probabilityEstimated && !t.restoredFromDaily) {
      byMarketMap[key].probSum += t.probability;
      byMarketMap[key].probN++;
    }
  }
  const byMarket = Object.entries(byMarketMap)
    .map(([market, v]) => ({
      market, won: v.won, total: v.total, rate: (v.won / v.total) * 100,
      promised: v.probN ? v.probSum / v.probN : null, promisedCount: v.probN,
    }))
    .sort((a, b) => b.total - a.total || b.rate - a.rate);

  // Najlepší a najhorší deň (podľa zisku v jednotkách).
  const byDay: Record<string, number> = {};
  for (const t of withOdds) {
    const day = tipDayKey(t);
    if (!day) continue;
    byDay[day] = (byDay[day] ?? 0) + (t.status === "won" ? t.odds! - 1 : -1);
  }
  const days = Object.entries(byDay).sort((a, b) => b[1] - a[1]);
  const fmtDay = (iso: string) => `${Number(iso.slice(8, 10))}. ${Number(iso.slice(5, 7))}.`;
  const bestDay = days.length > 0 && days[0][1] > 0 ? { day: fmtDay(days[0][0]), profit: days[0][1] } : null;

  // Najdlhšia séria výhier v mesiaci.
  let streak = 0, bestStreak = 0;
  for (const t of [...resolved].sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime())) {
    streak = t.status === "won" ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }

  const text =
    `🗓 <b>Mesačný súhrn – ${label}</b>\n\n` +
    (resolved.length > 0
      ? `✅ Vyšlo: <b>${won}</b>   ❌ Nevyšlo: <b>${lost}</b>\n` +
        `Úspešnosť: <b>${fmtNum(rate!, 0)} %</b> (${won} z ${resolved.length})\n` +
        (voided > 0 ? `↩ Vrátené: ${voided}\n` : "") +
        (roi !== null
          ? `Zisk: <b>${signed(profit, 1)} j.</b> (ROI ${signed(roi, 0)} %${
              withOdds.length < resolved.length ? `, z ${plural(withOdds.length, "tipu", "tipov", "tipov")} so známym kurzom` : ""
            })\n`
          : "") +
        (avgOdds !== null ? `Priemerný kurz: ${fmtNum(avgOdds, 2)}\n` : "") +
        (bestStreak >= 2 ? `Najdlhšia séria výhier: ${bestStreak}\n` : "") +
        (bestDay ? `Najlepší deň: ${bestDay.day} (${signed(bestDay.profit, 1)} j.)\n` : "") +
        (byMarket.length > 0
          ? `\n<b>Podľa trhov</b>\n` + byMarket.map((b) => `• ${b.market}: ${b.won} z ${b.total} (${fmtNum(b.rate, 0)} %)`).join("\n") + "\n"
          : "")
      : `V tomto mesiaci zatiaľ nie sú vyhodnotené žiadne tipy.\n`) +
    (pending > 0 ? `\n⏳ Ešte sa hrá: ${pending}\n` : "") +
    `\n<i>Poctivá história – vrátane prehratých tipov. 1 j. = 1 jednotka vkladu.</i>`;

  return {
    month, label, total: all.length, resolved: resolved.length, won, lost, voided, pending,
    rate, profit: withOdds.length > 0 ? profit : null, roi, avgOdds, oddsCount: withOdds.length,
    bestStreak, bestDay, byMarket, text,
  };
}

app.get("/api/reports/monthly", async (req, res) => {
  try {
    res.json(buildMonthlyReport(dedupeTips(await listTips()), reportMonth(req.query.month)));
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/telegram/monthly-report", async (req, res) => {
  try {
    if (!isTelegramEnabled()) {
      res.status(400).json({ error: "Telegram nie je na serveri nastavený." });
      return;
    }
    if (TIPS_TO_CHANNELS_OFF) {
      res.status(400).json({ error: CHANNELS_OFF_ERROR });
      return;
    }
    const report = buildMonthlyReport(dedupeTips(await listTips()), reportMonth(req.body?.month));
    const target =
      req.body?.target === "premium" || req.body?.target === "vip" || req.body?.target === "both" || req.body?.target === "free"
        ? req.body.target
        : "both";
    const sent = await sendCustomMessage(report.text, target);
    res.json({ ok: sent.length > 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Sem posiela Telegram prichádzajúce správy od používateľov (nová správa, stlačenie tlačidla).
/** Tajný kľúč webhooku odvodený od tokenu bota (bez ďalšieho nastavovania na Renderi). */
function telegramWebhookSecret(): string | undefined {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return undefined;
  return crypto.createHash("sha256").update("tipradar-webhook:" + token).digest("hex").slice(0, 48);
}

app.post("/api/telegram/webhook", async (req, res) => {
  // Správy prijímame len od Telegramu: pri nastavení webhooku dostal tajný kľúč,
  // ktorý posiela v hlavičke. Podvrhnuté požiadavky sa ticho ignorujú.
  const expected = telegramWebhookSecret();
  if (expected && req.get("X-Telegram-Bot-Api-Secret-Token") !== expected) {
    res.sendStatus(200);
    return;
  }
  try {
    await handleTelegramUpdate(req.body);
  } catch (err) {
    console.error("Spracovanie Telegram webhooku zlyhalo:", err);
  }
  res.sendStatus(200); // Telegram vyžaduje vždy 200, inak to bude skúšať doručiť znova
});

// Otvor túto adresu v prehliadači RAZ po nasadení appky, aby Telegram vedel, kam posielať správy.
app.get("/api/telegram/setup-webhook", async (req, res) => {
  try {
    // Render appke posiela požiadavky interne cez http, aj keď zvonka beží na
    // https - preto sa protokol nedá spoľahnúť na req.protocol a natvrdo
    // použijeme https (Telegram aj tak vyžaduje výhradne https adresu).
    const webhookUrl = `https://${req.get("host")}/api/telegram/webhook`;
    await setTelegramWebhook(webhookUrl, telegramWebhookSecret());
    res.send(`Hotovo! Webhook nastavený na: ${webhookUrl}`);
  } catch (err: any) {
    res.status(502).send(`Nastavenie webhooku zlyhalo: ${err.message ?? String(err)}`);
  }
});

// Ručná oprava tipu (výsledok, kurz, pri tikete výsledky zápasov).
app.post("/api/tips/:id/edit", async (req, res) => {
  try {
    const tip = (await listTips()).find((t) => t.id === req.params.id);
    if (!tip) {
      res.status(404).json({ error: "Tip sa nenašiel." });
      return;
    }
    const patch = buildTipEdit(tip, req.body ?? {});
    // „Len sledovať“ sa dá zapnúť aj dodatočne (napr. tip z Ligy majstrov uložený ako bežný).
    if (typeof req.body?.watchOnly === "boolean") {
      // 23. 11. 2026 (Michal): ani ručný presun zo sledovaných do štatistík nesmie pridať 2. tip toho istého druhu zo zápasu.
      if (!req.body.watchOnly && tip.watchOnly && !(tip.legs && tip.legs.length) && Number(tip.fixtureId) > 0) {
        const probe: SavedTip = { ...tip, watchOnly: undefined };
        if (await applySameTypeRule(probe)) {
          res.status(409).json({ error: "Tento zápas už má v štatistikách tip toho istého druhu – zo zápasu ide klientom najviac 1 tip z druhu." });
          return;
        }
      }
      if (req.body.watchOnly) patch.watchOnly = true;
      else patch.watchOnly = undefined;
      // Spätná kontrola 60 / 40 (27. 10. 2026): značka, aby sa presun dal vrátiť a na webe priznať.
      if (typeof req.body?.retroStrict === "boolean") {
        patch.retroStrict = req.body.retroStrict && req.body.watchOnly ? true : undefined;
        patch.strictFail = req.body.retroStrict && req.body.watchOnly ? true : undefined;
      }
      // Samotné presunutie medzi sledované nie je oprava výsledku – bez značky „upravené“.
      const sameStatus = patch.status === undefined || patch.status === tip.status;
      const sameOdds = patch.odds === undefined || patch.odds === (tip.odds ?? null);
      const sameLegs = patch.legs === undefined || JSON.stringify(patch.legs) === JSON.stringify(tip.legs);
      if (sameStatus && sameOdds && sameLegs && !tip.edited) delete patch.edited;
    }
    await updateTip(tip.id, patch);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});


// ---- Denný súhrn (/suhrn) – za heslom, dáta v tej istej databáze ako história tipov ----
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function cleanTips(tips: unknown): unknown[] {
  if (!Array.isArray(tips)) return [];
  return tips.slice(0, 200).map((t: any) => ({
    time: String(t?.time ?? "").slice(0, 5),
    match: String(t?.match ?? "").slice(0, 120),
    tip: String(t?.tip ?? "").slice(0, 160),
    odds: String(t?.odds ?? "").slice(0, 12),
    result: ["won", "lost", "void"].includes(t?.result) ? t.result : "",
  }));
}

app.get(["/suhrn", "/suhrn/"], (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "suhrn.html"));
});

// ---- Výsledky tipov na Instagram (/ig-tipy) – 13. 11. 2026 (Michal: „ako surebety – obrázky so zápasmi a zhodnotenie dňa + krátky text“) ----
// Len tipy, ktoré sa rátajú do štatistík (statsTips: bez sledovaných, duplicít a vyradených súťaží).
app.get(["/ig-tipy", "/ig-tipy/"], (_req, res) => {
  res.set("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "..", "public", "ig-tipy.html"));
});
const igScore = (h?: number | null, a?: number | null) => (typeof h === "number" && typeof a === "number" ? { home: h, away: a } : null);
/** Číslo tímu z adresy znaku (API-Football) – znak na tiket ide cez /api/ig/logo. */
const igLogoId = (url?: string): number | null => { const m = /\/football\/teams\/(\d+)\.png$/.exec(url ?? ""); return m ? Number(m[1]) : null; };
function igView(t: SavedTip) {
  const score = igScore;
  return {
      id: t.id,
      day: tipDayKey(t),
      kickoff: t.matchDate,
      league: t.leagueName,
      homeLogo: igLogoId(t.homeTeamLogo),
      awayLogo: igLogoId(t.awayTeamLogo),
      home: translateTeamName(t.homeTeam),
      away: translateTeamName(t.awayTeam),
      market: t.market,
      selection: translateNamesInText(t.selection, t.homeTeam, t.awayTeam),
      odds: typeof t.odds === "number" && t.odds > 1 ? t.odds : null,
      minOdds: t.legs && t.legs.length ? null : minOddsFor(t),
      probability: t.probability,
      status: t.status,
      score: score(t.actualHomeGoals, t.actualAwayGoals),
      units: t.status === "pending" ? null : tipUnits(t),
      legs: (t.legs ?? []).map((l) => ({
        home: translateTeamName(l.homeTeam),
        away: translateTeamName(l.awayTeam),
        market: l.market,
        selection: translateNamesInText(l.selection, l.homeTeam, l.awayTeam),
        status: l.status,
        score: score(l.actualHomeGoals, l.actualAwayGoals),
      })),
  };
}
// 16. 11. 2026 (Michal): týždenný a mesačný report – všetky tipy zo štatistík v období od–do (vrátane).
app.get("/api/ig/range", async (req, res) => {
  try {
    const from = typeof req.query.from === "string" && DAY_RE.test(req.query.from) ? req.query.from : "";
    const to = typeof req.query.to === "string" && DAY_RE.test(req.query.to) ? req.query.to : "";
    if (!from || !to || from > to) return res.status(400).json({ error: "Zlé obdobie." });
    const all = statsTips(await listTips());
    const tips = all.filter((t) => { const d = tipDayKey(t); return !!d && d >= from && d <= to; }).sort((a, b) => tipKickMs(a) - tipKickMs(b));
    const days = [...new Set(all.map((t) => tipDayKey(t)).filter((d): d is string => !!d))].sort();
    res.json({ from, to, tips: tips.map(igView), days });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
// 23. 12. 2026 (Michal): Tiket – pri rohoch, kartách, strelách a fauloch skutočný počet z API (namiesto skóre zápasu).
// 23. 12. 2026: znak tímu cez náš server – obrázok z cudzej adresy by sa z plátna nedal stiahnuť.
const igLogoCache = new Map<number, Buffer>();
app.get("/api/ig/logo/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).end();
  try {
    let img = igLogoCache.get(id);
    if (!img) {
      const r = await axios.get(`https://media.api-sports.io/football/teams/${id}.png`, { responseType: "arraybuffer", timeout: 8000, maxContentLength: 2_000_000 });
      img = Buffer.from(r.data);
      if (igLogoCache.size >= 300) igLogoCache.clear();
      igLogoCache.set(id, img);
    }
    res.set("Cache-Control", "private, max-age=604800").type("png").send(img);
  } catch {
    res.status(404).end();
  }
});
const ticketStatCache = new Map<string, string>();
app.get("/api/ig/ticket-stats", async (req, res) => {
  try {
    const ids = String(req.query.ids ?? "").split(",").filter(Boolean).slice(0, 20);
    const tips = statsTips(await listTips()).filter((t) => ids.includes(t.id) && t.status !== "pending" && t.fixtureId > 0);
    const out: Record<string, string> = {};
    await Promise.all(tips.map(async (t) => {
      const key = `${t.fixtureId}|${t.market}`;
      let txt = ticketStatCache.get(key);
      if (txt === undefined) {
        const s = await getFixtureCornersAndCards(t.fixtureId);
        const [label, list, total] = /rohy/i.test(t.market) ? ["Rohy", s.cornersByTeam, s.corners] as const
          : /karty/i.test(t.market) ? ["Karty", s.cardsByTeam, s.cards] as const
          : t.market === "Strely v zápase" ? ["Strely", s.totalShotsByTeam, s.totalShots] as const
          : /strely/i.test(t.market) ? ["Strely na bránu", s.shotsByTeam, s.shotsOnGoal] as const
          : /fauly/i.test(t.market) ? ["Fauly", s.foulsByTeam, s.fouls] as const : ["", null, null] as const;
        if (!label || /polčas/i.test(t.market)) return;
        const home = list && list.length === 2 ? list.find((x) => x.team === t.homeTeam) ?? list[0] : null;
        const away = list && home ? list.find((x) => x !== home) ?? null : null;
        if (/domácich|hostí/i.test(t.market)) {
          const side = /domácich/i.test(t.market) ? home : away;
          if (!side) return;
          txt = `${label}: ${side.value}`;
        } else if (/handicap|každého tímu/i.test(t.market)) {
          if (!home || !away) return;
          txt = `${label} ${home.value} : ${away.value}`;
        } else {
          if (total == null) return;
          txt = `${label} spolu: ${total}`;
        }
        ticketStatCache.set(key, txt);
      }
      out[t.id] = txt;
    }));
    res.json({ stats: out });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
app.get("/api/ig/day", async (req, res) => {
  try {
    const q = typeof req.query.day === "string" ? req.query.day : "";
    const day = DAY_RE.test(q) ? q : dayKeySk(new Date());
    const all = statsTips(await listTips());
    const view = igView;
    const dayTips = all.filter((t) => tipDayKey(t) === day).sort((a, b) => tipKickMs(a) - tipKickMs(b));
    // Bilancia mesiaca do vybraného dňa (vrátane) – len dohrané tipy.
    const month = day.slice(0, 7);
    const monthDone = all.filter((t) => {
      const d = tipDayKey(t);
      return !!d && d.slice(0, 7) === month && d <= day && (t.status === "won" || t.status === "lost");
    });
    const days = [...new Set(all.map((t) => tipDayKey(t)).filter((d): d is string => !!d))].sort();
    res.json({
      day,
      tips: dayTips.map(view),
      month: { key: month, tips: monthDone.length, won: monthDone.filter((t) => t.status === "won").length, units: monthDone.reduce((s, t) => s + tipUnits(t), 0) },
      days,
    });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Instagram (/instagram) – Reel „Model vs. kancelária“ a piatkový bezplatný tip ----
app.get(["/instagram", "/instagram/"], (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "instagram.html"));
});

// ---- TIPREX (/tiprex) – samostatný model pre zahraničie, skúška od 18. 11. 2026 (src/tiprex.ts) ----
// 6. 12. 2026 (Michal): TIPRION už nie je v Nástrojoch TipRadaru – má vlastnú appku na tiprion.com/app; staré adresy tam presmerujú.
app.get(["/tiprion", "/tiprion/", "/tiprex", "/tiprex/", "/verdiq", "/verdiq/"], (_req, res) => { res.redirect(302, "https://tiprion.com/app"); });
app.get(["/app", "/app/"], (req, res, next) => {
  if (!TIPRION_HOSTS.includes((req.hostname || "").toLowerCase())) { next(); return; }
  res.set("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "..", "public", "tiprex.html"));
});
app.post("/api/tiprex/send", express.json(), async (req, res) => { // 6. 12. 2026: tlačidlo „Poslať do Telegramu“ v app.tiprion.com
  try { const img = typeof req.body?.image === "string" ? req.body.image : undefined; const p = await sendTiprexPick(String(req.body?.id ?? ""), img, Number(req.body?.tipNo) || undefined, req.body?.asTip === true); res.json({ ok: true, sentAt: p.sentAt, resultSentAt: p.resultSentAt, tipNo: p.tipNo }); }
  catch (err: any) { res.status(400).json({ error: err?.message || "Nepodarilo sa poslať." }); }
});
app.post("/api/tiprex/send-free", express.json(), async (req, res) => { // 12. 12. 2026: TIPRION Free – len text, po kliknutí
  try { const p = await sendTiprexFree(String(req.body?.id ?? ""), req.body?.asTip === true, Number(req.body?.tipNo) || undefined); res.json({ ok: true, freeSentAt: p.freeSentAt, freeResultSentAt: p.freeResultSentAt }); }
  catch (err: any) { res.status(400).json({ error: err?.message || "Nepodarilo sa poslať." }); }
});
app.post("/api/tiprex/send-free-album", express.json({ limit: "25mb" }), async (req, res) => { // 19. 12. 2026: TIPRION Free – album výsledkov dňa
  try { const items = Array.isArray(req.body?.items) ? req.body.items : []; const ps = await sendTiprexFreeAlbum(items.map((x: any) => ({ id: String(x?.id ?? ""), image: String(x?.image ?? ""), tipNo: Number(x?.tipNo) || undefined }))); res.json({ ok: true, sent: ps.map((p) => ({ id: p.id, freeResultSentAt: p.freeResultSentAt })) }); }
  catch (err: any) { res.status(400).json({ error: err?.message || "Nepodarilo sa poslať." }); }
});
app.get("/api/tiprex/telegram", async (_req, res) => { // 7. 12. 2026: vlastný bot TIPRION – stav
  try { res.json(await tiprionTelegramStatus()); } catch (err: any) { res.status(500).json({ error: err?.message }); }
});
app.post("/api/tiprex/telegram/test-alert", async (_req, res) => { // 7. 12. 2026: skúšobné upozornenie Michalovi
  try { const ok = await tiprexTestAlert(); if (!ok) throw new Error("Upozornenie sa nepodarilo poslať (bot TIPRION / TELEGRAM_ADMIN_CHAT_ID)."); res.json({ ok }); } catch (err: any) { res.status(400).json({ error: err?.message || "Nepodarilo sa." }); }
});
app.post("/api/tiprex/telegram/connect", async (_req, res) => {
  try { res.json({ ok: true, chat: await tiprionTelegramConnect() }); } catch (err: any) { res.status(400).json({ error: err?.message || "Nepodarilo sa." }); }
});
app.get("/api/tiprex/v2", async (_req, res) => { // 27. 12. 2026: nový systém TIPRION – tichá skúška
  try { res.json(await v2Summary()); }
  catch (err: any) { res.status(500).json({ error: String(err?.message ?? err) }); }
});
app.get("/api/tiprex", async (_req, res) => {
  try { res.json(await tiprexSummary()); }
  catch (err: any) { res.status(500).json({ error: String(err?.message ?? err) }); }
});

// ---- Surebety (/surebety) – Michalov vedľajší projekt, skúška od 2. 11. 2026 ----
// Nedotýka sa tipov, štatistík ani klientov. Logika v src/surebets.ts.
app.get(["/surebety", "/surebety/", "/arbrex", "/arbrex/"], (_req, res) => { // 12. 11. 2026: ARBREX = projekt surebetov
  res.set("Cache-Control", "no-cache");
  res.sendFile(path.join(__dirname, "..", "public", "surebety.html"));
});
app.get("/api/surebets", async (req, res) => {
  try {
    const mine = await getMyBooks();
    const scope = req.query.scope === "mine" ? "mine" : req.query.scope === "top" ? "top" : "all";
    const top = topBooksPresent();
    const list = computeSurebets(scope === "mine" ? (mine.length >= 2 ? mine : ["-"]) : scope === "top" ? (top.length >= 2 ? top : ["-"]) : null);
    res.json({ status: surebetStatus(), myBooks: mine, scope, surebets: list.slice(0, 200) });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? String(err) });
  }
});
app.post("/api/surebets/scan", async (_req, res) => {
  await scanSurebets();
  res.json({ status: surebetStatus() });
});
app.post("/api/surebets/books", async (req, res) => {
  const books = Array.isArray(req.body?.books) ? req.body.books.map(String).filter(Boolean) : [];
  await setMyBooks(books);
  res.json({ ok: true, myBooks: await getMyBooks() });
});
app.get("/api/surebets/log", async (_req, res) => {
  try {
    res.json({ entries: await surebetLog(), myBooks: await getMyBooks(), topBooks: TOP_BOOKS });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? String(err) });
  }
});
// 12. 11. 2026: výsledok zápasu pre obrázok vyhodnoteného surebetu (Instagram)
app.get("/api/surebets/result", async (req, res) => {
  const id = Number(req.query.fixture);
  if (!id) return res.status(400).json({ error: "Chýba zápas." });
  try {
    res.json(await fixtureResult(id));
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? String(err) });
  }
});
startSurebetScanner(LEAGUE_PRESETS, TIPREX_EXTRA_LEAGUES); // TIPREX: kurzy aj ďalších súťaží (do surebetov sa nerátajú)
setOnScan(async () => {
  await updateTiprexClosing().catch((err) => console.error("TIPREX – CLV zlyhalo:", err)); // TIPREX: posledný férový kurz pred výkopom (CLV)
  await updateV2Closing().catch((err) => console.error("TIPRION nový systém – kurz pred výkopom:", err?.message ?? err));
  await snapshotOpeningOdds().catch((err) => console.error("Ranné kurzy Pinnacle zlyhali:", err)); // 23. 11. 2026: pohyb kurzov
});

// ---- Valuebety odstránené z appky (15. 11. 2026, Michal). Staré záznamy ostávajú v Upstash (tipradar_valuebets). ----
app.get(["/valuebety", "/valuebety/"], (_req, res) => res.redirect("/"));

// ---- Superkurzy odstránené z appky (5. 11. 2026, Michal). Staré záznamy ostávajú v Upstash. ----
app.get(["/superkurzy", "/superkurzy/"], (_req, res) => res.redirect("/"));

// ---- Analýza zápasu (/analyza) – skúška podľa fairside, od 5. 11. 2026, len pre Michala ----
// Len číta: analyzeFixture(record = false) nič nezapisuje do tipov, štatistík, tichej evidencie ani na Telegram.
const analyzaFixtureCache = new Map<string, { at: number; fixtures: any[] }>();
const analyzaResultCache = new Map<number, { at: number; payload: any }>();
const analyzaRunning = new Map<number, Promise<any>>();
app.get(["/analyza", "/analyza/"], (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(__dirname, "..", "public", "analyza.html"));
});
app.get("/api/analyza/fixtures", async (req, res) => {
  try {
    const day = String(req.query.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
      res.status(400).json({ error: "Chýba dátum." });
      return;
    }
    const out: any[] = [];
    await Promise.all(
      LEAGUE_PRESETS.map(async (league) => {
        const key = `${league.id}|${day}`;
        const cached = analyzaFixtureCache.get(key);
        if (cached && Date.now() - cached.at < 2 * 60 * 60 * 1000) {
          out.push(...cached.fixtures);
          return;
        }
        try {
          const fixtures = await getFixturesByLeague(league.id, seasonOfDate(day), 60, day, true);
          analyzaFixtureCache.set(key, { at: Date.now(), fixtures });
          out.push(...fixtures);
        } catch {
          if (cached) out.push(...cached.fixtures);
        }
      })
    );
    for (const [k, v] of analyzaFixtureCache) if (Date.now() - v.at > 24 * 60 * 60 * 1000) analyzaFixtureCache.delete(k);
    out.sort((a, b) => a.timestamp - b.timestamp);
    res.json({ fixtures: out, leagues: LEAGUE_PRESETS });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
app.post("/api/analyza", async (req, res) => {
  try {
    const fixture = req.body?.fixture;
    const fixtureId = Number(fixture?.fixtureId);
    if (!fixture || !fixtureId || !fixture.league?.id || !fixture.homeTeam?.id || !fixture.awayTeam?.id) {
      res.status(400).json({ error: "Chýbajú údaje zápasu." });
      return;
    }
    const fresh = req.body?.fresh === true;
    const cached = analyzaResultCache.get(fixtureId);
    if (!fresh && cached && Date.now() - cached.at < 20 * 60 * 1000) {
      res.json(cached.payload);
      return;
    }
    let job = analyzaRunning.get(fixtureId);
    if (!job) {
      const season = Number(fixture.league.season) || seasonOfDate(String(fixture.date).slice(0, 10));
      job = analyzeFixture(fixture, fixture.league.id, season, false).finally(() => analyzaRunning.delete(fixtureId));
      analyzaRunning.set(fixtureId, job);
    }
    const { result, cupNote } = await job;
    const payload = { ...result, cupNote, analyzedAt: new Date().toISOString() };
    analyzaResultCache.set(fixtureId, { at: Date.now(), payload });
    for (const [k, v] of analyzaResultCache) if (Date.now() - v.at > 3 * 60 * 60 * 1000) analyzaResultCache.delete(k);
    res.json(payload);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- „Opýtajte sa radaru“ v Telegram bote (17. 11. 2026, Michal) ----
// Človek napíše botovi zápas alebo tím, server nájde najbližší zápas (dnes + 3 dni, našich 17 súťaží),
// spustí model bez zápisu (record = false) a vráti čísla. Konkrétny tip neprezradí – ten dostávajú členovia.
const RADAR_DAILY_LIMIT = 15;
// 17. 11. 23:20: hľadanie cez všetky zápasy dňa (jedna požiadavka na deň), 7 dní dopredu; zápas mimo našich súťaží → vysvetlenie.
const radarUse = new Map<string, { day: string; n: number }>();
const normName = (v: string) => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
async function fixturesForDay(day: string): Promise<any[]> {
  const out: any[] = [];
  await Promise.all(
    LEAGUE_PRESETS.map(async (league) => {
      const key = `${league.id}|${day}`;
      const cached = analyzaFixtureCache.get(key);
      if (cached && Date.now() - cached.at < 2 * 60 * 60 * 1000) { out.push(...cached.fixtures); return; }
      try {
        const fixtures = await getFixturesByLeague(league.id, seasonOfDate(day), 60, day, true);
        analyzaFixtureCache.set(key, { at: Date.now(), fixtures });
        out.push(...fixtures);
      } catch {
        if (cached) out.push(...cached.fixtures);
      }
    })
  );
  return out;
}
function teamMatches(query: string, teamName: string): boolean {
  const q = normName(query);
  if (q.length < 3) return false;
  for (const n of [normName(teamName), normName(translateTeamName(teamName))]) {
    if (!n) continue;
    if (n === q || n.includes(q) || (n.length >= 4 && q.includes(n))) return true;
    const nt = n.split(" "), qt = q.split(" ").filter((t) => t.length >= 3);
    if (qt.length && qt.every((t) => nt.some((w) => w.startsWith(t)))) return true;
  }
  return false;
}
const radarDayCache = new Map<string, { at: number; fixtures: any[] }>();
async function radarFixturesForDay(day: string): Promise<any[]> {
  const c = radarDayCache.get(day);
  if (c && Date.now() - c.at < 60 * 60 * 1000) return c.fixtures;
  try {
    const fixtures = await getAllFixturesByDate(day);
    radarDayCache.set(day, { at: Date.now(), fixtures });
    for (const [k, v] of radarDayCache) if (Date.now() - v.at > 6 * 60 * 60 * 1000) radarDayCache.delete(k);
    return fixtures;
  } catch {
    return c?.fixtures ?? (await fixturesForDay(day));
  }
}
/** Nájde najbližší zápas (dnes + 7 dní) zo všetkých súťaží sveta; tracked = súťaž je medzi našimi 18. */
async function findRadarFixture(text: string): Promise<{ fixture: any | null; tracked: boolean; looksLikeMatch: boolean }> {
  const clean = text.replace(/[?!.]+$/g, "").trim();
  // „Arsenal Ž – Lyon Ž“ / „(ženy)“ / „women“ = ženský zápas (17. 11. 2026, Michal skúšal ženskú Ligu majstrov).
  const womenQ = /(^|\s)(ž|z|w|zeny|ženy|women)(\s|$)|\((ž|ženy|zeny|w|women)\)/i.test(clean.replace(/\s*[-–—]\s*/g, " "));
  const isWomen = (name: string) => /\sW$|women|\(ženy\)|feminin|frauen/i.test(name);
  const parts = clean.replace(/\((ž|ženy|zeny|w|women)\)/gi, " ").split(/\s+[-–—:]\s+|\s+vs?\.?\s+|\s*[–—]\s*/i).map((x) => x.replace(/(^|\s)(ž|zeny|ženy|women|w)(?=\s|$)/gi, " ").trim()).filter(Boolean);
  const looksLikeMatch = parts.length === 2 && parts.every((x) => x.length >= 3 && x.length <= 40);
  // Jeden tím: len krátka správa (1 – 3 slová), inak je to bežná otázka pre Michala.
  if (parts.length > 2 || (parts.length === 1 && (clean.length > 30 || clean.split(/\s+/).length > 3))) return { fixture: null, tracked: false, looksLikeMatch: false };
  const now = Date.now();
  const tracked = new Set(LEAGUE_PRESETS.map((l) => Number(l.id)));
  let other: any = null;
  for (let i = 0; i <= 7; i++) {
    const day = dayKeySk(new Date(now + i * 864e5));
    const fx = (await radarFixturesForDay(day)).filter((f) => new Date(f.date).getTime() > now - 5 * 60 * 1000);
    const hits = fx.filter((f) => {
      const h = f.homeTeam?.name ?? "", a = f.awayTeam?.name ?? "";
      if (isWomen(h) !== womenQ) return false;
      if (parts.length === 2) return (teamMatches(parts[0], h) && teamMatches(parts[1], a)) || (teamMatches(parts[0], a) && teamMatches(parts[1], h));
      return teamMatches(parts[0], h) || teamMatches(parts[0], a);
    });
    const ours = hits.find((f) => tracked.has(Number(f.league?.id)));
    if (ours) return { fixture: ours, tracked: true, looksLikeMatch: true };
    if (!other && hits.length) other = hits[0];
    if (other && parts.length === 2) break;
  }
  return { fixture: other, tracked: false, looksLikeMatch: looksLikeMatch || !!other };
}
async function analyzeCached(fixture: any): Promise<any> {
  const fixtureId = Number(fixture.fixtureId);
  const cached = analyzaResultCache.get(fixtureId);
  if (cached && Date.now() - cached.at < 20 * 60 * 1000) return cached.payload;
  let job = analyzaRunning.get(fixtureId);
  if (!job) {
    const season = Number(fixture.league?.season) || seasonOfDate(String(fixture.date).slice(0, 10));
    job = analyzeFixture(fixture, fixture.league.id, season, false).finally(() => analyzaRunning.delete(fixtureId));
    analyzaRunning.set(fixtureId, job);
  }
  const { result, cupNote } = await job;
  const payload = { ...result, cupNote, analyzedAt: new Date().toISOString() };
  analyzaResultCache.set(fixtureId, { at: Date.now(), payload });
  return payload;
}
const n1 = (v: any) => (typeof v === "number" && Number.isFinite(v) ? v.toFixed(1).replace(".", ",") : null);
setAskRadarHandler(async (text, chatId): Promise<AskRadarAnswer> => {
  const { fixture, tracked, looksLikeMatch } = await findRadarFixture(text);
  if (fixture && !tracked) {
    const m = `${translateTeamName(fixture.homeTeam.name)} – ${translateTeamName(fixture.awayTeam.name)}`;
    return {
      kind: "notfound",
      text: `🔎 Našiel som <b>${escapeHtml(m)}</b> (${escapeHtml(String(fixture.league?.name ?? ""))}), ale túto súťaž radar nesleduje – nemá pre ňu dosť spoľahlivé čísla.\n\nRadar sleduje 15 súťaží: top 5 líg, Ligu majstrov, Ligu národov, Niké ligu, Chance Ligu a ďalšie. Skúste zápas z nich, napríklad <i>Arsenal – Chelsea</i>.`,
    };
  }
  if (!fixture) {
    if (!looksLikeMatch) return { kind: "none" };
    return {
      kind: "notfound",
      text: `🔎 Tento zápas som v najbližších 7 dňoch nenašiel.\n\nRadar sleduje 16 súťaží (top 5 líg, Liga majstrov a ďalšie). Skúste napísať názvy tímov inak, napríklad <i>Arsenal – Chelsea</i>.`,
    };
  }
  const day = dayKeySk(new Date());
  const use = radarUse.get(chatId);
  const n = use && use.day === day ? use.n : 0;
  if (n >= RADAR_DAILY_LIMIT) {
    return { kind: "notfound", text: `🔎 Dnes ste sa už radaru pýtali ${RADAR_DAILY_LIMIT}-krát. Zajtra sa pokojne pýtajte znova 🙂` };
  }
  radarUse.set(chatId, { day, n: n + 1 });
  const home = translateTeamName(fixture.homeTeam.name), away = translateTeamName(fixture.awayTeam.name);
  const match = `${home} – ${away}`;
  const r = await analyzeCached(fixture);
  const kick = new Date(fixture.date);
  const dayTxt = new Intl.DateTimeFormat("sk-SK", { timeZone: "Europe/Bratislava", weekday: "short", day: "numeric", month: "numeric" }).format(kick);
  const lg = LEAGUE_PRESETS.find((l) => Number(l.id) === Number(fixture.league?.id));
  const lines: string[] = [`🔎 <b>${escapeHtml(match)}</b>`, `<i>${escapeHtml(String((lg as any)?.name ?? fixture.league?.name ?? ""))} · ${dayTxt} ${timeSk(kick)}</i>`, ""];
  const xg = r.expectedGoals;
  if (xg && typeof xg.home === "number") lines.push(`⚽ Očakávané góly: <b>${n1(xg.home)} : ${n1(xg.away)}</b> (spolu ${n1(xg.home + xg.away)})`);
  if (r.corners?.expected != null) lines.push(`🚩 Rohy: približne <b>${n1(r.corners.expected)}</b>`);
  if (r.cards?.expected != null) lines.push(`🟨 Karty: približne <b>${n1(r.cards.expected)}</b>`);
  if (r.shotsOnGoal?.expected != null) lines.push(`🎯 Strely na bránu: približne <b>${n1(r.shotsOnGoal.expected)}</b>`);
  const p = r.probabilities;
  if (p && typeof p.homeWin === "number") lines.push(`📈 Šanca: domáci <b>${Math.round(p.homeWin)} %</b> · remíza <b>${Math.round(p.draw)} %</b> · hostia <b>${Math.round(p.awayWin)} %</b>`);
  lines.push("");
  const best = (r.bestBets ?? []) as { probability?: number }[];
  if (best.length) {
    const top = Math.max(...best.map((b) => Number(b.probability) || 0));
    // Michal (admin) vidí v bote aj samotný tip (17. 11. 2026), ostatní len to, že tip existuje.
    if (process.env.TELEGRAM_ADMIN_CHAT_ID && String(chatId) === String(process.env.TELEGRAM_ADMIN_CHAT_ID)) {
      lines.push(`✅ <b>Tipy modelu</b> (vidíte len vy):`);
      for (const b of best as any[]) {
        const sel = translateNamesInText(String(b.selection ?? ""), fixture.homeTeam.name, fixture.awayTeam.name);
        lines.push(`👉 ${escapeHtml(String(b.market ?? ""))}: <b>${escapeHtml(sel)}</b> · dôvera ${Math.round(Number(b.probability) || 0)} %${typeof b.odds === "number" && b.odds > 1 ? ` · kurz ${b.odds.toFixed(2).replace(".", ",")}` : ""}`);
      }
    } else {
      lines.push(`✅ <b>Model tu našiel silný tip</b>${top ? ` (dôvera ${Math.round(top)} %)` : ""}. Konkrétny tip posielam členom pred zápasom.`);
    }
  } else {
    lines.push(`➖ Model tu nevidí dosť silný tip. Takýto zápas by som nehral – radšej nič ako slabý tip.`);
  }
  lines.push("", `<i>Čísla sú odhad modelu, nie istota. 18+ · Hrajte zodpovedne.</i>`);
  return { kind: "answer", text: lines.join("\n"), match };
});
const escapeHtml = (v: string) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

app.get("/api/daily", async (_req, res) => {
  try {
    res.json({ days: await getAllDays() });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.get("/api/daily/:day", async (req, res) => {
  if (!DAY_RE.test(req.params.day)) {
    res.status(400).json({ error: "Neplatný dátum." });
    return;
  }
  try {
    res.json((await getDay(req.params.day)) ?? { state: { tips: [] }, rev: 0 });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Uloženie dňa. Ak medzitým iné zariadenie uložilo novšiu verziu, vráti ju (409)
// a stránka ju prevezme – staršia verzia tak nikdy neprepíše novšiu.
app.put("/api/daily/:day", async (req, res) => {
  const day = req.params.day;
  if (!DAY_RE.test(day)) {
    res.status(400).json({ error: "Neplatný dátum." });
    return;
  }
  try {
    const current = await getDay(day);
    const baseRev = Number(req.body?.baseRev) || 0;
    if (current && current.rev > baseRev) {
      res.status(409).json(current);
      return;
    }
    const entry = { state: { tips: cleanTips(req.body?.state?.tips) }, rev: (current?.rev ?? 0) + 1 };
    await setDay(day, entry);
    res.json(entry);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Obnova tipov do Histórie tipov z denného súhrnu (/suhrn) – napr. po zmazaní tipov
// pod 1,60 (18. 10. 2026). Berie len vyhodnotené tipy (výhra/prehra/vrátené) s kurzom
// pod maxOdds, ktoré v histórii ešte nie sú. dryRun: len spočíta, nič neuloží.
function bratislavaIso(day: string, time: string): string {
  const t = /^\d{1,2}:\d{2}$/.test(time) ? time.padStart(5, "0") : "12:00";
  const guess = new Date(`${day}T${t}:00Z`);
  const local = new Date(guess.toLocaleString("en-US", { timeZone: "Europe/Bratislava" }));
  const utc = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess.getTime() - (local.getTime() - utc.getTime())).toISOString();
}

app.post("/api/tips/restore-from-daily", async (req, res) => {
  try {
    // maxOdds je voliteľné – bez neho vráti všetky chýbajúce tipy bez ohľadu na kurz
    // (zmazané mohli byť aj tipy, ktoré v histórii nemali kurz a mazalo sa podľa odhadu).
    const maxOdds = Number(req.body?.maxOdds) > 1 ? Number(req.body.maxOdds) : Infinity;
    const dryRun = req.body?.dryRun === true;
    const days = await getAllDays();
    const existing = await listTips();
    const ids = new Set(existing.map((t) => t.id));
    const norm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
    // Tip už v histórii je, ak sedí deň, začiatok mena domácich a kurz (alebo tip v histórii kurz nemá).
    const already = (day: string, home: string, odds: number) =>
      existing.some((t) => {
        if (dayKeySk(new Date(t.matchDate)) !== day) return false;
        const a = norm(t.homeTeam ?? ""), b = norm(home);
        if (!a || !b || !(a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5)))) return false;
        return typeof t.odds !== "number" || Math.abs(t.odds - odds) < 0.005;
      });
    const found: SavedTip[] = [];
    const skipped = { noResult: 0, badOdds: 0, overMax: 0, inHistory: 0 };
    for (const [day, entry] of Object.entries<any>(days)) {
      const list: any[] = entry?.state?.tips ?? [];
      list.forEach((d, i) => {
        if (!d?.match || !d?.tip) return;
        const odds = Number(String(d?.odds ?? "").replace(",", ".").replace(/[^0-9.]/g, ""));
        if (!(odds > 1)) { skipped.badOdds++; return; }
        if (!["won", "lost", "void"].includes(d.result)) { skipped.noResult++; return; }
        if (odds >= maxOdds) { skipped.overMax++; return; }
        const id = `restored-${day}-${i}`;
        const parts = String(d.match).split(/\s+(?:—|–|-|vs\.?)\s+/i);
        const home = (parts[0] ?? d.match).trim();
        const away = (parts[1] ?? "").trim();
        if (ids.has(id) || already(day, home, odds)) { skipped.inHistory++; return; }
        const text = String(d.tip).trim();
        const pct = text.match(/(\d{2})\s*%/);
        const colon = text.indexOf(":");
        const clean = text.replace(/·?\s*\d{2}\s*%/, "").trim();
        const split = colon > 0 ? null : splitMarketText(clean);
        const market = colon > 0 ? text.slice(0, colon).trim() : split ? split.market : "Obnovený tip";
        const selection = colon > 0 ? clean.slice(clean.indexOf(":") + 1).trim() : split ? split.selection : clean;
        const matchDate = bratislavaIso(day, String(d.time ?? ""));
        found.push({
          id,
          fixtureId: 0,
          leagueId: 0,
          season: Number(day.slice(0, 4)),
          leagueName: "",
          homeTeam: home,
          awayTeam: away,
          matchDate,
          market,
          selection,
          probability: pct ? Number(pct[1]) : Math.round(100 / odds),
          probabilityEstimated: !pct,
          odds: Math.round(odds * 100) / 100,
          manualEntry: true,
          restoredFromDaily: true,
          savedAt: matchDate,
          status: d.result,
        } as SavedTip);
      });
    }
    if (!dryRun) for (const t of found) await saveTip(t);
    res.json({
      skipped,
      count: found.length,
      won: found.filter((t) => t.status === "won").length,
      lost: found.filter((t) => t.status === "lost").length,
      tips: found.map((t) => ({ day: dayKeySk(new Date(t.matchDate)), match: `${t.homeTeam} – ${t.awayTeam}`, tip: `${t.market}: ${t.selection}`, odds: t.odds, status: t.status })),
    });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Jednorazový prenos zo starej verzie na claude.ai – nahrá len dni, ktoré tu ešte nie sú vyplnené.
app.post("/api/daily/import", async (req, res) => {
  try {
    const days = req.body?.days ?? {};
    const existing = await getAllDays();
    let imported = 0;
    for (const [day, v] of Object.entries<any>(days)) {
      if (!DAY_RE.test(day)) continue;
      const tips = cleanTips(v?.tips ?? v?.state?.tips);
      const filled = (list: any[]) => list.some((t) => t.match || t.tip || t.odds || t.result);
      if (!filled(tips)) continue;
      if (existing[day] && filled(existing[day].state.tips as any[])) continue;
      await setDay(day, { state: { tips }, rev: (existing[day]?.rev ?? 0) + 1 });
      imported++;
    }
    res.json({ imported });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});


// ---- Spätný test modelu (za heslom) ----
app.post("/api/backtest", (req, res) => {
  const b = req.body ?? {};
  const leagueIds = Array.isArray(b.leagueIds) ? b.leagueIds.map(Number).filter((n: number) => Number.isFinite(n)) : [];
  const season = Number(b.season);
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!leagueIds.length || !Number.isFinite(season) || !re.test(b.from ?? "") || !re.test(b.to ?? "")) {
    res.status(400).json({ error: "Vyber ligy, sezónu a obdobie." });
    return;
  }
  const maxFixtures = Math.max(5, Math.min(300, Number(b.maxFixtures) || 60));
  const job = startBacktest({ leagueIds, season, from: b.from, to: b.to, maxFixtures });
  res.json(job);
});

app.get("/api/backtest/:id", (req, res) => {
  const job = getBacktest(req.params.id);
  if (!job) {
    res.status(404).json({ error: "Test sa nenašiel (server sa medzitým mohol reštartovať)." });
    return;
  }
  res.json(job);
});


// ---- Tichá evidencia vyradených tipov ----
app.post("/api/shadow/record", async (req, res) => {
  try {
    const { fixture, picks, bestBets } = req.body ?? {};
    if (fixture && fixture.fixtureId) {
      await recordShadow(shadowEntriesFrom(fixture, picks ?? []));
      // Appka posiela vyradené tipy (a po úprave aj odporúčané) – kandidáti na tiket dňa.
      await recordLegs(legCandidatesFrom(fixture, [...(bestBets ?? []), ...(picks ?? [])])).catch(() => {});
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Model: zdravie trhov, porovnanie nového modelu a prepínač (21. 10. 2026) ----
app.get("/api/model/health", async (_req, res) => {
  try {
    const health = computeMarketHealth(dedupeTips(await listTips()), await listShadow().catch(() => []));
    const blend = await listBlend();
    res.json({
      ...health,
      newModel: { active: await isNewModelActive(), ...newModelSummary(blend) },
      homeCorners: homeCornersSummary(blend),
    });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/model/new-model", async (req, res) => {
  try {
    const active = req.body?.active === true;
    await setMeta(NEW_MODEL_META, active ? "1" : "0");
    newModelCache = { value: active, at: Date.now() };
    res.json({ ok: true, active });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.get("/api/blend/summary", async (_req, res) => {
  try {
    res.json(blendSummary(await listBlend()));
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Poradie dôvodov vyradenia v prehľade (podľa poradia filtrov v predictor.ts).
const SHADOW_REASON_ORDER = [
  "conflict", "ev_high", "ev_high_few_games", "ev_low", "min_odds", "one_bookmaker", "band_low", "band_high",
  "category_lower_ev", "match_lower_ev", "market_disabled", "market_excluded", "line_too_high", "manual_far_line", "few_games", "no_market_odds", "no_odds", "unknown",
];
const SHADOW_GAP_ORDER = ["< 0", "0 – 5", "5 – 10", "10 – 15", "15+", "unknown"];

/** Rozdiel model − stávkovky v bodoch; stávkovky podľa marketProb, pri starších záznamoch marketProbability. */
function shadowGap(e: ShadowEntry): number | null {
  const model = typeof e.modelProbability === "number" ? e.modelProbability : e.probability;
  const market = typeof e.marketProb === "number" ? e.marketProb : typeof e.marketProbability === "number" ? e.marketProbability : null;
  return typeof model === "number" && market !== null ? model - market : null;
}
function shadowGapBucket(e: ShadowEntry): string {
  const g = shadowGap(e);
  if (g === null) return "unknown";
  return g < 0 ? "< 0" : g < 5 ? "0 – 5" : g < 10 ? "5 – 10" : g < 15 ? "10 – 15" : "15+";
}

/** Prehľad skupín evidencie: počet, vyhodnotené, výhry, úspešnosť, priemer modelu a stávkoviek, zisk pri 1 j. */
function shadowBreakdown(all: ShadowEntry[], keyOf: (e: ShadowEntry) => string, order: string[]) {
  const avg = (xs: (number | null | undefined)[]) => {
    const v = xs.filter((x): x is number => typeof x === "number");
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const groups = new Map<string, ShadowEntry[]>();
  for (const e of all) {
    const k = keyOf(e);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return Array.from(groups.entries())
    .map(([key, list]) => {
      const settled = list.filter((e) => e.status === "won" || e.status === "lost");
      const won = settled.filter((e) => e.status === "won").length;
      const withOdds = settled.filter((e) => typeof e.odds === "number" && e.odds! > 1);
      const profit = withOdds.reduce((sum, e) => sum + (e.status === "won" ? e.odds! - 1 : -1), 0);
      return {
        key,
        count: list.length,
        settled: settled.length,
        won,
        hitRate: settled.length ? (won / settled.length) * 100 : null,
        avgModel: avg(settled.map((e) => (typeof e.modelProbability === "number" ? e.modelProbability : e.probability))),
        avgMarket: avg(settled.map((e) => (typeof e.marketProb === "number" ? e.marketProb : e.marketProbability))),
        withOdds: withOdds.length,
        profit,
      };
    })
    .sort((a, b) => {
      const ia = order.indexOf(a.key), ib = order.indexOf(b.key);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || b.count - a.count;
    });
}

/**
 * Rozbor tipov vyradených pre rozpor so stávkovkami (26. 10. 2026): podľa trhu, podľa obdobia
 * (pred / po oprave priradenia kurzov rohov 22. 10. – „Multicorners“), len tipy, ktoré by inak
 * prešli všetkými pravidlami, a zoznam najväčších rozporov na ručnú kontrolu kurzov.
 */
const ODDS_FIX_DATE = "2026-10-22";
function conflictDetail(all: ShadowEntry[]) {
  const conflict = all.filter((e) => shadowReasonCode(e) === "conflict");
  const marketPct = (e: ShadowEntry) => (typeof e.marketProb === "number" ? e.marketProb : e.marketProbability);
  const modelPct = (e: ShadowEntry) => (typeof e.modelProbability === "number" ? e.modelProbability : e.probability);
  // Tip, ktorý by bez rozporu prešiel: dôvera 68 – 80 %, kurz aspoň 1,60, hodnota +5 až +25 %.
  const passesRules = (e: ShadowEntry) => {
    if (typeof e.odds !== "number" || !(e.odds > 1)) return false;
    const ev = (e.probability / 100) * e.odds;
    return e.probability >= MIN_PROBABILITY && e.probability <= MAX_PROBABILITY && e.odds >= MIN_ODDS && ev >= MIN_EXPECTED_VALUE && ev <= SUSPICIOUS_EXPECTED_VALUE;
  };
  const period = (e: ShadowEntry) => (String(e.matchDate).slice(0, 10) < ODDS_FIX_DATE ? "before" : "after");
  const biggest = conflict
    .filter((e) => (e.status === "won" || e.status === "lost") && marketPct(e) != null && modelPct(e) != null)
    .map((e) => ({ e, gap: (modelPct(e) as number) - (marketPct(e) as number) }))
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 30)
    .map(({ e, gap }) => ({
      matchDate: e.matchDate,
      homeTeam: e.homeTeam,
      awayTeam: e.awayTeam,
      market: e.market,
      selection: e.selection,
      model: modelPct(e),
      bookmakers: marketPct(e),
      gap,
      odds: e.odds,
      status: e.status,
    }));
  return {
    byMarket: shadowBreakdown(conflict, (e) => e.market, []),
    byPeriod: shadowBreakdown(conflict, period, ["before", "after"]),
    passing: shadowBreakdown(conflict.filter(passesRules), () => "passing", []),
    passingByPeriod: shadowBreakdown(conflict.filter(passesRules), period, ["before", "after"]),
    // 13. 11. 2026 (Michal): prešli by – podľa kurzu (1,50 – 1,59 / od 1,60), len zápasy od 22. 10. (po oprave kurzov rohov).
    passingByOdds: shadowBreakdown(
      conflict.filter((e) => passesRules(e) && period(e) === "after"),
      (e) => ((e.odds as number) >= 1.6 - 1e-9 ? "from160" : "below160"),
      ["below160", "from160"],
    ),
    biggest,
  };
}

/** Záznam s nezmyselnou hranicou rohov (kurz z inej stávky, napr. Multicorners) – do prehľadov nepatrí. */
function invalidShadowLine(e: ShadowEntry): boolean {
  const m = String(e.selection || "").match(/(\d+(?:[.,]\d+)?)/);
  return !!m && !plausibleLine(e.market, parseFloat(m[1].replace(",", ".")));
}

app.get("/api/shadow/summary", async (_req, res) => {
  try {
    const raw = await listShadow();
    // 26. 10. 2026: záznamy s chybne priradeným kurzom rohov (napr. „pod 19,5“) sa nerátajú.
    const all = raw.filter((e) => !invalidShadowLine(e));
    // Hlavný riadok ostáva len pre tipy s rozporom so stávkovkami (porovnateľný so staršími číslami);
    // ostatné dôvody vyradenia (od 20. 10. 2026) sú v byReason a byGap.
    const conflict = all.filter((e) => !e.reasonCode || e.conflict);
    const settled = conflict.filter((e) => e.status === "won" || e.status === "lost");
    const won = settled.filter((e) => e.status === "won").length;
    const avg = (xs: (number | null)[]) => {
      const v = xs.filter((x): x is number => typeof x === "number");
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    const withOdds = settled.filter((e) => typeof e.odds === "number" && e.odds! > 1);
    const profit = withOdds.reduce((sum, e) => sum + (e.status === "won" ? e.odds! - 1 : -1), 0);
    res.json({
      total: conflict.length,
      pending: conflict.filter((e) => e.status === "pending").length,
      settled: settled.length,
      won,
      hitRate: settled.length ? (won / settled.length) * 100 : null,
      avgModel: avg(settled.map((e) => e.modelProbability)),
      avgMarket: avg(settled.map((e) => e.marketProbability)),
      withOdds: withOdds.length,
      profit,
      roi: withOdds.length ? (profit / withOdds.length) * 100 : null,
      all: {
        total: all.length,
        pending: all.filter((e) => e.status === "pending").length,
        settled: all.filter((e) => e.status === "won" || e.status === "lost").length,
      },
      byReason: shadowBreakdown(all, shadowReasonCode, SHADOW_REASON_ORDER),
      byGap: shadowBreakdown(all, shadowGapBucket, SHADOW_GAP_ORDER),
      conflictDetail: conflictDetail(all),
      invalidExcluded: raw.length - all.length,
    });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Uzatvárací kurz (CLV) ----
// Tesne pred výkopom sa ku každému uloženému tipu zistí kurz ešte raz. Ak bol kurz
// pri zverejnení tipu vyšší ako tesne pred zápasom, trh sa posunul smerom k nášmu
// tipu – to je najspoľahlivejší znak, že model naozaj predbieha stávkovky, aj keď
// je tipov zatiaľ málo a výsledky kolíšu.
const CLOSING_BEFORE_KICKOFF_MS = 15 * 60 * 1000; // zisťuje sa najskôr 15 minút pred výkopom
const CLOSING_GIVE_UP_MS = 3 * 24 * 60 * 60 * 1000; // ak server pred výkopom spal, skúša sa ešte 3 dni po zápase
const CLOSING_RETRY_AFTER_KICKOFF_MS = 6 * 60 * 60 * 1000; // po výkope najviac raz za 6 hodín (šetrí API)
let closingOddsRunning = false;
const closingLastTry = new Map<number, number>();

/** Tip čaká na uzatvárací kurz (staršie tipy spred zavedenia sa nedopĺňajú). */
function needsClosingOdds(t: SavedTip, now = Date.now()): boolean {
  return (
    !(t.legs && t.legs.length) &&
    !t.manualEntry &&
    typeof t.odds === "number" &&
    t.odds > 1 &&
    t.closingOdds === undefined &&
    now - new Date(t.matchDate).getTime() <= CLOSING_GIVE_UP_MS
  );
}

/**
 * Vyradený tip z tichej evidencie čaká na uzatvárací kurz (20. 10. 2026). Skúša sa len
 * raz, od 15 minút pred výkopom do 3 dní po ňom; staršie záznamy bez kurzu sa nedopĺňajú.
 */
function shadowNeedsClosingOdds(e: ShadowEntry, now = Date.now()): boolean {
  const kickoff = new Date(e.matchDate).getTime();
  return (
    !!e.reasonCode &&
    typeof e.odds === "number" &&
    e.odds > 1 &&
    e.closingOdds === undefined &&
    kickoff - now <= CLOSING_BEFORE_KICKOFF_MS &&
    now - kickoff <= CLOSING_GIVE_UP_MS
  );
}

async function captureClosingOdds(): Promise<void> {
  if (closingOddsRunning) return;
  closingOddsRunning = true;
  try {
    const now = Date.now();
    const due = (await listTips()).filter((t) => {
      const kickoff = new Date(t.matchDate).getTime();
      if (!needsClosingOdds(t, now) || kickoff - now > CLOSING_BEFORE_KICKOFF_MS) return false;
      const last = closingLastTry.get(t.fixtureId);
      return !(now > kickoff && last && now - last < CLOSING_RETRY_AFTER_KICKOFF_MS);
    });
    const byFixture = new Map<number, SavedTip[]>();
    for (const t of due) byFixture.set(t.fixtureId, [...(byFixture.get(t.fixtureId) ?? []), t]);
    // Vyradené tipy z tichej evidencie: rovnaký čerstvý kurz zápasu (jedno volanie API na zápas).
    let shadowDue: ShadowEntry[] = [];
    try {
      shadowDue = (await listShadow()).filter((e) => shadowNeedsClosingOdds(e, now));
    } catch {
      // evidencia nesmie zastaviť uzatvárací kurz skutočných tipov
    }
    const shadowByFixture = new Map<number, ShadowEntry[]>();
    for (const e of shadowDue) shadowByFixture.set(e.fixtureId, [...(shadowByFixture.get(e.fixtureId) ?? []), e]);
    const fixtureIds = new Set<number>([...byFixture.keys(), ...shadowByFixture.keys()]);
    for (const fixtureId of fixtureIds) {
      const tips = byFixture.get(fixtureId) ?? [];
      if (tips.length) closingLastTry.set(fixtureId, now);
      const odds = await getFixtureOdds(fixtureId, true);
      for (const t of tips) {
        const match = odds.length ? findOdds(odds, t, t.homeTeam, t.awayTeam) : null;
        if (match) {
          // Meranie (20. 10. 2026): aj pravdepodobnosť stávkoviek pred výkopom – CLV bez vplyvu marže.
          const d = marketProbabilityDetail(odds, t, t.homeTeam, t.awayTeam);
          await updateTip(t.id, {
            closingOdds: match.odd,
            closingOddsAt: new Date().toISOString(),
            ...(d ? { closingMarketProb: Math.round(d.prob * 10) / 10, closingDevig: d.devig } : {}),
          });
        }
      }
      for (const e of shadowByFixture.get(fixtureId) ?? []) {
        try {
          const match = odds.length ? findOdds(odds, e, e.homeTeam, e.awayTeam) : null;
          const d = match ? marketProbabilityDetail(odds, e, e.homeTeam, e.awayTeam) : null;
          await updateShadow({
            ...e,
            closingOdds: match ? match.odd : null,
            closingOddsAt: new Date().toISOString(),
            ...(d ? { closingMarketProb: Math.round(d.prob * 10) / 10, closingDevig: d.devig } : {}),
          });
        } catch {
          // jeden záznam evidencie nesmie zastaviť ostatné
        }
      }
    }
  } catch (err) {
    console.error("Uzatvárací kurz sa nepodarilo zistiť:", err);
  } finally {
    closingOddsRunning = false;
  }
}

setInterval(() => void captureClosingOdds(), 10 * 60 * 1000); // kontrola každých 10 minút
// Stav trhov (vypnutie / oprava presnosti) sa prepočíta aj bez analýzy – správa príde včas.
setInterval(() => void getMarketAdjustments(true).catch(() => {}), 60 * 60 * 1000);
setTimeout(() => void getMarketAdjustments(true).catch(() => {}), 2 * 60 * 1000);
void captureClosingOdds();

function clvStats(list: { clv: number; method: "prob" | "price" }[]) {
  const avg = list.length ? list.reduce((a, b) => a + b.clv, 0) / list.length : null;
  return {
    total: list.length,
    avgClv: avg,
    beat: list.filter((c) => c.clv >= CLV_TIE).length,
    tie: list.filter((c) => Math.abs(c.clv) < CLV_TIE).length,
    worse: list.filter((c) => c.clv <= -CLV_TIE).length,
    byProbability: list.filter((c) => c.method === "prob").length,
  };
}

app.get("/api/clv/summary", async (_req, res) => {
  try {
    const tips = dedupeTips(await listTips());
    const done = tips.filter(
      (t) => typeof clvOpen(t) === "number" && clvOpen(t)! > 1 && typeof t.closingOdds === "number" && t.closingOdds > 1
    );
    const clvRes = (t: SavedTip) => clvOf({ ...t, open: clvOpen(t) })!;
    const clv = (t: SavedTip) => clvRes(t).clv;
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
    const markets = Array.from(new Set(done.map((t) => t.market)));
    // Vyradené tipy z tichej evidencie (od 20. 10. 2026) – podľa dôvodu vyradenia.
    let shadow: any = null;
    try {
      const entries = (await listShadow()).filter((e) => e.reasonCode);
      const withClv = entries
        .map((e) => ({ e, c: clvOf({ ...e, open: e.odds }) }))
        .filter((x): x is { e: ShadowEntry; c: { clv: number; method: "prob" | "price" } } => x.c !== null);
      const reasons = Array.from(new Set(withClv.map((x) => x.e.reasonCode!)));
      shadow = {
        ...clvStats(withClv.map((x) => x.c)),
        pending: entries.filter((e) => shadowNeedsClosingOdds(e) || (e.closingOdds === undefined && new Date(e.matchDate).getTime() > Date.now())).length,
        byReason: reasons
          .map((r) => ({ reason: r, ...clvStats(withClv.filter((x) => x.e.reasonCode === r).map((x) => x.c)) }))
          .sort((a, b) => b.total - a.total),
      };
    } catch {
      shadow = null;
    }
    const stats = clvStats(done.map(clvRes));
    res.json({
      total: done.length,
      pending: tips.filter(needsClosingOdds).length,
      avgClv: stats.avgClv,
      beat: stats.beat,
      tie: stats.tie,
      worse: stats.worse,
      byProbability: stats.byProbability,
      tieThreshold: CLV_TIE,
      shadow,
      byMarket: markets
        .map((m) => {
          const list = done.filter((t) => t.market === m);
          return { market: m, total: list.length, avgClv: avg(list.map(clv)) };
        })
        .sort((a, b) => b.total - a.total),
    });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Tiché sledovanie tiketu dňa (2 zápasy, kurz spolu aspoň 2,00) ----
/** Kandidáti na tiket: zapísaní pri analýzach + uložené samostatné tipy, ktoré spĺňajú pravidlá. */
async function allTicketLegs(): Promise<{ legs: TicketLegCandidate[]; fromStore: Set<string> }> {
  const map = new Map<string, TicketLegCandidate>();
  const fromStore = new Set<string>();
  for (const l of await listLegs()) { map.set(l.id, l); fromStore.add(l.id); }
  for (const t of await listTips()) {
    if ((t.legs && t.legs.length) || t.manualEntry || typeof t.odds !== "number") continue;
    if (!legQualifies(t.probability, t.odds)) continue;
    if (!(new Date(t.savedAt).getTime() < new Date(t.matchDate).getTime())) continue;
    const id = `${t.fixtureId}|${t.market}|${t.selection}`;
    const prev = map.get(id);
    const recordedAt = prev && prev.recordedAt < t.savedAt ? prev.recordedAt : t.savedAt;
    // Uložený tip sa vyhodnocuje bežne – jeho výsledok má prednosť.
    map.set(id, {
      id, fixtureId: t.fixtureId, matchDate: t.matchDate, homeTeam: t.homeTeam, awayTeam: t.awayTeam,
      market: t.market, selection: t.selection, ...(t.playerId ? { playerId: t.playerId } : {}),
      probability: t.probability, odds: t.odds, recordedAt,
      status: t.status !== "pending" ? t.status : prev?.status ?? "pending",
    });
    fromStore.delete(id);
  }
  return { legs: Array.from(map.values()), fromStore };
}

app.get("/api/ticket-watch/summary", async (_req, res) => {
  try {
    const { legs } = await allTicketLegs();
    const tickets = buildTickets(legs);
    const settled = tickets.filter((t) => t.status === "won" || t.status === "lost");
    const won = settled.filter((t) => t.status === "won").length;
    const profit = settled.reduce((sum, t) => sum + (t.profit ?? 0), 0);
    res.json({
      rules: TICKET_RULES,
      candidates: legs.length,
      total: tickets.length,
      pending: tickets.filter((t) => t.status === "pending").length,
      settled: settled.length,
      won,
      hitRate: settled.length ? (won / settled.length) * 100 : null,
      avgOdds: tickets.length ? tickets.reduce((a, t) => a + t.odds, 0) / tickets.length : null,
      profit,
      roi: settled.length ? (profit / settled.length) * 100 : null,
      tickets: tickets.slice(0, 60),
    });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Poradovník záujemcov (za heslom) ----
app.get("/api/leads", async (_req, res) => {
  try {
    res.json(await listLeads());
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
// „Otvoriť predaj": každý z poradovníka dostane od bota správu s tlačidlami na zaplatenie (každý len raz).
app.post("/api/leads/sales-open", async (_req, res) => {
  if (!paymentsEnabled()) {
    res.status(400).json({ error: "Platby ešte nie sú zapnuté. Na Renderi nastav SALES_OPEN=true, PAY_IBAN a PAY_NAME." });
    return;
  }
  try {
    res.json(await sendSalesOpenToWaitlist());
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
// Platby prevodom: zoznam na potvrdenie v appke. Čakajúce (kto neoznámil „Zaplatil som", len 7 dní) + vybavené za 30 dní.
app.get("/api/payments", async (_req, res) => {
  try {
    const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;
    const list = (await listPayments()).filter(
      (p) => (p.status === "pending" ? Boolean(p.claimedAt) || new Date(p.createdAt).getTime() >= Date.now() - 7 * 24 * 3600 * 1000 : new Date(p.paidAt ?? p.createdAt).getTime() >= monthAgo)
    );
    res.json(list.map((p) => ({ ...p, priceEur: PAY_TERMS[p.term].price, termName: PAY_TERMS[p.term].name })));
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
app.post("/api/payments/:token/confirm", async (req, res) => {
  try {
    const r = await confirmBankPaymentAndInvite(String(req.params.token));
    if (!r) {
      res.status(404).json({ error: "Platba sa nenašla." });
      return;
    }
    res.json(r);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
app.post("/api/payments/:token/cancel", async (req, res) => {
  try {
    const p = await cancelPayment(String(req.params.token));
    if (!p) {
      res.status(404).json({ error: "Platba sa nenašla." });
      return;
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
app.delete("/api/payments/:token", async (req, res) => {
  try {
    await deletePayment(String(req.params.token));
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
app.delete("/api/leads/:chatId", async (req, res) => {
  try {
    await deleteLead(req.params.chatId);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// Skrytie / vrátenie tipu v histórii (tip ostáva uložený, na prezentácii aj v štatistikách).
app.post("/api/tips/:id/archive", async (req, res) => {
  try {
    await updateTip(req.params.id, { archived: req.body?.archived !== false });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.delete("/api/tips/:id", async (req, res) => {
  try {
    const deleted = await deleteTip(req.params.id);
    if (deleted?.telegramMessages?.length) {
      await deleteTelegramMessages(deleted.telegramMessages);
    }
    if (deleted?.freeResultMessages?.length) {
      await deleteTelegramMessages(deleted.freeResultMessages);
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.delete("/api/tips", async (_req, res) => {
  try {
    const previous = await clearAllTips();
    for (const tip of previous) {
      if (tip.telegramMessages?.length) {
        await deleteTelegramMessages(tip.telegramMessages);
      }
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

/**
 * Vyhodnotí všetky čakajúce tipy a tikety, ktorých zápasy sa už skončili.
 * 24. 10. 2026: skutočné tipy sa vyhodnotia PRVÉ (predtým až po tichej evidencii
 * a sledovaní, ktoré minuli veľa požiadaviek na API a appka medzitým prestala čakať),
 * chyba pri jednom tipe nezastaví ostatné a dva behy naraz sa nespustia.
 */
let pendingCheck: Promise<void> | null = null;
let backgroundCheck: Promise<void> | null = null;
async function checkPendingResults(): Promise<void> {
  if (!pendingCheck) {
    pendingCheck = settlePendingTips().finally(() => {
      pendingCheck = null;
    });
  }
  await pendingCheck;
  // Výsledky do Telegram kanála výsledkov – hneď po vyhodnotení.
  await postFreeResults().catch((err) => console.error("Výsledky do Telegram kanála zlyhali:", err));
  // Tichá evidencia, sledovanie miešania a tikety dňa bežia až potom, na pozadí.
  if (!backgroundCheck) {
    backgroundCheck = settleBackgroundRecords()
      .catch((err) => console.error("Vyhodnotenie evidencie zlyhalo:", err))
      .finally(() => {
        backgroundCheck = null;
      });
  }
}

/**
 * Kanál výsledkov (6. 12. 2026, Michal: „jeden Telegram, kde budú iba moje výsledky“).
 * Každý vyhodnotený tip (rovnaké tipy ako História tipov / tipradar.eu/vysledky – bez sledovaných a duplicít)
 * server sám pošle do kanála TELEGRAM_CHAT_ID_VYSLEDKY: výhra / prehra, skóre, kurz a bilancia od 1. 11.
 * Ráno o 9:00 príde vyhodnotenie včerajška (všetky tipy dňa). Posiela sa len to, čo sa dohrá po prvom spustení
 * kanála – staré výsledky sa dodatočne neposielajú (rátajú sa len do bilancie).
 */
const FREE_RESULTS_FROM = "2026-11-01";
const RESULTS_CHANNEL_START_META = "resultsChannelStartAt";
const FREE_RESULTS_MAX_PER_RUN = 10; // pri väčšom počte pošle zvyšok o 15 minút (limit Telegramu)
let freeResultsRunning = false;

async function postFreeResults(): Promise<void> {
  if (!freeChannelConfigured() || freeResultsRunning) return;
  freeResultsRunning = true;
  try {
    // Začiatok kanála: zapíše sa pri prvom behu s nastaveným kanálom.
    let startAt = Date.parse((await getMeta(RESULTS_CHANNEL_START_META).catch(() => null)) ?? "");
    if (!startAt) {
      const nowIso = new Date().toISOString();
      await setMeta(RESULTS_CHANNEL_START_META, nowIso);
      startAt = Date.parse(nowIso);
    }
    const allFrom = statsTips(await listTips())
      .filter((t) => (tipDayKey(t) ?? "") >= FREE_RESULTS_FROM)
      .sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());
    const done = (t: SavedTip) => t.status === "won" || t.status === "lost" || t.status === "void";
    const old = (t: SavedTip) => new Date(t.matchDate).getTime() < startAt;
    const balance = (list: SavedTip[]): FreeBalance => ({
      won: list.filter((t) => t.status === "won").length,
      lost: list.filter((t) => t.status === "lost").length,
      units: list.reduce((sum, t) => sum + tipUnits(t), 0),
      from: FREE_RESULTS_FROM,
    });
    // Samostatná správa pri každom tipe (okrem tipov doplnených až po výkope – tie len vo vyhodnotení dňa).
    let sentNow = 0;
    for (const tip of allFrom.filter((t) => done(t) && !t.lateAdd && !t.freeResultSent && !old(t))) {
      if (sentNow >= FREE_RESULTS_MAX_PER_RUN) break;
      const sent = await sendFreeResult(tip, balance(allFrom.filter((t) => done(t) && new Date(t.matchDate).getTime() <= new Date(tip.matchDate).getTime())));
      if (sent.length === 0) break; // Telegram neodpovedá – skúsi sa pri ďalšej kontrole
      await updateTip(tip.id, { freeResultSent: true, freeResultMessages: [...(tip.freeResultMessages ?? []), ...sent] });
      tip.freeResultSent = true;
      sentNow++;
      await new Promise((r) => setTimeout(r, 3000));
    }
    // Vyhodnotenie dňa: ráno o 9:00 (slovenský čas) za včerajšok a staršie dni od spustenia kanála.
    const today = dayKeySk(new Date());
    const hourSk = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Bratislava", hour: "2-digit", hour12: false }).format(new Date()));
    if (hourSk < 9) return;
    const startDay = dayKeySk(new Date(startAt));
    const days = [...new Set(allFrom.map((t) => tipDayKey(t)!).filter(Boolean))].filter((d) => d < today && d >= startDay);
    for (const day of days) {
      const dayTips = allFrom.filter((t) => tipDayKey(t) === day);
      if (!dayTips.every((t) => done(t) && (t.freeResultSent || old(t) || t.lateAdd))) continue;
      const key = `resultsDaySummary:${day}`;
      if (await getMeta(key)) continue;
      const upTo = allFrom.filter((t) => (tipDayKey(t) ?? "") <= day && done(t));
      if (await sendFreeDaySummary(dayTips, day, balance(upTo))) await setMeta(key, new Date().toISOString());
    }
  } finally {
    freeResultsRunning = false;
  }
}

/** Skutočné tipy a tikety (to, čo vidia členovia a štatistiky). */
async function settlePendingTips(): Promise<void> {
  const tips = await listTips();
  // Len zápasy, ktoré už začali – budúce sa na API zbytočne nepýtame.
  const pending = tips.filter((t) => t.status === "pending" && tipHasStartedMatch(t));

  for (const tip of pending) {
    try {
      if (tip.legs && tip.legs.length > 0) {
        // Tiket - vyhodnotíme každú "nohu" zvlášť (každá môže patriť inému zápasu).
        let anyLegChanged = false;
        for (const leg of tip.legs) {
          if (leg.status !== "pending") continue;
          if (new Date(leg.matchDate).getTime() > Date.now()) continue; // zápas ešte nezačal
          const settled = await settleBet(leg);
          if (!settled) continue; // zápas sa ešte neskončil
          leg.status = settled.status;
          leg.actualHomeGoals = settled.homeGoals;
          leg.actualAwayGoals = settled.awayGoals;
          anyLegChanged = true;
        }
        if (anyLegChanged) {
          const overallStatus = computeTicketStatus(tip.legs);
          await updateTip(tip.id, { status: overallStatus, legs: tip.legs });
        }
        continue;
      }

      const settled = await settleBet(tip);
      if (!settled) continue; // zápas sa ešte neskončil
      await updateTip(tip.id, {
        status: settled.status,
        actualHomeGoals: settled.homeGoals,
        actualAwayGoals: settled.awayGoals,
      });
    } catch (err) {
      // jeden tip nesmie zastaviť vyhodnotenie ostatných
      console.error(`Tip ${tip.id} sa nepodarilo vyhodnotiť:`, err);
    }
  }
}

/** Tichá evidencia, sledovanie miešania a tiché sledovanie tiketu dňa. */
async function settleBackgroundRecords(): Promise<void> {
  // Ak server pred výkopom spal, uzatvárací kurz sa doplní aspoň teraz.
  await captureClosingOdds();
  // vyradené tipy z tichej evidencie vyhodnotíme rovnako ako bežné tipy
  try {
    // Po zápasoch (20. 10. 2026): budúce zápasy sa nepýtajú a výsledok aj štatistiky
    // zápasu sa načítajú raz pre všetky jeho vyradené tipy (evidencia je teraz väčšia).
    const byFixture = new Map<number, ShadowEntry[]>();
    for (const e of (await listShadow()).filter((x) => x.status === "pending" && new Date(x.matchDate).getTime() <= Date.now()))
      byFixture.set(e.fixtureId, [...(byFixture.get(e.fixtureId) ?? []), e]);
    for (const entries of byFixture.values()) {
      try {
        const outcomes = await settleFixtureBets(entries[0], entries);
        if (!outcomes) {
          // Zápas, ktorý sa ani po 3 dňoch nedá vyhodnotiť, sa v evidencii ráta ako vrátený,
          // aby sa naň API nepýtalo pri každej kontrole donekonečna.
          if (Date.now() > new Date(entries[0].matchDate).getTime() + 3 * 24 * 3600 * 1000)
            for (const e of entries) await updateShadow({ ...e, status: "void" } as ShadowEntry);
          continue;
        }
        for (let i = 0; i < entries.length; i++) await updateShadow({ ...entries[i], status: outcomes[i] } as ShadowEntry);
      } catch {
        // jeden zápas nesmie zastaviť ostatné
      }
    }
  } catch {
    // evidencia nesmie zastaviť ďalšie sledovanie
  }
  try {
    for (const f of (await listBlend()).filter((x) => x.status === "pending")) {
      if (new Date(f.matchDate).getTime() > Date.now()) continue;
      try {
        const outcomes = await settleFixtureBets(f, f.picks);
        if (outcomes) await updateBlend({ ...f, status: "settled", picks: f.picks.map((p, i) => ({ ...p, outcome: outcomes[i] })) });
      } catch {
        // jeden zápas nesmie zastaviť ostatné
      }
    }
  } catch {
    // sledovanie miešania nesmie zastaviť ďalšie sledovanie
  }

  // Automatické vyhodnocovanie všetkých zápasov (29. 10. 2026).
  try {
    await settleAutoEntries();
  } catch {
    // nesmie zastaviť ďalšie sledovanie
  }

  // Tiché sledovanie tiketu dňa – vyhodnotíme len tipy, ktoré sú na niektorom tikete
  // (šetrí to požiadavky na API). Uložené tipy sa vyhodnotili už vyššie.
  try {
    const { legs, fromStore } = await allTicketLegs();
    const onTickets = buildTickets(legs).flatMap((t) => t.legs);
    for (const leg of onTickets) {
      if (leg.status !== "pending" || !fromStore.has(leg.id)) continue;
      if (Date.now() < new Date(leg.matchDate).getTime() + 100 * 60 * 1000) continue; // zápas ešte beží
      const settled = await settleBet(leg);
      if (settled) await updateLeg({ ...leg, status: settled.status });
      // Zápas, ktorý sa ani po 3 dňoch nedá vyhodnotiť (odložený, chýbajú štatistiky),
      // sa v tichom sledovaní ráta ako vrátený, aby tiket neostal visieť navždy.
      else if (Date.now() > new Date(leg.matchDate).getTime() + 3 * 24 * 3600 * 1000) await updateLeg({ ...leg, status: "void" });
    }
  } catch {
    // sledovanie nesmie zastaviť ďalšie kontroly
  }
}

/**
 * Kontrola po zostavách (25. 10. 2026): keď sú ~60 min pred výkopom zverejnené zostavy,
 * čakajúci tip sa prepočíta s nimi (zranenia, rotácia, náhradníci). Výsledok sa uloží k tipu
 * a appka ho ukáže v histórii tipov (bez správy na Telegram – Michalovo rozhodnutie).
 */
const LINEUP_CHECK_FROM_MIN = 75; // najskôr 75 min pred výkopom (zostavy bývajú zverejnené ~60 min pred)
let lineupCheckRunning = false;
async function checkLineups(): Promise<void> {
  if (lineupCheckRunning) return;
  lineupCheckRunning = true;
  try {
    const now = Date.now();
    const due = (await listTips()).filter((t) => {
      if (t.status !== "pending" || t.lineupCheck || (t.legs && t.legs.length) || !(t.fixtureId > 0)) return false;
      const kick = new Date(t.matchDate).getTime();
      return isFinite(kick) && kick > now && kick - now <= LINEUP_CHECK_FROM_MIN * 60 * 1000;
    });
    for (const tip of due) {
      try {
        const lineup = await getFixtureLineupPlayerIds(tip.fixtureId);
        if (!lineup.homeStartIds || !lineup.awayStartIds) continue; // zostavy ešte nie sú – skúsi sa o 10 minút
        const fixture = await getFixtureById(tip.fixtureId);
        if (!fixture) continue;
        const { result } = await analyzeFixture(fixture, tip.leagueId, tip.season, false);
        const all: any[] = (result as any).allCandidates ?? [];
        const c = all.find((x) => x.market === tip.market && x.selection === tip.selection);
        let ok = true;
        let reason: string | undefined;
        const prob: number | null = c ? Math.round(c.probability * 10) / 10 : null;
        const odds = typeof tip.odds === "number" && tip.odds > 1 ? tip.odds : c?.odds ?? null;
        if (!c) {
          ok = false;
          reason = "model tento tip po zostavách už neponúka";
        } else if (c.probability < (tip.watchBand ? WATCH_BAND_MIN_PROBABILITY : Math.min(MIN_PROBABILITY, clientMinProb(tip.market))) || c.probability > MAX_PROBABILITY) {
          ok = false;
          const lo = tip.watchBand ? WATCH_BAND_MIN_PROBABILITY : Math.min(MIN_PROBABILITY, clientMinProb(tip.market));
          reason = `dôvera ${c.probability.toFixed(0)} % je mimo pásma ${lo} – ${MAX_PROBABILITY} %`;
        } else if (c.marketConflict && c.rejectCode !== "ev_high") {
          // „Podozrivo vysoká hodnota“ z modelu sa počíta s momentálnym kurzom z API (30. 10. 2026 chyba:
          // Bielefeld – Braunschweig hlásil +27 %, s uloženým kurzom 1,64 to bolo +15 %).
          // Hodnota sa preto overuje nižšie len s kurzom uloženým pri tipe.
          ok = false;
          reason = c.marketConflict;
        } else if (odds != null) {
          const ev = (c.probability / 100) * odds;
          if (ev < clientMinEv(tip.market)) {
            ok = false;
            reason = `hodnota klesla na ${((ev - 1) * 100).toFixed(0)} %`;
          } else if (ev > SUSPICIOUS_EXPECTED_VALUE) {
            ok = false;
            reason = `podozrivo vysoká hodnota (+${((ev - 1) * 100).toFixed(0)} %)`;
          }
        }
        // 18. 11. 2026 (Michal – naostro): tip, ktorý po zostavách neprejde, ide pred výkopom do sledovaných
        // (neráta sa do štatistík ani na web). Tip už poslaný členom sa nepresúva.
        const move = !CLIENT_TIP_STAYS && !ok && !tip.watchOnly && !(tip.telegramMessages && tip.telegramMessages.length) && new Date(tip.matchDate).getTime() > Date.now();
        await updateTip(tip.id, { lineupCheck: { at: new Date().toISOString(), probability: prob, ok, ...(reason ? { reason } : {}) }, ...(move ? { watchOnly: true, lineupMoved: true } : {}) });
        if (move) console.log(`Tip ${tip.id} po zostavách presunutý do sledovaných: ${reason}`);
      } catch (err) {
        console.error(`Kontrola zostáv pre tip ${tip.id} zlyhala:`, err);
      }
    }
  } finally {
    lineupCheckRunning = false;
  }
}
setInterval(() => void checkLineups().catch(() => {}), 10 * 60 * 1000);

/**
 * Automatické vyhodnocovanie všetkých zápasov (29. 10. 2026, Michalovo želanie – ako na začiatku,
 * keď sa vyhodnocovalo veľa zápasov denne). Každých 15 minút server pozrie zápasy všetkých súťaží
 * a každý zápas, ktorý začína do hodiny (zostavy už bývajú zverejnené), raz prejde modelom.
 * Zapíšu sa všetky tipy, ktoré by model odporučil, s kurzom stávkoviek. Klientom nejdú, nie sú na webe
 * a nerátajú sa do štatistík – len časť „Všetky zápasy“ v Histórii tipov.
 */
const AUTO_BEFORE_KICKOFF_MIN = 65;
const AUTO_FIXTURES_REFRESH_MS = 2 * 60 * 60 * 1000;
const autoFixtureCache = new Map<string, { at: number; fixtures: any[] }>();
let autoRunning = false;
let autoPrunedDay = "";
function seasonOfDate(day: string): number {
  const [y, m] = day.split("-").map(Number);
  return m >= 7 ? y : y - 1;
}
async function autoFixturesFor(day: string): Promise<any[]> {
  const out: any[] = [];
  for (const league of LEAGUE_PRESETS) {
    const key = `${league.id}|${day}`;
    const cached = autoFixtureCache.get(key);
    if (cached && Date.now() - cached.at < AUTO_FIXTURES_REFRESH_MS) {
      out.push(...cached.fixtures);
      continue;
    }
    try {
      const fixtures = await getFixturesByLeague(league.id, seasonOfDate(day), 50, day);
      autoFixtureCache.set(key, { at: Date.now(), fixtures });
      out.push(...fixtures);
    } catch {
      if (cached) out.push(...cached.fixtures); // pri chybe API aspoň starší zoznam
    }
  }
  return out;
}
/**
 * Upozornenie pre Michala (31. 10. 2026): keď server pri automatickej analýze (~65 min pred výkopom) nájde tip,
 * ktorý prejde všetkými pravidlami pre klientov, pošle mu ho do admin chatu na Telegrame (bot TipRadaru).
 * 15. 11. 2026 vypnuté, 7. 12. 2026 (Michal: „ako pri TIPRION“) ZNOVA ZAPNUTÉ – správa príde 50 – 65 min
 * pred výkopom, aby stihol zadať kurzy zo slovenských stávkoviek. Vypnúť = false.
 */
const ADMIN_CLIENT_TIP_ALERTS = true;
function clientAlertBets(bets: any[]): any[] {
  return bets.filter(
    (b) =>
      !b.strictFail && !b.watchBand && !b.watchOnly && !b.h2hAgainst && !isGoalHcpPlus(b.market, b.selection) &&
      typeof b.probability === "number" && b.probability >= clientMinProb(b.market) && b.probability <= MAX_PROBABILITY &&
      (typeof b.odds === "number" && b.odds > 1 ? b.odds >= clientMinOdds(b.market, b.probability) : typeof b.minOdds === "number"),
  );
}
function clientAlertText(fixture: any, ok: any[], test = false): string {
  const need = (b: any, p: unknown) => (typeof p === "number" && p > 0 ? Math.max(clientMinEv(b.market), 1) / (p / 100) : 0);
  const fmt = (n: number) => n.toFixed(2).replace(".", ",");
  const home = translateTeamName(fixture.homeTeam.name);
  const away = translateTeamName(fixture.awayTeam.name);
  const kick = new Date(fixture.date);
  const mins = Math.max(0, Math.round((kick.getTime() - Date.now()) / 60000));
  const lines = ok
    .sort((a, b) => b.probability - a.probability)
    .map((b) => {
      const min = Math.ceil(Math.max(clientMinOdds(b.market, b.probability), need(b, b.probability), need(b, b.strictProbability), typeof b.minOdds === "number" ? b.minOdds : 0) * 100) / 100;
      const odds = typeof b.odds === "number" && b.odds > 1 ? `kurz v API ${fmt(b.odds)} · hraj od ${fmt(min)}` : `kurz zadaj zo stávkovky – hraj od ${fmt(min)}`;
      return `• <b>${escapeTg(b.market)}: ${escapeTg(translateNamesInText(b.selection, fixture.homeTeam.name, fixture.awayTeam.name))}</b>\n   dôvera ${Math.round(b.probability)} % · ${odds}`;
    })
    .join("\n");
  return (
    `${test ? "🧪 <b>Skúšobné upozornenie</b> (ukážka)\n\n" : ""}🔔 <b>Tip TipRadaru</b>\n${escapeTg(home)} – ${escapeTg(away)}\n⏰ výkop ${timeSk(kick)}${test ? "" : ` (o ${mins} min)`}\n<i>${escapeTg(String(fixture.league?.name ?? ""))}</i>\n\n${lines}\n\n` +
    `Vypíš kurzy zo slovenských stávkoviek (Tipsport, Fortuna, Niké) v app.tipradar.eu → Tipy dňa a ulož tip.`
  );
}
async function notifyAdminClientTips(fixture: any, bets: any[]): Promise<void> {
  if (!ADMIN_CLIENT_TIP_ALERTS) return;
  const ok = clientAlertBets(bets);
  if (!ok.length) return;
  await notifyAdmin(clientAlertText(fixture, ok));
}
/** 7. 12. 2026: tlačidlo v Nástrojoch – pošle ukážkové upozornenie, aby Michal videl, ako vyzerá a že chodí. */
app.post("/api/admin/test-tip-alert", async (_req, res) => {
  try {
    const fixture = { homeTeam: { name: "Arsenal" }, awayTeam: { name: "Chelsea" }, date: new Date(Date.now() + 60 * 60000).toISOString(), league: { name: "Premier League" } };
    const bets = [{ market: "Góly v zápase", selection: "Viac ako 2,5", probability: 74, odds: 1.62 }, { market: "Rohy v zápase", selection: "Viac ako 8,5", probability: 76, minOdds: 1.5 }];
    const sent = await notifyAdmin(clientAlertText(fixture, bets, true));
    if (!sent) throw new Error("Nepodarilo sa poslať – chýba TELEGRAM_BOT_TOKEN alebo TELEGRAM_ADMIN_CHAT_ID v Renderi.");
    res.json({ ok: true });
  } catch (err: any) { res.status(400).json({ error: err?.message || "Nepodarilo sa." }); }
});
function escapeTg(s: string): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function runAutoAnalysis(): Promise<void> {
  if (autoRunning) return;
  autoRunning = true;
  try {
    const now = Date.now();
    const days = Array.from(new Set([new Date(now).toISOString().slice(0, 10), new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 10)]));
    for (const k of autoFixtureCache.keys()) if (!days.includes(k.split("|")[1])) autoFixtureCache.delete(k);
    const fixtures = (await Promise.all(days.map(autoFixturesFor))).flat();
    const due = fixtures.filter((f) => {
      const kick = new Date(f.date).getTime();
      return f.status === "NS" && isFinite(kick) && kick > now && kick - now <= AUTO_BEFORE_KICKOFF_MIN * 60 * 1000;
    });
    for (const fixture of due) {
      try {
        if (await autoFixtureDone(fixture.fixtureId)) continue;
        const { result } = await analyzeFixture(fixture, fixture.league.id, fixture.league.season, false);
        const recordedAt = new Date().toISOString();
        const entries: AutoEntry[] = ((result as any).bestBets ?? []).map((b: any) => ({
          id: `${fixture.fixtureId}|${b.market}|${b.selection}`,
          fixtureId: fixture.fixtureId,
          leagueId: Number(fixture.league.id),
          league: String(fixture.league.name ?? ""),
          season: Number(fixture.league.season) || seasonOfDate(String(fixture.date).slice(0, 10)),
          ...(fixture.homeTeam.logo ? { homeTeamLogo: fixture.homeTeam.logo } : {}),
          ...(fixture.awayTeam.logo ? { awayTeamLogo: fixture.awayTeam.logo } : {}),
          matchDate: fixture.date,
          homeTeam: fixture.homeTeam.name,
          awayTeam: fixture.awayTeam.name,
          market: String(b.market),
          selection: String(b.selection),
          probability: Math.round(Number(b.probability) * 10) / 10,
          odds: typeof b.odds === "number" && b.odds > 1 ? b.odds : null,
          ...(b.strictFail || b.strictWouldFail ? { strictFail: true } : {}),
          ...(b.h2hAgainst ? { h2hAgainst: String(b.h2hAgainst) } : {}),
          recordedAt,
          status: "pending" as const,
        }));
        // Všetky trhy (4. 11. 2026): z každého trhu jedna predpoveď modelu, vyhodnotí sa bez ohľadu na pravidlá.
        await recordMarketPredictions(
          { fixtureId: fixture.fixtureId, matchDate: fixture.date, homeTeam: fixture.homeTeam.name, awayTeam: fixture.awayTeam.name, league: String(fixture.league.name ?? "") },
          (result as any).allCandidates ?? [],
          (result as any).trackOnlyCandidates ?? [],
          (result as any).bestBets ?? [] // 23. 11. 2026: pohyb kurzov, učiaci sa model, Pinnacle ako v TIPREXE
        ).catch((err) => console.error("Zápis predpovedí všetkých trhov zlyhal:", err));
        // TIPREX (18. 11. 2026): samostatný model pre zahraničie – model + Pinnacle, kurz 1,70 – 3,20. Len skúška.
        await recordTiprexPicks(
          { fixtureId: fixture.fixtureId, matchDate: fixture.date, homeTeam: fixture.homeTeam.name, awayTeam: fixture.awayTeam.name, league: String(fixture.league.name ?? "") },
          (result as any).allCandidates ?? [],
          (result as any).trackOnlyCandidates ?? [],
          (result as any).lineModels ?? [],
          (result as any).seasonGamesPlayed
        ).catch((err) => console.error("TIPREX – zápis tipov zlyhal:", err));
        const isNew = await recordAutoFixture({ fixtureId: fixture.fixtureId, matchDate: fixture.date, tips: entries.length, league: String(fixture.league.name ?? "") }, entries);
        if (isNew) await notifyAdminClientTips(fixture, (result as any).bestBets ?? []).catch(() => {});
      } catch (err) {
        // jeden zápas nesmie zastaviť ostatné – skúsi sa znova o 15 minút
        console.error(`Automatická analýza zápasu ${fixture.fixtureId} zlyhala:`, err);
      }
    }
    const today = new Date(now).toISOString().slice(0, 10);
    if (autoPrunedDay !== today) {
      autoPrunedDay = today;
      await pruneAuto().catch(() => {});
    }
  } finally {
    autoRunning = false;
  }
}
setInterval(() => void runAutoAnalysis().catch((err) => console.error("Automatická analýza zlyhala:", err)), 15 * 60 * 1000);
setTimeout(() => void runAutoAnalysis().catch(() => {}), 60 * 1000);
setInterval(() => void settleMarketPredictions().catch(() => {}), 15 * 60 * 1000);
setInterval(() => void settleTiprex().catch(() => {}).then(() => settleV2()).catch(() => {}), 15 * 60 * 1000);
setTimeout(() => void fixBahiaCoritibaOnce().then((n) => { if (n) console.log(`TIPREX Bahia – Coritiba karty opravené na prehru: ${n}`); }).catch((e) => console.error("TIPREX oprava Bahia zlyhala:", e)), 90 * 1000);
setTimeout(() => void resettleTiprexCardsOnce().then((n) => { if (n) console.log(`TIPREX karty prepočítané aj s druhými žltými: ${n}`); }).catch((e) => console.error("TIPREX prepočet kariet zlyhal:", e)), 60 * 1000);

// TIPREX – ďalšie súťaže (18. 11. 2026): rovnaký postup ako runAutoAnalysis (~65 min pred výkopom), ale výsledok ide
// LEN do TIPREXU – nič sa nezapisuje do automatických tipov, sledovania trhov ani štatistík TipRadaru.
const tiprexFixtureCache = new Map<string, { at: number; fixtures: any[] }>();
const tiprexDone = new Set<number>();
let tiprexRunning = false;
async function tiprexFixturesFor(day: string): Promise<any[]> {
  const out: any[] = [];
  for (const league of TIPREX_EXTRA_LEAGUES) {
    const key = `${league.id}|${day}`;
    const cached = tiprexFixtureCache.get(key);
    if (cached && Date.now() - cached.at < AUTO_FIXTURES_REFRESH_MS) { out.push(...cached.fixtures); continue; }
    try {
      const fixtures = await getFixturesByLeague(league.id, seasonOfDate(day), 50, day);
      tiprexFixtureCache.set(key, { at: Date.now(), fixtures });
      out.push(...fixtures);
    } catch {
      if (cached) out.push(...cached.fixtures);
    }
  }
  return out;
}
async function runTiprexExtra(): Promise<void> {
  if (tiprexRunning) return;
  tiprexRunning = true;
  try {
    const now = Date.now();
    const days = Array.from(new Set([new Date(now).toISOString().slice(0, 10), new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 10)]));
    for (const k of tiprexFixtureCache.keys()) if (!days.includes(k.split("|")[1])) tiprexFixtureCache.delete(k);
    const fixtures = (await Promise.all(days.map(tiprexFixturesFor))).flat();
    const due = fixtures.filter((f) => {
      const kick = new Date(f.date).getTime();
      return f.status === "NS" && isFinite(kick) && kick > now && kick - now <= AUTO_BEFORE_KICKOFF_MIN * 60 * 1000;
    });
    for (const fixture of due) {
      if (tiprexDone.has(fixture.fixtureId)) continue;
      try {
        const { result } = await analyzeFixture(fixture, fixture.league.id, fixture.league.season, false);
        tiprexDone.add(fixture.fixtureId);
        await recordTiprexPicks(
          { fixtureId: fixture.fixtureId, matchDate: fixture.date, homeTeam: fixture.homeTeam.name, awayTeam: fixture.awayTeam.name, league: String(fixture.league.name ?? "") },
          (result as any).allCandidates ?? [],
          (result as any).trackOnlyCandidates ?? [],
          (result as any).lineModels ?? [],
          (result as any).seasonGamesPlayed
        );
      } catch (err) {
        console.error(`TIPREX – analýza zápasu ${fixture.fixtureId} zlyhala:`, err);
      }
    }
  } finally {
    tiprexRunning = false;
  }
}
setInterval(() => void runTiprexExtra().catch((err) => console.error("TIPREX – ďalšie súťaže zlyhali:", err)), 15 * 60 * 1000);
setTimeout(() => void runTiprexExtra().catch(() => {}), 90 * 1000);
// 19. 11. 2026 (Michal): skúška „Ako v októbri“ spätne z tichej evidencie modelu a stávkoviek (od 20. 10.).
app.get("/api/october-retro", async (_req, res) => {
  try { res.json(octoberRetro(await listBlend())); }
  catch (err: any) { res.status(500).json({ error: err.message ?? String(err) }); }
});
app.get("/api/markets-all", async (_req, res) => {
  try {
    res.json(await marketSummary());
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? String(err) });
  }
});
app.post("/api/markets-all/settle", async (_req, res) => {
  try {
    res.json({ settled: await settleMarketPredictions() });
  } catch (err: any) {
    res.status(500).json({ error: err.message ?? String(err) });
  }
});

/** Vyhodnotenie automaticky zapísaných tipov – výsledok zápasu sa načíta raz pre všetky jeho tipy. */
async function settleAutoEntries(): Promise<void> {
  const byFixture = new Map<number, AutoEntry[]>();
  for (const e of (await listAuto()).filter((x) => x.status === "pending" && Date.now() >= new Date(x.matchDate).getTime() + 100 * 60 * 1000))
    byFixture.set(e.fixtureId, [...(byFixture.get(e.fixtureId) ?? []), e]);
  for (const entries of byFixture.values()) {
    try {
      const outcomes = await settleFixtureBets(entries[0], entries);
      if (!outcomes) {
        // Zápas, ktorý sa ani po 3 dňoch nedá vyhodnotiť, sa ráta ako vrátený.
        if (Date.now() > new Date(entries[0].matchDate).getTime() + 3 * 24 * 3600 * 1000)
          for (const e of entries) await updateAuto({ ...e, status: "void" });
        continue;
      }
      for (let i = 0; i < entries.length; i++) await updateAuto({ ...entries[i], status: outcomes[i] });
    } catch {
      // jeden zápas nesmie zastaviť ostatné
    }
  }
}

app.get("/api/auto-tips", async (req, res) => {
  try {
    const [allEntries, allFixtures] = await Promise.all([listAuto(), listAutoFixtures()]);
    // ?fixtureId=… – len jeden zápas (detail začatého zápasu, tlačidlo „+ Pridať“).
    const only = Number(req.query.fixtureId);
    const entries = only > 0 ? allEntries.filter((e) => e.fixtureId === only) : allEntries;
    const fixtures = only > 0 ? allFixtures.filter((f) => f.fixtureId === only) : allFixtures;
    res.json({ entries, fixtures: fixtures.map((f) => ({ matchDate: f.matchDate, tips: f.tips, league: f.league ?? null })) });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

/**
 * Zabudnutý tip (31. 10. 2026, Michal): tip zo „Všetkých zápasov – automaticky“ sa dá pridať do Histórie tipov
 * aj po výkope alebo po vyhodnotení. Berie sa len to, čo server zapísal asi 65 min pred výkopom (dôvera a kurz),
 * takže sa nedá nič prikrášliť. Prejde rovnakými pravidlami ako ostatné tipy (68 – 80 %, kurz aspoň 1,60,
 * hodnota +5 až +25 %, kontrola 60 / 40) – inak ide do sledovaných. Tip po výkope sa označí lateAdd
 * a do Telegramu sa neposiela.
 */
app.post("/api/auto-tips/:id/add", async (req, res) => {
  try {
    if (req.body?.clientConfirmed !== true) {
      res.status(400).json({ error: CLIENT_CONFIRM_MESSAGE });
      return;
    }
    const entry = (await listAuto()).find((e) => e.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: "Tip sa v automatických tipoch nenašiel." });
      return;
    }
    // 23. 11. 2026 (Michal): tip ostáva otvorený, kým ho Michal neuloží – aj počas zápasu a po zápase
    // (15. 11. – 23. 11. sa k dohratému zápasu pridať nedal). Po výkope dostane značku lateAdd.
    const r = await addAutoEntry(entry, req.body?.odds, {}, { michal: true });
    if ("error" in r) {
      res.status(r.status).json({ error: r.error });
      return;
    }
    res.json(r);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

/**
 * 28. 11. 2026 15:51 (Michal): omylom zmazaný tip na fauly (Bundesliga, 28. 11.) späť klientom. Raz (meta príznak).
 * Pridá sa len ten, ktorý v Histórii tipov chýba (zápas + trh Fauly).
 */
async function restoreDeletedFouls1128Once(): Promise<number> {
  const FLAG = "restore_fouls_1128_done";
  if ((await getMeta(FLAG).catch(() => null)) === "1") return 0;
  const targets = [
    { home: /paderborn/i, away: /schalke/i, selection: "Under 23.5", probability: 68, odds: 1.61 },
    { home: /k(ö|o|oe)ln/i, away: /elversberg/i, selection: "Under 24.5", probability: 67, odds: 1.51 },
  ];
  const day = "2026-11-28";
  const auto = (await listAuto()).filter((e) => dayKeySk(new Date(e.matchDate)) === day);
  let leagueFx: any[] | null = null;
  let n = 0;
  for (const tg of targets) {
    let base: AutoEntry | undefined = auto.find((e) => tg.home.test(e.homeTeam) && tg.away.test(e.awayTeam));
    if (!base) {
      if (!leagueFx) {
        leagueFx = [];
        for (const lg of [78, 79]) leagueFx.push(...(await getFixturesByLeague(lg, 2026, 60, day, true).catch(() => [] as any[])));
      }
      const fx = leagueFx.find((f) => tg.home.test(f.homeTeam.name) && tg.away.test(f.awayTeam.name));
      if (fx) base = { id: "", fixtureId: fx.fixtureId, leagueId: fx.league.id, league: fx.league.name, season: fx.league.season, homeTeam: fx.homeTeam.name, awayTeam: fx.awayTeam.name, homeTeamLogo: (fx.homeTeam as any).logo, awayTeamLogo: (fx.awayTeam as any).logo, matchDate: fx.date, market: "", selection: "", probability: 0, odds: null, recordedAt: new Date().toISOString(), status: "pending" };
    }
    if (!base) { console.log(`Obnova faulov 28. 11.: zápas sa nenašiel (${tg.home} – ${tg.away})`); continue; }
    const tips = await listTips();
    if (tips.some((t) => t.fixtureId === base!.fixtureId && t.market === "Fauly")) continue;
    const entry: AutoEntry = { ...base, id: `${base.fixtureId}-fauly-obnova-1128`, market: "Fauly", selection: tg.selection, probability: tg.probability, odds: null, strictFail: undefined, h2hAgainst: undefined, recordedAt: new Date(new Date(base.matchDate).getTime() - 60 * 60 * 1000).toISOString() };
    const r = await addAutoEntry(entry, tg.odds, { bookLine: true } as Partial<SavedTip>);
    console.log(`Obnova faulov 28. 11. (${base.homeTeam} – ${base.awayTeam}):`, JSON.stringify(r));
    if ("ok" in r) n++;
  }
  await setMeta(FLAG, "1");
  return n;
}

/**
 * 30. 11. 2026 (Michal): tip na fauly Lecce – Atalanta (30. 11.) uložený klientom skončil v sledovaných → raz späť klientom.
 */
async function moveLecceFoulsToClients1130Once(): Promise<number> {
  const FLAG = "move_lecce_fouls_1130_done";
  if ((await getMeta(FLAG).catch(() => null)) === "1") return 0;
  let n = 0;
  for (const t of await listTips()) {
    if (t.legs && t.legs.length) continue;
    if (!/lecce/i.test(String(t.homeTeam)) || !/atalanta/i.test(String(t.awayTeam)) || !/^Fauly/.test(String(t.market))) continue;
    if (dayKeySk(new Date(t.matchDate)) !== "2026-11-30" || !t.watchOnly) continue;
    await updateTip(t.id, { ...(typeof t.odds === "number" && t.odds > 1 ? {} : { odds: 2.01 }), watchOnly: undefined, h2hAgainst: undefined, foulPossWatch: undefined, sameTypeMoved: undefined, watchBand: undefined, strictFail: undefined, autoWatch: undefined } as Partial<SavedTip>);
    console.log(`Fauly Lecce – Atalanta 30. 11. presunuté klientom: ${t.id} (${t.selection}, ${t.probability} %, kurz ${t.odds})`);
    n++;
  }
  await setMeta(FLAG, "1");
  return n;
}

/**
 * 30. 11. 2026 20:36 (Michal): tipy poslané klientom, ktoré kontrola zostáv presunula do sledovaných
 * (od 30. 11.), raz späť klientom – tip, ktorý Michal dá klientom, sa nepresúva.
 */
async function restoreLineupMoved1130Once(): Promise<number> {
  const FLAG = "restore_lineup_moved_1130_done";
  if ((await getMeta(FLAG).catch(() => null)) === "1") return 0;
  let n = 0;
  for (const t of await listTips()) {
    if (!t.lineupMoved || !t.watchOnly || (t.legs && t.legs.length) || dayKeySk(new Date(t.matchDate)) < "2026-11-30") continue;
    await updateTip(t.id, { watchOnly: undefined, lineupMoved: undefined, keptForClients: `po zostavách – ${t.lineupCheck?.reason ?? "neprešiel"}` } as Partial<SavedTip>);
    console.log(`Tip ${t.id} (${t.homeTeam} – ${t.awayTeam}, ${t.market}) vrátený klientom po presune zostavami`);
    n++;
  }
  await setMeta(FLAG, "1");
  return n;
}

/** Pridá automaticky zapísaný tip do Histórie tipov (rovnaké pravidlá ako pri ručnom uložení). */
async function addAutoEntry(
  entry: AutoEntry,
  typedOddsRaw?: unknown,
  extra: Partial<SavedTip> = {},
  opts: { skipClientEligible?: boolean; michal?: boolean } = {},
): Promise<{ status: number; error: string } | { ok: true; watchOnly: boolean; reason: string; lateAdd: boolean }> {
  // 23. 11. 2026: kópiu, ktorú server uložil len do sledovaných (autoWatch), Michalovo uloženie nahradí.
  if (!extra.autoWatch) {
    for (const t of await listTips()) {
      if (t.autoWatch && (t.autoId === entry.id || (t.fixtureId === entry.fixtureId && t.market === entry.market && t.selection === entry.selection))) await deleteTip(t.id);
    }
  }
  const tips = await listTips();
  if (tips.some((t) => t.autoId === entry.id || (!(t.legs && t.legs.length) && t.fixtureId === entry.fixtureId && t.market === entry.market && t.selection === entry.selection))) {
    return { status: 409, error: "Tento tip už v Histórii tipov je." };
  }
  if (ONE_TIP_PER_MATCH && tips.some((t) => !t.watchOnly && !(t.legs && t.legs.length) && Number(t.fixtureId) > 0 && t.fixtureId === entry.fixtureId)) {
    return { status: 409, error: "Z tohto zápasu už je uložený tip – zo zápasu ide len 1 tip." };
  }
  // Kurz: ten, ktorý server zapísal pred výkopom. Len pri trhoch bez kurzu v API (napr. fauly) ho treba zadať.
  const typed = Number(String(typedOddsRaw ?? "").replace(",", "."));
  // 14. 12. 2026 (Michal): v Tipoch dňa pri odohraných zápasoch môže Michal zadať kurz zo stávkovky (ako pri ostatných tipoch) – ten má prednosť.
  const typedOk = typed > 1 && typed <= 20 ? Math.round(typed * 100) / 100 : null;
  const odds = opts.michal && typedOk != null ? typedOk : typeof entry.odds === "number" && entry.odds > 1 ? entry.odds : typedOk;
  if (odds == null) return { status: 400, error: "Pri tomto tipe server kurz nemá – zadaj kurz, ktorý si mal v stávkovke." };
  const tip: SavedTip = {
    id: `${entry.fixtureId}-${Date.now()}`,
    fixtureId: entry.fixtureId,
    leagueId: entry.leagueId,
    season: entry.season ?? seasonOfDate(entry.matchDate.slice(0, 10)),
    leagueName: entry.league,
    homeTeam: entry.homeTeam,
    awayTeam: entry.awayTeam,
    ...(entry.homeTeamLogo ? { homeTeamLogo: entry.homeTeamLogo } : {}),
    ...(entry.awayTeamLogo ? { awayTeamLogo: entry.awayTeamLogo } : {}),
    matchDate: entry.matchDate,
    market: entry.market,
    selection: entry.selection,
    probability: entry.probability,
    odds,
    ...(typeof entry.odds === "number" ? { apiOdds: entry.odds } : {}),
    autoId: entry.id,
    modelVersion: MODEL_VERSION,
    savedAt: new Date().toISOString(),
    status: "pending",
    ...extra,
  };
  const kick = new Date(entry.matchDate).getTime();
  const rec = new Date(entry.recordedAt).getTime();
  if (isFinite(kick) && isFinite(rec)) tip.hoursBeforeKickoff = Math.round(((kick - rec) / 3600000) * 10) / 10;
  if (tipHasStartedMatch(tip)) tip.lateAdd = true;
  else await addMeasurement(tip);
  // Rovnaké pravidlá ako pri ostatných tipoch – čo by klientom nešlo, ide len do sledovaných.
  const ev = (tip.probability / 100) * odds;
  let reason = "";
  if (entry.strictFail && STRICT_CHECK_ON) {
    tip.strictFail = true;
    reason = "neprešiel kontrolou 60 / 40";
  } else if (entry.h2hAgainst) {
    tip.h2hAgainst = entry.h2hAgainst;
    reason = `vzájomné zápasy – ${entry.h2hAgainst}`;
  } else if (tip.probability < clientMinProb(tip.market)) {
    if (tip.probability >= WATCH_BAND_MIN_PROBABILITY) tip.watchBand = true;
    reason = `dôvera pod ${Math.round(WATCH_BELOW_PROBABILITY)} %`;
  } else if (tip.probability > MAX_PROBABILITY) reason = `dôvera nad ${MAX_PROBABILITY} %`;
  else if (typeof entry.odds !== "number" && isFarLineTip(tip.market, tip.probability)) reason = "rohy/karty – príliš vzdialená hranica";
  // 20. 11. 2026 (Michal): fauly a držanie lopty klientom len s kurzom, ktorý Michal zadá zo stávkovky
  // (Bayern – Kolín: model „menej ako 22,5“ 70 %, stávkovka mala hranicu 18,5 → skutočný kurz ~1,15, nie 1,50).
  else if (FOUL_POSS_WATCH && FOUL_POSS_WATCH_RE.test(tip.market)) { tip.foulPossWatch = true; reason = "fauly a držanie lopty zatiaľ len sledujeme (vyhodnotíme na konci mesiaca)"; }
  else if (extra.minOddsAuto && /^(Fauly|Držanie lopty)/.test(tip.market)) reason = "fauly/držanie lopty – bez kurzu zo stávkovky len sledovať";
  else if (odds < MIN_ODDS) reason = `kurz pod ${String(MIN_ODDS).replace(".", ",")}`;
  else if (ev < clientMinEv(tip.market)) reason = "hodnota pod +5 %";
  // 28. 11. 2026 18:55 (Michal): rovnaký tip s vyšším kurzom zo stávkovky prejde – horná hranica +25 % pri vlastnom kurze neplatí
  // (ako v Tipoch dňa od 24. 11. 23:31). Ostáva len pri kurze z API (tam znamená chybu kurzu).
  else if (ev > SUSPICIOUS_EXPECTED_VALUE && !(typedOddsRaw != null && String(typedOddsRaw).trim() !== "")) reason = "hodnota nad +25 %";
  // 4. 11. 2026 (Michal): tip doplnený po výkope len do sledovaných – 5. 11. 2026 (Michal) ZRUŠENÉ:
  // ak prejde pravidlami, pridá sa normálne do Histórie tipov (so značkou lateAdd).
  // 30. 11. 2026 (Michal): tip, ktorý pridá Michal, ostáva klientom (kurz pod 1,50 sa neuloží vôbec).
  const keep = CLIENT_TIP_STAYS && opts.michal === true && !extra.autoWatch && !extra.watchOnly;
  if (keep && odds < MIN_ODDS - 1e-9) return { status: 400, error: `Kurz ${String(odds).replace(".", ",")} je pod ${String(MIN_ODDS).replace(".", ",")} – taký tip klientom neukladám.` };
  // 31. 12. 2026 (Michal): plusový handicap gólov klientom nikdy, ani keď ho pridá cez „+ Pridať“.
  const hcpPlus = isGoalHcpPlus(tip.market, tip.selection);
  if (hcpPlus) reason = "plusový handicap gólov – len sledovaný";
  if (keep && reason && !hcpPlus) {
    tip.keptForClients = reason; reason = "";
    tip.strictFail = undefined; tip.h2hAgainst = undefined; tip.foulPossWatch = undefined; tip.watchBand = undefined;
  }
  if (reason) tip.watchOnly = true;
  // 25. 11. 2026 21:34 (Michal): tip, ktorý prejde pravidlami pre klientov, server sám neukladá ani do sledovaných –
  // pridá ho Michal (aj počas zápasu alebo po ňom). Návrat: SKIP_CLIENT_ELIGIBLE_AUTO = false.
  if (opts.skipClientEligible && !reason) return { status: 202, error: "prešiel pravidlami pre klientov – neukladá sa, pridá ho Michal" };
  // 22. 11. 2026 19:54 (Michal): server sám klientom neukladá – automaticky len do sledovaných, klientom ukladá Michal.
  if (extra.autoWatch) { tip.watchOnly = true; tip.strongOfDay = undefined; if (!reason) reason = "automaticky len do sledovaných – klientom ukladá Michal"; }
  if (!keep && await applySameTypeRule(tip)) reason = "zápas už má tip toho istého typu";
  if (BAND_65_TRIAL && !tip.watchOnly && typeof tip.probability === "number" && tip.probability < 70) tip.band65Trial = true;
  await saveTip(tip);
  // Odohraný zápas sa vyhodnotí hneď (inak do 15 minút sám).
  if (tip.lateAdd) await checkPendingResults().catch(() => {});
  return { ok: true, watchOnly: tip.watchOnly === true, reason, lateAdd: tip.lateAdd === true };
}

/**
 * Automatické ukladanie (14. 11. 2026, Michal: „keby som náhodou zabudol pridať tip“): najskôr 30 a najneskôr
 * 5 minút pred výkopom, a len keď sú zverejnené zostavy, server zápas znova prepočíta modelom (so zostavami)
 * a sám uloží do Histórie tipov každý tip, ktorý v nej ešte nie je – klientom alebo do sledovaných podľa
 * rovnakých pravidiel ako doteraz. Každý zápas sa spracuje len raz (zmazaný tip sa znova nepridá).
 * Tipy bez kurzu v API sa od 17. 11. 2026 ukladajú s minimálnym kurzom, pri ktorom majú hodnotu. Do Telegramu sa nič neposiela.
 * Ak zostavy nevyjdú, tipy sa uložia pri poslednej kontrole (5 – 10 minút pred výkopom) aj bez nich.
 */
/** 20. 11. 2026 (Michal): fauly a držanie lopty len do sledovaných. Návrat: false. */
const FOUL_POSS_WATCH = true;
/**
 * 30. 11. 2026 (Michal): „Tip, ktorý dám klientom, nepresúvajte do sledovaných.“ Tip, ktorý Michal uloží klientom
 * (Tipy dňa, detail zápasu, + Pridať do histórie), ostane klientom – pravidlá ho už nepresunú (ani kontrola zostáv).
 * Výnimka: kurz pod 1,50 sa klientom neuloží vôbec (chyba namiesto presunu). Návrat: false.
 */
const CLIENT_TIP_STAYS = true;
/** 23. 11. 2026 (Michal): FAULY V ZÁPASE znova klientom ako ostatné tipy (72 – 80 %, kurz 1,50, tabuľka) – len sledované ostávajú fauly tímov, kto viac a držanie. */
const FOUL_POSS_WATCH_RE = /^Fauly( – kto viac| domácich| hostí)$/; // 19. 12. 2026 (Michal): fauly domácich/hostí z ponuky preč – keby sa predsa uložili, idú len do sledovaných. // 15. 12. 2026 (Michal): fauly domácich/hostí klientom (hranica a kurz z okienka) – predtým /^Fauly (domácich|hostí)/ // 24. 11. 2026 23:15 (Michal): kto viac faulov (od 72 %) a držanie lopty (od 70 %) klientom
const BOOKLINE_MIN_PROB = 60; // 21. 11. 2026 23:41 Michal: od 60 % (predtým 55 %)
const BOOKLINE_MIN_ODDS = 1.6;
const AUTO_SAVE_FROM_MIN = 5;
const AUTO_SAVE_TO_MIN = 30;
const SKIP_CLIENT_ELIGIBLE_AUTO = true; // 25. 11. 2026 21:34 (Michal): tipy pre klientov server neukladá ani do sledovaných
const AUTO_SAVE_TO_CLIENTS = false; // 23. 11. 2026 19:07 (Michal): klientom ukladá len Michal (vlastné kurzy) – automaticky len do sledovaných
let autoSaveRunning = false;
async function autoSaveDueTips(): Promise<void> {
  if (autoSaveRunning) return;
  autoSaveRunning = true;
  try {
    const now = Date.now();
    const kickOf = new Map<number, number>();
    // 14. 11. 2026 oprava: berú sa VŠETKY zápasy, ktoré server ~65 min pred výkopom prešiel (aj tie, kde vtedy
    // nevyšiel žiadny tip – so zostavami sa tip môže objaviť), nielen zápasy so zapísaným tipom.
    for (const f of await listAutoFixtures()) {
      const kick = new Date(f.matchDate).getTime();
      const left = kick - now;
      if (left >= AUTO_SAVE_FROM_MIN * 60 * 1000 && left <= AUTO_SAVE_TO_MIN * 60 * 1000) kickOf.set(f.fixtureId, kick);
    }
    for (const [fixtureId, kick] of kickOf) {
      const key = `autoSavedFx:${fixtureId}`;
      if (await getMeta(key)) continue;
      try {
        const lineup = await getFixtureLineupPlayerIds(fixtureId);
        // Zostavy ešte nie sú – skúsi sa o 5 minút. Michal 14. 11.: ak nevyjdú vôbec, pri poslednej kontrole
        // (menej ako 10 min pred výkopom) sa tip uloží aj bez nich.
        const hasLineups = !!(lineup.homeStartIds && lineup.awayStartIds);
        if (!hasLineups && kick - Date.now() > 10 * 60 * 1000) continue;
        const fixture = await getFixtureById(fixtureId);
        if (!fixture || fixture.status !== "NS") continue;
        const { result } = await analyzeFixture(fixture, fixture.league.id, fixture.league.season, false);
        const at = new Date().toISOString();
        // Prehľad pre appku (15. 11. 2026): čo server pri zápase spravil a prečo.
        const info: AutoSaveInfo = { at, lineups: hasLineups, homeTeam: fixture.homeTeam.name, awayTeam: fixture.awayTeam.name, saved: [], skipped: [] };
        for (const entry of autoSaveEntries(fixture, result, at)) {
          // 20. 11. 2026 21:36 (Michal: „fauly a držanie lopty iba moje“): tieto tipy server sám neukladá – len tie,
          // ktoré Michal uloží z okienka s kurzom zo stávkovky (idú do sledovaných).
          if (FOUL_POSS_WATCH && /^(Fauly|Držanie lopty)/.test(entry.market)) { info.skipped.push({ market: entry.market, selection: entry.selection, probability: entry.probability, why: "fauly / držanie lopty ukladá len Michal z okienka" }); continue; }
          // 29. 12. 2026 (Michal): rohy každého tímu a všetky strely bez kurzu z API server sám neukladá (bol by ich plný zoznam
          // sledovaných) – v tichom sledovaní „Všetky trhy“ sa vyhodnocujú, tip uloží Michal s kurzom zo stávkovky.
          if (/^(Rohy každého tímu|Strely v zápase)$/.test(entry.market) && !(typeof entry.odds === "number" && entry.odds > 1)) { info.skipped.push({ market: entry.market, selection: entry.selection, probability: entry.probability, why: "nový trh bez kurzu v API – ukladá len Michal" }); continue; }
          // Trh bez kurzu v API (17. 11. 2026, Michal: „podľa API a modelu, nie podľa kurzu stávkovky“): tip sa uloží
          // s minimálnym kurzom, pri ktorom má hodnotu (ako „Hrajte len pri kurze aspoň X“); štatistiky rátajú s ním.
          const noApiOdds = !(typeof entry.odds === "number" && entry.odds > 1);
          const minOdds = noApiOdds ? Math.ceil(Math.max(MIN_ODDS, MIN_EXPECTED_VALUE / (entry.probability / 100)) * 100) / 100 : undefined;
          // 23. 11. 2026 (Michal, karta „Ukladať rovno klientom“): tip s kurzom z API, ktorý prejde pravidlami, ide znova
          // rovno klientom (ako 14. – 22. 11.). Tipy bez kurzu v API ostávajú len v sledovaných. Návrat: AUTO_SAVE_TO_CLIENTS = false.
          const autoWatch = !AUTO_SAVE_TO_CLIENTS || noApiOdds;
          const r = await addAutoEntry(entry, minOdds, { autoSaved: true, ...(autoWatch ? { autoWatch: true } : {}), ...(noApiOdds ? { minOddsAuto: true } : {}), ...(hasLineups ? { lineupCheck: { at, probability: entry.probability, ok: true } } : {}) }, { skipClientEligible: SKIP_CLIENT_ELIGIBLE_AUTO && !AUTO_SAVE_TO_CLIENTS });
          if ("ok" in r) {
            console.log(`Automaticky uložený tip ${entry.id}${r.watchOnly ? " (sledovaný: " + r.reason + ")" : ""}`);
            info.saved.push({ market: entry.market, selection: entry.selection, probability: entry.probability, odds: entry.odds, watchOnly: r.watchOnly, reason: r.reason });
          } else info.skipped.push({ market: entry.market, selection: entry.selection, probability: entry.probability, why: r.error });
        }
        await setMeta(`autoSaveInfo:${fixtureId}`, JSON.stringify(info)).catch(() => {});
        await setMeta(key, at);
      } catch (err) {
        console.error(`Automatické uloženie tipov zápasu ${fixtureId} zlyhalo:`, err);
        await setMeta(`autoSaveInfo:${fixtureId}`, JSON.stringify({ at: new Date().toISOString(), error: errText(err), saved: [], skipped: [] })).catch(() => {});
      }
    }
  } finally {
    autoSaveRunning = false;
  }
}
interface AutoSaveInfo {
  at: string;
  lineups?: boolean;
  homeTeam?: string;
  awayTeam?: string;
  error?: string;
  saved: { market: string; selection: string; probability: number; odds: number | null; watchOnly: boolean; reason: string }[];
  skipped: { market: string; selection: string; probability: number; why: string }[];
}
/** Prehľad automatického ukladania na dnes (15. 11. 2026, Michal): pri každom zápase, čo server spravil alebo kedy to spraví. */
app.get("/api/auto-save-status", async (_req, res) => {
  try {
    const now = Date.now();
    const [fixtures, entries] = await Promise.all([listAutoFixtures(), listAuto()]);
    const names = new Map<number, { home: string; away: string; league?: string }>();
    for (const list of autoFixtureCache.values()) for (const f of list.fixtures) names.set(Number(f.fixtureId), { home: f.homeTeam?.name, away: f.awayTeam?.name, league: f.league?.name });
    for (const e of entries) if (!names.has(e.fixtureId)) names.set(e.fixtureId, { home: e.homeTeam, away: e.awayTeam, league: e.league });
    const out = [];
    for (const f of fixtures) {
      const kick = new Date(f.matchDate).getTime();
      if (!(kick > now - 14 * 3600 * 1000 && kick < now + 24 * 3600 * 1000)) continue;
      const raw = await getMeta(`autoSaveInfo:${f.fixtureId}`);
      const info: AutoSaveInfo | null = raw ? JSON.parse(raw) : null;
      const done = await getMeta(`autoSavedFx:${f.fixtureId}`);
      const n = names.get(f.fixtureId);
      out.push({
        fixtureId: f.fixtureId,
        matchDate: f.matchDate,
        league: f.league ?? n?.league ?? "",
        homeTeam: info?.homeTeam ?? n?.home ?? "",
        awayTeam: info?.awayTeam ?? n?.away ?? "",
        state: info?.error ? "error" : info || done ? "done" : kick - now > AUTO_SAVE_TO_MIN * 60 * 1000 ? "waiting" : kick - now >= AUTO_SAVE_FROM_MIN * 60 * 1000 ? "window" : "missed",
        info,
      });
    }
    out.sort((a, b) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime());
    res.json({ from: AUTO_SAVE_FROM_MIN, to: AUTO_SAVE_TO_MIN, fixtures: out });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});
/**
 * Tipy zápasu na automatické uloženie: odporúčané (bestBets) AJ sledované pásmo 65 – 69 % (watchBandBets –
 * v Tipoch dňa skupina „len sledovať“; 14. 11. 2026 oprava, predtým sa vynechávali). Len s kurzom z API.
 */
function autoSaveEntries(fixture: any, result: any, at: string, onlyWatchBand = false): AutoEntry[] {
  const bets = [...(onlyWatchBand ? [] : result?.bestBets ?? []), ...(result?.watchBandBets ?? [])];
  const out: AutoEntry[] = [];
  for (const b of bets) {
          // 17. 11. 2026 (Michal): aj trhy bez kurzu v API (karty, strely, fauly…) – podľa modelu, kurz doplní autoSaveDueTips.
          const odds = typeof b.odds === "number" && b.odds > 1 ? b.odds : null;
          const probability = Math.round(Number(b.probability) * 10) / 10;
          const entry: AutoEntry = {
            id: `${fixture.fixtureId}|${b.market}|${b.selection}`,
            fixtureId: fixture.fixtureId,
            leagueId: Number(fixture.league.id),
            league: String(fixture.league.name ?? ""),
            season: Number(fixture.league.season) || seasonOfDate(String(fixture.date).slice(0, 10)),
            ...(fixture.homeTeam.logo ? { homeTeamLogo: fixture.homeTeam.logo } : {}),
            ...(fixture.awayTeam.logo ? { awayTeamLogo: fixture.awayTeam.logo } : {}),
            matchDate: fixture.date,
            homeTeam: fixture.homeTeam.name,
            awayTeam: fixture.awayTeam.name,
            market: String(b.market),
            selection: String(b.selection),
            probability,
            odds,
            ...(b.strictFail || b.strictWouldFail ? { strictFail: true } : {}),
            ...(b.h2hAgainst ? { h2hAgainst: String(b.h2hAgainst) } : {}),
            recordedAt: at,
            status: "pending",
          };
    out.push(entry);
  }
  return out;
}
/**
 * Jednorazové doplnenie (14. 11. 2026): zápasy od spustenia automatického ukladania (14. 11. 7:40), ktoré už
 * začali, a ich tipy sa kvôli chybe vynechali (pásmo 65 – 69 % alebo zápas bez tipu ~65 min pred výkopom).
 * Doplnia sa len do sledovaných (značka „doplnené po výkope“), do štatistík ani na Telegram nejdú.
 */
const AUTO_SAVE_BACKFILL_FROM = Date.parse("2026-11-14T06:40:00Z");
async function backfillMissedAutoSaves(): Promise<void> {
  if (await getMeta("autoSaveBackfill:2026-11-14")) return;
  const now = Date.now();
  for (const f of await listAutoFixtures()) {
    const kick = new Date(f.matchDate).getTime();
    if (!(kick >= AUTO_SAVE_BACKFILL_FROM && kick < now - 5 * 60 * 1000)) continue;
    try {
      const fixture = await getFixtureById(f.fixtureId);
      if (!fixture || ["PST", "CANC", "ABD", "AWD", "WO"].includes(String(fixture.status))) continue;
      const { result } = await analyzeFixture(fixture, fixture.league.id, fixture.league.season, false);
      // Zápas, ktorý automatické ukladanie už prešlo, mal odporúčané tipy uložené – doplní sa len pásmo 65 – 69 %.
      const processed = !!(await getMeta(`autoSavedFx:${f.fixtureId}`));
      const at = new Date().toISOString();
      for (const entry of autoSaveEntries(fixture, result, at, processed)) {
        const r = await addAutoEntry(entry, undefined, { autoSaved: true, lateFromAnalysis: true, watchOnly: true });
        if ("ok" in r) console.log(`Doplnený vynechaný tip ${entry.id} (sledovaný)`);
      }
    } catch (err) {
      console.error(`Doplnenie vynechaných tipov zápasu ${f.fixtureId} zlyhalo:`, err);
    }
  }
  await setMeta("autoSaveBackfill:2026-11-14", new Date().toISOString());
}
setTimeout(() => void backfillMissedAutoSaves().catch((err) => console.error("Doplnenie vynechaných tipov zlyhalo:", err)), 90 * 1000);
/**
 * Server nesmie zaspať (15. 11. 2026): bezplatný Render server sa po ~15 min bez návštevy uspí a vtedy nebežia
 * žiadne časovače – automatická analýza ani automatické ukladanie tipov (napr. večer a v noci, keď appku nikto
 * neotvára). Server si preto každých 10 minút sám „zaklope“ na vlastnú verejnú adresu, aby ostal hore.
 */
const KEEP_ALIVE_URL = `${(process.env.RENDER_EXTERNAL_URL || "https://football-tips-web.onrender.com").replace(/\/$/, "")}/health`;
setInterval(() => void fetch(KEEP_ALIVE_URL, { signal: AbortSignal.timeout(20000) }).catch(() => {}), 10 * 60 * 1000);
setInterval(() => void autoSaveDueTips().catch((err) => console.error("Automatické ukladanie tipov zlyhalo:", err)), 5 * 60 * 1000);

// Výsledky sa kontrolujú aj samy, každých 15 minút – netreba čakať na tlačidlo.
setInterval(() => void checkPendingResults().catch((err) => console.error("Automatická kontrola výsledkov zlyhala:", err)), 15 * 60 * 1000);

/**
 * Overenie vyhodnotenia (1. 11. 2026, Michal: „nepomýlil som sa pri niektorom tipe?“). Znova vyhodnotí
 * už vyhodnotené tipy (bez tiketov) rovnakým spôsobom ako automatika – z výsledku a štatistík API –
 * a vráti tie, pri ktorých sa uložený výsledok líši. Nič neprepisuje, opraviť sa dá tlačidlom v appke.
 */
const AUDIT_DAYS = 60;
let auditRun: Promise<any> | null = null;
function statLine(label: string, list: { team: string; value: number }[] | null | undefined): string {
  if (!list || list.length !== 2) return "";
  return `${label}: ${list[0].value} – ${list[1].value} (spolu ${list[0].value + list[1].value})`;
}
async function auditTips() {
  const from = Date.now() - AUDIT_DAYS * 24 * 3600 * 1000;
  const tips = (await listTips()).filter(
    (t) => !(t.legs && t.legs.length) && ["won", "lost", "void"].includes(t.status) && typeof t.fixtureId === "number" && new Date(t.matchDate).getTime() >= from
  );
  const rows: any[] = [];
  let checked = 0;
  let failed = 0;
  const queue = [...tips];
  const worker = async () => {
    for (let t = queue.shift(); t; t = queue.shift()) {
      try {
        const settled = await settleBet(t as any);
        if (!settled) { failed++; continue; }
        // 6. 12. 2026: „vrátené“ pri štatistikovom tipe, ktorý bol uložený ako výhra/prehra, je väčšinou len chýbajúca
        // alebo zlyhaná štatistika v API (napr. Lincoln – Wrexham) – taký tip sa ráta ako „nepodarilo overiť“.
        if (settled.status === "void" && t.status !== "void" && isStatsMarket(t.market)) { failed++; continue; }
        checked++;
        if (settled.status === t.status) continue;
        const parts: string[] = [];
        if (settled.homeGoals != null) parts.push(`Skóre ${settled.homeGoals}:${settled.awayGoals}`);
        if (/Rohy|Karty|Fauly|Strely|držanie|Ofsajdy/i.test(t.market)) {
          const st = await getFixtureCornersAndCards(t.fixtureId);
          if (/Rohy/.test(t.market)) parts.push(statLine("Rohy", st.cornersByTeam));
          if (/Karty/.test(t.market)) parts.push(statLine("Žlté karty", st.cardsByTeam));
          if (/Fauly/.test(t.market)) parts.push(statLine("Fauly", st.foulsByTeam));
          if (t.market === "Strely v zápase") parts.push(statLine("Strely", st.totalShotsByTeam));
          else if (/Strely/.test(t.market)) parts.push(statLine("Strely na bránu", st.shotsByTeam));
        }
        rows.push({
          id: t.id, matchDate: t.matchDate, homeTeam: t.homeTeam, awayTeam: t.awayTeam, market: t.market, selection: t.selection,
          saved: t.status, api: settled.status, detail: parts.filter(Boolean).join(" · "), edited: !!t.edited, manualEntry: !!t.manualEntry,
        });
      } catch {
        failed++;
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  rows.sort((a, b) => new Date(b.matchDate).getTime() - new Date(a.matchDate).getTime());
  return { total: tips.length, checked, failed, days: AUDIT_DAYS, rows };
}
app.post("/api/tips/audit", async (_req, res) => {
  try {
    if (!auditRun) auditRun = auditTips().finally(() => { auditRun = null; });
    res.json(await auditRun);
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/tips/check-results", async (_req, res) => {
  try {
    await checkPendingResults();
    res.json(await listTips());
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Predplatitelia (sledovanie platieb, keďže platba beží mimo appky - napr. bankovým prevodom) ----

/**
 * Tipy, ktoré sa rátajú členom do balíčka: zverejnené tipy (nie „Len sledovať“) poslané do členského kanála.
 * Ak členský kanál na Renderi nie je nastavený, rátajú sa všetky zverejnené tipy.
 */
function memberSentTips(all: SavedTip[]): SavedTip[] {
  const list = statsTips(all);
  if (!memberChannelConfigured()) return list;
  return list.filter((t) => (t.telegramMessages ?? []).some((m) => isMemberChannel(m.chatId)));
}

/** Staré časové členstvá: tipy podľa dňa zápasu (slovenský čas) v období, bez letnej prestávky (jún – júl). */
function inLegacyWindow(t: SavedTip, p: { start: string; end: string }): boolean {
  const d = tipDayKey(t);
  if (d === null || d < dayKeySk(new Date(p.start)) || d > dayKeySk(new Date(p.end))) return false;
  const m = Number(d.slice(5, 7));
  return m < SUMMER_PAUSE.fromMonth || m > SUMMER_PAUSE.toMonth;
}

/** Stav aktuálneho balíčka člena – posiela sa do appky (web aj Mac) pri každom členovi ako `pkg`. */
interface MemberStatus {
  term: string;
  tier: string;
  total: number | null; // počet tipov v balíčku (null = staré časové členstvo)
  used: number;
  left: number | null;
  pending: number;
  validUntil: string;
  free: boolean;
  active: boolean; // balíček ešte neskončil
  endedAt: string | null;
  profit: number; // zisk v jednotkách z tipov balíčka (priebežne)
}

async function memberUsage(subs: Subscriber[], tipsAll?: SavedTip[]): Promise<Map<string, PeriodUsage[]>> {
  const tips = memberSentTips(tipsAll ?? (await listTips()));
  const map = new Map<string, PeriodUsage[]>();
  for (const s of subs) map.set(s.id, periodUsage(s, tips, inLegacyWindow));
  return map;
}

async function memberStatuses(subs: Subscriber[], tipsAll?: SavedTip[]): Promise<Map<string, MemberStatus>> {
  const usage = await memberUsage(subs, tipsAll);
  const out = new Map<string, MemberStatus>();
  for (const s of subs) {
    const u = usage.get(s.id)!;
    // 19. 11. 2026: ďalší mesiac zaplatený dopredu začína až po konci súčasného – dovtedy sa ukazuje súčasné obdobie.
    const started = u.filter((x) => new Date(x.period.start).getTime() <= Date.now());
    const cur = started.length ? started[started.length - 1] : u[u.length - 1];
    const term = memberTerm(s);
    out.set(s.id, {
      term,
      tier: tierName(term),
      total: cur.total,
      used: cur.used,
      left: cur.left,
      pending: cur.pending,
      validUntil: cur.period.end,
      free: Boolean(cur.period.free),
      active: !cur.ended && new Date(cur.period.start).getTime() <= Date.now(),
      endedAt: cur.endedAt,
      profit: summarizeTips(cur.tips).profit,
    });
  }
  return out;
}

// ---- Spolupráca: osobné odkazy pre klientov (Nástroje → Spolupráca) ----
app.get("/api/coop-links", async (_req, res) => {
  try { res.json(await listCoopLinks()); } catch (err: any) { res.status(502).json({ error: errText(err) }); }
});
app.post("/api/coop-links", async (req, res) => {
  try {
    const link = await createCoopLink(String(req.body?.name ?? ""), Number(req.body?.perTip) || undefined);
    res.json({ ...link, url: `${(process.env.PUBLIC_URL || "https://tipradar.eu").replace(/\/+$/, "")}/spolupraca/${link.token}` });
  } catch (err: any) { res.status(502).json({ error: errText(err) }); }
});
app.patch("/api/coop-links/:token", async (req, res) => {
  try {
    const b = req.body ?? {};
    const patch: Record<string, boolean> = {};
    if (typeof b.seen === "boolean") patch.seen = b.seen;
    if (typeof b.done === "boolean") patch.done = b.done;
    res.json({ ok: !!(await updateCoopLink(String(req.params.token), patch)) });
  } catch (err: any) { res.status(502).json({ error: errText(err) }); }
});
app.get("/api/coop-links/:token/qr", async (req, res) => {
  try {
    const link = await getCoopLink(String(req.params.token));
    if (!link?.choice) { res.status(404).json({ error: "Klient si ešte nevybral počet tipov." }); return; }
    if (!bankEnabled()) { res.status(409).json({ error: "Na Renderi chýba číslo účtu (PAY_IBAN) alebo meno majiteľa (PAY_NAME)." }); return; }
    const pay = await coopPayFor(link);
    res.json({ ...pay, tips: link.choice.tips, salesOpen: paymentsEnabled() });
  } catch (err: any) { res.status(502).json({ error: errText(err) }); }
});
app.delete("/api/coop-links/:token", async (req, res) => {
  try { await deleteCoopLink(String(req.params.token)); res.json({ ok: true }); } catch (err: any) { res.status(502).json({ error: errText(err) }); }
});

app.get("/api/subscribers", async (_req, res) => {
  try {
    const subs = await listSubscribers();
    const st = await memberStatuses(subs);
    res.json(subs.map((s) => ({ ...s, pkg: st.get(s.id) })));
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

/** Polia, ktoré počíta server (pkg) alebo ktoré appka nemá meniť, sa pri zápise zahodia. */
function cleanSubscriberBody(body: any): any {
  const { pkg, ...rest } = body ?? {};
  return rest;
}

app.post("/api/subscribers", async (req, res) => {
  try {
    const subscriber: Subscriber = cleanSubscriberBody(req.body);
    // Prvé obdobie začína dňom začiatku členstva (od neho sa rátajú tipy aj garancia).
    if (!subscriber.periodStart && subscriber.startDate) subscriber.periodStart = subscriber.startDate;
    if (!subscriber.tips && isTerm(subscriber.length) && PAY_TERMS[subscriber.length].tips) subscriber.tips = PAY_TERMS[subscriber.length].tips;
    await addSubscriber(subscriber);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.patch("/api/subscribers/:id", async (req, res) => {
  try {
    const body: Partial<Subscriber> = cleanSubscriberBody(req.body);
    // Nový balíček / predĺženie z appky (nové obdobie): doterajšie obdobie sa odloží, aby sa dalo vyhodnotiť pre garanciu.
    if (typeof body.periodStart === "string" && typeof body.nextPaymentDue === "string") {
      const sub = (await listSubscribers()).find((x) => x.id === req.params.id);
      if (sub && currentPeriodStart(sub) !== body.periodStart) {
        const term = isTerm(body.length) ? body.length : memberTerm(sub);
        const tips = typeof body.tips === "number" ? body.tips : PAY_TERMS[term].tips;
        Object.assign(body, newPeriodUpdates(sub, body.periodStart, body.nextPaymentDue, false, tips));
      }
    }
    await updateSubscriber(req.params.id, body);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.post("/api/subscribers/:id/test-reminder", async (req, res) => {
  try {
    const subs = await listSubscribers();
    const sub = subs.find((s) => s.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: "Predplatiteľ sa nenašiel." });
      return;
    }
    if (!sub.telegramChatId) {
      res.status(400).json({ error: "Tento predplatiteľ nemá vyplnené Telegram chat ID." });
      return;
    }
    const st = (await memberStatuses([sub])).get(sub.id)!;
    const ok = await sendPackageLowReminder(sub.telegramChatId, { tier: st.tier, left: st.left, total: st.total, validUntil: st.validUntil, profit: st.profit });
    res.json({ ok });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

app.delete("/api/subscribers/:id", async (req, res) => {
  try {
    await deleteSubscriber(req.params.id);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

// ---- Garancia: ak členstvo skončí v strate, člen dostane 1 mesiac zadarmo ----

function fmtDaySk(day: string): string {
  return `${Number(day.slice(8, 10))}. ${Number(day.slice(5, 7))}. ${day.slice(0, 4)}`;
}

/** Ako dlho po skončení obdobia ho ešte ukazujeme v appke. */
const GUARANTEE_WINDOW_MS = 60 * 24 * 3600 * 1000;

/** Výsledok všetkých balíčkov členov: bežiace (priebežne) a skončené za posledných 60 dní. */
async function guaranteeRows() {
  const now = Date.now();
  const subs = await listSubscribers();
  const usage = await memberUsage(subs);
  const rows = [];
  for (const s of subs) {
    const term = memberTerm(s);
    const periodsOf = usage.get(s.id) ?? [];
    // „20 tipov bez rizika“: len prvé zaplatené členstvo podľa tipov (staršie záznamy s viacerými obdobiami nie)
    const firstPaid = s.pastPeriods && s.pastPeriods.length > 0 ? null : periodsOf.find((u) => u.total !== null && !u.period.free) ?? null;
    for (const u of periodsOf) {
      const p = u.period;
      const startMs = new Date(p.start).getTime();
      if (isNaN(startMs) || startMs > now) continue; // obdobie ešte nezačalo
      const endedMs = u.endedAt ? new Date(u.endedAt).getTime() : NaN;
      if (u.ended && !isNaN(endedMs) && endedMs < now - GUARANTEE_WINDOW_MS) continue;
      const sm = summarizeTips(u.tips);
      const free = Boolean(p.free);
      const applied = (s.guarantees ?? []).some((g) => g.periodStart === p.start);
      const inLoss = sm.profit < 0;
      const refunded = Boolean(s.refund && s.refund.periodStart === p.start);
      const first20 = u === firstPaid && u.tips.length >= REFUND_TIPS ? u.tips.slice(0, REFUND_TIPS) : null;
      const first20Done = first20 !== null && first20.every((t) => t.status !== "pending");
      const refundProfit = first20Done ? summarizeTips(first20!).profit : null;
      rows.push({
        id: s.id,
        name: s.name,
        term,
        tier: tierName(term),
        periodStart: p.start,
        periodEnd: u.endedAt ?? p.end,
        validUntil: p.end,
        tipsTotal: u.total,
        tipsUsed: u.used,
        profit: sm.profit,
        resolved: sm.totalResolved,
        pending: u.pending,
        ended: u.ended,
        free,
        inLoss,
        eligible: u.ended && u.pending === 0 && inLoss && !free && !applied && !s.refund,
        applied,
        refundProfit,
        // Vracanie peňazí po 20 tipoch zrušené 2. 11. 2026 (Michal) – ostáva len mesiac zadarmo.
        refundEligible: REFUND_ON && refundProfit !== null && refundProfit < 0 && !refunded && !applied && !s.refund,
        refunded,
        refundAmount: Number(s.priceEur) || PAY_TERMS[term].price,
      });
    }
  }
  return rows;
}

app.get("/api/guarantee", async (_req, res) => {
  try {
    res.json(await guaranteeRows());
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  }
});

const guaranteeRunning = new Set<string>();
app.post("/api/guarantee/apply", async (req, res) => {
  const id = typeof req.body?.id === "string" ? req.body.id : "";
  if (!id) {
    res.status(400).json({ error: "Chýba člen." });
    return;
  }
  if (guaranteeRunning.has(id)) {
    res.status(409).json({ error: "Garancia pre tohto člena sa práve pridáva." });
    return;
  }
  guaranteeRunning.add(id);
  try {
    const rows = (await guaranteeRows()).filter((r) => r.id === id);
    const wanted = typeof req.body?.periodStart === "string" ? req.body.periodStart : null;
    const row = rows.find((r) => r.eligible && (!wanted || r.periodStart === wanted));
    if (!row) {
      const done = rows.find((r) => r.applied && (!wanted || r.periodStart === wanted));
      if (done) res.status(409).json({ error: "Garancia za toto obdobie už bola pridaná." });
      else res.status(400).json({ error: "Člen teraz nemá nárok na garanciu." });
      return;
    }
    const sub = (await listSubscribers()).find((s) => s.id === id);
    if (!sub) {
      res.status(404).json({ error: "Člen sa nenašiel." });
      return;
    }
    const now = new Date();
    const appliedAt = now.toISOString();
    const isPackage = row.tipsTotal !== null;
    let freeStart: Date;
    let freeUntil: string;
    let updates: Partial<Subscriber>;
    if (isPackage) {
      // Členstvo podľa tipov (od 28. 10. 2026): 1 mesiac zadarmo od dnes – všetky tipy počas mesiaca, bez počtu.
      // Ak má člen už nové zaplatené členstvo, mesiac zadarmo sa vloží medzi obdobia: tipy počas neho idú najprv
      // do mesiaca zadarmo, takže sa mu z nového členstva neminú.
      const st = (await memberStatuses([sub])).get(sub.id)!;
      freeStart = now;
      freeUntil = addActiveMonths(freeStart, 1).toISOString();
      if (st.active && currentPeriodStart(sub) !== row.periodStart) {
        const extra = { start: appliedAt, end: freeUntil, free: true };
        updates = { pastPeriods: [...(sub.pastPeriods ?? []), extra] };
      } else {
        updates = newPeriodUpdates(sub, appliedAt, freeUntil, true);
      }
    } else {
      // Staré časové členstvo: mesiac zadarmo nadväzuje na koniec členstva; ak už skončilo, začína dnes.
      const oldEnd = new Date(sub.nextPaymentDue);
      freeStart = oldEnd.getTime() > now.getTime() ? oldEnd : now;
      freeUntil = addActiveMonths(freeStart, 1).toISOString();
      updates = newPeriodUpdates(sub, freeStart.toISOString(), freeUntil, true);
    }
    await updateSubscriber(id, {
      ...updates,
      guarantees: [...(sub.guarantees ?? []), { periodStart: row.periodStart, periodEnd: row.periodEnd, profit: row.profit, appliedAt, freeUntil }],
      note: `${sub.note ? sub.note + " · " : ""}Garancia (${fmtDaySk(dayKeySk(new Date(row.periodStart)))} – ${fmtDaySk(dayKeySk(new Date(row.periodEnd)))}, ${signed(row.profit, 1)} j.): mesiac zadarmo`,
    });
    let notified = false;
    if (req.body?.notify === true && sub.telegramChatId) {
      const text =
        `🛡 <b>Garancia TipRadar</b>\n\nTvoje členstvo ${row.tier} skončilo v mínuse (${signed(row.profit, 1)} j.), preto máš podľa garancie <b>1 mesiac zadarmo</b>. ` +
        `Tipy ti budú chodiť do toho istého kanála do <b>${fmtDaySk(dayKeySk(new Date(freeUntil)))}</b>.`;
      notified = await sendMemberMessage(String(sub.telegramChatId), text).catch(() => false);
    }
    res.json({ ok: true, id, freeUntil, freeTips: null, notified });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  } finally {
    guaranteeRunning.delete(id);
  }
});

// „20 tipov bez rizika“: vráti peniaze (prevod robíš ty), zapíše to k členovi a členstvo ukončí.
app.post("/api/guarantee/refund", async (req, res) => {
  const id = typeof req.body?.id === "string" ? req.body.id : "";
  if (!id) {
    res.status(400).json({ error: "Chýba člen." });
    return;
  }
  if (guaranteeRunning.has(id)) {
    res.status(409).json({ error: "Garancia pre tohto člena sa práve spracúva." });
    return;
  }
  guaranteeRunning.add(id);
  try {
    const row = (await guaranteeRows()).find((r) => r.id === id && r.refundEligible);
    const sub = (await listSubscribers()).find((s) => s.id === id);
    if (!row || !sub) {
      res.status(400).json({ error: sub?.refund ? "Peniaze už boli vrátené." : "Člen teraz nemá nárok na vrátenie peňazí." });
      return;
    }
    const now = new Date().toISOString();
    const isCurrent = currentPeriodStart(sub) === row.periodStart;
    await updateSubscriber(id, {
      refund: { periodStart: row.periodStart, profit: row.refundProfit!, amountEur: row.refundAmount, at: now },
      ...(isCurrent ? { nextPaymentDue: now } : {}), // členstvo končí – ďalšie tipy sa mu už nerátajú
      note: `${sub.note ? sub.note + " · " : ""}Garancia 20 tipov (${signed(row.refundProfit!, 1)} j.): vrátené ${row.refundAmount} €`,
    });
    let notified = false;
    if (req.body?.notify === true && sub.telegramChatId) {
      const text =
        `🛡 <b>Garancia TipRadar</b>\n\nTvojich prvých ${REFUND_TIPS} tipov skončilo v mínuse (${signed(row.refundProfit!, 1)} j.), preto ti podľa garancie <b>vraciam celú sumu ${row.refundAmount} €</b>. ` +
        `Pošli mi sem prosím číslo účtu (IBAN), peniaze ti pošlem prevodom. Členstvo tým končí – ďakujem, že si to s nami skúsil.`;
      notified = await sendMemberMessage(String(sub.telegramChatId), text).catch(() => false);
    }
    res.json({ ok: true, id, amount: row.refundAmount, notified });
  } catch (err: any) {
    res.status(502).json({ error: errText(err) });
  } finally {
    guaranteeRunning.delete(id);
  }
});

// ---- Pravidelná kontrola členstiev: dochádzajúce tipy (staré časové členstvá: končiaca platnosť) ----

/** Upozorniť, keď v balíčku ostáva najviac toľko tipov. */
const LOW_TIPS = 5;

async function checkExpiringSubscribers(): Promise<void> {
  // Deň podľa slovenského času. Uložené natrvalo, aby reštart servera (nasadenie,
  // prebudenie na Renderi) neposlal pripomienky znova v ten istý deň.
  const today = dayKeySk(new Date());
  try {
    if ((await getMeta("lastExpiryCheckDate")) === today) return;
  } catch {
    return; // bez prístupu k úložisku radšej nič neposielať (hrozili by duplicity)
  }

  try {
    const subs = await listSubscribers();
    const st = await memberStatuses(subs);
    const DAY = 24 * 60 * 60 * 1000;
    const rows = subs.map((s) => {
      const k = st.get(s.id)!;
      const daysLeft = Math.ceil((new Date(k.validUntil).getTime() - Date.now()) / DAY);
      const endedDaysAgo = k.endedAt ? Math.floor((Date.now() - new Date(k.endedAt).getTime()) / DAY) : null;
      return { s, k, daysLeft, endedDaysAgo };
    });

    // Tebe: balíčky, v ktorých ostáva ≤ 5 tipov, ktorým o ≤ 3 dni končí platnosť, alebo ktoré skončili najviac pred 3 dňami.
    const notes: { name: string; length?: string; tier: string; when: string }[] = [];
    for (const r of rows) {
      const { s, k } = r;
      let when = "";
      if (!k.active && r.endedDaysAgo !== null && r.endedDaysAgo <= 3) when = k.total !== null && k.left === 0 ? "všetky tipy sú minuté – členstvo skončilo" : "členstvo skončilo";
      else if (k.active && k.left !== null && k.left <= LOW_TIPS) when = `ostáva ${k.left} z ${k.total} tipov`;
      else if (k.active && r.daysLeft <= 3) when = r.daysLeft <= 0 ? "platnosť končí dnes" : `platnosť končí o ${r.daysLeft} d.`;
      if (when) notes.push({ name: s.name, length: s.length, tier: s.tier, when });
    }
    // Garancia „20 tipov bez rizika“: člen je po prvých 20 tipoch v mínuse → vrátiť peniaze (app.tipradar.eu → Členovia → Garancia).
    for (const g of (await guaranteeRows()).filter((r) => r.refundEligible)) {
      const sub = subs.find((s) => s.id === g.id);
      notes.push({ name: g.name, length: sub?.length, tier: sub?.tier ?? "individual", when: `po ${REFUND_TIPS} tipoch v mínuse (${signed(g.refundProfit!, 1)} j.) – vráť ${g.refundAmount} € (Členovia → Garancia)` });
    }
    if (notes.length > 0) await notifyAdminExpiringSubscribers(notes);

    // Členovi: jedna osobná pripomienka na balíček (ostáva ≤ 5 tipov alebo o 3 dni končí platnosť), ak má Telegram chat ID.
    for (const r of rows) {
      const { s, k } = r;
      if (!s.telegramChatId || !k.active || k.free) continue;
      const low = (k.left !== null && k.left <= LOW_TIPS) || r.daysLeft <= 3;
      const periodKey = currentPeriodStart(s);
      if (!low || s.reminderFor === periodKey) continue;
      const ok = await sendPackageLowReminder(s.telegramChatId, { tier: k.tier, left: k.left, total: k.total, validUntil: k.validUntil, profit: k.profit });
      if (ok) await updateSubscriber(s.id, { reminderFor: periodKey });
    }

    await setMeta("lastExpiryCheckDate", today);
  } catch (err) {
    console.error("Kontrola balíčkov zlyhala:", err);
  }
}

setInterval(checkExpiringSubscribers, 6 * 60 * 60 * 1000); // kontrola každých 6 hodín
checkExpiringSubscribers(); // aj hneď po štarte appky

/**
 * 23. 11. 2026 (Michal): klientske tipy (najmä z tabuľky hraníc a kurzov) od 20. 11. mohli obísť kontrolu
 * vzájomných zápasov. Raz ich prejde a tie, proti ktorým hovoria vzájomné zápasy, presunie do sledovaných.
 */
async function h2hBookLineFixOnce(): Promise<number> {
  // 23. 11. 19:55: znova (2. pokus) – navyše sa pozrie aj na záznam automatického ukladania, kde server
  // pred výkopom napísal „do sledovaných (vzájomné zápasy – …)“.
  const KEY = "h2hBookLineFix1123b";
  if (await getMeta(KEY)) return 0;
  let moved = 0;
  for (const t of await listTips()) {
    if (t.watchOnly || (t.legs && t.legs.length) || t.h2hAgainst || !H2H_CHECK_MARKETS.includes(String(t.market)) || String(t.matchDate || "") < "2026-11-20") continue;
    let against: string | undefined;
    try {
      const info = JSON.parse((await getMeta(`autoSaveInfo:${t.fixtureId}`)) || "null");
      const hit = (info?.saved ?? []).find((x: any) => x.market === t.market && x.selection === t.selection && /^vzájomné zápasy/.test(String(x.reason || "")));
      if (hit) against = String(hit.reason).replace(/^vzájomné zápasy – /, "");
    } catch { /* bez záznamu */ }
    if (!against) against = await serverH2hAgainst(t);
    if (!against) continue;
    await updateTip(t.id, { watchOnly: true, h2hAgainst: against, strongOfDay: undefined });
    moved++;
  }
  await setMeta(KEY, new Date().toISOString());
  return moved;
}

app.listen(PORT, () => {
  console.log(`TipRadar beží na porte ${PORT}`);
  void refreshTelegramWebhookSecret(telegramWebhookSecret());
  setTimeout(() => { runH2hRetro().catch((err) => { h2hRetro.error = String(err?.message ?? err); }); }, 20000);
  // 2. 11. 2026 20:50: pásmo 70 – 80 %, kurz od 1,50 – raz vráti tipy odložené pri 1,60 a tipy pod 70 % presunie do sledovaných.
  // (Presun pod 1,60 – moveTipsBelowOddsOnce – sa už nevolá.)
  void restoreBelow160AndBand70Once(MIN_PROBABILITY)
    .then((r) => { if (r.restored || r.moved) console.log(`Pásmo 70 – 80 %: vrátené ${r.restored}, presunuté do sledovaných ${r.moved}`); })
    .catch((err) => console.error("Prechod na pásmo 70 – 80 % zlyhal:", err));
  // 4. 11. 2026: tipy doplnené po výkope raz presunie do sledovaných.
  void moveLateAddsOnce()
    .then((n) => { if (n) console.log(`Doplnené po výkope: presunuté do sledovaných ${n}`); })
    .catch((err) => console.error("Presun tipov doplnených po výkope zlyhal:", err))
    // 5. 11. 2026 (Michal): tie, ktoré by prešli klientom, raz vráti späť do štatistík.
    .then(() => restoreLateMovedOnce((t) => {
      if (t.legs?.length || t.strictFail || t.watchBand || typeof t.probability !== "number" || typeof t.odds !== "number") return false;
      const ev = (t.probability / 100) * t.odds;
      return t.probability >= MIN_PROBABILITY && t.probability <= MAX_PROBABILITY && t.odds >= MIN_ODDS - 1e-9
        && ev >= MIN_EXPECTED_VALUE && ev <= SUSPICIOUS_EXPECTED_VALUE && (!STRICT_CHECK_ON || passesStrict(t, t.odds));
    }))
    .then((r) => { if (r && (r.restored || r.kept)) console.log(`Doplnené po výkope: vrátené do štatistík ${r.restored}, ostáva v sledovaných ${r.kept}`); })
    .catch((err) => console.error("Návrat tipov doplnených po výkope zlyhal:", err))
    // 6. 11. 2026 (Michal): kontrola 60 / 40 len zapisuje – tipy vyradené len kvôli nej, ktoré prejdú 70 / 30, raz vráti do štatistík.
    .then(() => STRICT_CHECK_ON ? null : returnStrictFailedOnce((t) => {
      if (typeof t.probability !== "number" || typeof t.odds !== "number") return false;
      const ev = (t.probability / 100) * t.odds;
      if (t.sameTypeMoved || t.oldFoulsMoved || t.lateMoved) return false;
      return t.probability >= MIN_PROBABILITY && t.probability <= MAX_PROBABILITY && t.odds >= MIN_ODDS - 1e-9
        && ev >= MIN_EXPECTED_VALUE && ev <= SUSPICIOUS_EXPECTED_VALUE;
    }, (market) => { const c = marketCategory(market); return c ? tipType(c) : null; }))
    .then((r) => { if (r && (r.returned || r.kept)) console.log(`Kontrola 60 / 40 vypnutá: vrátené do štatistík ${r.returned}, ostáva v sledovaných ${r.kept}`); })
    .catch((err) => console.error("Návrat tipov vyradených 60 / 40 zlyhal:", err))
    // 6. 11. 2026 18:23 (Michal): 60 / 40 znova zapnutá – vrátené tipy raz presunie späť do sledovaných.
    .then(() => STRICT_CHECK_ON ? moveStrictFailedBackOnce() : 0)
    .then((n) => { if (n) console.log(`Kontrola 60 / 40 zapnutá: presunuté do sledovaných ${n}`); })
    .catch((err) => console.error("Presun tipov neprešlých 60 / 40 zlyhal:", err))
    // 8. 11. 2026 (Michal): najviac 1 tip z typu na zápas – ďalšie tipy toho istého typu raz presunie do sledovaných.
    .then(() => moveSameTypeOnce((market) => { const c = marketCategory(market); return c ? tipType(c) : null; }))
    .then((n) => { if (n) console.log(`1 tip z typu: presunuté do sledovaných ${n}`); })
    .catch((err) => console.error("Presun tipov rovnakého typu zlyhal:", err))
    // 23. 11. 2026 (Michal): znova pre zápasy od 20. 11. – zo zápasu a druhu ostane klientom tip s najväčšou dôverou.
    .then(() => moveSameTypeOnce((market) => { const c = marketCategory(market); return c ? tipType(c) : null; }, SAME_TYPE_KEY_1123, "2026-11-20"))
    .then((n) => { if (n) console.log(`1 tip z druhu (od 20. 11.): presunuté do sledovaných ${n}`); })
    .then(() => h2hBookLineFixOnce())
    .then((n) => { if (n) console.log(`Vzájomné zápasy (tipy z tabuľky od 20. 11.): presunuté do sledovaných ${n}`); })
    .catch((err) => console.error("Presun tipov rovnakého druhu (od 20. 11.) zlyhal:", err))
    // 8. 11. 2026 (Michal): staré tipy na fauly raz presunie do sledovaných (fauly majú nové hranice podľa zápasu).
    .then(() => retroApplyRules1121Once())
    .then((n) => { if (n) console.log(`Pravidlá z 21. 11. spätne: presunuté do sledovaných ${n}`); })
    .catch((err) => console.error("Spätné pravidlá z 21. 11. zlyhali:", err))
    .then(() => deleteFoulWatchOnce())
    .then(() => deleteAllFoulWatchOnce())
    .then(() => deleteConferenceTipsOnce())
    .then((n) => { if (n) console.log(`Sledované fauly zmazané: ${n}`); })
    .catch((err) => console.error("Zmazanie sledovaných faulov zlyhalo:", err))
    // 22. 11. 2026: handicap gólov a rohov sú rôzne druhy – omylom presunuté tipy späť klientom
    .then(() => restoreHcpTypeOnce((market) => { const c = marketCategory(market); return c ? tipType(c) : null; }))
    .then((n) => { if (n) console.log(`Handicap – vrátené klientom: ${n}`); })
    .catch((err) => console.error("Vrátenie handicapov zlyhalo:", err))
    .then(() => deleteWatch1122Once())
    .then((n) => { if (n) console.log(`Sledované karty v polčasoch a strely zmazané: ${n}`); })
    .catch((err) => console.error("Zmazanie sledovaných kariet v polčasoch a striel zlyhalo:", err))
    .then(() => deleteAutoFoulPossOnce())
    .then((n) => { if (n) console.log(`Automatické tipy na fauly / držanie lopty zmazané: ${n}`); })
    .catch((err) => console.error("Zmazanie automatických faulov zlyhalo:", err))
    // 24. 11. 2026 (Michal): uložené tipy na fauly v Lige majstrov raz do sledovaných.
    .then(() => moveLmFoulsToWatchOnce())
    .then((n) => { if (n) console.log(`Fauly v Lige majstrov presunuté do sledovaných: ${n}`); })
    .catch((err) => console.error("Presun faulov v Lige majstrov zlyhal:", err))
    // 24. 11. 2026 19:35 (Michal): dnešné tipy na fauly v LM (uložené klientom) späť klientom.
    .then(() => restoreDeletedFouls1128Once())
    .then((n) => { if (n) console.log(`Zmazané fauly 28. 11. vrátené: ${n}`); })
    .catch((err) => console.error("Obnova faulov 28. 11. zlyhala:", err))
    // 30. 11. 2026 (Michal): fauly Lecce – Atalanta späť klientom (raz).
    .then(() => moveLecceFoulsToClients1130Once())
    .then((n) => { if (n) console.log(`Fauly Lecce – Atalanta vrátené klientom: ${n}`); })
    .catch((err) => console.error("Presun faulov Lecce – Atalanta zlyhal:", err))
    .then(() => restoreLineupMoved1130Once())
    .then((n) => { if (n) console.log(`Tipy presunuté zostavami vrátené klientom: ${n}`); })
    .catch((err) => console.error("Vrátenie tipov presunutých zostavami zlyhalo:", err))
    .then(() => restoreLmFoulsOnce())
    .then((n) => { if (n) console.log(`Fauly v Lige majstrov vrátené klientom: ${n}`); })
    .catch((err) => console.error("Vrátenie faulov v Lige majstrov zlyhalo:", err))
    // 9. 12. 2026 (Michal): všetky tipy na fauly z LM a EL raz do sledovaných (po restoreLmFoulsOnce, aby ich nevrátil).
    .then(() => moveCupFoulsToWatchOnce())
    .then((n) => { if (n) console.log(`Fauly z Ligy majstrov a Európskej ligy presunuté do sledovaných: ${n}`); })
    .catch((err) => console.error("Presun faulov z LM a EL zlyhal:", err))
    // 14. 12. 2026 22:25 (Michal): zmazať tipy doplnené po výkope, ktoré dnes skúšal pridať (záloha tipradar_backup_late_1214).
    .then(() => deleteLateAdds1214Once())
    .then((n) => { if (n) console.log(`Zmazané tipy doplnené po výkope zo 14. 12.: ${n}`); })
    .catch((err) => console.error("Mazanie tipov doplnených 14. 12. zlyhalo:", err))
    .then(() => restoreTodayLate1214Once())
    .then((n) => { if (n) console.log(`Vrátené tipy zo zápasov 14. 12. (Hull – Tottenham): ${n}`); })
    .catch((err) => console.error("Vrátenie tipov zo 14. 12. zlyhalo:", err))
    .then(() => moveFoulPossWatchOnce())
    .then((n) => { if (n) console.log(`Fauly / držanie lopty: presunuté do sledovaných ${n}`); })
    .catch((err) => console.error("Presun faulov a držania lopty zlyhal:", err))
    .then(() => moveOldFoulTipsOnce())
    .then((n) => { if (n) console.log(`Staré tipy na fauly: presunuté do sledovaných ${n}`); })
    .catch((err) => console.error("Presun starých tipov na fauly zlyhal:", err))
    // 19. 11. 2026 (Michal): omylom zmazané sledované tipy (13) raz nahrá späť do sledovaných.
    .then(() => restoreDeletedWatchOnce())
    .then((n) => { if (n) console.log(`Zmazané sledované tipy nahraté späť: ${n}`); })
    .catch((err) => console.error("Návrat zmazaných sledovaných tipov zlyhal:", err))
    // 12. 11. 2026 (Michal, skúška): pásmo 65 – 80 % – sledované tipy 65 – 69 %, ktoré prejdú aj 60 / 40, raz vráti do štatistík.
    // Pri BAND_65_TRIAL = false ich (aj nové tipy 65 – 69 %) presunie späť do sledovaných.
    .then(() => syncBand65Trial(BAND_65_TRIAL, (t) => {
      if (typeof t.probability !== "number" || typeof t.odds !== "number" || typeof t.strictProbability !== "number") return false;
      // Staré fauly (pred novými hranicami 8. – 9. 11. 2026) sa nevracajú.
      if (/faul/i.test(t.market) && String(t.matchDate) < "2026-11-09") return false;
      const ev = (t.probability / 100) * t.odds;
      return t.probability >= MIN_PROBABILITY && t.probability <= MAX_PROBABILITY && t.odds >= MIN_ODDS - 1e-9
        && ev >= MIN_EXPECTED_VALUE && ev <= SUSPICIOUS_EXPECTED_VALUE && passesStrict(t, t.odds);
    }, (market) => { const c = marketCategory(market); return c ? tipType(c) : null; }))
    .then((r) => { if (r.returned || r.kept || r.movedBack) console.log(`Pásmo 65 – 69 %: vrátené do štatistík ${r.returned}, ostáva v sledovaných ${r.kept}, späť do sledovaných ${r.movedBack}`); })
    .catch((err) => console.error("Skúška pásma 65 – 80 % zlyhala:", err));
});
