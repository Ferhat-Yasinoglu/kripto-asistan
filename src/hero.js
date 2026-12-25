// Sayfanın açılışı: yapay zekâya soru kutusu, coinlerin son 7 gününü tek grafikte gösteren çizgiler,
// korku-açgözlülük ölçeği ve günün kısa yorumu.

import { esc } from './i18n.js';
import { attr } from './shell.js';
import { symbolOf } from './config.js';
import { moodKey } from './overview.js';
import { MAX_QUESTION, BRIEF_MAX_AGE } from './assistant.js';
import { computeSavings, savingsQuery, savingsText } from './savings.js';

export const TEXT = {
  en: {
    h1: 'What is crypto doing today?', sub: 'Ask, calculate, stay informed.',
    label: 'Ask the assistant', place: 'Type your question here', send: 'Ask', nav: 'Ask',
    tries: (m) => ['What happened in the market today?', `What if I had saved ${m} a month in Bitcoin for 5 years?`, 'What does the fear and greed index mean?'],
    trySr: 'Example questions',
    privacy: (to) => `Answers are written by an AI (${to}) and can be wrong. Your question is not stored on this site; do not type personal details. No buy or sell advice.`,
    pusula: 'Pusula, which passes it to an AI provider; Cloudflare as backup', cloudflare: 'Cloudflare Workers AI',
    asked: 'Your question', answer: 'Answer', by: (x) => `Written by AI via ${x}. It can be wrong; not investment advice.`,
    calc: 'Calculated from real past prices', seeCalc: 'See the full calculation',
    errors: {
      empty: 'Type a question first.', long: `Please keep the question under ${MAX_QUESTION} characters.`,
      off: 'The assistant is not switched on here yet.', busy: 'That was quick. Wait a minute, then ask again.',
      limit: 'Today’s free questions are used up. The assistant is back tomorrow; prices, news and the calculator keep working.',
      failed: 'The AI did not answer. Try again in a moment.',
    },
    brief: 'Today in short', briefBy: (ago) => `Written by AI from the prices and headlines on this page, ${ago}. It can be wrong.`,
    week: 'Last 7 days', weekNote: 'Each line starts at 0% and shows how far the price has moved since.',
    mood: 'Fear and greed, 0 to 100',
  },
  tr: {
    h1: 'Kriptoda bugün ne oluyor?', sub: 'Sor, hesapla, haberdar ol.',
    label: 'Asistana sor', place: 'Sorunu buraya yaz', send: 'Sor', nav: 'Sor',
    tries: (m) => ['Bugün piyasada ne oldu?', `Her ay ${m} Bitcoin alsaydım 5 yılda ne olurdu?`, 'Korku ve açgözlülük endeksi ne demek?'],
    trySr: 'Örnek sorular',
    privacy: (to) => `Yanıtları yapay zekâ yazar (${to}) ve yanılabilir. Sorun bu sitede saklanmaz; kişisel bilgi yazma. Al ya da sat tavsiyesi vermez.`,
    pusula: 'Pusula üzerinden bir yapay zekâ sağlayıcısı; yedek: Cloudflare', cloudflare: 'Cloudflare Workers AI',
    asked: 'Sorun', answer: 'Yanıt', by: (x) => `Yapay zekâ yazdı (${x}). Yanılabilir; yatırım tavsiyesi değildir.`,
    calc: 'Gerçek geçmiş fiyatlardan hesaplandı', seeCalc: 'Hesabın tamamını gör',
    errors: {
      empty: 'Önce bir soru yaz.', long: `Soruyu ${MAX_QUESTION} karakterden kısa tut.`,
      off: 'Asistan burada henüz açık değil.', busy: 'Çok hızlı oldu. Bir dakika bekleyip yeniden sor.',
      limit: 'Bugünün ücretsiz soruları bitti. Asistan yarın yine burada; fiyatlar, haberler ve hesaplayıcı çalışmaya devam ediyor.',
      failed: 'Yapay zekâ yanıt vermedi. Birazdan yeniden dene.',
    },
    brief: 'Bugün kısaca', briefBy: (ago) => `Bu sayfadaki fiyat ve başlıklardan yapay zekâ yazdı, ${ago}. Yanılabilir.`,
    week: 'Son 7 gün', weekNote: 'Her çizgi %0’dan başlar; fiyatın o günden beri ne kadar değiştiğini gösterir.',
    mood: 'Korku ve açgözlülük, 0–100',
  },
  de: {
    h1: 'Was macht Krypto heute?', sub: 'Fragen, rechnen, Bescheid wissen.',
    label: 'Frag den Assistenten', place: 'Schreib deine Frage hierhin', send: 'Fragen', nav: 'Fragen',
    tries: (m) => ['Was ist heute am Markt passiert?', `Was wäre aus ${m} im Monat in Bitcoin nach 5 Jahren geworden?`, 'Was bedeutet der Angst-und-Gier-Index?'],
    trySr: 'Beispielfragen',
    privacy: (to) => `Die Antworten schreibt eine KI (${to}); sie kann sich irren. Deine Frage wird auf dieser Seite nicht gespeichert; gib nichts Persönliches ein. Keine Kauf- oder Verkaufstipps.`,
    pusula: 'über Pusula an einen KI-Anbieter; Ersatz: Cloudflare', cloudflare: 'Cloudflare Workers AI',
    asked: 'Deine Frage', answer: 'Antwort', by: (x) => `Von einer KI geschrieben (${x}). Sie kann sich irren; keine Anlageberatung.`,
    calc: 'Berechnet aus echten vergangenen Kursen', seeCalc: 'Ganze Rechnung ansehen',
    errors: {
      empty: 'Schreib zuerst eine Frage.', long: `Bitte halte die Frage unter ${MAX_QUESTION} Zeichen.`,
      off: 'Der Assistent ist hier noch nicht eingeschaltet.', busy: 'Das ging schnell. Warte eine Minute und frag dann noch einmal.',
      limit: 'Die kostenlosen Fragen für heute sind aufgebraucht. Morgen ist der Assistent wieder da; Kurse, Nachrichten und Rechner laufen weiter.',
      failed: 'Die KI hat nicht geantwortet. Versuch es gleich noch einmal.',
    },
    brief: 'Heute in Kürze', briefBy: (ago) => `Von einer KI aus den Kursen und Schlagzeilen dieser Seite geschrieben, ${ago}. Sie kann sich irren.`,
    week: 'Letzte 7 Tage', weekNote: 'Jede Linie beginnt bei 0 % und zeigt, wie weit sich der Kurs seitdem bewegt hat.',
    mood: 'Angst und Gier, 0 bis 100',
  },
  fa: {
    h1: 'امروز در رمزارز چه خبر است؟', sub: 'بپرسید، حساب کنید، باخبر بمانید.',
    label: 'از دستیار بپرسید', place: 'پرسش خود را اینجا بنویسید', send: 'بپرس', nav: 'پرسش',
    tries: (m) => ['امروز در بازار چه گذشت؟', `اگر ۵ سال هر ماه ${m} بیت‌کوین می‌خریدم چه می‌شد؟`, 'شاخص ترس و طمع یعنی چه؟'],
    trySr: 'پرسش‌های نمونه',
    privacy: (to) => `پاسخ‌ها را هوش مصنوعی می‌نویسد (${to}) و ممکن است اشتباه باشد. پرسش شما در این سایت ذخیره نمی‌شود؛ اطلاعات شخصی ننویسید. توصیهٔ خرید یا فروش نمی‌دهد.`,
    pusula: 'از راه Pusula به یک ارائه‌دهندهٔ هوش مصنوعی؛ پشتیبان: Cloudflare', cloudflare: 'Cloudflare Workers AI',
    asked: 'پرسش شما', answer: 'پاسخ', by: (x) => `نوشتهٔ هوش مصنوعی (${x}). ممکن است اشتباه باشد؛ توصیهٔ سرمایه‌گذاری نیست.`,
    calc: 'محاسبه‌شده با قیمت‌های واقعی گذشته', seeCalc: 'دیدن محاسبهٔ کامل',
    errors: {
      empty: 'نخست یک پرسش بنویسید.', long: `پرسش باید کوتاه‌تر از ${MAX_QUESTION} نویسه باشد.`,
      off: 'دستیار هنوز اینجا روشن نشده است.', busy: 'خیلی سریع بود. یک دقیقه صبر کنید و دوباره بپرسید.',
      limit: 'پرسش‌های رایگان امروز تمام شد. دستیار فردا برمی‌گردد؛ قیمت‌ها، خبرها و ماشین‌حساب همچنان کار می‌کنند.',
      failed: 'هوش مصنوعی پاسخ نداد. کمی بعد دوباره امتحان کنید.',
    },
    brief: 'امروز در چند جمله', briefBy: (ago) => `هوش مصنوعی از قیمت‌ها و خبرهای همین صفحه نوشته است، ${ago}. ممکن است اشتباه باشد.`,
    week: '۷ روز گذشته', weekNote: 'هر خط از ٪۰ آغاز می‌شود و نشان می‌دهد قیمت از آن روز چقدر تغییر کرده است.',
    mood: 'ترس و طمع، ۰ تا ۱۰۰',
  },
};
export const heroText = (lang) => TEXT[lang] || TEXT.tr;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Coinlerin 7 günlük fiyatları aynı başlangıca (%0) çekilir ki birbiriyle karşılaştırılabilsin.
export function weekChart(lang, n, rows) {
  const t = heroText(lang);
  const W = 600;
  const X = 452;
  const [top, bottom] = [24, 376];
  const lines = rows.filter((r) => Array.isArray(r.spark) && r.spark.length > 1 && r.spark[0] > 0).slice(0, 6)
    .map((r) => ({ sym: symbolOf(r.id), v: r.spark.map((p) => (p / r.spark[0] - 1) * 100) }))
    .map((l) => ({ ...l, end: l.v[l.v.length - 1] })).sort((a, b) => b.end - a.end);
  if (!lines.length) return '';
  const all = lines.flatMap((l) => l.v);
  const hi = Math.max(1, ...all);
  const lo = Math.min(-1, ...all);
  const y = (v) => top + ((hi - v) / (hi - lo)) * (bottom - top);
  // Uç etiketleri çakışmasın: yukarıdan aşağı aralanır, taşarsa hepsi yukarı kayar.
  const gap = 34;
  let last = -Infinity;
  for (const l of lines) { l.ly = Math.max(y(l.end), last + gap); last = l.ly; }
  let floor = bottom + 8;
  for (const l of [...lines].reverse()) { l.ly = Math.min(l.ly, floor); floor = l.ly - gap; }
  const path = (v) => `M${v.map((p, i) => `${((i / (v.length - 1)) * X).toFixed(1)} ${y(p).toFixed(1)}`).join('L')}`;
  const read = lines.map((l) => `${l.sym} ${n.pct(l.end)}`).join(', ');
  return `<figure class="week"><figcaption><b>${t.week}</b> ${t.weekNote}</figcaption>
<svg viewBox="0 0 ${W} 400" role="img" aria-label="${attr(`${t.week}: ${read}`)}"><path class="z" d="M0 ${y(0).toFixed(1)}H${X}"/>
${lines.map((l, i) => ({ l, i })).reverse().map(({ l, i }) => `<g class="${i ? '' : 'top'}"><path class="l" pathLength="1" d="${path(l.v)}"/><path class="j" d="M${X} ${y(l.end).toFixed(1)}L${X + 14} ${l.ly.toFixed(1)}"/><circle cx="${X}" cy="${y(l.end).toFixed(1)}" r="5"/><text x="${X + 20}" y="${(l.ly + 6).toFixed(1)}">${esc(l.sym)}</text><text x="${W}" y="${(l.ly + 6).toFixed(1)}" text-anchor="end">${esc(n.pct(l.end))}</text></g>`).join('')}
</svg></figure>`;
}

