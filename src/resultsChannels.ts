import axios from "axios";
import { getMeta, setMeta } from "./metaStore";

/**
 * 2. 1. 2027 (Michal): nové Telegram kanály s výsledkami – TipRadar (po slovensky) a TIPRION (po anglicky).
 * Na začiatok idú výsledky za rok 2026 po mesiacoch (až keď Michal na app.tipradar.eu/kanaly klikne na Spustiť),
 * potom každé ráno od 9:00 jedna správa za predošlý deň. Len tipy, ktoré sa rátajú do štatistík na webe.
 * Nahrádza starý kanál výsledkov z 6. 12. 2026 (TELEGRAM_CHAT_ID_VYSLEDKY).
 */
export type ChannelKey = "tipradar" | "tiprion";
export interface ResultItem {
  day: string; // YYYY-MM-DD v slovenskom čase
  kick: number;
  match: string;
  bet: string;
  odds: number | null;
  score: string | null;
  status: "pending" | "won" | "lost" | "void";
  lateAdd?: boolean;
}
interface SentDay { id: number; text: string }
interface ChannelState {
  chatId: string;
  title: string;
  url: string | null;
  on: boolean;
  /** Správy za rok 2026 – pripravené pri spustení, aby sa po prerušení pokračovalo presne tam, kde sa prestalo. */
  history: string[] | null;
  historySent: number;
  days: Record<string, SentDay>;
  /** Správy s obrázkami roka 2026 (TIPRION). */
  album?: number[];
  error: string | null;
}
export interface ChannelSource {
  token: () => string | undefined;
  items: () => Promise<ResultItem[]>;
  /** ID kanála, do ktorého Michal naposledy pridal bota – súkromný kanál nemá adresu. */
  detect: () => Promise<string | null>;
}

export const DAILY_FROM = "2027-01-01";
const MAX_LEN = 3800; // Telegram dovolí 4096 znakov
const SEND_HOUR = 9;
const STUCK_DAYS = 3; // deň s nevyhodnoteným tipom po 3 dňoch odíde aj bez neho
const PAUSE_MS = process.env.RESULTS_CHANNEL_PAUSE_MS ? Number(process.env.RESULTS_CHANNEL_PAUSE_MS) : 3000;
const TG_API = process.env.TELEGRAM_API_BASE || "https://api.telegram.org";

