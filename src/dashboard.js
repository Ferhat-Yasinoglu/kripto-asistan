// Sitenin tek sayfası: canlı piyasa gösterge paneli. Üstte fiyat şeridi ve piyasanın genel durumu,
// ortada coin tablosu (7 günlük küçük grafikli) ve son haberler, altında strateji test masası ve
// Telegram botunun tanıtımı. Sunucuda üretilir; betik, izleme kodu ya da dış kaynak yoktur. Sayfaya
// yazılan her değer ya botun kendi ölçümünden gelen bir sayıdır ya da kaçışlanmış metindir.

import { esc, strings, formatters, LANGS } from './i18n.js';
import { REPO, attr, MARK, NAMES, NAME } from './shell.js';
import { symbolOf } from './config.js';
import { siteText } from './site.js';
import { deskText } from './backtest/lang/index.js';
import { deskSection, DESK_CSS } from './backtest/page.js';
import { heroText, weekChart, moodCard, askBox, briefCard, HERO_CSS } from './hero.js';
import { savingsSection, savingsText, SAVINGS_CSS } from './savings.js';

const LOCALE = { tr: 'tr-TR', en: 'en-GB', de: 'de-DE', fa: 'fa-IR-u-nu-latn' };

const TEXT = {
  en: {
    title: 'Kripto Asistan · live crypto market, news and strategy tests',
    desc: 'Live prices of the largest coins, market mood, urgent crypto news and a strategy test desk in one place, with alerts on Telegram. No buy/sell advice.',
    nav: { market: 'Market', news: 'News', test: 'Strategy test', bot: 'Telegram bot' },
    lead: 'Prices of the largest coins, the mood of the market and the latest news, refreshed every 15 minutes. Try a plan on past prices, and get alerts on Telegram.',
    live: 'Live',
    updated: (ago) => `Updated ${ago}`,
    ago: { now: 'just now', m: (n) => `${n} min ago`, h: (n) => `${n} h ago`, d: (n) => `${n} d ago` },
    stat: {
      cap: 'Total market · 24h', capSub: 'Change in the value of all coins',
      dom: 'Bitcoin dominance', domSub: 'Bitcoin’s share of the whole market',
      stable: 'Stablecoins', pegOk: 'Holding the $1 peg', pegOff: 'Away from the $1 peg',
    },
    marketTitle: 'Markets',
    marketSub: 'Watched coins, by market value',
    col: { rank: '#', coin: 'Coin', price: 'Price', h1: '1h', h24: '24h', d7: '7d', cap: 'Market cap', vol: 'Volume 24h', spark: 'Last 7 days' },
    testIt: 'Test',
    testItLabel: (sym) => `Test a plan on ${sym}`,
    waiting: 'Waiting for the first price check. The bot looks every 15 minutes.',
    newsTitle: 'Latest news',
    newsSub: '10 outlets and Binance announcements',
    urgent: 'Urgent',
    watched: 'Watched',
    noNews: 'No news collected yet. The bot reads the sources every 15 minutes.',
    botKicker: 'Telegram bot',
    botH: 'It tells you when it matters.',
    srcNote: 'Prices: CoinGecko (Kraken as fallback) · Fear & Greed: alternative.me · past prices: Kraken. For information only; not investment advice.',
    stepsTitle: 'How to start',
    steps: ['Open the bot in Telegram and press “Start”.', 'Log a purchase with /buy 50 and set your buy day with /plan 3.', 'That is all: alerts, reminders and a morning brief arrive by themselves.'],
  },
  tr: {
    title: 'Kripto Asistan · canlı kripto piyasası, haberler ve strateji testi',
    desc: 'En büyük coinlerin canlı fiyatları, piyasanın havası, acil kripto haberleri ve strateji test masası tek sayfada; uyarılar Telegram’dan. Al-sat önerisi yok.',
    nav: { market: 'Piyasa', news: 'Haberler', test: 'Strateji testi', bot: 'Telegram botu' },
    lead: 'En büyük coinlerin fiyatları, piyasanın havası ve son haberler; 15 dakikada bir yenilenir. Bir planı geçmiş fiyatlarda dene, uyarıları Telegram’dan al.',
    live: 'Canlı',
    updated: (ago) => `Güncellendi: ${ago}`,
    ago: { now: 'az önce', m: (n) => `${n} dk önce`, h: (n) => `${n} sa önce`, d: (n) => `${n} gün önce` },
    stat: {
      cap: 'Toplam piyasa · 24 sa', capSub: 'Bütün coinlerin değerindeki değişim',
      dom: 'Bitcoin payı', domSub: 'Bitcoin’in bütün piyasadaki payı',
      stable: 'Sabit coinler', pegOk: '1 dolarda duruyor', pegOff: '1 dolardan uzaklaştı',
    },
    marketTitle: 'Piyasa',
    marketSub: 'İzlenen coinler, piyasa değerine göre',
    col: { rank: '#', coin: 'Coin', price: 'Fiyat', h1: '1 sa', h24: '24 sa', d7: '7 gün', cap: 'Piyasa değeri', vol: 'Hacim 24 sa', spark: 'Son 7 gün' },
    testIt: 'Dene',
    testItLabel: (sym) => `${sym} için bir planı dene`,
    waiting: 'İlk fiyat ölçümü bekleniyor. Bot 15 dakikada bir bakar.',
    newsTitle: 'Son haberler',
    newsSub: '10 yayın ve Binance duyuruları',
    urgent: 'Acil',
    watched: 'İzlenen',
    noNews: 'Henüz haber toplanmadı. Bot kaynakları 15 dakikada bir okur.',
    botKicker: 'Telegram botu',
    botH: 'Önemli bir şey olunca haber verir.',
    srcNote: 'Fiyatlar: CoinGecko (yedek: Kraken) · Korku ve açgözlülük: alternative.me · geçmiş fiyatlar: Kraken. Yalnızca bilgi amaçlıdır; yatırım tavsiyesi değildir.',
    stepsTitle: 'Nasıl başlanır',
    steps: ['Botu Telegram’da aç ve «Başlat»a bas.', 'Bir alımı /alim 50 ile kaydet, alım gününü /plan 3 ile seç.', 'Bu kadar: uyarılar, hatırlatmalar ve sabah özeti kendiliğinden gelir.'],
  },
  de: {
    title: 'Kripto Asistan · Kryptomarkt live, Nachrichten und Strategietests',
    desc: 'Live-Kurse der größten Coins, Marktstimmung, Krypto-Eilmeldungen und ein Strategie-Testtisch an einem Ort, mit Meldungen per Telegram. Keine Kauf- oder Verkaufstipps.',
    nav: { market: 'Markt', news: 'Nachrichten', test: 'Strategietest', bot: 'Telegram-Bot' },
    lead: 'Kurse der größten Coins, die Marktstimmung und die neuesten Nachrichten, alle 15 Minuten aktualisiert. Probiere einen Plan an vergangenen Kursen aus und erhalte Meldungen per Telegram.',
    live: 'Live',
    updated: (ago) => `Aktualisiert ${ago}`,
    ago: { now: 'gerade eben', m: (n) => `vor ${n} Min.`, h: (n) => `vor ${n} Std.`, d: (n) => `vor ${n} Tg.` },
    stat: {
      cap: 'Gesamtmarkt · 24 Std.', capSub: 'Wertänderung aller Coins',
      dom: 'Bitcoin-Dominanz', domSub: 'Anteil von Bitcoin am Gesamtmarkt',
      stable: 'Stablecoins', pegOk: 'Halten den 1-Dollar-Kurs', pegOff: 'Weichen vom 1-Dollar-Kurs ab',
    },
    marketTitle: 'Markt',
    marketSub: 'Beobachtete Coins, nach Marktwert',
    col: { rank: '#', coin: 'Coin', price: 'Kurs', h1: '1 Std.', h24: '24 Std.', d7: '7 Tage', cap: 'Marktwert', vol: 'Volumen 24 Std.', spark: 'Letzte 7 Tage' },
    testIt: 'Testen',
    testItLabel: (sym) => `Einen Plan mit ${sym} testen`,
    waiting: 'Warte auf die erste Kursmessung. Der Bot schaut alle 15 Minuten.',
    newsTitle: 'Neueste Nachrichten',
    newsSub: '10 Medien und Binance-Mitteilungen',
    urgent: 'Eilmeldung',
    watched: 'Beobachtet',
    noNews: 'Noch keine Nachrichten gesammelt. Der Bot liest die Quellen alle 15 Minuten.',
    botKicker: 'Telegram-Bot',
    botH: 'Er meldet sich, wenn es darauf ankommt.',
    srcNote: 'Kurse: CoinGecko (Ersatz: Kraken) · Angst & Gier: alternative.me · vergangene Kurse: Kraken. Nur zur Information; keine Anlageberatung.',
    stepsTitle: 'So geht’s los',
    steps: ['Öffne den Bot in Telegram und tippe auf „Starten“.', 'Trage einen Kauf mit /kauf 50 ein und wähle deinen Spartag mit /plan 3.', 'Das war’s: Meldungen, Erinnerungen und der Morgenüberblick kommen von selbst.'],
  },
  fa: {
    title: 'Kripto Asistan · بازار زندهٔ رمزارز، خبرها و آزمون راهبرد',
    desc: 'قیمت زندهٔ بزرگ‌ترین کوین‌ها، حال‌وهوای بازار، خبرهای فوری و میز آزمون راهبرد در یک جا، با هشدار در تلگرام. بدون توصیهٔ خرید و فروش.',
    nav: { market: 'بازار', news: 'خبرها', test: 'آزمون راهبرد', bot: 'ربات تلگرام' },
    lead: 'قیمت بزرگ‌ترین کوین‌ها، حال‌وهوای بازار و تازه‌ترین خبرها، هر ۱۵ دقیقه به‌روز می‌شود. یک برنامه را روی قیمت‌های گذشته بیازمایید و هشدارها را در تلگرام بگیرید.',
    live: 'زنده',
    updated: (ago) => `به‌روزرسانی: ${ago}`,
    ago: { now: 'همین حالا', m: (n) => `${n} دقیقه پیش`, h: (n) => `${n} ساعت پیش`, d: (n) => `${n} روز پیش` },
    stat: {
      cap: 'کل بازار · ۲۴ ساعت', capSub: 'تغییر ارزش همهٔ کوین‌ها',
      dom: 'سهم بیت‌کوین', domSub: 'سهم بیت‌کوین از کل بازار',
      stable: 'استیبل‌کوین‌ها', pegOk: 'روی ۱ دلار مانده‌اند', pegOff: 'از ۱ دلار فاصله گرفته‌اند',
    },
    marketTitle: 'بازار',
    marketSub: 'کوین‌های زیر نظر، به ترتیب ارزش بازار',
    col: { rank: '#', coin: 'کوین', price: 'قیمت', h1: '۱ ساعت', h24: '۲۴ ساعت', d7: '۷ روز', cap: 'ارزش بازار', vol: 'حجم ۲۴ ساعت', spark: '۷ روز گذشته' },
    testIt: 'آزمون',
    testItLabel: (sym) => `آزمودن یک برنامه روی ${sym}`,
    waiting: 'در انتظار نخستین اندازه‌گیری قیمت. ربات هر ۱۵ دقیقه نگاه می‌کند.',
    newsTitle: 'تازه‌ترین خبرها',
    newsSub: '۱۰ رسانه و اطلاعیه‌های بایننس',
    urgent: 'فوری',
    watched: 'زیر نظر',
    noNews: 'هنوز خبری جمع نشده است. ربات منابع را هر ۱۵ دقیقه می‌خواند.',
    botKicker: 'ربات تلگرام',
    botH: 'هر وقت مهم باشد خبر می‌دهد.',
    srcNote: 'قیمت‌ها: CoinGecko (پشتیبان: Kraken) · ترس و طمع: alternative.me · قیمت‌های گذشته: Kraken. فقط برای آگاهی است؛ توصیهٔ سرمایه‌گذاری نیست.',
    stepsTitle: 'چطور شروع کنیم',
    steps: ['ربات را در تلگرام باز کنید و «شروع» را بزنید.', 'یک خرید را با ‎/buy 50‎ ثبت کنید و روز خرید را با ‎/plan 3‎ تعیین کنید.', 'همین: هشدارها، یادآوری‌ها و خلاصهٔ صبح خودشان می‌رسند.'],
  },
};

