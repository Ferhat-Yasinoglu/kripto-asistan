// Tanıtım sayfası (GET /). Betik, izleme kodu ya da dış kaynak içermez; metinler sabittir,
// yapılandırmadan gelen değerler kaçışlanır. Görünüm Pusula'nın tanıtım sayfasının
// («SEYİR») tasarım dilini izler: her zaman koyu; siyah, altın ve tek bir işaret rengi (kor); serif
// başlıklar, eş aralıklı küçük etiketler, altın kareli zemin ve köşe işaretli paneller. Hareket yoktur.

import { esc } from './i18n.js';

const REPO = 'https://github.com/Ferhat-Yasinoglu/kripto-asistan';
const attr = (s) => esc(s).replace(/"/g, '&quot;');

const TEXT = {
  tr: {
    title: 'Kripto Asistan',
    kicker: 'Fiyat · Haber · Plan',
    heroKicker: 'Biriktirenler için',
    lead: 'Bitcoin fiyatını, haberleri ve senin planını izler; önemli bir şey olduğunda Telegram’dan haber verir.',
    headline: 'Sakin bir nöbetçi.',
    subline: 'Sen biriktir; o izlesin, gerektiğinde haber versin.',
    doesHead: 'Dört iş, başka bir şey değil.',
    notHead: 'Sana ne yapacağını söylemez.',
    dataHead: 'Yalnızca senin yazdıkların.',
    tagline: 'Bitcoin biriktirenler için sakin bir nöbetçi. Fiyatı, haberleri ve senin planını izler; önemli bir şey olduğunda Telegram’dan haber verir.',
    open: 'Telegram’da aç',
    openHint: 'Açılan sohbette «Başlat»a bas. Hesap, e-posta ya da şifre gerekmez.',
    own: 'Kendi kopyanı kur',
    ownHint: 'Bu kurulum yalnızca sahibine hizmet veriyor. Kod açık; kendi botunu kurabilirsin.',
    doesTitle: 'Ne yapar',
    does: [
      ['Fiyat uyarısı', 'Fiyat 24 saatte ya da 7 günde sert oynarsa bir kez haber verir.'],
      ['Haberler', 'Vergi, yasa ve borsa haberlerini aynı gün; kalanını haftada bir gönderir.'],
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
      'Senin yazdığın alımlar ve seçtiğin plan günü.',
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
    lead: 'It watches the Bitcoin price, the news and your own plan, and tells you on Telegram when something matters.',
    headline: 'A calm watchdog.',
    subline: 'You save; it watches and tells you when something matters.',
    doesHead: 'Four jobs, nothing else.',
    notHead: 'It never tells you what to do.',
    dataHead: 'Only what you type.',
    tagline: 'A calm watchdog for people who save in Bitcoin. It watches the price, the news and your own plan, and tells you on Telegram when something matters.',
    open: 'Open in Telegram',
    openHint: 'Press “Start” in the chat that opens. No account, email or password needed.',
    own: 'Run your own copy',
    ownHint: 'This deployment serves only its owner. The code is open; you can run your own bot.',
    doesTitle: 'What it does',
    does: [
      ['Price alerts', 'Tells you once when the price moves sharply within 24 hours or 7 days.'],
      ['News', 'Tax, regulation and exchange headlines the same day; the rest once a week.'],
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
      'The purchases you type and the plan day you choose.',
      'Nothing else: no name, phone number or messages.',
    ],
    forget: 'Send /forget to the bot to delete everything and stop notifications.',
    operator: 'Operated by',
    source: 'Source code (MIT)',
    foot: 'An open-source tool, provided “as is”. Your decisions and their results are your own.',
  },
};

const MARK = '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke="#8c6a1e"/><circle cx="24" cy="24" r="16.5" stroke="#2e281b"/><path d="M24 1v5M24 42v5M1 24h5M42 24h5" stroke="#d4a840"/><path d="m24 9 4 15-4 15-4-15z" fill="#1a1712" stroke="#8c6a1e"/><path d="m24 9 4 15h-8z" fill="#ffd36e"/><circle cx="24" cy="24" r="1.6" fill="#040405" stroke="#ffd36e"/></svg>';

const CSS = `
:root{color-scheme:dark;--void:#040405;--hull:#0a0a0c;--deck:#111013;--bezel:#1a1712;--rule:#2e281b;--rule-soft:#1d1a13;--graticule:rgba(212,168,64,.07);--gold-deep:#6b4a12;--gold-lo:#8c6a1e;--gold:#d4a840;--gold-hi:#ffd36e;--foam:#f7f0df;--mist:#bfb293;--mist-dim:#8a7e64;--ember:#ff7a45;--serif:ui-serif,"New York","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,Roboto,sans-serif;--mono:ui-monospace,"JetBrains Mono","Fira Code","SF Mono",Menlo,Consolas,monospace}
*{box-sizing:border-box}
html{background:var(--void)}
body{margin:0;background:var(--void);color:var(--foam);font:16px/1.6 var(--sans);-webkit-font-smoothing:antialiased;position:relative;isolation:isolate;min-height:100vh}
body::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(to right,var(--graticule) 1px,transparent 1px),linear-gradient(to bottom,var(--graticule) 1px,transparent 1px);background-size:48px 48px}
body::before{content:"";position:absolute;inset:0 0 auto;height:44rem;z-index:-1;pointer-events:none;background:radial-gradient(60rem 30rem at 50% -8rem,rgba(212,168,64,.13),transparent 70%)}
main{max-width:68rem;margin:0 auto;padding:0 16px}
.bar{display:flex;align-items:center;gap:12px;padding:20px 0;border-bottom:1px solid var(--rule-soft)}
.bar b{font:500 1.25rem/1 var(--serif);letter-spacing:-.01em}
.bar .kicker{margin-left:auto;text-align:right}
.kicker{font:12px/1.4 var(--mono);font-variant-numeric:tabular-nums;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin:0}
.hero{padding:72px 0 64px;max-width:52rem}
h1{font:500 clamp(2.375rem,.95rem + 5.8vw,5.25rem)/.98 var(--serif);letter-spacing:-.02em;text-wrap:balance;margin:16px 0 20px}
.italic{font:italic clamp(1.125rem,.9rem + 1vw,1.6rem)/1.2 var(--serif);color:var(--gold-hi);margin:0 0 24px;text-wrap:balance}
.lead{font-size:clamp(1rem,.94rem + .3vw,1.125rem);color:var(--mist);max-width:40rem;margin:0 0 32px;text-wrap:pretty}
.cta{display:inline-flex;align-items:center;gap:10px;min-height:48px;padding:12px 26px;border-radius:999px;background:linear-gradient(180deg,var(--gold-hi),var(--gold));color:#1a1206;font-weight:650;text-decoration:none;box-shadow:0 0 0 1px rgba(255,211,110,.5),0 8px 32px -8px rgba(212,168,64,.55)}
.cta:hover{background:var(--gold-hi)}
.cta:focus-visible,a:focus-visible{outline:none;box-shadow:0 0 0 2px var(--void),0 0 0 4px var(--gold-hi)}
.hint{font-size:.875rem;color:var(--mist-dim);margin:16px 0 0;max-width:34rem}
section{padding:48px 0;border-top:1px solid var(--rule-soft)}
h2{font:500 clamp(1.75rem,1.25rem + 2vw,2.75rem)/1.04 var(--serif);letter-spacing:-.02em;margin:10px 0 28px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.panel{position:relative;background:var(--deck);border:1px solid var(--rule);border-radius:20px;padding:24px;box-shadow:0 24px 64px -28px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,228,160,.06)}
.panel::before{--b:10px;--c:var(--gold);content:"";position:absolute;inset:-1px;pointer-events:none;background:linear-gradient(var(--c),var(--c)) top left/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) top left/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) top right/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) top right/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) bottom left/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) bottom left/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) bottom right/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) bottom right/1px var(--b) no-repeat}
.panel .no{font:600 13px/1 var(--mono);letter-spacing:.06em;color:var(--gold-lo);font-variant-numeric:tabular-nums}
.panel h3{font:600 1.25rem/1.25 var(--sans);margin:14px 0 8px}
.panel p{margin:0;color:var(--mist)}
.cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px}
ul{margin:0;padding:0;list-style:none}
li{position:relative;padding:14px 0 14px 30px;border-top:1px solid var(--rule);color:var(--mist)}
li:last-child{border-bottom:1px solid var(--rule)}
li::before{position:absolute;left:2px;top:14px;font:600 13px/1.85 var(--mono)}
.nots li::before{content:"✕";color:var(--ember)}
.data li::before{content:"—";color:var(--gold)}
.note{margin:20px 0 0;padding:14px 18px;border:1px dashed var(--gold-lo);border-radius:12px;background:var(--bezel);color:var(--foam);font-size:.9375rem}
footer{margin-top:16px;background:var(--hull);border-top:1px solid var(--rule)}
footer div{max-width:68rem;margin:0 auto;padding:32px 16px 40px;color:var(--mist-dim);font-size:.875rem}
footer p{margin:0 0 6px}
a{color:var(--gold-hi)}
@media (min-width:40rem){main,footer div{padding-left:24px;padding-right:24px}}
@media (min-width:64rem){main,footer div{padding-left:32px;padding-right:32px}.hero{padding:112px 0 96px}section{padding:72px 0}}
@media (max-width:44rem){.grid,.cols{grid-template-columns:1fr}.cols{gap:40px}.bar .kicker{display:none}.hero{padding:48px 0}}
`;

export function landingPage(cfg) {
  const t = TEXT[cfg.lang] || TEXT.tr;
  const shared = cfg.publicMode && cfg.botUsername;
  const href = shared ? `https://t.me/${cfg.botUsername}` : REPO;
  const no = (i) => String(i + 1).padStart(2, '0');
  return `<!doctype html>
<html lang="${cfg.lang === 'en' ? 'en' : 'tr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#040405">
<title>${t.title}</title>
<meta name="description" content="${attr(t.tagline)}">
<style>${CSS}</style>
</head>
<body>
<main>
<div class="bar">${MARK}<b>${t.title}</b><p class="kicker">${t.kicker}</p></div>

<div class="hero">
<p class="kicker">${t.heroKicker}</p>
<h1>${t.headline}</h1>
<p class="italic">${t.subline}</p>
<p class="lead">${t.lead}</p>
<a class="cta" href="${attr(href)}" rel="noopener">${shared ? t.open : t.own} <span aria-hidden="true">→</span></a>
<p class="hint">${shared ? t.openHint : t.ownHint}</p>
</div>

<section>
<p class="kicker">01 · ${t.doesTitle}</p>
<h2>${t.doesHead}</h2>
<div class="grid">${t.does.map(([k, v], i) => `<div class="panel"><span class="no">${no(i)}</span><h3>${k}</h3><p>${v}</p></div>`).join('')}</div>
</section>

<section class="cols">
<div>
<p class="kicker">02 · ${t.notTitle}</p>
<h2>${t.notHead}</h2>
<ul class="nots">${t.nots.map((x) => `<li>${x}</li>`).join('')}</ul>
</div>
<div>
<p class="kicker">03 · ${t.dataTitle}</p>
<h2>${t.dataHead}</h2>
<ul class="data">${t.data.map((x) => `<li>${x}</li>`).join('')}</ul>
<p class="note">${t.forget}</p>
</div>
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