// ---------- Texty ----------
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const icon = (s: ResultItem["status"]) => (s === "won" ? "✅" : s === "lost" ? "❌" : "↩️");
const MONTHS: Record<ChannelKey, string[]> = {
  tipradar: ["Január", "Február", "Marec", "Apríl", "Máj", "Jún", "Júl", "August", "September", "Október", "November", "December"],
  tiprion: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const num = (key: ChannelKey, n: number) => (key === "tipradar" ? n.toFixed(2).replace(".", ",") : n.toFixed(2));
const units = (key: ChannelKey, n: number) => `${n > 0.004 ? "+" : n < -0.004 ? "−" : ""}${num(key, Math.abs(n))}${key === "tipradar" ? " j." : "u"}`;
function dayLabel(key: ChannelKey, day: string, year: boolean): string {
  const [y, m, d] = day.split("-").map(Number);
  return key === "tipradar" ? `${d}. ${m}.${year ? ` ${y}` : ""}` : `${d} ${MONTHS.tiprion[m - 1].slice(0, 3)}${year ? ` ${y}` : ""}`;
}
export function tally(items: ResultItem[]) {
  const won = items.filter((t) => t.status === "won"), lost = items.filter((t) => t.status === "lost").length;
  const profit = won.reduce((s, t) => s + (t.odds ? t.odds - 1 : 0), 0) - lost;
  return { won: won.length, lost, void: items.filter((t) => t.status === "void").length, profit };
}
function tallyLine(key: ChannelKey, items: ResultItem[]): string {
  const t = tally(items);
  return `✅ ${t.won} · ❌ ${t.lost}${t.void ? ` · ↩️ ${t.void}` : ""} · <b>${units(key, t.profit)}</b>`;
}
const settled = (items: ResultItem[]) => items.filter((t) => t.status !== "pending");
const byKick = (a: ResultItem, b: ResultItem) => a.day.localeCompare(b.day) || a.kick - b.kick;

/** Výsledky za predošlý rok: úvodná správa a potom mesiace (dlhý mesiac na viac správ). */
export function historyMessages(key: ChannelKey, all: ResultItem[]): string[] {
  const sk = key === "tipradar";
  const items = settled(all).filter((t) => t.day < DAILY_FROM).sort(byKick);
  if (!items.length) return [];
  const range = `${dayLabel(key, items[0].day, false)} – ${dayLabel(key, items[items.length - 1].day, true)}`;
  const out = [
    sk
      ? `📊 <b>TipRadar · výsledky za rok 2026</b>\n${range}\n\n${tallyLine(key, items)}\n\nRátame 1 jednotku (j.) na každý tip: výhra pridá kurz mínus 1, prehra uberie 1. ✅ výhra, ❌ prehra, ↩️ vrátený vklad. Sú to tipy zo štatistík na tipradar.eu.\n\nOd 1. 1. 2027 tu každé ráno nájdete výsledky z predošlého dňa.\n\n<i>18+ · Hrajte zodpovedne. Minulé výsledky nie sú zárukou zisku.</i>`
      : `📊 <b>TIPRION · 2026 results</b>\n${range}\n\n${tallyLine(key, items)}\n\nEvery tip counts as 1 unit (u): a win adds the odds minus 1, a loss takes 1. ✅ won, ❌ lost, ↩️ stake returned. These are the tips counted in the record on tiprion.com.\n\nFrom 1 January 2027, the previous day's results are posted here every morning.\n\n<i>18+ · Bet responsibly. Past results do not guarantee profit.</i>`,
  ];
  for (const month of [...new Set(items.map((t) => t.day.slice(0, 7)))]) {
    const list = items.filter((t) => t.day.startsWith(month));
    const [y, m] = month.split("-").map(Number);
    const title = `📅 <b>${MONTHS[key][m - 1]} ${y}</b>`;
    const rowOf = (t: ResultItem) => `${icon(t.status)} ${esc(t.match)} · ${esc(t.bet)}${t.odds ? ` · ${num(key, t.odds)}` : ""}\n`;
    // Dlhý mesiac sa delí na zhruba rovnaké časti, najradšej medzi dňami.
    const total = list.reduce((n, t) => n + rowOf(t).length, 0) + new Set(list.map((t) => t.day)).size * 18;
    const part = total / Math.ceil(total / (MAX_LEN - 400));
    let text = `${title}\n${tallyLine(key, list)}\n`;
    let day = "";
    for (const t of list) {
      const row = rowOf(t);
      const head = `\n<b>${dayLabel(key, t.day, false)}</b>\n`;
      if (text.length + row.length + head.length > MAX_LEN || (t.day !== day && text.length >= part)) {
        out.push(text.trim());
        text = `${title} · ${sk ? "pokračovanie" : "continued"}\n`;
        day = "";
      }
      if (t.day !== day) { text += head; day = t.day; }
      text += row;
    }
    out.push(text.trim());
  }
  return out;
}

/** Súčty po dňoch roka 2026 – z nich stránka /kanaly nakreslí obrázky. */
export function yearDays(all: ResultItem[]) {
  const items = settled(all).filter((t) => t.day < DAILY_FROM);
  return [...new Set(items.map((t) => t.day))].sort().map((day) => {
    const list = items.filter((t) => t.day === day);
    return { day, n: list.length, odds: list.reduce((s, t) => s + (t.odds ?? 0), 0), ...tally(list) };
  });
}
/** Krátky text pod obrázkami roka 2026 (TIPRION, po anglicky). */
export function yearCaption(all: ResultItem[]): string {
  const items = settled(all).filter((t) => t.day < DAILY_FROM).sort(byKick), t = tally(items);
  const months = [...new Set(items.map((x) => x.day.slice(0, 7)))].map((m) => `📅 ${MONTHS.tiprion[Number(m.slice(5)) - 1]}: <b>${units("tiprion", tally(items.filter((x) => x.day.startsWith(m))).profit)}</b>`);
  return [
    "📊 <b>TIPRION · 2026 in numbers</b>",
    "",
    `✅ ${t.won} won · ❌ ${t.lost} lost${t.void ? ` · ↩️ ${t.void} void` : ""}`,
    `💰 Profit: <b>${units("tiprion", t.profit)}</b>`,
    ...months,
    "",
    "1 unit on every tip. Swipe to see the good days and the bad ones.",
    "",
    "🚀 2027 starts from zero. New results every morning.",
    "",
    "<i>18+ · Bet responsibly. Past results do not guarantee profit.</i>",
  ].join("\n");
}

/** Jedna správa za deň; `all` je potrebné na bilanciu roka k tomu dňu. */
export function dayMessage(key: ChannelKey, all: ResultItem[], day: string): string {
  const sk = key === "tipradar", year = day.slice(0, 4);
  const done = settled(all).sort(byKick);
  const list = done.filter((t) => t.day === day);
  const rows = list.map((t) => `${icon(t.status)} <b>${esc(t.match)}</b>${t.score ? ` ${t.score}` : ""}\n${esc(t.bet)}${t.odds ? ` · ${sk ? "kurz" : "odds"} ${num(key, t.odds)}` : ""}`);
  const tail = `\n\n${sk ? "Deň" : "Day"}: ${tallyLine(key, list)}\n${sk ? "Rok" : "Year"} ${year}: ${tallyLine(key, done.filter((t) => t.day.startsWith(year) && t.day <= day))}\n\n<i>18+ · ${sk ? "Hrajte zodpovedne." : "Bet responsibly."}</i>`;
  let body = "";
  for (let i = 0; i < rows.length; i++) {
    if (body.length + rows[i].length + tail.length > MAX_LEN) { body += `\n\n… ${sk ? "a ďalšie" : "and"} ${rows.length - i}${sk ? "" : " more"}`; break; }
    body += `\n\n${rows[i]}`;
  }
  return `📋 <b>${sk ? "TipRadar · výsledky" : "TIPRION · results"} ${dayLabel(key, day, true)}</b>${body}${tail}`;
}

/** Dni, ktoré majú ísť do kanála: dohrané, od 1. 1. 2027 do včera. */
export function readyDays(all: ResultItem[], today: string): string[] {
  const stuckBefore = new Date(Date.parse(today) - STUCK_DAYS * 864e5).toISOString().slice(0, 10);
  return [...new Set(settled(all).map((t) => t.day))]
    .filter((d) => d >= DAILY_FROM && d < today && (d < stuckBefore || all.every((t) => t.day !== d || t.status !== "pending")))
    .sort();
}

// ---------- Telegram ----------
async function tg(token: string | undefined, method: string, params: Record<string, unknown> | FormData = {}, timeout = 15000): Promise<any> {
  if (!token) throw new Error("Na serveri chýba token bota.");
  try { return (await axios.post(`${TG_API}/bot${token}/${method}`, params, { timeout })).data?.result; }
  catch (err: any) { throw new Error("Telegram: " + (err?.response?.data?.description || err?.code || "neodpovedá")); }
}
const message = (chatId: string, text: string) => ({ chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } });

