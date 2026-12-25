// Birikim hesaplayıcı: «Her ay şu kadar koysaydım bugün ne olurdu?» Üç seçim (coin, aylık tutar, süre),
// tek cevap. Yalnızca geçmiş fiyatlarla hesap yapar; tahmin ya da öneri içermez. Hesap motoru ve fiyat
// verisi strateji testiyle ortaktır (backtest/engine.js, backtest/data.js): haftalık Kraken kapanışları.
// Adresteki alanlar testin alanlarıyla çakışmaz: sc (coin), sa (aylık tutar), sy (yıl).

import { esc, LANGS } from './i18n.js';
import { attr } from './shell.js';
import { symbolOf } from './config.js';
import { accumulate } from './backtest/engine.js';
import { DEFAULTS } from './backtest/strategies.js';
import { plot } from './backtest/chart.js';
import { formatFor } from './backtest/page.js';

export const YEARS = [1, 2, 3, 5, 10];
export const SAVE_KEYS = ['sc', 'sa', 'sy'];
export const AMOUNT = [1, 100000];
const FIRST = { sa: 50, sy: 3 };
const WEEK = 7 * 86400;

export const TEXT = {
  en: {
    nav: 'Savings calculator',
    kicker: 'Savings calculator',
    h: 'What if you had saved every month?',
    lead: 'Pick a coin, a monthly amount and how long ago you would have started. The answer comes from real past prices.',
    coin: 'Coin', amount: (cur) => `Every month (${cur})`, since: 'Started', years: (n) => (n === 1 ? '1 year ago' : `${n} years ago`),
    run: 'Calculate',
    title: ({ amount, sym }) => `${amount} a month in ${sym}`,
    range: ({ from, to, n }) => `${n} monthly purchases, ${from} to ${to}`,
    paid: 'You would have paid in', value: 'It would be worth',
    up: ({ diff }) => `That is <b>${diff} more</b> than you paid in.`,
    down: ({ diff }) => `That is <b>${diff} less</b> than you paid in.`,
    even: 'That is about what you paid in.',
    worst: ({ pct, when }) => `It was not a smooth ride: at the worst point (${when}) your savings were worth <b>${pct} less</b> than what you had paid in by then.`,
    noWorst: 'In this period the savings were never worth less at a week’s end than what had been paid in. That is not a given: other periods look different.',
    peak: ({ v, when, pct }) => `It was worth most in ${when}: <b>${v}</b>. Since then it has fallen by ${pct}, even with the purchases made after that.`,
    under: ({ pct }) => `Share of weeks spent below the amount paid in: <b>${pct}</b>.`,
    short: ({ sym, from }) => `Price data for ${sym} only goes back to ${from}, so the calculation starts there.`,
    chart: 'Paid in and value over time', lValue: 'Value', lPaid: 'Paid in',
    tableTitle: 'Same amount, different start', tableHint: 'The start date changes the result a lot.',
    col: { start: 'Started', paid: 'Paid in', value: 'Worth', diff: 'Difference' },
    caveat: 'Past prices say nothing about the future; you can lose money. Not investment advice.',
    method: 'Bought at the close of the first week of each month, with 0.5% fee and 0.1% price slippage. Taxes are not included. Prices: Kraken, weekly.',
    error: 'Past prices could not be loaded right now. Please try again in a few minutes.',
  },
  tr: {
    nav: 'Birikim hesabı',
    kicker: 'Birikim hesaplayıcı',
    h: 'Her ay biriktirseydin ne olurdu?',
    lead: 'Bir coin, aylık tutar ve ne zaman başlayacağını seç. Cevap gerçek geçmiş fiyatlardan hesaplanır.',
    coin: 'Coin', amount: (cur) => `Her ay (${cur})`, since: 'Başlangıç', years: (n) => `${n} yıl önce`,
    run: 'Hesapla',
    title: ({ amount, sym }) => `Her ay ${amount} · ${sym}`,
    range: ({ from, to, n }) => `${from} – ${to} arasında ${n} aylık alım`,
    paid: 'Yatırmış olacağın para', value: 'Bugünkü değeri',
    up: ({ diff }) => `Yatırdığından <b>${diff} fazla</b>.`,
    down: ({ diff }) => `Yatırdığından <b>${diff} az</b>.`,
    even: 'Yatırdığın parayla hemen hemen aynı.',
    worst: ({ pct, when }) => `Yol düz değildi: en kötü anda (${when}) birikimin, o güne kadar yatırdığından <b>${pct} daha az</b> ediyordu.`,
    noWorst: 'Bu dönemde birikim hiçbir hafta sonunda yatırılan paranın altına inmemiş. Bu her zaman böyle olmaz; başka dönemler farklıdır.',
    peak: ({ v, when, pct }) => `En yüksek değeri <b>${v}</b> idi (${when}). Sonraki alımlara rağmen o günden bugüne ${pct} düştü.`,
    under: ({ pct }) => `Yatırılan paranın altında geçen haftaların oranı: <b>${pct}</b>.`,
    short: ({ sym, from }) => `${sym} için fiyat verisi ${from} tarihinde başlıyor; hesap da oradan başlar.`,
    chart: 'Zaman içinde yatırılan para ve değeri', lValue: 'Değeri', lPaid: 'Yatırılan',
    tableTitle: 'Aynı tutar, farklı başlangıç', tableHint: 'Ne zaman başladığın sonucu çok değiştirir.',
    col: { start: 'Başlangıç', paid: 'Yatırılan', value: 'Değeri', diff: 'Fark' },
    caveat: 'Geçmiş fiyatlar gelecek için bir şey söylemez; para kaybedebilirsin. Yatırım tavsiyesi değildir.',
    method: 'Alımlar her ayın ilk haftasının kapanış fiyatından, %0,5 komisyon ve %0,1 fiyat kaymasıyla hesaplanır. Vergi dahil değildir. Fiyatlar: Kraken, haftalık.',
    error: 'Geçmiş fiyatlar şu anda alınamadı. Birkaç dakika sonra yeniden dene.',
  },
  de: {
    nav: 'Sparrechner',
    kicker: 'Sparrechner',
    h: 'Was wäre, wenn du jeden Monat gespart hättest?',
    lead: 'Wähle einen Coin, einen Monatsbetrag und den Beginn. Die Antwort stammt aus echten vergangenen Kursen.',
    coin: 'Coin', amount: (cur) => `Jeden Monat (${cur})`, since: 'Beginn', years: (n) => (n === 1 ? 'vor 1 Jahr' : `vor ${n} Jahren`),
    run: 'Berechnen',
    title: ({ amount, sym }) => `${amount} im Monat in ${sym}`,
    range: ({ from, to, n }) => `${n} monatliche Käufe, ${from} bis ${to}`,
    paid: 'Eingezahlt hättest du', value: 'Wert heute',
    up: ({ diff }) => `Das sind <b>${diff} mehr</b>, als du eingezahlt hättest.`,
    down: ({ diff }) => `Das sind <b>${diff} weniger</b>, als du eingezahlt hättest.`,
    even: 'Das ist ungefähr so viel, wie du eingezahlt hättest.',
    worst: ({ pct, when }) => `Der Weg war nicht glatt: Am schlechtesten Punkt (${when}) war dein Erspartes <b>${pct} weniger</b> wert als das bis dahin eingezahlte Geld.`,
    noWorst: 'In diesem Zeitraum lag der Wert an keinem Wochenende unter dem eingezahlten Geld. Das ist nicht selbstverständlich; andere Zeiträume sehen anders aus.',
    peak: ({ v, when, pct }) => `Am meisten wert war es im ${when}: <b>${v}</b>. Seitdem ist der Wert trotz weiterer Käufe um ${pct} gefallen.`,
    under: ({ pct }) => `Anteil der Wochen unter dem eingezahlten Betrag: <b>${pct}</b>.`,
    short: ({ sym, from }) => `Kursdaten für ${sym} gibt es erst ab ${from}; die Rechnung beginnt dort.`,
    chart: 'Eingezahltes Geld und Wert im Zeitverlauf', lValue: 'Wert', lPaid: 'Eingezahlt',
    tableTitle: 'Gleicher Betrag, anderer Beginn', tableHint: 'Der Startzeitpunkt verändert das Ergebnis stark.',
    col: { start: 'Beginn', paid: 'Eingezahlt', value: 'Wert', diff: 'Unterschied' },
    caveat: 'Vergangene Kurse sagen nichts über die Zukunft; du kannst Geld verlieren. Keine Anlageberatung.',
    method: 'Gekauft wird zum Schlusskurs der ersten Woche jedes Monats, mit 0,5 % Gebühr und 0,1 % Kursabweichung. Steuern sind nicht enthalten. Kurse: Kraken, wöchentlich.',
    error: 'Vergangene Kurse konnten gerade nicht geladen werden. Bitte versuche es in ein paar Minuten erneut.',
  },
  fa: {
    nav: 'محاسبهٔ پس‌انداز',
    kicker: 'ماشین‌حساب پس‌انداز',
    h: 'اگر هر ماه پس‌انداز می‌کردی چه می‌شد؟',
    lead: 'یک کوین، مبلغ ماهانه و زمان شروع را انتخاب کن. پاسخ از قیمت‌های واقعی گذشته حساب می‌شود.',
    coin: 'کوین', amount: (cur) => `هر ماه (${cur})`, since: 'شروع', years: (n) => `${n} سال پیش`,
    run: 'حساب کن',
    title: ({ amount, sym }) => `هر ماه <bdi>${amount}</bdi> · <bdi>${sym}</bdi>`,
    range: ({ from, to, n }) => `${n} خرید ماهانه، از ${from} تا ${to}`,
    paid: 'پولی که می‌گذاشتی', value: 'ارزش امروز',
    up: ({ diff }) => `یعنی <b><bdi>${diff}</bdi> بیشتر</b> از پولی که گذاشته بودی.`,
    down: ({ diff }) => `یعنی <b><bdi>${diff}</bdi> کمتر</b> از پولی که گذاشته بودی.`,
    even: 'تقریباً برابر با پولی که گذاشته بودی.',
    worst: ({ pct, when }) => `مسیر هموار نبود: در بدترین زمان (${when}) پس‌اندازت <b><bdi>${pct}</bdi> کمتر</b> از پولی می‌ارزید که تا آن روز گذاشته بودی.`,
    noWorst: 'در این دوره ارزش پس‌انداز در پایان هیچ هفته‌ای کمتر از پول گذاشته‌شده نبوده است. همیشه این‌طور نیست؛ دوره‌های دیگر فرق دارند.',
    peak: ({ v, when, pct }) => `بیشترین ارزش آن <b><bdi>${v}</bdi></b> بود (${when}). از آن زمان، با وجود خریدهای بعدی، <bdi>${pct}</bdi> کم شده است.`,
    under: ({ pct }) => `سهم هفته‌هایی که ارزش کمتر از پول گذاشته‌شده بود: <b><bdi>${pct}</bdi></b>.`,
    short: ({ sym, from }) => `داده‌های قیمت <bdi>${sym}</bdi> از ${from} شروع می‌شود؛ محاسبه هم از همان‌جا آغاز می‌شود.`,
    chart: 'پول گذاشته‌شده و ارزش آن در گذر زمان', lValue: 'ارزش', lPaid: 'پول گذاشته‌شده',
    tableTitle: 'همان مبلغ، شروع متفاوت', tableHint: 'زمان شروع نتیجه را بسیار تغییر می‌دهد.',
    col: { start: 'شروع', paid: 'گذاشته‌شده', value: 'ارزش', diff: 'تفاوت' },
    caveat: 'قیمت‌های گذشته چیزی دربارهٔ آینده نمی‌گویند؛ ممکن است پول از دست بدهی. توصیهٔ سرمایه‌گذاری نیست.',
    method: 'خریدها با قیمت پایانی هفتهٔ اول هر ماه، با <bdi>0.5%</bdi> کارمزد و <bdi>0.1%</bdi> لغزش قیمت حساب می‌شوند. مالیات در نظر گرفته نشده است. قیمت‌ها: Kraken، هفتگی.',
    error: 'قیمت‌های گذشته اکنون دریافت نشد. چند دقیقهٔ دیگر دوباره امتحان کن.',
  },
};

