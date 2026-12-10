// Tanıtım sayfası (GET /). Betik, izleme kodu ya da dış kaynak içermez; metinler sabittir,
// yapılandırmadan gelen değerler kaçışlanır. Görünüm Pusula'nın tanıtım sayfasının
// («SEYİR») tasarım dilini izler: her zaman koyu; siyah, altın ve tek bir işaret rengi (kor); serif
// başlıklar, eş aralıklı küçük etiketler, altın kareli zemin ve köşe işaretli paneller. Hareket yoktur.

import { esc, strings, formatters, LANGS } from './i18n.js';
import { symbolOf } from './config.js';
import { moodKey } from './overview.js';

const REPO = 'https://github.com/Ferhat-Yasinoglu/kripto-asistan';
const attr = (s) => esc(s).replace(/"/g, '&quot;');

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
    ticker: ['Fiyat uyarısı', 'Haberler', 'Plan hatırlatması', 'Bekleme süresi', 'Birikim özeti', 'Al-sat önerisi yok'],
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
    ticker: ['Price alerts', 'News', 'Plan reminders', 'Holding period', 'Savings summary', 'No buy or sell calls'],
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
    ticker: ['Kursmeldungen', 'Nachrichten', 'Spartag-Erinnerung', 'Haltefrist', 'Übersicht', 'Keine Kauf- oder Verkaufstipps'],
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
    ticker: ['هشدار قیمت', 'خبرها', 'یادآوری برنامه', 'مدت نگهداری', 'خلاصهٔ پس‌انداز', 'بدون توصیهٔ خرید و فروش'],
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

// Pusula işareti: dış halka ağır ağır döner, ibre kuzeyi arar gibi salınır (yalnızca transform).
const MARK = '<svg class="mark" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true"><g class="ring"><circle cx="24" cy="24" r="21" stroke="#8c6a1e"/><path d="M24 1v5M24 42v5M1 24h5M42 24h5" stroke="#d4a840"/><path d="M7.7 7.7l2.5 2.5M37.8 37.8l2.5 2.5M40.3 7.7l-2.5 2.5M10.2 37.8l-2.5 2.5" stroke="#6b4a12"/></g><circle cx="24" cy="24" r="16.5" stroke="#2e281b"/><g class="needle"><path d="m24 9 4 15-4 15-4-15z" fill="#1a1712" stroke="#8c6a1e"/><path d="m24 9 4 15h-8z" fill="#ffd36e"/></g><circle cx="24" cy="24" r="1.6" fill="#040405" stroke="#ffd36e"/></svg>';

const NAMES = { tr: 'Türkçe', de: 'Deutsch', en: 'English', fa: 'فارسی' };

// Hareket kuralları Pusula'nın tanıtım sayfasındaki gibidir: yalnızca transform ve opacity oynar,
// parlamalar hareket etmez, «hareketi azalt» tercihi her şeyi durdurur. Betik yoktur.
const CSS = `
:root{color-scheme:dark;--void:#040405;--hull:#0a0a0c;--deck:#111013;--bezel:#1a1712;--rule:#2e281b;--rule-soft:#1d1a13;--graticule:rgba(212,168,64,.07);--gold-deep:#6b4a12;--gold-lo:#8c6a1e;--gold:#d4a840;--gold-hi:#ffd36e;--foam:#f7f0df;--mist:#bfb293;--mist-dim:#8a7e64;--ember:#ff7a45;--serif:ui-serif,"New York","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,Roboto,sans-serif;--mono:ui-monospace,"JetBrains Mono","Fira Code","SF Mono",Menlo,Consolas,monospace;--ease:cubic-bezier(.16,1,.3,1)}
*{box-sizing:border-box}
html{background:var(--void);overflow-x:clip}
body{margin:0;background:var(--void);color:var(--foam);font:16px/1.6 var(--sans);-webkit-font-smoothing:antialiased;position:relative;isolation:isolate;min-height:100vh;overflow-x:hidden}
body::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(to right,var(--graticule) 1px,transparent 1px),linear-gradient(to bottom,var(--graticule) 1px,transparent 1px);background-size:48px 48px}
body::before{content:"";position:absolute;inset:0 0 auto;height:44rem;z-index:-1;pointer-events:none;background:radial-gradient(60rem 30rem at 50% -8rem,rgba(212,168,64,.14),transparent 70%);animation:breathe 7s ease-in-out infinite alternate}
main{max-width:72rem;margin:0 auto;padding:0 16px}
.bar{display:flex;align-items:center;gap:12px;padding:18px 0;border-bottom:1px solid var(--rule-soft);position:relative;overflow-x:clip}
.bar::after{content:"";position:absolute;inset-inline-start:0;bottom:0;width:120px;height:1px;background:linear-gradient(90deg,transparent,var(--gold-hi),transparent);animation:comet 9s linear infinite}
.bar b{font:500 1.25rem/1 var(--serif);letter-spacing:-.01em}
.mark{flex:none}
.mark .ring{transform-origin:24px 24px;animation:spin 60s linear infinite}
.mark .needle{transform-origin:24px 24px;animation:seek 6s ease-in-out infinite}
.langs{margin-inline-start:auto;display:flex;gap:4px}
.langs a{font:12px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;text-decoration:none;color:var(--mist);padding:9px 10px;border-radius:999px;border:1px solid transparent;transition:color .18s,border-color .18s}
.langs a:hover{color:var(--gold-hi);border-color:var(--rule)}
.langs a[aria-current]{color:var(--gold-hi);border-color:var(--gold-lo);background:var(--bezel)}
.kicker{font:12px/1.4 var(--mono);font-variant-numeric:tabular-nums;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin:0}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,26rem);gap:56px;align-items:center;padding:72px 0 56px;position:relative}
.hero>div>*{animation:rise .9s var(--ease) backwards}
.hero>div>:nth-child(2){animation-delay:.08s}.hero>div>:nth-child(3){animation-delay:.16s}.hero>div>:nth-child(4){animation-delay:.24s}.hero>div>:nth-child(5){animation-delay:.32s}.hero>div>:nth-child(6){animation-delay:.4s}
h1{font:500 clamp(2.375rem,.95rem + 5.8vw,5.25rem)/.98 var(--serif);letter-spacing:-.02em;text-wrap:balance;margin:16px 0 20px}
.italic{font:italic clamp(1.125rem,.9rem + 1vw,1.6rem)/1.2 var(--serif);color:var(--gold-hi);margin:0 0 24px;text-wrap:balance}
.lead{font-size:clamp(1rem,.94rem + .3vw,1.125rem);color:var(--mist);max-width:40rem;margin:0 0 32px;text-wrap:pretty}
.cta{position:relative;display:inline-flex;align-items:center;gap:10px;min-height:48px;padding:12px 26px;border-radius:999px;background:linear-gradient(180deg,var(--gold-hi),var(--gold));color:#1a1206;font-weight:650;text-decoration:none;transition:transform .18s var(--ease)}
.cta::before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 1px rgba(255,211,110,.5),0 8px 32px -8px rgba(212,168,64,.75);animation:pulse 3.2s ease-in-out infinite}
.cta:hover{transform:translateY(-2px)}
.cta:active{transform:translateY(0) scale(.98)}
.cta .arr{display:inline-block;transition:transform .18s var(--ease)}
.cta:hover .arr{transform:translateX(4px)}
[dir=rtl] .bar::after{animation-name:cometr}
[dir=rtl] .cta .arr{transform:scaleX(-1)}
[dir=rtl] .cta:hover .arr{transform:scaleX(-1) translateX(4px)}
.cta:focus-visible,a:focus-visible{outline:none;box-shadow:0 0 0 2px var(--void),0 0 0 4px var(--gold-hi)}
.hint{font-size:.875rem;color:var(--mist-dim);margin:16px 0 0;max-width:34rem}
.panel{position:relative;background:var(--deck);border:1px solid var(--rule);border-radius:20px;padding:24px;box-shadow:0 24px 64px -28px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,228,160,.06)}
.panel::before{--b:10px;--c:var(--gold);content:"";position:absolute;inset:-1px;pointer-events:none;background:linear-gradient(var(--c),var(--c)) top left/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) top left/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) top right/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) top right/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) bottom left/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) bottom left/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) bottom right/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) bottom right/1px var(--b) no-repeat;transition:transform .7s var(--ease)}
.panel:hover::before{transform:scale(1.025)}
.chat{display:flex;flex-direction:column;gap:10px;padding:18px;animation:rise 1s var(--ease) .3s backwards}
.chat .head{display:flex;align-items:center;gap:10px;padding-bottom:14px;border-bottom:1px solid var(--rule);font:12px/1 var(--mono);letter-spacing:.06em;color:var(--mist)}
.dot{position:relative;flex:none;width:9px;height:9px;border-radius:50%;background:var(--gold-hi)}
.dot::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1px solid var(--gold-hi);animation:ping 2.4s ease-out infinite}
.b{max-width:88%;padding:10px 14px;border-radius:14px;border:1px solid var(--rule);background:var(--bezel);font-size:.9375rem;line-height:1.45;white-space:pre-line;animation:12s linear infinite both}
.b b{font-weight:650}
.b.u{align-self:flex-end;background:rgba(212,168,64,.16);border-color:var(--gold-lo);color:var(--gold-hi);font:.875rem/1.45 var(--mono);direction:ltr}
.b:nth-of-type(2){animation-name:m1}.b:nth-of-type(3){animation-name:m2}.b:nth-of-type(4){animation-name:m3}.b:nth-of-type(5){animation-name:m4}
.live{margin:0 0 8px;border:1px solid var(--rule);border-radius:20px;background:var(--hull);overflow:hidden;position:relative}
.live::after{content:"";position:absolute;top:0;bottom:0;width:30%;inset-inline-start:0;background:linear-gradient(90deg,transparent,rgba(255,211,110,.07),transparent);animation:sweep 6s cubic-bezier(.37,0,.63,1) infinite;pointer-events:none}
.live table{width:100%;border-collapse:collapse}
.live th,.live td{padding:13px 22px;text-align:start;border-top:1px solid var(--rule-soft)}
.live thead th{border-top:0;font:12px/1.3 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--mist-dim);font-weight:400}
.live thead th:first-child{color:var(--gold-hi);letter-spacing:.14em;white-space:nowrap}
.live thead .dot{display:inline-block;margin-inline-end:10px;vertical-align:middle}
.live tbody th{font:600 .9375rem/1 var(--mono);letter-spacing:.06em;color:var(--gold)}
.live .n{display:inline-block;font:600 clamp(.95rem,.8rem + .6vw,1.3rem)/1.1 var(--mono);font-variant-numeric:tabular-nums;color:var(--foam);direction:ltr;unicode-bidi:isolate;white-space:nowrap}
.live .n small{font-size:.7em;color:var(--gold)}
.live tbody tr{transition:background-color .18s}
.live tbody tr:hover{background:rgba(212,168,64,.05)}
.mood{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.mood span{display:inline-flex;align-items:baseline;gap:8px;padding:9px 14px;border:1px solid var(--rule);border-radius:999px;background:var(--hull);font-size:.875rem;color:var(--mist)}
.mood i{font-style:normal}
.mood .n{font:600 .9375rem/1 var(--mono);color:var(--foam);direction:ltr;unicode-bidi:isolate}
.mood .n small{font-size:.7em;color:var(--gold)}
.livenote{font:12px/1.4 var(--mono);color:var(--mist-dim);margin:0 0 8px;letter-spacing:.04em}
.tick{overflow:hidden;border-block:1px solid var(--rule-soft);margin:40px 0 0;padding:14px 0;direction:ltr;mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.tick div{display:flex;gap:40px;width:max-content;animation:marquee 38s linear infinite}
.tick span{font:12px/1 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--mist-dim);white-space:nowrap;display:flex;align-items:center;gap:40px}
.tick span::after{content:"";width:5px;height:5px;transform:rotate(45deg);background:var(--gold-lo)}
section{padding:56px 0;border-top:1px solid var(--rule-soft)}
.tick+section{border-top:0}
h2{font:500 clamp(1.75rem,1.25rem + 2vw,2.75rem)/1.04 var(--serif);letter-spacing:-.02em;margin:10px 0 28px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.grid .panel{transition:transform .28s var(--ease),border-color .28s}
.grid .panel:hover{transform:translateY(-4px);border-color:var(--gold-lo)}
.panel .no{font:600 13px/1 var(--mono);letter-spacing:.06em;color:var(--gold-lo);font-variant-numeric:tabular-nums}
.panel h3{font:600 1.25rem/1.25 var(--sans);margin:14px 0 8px}
.panel p{margin:0;color:var(--mist)}
.cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px}
ul{margin:0;padding:0;list-style:none}
li{position:relative;padding-block:14px;padding-inline-start:30px;border-top:1px solid var(--rule);color:var(--mist)}
li:last-child{border-bottom:1px solid var(--rule)}
li::before{position:absolute;inset-inline-start:2px;top:14px;font:600 13px/1.85 var(--mono)}
.nots li::before{content:"✕";color:var(--ember)}
.data li::before{content:"—";color:var(--gold)}
.note{margin:20px 0 0;padding:14px 18px;border:1px dashed var(--gold-lo);border-radius:12px;background:var(--bezel);color:var(--foam);font-size:.9375rem}
footer{margin-top:16px;background:var(--hull);border-top:1px solid var(--rule)}
footer div{max-width:72rem;margin:0 auto;padding:32px 16px 40px;color:var(--mist-dim);font-size:.875rem}
footer p{margin:0 0 6px}
a{color:var(--gold-hi)}
:lang(fa){letter-spacing:0!important;font-style:normal!important}
:lang(fa) h1,:lang(fa) h2,:lang(fa) .bar b,:lang(fa) .italic{font-family:var(--sans);font-weight:700}
:lang(fa) h1{line-height:1.25}
:lang(fa) .kicker,:lang(fa) .tick span,:lang(fa) .live thead th,:lang(fa) .chat .head,:lang(fa) .livenote,:lang(fa) .italic{font-family:var(--sans)}
:lang(fa) .kicker,:lang(fa) .tick span,:lang(fa) .live thead th{font-size:13px}
@keyframes rise{from{opacity:0;transform:translateY(18px)}}
@keyframes breathe{from{opacity:.55}to{opacity:1}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes seek{0%,100%{transform:rotate(-7deg)}22%{transform:rotate(9deg)}45%{transform:rotate(-3deg)}68%{transform:rotate(5deg)}85%{transform:rotate(-1deg)}}
@keyframes comet{from{transform:translateX(-140px)}to{transform:translateX(min(100vw,72rem))}}
@keyframes cometr{from{transform:translateX(140px)}to{transform:translateX(max(-100vw,-72rem))}}
@keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes ping{from{opacity:.9;transform:scale(.4)}to{opacity:0;transform:scale(1.5)}}
@keyframes sweep{from{transform:translateX(-120%)}to{transform:translateX(460%)}}
@keyframes marquee{to{transform:translateX(-50%)}}
@keyframes m1{0%,3%{opacity:0;transform:translateY(8px)}7%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@keyframes m2{0%,18%{opacity:0;transform:translateY(8px)}22%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@keyframes m3{0%,36%{opacity:0;transform:translateY(8px)}40%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@keyframes m4{0%,50%{opacity:0;transform:translateY(8px)}54%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@supports (animation-timeline:view()){
.reveal{animation:rise linear both;animation-timeline:view();animation-range:entry 0% entry 55%}
}
@media (min-width:40rem){main,footer div{padding-left:24px;padding-right:24px}}
@media (min-width:64rem){main,footer div{padding-left:32px;padding-right:32px}.hero{padding:104px 0 72px}section{padding:80px 0}}
@media (max-width:60rem){.hero{grid-template-columns:1fr;gap:40px;padding:48px 0 40px}.chat{max-width:30rem}}
@media (max-width:44rem){.grid,.cols{grid-template-columns:1fr}.cols{gap:40px}.live th,.live td{padding:12px 10px}.live th:first-child{padding-inline-start:16px}.langs a{padding:9px 7px}.bar b{display:none}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;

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

// lang: sayfanın dili; market: botun son ölçümü ({ coins, at }) ya da null.
export function landingPage(cfg, { lang = cfg.lang, market = null } = {}) {
  const L = LANGS.includes(lang) ? lang : 'tr';
  const t = TEXT[L];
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
<div class="bar">${MARK}<b>${t.title}</b>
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
