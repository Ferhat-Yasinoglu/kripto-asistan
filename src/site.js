// Tanıtım sayfası (GET /). Betik, izleme kodu ya da dış kaynak içermez; metinler sabittir,
// yapılandırmadan gelen değerler kaçışlanır. Görünüm Pusula'nın tanıtım sayfasının
// («SEYİR») tasarım dilini izler: her zaman koyu; siyah, altın ve tek bir işaret rengi (kor); serif
// başlıklar, eş aralıklı küçük etiketler, altın kareli zemin ve köşe işaretli paneller. Hareket yoktur.

import { esc, strings, formatters, LANGS } from './i18n.js';
import { REPO, attr, MARK, NAMES, CSS } from './shell.js';
import { deskText } from './backtest/lang/index.js';
import { symbolOf } from './config.js';
import { moodKey } from './overview.js';

const TEXT = {
  tr: {
    title: 'Kripto Asistan',
    kicker: 'Fiyat · Haber · Plan',
    heroKicker: 'Biriktirenler için',
    lead: 'Bitcoin ve dört büyük coinin fiyatını, haberleri ve senin planını izler; önemli bir şey olduğunda Telegram’dan haber verir.',
    headline: 'Uyanık bir nöbetçi.',
    subline: 'Sen biriktir; o izlesin, gerektiğinde haber versin.',
    doesHead: 'Dört iş, başka bir şey değil.',
    notHead: 'Sana ne yapacağını söylemez.',
    dataHead: 'Yalnızca senin yazdıkların.',
    live: 'Canlı',
    liveAt: 'Son ölçüm',
    d24: '24 saat',
    d7: '7 gün',
    sample: 'Örnek sohbet',
    ticker: ['Fiyat uyarısı', 'Haberler', 'Plan hatırlatması', 'Bekleme süresi', 'Birikim özeti', 'Strateji testi', 'Al-sat önerisi yok'],
    buyCmd: '/alim 50',
    tagline: 'Bitcoin biriktirenler için uyanık bir nöbetçi. Fiyatı, haberleri ve senin planını izler; önemli bir şey olduğunda Telegram’dan haber verir.',
    open: 'Telegram’da aç',
    openHint: 'Açılan sohbette «Başlat»a bas. Hesap, e-posta ya da şifre gerekmez.',
    own: 'Kendi kopyanı kur',
    ownHint: 'Bu kurulum yalnızca sahibine hizmet veriyor. Kod açık; kendi botunu kurabilirsin.',
    doesTitle: 'Ne yapar',
    does: [
      ['Fiyat uyarısı', 'Çeyrek saatte bir bakar: bir coin 1 saatte, 24 saatte ya da 7 günde sert oynarsa haber verir.'],
      ['Haberler', 'Hack, iflas, listeden çıkarma gibi acil haberleri hemen; kalanını sabah özetinde gönderir.'],
      ['Plan hatırlatması', 'Düzenli alım gününü ve alımlarının bekleme süresinin dolduğu günü hatırlatır.'],
      ['Birikim özeti', 'Yazdığın alımlardan toplam yatırımı, ortalama maliyeti ve güncel değeri hesaplar.'],
    ],
    notTitle: 'Ne yapmaz',
    nots: [
      '«Şimdi al», «şimdi sat» demez; fiyat tahmini yapmaz.',
      'Borsa hesabına bağlanmaz. Şifre, API anahtarı ya da kurtarma kelimesi istemez; isteyen bir mesaj görürsen o bu bot değildir.',
      'Yatırım ya da vergi tavsiyesi vermez. Gösterdiği her şey bilgi amaçlıdır.',
    ],
    dataTitle: 'Hangi veriyi saklar',
    data: [
      'Telegram sohbet numaran (sana mesaj gönderebilmek için).',
      'Senin yazdığın alımlar, seçtiğin plan günü ve dil.',
      'Başka hiçbir şey: adın, telefon numaran ya da mesajların saklanmaz.',
    ],
    forget: 'Bota /unut yazdığında bütün kayıtların silinir ve bildirimler durur.',
    operator: 'İşleten',
    source: 'Kaynak kodu (MIT)',
    foot: 'Açık kaynaklı bir araçtır; «olduğu gibi» sunulur. Kararların ve sonuçları sana aittir.',
  },
  en: {
    title: 'Kripto Asistan',
    kicker: 'Price · News · Plan',
    heroKicker: 'For long-term savers',
    lead: 'It watches the price of Bitcoin and four other large coins, the news and your own plan, and tells you on Telegram when something matters.',
    headline: 'An alert watchdog.',
    subline: 'You save; it watches and tells you when something matters.',
    doesHead: 'Four jobs, nothing else.',
    notHead: 'It never tells you what to do.',
    dataHead: 'Only what you type.',
    live: 'Live',
    liveAt: 'Last reading',
    d24: '24 hours',
    d7: '7 days',
    sample: 'Sample chat',
    ticker: ['Price alerts', 'News', 'Plan reminders', 'Holding period', 'Savings summary', 'Strategy testing', 'No buy or sell calls'],
    buyCmd: '/buy 50',
    tagline: 'An alert watchdog for people who save in Bitcoin. It watches the price, the news and your own plan, and tells you on Telegram when something matters.',
    open: 'Open in Telegram',
    openHint: 'Press “Start” in the chat that opens. No account, email or password needed.',
    own: 'Run your own copy',
    ownHint: 'This deployment serves only its owner. The code is open; you can run your own bot.',
    doesTitle: 'What it does',
    does: [
      ['Price alerts', 'Checks every fifteen minutes and tells you when a coin moves sharply within 1 hour, 24 hours or 7 days.'],
      ['News', 'Urgent news such as hacks, insolvencies and delistings at once; the rest in a morning brief.'],
      ['Plan reminders', 'Reminds you of your regular purchase day and when a purchase completes its holding period.'],
      ['Savings summary', 'Works out invested amount, average cost and current value from the purchases you type.'],
    ],
    notTitle: 'What it does not do',
    nots: [
      'It never says “buy now” or “sell now” and makes no price predictions.',
      'It does not connect to any exchange. It never asks for a password, API key or seed phrase; a message asking for one is not this bot.',
      'It gives no investment or tax advice. Everything it shows is for information only.',
    ],
    dataTitle: 'What it stores',
    data: [
      'Your Telegram chat id (so it can message you).',
      'The purchases you type, the plan day and the language you choose.',
      'Nothing else: no name, phone number or messages.',
    ],
    forget: 'Send /forget to the bot to delete everything and stop notifications.',
    operator: 'Operated by',
    source: 'Source code (MIT)',
    foot: 'An open-source tool, provided “as is”. Your decisions and their results are your own.',
  },
  de: {
    title: 'Kripto Asistan',
    kicker: 'Kurs · Nachrichten · Plan',
    heroKicker: 'Für alle, die sparen',
    lead: 'Er beobachtet den Kurs von Bitcoin und vier weiteren großen Coins, die Nachrichten und deinen eigenen Plan und meldet sich per Telegram, wenn etwas wichtig ist.',
    headline: 'Ein wacher Wächter.',
    subline: 'Du sparst; er beobachtet und meldet sich, wenn es darauf ankommt.',
    doesHead: 'Vier Aufgaben, sonst nichts.',
    notHead: 'Er sagt dir nie, was du tun sollst.',
    dataHead: 'Nur, was du selbst einträgst.',
    live: 'Live',
    liveAt: 'Letzte Messung',
    d24: '24 Stunden',
    d7: '7 Tage',
    sample: 'Beispiel-Chat',
    ticker: ['Kursmeldungen', 'Nachrichten', 'Spartag-Erinnerung', 'Haltefrist', 'Übersicht', 'Strategietest', 'Keine Kauf- oder Verkaufstipps'],
    buyCmd: '/kauf 50',
    tagline: 'Ein wacher Wächter für alle, die in Bitcoin sparen. Er beobachtet Kurs, Nachrichten und deinen Plan und meldet sich per Telegram, wenn etwas wichtig ist.',
    open: 'In Telegram öffnen',
    openHint: 'Tippe im Chat auf „Starten“. Kein Konto, keine E-Mail, kein Passwort nötig.',
    own: 'Eigene Kopie betreiben',
    ownHint: 'Diese Installation dient nur ihrem Besitzer. Der Code ist offen; du kannst deinen eigenen Bot betreiben.',
    doesTitle: 'Was er tut',
    does: [
      ['Kursmeldung', 'Prüft jede Viertelstunde und meldet, wenn sich ein Coin in 1 Stunde, 24 Stunden oder 7 Tagen stark bewegt.'],
      ['Nachrichten', 'Eilmeldungen wie Hacks, Insolvenzen und Delistings sofort; den Rest im Morgenüberblick.'],
      ['Plan-Erinnerung', 'Erinnert an deinen Spartag und an den Tag, an dem die Haltefrist eines Kaufs endet.'],
      ['Übersicht', 'Berechnet aus deinen eingetragenen Käufen Einzahlung, Durchschnittspreis und aktuellen Wert.'],
    ],
    notTitle: 'Was er nicht tut',
    nots: [
      'Er sagt nie „jetzt kaufen“ oder „jetzt verkaufen“ und macht keine Kursprognosen.',
      'Er verbindet sich mit keiner Börse. Er fragt nie nach Passwort, API-Schlüssel oder Wiederherstellungswörtern; eine Nachricht, die danach fragt, stammt nicht von diesem Bot.',
      'Er gibt keine Anlage- oder Steuerberatung. Alles, was er zeigt, dient nur der Information.',
    ],
    dataTitle: 'Was er speichert',
    data: [
      'Die Nummer deines Telegram-Chats (um dir schreiben zu können).',
      'Die Käufe, die du einträgst, deinen Spartag und deine Sprache.',
      'Sonst nichts: weder Name noch Telefonnummer noch Nachrichten.',
    ],
    forget: 'Mit /vergessen löschst du alles und stoppst die Meldungen.',
    operator: 'Betrieben von',
    source: 'Quellcode (MIT)',
    foot: 'Ein quelloffenes Werkzeug, bereitgestellt „wie es ist“. Deine Entscheidungen und ihre Folgen liegen bei dir.',
  },
  fa: {
    title: 'Kripto Asistan',
    kicker: 'قیمت · خبر · برنامه',
    heroKicker: 'برای پس‌اندازکنندگان',
    lead: 'قیمت بیت‌کوین و چهار کوین بزرگ دیگر، خبرها و برنامهٔ خود شما را زیر نظر دارد و هر وقت چیز مهمی پیش بیاید در تلگرام خبر می‌دهد.',
    headline: 'نگهبانی هوشیار.',
    subline: 'شما پس‌انداز کنید؛ او نگاه می‌کند و هر وقت لازم شد خبر می‌دهد.',
    doesHead: 'چهار کار، نه بیشتر.',
    notHead: 'هرگز نمی‌گوید چه کار کنید.',
    dataHead: 'فقط آنچه خودتان می‌نویسید.',
    live: 'زنده',
    liveAt: 'آخرین اندازه‌گیری',
    d24: '۲۴ ساعت',
    d7: '۷ روز',
    sample: 'گفت‌وگوی نمونه',
    ticker: ['هشدار قیمت', 'خبرها', 'یادآوری برنامه', 'مدت نگهداری', 'خلاصهٔ پس‌انداز', 'آزمون راهبرد', 'بدون توصیهٔ خرید و فروش'],
    buyCmd: '/buy 50',
    tagline: 'نگهبانی هوشیار برای کسانی که بیت‌کوین پس‌انداز می‌کنند. قیمت، خبرها و برنامهٔ شما را زیر نظر دارد و هر وقت چیز مهمی پیش بیاید در تلگرام خبر می‌دهد.',
    open: 'بازکردن در تلگرام',
    openHint: 'در گفت‌وگویی که باز می‌شود «شروع» را بزنید. حساب، ایمیل یا گذرواژه لازم نیست.',
    own: 'نسخهٔ خودتان را راه‌اندازی کنید',
    ownHint: 'این نصب فقط به مالک خود خدمت می‌دهد. کد باز است؛ می‌توانید ربات خودتان را راه‌اندازی کنید.',
    doesTitle: 'چه می‌کند',
    does: [
      ['هشدار قیمت', 'هر ربع ساعت نگاه می‌کند و اگر کوینی در ۱ ساعت، ۲۴ ساعت یا ۷ روز به‌شدت تغییر کند خبر می‌دهد.'],
      ['خبرها', 'خبرهای فوری مانند هک، ورشکستگی و حذف از صرافی را همان لحظه و بقیه را در خلاصهٔ صبح می‌فرستد.'],
      ['یادآوری برنامه', 'روز خرید منظم و روز کامل‌شدن مدت نگهداری خریدهایتان را یادآوری می‌کند.'],
      ['خلاصهٔ پس‌انداز', 'از خریدهایی که می‌نویسید، کل پرداختی، میانگین قیمت خرید و ارزش روز را حساب می‌کند.'],
    ],
    notTitle: 'چه نمی‌کند',
    nots: [
      'نمی‌گوید «الان بخرید» یا «الان بفروشید» و قیمت را پیش‌بینی نمی‌کند.',
      'به هیچ صرافی وصل نمی‌شود. گذرواژه، کلید API یا عبارت بازیابی نمی‌خواهد؛ پیامی که چنین چیزی بخواهد از این ربات نیست.',
      'توصیهٔ سرمایه‌گذاری یا مالیاتی نمی‌کند. هر چه نشان می‌دهد فقط برای آگاهی است.',
    ],
    dataTitle: 'چه چیزی را نگه می‌دارد',
    data: [
      'شمارهٔ گفت‌وگوی تلگرام شما (تا بتواند پیام بفرستد).',
      'خریدهایی که می‌نویسید، روز برنامه و زبان انتخابی شما.',
      'هیچ چیز دیگر: نه نام، نه شمارهٔ تلفن و نه پیام‌هایتان.',
    ],
    forget: 'با نوشتن /forget همهٔ اطلاعات شما پاک و اعلان‌ها متوقف می‌شود.',
    operator: 'گرداننده',
    source: 'کد منبع (MIT)',
    foot: 'ابزاری متن‌باز است و «همان‌گونه که هست» ارائه می‌شود. تصمیم‌ها و پیامدهایشان با خود شماست.',
  },
};