export const savingsText = (lang) => TEXT[LANGS.includes(lang) ? lang : 'tr'];

// get: (ad) => değer | null. Sınır dışı ya da bozuk değer sınırlanır ya da varsayılana döner.
export function parseSavings(get, coins) {
  const c = get('sc');
  const raw = String(get('sa') ?? '').trim().replace(',', '.');
  const n = /^\d{1,9}(\.\d{1,6})?$/.test(raw) ? Math.round(Number(raw) * 100) / 100 : FIRST.sa;
  const y = Number(get('sy'));
  return { coin: coins.includes(c) ? c : coins[0], amount: Math.min(AMOUNT[1], Math.max(AMOUNT[0], n)), years: Number.isInteger(y) && y >= 1 && y <= 10 ? y : FIRST.sy };
}

// Seçenekler: hazır süreler ve (adresten ya da soru kutusundan gelen) o anki süre.
const yearList = (s) => [...new Set([...YEARS, s.years])].sort((a, b) => a - b);

export const savingsQuery = (s) => `sc=${encodeURIComponent(s.coin)}&sa=${s.amount}&sy=${s.years}`;

// Son `months` ayın alımları. Haftalık mumlardan ayın ilk 7 gününde açılan mum o ayın alımıdır:
// mumlar 7 günde bir olduğundan her ayda tam bir tane vardır.
function plan(hist, amount, months) {
  const at = [];
  for (let i = 0; i < hist.t.length; i++) if (new Date(hist.t[i] * 1000).getUTCDate() <= 7) at.push(i);
  if (!at.length) return null;
  const used = at.slice(-months);
  const first = used[0];
  const t = hist.t.slice(first);
  const buys = new Uint8Array(t.length);
  for (const i of used) buys[i - first] = 1;
  const run = accumulate({ close: hist.close.slice(first), buys, amount, fee: DEFAULTS.fee / 100, slippage: DEFAULTS.slip / 100 });
  return { ...run, t, count: used.length, full: used.length === months, final: run.value[t.length - 1] };
}

