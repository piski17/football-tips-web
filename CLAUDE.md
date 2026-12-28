# football-tips-web – návod pre Claude Code

Jeden Node.js server (Express + TypeScript) pre Michalove futbalové projekty:

- **TipRadar** (https://tipradar.eu): štatistická analýza zápasov (Poissonov gólový model, forma, vzájomné zápasy) a verejné výsledky tipov.
- **TIPRION** (https://tiprion.com): prémiová, anglicky písaná značka s vlastnými tipmi, Telegram kanálmi a appkou (`scripts/tipy-app`).
- **TipRex**: virtuálna banka a tipy pre Michala.

**Majiteľ:** Michal (GitHub `piski17`). Komunikuj **po slovensky**, stručne a ľudsky. Commity píš po slovensky v štýle repozitára, napr. `TIPRION: … – Michal 27. 12.`

## Štruktúra

| Cesta | Čo to je |
|---|---|
| `src/server.ts` | Express server a všetky API endpointy. Podľa hosta (`LANDING_HOSTS`, `TIPRION_HOSTS`, `TIPREX_HOSTS`) servuje správnu stránku. |
| `src/predictor.ts`, `newModel.ts`, `tiprionV2.ts`, `blendStore.ts`… | Modely a výber tipov |
| `src/tipEvaluator.ts`, `tipsStore.ts`, `statsStore.ts`… | Vyhodnocovanie a ukladanie tipov (Upstash Redis) |
| `src/apiClient.ts` | Volania API-Football (Pro plán) |
| `src/telegram.ts`, `mailer.ts`, `payments.ts`… | Telegram boti, e-maily (Resend), platby |
| `public/` | Frontend appky (čisté HTML/CSS/JS, bez build kroku): index, história, bank (TipRex), obrázky pre Instagram… |
| `landing/` | Web tipradar.eu (dizajn „Šampanské ihrisko“, Michal ho schválil) |
| `landing-tiprion/` | Web tiprion.com (čierno-zlatý, erb `logo-crest.png`) |
| `landing-tiprex/` | Web TipRex |
| `scripts/tipy-app/` | PWA appka TIPRION |

## Build a nasadenie

- Build: `npm install && npm run build` (tsc do `dist/`), spustenie: `npm start`.
- Server beží na **Render.com** (nastavenie v README, časť 2). Domény tipradar.eu a tiprion.com sú na Webglobe.
- **Všetky kľúče a tokeny sú iba premenné prostredia na Renderi** (`API_FOOTBALL_KEY`, `UPSTASH_*`, `TELEGRAM_*`, `RESEND_API_KEY`, `PAY_*`…). Nikdy ich nedávaj do repozitára, kódu ani správ.

## Pravidlá (Michalove rozhodnutia)

- **Model a spôsob hodnotenia nemeň, kým o to Michal výslovne nepožiada** („celý model nechaj“).
- Keď sa niečo prestane tipovať alebo zobrazovať, **staré tipy ostávajú v databáze**. Iba sa skryjú zo zoznamov a štatistík. Výsledky sú verejné a transparentné, nič sa nemaže potichu.
- Obsah o stávkovaní: **18+**, poznámka o zodpovednom hraní, **žiadne garancie zisku**. Neplatená reklama.
- Do repozitára nedávaj kontakty klientov ani súkromné údaje.
- Keď Michal schváli návrh webu, aplikuj **celý** vzhľad návrhu, nie iba jeho časti.

## Súvisiace repozitáre

- `piski17/plesalabs`: web Tvorio a appky (Fitio, Flipzy)
- `piski17/quizzy`: hra Quizzy