export const dashText = (lang) => TEXT[lang] || TEXT.tr;

// Coin işaretleri: markaların logoları değil, renkli bir daire ve baş harf.
const COIN_STYLE = {
  bitcoin: ['#f7931a', '#1a1206'], ethereum: ['#627eea', '#fff'], solana: ['#9b5cff', '#fff'],
  ripple: ['#c9ced6', '#111'], binancecoin: ['#f3ba2f', '#1a1206'], cardano: ['#2a71d0', '#fff'],
  dogecoin: ['#c2a633', '#1a1206'], tron: ['#ff3b3b', '#fff'], litecoin: ['#a6a9aa', '#111'],
};
const coinIcon = (coin) => {
  const [bg, fg] = COIN_STYLE[coin] || ['#d4a840', '#1a1206'];
  return `<span class="ci" style="background:${bg};color:${fg}" aria-hidden="true">${esc(symbolOf(coin).slice(0, 1))}</span>`;
};

const CSS = `
:root{color-scheme:light;--page:#f3f5fa;--field:#f7f9fd;--card:#fff;--card2:#eef2fb;--tint:#e8edff;--rule:#d5dcea;--rule-soft:#e6ebf4;--ink:#0a1433;--ink2:#45506e;--ink3:#5f6a86;--blue:#1a3cff;--blue-line:#a9b8ff;--yellow:#ffd91a;--orange:#d9480f;--teal:#0b7f8c;--up:#087f50;--dn:#cf1f3a;--sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,Roboto,sans-serif;--mono:ui-monospace,"JetBrains Mono","SF Mono",Menlo,Consolas,monospace;--ease:cubic-bezier(.16,1,.3,1)}
*{box-sizing:border-box}
html{background:var(--page);overflow-x:clip;scroll-behavior:smooth;scroll-padding-top:76px}
body{margin:0;background:var(--page);color:var(--ink);font:15px/1.55 var(--sans);-webkit-font-smoothing:antialiased;min-height:100vh;overflow-x:hidden}
a{color:var(--blue)}
.wrap{max-width:82rem;margin:0 auto;padding:0 16px}
.top{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--rule)}
.top .wrap{display:flex;align-items:center;gap:20px;height:64px}
.brand{display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none;flex:none}
.brand b{font:800 1.15rem/1 var(--sans);letter-spacing:-.01em;white-space:nowrap}
.mark{flex:none;width:34px;height:34px}
.menu{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.menu a{padding:8px 12px;border-radius:8px;color:var(--ink2);text-decoration:none;font-weight:550;font-size:.9rem;white-space:nowrap}
.menu a:hover{color:var(--ink);background:var(--card2)}
.side{margin-inline-start:auto;display:flex;align-items:center;gap:10px}
.langs{display:flex;gap:2px}
.langs a{font:12px/1 var(--mono);text-decoration:none;color:var(--ink3);padding:8px 7px;border-radius:6px}
.langs a:hover{color:var(--ink)}
.langs a[aria-current]{color:var(--blue);background:var(--tint)}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:9px 16px;border-radius:10px;background:var(--blue);color:#fff;font-weight:700;font-size:.9rem;text-decoration:none;white-space:nowrap;border:0;cursor:pointer;transition:transform .18s var(--ease),box-shadow .18s}
.btn:hover{transform:translateY(-1px);box-shadow:0 8px 20px -10px rgba(10,20,51,.5)}
.btn.big{min-height:48px;padding:12px 22px;font-size:1rem;border-radius:12px}
.btn.ghost{background:var(--card2);color:var(--ink);border:1px solid var(--rule)}
a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.tape{background:var(--yellow);overflow:hidden;direction:ltr}
.tape div{display:flex;width:max-content;animation:marquee 40s linear infinite}
.tape:hover div{animation-play-state:paused}
.tape a{display:inline-flex;align-items:baseline;gap:8px;padding:12px 24px;text-decoration:none;color:var(--ink);font:600 14px/1 var(--mono);white-space:nowrap}
.tape a b{font-weight:800}
.up{color:var(--up)!important}.dn{color:var(--dn)!important}
.kicker{display:flex;align-items:center;gap:8px;margin:0;font:600 .9375rem/1.4 var(--sans);color:var(--blue)}
h1{font:800 clamp(2rem,1.2rem + 3vw,3.25rem)/1.02 var(--sans);letter-spacing:-.02em;margin:10px 0 10px}
.lead{margin:0;color:var(--ink2);max-width:44rem;font-size:1rem}
.stamp{margin:24px 0 12px;display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border:1px solid var(--rule);border-radius:999px;background:var(--field);font:12px/1 var(--mono);color:var(--ink2);white-space:nowrap}
.ld{position:relative;flex:none;width:8px;height:8px;border-radius:50%;background:var(--up)}
.ld::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:1px solid var(--up);animation:ping 2.4s ease-out infinite}
.ld.off{background:var(--ink3)}.ld.off::after{display:none}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(16rem,100%),1fr));gap:12px;margin-bottom:16px}
.card{background:var(--card);border:1px solid var(--rule);border-radius:16px;min-width:0}
.stat{padding:16px 18px;display:grid;gap:4px;align-content:start;position:relative;overflow:hidden}
.stat h3{margin:0;font:.8125rem/1.3 var(--sans);color:var(--ink3);font-weight:400}
.stat .v{font:650 1.6rem/1.15 var(--mono);font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;text-align:start}
.stat p{margin:0;font-size:.8125rem;color:var(--ink3)}
.meter{height:6px;border-radius:99px;background:var(--rule);overflow:hidden;margin:6px 0 2px}
.meter i{display:block;height:100%;width:var(--w);background:var(--blue);border-radius:inherit}
.pegs{display:flex;gap:10px;flex-wrap:wrap;font:13px/1.3 var(--mono);color:var(--ink);direction:ltr}
.pegs span{display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;background:var(--field);border:1px solid var(--rule-soft)}
.main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,22rem);gap:16px;align-items:start}
.head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:16px 18px 10px}
.head h2{margin:0;font:650 1.125rem/1.2 var(--sans)}
.head p{margin:0;font-size:.8125rem;color:var(--ink3)}
.mkt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.mkt th,.mkt td{padding:12px 10px;text-align:end;border-top:1px solid var(--rule-soft);white-space:nowrap}
.mkt th:first-child,.mkt td:first-child{padding-inline-start:18px}
.mkt th:last-child,.mkt td:last-child{padding-inline-end:18px}
.mkt thead th{border-top:0;font:12px/1.3 var(--sans);color:var(--ink3);font-weight:500}
.mkt .l{text-align:start}
.mkt tbody tr{transition:background-color .15s}
.mkt tbody tr:hover{background:var(--card2)}
.mkt td{font:14px/1.2 var(--mono);color:var(--ink)}
.mkt .rk{color:var(--ink3);width:2.5rem}
.coin{display:flex;align-items:center;gap:10px;font:600 .9375rem/1.2 var(--sans)}
.coin small{font:12px/1 var(--mono);color:var(--ink3);font-weight:400;margin-inline-start:6px}
.ci{flex:none;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;font:800 13px/1 var(--sans)}
.mkt .pr{font-weight:650}
.mkt .n{direction:ltr;unicode-bidi:isolate;display:inline-block}
.spark{display:block;width:120px;height:36px;margin-inline-start:auto}
.spark path{fill:none;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.spark .a{stroke:none;opacity:.14}
.sp-up path{stroke:var(--up)}.sp-up .a{fill:var(--up)}
.sp-dn path{stroke:var(--dn)}.sp-dn .a{fill:var(--dn)}
.try{display:inline-block;padding:6px 10px;border-radius:8px;border:1px solid var(--rule);color:var(--blue);text-decoration:none;font:600 12px/1 var(--sans)}
.try:hover{border-color:var(--blue-line);background:var(--tint)}
.empty{margin:0;padding:22px 18px;color:var(--ink2);border-top:1px solid var(--rule-soft)}
.src{margin:0;padding:12px 18px 16px;font-size:.75rem;color:var(--ink3);border-top:1px solid var(--rule-soft)}
.news ol{list-style:none;margin:0;padding:0}
.news li{border-top:1px solid var(--rule-soft)}
.news a{display:grid;gap:5px;padding:12px 18px;text-decoration:none;color:var(--ink)}
.news a:hover{background:var(--card2)}
.news b{font-weight:550;font-size:.9rem;line-height:1.4;overflow-wrap:anywhere}
.news span{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font:12px/1.3 var(--mono);color:var(--ink3)}
.tag{padding:3px 7px;border-radius:6px;font:700 10px/1 var(--sans);}
.tag.u{background:rgba(246,70,93,.15);color:var(--dn)}
.tag.w{background:rgba(26,60,255,.14);color:var(--blue)}
section.blk{padding:0 0 8px}
section.blk>.kicker{margin-bottom:6px}
h2.big{font:800 clamp(1.75rem,1.2rem + 2vw,2.6rem)/1.05 var(--sans);letter-spacing:-.02em;margin:6px 0 10px}
.bot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,24rem);gap:16px;align-items:start;margin-top:20px}
.feat{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.feat .card{padding:16px 18px}
.feat h3{margin:0 0 4px;font:650 1rem/1.3 var(--sans)}
.feat p{margin:0;color:var(--ink2);font-size:.875rem}
.chat{padding:16px;display:flex;flex-direction:column;gap:9px}
.chat .ch{display:flex;align-items:center;gap:10px;padding-bottom:12px;border-bottom:1px solid var(--rule);font:12px/1 var(--mono);color:var(--ink2)}
.bub{max-width:90%;padding:9px 13px;border-radius:13px;border:1px solid var(--rule);background:var(--card2);font-size:.875rem;line-height:1.45;white-space:pre-line}
.bub b{font-weight:650}
.bub.me{align-self:flex-end;background:rgba(26,60,255,.14);border-color:var(--blue-line);color:var(--blue);font:.8125rem/1.45 var(--mono);direction:ltr}
.cta-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:16px}
.cta-row p{margin:0;color:var(--ink3);font-size:.8125rem;max-width:26rem}
.steps{counter-reset:s;list-style:none;margin:14px 0 0;padding:0;display:grid;gap:8px}
.steps li{counter-increment:s;display:flex;gap:10px;align-items:baseline;color:var(--ink2);font-size:.9rem}
.steps li::before{content:counter(s);flex:none;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--tint);border:1px solid var(--blue-line);color:var(--blue);font:700 12px/1 var(--mono)}
.cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:16px}
.cols .card{padding:18px}
.cols h3{margin:0 0 8px;font:650 1rem/1.3 var(--sans)}
.cols ul{margin:0;padding:0;list-style:none;display:grid;gap:8px}
.cols li{position:relative;padding-inline-start:22px;color:var(--ink2);font-size:.875rem}
.cols li::before{position:absolute;inset-inline-start:0;top:0;font:700 13px/1.6 var(--mono)}
.nots li::before{content:"✕";color:var(--dn)}
.data li::before{content:"—";color:var(--blue)}
.note{margin:12px 0 0;padding:10px 14px;border:1px dashed var(--blue-line);border-radius:10px;background:var(--tint);color:var(--ink);font-size:.8125rem}
footer{margin-top:56px;border-top:1px solid var(--rule);background:var(--field)}
footer .wrap{padding:28px 16px 36px;color:var(--ink3);font-size:.8125rem}
footer p{margin:0 0 6px}
:lang(fa){letter-spacing:0!important}
:lang(fa) h1,:lang(fa) h2.big,:lang(fa) .brand b{font-family:var(--sans);font-weight:750}
:lang(fa) .stamp,:lang(fa) .kicker,:lang(fa) .stat h3{font-family:var(--sans);font-size:13px}
@keyframes ping{from{opacity:.9;transform:scale(.4)}to{opacity:0;transform:scale(1.6)}}
@keyframes marquee{to{transform:translateX(-50%)}}
@media (min-width:40rem){.wrap{padding-left:24px;padding-right:24px}footer .wrap{padding-left:24px;padding-right:24px}}
@media (max-width:72rem){.main{grid-template-columns:1fr}.mkt .c-vol{display:none}}
@media (max-width:64rem){.bot{grid-template-columns:1fr}.menu{display:none}}
@media (max-width:52rem){.mkt .c-cap,.mkt .c-1h{display:none}}
@media (max-width:40rem){.mkt .c-7d,.mkt .c-rk,.mkt .c-go{display:none}.spark{width:72px;height:30px}.mkt th,.mkt td{padding:11px 6px}.coin small{display:none}.feat,.cols{grid-template-columns:1fr}.top .btn{display:none}.stat .v{font-size:1.35rem}.stat{padding:14px}}
@media (max-width:22rem){.brand b{display:none}}
@media (max-width:40rem){.stat .v{font-size:1.2rem}.pegs{font-size:12px;gap:6px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}html{scroll-behavior:auto}}
`;