export function computeSavings(spec, hist) {
  const main = plan(hist, spec.amount, spec.years * 12);
  if (!main) return null;
  let worst = 0;
  let worstAt = -1;
  let below = 0;
  let peakAt = 0;
  for (let i = 0; i < main.t.length; i++) {
    const r = main.value[i] / main.invested[i] - 1;
    // Alım masrafı yüzünden ilk hafta hep binde birkaç eksidedir; bu bir düşüş sayılmaz.
    if (r < -0.01) below++;
    if (main.value[i] > main.value[peakAt]) peakAt = i;
    if (r < worst) { worst = r; worstAt = i; }
  }
  const starts = yearList(spec).map((years) => ({ years, run: plan(hist, spec.amount, years * 12) }))
    .filter((x) => x.run.full).map(({ years, run }) => ({ years, paid: run.paid, final: run.final }));
  return { ...main, worst: worst < -0.01 ? worst : 0, worstAt, peakAt, fall: main.final / main.value[peakAt] - 1, below: below / main.t.length, starts };
}

export const SAVINGS_CSS = `
.say{margin:0 0 10px;color:var(--ink);text-wrap:pretty}
.say.dim{color:var(--ink3);font-size:.8125rem}
.t tr.on th{color:var(--blue);font-weight:650}
.t a{color:inherit}
@media (max-width:40rem){:lang(fa) .xl span:nth-child(even){display:none}.savet th,.savet td{padding-inline:5px}.savet td{font-size:12px}}
`;

