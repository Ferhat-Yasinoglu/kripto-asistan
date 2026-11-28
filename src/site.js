// Tanıtım sayfası (GET /). Betik, izleme kodu ya da dış kaynak içermez; metinler sabittir,
// yapılandırmadan gelen değerler kaçışlanır.

import { esc } from './i18n.js';

const REPO = 'https://github.com/Ferhat-Yasinoglu/kripto-asistan';
const attr = (s) => esc(s).replace(/"/g, '&quot;');

const TEXT = {
  tr: {
    title: 'Kripto Asistan',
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

export function landingPage(cfg) {
  const t = TEXT[cfg.lang] || TEXT.tr;
  const shared = cfg.publicMode && cfg.botUsername;
  const href = shared ? `https://t.me/${cfg.botUsername}` : REPO;
  return `<!doctype html>
<html lang="${cfg.lang === 'en' ? 'en' : 'tr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${attr(t.tagline)}">
<style>
:root{--bg:#f6f4ee;--ink:#17201c;--mute:#5a655f;--line:#dcd8cc;--card:#fffdf8;--accent:#0f6b4f;--on:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#101613;--ink:#e9ede9;--mute:#9aa7a0;--line:#26302b;--card:#161e1a;--accent:#4fc79a;--on:#08120e}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:44rem;margin:0 auto;padding:4.5rem 1.4rem 3rem}
h1{font:600 2.6rem/1.1 ui-serif,Georgia,"Times New Roman",serif;letter-spacing:-.01em;margin:0 0 1rem}
h2{font-size:.82rem;letter-spacing:.09em;text-transform:uppercase;color:var(--mute);margin:3rem 0 .9rem}
p{margin:0 0 1rem}
.lead{font-size:1.2rem;color:var(--mute);max-width:36rem}
.cta{display:inline-block;margin:1.4rem 0 .6rem;padding:.95rem 1.7rem;border-radius:.7rem;background:var(--accent);color:var(--on);font-weight:650;font-size:1.1rem;text-decoration:none}
.cta:focus-visible,a:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.hint{color:var(--mute);font-size:.95rem}
dl{margin:0;border-top:1px solid var(--line)}
dl div{display:grid;grid-template-columns:11rem 1fr;gap:1rem;padding:.85rem 0;border-bottom:1px solid var(--line)}
dt{font-weight:650}dd{margin:0;color:var(--mute)}
ul{margin:0;padding:0;list-style:none}
li{padding:.6rem 0 .6rem 1.5rem;border-bottom:1px solid var(--line);position:relative}
li::before{content:"–";position:absolute;left:0;color:var(--mute)}
.box{background:var(--card);border:1px solid var(--line);border-radius:.8rem;padding:1.1rem 1.3rem;margin-top:1rem}
footer{margin-top:3.5rem;color:var(--mute);font-size:.92rem}
a{color:var(--accent)}
@media (max-width:34rem){main{padding-top:3rem}h1{font-size:2.1rem}dl div{grid-template-columns:1fr;gap:.15rem}}
</style>
</head>
<body>
<main>
<h1>${t.title}</h1>
<p class="lead">${t.tagline}</p>
<a class="cta" href="${attr(href)}" rel="noopener">${shared ? t.open : t.own}</a>
<p class="hint">${shared ? t.openHint : t.ownHint}</p>

<h2>${t.doesTitle}</h2>
<dl>${t.does.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>

<h2>${t.notTitle}</h2>
<ul>${t.nots.map((x) => `<li>${x}</li>`).join('')}</ul>

<h2>${t.dataTitle}</h2>
<ul>${t.data.map((x) => `<li>${x}</li>`).join('')}</ul>
<p class="box">${t.forget}</p>

<footer>
${cfg.operator ? `<p>${t.operator}: ${esc(cfg.operator)}</p>` : ''}
<p><a href="${REPO}" rel="noopener">${t.source}</a></p>
<p>${t.foot}</p>
</footer>
</main>
</body>
</html>`;
}