const BUY = { amount: 50, price: 80000, date: '2026-12-03', free: '2027-12-04' };

// Canlı şerit: botun son ölçümü. Hiç ölçüm yoksa gösterilmez (uydurma rakam yazılmaz).
// snapshot: { coins: { kimlik: { price, change24h, change7d } }, at } — eski tek coinlik kayıt da okunur.
function liveStrip(t, f, cfg, snapshot, lang, bot) {
  const coins = snapshot?.coins || (Number.isFinite(snapshot?.price) ? { [cfg.coin]: snapshot } : {});
  const shown = cfg.coins.filter((c) => Number.isFinite(coins[c]?.price));
  if (!shown.length) return '';
  const when = Number.isFinite(snapshot.at)
    ? new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR-u-nu-latn-ca-gregory' : lang, { timeZone: cfg.timezone, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(snapshot.at))
    : '';
  const dir = (v) => (!Number.isFinite(v) || v === 0 ? '' : ` <small aria-hidden="true">${v > 0 ? '▲' : '▼'}</small>`);
  const num = (text, extra = '') => `<td><span class="n">${esc(text)}${extra}</span></td>`;
  const rows = shown.map((c) => `<tr><th scope="row">${esc(symbolOf(c))}</th>${num(f.money(coins[c].price))}${num(f.pct(coins[c].change24h), dir(coins[c].change24h))}${num(f.pct(coins[c].change7d), dir(coins[c].change7d))}</tr>`).join('');
  // Piyasa geneli: yalnızca kaynağı yanıt vermiş olan parçalar.
  const o = snapshot.overview || {};
  const chips = [];
  if (Number.isFinite(o.capChange24h)) chips.push(`<span><i>${bot.capPart('').trim()}</i> <b class="n">${esc(f.pct(o.capChange24h))}${dir(o.capChange24h)}</b></span>`);
  if (Number.isFinite(o.btcDominance)) chips.push(`<span><i>${bot.domPart('').trim()}</i> <b class="n">${esc(f.pct(o.btcDominance).replace(/^[+−]/, ''))}</b></span>`);
  if (Number.isFinite(o.mood)) chips.push(`<span><i>${bot.moodPart('', '').replace(/\/100.*$/, '').trim()}</i> <b class="n">${o.mood}/100</b> <i>${bot.mood[moodKey(o.mood)]}</i></span>`);
  const mood = chips.length ? `<p class="mood reveal">${chips.join('')}</p>` : '';
  return `<div class="live reveal">
<table>
<thead><tr><th scope="col"><span class="dot" aria-hidden="true"></span>${t.live}</th><th scope="col">${esc(cfg.currency.toUpperCase())}</th><th scope="col">${t.d24}</th><th scope="col">${t.d7}</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</div>${mood}${when ? `<p class="livenote"><span dir="auto">${t.liveAt}:</span> <span dir="ltr">${esc(when)} (${esc(cfg.timezone)})</span></p>` : ''}`;
}