function resultHtml(t, f, lang, spec, r, cur) {
  const sym = esc(symbolOf(spec.coin));
  const diff = r.final - r.paid;
  const rel = diff / r.paid;
  const tone = (v) => (v > 0 ? 'up' : v < 0 ? 'dn' : '');
  const max = Math.max(r.paid, r.final);
  const bar = (label, text, v, cls) => `<div class="vrow"><span>${label}<b>${text}</b></span><div class="vbar${cls}" aria-hidden="true"><i style="--w:${Math.max(1.5, (v / max) * 100).toFixed(1)}%"></i></div></div>`;
  // Mumun zamanı açılışıdır; değer haftanın son gününe aittir.
  const end = (i) => r.t[i] + WEEK - 86400;
  const chart = plot({
    t: r.t, height: 230, include: [0], fmtY: (v) => esc(f.short(v)), fmtX: f.month,
    series: [{ values: r.invested, cls: 'h', step: true }, { values: r.value, cls: 'f', area: true }],
    tip: (i) => `<span class="tt"><b>${f.day(end(i))}</b><span>${t.lValue}<i>${f.money(r.value[i])}</i></span><span>${t.lPaid}<i>${f.money(r.invested[i])}</i></span></span>`,
  });
  const say = [Math.abs(rel) < 0.005 ? t.even : (diff > 0 ? t.up : t.down)({ diff: f.money(Math.abs(diff)) })];
  if (r.worst) say.push(t.worst({ pct: f.pct(-r.worst, false), when: f.month(end(r.worstAt)) }), t.under({ pct: f.pct(r.below, false) }));
  else say.push(t.noWorst);
  if (r.fall < -0.05) say.push(t.peak({ v: f.money(r.value[r.peakAt]), when: f.month(end(r.peakAt)), pct: f.pct(-r.fall, false) }));
  if (!r.full) say.push(t.short({ sym, from: f.month(r.t[0]) }));
  const rows = r.starts.map((s) => {
    const d = s.final / s.paid - 1;
    return `<tr${s.years === spec.years ? ' class="on"' : ''}><th scope="row"><a href="/${lang}?${esc(savingsQuery({ ...spec, years: s.years }))}#save">${t.years(s.years)}</a></th><td><span class="n">${f.money(s.paid)}</span></td><td><span class="n">${f.money(s.final)}</span></td><td><span class="n ${tone(d)}">${f.pct(d)}</span></td></tr>`;
  }).join('');
  return `<h2>${t.title({ amount: f.money(spec.amount), sym })}</h2>
<p class="sub">${t.range({ from: f.month(end(0)), to: f.month(end(r.t.length - 1)), n: f.int(r.count) })}</p>
<div class="verdict">${bar(t.paid, f.money(r.paid), r.paid, ' b')}${bar(t.value, `${f.money(r.final)}<em class="${tone(rel)}">${f.pct(rel)}</em>`, r.final, '')}</div>
${say.map((x) => `<p class="say">${x}</p>`).join('')}
<div class="box"><h3>${t.chart} (${esc(cur)})</h3><p class="lg"><span><i class="f"></i>${t.lValue}</span><span><i class="h"></i>${t.lPaid}</span></p>${chart}</div>
${rows ? `<div class="box"><h3>${t.tableTitle}</h3><p class="sub dim">${t.tableHint}</p><div class="scroll"><table class="t savet"><thead><tr><th>${t.col.start}</th><th>${t.col.paid}</th><th>${t.col.value}</th><th>${t.col.diff}</th></tr></thead><tbody>${rows}</tbody></table></div></div>` : ''}
<p class="say dim">${t.method}</p>`;
}