/** „https://t.me/nazov“, „@nazov“, „nazov“, ID súkromného kanála (-100…) alebo odkaz na správu v ňom (t.me/c/123/4). */
export function parseChat(raw: string): string | null {
  const v = raw.trim();
  if (/^-100\d{5,}$/.test(v)) return v;
  const priv = /^(?:https?:\/\/)?t\.me\/c\/(\d{5,})(?:\/\d+)*\/?$/i.exec(v);
  if (priv) return "-100" + priv[1];
  const m = /^(?:https?:\/\/)?(?:t\.me|telegram\.me)\/(?:s\/)?([A-Za-z]\w{3,})\/?$/i.exec(v) || /^@?([A-Za-z]\w{3,})$/.exec(v);
  return m ? "@" + m[1] : null;
}

// ---------- Stav a posielanie ----------
const sources: Partial<Record<ChannelKey, ChannelSource>> = {};
export function registerChannel(key: ChannelKey, source: ChannelSource): void { sources[key] = source; }
const source = (key: ChannelKey): ChannelSource => { const s = sources[key]; if (!s) throw new Error("Neznámy kanál."); return s; };
export const isChannelKey = (k: string): k is ChannelKey => k === "tipradar" || k === "tiprion";
const metaKey = (key: ChannelKey) => `resultsChannel:${key}`;
async function load(key: ChannelKey): Promise<ChannelState | null> {
  const raw = await getMeta(metaKey(key));
  return raw ? (JSON.parse(raw) as ChannelState) : null;
}
const save = (key: ChannelKey, s: ChannelState) => setMeta(metaKey(key), JSON.stringify(s));
const busy = new Set<ChannelKey>();
/** Jeden zápis naraz na kanál, aby sa správy neposlali dvakrát. */
async function exclusive<T>(key: ChannelKey, fn: () => Promise<T>): Promise<T> {
  if (busy.has(key)) throw new Error("Do kanála sa práve posiela, skús to o chvíľu.");
  busy.add(key);
  try { return await fn(); } finally { busy.delete(key); }
}

