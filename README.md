<div align="center">

<a href="https://kripto-asistan.fyajan.com/en"><img src="docs/readme/baslik.svg" width="100%" alt="Kripto Asistan: «You save; it keeps watch.» Five price lines start at one point and drift apart; below them a scrolling yellow strip of features: price alerts, urgent news, morning brief, plan reminders, savings summary, strategy test, four languages"></a>

<a href="https://kripto-asistan.fyajan.com/en"><img src="docs/readme/dugme-site.svg" height="44" alt="Live site"></a>
<a href="https://t.me/fy_kripto_asistan_bot"><img src="docs/readme/dugme-telegram.svg" height="44" alt="Open in Telegram"></a>
<a href="https://kripto-asistan.fyajan.com/en#test"><img src="docs/readme/dugme-test.svg" height="44" alt="Strategy test desk"></a>
<a href="#run-your-own-copy"><img src="docs/readme/dugme-kur.svg" height="44" alt="Run your own copy"></a>

<a href="https://kripto-asistan.fyajan.com/health"><img src="https://kripto-asistan.fyajan.com/badge.svg" height="28" alt="Live status of the shared bot: when it last checked prices and how many coins it watches"></a>

🌐 **[kripto-asistan.fyajan.com](https://kripto-asistan.fyajan.com/en)** · the site and the bot speak [English](https://kripto-asistan.fyajan.com/en) · [Deutsch](https://kripto-asistan.fyajan.com/de) · [Türkçe](https://kripto-asistan.fyajan.com/tr) · [فارسی](https://kripto-asistan.fyajan.com/fa)

</div>

A small Telegram watchdog for people who save in Bitcoin. It watches the price, the news and your own plan, and tells
you when something matters. **It never gives buy/sell advice and makes no price predictions.**

The shared bot is open to everyone: press «Start» in Telegram and that is it. No account, email or password. All it
stores is your chat id and the purchases you type; `/forget` deletes everything.

<p align="center">
<a href="#what-it-does"><img src="docs/readme/kart-fiyat.svg" width="49%" alt="Price alerts: five coins over 1 hour, 24 hours and 7 days; tells you when a threshold is hit"></a>
<a href="#what-it-does"><img src="docs/readme/kart-haber.svg" width="49%" alt="Urgent news: ten outlets and Binance announcements; hacks, bankruptcies and bans within fifteen minutes"></a>
<a href="#what-it-does"><img src="docs/readme/kart-ozet.svg" width="49%" alt="Morning brief: prices, the market and five headlines every morning"></a>
<a href="#what-it-does"><img src="docs/readme/kart-plan.svg" width="49%" alt="Plan reminders: your buy day, the day a holding period ends and the yearly statement"></a>
<a href="#what-it-does"><img src="docs/readme/kart-birikim.svg" width="49%" alt="Savings summary: invested, average cost and current value from the purchases you log with /buy"></a>
<a href="#strategy-test-desk"><img src="docs/readme/kart-test.svg" width="49%" alt="Strategy test desk: try a rule on past prices and compare it with buy and hold"></a>
</p>

<p align="center">
<a href="#what-it-does-not-do"><img src="docs/readme/ne-yapmaz.svg" width="100%" alt="What it does not do: no exchange login (you type your purchases), no passwords (no API keys or seed words either), no buy/sell calls (information, not advice)"></a>
</p>

**Contents:** [Example messages](#example-messages) · [Who it is for](#who-it-is-for) · [What it does](#what-it-does) ·
[What it does not do](#what-it-does-not-do) · [Commands](#commands) · [Run your own copy](#run-your-own-copy) ·
[Shared mode](#shared-mode-optional) · [Live dashboard](#live-dashboard) · [Strategy test desk](#strategy-test-desk) ·
[Settings](#settings) · [Where your data goes](#where-your-data-goes) · [How it works](#how-it-works) ·
[Development](#development) · [License](#license)

| | |
| --- | --- |
| **What** | One Cloudflare Worker and one Telegram bot |
| **For** | Someone new to crypto who buys Bitcoin regularly and holds it for years |
| **Cost** | The free Cloudflare plan is enough; AI summaries are optional and paid |
| **Live site** | [kripto-asistan.fyajan.com](https://kripto-asistan.fyajan.com/en) (four languages; one page: markets, news, strategy test, bot) |
| **Try it now** | [@fy_kripto_asistan_bot](https://t.me/fy_kripto_asistan_bot) (shared mode, up to 40 users) |
| **Your own copy** | Six steps from a phone browser, no computer needed |
| **Languages** | English, German, Turkish and Persian (bot and site) |
| **License** | MIT |

## Example messages

<p align="center"><img src="docs/readme/sohbet.svg" width="100%" alt="Example chat. When the price moves, the bot reports the 24-hour fall and the bitcoin price and adds that a regular-buying plan needs no action. Two days before your buy day it reminds you to transfer money in time. You type /buy 50 and it confirms the date, the amount, the coins bought and when the holding period ends. When a holding period ends it tells you which purchase completed it."></p>

The assistant looks every fifteen minutes. It sends a short brief each morning; during the day it only writes when a
price threshold is crossed, urgent news breaks or a date in your plan arrives. Each run sends at most one message per
person; `/brief off` stops the morning brief.

## Who it is for

- **A good fit:** someone who buys Bitcoin or another large coin with a fixed amount every month, plans to hold for
  years and does not want to watch the price every day.
- **Not a fit:** traders, or anyone looking for signals or price predictions. This tool deliberately does none of that.

## What it does

- **Price alerts:** watches five large coins: Bitcoin (BTC), Ethereum (ETH), Solana (SOL), XRP and BNB. If one moves
  more than your threshold in 1 hour, 24 hours or 7 days, it tells you; coins that move together arrive in one message.
- **Market-wide alerts:** when the total market value swings sharply or USDT/USDC drifts from 1 dollar. `/market` shows
  the change in total value, Bitcoin's share, the fear and greed index and the biggest movers in the top 100.
- **Urgent news:** reads ten publications in four languages and Binance's listing and delisting announcements. Hacks,
  bankruptcies, halted withdrawals, bans and delistings go out within fifteen minutes (at most six a day).
- **Morning brief:** prices, the state of the market and five top headlines, most important first.
- **Plan reminders:** your regular buy day, the day a purchase completes its holding period, a statement nudge each new year.
- **Savings summary:** total invested, average cost and current value, from the purchases you log by hand.
- **Strategy test desk:** tries a trading rule or a regular savings plan on past prices on the dashboard, compares it with
  buy and hold and explains the result in plain words. [Details below](#strategy-test-desk).
- **Explanations (optional):** with an AI key it summarises news in plain language and answers your questions. Everything
  else works for free without one.

## What it does not do

- It does not connect to any exchange and never asks for a password, API key or seed phrase. You type your purchases.
- It never says «buy now» or «sell now». Everything it shows is for information only; it is not investment or tax advice.
- It does not know tax rules: the holding period is only a counter you configure (`HOLDING_PERIOD_YEARS`). Rules differ
  by country and change; check the current rules before you sell.

## Commands

| Command | What it does |
| --- | --- |
| `/status` | Prices of the watched coins and your savings summary per coin |
| `/buy 50` | Logs a purchase of 50 today |
| `/buy 50 2026-12-01` | A past purchase (the price is looked up for that day) |
| `/buy 50 2026-12-01 85000` | You give the price yourself |
| `/buy 50 eth` | Another coin: add `btc`, `eth`, `sol`, `xrp` or `bnb` (Bitcoin if left out) |
| `/buys` | Your purchases and holding periods |
| `/delete 2` | Deletes purchase no. 2 |
| `/plan 3` | Your regular buy day is the 3rd; `/plan off` turns it off |
| `/news` | Latest news |
| `/market` | The whole market and the biggest movers |
| `/brief` | The daily brief now; `/brief off` stops the morning brief, `/brief on` restarts it |
| `/test` | The address of the dashboard's strategy test |
| `/ask …` | A plain-language explanation (needs an AI key; off in shared mode) |
| `/forget` | Deletes all your records and stops notifications (shared mode only) |
| `/lang de` | Changes the language: `en`, `de`, `tr`, `fa` |
| `/help` | The command list |

German and Turkish commands work too: `/kauf`, `/kaeufe`, `/loeschen`, `/nachrichten`, `/markt`, `/ueberblick`, `/frage`,
`/vergessen`, `/sprache`, `/hilfe`; `/durum`, `/alim`, `/alimlar`, `/sil`, `/haber`, `/piyasa`, `/ozet`, `/sor`, `/unut`,
`/dil`, `/yardim`. A plain message that is not a command is treated like `/ask`.

**Language:** in shared mode the bot uses the language Telegram reports with your first message (English, German, Turkish,
Persian); for any other language it uses the deployment's language. A language chosen with `/lang` always wins. Alerts
and reminders reach everyone in their own language. In single-user mode the `LANGUAGE` setting applies.

## Run your own copy

The default deployment serves one person: it runs in your own Cloudflare account with your own Telegram bot. The free
Cloudflare plan is enough. No computer needed; every step works in a phone browser.

1. **Create the Telegram bot.** Talk to `@BotFather` in Telegram, send `/newbot`, and pick a name and a username that
   ends in `bot`. Keep the token it gives you private.
2. **Copy the repository to your GitHub account** with the **Fork** button at the top of this page.
3. **Connect Cloudflare.** [Cloudflare dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create
   application** → **GitHub** → pick your `kripto-asistan` fork → **Save and Deploy**. Keep the project name
   `kripto-asistan` (it must match `name` in `wrangler.toml`). Storage is created automatically.
4. **Add the token.** In the new Worker: **Settings** → **Variables and Secrets** → **Add** → type **Secret**, name
   `TELEGRAM_BOT_TOKEN`, value the token from BotFather → **Deploy**.
5. **Connect Telegram.** Open `https://kripto-asistan.<account>.workers.dev/setup` in a browser (the address is shown on
   the Worker page); you should see `"ok":true`. The Worker creates a random webhook secret, stores it in KV and tells
   Telegram its address. Opening the address again renews the secret. The same step fills in the bot's Telegram profile:
   description, short description and command menu, in four languages (`"profile":{"ok":true…}` in the answer), and once
   uploads the profile picture (`src/profile-photo.js`, made from `docs/profil.png`; `"photo":"set"`). The name is set in
   BotFather; to use your own picture, set it there (`/setuserpic`) after this step.
6. **Claim it.** Send `/start` to your bot. The first chat to do so becomes the owner, and from then on the bot answers
   only that chat. So do this right after step 5.

Then log your first purchase with `/buy 50`, set your buy day with `/plan 3` and see the summary with `/status`. Alerts
arrive by themselves. Set `LANGUAGE = "en"` in `wrangler.toml` for an English bot (the default is Turkish).

**Check:** at `https://kripto-asistan.<account>.workers.dev/health`, `storage`, `telegram`, `webhookSecret` and `owner`
should all be `true`. The page never shows a secret.

Optional secrets (same place, type **Secret**): `ANTHROPIC_API_KEY` (news summaries and `/ask`; paid per use),
`COINGECKO_API_KEY` (free «demo» key, if price requests hit the rate limit), `TELEGRAM_CHAT_ID` (to fix the owner by hand).

If you prefer the command line: `npm install`, `npx wrangler login`, `npx wrangler secret put TELEGRAM_BOT_TOKEN`,
`npm run deploy`, then steps 5 and 6.

## Shared mode (optional)

The default deployment is for one person. With `PUBLIC_MODE` set to `true` and `BOT_USERNAME` set to the bot's username,
the bot serves everyone who sends `/start`, and the Worker's root address shows the live dashboard with an «Open in Telegram»
button. Both can be added as plain variables in the Cloudflare dashboard.

- Each user's purchases and buy day are kept separately under their chat id; `/forget` deletes them all.
- Price alerts and news go to everyone; reminders only to the person concerned.
- `/ask` is off in shared mode.
- `MAX_USERS` defaults to 40: the free Cloudflare plan allows at most 50 outgoing requests per run, and each notification
  is one request. More users need the paid Workers plan.
- Whoever runs the bot holds other people's data and must provide the notices their country requires (in Germany, for
  example, an Impressum and a Datenschutzerklärung); `OPERATOR_CONTACT` is shown on the page.

## Live dashboard

The site is a single page that looks and works like a crypto market dashboard. In shared mode its button opens the
bot; in single-user mode it opens this repository. This repository's live page:
[kripto-asistan.fyajan.com](https://kripto-asistan.fyajan.com/en).

- **Ticker and market overview:** a scrolling price tape, then four cards: the total market's 24-hour change, Bitcoin's
  share of the market, the Fear & Greed index on a gauge, and whether USDT and USDC hold their $1 peg.
- **Markets table:** for each watched coin its rank, price, 1-hour, 24-hour and 7-day change, market value, 24-hour
  volume and a 7-day mini chart (green when up, red when down), with a «Test» link that opens the strategy test on that
  coin. On a phone the table keeps price, 24h and the mini chart.
- **Latest news:** the newest items from the bot's news pool, urgent and watched ones marked, each with its outlet and
  age. Links go straight to the outlet.
- **Savings calculator** (`/en#save`): «what if you had saved every month?» Pick a coin, a monthly amount and a start (1 to 10
  years ago); it shows what you would have paid in, what it would be worth, the worst moment on the way and how the result
  changes with a different start. Real weekly Kraken prices, 0.5% fee and 0.1% slippage included. No prediction, no advice.
- **Strategy test** and **Telegram bot** sections below (see the next section).
- **It updates itself:** the bot measures prices and reads the news every 15 minutes; the page shows that latest reading
  and says how old it is. The page itself makes no outside requests, runs no scripts and loads no outside resources.
- **Four languages:** `/` follows the browser's language; `/en`, `/de`, `/tr`, `/fa` open that language directly. Persian
  runs right to left. «Reduce motion» stops the ticker and all other animation.

<p align="center"><img src="docs/dashboard.png" width="100%" alt="The live dashboard in English: a blue opening with the question box and the 7-day chart of five coins, a yellow price tape, the fear and greed scale, a markets table with small charts and the latest news"></p>

## Strategy test desk

The dashboard's «Strategy test» section (`/en#test`) works out what a plan or a rule would have done on past prices. It
starts with the simplest case for savers, buying BTC for the same amount every month, and asks for four things only:
coin, plan or rule, amount, period. Windows, dates, costs, exit rules and CSV upload sit under «Advanced settings». **It is not buy/sell advice; it only does the sums on past data and says nothing about the
future.**

<p align="center"><img src="docs/test-desk.png" width="100%" alt="The strategy test: four simple steps on the left (coin, plan or rule, amount, period), and on the right a two-bar summary (money invested and its value today), an «in plain words» summary and a chart"></p>

- **Rules:** moving-average crossover (SMA or EMA), RSI, Bollinger bands, MACD, buy and hold, and regular purchases (a
  fixed amount every month or week). Every window and threshold can be set.
- **Money and costs:** starting capital, fee, slippage; optional stop-loss, trailing stop and take-profit.
- **Result:** first a two-line summary with bars (the rule against buy and hold, or for regular purchases the money paid
  in against its value), then the plain-words summary and one chart. Everything else is behind «Show all details»: final value, total and yearly return, biggest fall and how long it lasted, win rate, Sharpe, Sortino,
  Calmar, Omega, profit factor, the list of trades and returns year by year, each next to buy and hold. Below that, a
  plain-words summary: what it made, how far it sank at the worst moment, what the costs took, and how many trades the
  result rests on.
- **Charts:** account value, fall from the peak, buy and sell marks on the price, and indicator lines. Hover or tap to see
  that day's values. All SVG and CSS; the page has no scripts.
- **Nearby settings:** optionally, neighbouring settings are tried too and shown in a heatmap. The period is split in
  two: the page shows how the best setting of the first half did in the second. The point is not to find «the best
  setting» but to show how misleading fitting to the past can be.
- **Holding periods:** «if you had bought on any day and waited 1 month, 3 months, 1 year» (how many starts ended up,
  the median, the worst, the best).
- **Data:** Kraken's public candles. Daily data covers about the last two years; weekly data runs from the coin's Kraken
  listing to today (Kraken returns at most 720 candles per request). A candle that has not closed yet is left out.
- **Your own data:** upload a CSV with a date and a closing price column for a stock, an index or another coin (at most
  400 KB, the last 3000 rows). The file is read in memory and stored nowhere.
- **The address is the settings:** every test has its own address (`/en?c=bitcoin&tf=w&s=ma&f=20&l=50#test`) that can be
  saved and shared. A test on an uploaded file has no address.

**How the numbers were checked:** the rules and metrics were written to give the same results as the defaults of the
open-source [vectorbt](https://github.com/polakowo/vectorbt) library. `tools/vectorbt-referans.py` runs vectorbt on real
Kraken data and writes `test/fixtures/vectorbt-referans.json`; the tests compare indicators, signals, every order, every
trade, the value curve and the metrics against that file (relative difference at most 10⁻⁹). This repository contains no
vectorbt code: vectorbt is written in Python and its license (Apache 2.0 + Commons Clause) does not suit copying code
into an MIT-licensed repository; the implementation here is independent.

The assumptions are also listed at the bottom of the page: trades happen at the close of the signal candle with all the
money, there is no short selling or leverage, taxes are not counted, and RSI uses a simple average.

## Settings

Change them in the `[vars]` section of `wrangler.toml` or in the Cloudflare dashboard (Worker → Settings → Variables and
Secrets). Redeploy after editing the file; variables added in the dashboard are kept across deployments.

| Setting | Default | Meaning |
| --- | --- | --- |
| `LANGUAGE` | `tr` | The deployment's language: `en`, `de`, `tr` or `fa` |
| `TIMEZONE` | `Europe/Berlin` | Time zone for reminders |
| `COINS` | five coins | Watched coins, comma-separated CoinGecko ids; the first is the main coin (at most 8) |
| `CURRENCY` | `eur` | Currency |
| `HOUR_THRESHOLD` | `4` | Alert when a coin moves ±% this much in 1 hour |
| `DAY_THRESHOLD` | `7` | Alert when a coin moves ±% this much in 24 hours |
| `WEEK_THRESHOLD` | `15` | Alert when a coin moves ±% this much in 7 days |
| `MARKET_THRESHOLD` | `6` | Alert when total market value moves ±% this much in 24 hours |
| `DEPEG_THRESHOLD` | `1` | Alert when USDT/USDC drifts this many % from 1 dollar |
| `DIGEST_HOUR` | `8` | Local hour of the morning brief |
| `MAX_BREAKING_PER_DAY` | `6` | At most this many urgent news items a day (0 turns them off) |
| `CRITICAL_KEYWORDS` | see `src/config.js` | Words that make a headline urgent |
| `SAVINGS_PLAN_DAY` | empty | Your regular buy day (1-28); can also be set with `/plan` |
| `HOLDING_PERIOD_YEARS` | `1` | Holding period counter; `0` turns it off |
| `NEWS_FEEDS` | built-in list | Comma-separated `https://` RSS/Atom addresses |
| `WATCH_KEYWORDS` | see `src/config.js` | Words that get a headline reported the same day |
| `AI_MODEL` | `claude-opus-5-5` | Used only when a key is set |
| `PUBLIC_MODE` | empty | `true`: shared mode (see above) |
| `BOT_USERNAME` | empty | The bot the dashboard button opens (without `@`) |
| `MAX_USERS` | `40` | Maximum users in shared mode |
| `OPERATOR_CONTACT` | empty | Operator details shown on the dashboard |

## Where your data goes

- **Stays with you:** your purchase records live in the KV store of your own Cloudflare account. In shared mode, users'
  chat ids and purchases live in the operator's KV store.
- **CoinGecko, falling back to Kraken:** only the coin name and currency (price and market-wide queries).
- **Kraken (test desk):** only the coin, currency and candle interval for past candles. The answer stays in Cloudflare's
  temporary cache for half an hour and the generated page for ten minutes; nothing about the visitor is stored.
- **Uploaded CSV file:** read only in the memory of that request; never written to KV, a cache or anywhere else.
- **alternative.me:** one request without parameters for the fear and greed index.
- **News sites and Binance announcements:** only requests to the feed or announcement address.
- **Telegram:** the messages sent to you.
- **Anthropic (only if you added a key):** headlines, your question and a one-line summary (price, number of purchases,
  total invested). Without a key nothing is sent.
- **Cloudflare Workers AI (site assistant):** a visitor's question goes to the model together with the prices, mood and
  headlines shown on the page. The site stores only the number of questions per day, never the text. The same model writes
  the short daily summary. Limits: 5 questions a minute per address, `ASKS_PER_DAY` (100) in total. Answers can be wrong;
  savings results are calculated by this code from real past prices, not by the model.
- **Pusula (only if you add `PUSULA_API_KEY`):** the site assistant asks the gateway at `PUSULA_URL` first and falls back
  to Workers AI. Pusula passes the question to an AI provider.
- **Status badge** (`/badge.svg`): shows only when prices were last checked and how many coins are watched.

No tracking code, analytics or third-party scripts.

## How it works

<p align="center"><img src="docs/readme/akis.svg" width="100%" alt="How it works: prices (CoinGecko, Kraken), news (ten outlets and Binance) and your own plan flow into the assistant, which checks every 15 minutes and sends one Telegram message only when something matters"></p>

The Worker has two schedules; both run every fifteen minutes:

- **Price round** (`2,17,32,47`): checks prices and the market as a whole. It alerts when a threshold is crossed; the
  same alert in the same direction is not repeated for 3 hours (hourly window), 24 hours (daily) or 72 hours (weekly).
- **News round** (`9,24,39,54`): reads the sources in groups of five in turn (each source comes up every 45 minutes),
  sends urgent news, and on the first round after `DIGEST_HOUR` sends the morning brief and reminders.

The rounds are separate because the free Cloudflare plan allows 50 outgoing requests per run; for the same reason each
user gets at most one message per round. Messages from Telegram arrive at `/telegram` and are verified with a secret
header.

| Address | What it does |
| --- | --- |
| `GET /` | Goes to the dashboard in the browser's language |
| `GET /{lang}` | Live dashboard: markets, news, strategy test, bot (no scripts, no outside resources); test settings live in the address |
| `GET /{lang}?sc=…&sa=…&sy=…` | Savings calculator: coin, monthly amount, years; can be combined with test settings |
| `POST /{lang}` | Strategy test on an uploaded CSV file (at most 400 KB; the file is not stored) |
| `GET /{lang}/test` | Old address of the test desk; moves to `/{lang}#test` |
| `GET /health` | Setup state; contains no secrets |
| `GET /badge.svg` | Live status badge (`?lang=en`, `de` or `tr`) |
| `GET /setup` | Connects the Telegram webhook to this Worker; writes the bot's description and command menu |
| `POST /telegram` | Telegram webhook |

| File | Contents |
| --- | --- |
| `src/index.js` | Worker entry point and addresses |
| `src/app.js` | Scheduled checks and Telegram commands |
| `src/rules.js` | Price alert rules |
| `src/overview.js` | Market-wide view: total value, Bitcoin's share, the index, stablecoin drift, biggest movers |
| `src/plan.js` | Purchases, average cost, holding period, reminders |
| `src/price.js` | Price data (CoinGecko, Kraken as fallback) |
| `src/news.js` | RSS/Atom reading and news selection |
| `src/ai.js` | Optional AI summary |
| `src/telegram.js`, `src/setup.js` | Telegram API, webhook setup, ownership |
| `src/profile.js`, `src/profile-photo.js` | The bot's Telegram profile: description and command menu in four languages, picture |
| `src/dashboard.js` | The dashboard page: ticker, market cards, markets table, news, bot section (four languages) |
| `src/savings.js` | Savings calculator: sums, texts (four languages) and page section |
| `src/assistant.js` | Site assistant: question box and daily summary (Pusula, Workers AI), limits |
| `src/hero.js` | Page opening: question box, 7-day chart, fear and greed scale, daily summary |
| `src/site.js`, `src/shell.js` | The bot section's texts, language choice, site mark |
| `src/badge.js` | Live status badge |
| `src/backtest/indicators.js`, `engine.js`, `metrics.js` | Indicators, trade simulation, result metrics |
| `src/backtest/strategies.js`, `run.js` | Reading and limiting settings, rules, test runs, parameter sweep |
| `src/backtest/data.js` | Kraken candles, cache, CSV reading |
| `src/backtest/page.js`, `chart.js`, `format.js`, `route.js` | Test section, SVG charts, number formats, page requests |
| `src/backtest/lang/` | The test desk's texts, in four languages |
| `src/i18n.js`, `src/config.js`, `src/state.js`, `src/time.js` | Texts, settings, KV, date helpers |

## Development

```sh
npm test                      # no network needed
npx wrangler deploy --dry-run # bundle check
npm run dev                   # local; to try the scheduled job: curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"
```

To regenerate the test desk's reference values (optional; needs Python and `pip install vectorbt`):
`python tools/vectorbt-referans.py daily.json weekly.json test/fixtures/vectorbt-referans.json`; the inputs are
Kraken `OHLC` answers (`interval=1440` and `interval=10080`).

The animated images in this README (`docs/readme/*.svg`) are generated by `node tools/readme/uret.mjs` (needs Python and
`pip install fonttools brotli`). No scripts and no outside resources; the fonts (Geist, Geist Mono;
SIL OFL 1.1, licenses in `tools/readme/fonts/`) are embedded in each image, reduced to the letters it uses. The example
chat uses the bot's own messages from `src/i18n.js`. `docs/dashboard.png` and `docs/test-desk.png` are screenshots of the
live English page (`/en`, 1280 pixels wide; the test section shows its default, monthly BTC purchases). Market value, volume, Bitcoin's share and the total market come from CoinGecko; without a `COINGECKO_API_KEY` Cloudflare's shared addresses are often refused, prices then come from Kraken and those columns and cards are left out. `docs/cover.png` (source `docs/kaynak/cover.html`, 1280×640 at 2×) is ready to use as the repository's social preview (Settings → Social preview).

To add a language, add one block to `src/i18n.js` (bot) and `src/site.js`, `src/dashboard.js` and `src/savings.js` (page) and one file under
`src/backtest/lang/`. One rule for contributions: the tool never steers anyone to buy or sell.

## License

MIT. The software is provided «as is»; your decisions and their results are your own.