// 7 günlük fiyatlardan küçük grafik (yalnızca çizgi ve hafif bir alan; eksen yok).
function sparkSvg(points) {
  if (!Array.isArray(points) || points.length < 2) return '';
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of points) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const span = hi - lo || 1;
  const xy = points.map((v, i) => `${((i / (points.length - 1)) * 100).toFixed(1)},${(2 + (1 - (v - lo) / span) * 26).toFixed(1)}`);
  const up = points[points.length - 1] >= points[0];
  return `<svg class="spark ${up ? 'sp-up' : 'sp-dn'}" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M${xy.join('L')}L100,30L0,30Z"/><path d="M${xy.join('L')}"/></svg>`;
}


function agoText(d, ms) {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const m = Math.floor(ms / 60000);
  if (m < 1) return d.ago.now;
  if (m < 60) return d.ago.m(m);
  const h = Math.floor(m / 60);
  return h < 48 ? d.ago.h(h) : d.ago.d(Math.floor(h / 24));
}

function makeNumbers(lang, currency) {
  const locale = LOCALE[lang] || LOCALE.tr;
  const cur = currency.toUpperCase();
  const money = (v) => {
    if (!Number.isFinite(v)) return '—';
    const digits = v >= 1000 ? 0 : v >= 1 ? 2 : 4;
    return new Intl.NumberFormat(locale, { style: 'currency', currency: cur, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
  };
  const big = (v) => (Number.isFinite(v) ? new Intl.NumberFormat(locale, { style: 'currency', currency: cur, notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(v) : '—');
  const one = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const wrap = (t) => (lang === 'tr' ? `%${t}` : lang === 'de' ? `${t} %` : `${t}%`);
  const pct = (v, signed = true) => (Number.isFinite(v) ? `${signed ? (v > 0 ? '+' : v < 0 ? '−' : '') : ''}${wrap(one.format(Math.abs(v)))}` : '—');
  const usd = (v) => (Number.isFinite(v) ? `$${v.toFixed(3)}` : '—');
  return { money, big, pct, usd };
}

const cls = (v) => (!Number.isFinite(v) || v === 0 ? '' : v > 0 ? ' up' : ' dn');

function coinsOf(cfg, market) {
  const coins = market?.coins || (Number.isFinite(market?.price) ? { [cfg.coin]: market } : {});
  return cfg.coins.filter((c) => Number.isFinite(coins[c]?.price)).map((c) => ({ id: c, ...coins[c] }))
    .sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
}

function tape(rows, n, lang) {
  if (!rows.length) return '';
  const items = rows.map((r) => `<a href="/${lang}?c=${encodeURIComponent(r.id)}#test" tabindex="-1"><b>${esc(symbolOf(r.id))}</b>${esc(n.money(r.price))}<span>${esc(n.pct(r.change24h))}</span></a>`).join('');
  // Şerit yeterince uzun olsun diye öğeler tekrarlanır; ikinci yarı ilkinin kopyasıdır (kesintisiz kayar).
  const reps = Math.max(2, Math.ceil(10 / rows.length) * 2);
  return `<div class="tape" aria-hidden="true"><div>${Array.from({ length: reps }, () => items).join('')}</div></div>`;
}

function stats(d, n, market, mood) {
  const o = market?.overview || {};
  const out = mood ? [mood] : [];
  if (Number.isFinite(o.capChange24h)) out.push(`<div class="card stat"><h3>${d.stat.cap}</h3><span class="v${cls(o.capChange24h)}">${esc(n.pct(o.capChange24h))}</span><p>${d.stat.capSub}</p></div>`);
  if (Number.isFinite(o.btcDominance)) out.push(`<div class="card stat"><h3>${d.stat.dom}</h3><span class="v">${esc(n.pct(o.btcDominance, false))}</span><div class="meter" aria-hidden="true"><i style="--w:${Math.max(0, Math.min(100, o.btcDominance)).toFixed(1)}%"></i></div><p>${d.stat.domSub}</p></div>`);
  const pegs = Object.entries(o.stable || {}).filter(([, v]) => Number.isFinite(v));
  if (pegs.length) {
    const off = pegs.some(([, v]) => Math.abs(v - 1) * 100 >= 0.5);
    const name = { tether: 'USDT', 'usd-coin': 'USDC' };
    out.push(`<div class="card stat"><h3>${d.stat.stable}</h3><div class="pegs">${pegs.map(([k, v]) => `<span>${name[k] || esc(k)} <b class="${Math.abs(v - 1) * 100 >= 0.5 ? 'dn' : 'up'}">${esc(n.usd(v))}</b></span>`).join('')}</div><p class="${off ? 'dn' : ''}">${off ? d.stat.pegOff : d.stat.pegOk}</p></div>`);
  }
  return out.length ? `<div class="stats">${out.join('')}</div>` : '';
}

function marketTable(d, n, rows, lang, cur) {
  if (!rows.length) return `<p class="empty">${d.waiting}</p>`;
  // Bir sütunun hiçbir satırda değeri yoksa (örneğin yedek kaynakta piyasa değeri yok) sütun gösterilmez.
  const has = (key) => rows.some((r) => Number.isFinite(r[key]));
  const show = { rank: has('rank'), h1: has('change1h'), d7: has('change7d'), cap: has('cap'), vol: has('volume'), spark: rows.some((r) => Array.isArray(r.spark)) };
  const c = d.col;
  const num = (v, cl = '') => `<td class="${cl}"><span class="n${cls(v)}">${esc(n.pct(v))}</span></td>`;
  const body = rows.map((r) => `<tr>
${show.rank ? `<td class="rk c-rk">${Number.isFinite(r.rank) ? r.rank : '—'}</td>` : ''}
<td class="l"><span class="coin">${coinIcon(r.id)}<span>${esc(r.name || symbolOf(r.id))}<small>${esc(symbolOf(r.id))}</small></span></span></td>
<td class="pr"><span class="n">${esc(n.money(r.price))}</span></td>
${show.h1 ? num(r.change1h, 'c-1h') : ''}${num(r.change24h)}${show.d7 ? num(r.change7d, 'c-7d') : ''}
${show.cap ? `<td class="c-cap"><span class="n">${esc(n.big(r.cap))}</span></td>` : ''}
${show.vol ? `<td class="c-vol"><span class="n">${esc(n.big(r.volume))}</span></td>` : ''}
${show.spark ? `<td>${sparkSvg(r.spark) || '<span class="n">—</span>'}</td>` : ''}
<td class="c-go"><a class="try" href="/${lang}?c=${encodeURIComponent(r.id)}#test" aria-label="${attr(d.testItLabel(symbolOf(r.id)))}">${d.testIt}</a></td>
</tr>`).join('');
  const head = [
    show.rank ? `<th class="c-rk">${c.rank}</th>` : '', `<th class="l">${c.coin}</th>`, `<th>${c.price} <span dir="ltr">(${esc(cur)})</span></th>`,
    show.h1 ? `<th class="c-1h">${c.h1}</th>` : '', `<th>${c.h24}</th>`, show.d7 ? `<th class="c-7d">${c.d7}</th>` : '',
    show.cap ? `<th class="c-cap">${c.cap}</th>` : '', show.vol ? `<th class="c-vol">${c.vol}</th>` : '', show.spark ? `<th>${c.spark}</th>` : '',
    `<th class="c-go"><span hidden>${d.testIt}</span></th>`,
  ].join('');
  return `<div style="overflow-x:auto"><table class="mkt">
<thead><tr>${head}</tr></thead>
<tbody>${body}</tbody></table></div>`;
}

function newsList(d, news, now) {
  const items = (Array.isArray(news) ? news : [])
    .filter((it) => it && typeof it.title === 'string' && /^https?:\/\//.test(String(it.link || '')))
    .filter((it) => now - (it.at ?? now) <= 3 * 86400000)
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
    .slice(0, 6);
  if (!items.length) return `<p class="empty">${d.noNews}</p>`;
  return `<ol>${items.map((it) => {
    const tag = it.level >= 2 ? `<i class="tag u">${d.urgent}</i>` : it.level === 1 ? `<i class="tag w">${d.watched}</i>` : '';
    const ago = agoText(d, now - (it.at ?? now));
    return `<li><a href="${attr(it.link)}" rel="noopener noreferrer nofollow" target="_blank"><b dir="auto">${esc(it.title)}</b><span>${tag}<em dir="auto" style="font-style:normal">${esc(String(it.source || '').slice(0, 40))}</em>${ago ? `· ${esc(ago)}` : ''}</span></a></li>`;
  }).join('')}</ol>`;
}

function botBlock(cfg, L, d, s, bot) {
  const f = formatters({ ...cfg, lang: L });
  const shared = cfg.publicMode && cfg.botUsername;
  const href = shared ? `https://t.me/${cfg.botUsername}` : REPO;
  const plain = (x) => x.replace(/^[^\p{L}<]+/u, '');
  const saved = bot.buySaved({ date: '2026-12-03', amount: f.money(50), qty: f.qty(50 / 80000), free: '2027-12-04' });
  return `<section class="blk" id="bot">
<p class="kicker">${d.botKicker}</p>
<h2 class="big">${d.botH}</h2>
<p class="lead">${s.lead}</p>
<div class="bot">
<div>
<div class="feat">${s.does.map(([k, v]) => `<div class="card"><h3>${k}</h3><p>${v}</p></div>`).join('')}</div>
<div class="cta-row"><a class="btn big" href="${attr(href)}" rel="noopener">${shared ? s.open : s.own} <span aria-hidden="true">→</span></a><p>${shared ? s.openHint : s.ownHint}</p></div>
${shared ? `<ol class="steps" aria-label="${attr(d.stepsTitle)}">${d.steps.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}
</div>
<div class="card chat" aria-label="${attr(s.sample)}">
<div class="ch"><span class="ld" aria-hidden="true"></span>${s.sample}</div>
<div class="bub">${plain(bot.alertDown(bot.window.day, f.abs(-8.2)))}</div>
<div class="bub">${plain(bot.planSoon)}</div>
<div class="bub me">${s.buyCmd}</div>
<div class="bub">${saved}</div>
</div>
</div>
<div class="cols">
<div class="card"><h3>${s.notTitle}</h3><ul class="nots">${s.nots.map((x) => `<li>${x}</li>`).join('')}</ul></div>
<div class="card"><h3>${s.dataTitle}</h3><ul class="data">${s.data.map((x) => `<li>${x}</li>`).join('')}</ul><p class="note">${s.forget}</p></div>
</div>
</section>`;
}

// market: botun son ölçümü ({ coins, overview, at }) ya da null. news: haber havuzu (botun KV'si).
// brief: yapay zekânın son piyasa yorumu; reply: soru kutusunun yanıtı; ai: soru kutusu açık mı.
// savings: birikim hesaplayıcının girdileri (bkz. savings.js) ya da null (bölüm gösterilmez).
// desk: test masasının girdileri (bkz. backtest/page.js deskSection). now: şimdiki an (ms).
export function dashboardPage(cfg, { lang = cfg.lang, market = null, news = [], desk = {}, savings = null, brief = null, reply = null, ai = false, now = Date.now(), query = '', noindex = false } = {}) {
  const L = LANGS.includes(lang) ? lang : 'tr';
  const d = dashText(L);
  const h = heroText(L);
  const s = siteText(L);
  const t = deskText(L);
  const bot = strings(L);
  const cur = cfg.currency;
  const n = makeNumbers(L, cur);
  const rows = coinsOf(cfg, market);
  const shared = cfg.publicMode && cfg.botUsername;
  const href = shared ? `https://t.me/${cfg.botUsername}` : REPO;
  const fresh = Number.isFinite(market?.at) && now - market.at < 45 * 60000;
  const ago = Number.isFinite(market?.at) ? agoText(d, now - market.at) : '';
  const suffix = query ? `?${query}` : '';
  return `<!doctype html>
<html lang="${L}" dir="${L === 'fa' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#1a3cff">
<title>${esc(d.title)}</title>
<meta name="description" content="${attr(d.desc)}">
${query || noindex ? '<meta name="robots" content="noindex">' : ''}
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="/${l}">`).join('')}
<style>${CSS}${DESK_CSS}${SAVINGS_CSS}${HERO_CSS}</style>
</head>
<body>
<header class="top"><div class="wrap">
<a class="brand" href="/${L}">${MARK}<b>${NAME}</b></a>
<nav class="menu" aria-label="${attr(d.nav.market)}">${ai ? `<a href="#ask">${h.nav}</a>` : ''}<a href="#market">${d.nav.market}</a><a href="#news">${d.nav.news}</a>${savings ? `<a href="#save">${savingsText(L).nav}</a>` : ''}<a href="#test">${d.nav.test}</a><a href="#bot">${d.nav.bot}</a></nav>
<div class="side">
<nav class="langs" aria-label="Language">${LANGS.map((l) => `<a href="/${l}${attr(suffix)}" lang="${l}" hreflang="${l}" title="${NAMES[l]}"${l === L ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
<a class="btn" href="${attr(href)}" rel="noopener">${shared ? s.open : s.own}</a>
</div>
</div></header>
<main>
<div class="hero${reply ? ' asked' : ''}"><div class="wrap in">
<div>
<h1>${h.h1}</h1>
<p class="sub">${h.sub}</p>
${ai || reply ? askBox(cfg, L, n, reply, savings) : `<p class="lead">${d.lead}</p>`}
</div>
${weekChart(L, n, rows)}
</div></div>
${tape(rows, n, L)}
<div class="wrap">
${ago ? `<p class="stamp"><span class="ld${fresh ? '' : ' off'}" aria-hidden="true"></span>${fresh ? `${d.live} · ` : ''}${esc(d.updated(ago))}</p>` : ''}
${stats(d, n, market, moodCard(L, market?.overview?.mood, bot.mood))}
<div class="main" id="market">
<div>
<div class="card">
<div class="head"><h2>${d.marketTitle}</h2><p>${d.marketSub}</p></div>
${marketTable(d, n, rows, L, cur)}
<p class="src">${d.srcNote}</p>
</div>
${briefCard(L, brief, now, (ms) => agoText(d, ms))}
</div>
<div class="card news" id="news">
<div class="head"><h2>${d.newsTitle}</h2><p>${d.newsSub}</p></div>
${newsList(d, news, now)}
</div>
</div>
${savings ? savingsSection(cfg, { lang: L, ...savings }) : ''}
${deskSection(cfg, { lang: L, ...desk })}
${botBlock(cfg, L, d, s, bot)}
</div>
</main>
<footer><div class="wrap">
${cfg.operator ? `<p>${s.operator}: ${esc(cfg.operator)}</p>` : ''}
<p><a href="${REPO}" rel="noopener">${s.source}</a></p>
<p>${t.footNote}</p>
</div></footer>
</body>
</html>`;
}