export async function connectChannel(key: ChannelKey, raw: string): Promise<void> {
  const token = source(key).token();
  const me = await tg(token, "getMe");
  const chat = raw.trim() ? parseChat(raw) : await source(key).detect();
  if (!chat) throw new Error(raw.trim()
    ? "Pozývací odkaz nefunguje. Nechaj políčko prázdne, alebo vlož odkaz na ľubovoľnú správu z kanála (v Telegrame: Kopírovať odkaz)."
    : `Kanál som nenašiel. Odober bota @${me.username} z kanála, pridaj ho znova ako správcu a klikni ešte raz. Alebo vlož odkaz na ľubovoľnú správu z kanála.`);
  const help = `Pridaj bota @${me.username} do kanála ako správcu s právom uverejňovať správy a skús znova.`;
  let info: any, member: any;
  try {
    info = await tg(token, "getChat", { chat_id: chat });
    member = await tg(token, "getChatMember", { chat_id: info.id, user_id: me.id });
  } catch (err: any) { throw new Error(`Bot kanál nevidí. ${help} (${err.message})`); }
  if (info.type !== "channel") throw new Error("Toto nie je kanál. V Telegrame zvoľ Nový kanál, nie skupinu.");
  if (member?.status !== "administrator" || !member.can_post_messages) throw new Error(`Bot nemá právo písať do kanála. ${help}`);
  await exclusive(key, async () => {
    const old = await load(key);
    const now = { chatId: String(info.id), title: String(info.title ?? ""), url: info.username ? `https://t.me/${info.username}` : null };
    // Ten istý kanál znova = len obnovený názov; iný kanál začína od nuly a čaká na Spustiť.
    await save(key, old && old.chatId === now.chatId ? { ...old, ...now, error: null } : { ...now, on: false, history: null, historySent: 0, days: {}, error: null });
  });
}

export async function setChannelOn(key: ChannelKey, on: boolean): Promise<void> {
  await exclusive(key, async () => {
    const s = await load(key);
    if (!s) throw new Error("Kanál ešte nie je pripojený.");
    if (on && key === "tiprion" && !s.album?.length) throw new Error("Najprv pošli rok 2026 v obrázkoch.");
    if (on && !s.history) { s.history = historyMessages(key, await source(key).items()); s.historySent = 0; }
    await save(key, { ...s, on, error: null });
  });
}

/**
 * 2. 1. 2027 (Michal: „dlhý zoznam sa mi nepáči, sprav to v obrázkoch“): rok 2026 ako album obrázkov s krátkym textom.
 * Zapne kanál; predošlý album a denné správy zmaže, aby sa dni poslali znova až pod album.
 */
export async function sendYearAlbum(key: ChannelKey, images: string[]): Promise<void> {
  const files = images.map((i) => /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(i)?.[1]);
  if (key !== "tiprion" || files.length < 2 || files.length > 10 || files.some((f) => !f)) throw new Error("Obrázky sa nepodarilo pripraviť, obnov stránku a skús znova.");
  await exclusive(key, async () => {
    const s = await load(key);
    if (!s) throw new Error("Kanál ešte nie je pripojený.");
    const caption = yearCaption(await source(key).items());
    const fd = new FormData();
    fd.append("chat_id", s.chatId);
    fd.append("media", JSON.stringify(files.map((_, i) => ({ type: "photo", media: `attach://p${i}`, ...(i ? {} : { caption, parse_mode: "HTML" }) }))));
    files.forEach((f, i) => fd.append(`p${i}`, new Blob([Buffer.from(f!, "base64")], { type: "image/jpeg" }), `tiprion-2026-${i + 1}.jpg`));
    const sent: any[] = (await tg(source(key).token(), "sendMediaGroup", fd, 60000)) ?? [];
    const old = [...(s.album ?? []), ...Object.values(s.days).map((d) => d.id)];
    await save(key, { ...s, on: true, history: [caption], historySent: 1, album: sent.map((m) => m.message_id), days: {}, error: null });
    for (const id of old) await tg(source(key).token(), "deleteMessage", { chat_id: s.chatId, message_id: id }).catch(() => {});
  });
}