export function moodCard(lang, mood, names) {
  if (!Number.isFinite(mood)) return '';
  const v = clamp(mood, 0, 100);
  return `<div class="card stat mood"><div><h3>${heroText(lang).mood}</h3><p class="v">${mood} <small>${esc(names[moodKey(mood)])}</small></p></div><div class="scale" aria-hidden="true"><i style="--m:${v}%"></i><span>${esc(names.fear2)}</span><span>${esc(names.neutral)}</span><span>${esc(names.greed2)}</span></div></div>`;
}

function answerHtml(lang, t, n, reply, savings) {
  const head = reply.question ? `<p class="q"><span>${t.asked}</span><b dir="auto">${esc(reply.question)}</b></p>` : '';
  if (reply.error) return `<div class="ans bad" id="answer" role="alert">${head}<p>${t.errors[reply.error] || t.errors.failed}</p></div>`;
  let calc = '';
  const r = reply.calc && savings?.hist ? computeSavings(savings.spec, savings.hist) : null;
  if (r) {
    const s = savingsText(lang);
    calc = `<div class="calc"><h3>${t.calc}</h3><p>${s.title({ amount: esc(n.money(savings.spec.amount)), sym: esc(symbolOf(savings.spec.coin)) })}, ${s.years(savings.spec.years)}</p>
<dl><div><dt>${s.paid}</dt><dd>${esc(n.money(r.paid))}</dd></div><div><dt>${s.value}</dt><dd class="${r.final >= r.paid ? 'up' : 'dn'}">${esc(n.money(r.final))}</dd></div></dl>
<p class="cv">${s.caveat}</p><a href="/${lang}?${attr(savingsQuery(savings.spec))}#sr">${t.seeCalc}</a></div>`;
  }
  return `<div class="ans" id="answer">${head}<div class="txt" dir="auto">${esc(reply.answer).split(/\n+/).map((p) => `<p>${p}</p>`).join('')}</div>${calc}<p class="by">${t.by(reply.via === 'pusula' ? 'Pusula' : 'Cloudflare')}</p></div>`;
}