// Öbür sayfaların (test masası) alt bilgisi aynı metinleri kullanır.
export const siteText = (lang) => TEXT[lang] || TEXT.tr;

// lang: sayfanın dili; market: botun son ölçümü ({ coins, at }) ya da null.
export function landingPage(cfg, { lang = cfg.lang, market = null } = {}) {
  const L = LANGS.includes(lang) ? lang : 'tr';
  const t = TEXT[L];
  const desk = deskText(L);
  const bot = strings(L);
  const f = formatters({ ...cfg, lang: L });
  const shared = cfg.publicMode && cfg.botUsername;
  const href = shared ? `https://t.me/${cfg.botUsername}` : REPO;
  const no = (i) => String(i + 1).padStart(2, '0');
  const plain = (s) => s.replace(/^[^\p{L}<]+/u, '');
  const saved = bot.buySaved({ date: BUY.date, amount: f.money(BUY.amount), qty: f.qty(BUY.amount / BUY.price), free: BUY.free });
  const ticker = t.ticker.map((x) => `<span>${x}</span>`).join('');
  return `<!doctype html>
<html lang="${L}" dir="${L === 'fa' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#040405">
<title>${t.title}</title>
<meta name="description" content="${attr(t.tagline)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="/${l}">`).join('')}
<style>${CSS}</style>
</head>
<body>
<main>
<div class="bar">${MARK}<b>${t.title}</b><a class="nv" href="/${L}/test">${desk.navTest}</a>
<nav class="langs" aria-label="Language">${LANGS.map((l) => `<a href="/${l}" lang="${l}" hreflang="${l}" title="${NAMES[l]}"${l === L ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav></div>

<div class="hero">
<div>
<p class="kicker">${t.heroKicker}</p>
<h1>${t.headline}</h1>
<p class="italic">${t.subline}</p>
<p class="lead">${t.lead}</p>
<a class="cta" href="${attr(href)}" rel="noopener">${shared ? t.open : t.own} <span class="arr" aria-hidden="true">→</span></a>
<p class="hint">${shared ? t.openHint : t.ownHint}</p>
</div>
<div class="panel chat" aria-label="${t.sample}">
<div class="head"><span class="dot" aria-hidden="true"></span>${t.sample}</div>
<div class="b">${plain(bot.alertDown(bot.window.day, f.abs(-8.2)))}</div>
<div class="b">${plain(bot.planSoon)}</div>
<div class="b u">${t.buyCmd}</div>
<div class="b">${saved}</div>
</div>
</div>

${liveStrip(t, f, cfg, market, L, bot)}

<div class="tick" aria-hidden="true"><div>${ticker}${ticker}${ticker}${ticker}</div></div>

<section>
<p class="kicker">01 · ${t.doesTitle}</p>
<h2>${t.doesHead}</h2>
<div class="grid">${t.does.map(([k, v], i) => `<div class="panel reveal"><span class="no">${no(i)}</span><h3>${k}</h3><p>${v}</p></div>`).join('')}</div>
</section>

<section class="cols">
<div class="reveal">
<p class="kicker">02 · ${t.notTitle}</p>
<h2>${t.notHead}</h2>
<ul class="nots">${t.nots.map((x) => `<li>${x}</li>`).join('')}</ul>
</div>
<div class="reveal">
<p class="kicker">03 · ${t.dataTitle}</p>
<h2>${t.dataHead}</h2>
<ul class="data">${t.data.map((x) => `<li>${x}</li>`).join('')}</ul>
<p class="note">${t.forget}</p>
</div>
</section>

<section class="reveal">
<p class="kicker">04 · ${desk.kicker}</p>
<h2>${desk.h1}</h2>
<p class="lead">${desk.lead}</p>
<a class="cta" href="/${L}/test">${desk.navTest} <span class="arr" aria-hidden="true">→</span></a>
<p class="hint">${desk.promise}</p>
</section>
</main>

<footer><div>
${cfg.operator ? `<p>${t.operator}: ${esc(cfg.operator)}</p>` : ''}
<p><a href="${REPO}" rel="noopener">${t.source}</a></p>
<p>${t.foot}</p>
</div></footer>
</body>
</html>`;
}

// Tarayıcının dil tercihinden sayfa dilini seçer; eşleşme yoksa kurulumun dili.
export function preferredLang(header, fallback) {
  const wanted = String(header || '').split(',')
    .map((part) => { const [tag, q] = part.trim().split(';q='); return { base: tag.toLowerCase().split('-')[0], q: q === undefined ? 1 : Number(q) || 0 }; })
    .sort((a, b) => b.q - a.q);
  return wanted.find((w) => LANGS.includes(w.base))?.base || fallback;
}