/** Pošle, čo v kanáli chýba: najprv rok 2026, potom dohrané dni. Posledné 3 dni opraví, ak sa výsledok zmenil. */
export async function syncChannel(key: ChannelKey, now = new Date()): Promise<void> {
  if (!sources[key] || busy.has(key)) return;
  await exclusive(key, async () => {
    const s = await load(key);
    if (!s?.on) return;
    const { token, items } = source(key);
    try {
      const history = s.history ?? [];
      while (s.historySent < history.length) {
        await tg(token(), "sendMessage", message(s.chatId, history[s.historySent]));
        s.historySent++;
        await save(key, s);
        await new Promise((r) => setTimeout(r, PAUSE_MS));
      }
      const sk = (o: Intl.DateTimeFormatOptions, loc: string) => new Intl.DateTimeFormat(loc, { timeZone: "Europe/Bratislava", ...o }).format(now);
      const today = sk({ year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA");
      const yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
      const early = Number(sk({ hour: "2-digit", hourCycle: "h23" }, "en-GB")) < SEND_HOUR;
      const all = await items();
      const fixFrom = new Date(Date.parse(today) - 3 * 864e5).toISOString().slice(0, 10);
      for (const day of readyDays(all, today)) {
        const sent = s.days[day];
        if (sent && day < fixFrom) continue;
        if (!sent && day === yesterday && early) continue;
        const text = dayMessage(key, all, day);
        if (sent?.text === text) continue;
        if (sent) await tg(token(), "editMessageText", { ...message(s.chatId, text), message_id: sent.id });
        const id = sent ? sent.id : Number((await tg(token(), "sendMessage", message(s.chatId, text)))?.message_id);
        s.days[day] = { id, text };
        for (const d of Object.keys(s.days)) if (d < fixFrom) s.days[d].text = ""; // staré texty netreba
        await save(key, s);
        await new Promise((r) => setTimeout(r, PAUSE_MS));
      }
      if (s.error) { s.error = null; await save(key, s); }
    } catch (err: any) {
      console.error(`Kanál výsledkov ${key}:`, err?.message ?? err);
      s.error = String(err?.message ?? err);
      await save(key, s);
    }
  });
}
export async function syncResultsChannels(): Promise<void> {
  for (const key of Object.keys(sources) as ChannelKey[]) await syncChannel(key).catch((err) => console.error(`Kanál výsledkov ${key}:`, err?.message ?? err));
}

/** Stav a náhľad pre stránku /kanaly. */
export async function channelView(key: ChannelKey) {
  const s = await load(key), all = await source(key).items();
  const bot = await tg(source(key).token(), "getMe").then((m) => m.username as string).catch(() => null);
  const days = [...new Set(settled(all).map((t) => t.day))].filter((d) => d >= DAILY_FROM).sort();
  const last = days[days.length - 1];
  const history = s?.history ?? historyMessages(key, all);
  return {
    key, bot, sending: busy.has(key),
    chat: s ? { title: s.title, url: s.url } : null,
    on: !!s?.on, error: s?.error ?? null,
    historySent: s?.historySent ?? 0, history: key === "tiprion" ? [] : history,
    album: key === "tiprion" ? { sent: !!s?.album?.length, caption: yearCaption(all), days: yearDays(all) } : null,
    daysSent: s ? Object.keys(s.days).length : 0,
    lastDay: last ? dayMessage(key, all, last) : null,
    lateAdds: settled(all).filter((t) => t.lateAdd).length,
  };
}