export function askBox(cfg, lang, n, reply, savings) {
  const t = heroText(lang);
  const fifty = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR-u-nu-latn' : lang, { style: 'currency', currency: cfg.currency.toUpperCase(), maximumFractionDigits: 0 }).format(50);
  return `<div class="ask" id="ask">
<form method="post" action="/${lang}/ask#ask"><label for="q">${t.label}</label><div class="row"><input id="q" name="q" type="text" maxlength="${MAX_QUESTION}" placeholder="${attr(t.place)}" autocomplete="off" enterkeyhint="send" dir="auto" required><button class="btn big" type="submit">${t.send}</button></div></form>
${reply ? answerHtml(lang, t, n, reply, savings) : ''}
<form class="tries" method="post" action="/${lang}/ask#ask" aria-label="${attr(t.trySr)}">${t.tries(fifty).filter((x) => x !== reply?.question).map((x) => `<button name="q" value="${attr(x)}">${esc(x)}</button>`).join('')}</form>
<p class="pv">${t.privacy(cfg.pusulaKey ? t.pusula : t.cloudflare)}</p>
</div>`;
}

export function briefCard(lang, brief, now, ago) {
  if (typeof brief?.text !== 'string' || !(now - brief.at < BRIEF_MAX_AGE)) return '';
  const t = heroText(lang);
  return `<div class="card brief"><h2>${t.brief}</h2>${esc(brief.text).split(/\n+/).map((p) => `<p>${p}</p>`).join('')}<p class="by">${t.briefBy(esc(ago(now - brief.at)))}</p></div>`;
}