// Panelin birikim bölümü. hist: haftalık fiyat geçmişi (yoksa null: form kalır, yerine kısa bir açıklama yazılır).
export function savingsSection(cfg, { lang, spec, coins, hist }) {
  const L = LANGS.includes(lang) ? lang : 'tr';
  const t = savingsText(L);
  const f = formatFor(L, cfg.currency);
  const cur = cfg.currency.toUpperCase();
  const r = hist ? computeSavings(spec, hist) : null;
  const radio = (name, value, label, on) => `<label><input type="radio" name="${name}" value="${attr(String(value))}"${on ? ' checked' : ''}><span>${label}</span></label>`;
  return `<section class="blk" id="save">
<p class="kicker">${t.kicker}</p>
<h2 class="big">${t.h}</h2>
<p class="lead">${t.lead}</p>
<p class="note">${t.caveat}</p>
<div class="desk">
<form class="form" method="get" action="/${L}#sr">
<fieldset><legend><b>1</b>${t.coin}</legend><div class="chips">${coins.map((c) => radio('sc', c, esc(symbolOf(c)), c === spec.coin)).join('')}</div></fieldset>
<fieldset><legend><b>2</b><label for="sa">${t.amount(esc(cur))}</label></legend><input id="sa" type="number" name="sa" inputmode="decimal" min="${AMOUNT[0]}" max="${AMOUNT[1]}" step="any" value="${spec.amount}" required></fieldset>
<fieldset><legend><b>3</b>${t.since}</legend><div class="chips">${yearList(spec).map((y) => radio('sy', y, t.years(y), y === spec.years)).join('')}</div></fieldset>
<button class="btn big run" type="submit">${t.run} <span aria-hidden="true">→</span></button>
</form>
<div class="res" id="sr">${r ? resultHtml(t, f, L, spec, r, cur) : `<p class="err" role="alert">${t.error}</p>`}</div>
</div>
</section>`;
}