export const HERO_CSS = `
.hero{background:var(--blue);color:#fff}
.hero .in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,36rem);gap:32px 64px;align-items:center;padding-top:56px;padding-bottom:56px}
.hero .in>*{min-width:0}
.hero .in>:only-child{max-width:46rem}
.hero h1{margin:0 0 14px;font:800 clamp(2.5rem,1.4rem + 4.4vw,4.75rem)/1 var(--sans);letter-spacing:-.045em;text-wrap:balance}
.hero .sub{margin:0 0 28px;font-size:clamp(1.125rem,1rem + .6vw,1.375rem);line-height:1.4;color:#fff}
.hero .lead{color:#fff}
.hero .in:has(.ans){align-items:start}.hero.asked h1{font-size:clamp(2rem,1.3rem + 2.2vw,3rem)}
.hero .btn{background:var(--yellow);color:var(--ink)}
.hero :focus-visible{outline-color:var(--yellow)}
.week{margin:0}
.week figcaption{margin-bottom:8px;font-size:.875rem;line-height:1.45;color:#dfe5ff;max-width:30rem}
.week figcaption b{display:block;color:#fff;font-size:1.0625rem}
.week svg{display:block;width:100%;height:auto;direction:ltr;overflow:visible}
.week path{fill:none}
.week .z{stroke:#8fa2ff;stroke-width:1.5;stroke-dasharray:3 6}
.week .l{stroke:#c3ceff;stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1;animation:draw 1.8s var(--ease)}
.week .j{stroke:#8fa2ff;stroke-width:1.2}
.week circle{fill:#c3ceff}
.week text{fill:#fff;font:600 17px/1 var(--mono)}
.week .top .l{stroke:var(--yellow);stroke-width:5}.week .top circle{fill:var(--yellow);r:8px}.week .top text{fill:var(--yellow);font-weight:800}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.ask label{display:block;margin-bottom:8px;font-weight:700}
.ask .row{display:flex;gap:8px;padding:7px;border-radius:16px;background:#fff}
.ask .row:focus-within{box-shadow:0 0 0 3px var(--yellow)}
.ask input{flex:1;min-width:0;padding:10px 12px;border:0;background:none;color:var(--ink);font:1.0625rem/1.4 var(--sans)}
.ask input:focus-visible{outline:0}
.ask input::placeholder{color:var(--ink3)}
.tries{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.tries button{padding:9px 14px;border:1px solid #8fa2ff;border-radius:10px;background:none;color:#fff;font:.9rem/1.35 var(--sans);text-align:start;cursor:pointer}
.tries button:hover{background:#fff;color:var(--ink);border-color:#fff}
.pv{margin:16px 0 0;font-size:.8125rem;line-height:1.5;color:#dfe5ff}
.ans{margin-top:14px;padding:20px 22px;border-radius:16px;background:#fff;color:var(--ink)}
.ans p{margin:0 0 10px}.ans.bad p:last-child{margin:0;font-weight:600}
.ans .q{color:var(--ink2);font-size:.9rem}.ans .q span{display:block;color:var(--ink3);font-size:.8125rem}.ans .q b{font-weight:600;overflow-wrap:anywhere}
.ans .txt{font-size:1.0625rem;line-height:1.6;overflow-wrap:anywhere}
.by{margin:12px 0 0!important;font-size:.8125rem!important;line-height:1.5;color:var(--ink3)}
.calc{margin-top:14px;padding:16px 18px;border-radius:12px;background:var(--tint)}
.calc h3{margin:0 0 4px;font:700 1rem/1.3 var(--sans)}.calc p{color:var(--ink2);font-size:.9rem}.calc .cv{font-size:.8125rem}
.calc dl{display:flex;flex-wrap:wrap;gap:8px 32px;margin:0 0 10px}.calc dt{font-size:.8125rem;color:var(--ink2)}.calc dd{margin:0;font:750 1.6rem/1.2 var(--mono);direction:ltr;unicode-bidi:isolate}
.mood{display:flex!important;flex-wrap:wrap;gap:12px 40px!important;align-items:center;align-content:center!important}
.mood .v small{font:700 1rem/1 var(--sans)}.stat.mood .v{margin:0;font-size:1.6rem;color:var(--ink)}
.scale{flex:1 1 14rem;position:relative;display:flex;justify-content:space-between;gap:8px;padding-top:24px;font-size:.8125rem;color:var(--ink2);direction:ltr}
.scale::before{content:"";position:absolute;inset:6px 0 auto;height:10px;border-radius:99px;background:linear-gradient(90deg,var(--dn) 0 25%,#f08a4b 25% 45%,#c9d1e2 45% 55%,#6cbf97 55% 75%,var(--up) 75%)}
.scale i{position:absolute;top:0;left:var(--m);width:8px;height:22px;margin-left:-4px;border-radius:4px;background:var(--ink);border:2px solid #fff;box-sizing:content-box;margin-top:-2px}
.brief{margin-top:16px;padding:22px 24px}
.brief h2{margin:0 0 10px;font:800 1.375rem/1.2 var(--sans);letter-spacing:-.02em}
.brief p{margin:0 0 8px;max-width:46rem;font-size:1.0313rem;line-height:1.65}
section.blk{margin-top:72px}
:lang(fa) .hero h1{line-height:1.3;letter-spacing:0}
@media (max-width:64rem){.hero .in{grid-template-columns:1fr;gap:36px;padding-top:36px;padding-bottom:36px}.week{max-width:40rem}}
@media (max-width:40rem){.ask .btn{padding-inline:18px}.week text{font-size:22px}.week .l{stroke-width:3.4}.week .top .l{stroke-width:6.5}}
`;
