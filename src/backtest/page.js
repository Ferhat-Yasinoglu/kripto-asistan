// Strateji test masasının sayfası. Sunucuda üretilir, betik içermez: form bir GET isteğidir (adres
// bütün ayarları taşır), grafikler SVG'dir, «üzerine gelince değer» kutuları yalnızca CSS ile açılır.
// Sayfaya yazılan her değer ya sınırlanmış bir sayı ya da izin listesinden bir sözcüktür; serbest
// metin (dosya adı gibi) hiçbir zaman sayfaya yazılmaz.

import { esc, LANGS } from '../i18n.js';
import { attr } from '../shell.js';
import { symbolOf } from '../config.js';
import { deskText } from './lang/index.js';
import { makeFormat } from './format.js';
import { plot, heat } from './chart.js';
import { DEFAULTS, LIMITS, STRATEGIES, isTrading, specQuery } from './strategies.js';
import { drawdownSeries } from './metrics.js';

const DATE_LOCALE = { tr: 'tr-TR', en: 'en-GB', de: 'de-DE', fa: 'fa-IR-u-nu-latn-ca-gregory' };
const MAX_MARKS = 90;
const MIN_ANNUAL_DAYS = 90;

// Biçimleyiciler bir kez kurulur ve isteklerin arasında saklanır (kurmak pahalıdır).
const formats = new Map();
export function formatFor(lang, currency) {
  const key = `${lang}|${currency || ''}`;
  if (!formats.has(key)) {
    const locale = DATE_LOCALE[lang] || DATE_LOCALE.tr;
    const day = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
    const month = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'short', year: 'numeric' });
    formats.set(key, {
      ...makeFormat(lang, currency),
      day: (sec) => day.format(sec * 1000),
      month: (sec) => month.format(sec * 1000),
    });
  }
  return formats.get(key);
}

export const DESK_CSS = `
.desk{display:grid;grid-template-columns:minmax(0,22rem) minmax(0,1fr);gap:20px;align-items:start;margin-top:20px}
.form{padding:18px;display:grid;gap:16px;background:var(--deck);border:1px solid var(--rule);border-radius:16px;position:sticky;top:80px}
fieldset{border:0;margin:0;padding:0;min-width:0;display:grid;gap:8px}
legend,summary{font:600 12px/1.4 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--mist-dim);padding:0}
legend{margin-bottom:8px;display:flex;align-items:center;gap:8px}
legend b{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--bezel);border:1px solid var(--gold-lo);color:var(--gold-hi);font:700 11px/1 var(--mono)}
summary{cursor:pointer;padding:6px 0;border-radius:6px;color:var(--gold)}
details>div{display:grid;gap:10px;padding-top:10px}
.form label{display:grid;gap:5px;font-size:.8125rem;color:var(--mist);min-width:0}
.form input:not([type=radio],[type=checkbox],[type=file]),.form select{width:100%;min-height:42px;padding:8px 10px;border:1px solid var(--rule);border-radius:10px;background:var(--hull);color:var(--foam);font:15px/1.2 var(--mono);font-variant-numeric:tabular-nums}
.form input[type=file]{width:100%;font:13px/1.4 var(--sans);color:var(--mist)}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chips label,.cards label{display:block;position:relative}
.chips input,.cards input{position:absolute;opacity:0;width:1px;height:1px}
.chips span{display:flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid var(--rule);border-radius:999px;background:var(--hull);color:var(--mist);font:600 .8125rem/1.2 var(--sans);cursor:pointer;transition:color .18s,border-color .18s,background-color .18s}
.chips input:checked+span{color:#1a1206;background:linear-gradient(180deg,var(--gold-hi),var(--gold));border-color:var(--gold-hi)}
.chips input:focus-visible+span,.cards input:focus-visible+span{outline:2px solid var(--gold-hi);outline-offset:2px}
.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.cards span{display:grid;gap:2px;height:100%;padding:10px 12px;border:1px solid var(--rule);border-radius:12px;background:var(--hull);cursor:pointer;transition:border-color .18s,background-color .18s}
.cards b{font:650 .875rem/1.25 var(--sans);color:var(--foam)}
.cards small{font-size:.75rem;line-height:1.3;color:var(--mist-dim)}
.cards input:checked+span{border-color:var(--gold);background:var(--bezel);box-shadow:inset 0 0 0 1px var(--gold)}
.cards input:checked+span b{color:var(--gold-hi)}
.form .ck{display:flex;align-items:center;gap:9px;font-size:.875rem;color:var(--foam);min-height:32px}
.ck input{width:18px;height:18px;accent-color:var(--gold);flex:none}
.fh{margin:0;font-size:.8125rem;line-height:1.5;color:var(--mist-dim)}
.hintline{margin:-6px 0 16px}
.box h3.more{margin-top:18px}
.grp,.amt{display:grid;gap:10px}
.run{width:100%;justify-content:center}
.alt{min-height:44px;padding:10px 16px;border-radius:10px;border:1px solid var(--gold-lo);background:var(--bezel);color:var(--gold-hi);font:600 .9375rem/1.2 var(--sans);cursor:pointer}
.adv{border-top:1px solid var(--rule);padding-top:8px}
.adv>div{gap:16px}
@supports selector(:has(a)){
.grp{display:none}
.form:has([name=s][value=ma]:checked) .g-ma,.form:has([name=s][value=rsi]:checked) .g-rsi,.form:has([name=s][value=bb]:checked) .g-bb,.form:has([name=s][value=macd]:checked) .g-macd,.form:has([name=s][value=hold]:checked) .g-hold,.form:has([name=s][value=dca]:checked) .g-dca{display:grid}
.form:has([name=s][value=hold]:checked) .only-rule,.form:has([name=s][value=dca]:checked) .only-rule,.form:has([name=s][value=dca]:checked) .no-plan{display:none}
.form:has([name=s][value=dca]:checked) .about-rule{display:none}
}
.res{min-width:0;scroll-margin-top:16px}
.res h2{font:500 clamp(1.5rem,1.1rem + 1.6vw,2.25rem)/1.1 var(--serif);letter-spacing:-.01em;margin:8px 0 10px}
:lang(fa) .res h2{font-family:var(--sans);font-weight:750}
.res h3{font:600 1.0625rem/1.3 var(--sans);margin:0 0 4px}
.sub{margin:0 0 4px;color:var(--mist);font-size:.9375rem}
.sub.dim{color:var(--mist-dim);font-size:.8125rem}
.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:22px 0}
.tile{padding:14px 14px 12px;border:1px solid var(--rule);border-radius:14px;background:var(--deck);min-width:0}
.tile span{display:block;font:11px/1.3 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--mist-dim)}
.tile b{display:block;margin-top:6px;font:600 clamp(1.05rem,.85rem + .9vw,1.5rem)/1.1 var(--mono);font-variant-numeric:tabular-nums;color:var(--foam);direction:ltr;unicode-bidi:isolate;overflow-wrap:anywhere}
[dir=rtl] .tile b{text-align:right}
.box{margin:0 0 16px;padding:20px;border:1px solid var(--rule);border-radius:16px;background:var(--deck);min-width:0}
.plain p{margin:10px 0 0;color:var(--foam);text-wrap:pretty}
.plain p.cav{color:var(--mist-dim);font-size:.875rem}
.lg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:6px 0 0;font-size:.8125rem;color:var(--mist)}
.lg span{display:inline-flex;align-items:center;gap:6px}
.lg i{flex:none;width:16px;height:0;border-top:2px solid var(--foam)}
.lg .pl{border-color:var(--mist)}.lg .f{border-color:var(--gold-hi)}.lg .s{border-color:var(--sea)}.lg .h{border-color:var(--sea);border-top-style:dashed}.lg .e{border-color:var(--ember)}.lg .v{border-color:var(--mist-dim);border-top-style:dashed}
.lg .z{height:10px;border:0;background:rgba(212,168,64,.22);border-radius:2px}
.lg .b{height:10px;border:0;background:rgba(110,197,212,.2);border-radius:2px}
.lg .u{width:0;border:5px solid transparent;border-top:0;border-bottom:8px solid var(--gold-hi)}
.lg .d{width:0;border:5px solid transparent;border-bottom:0;border-top:8px solid var(--ember)}
.lg .o{width:8px;height:8px;border:0;border-radius:50%;background:var(--gold-hi)}
.plot{position:relative;margin-top:12px;border:1px solid var(--rule-soft);border-radius:12px;background:var(--hull)}
.plot svg{position:absolute;inset:0;width:100%;height:100%;border-radius:12px}
.plot path,.plot rect{vector-effect:non-scaling-stroke}
.gr{fill:none;stroke:var(--rule-soft);stroke-width:1}
.zn{fill:rgba(212,168,64,.09)}
.bd{fill:rgba(110,197,212,.1)}
.lv{fill:none;stroke:var(--mist-dim);stroke-width:1;stroke-dasharray:4 4}
.ln{fill:none;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;stroke:var(--foam)}
.ln.p{stroke:var(--mist);stroke-width:1.3}
.ln.f{stroke:var(--gold-hi)}.ln.s{stroke:var(--sea)}.ln.h{stroke:var(--sea);stroke-dasharray:6 4}.ln.e{stroke:var(--ember)}
.ar{stroke:none;fill:rgba(255,211,110,.1)}
.ar.e{fill:rgba(255,122,69,.16)}
.yl{position:absolute;left:6px;transform:translateY(-50%);padding:0 4px;border-radius:4px;background:rgba(10,10,12,.72);font:11px/1.5 var(--mono);color:var(--mist-dim);pointer-events:none}
.mk{position:absolute;width:0;height:0;pointer-events:none;transform:translate(-50%,-50%)}
.mk.up{border:5px solid transparent;border-top:0;border-bottom:8px solid var(--gold-hi);margin-top:10px}
.mk.dn{border:5px solid transparent;border-bottom:0;border-top:8px solid var(--ember);margin-top:-10px}
.mk.dot{width:7px;height:7px;border-radius:50%;background:var(--gold-hi);box-shadow:0 0 0 1px var(--void)}
.sl{position:absolute;top:0;bottom:0;z-index:1}
.sl:hover{z-index:3;background:rgba(255,211,110,.08)}
.sl:hover::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:1px;background:var(--gold-lo)}
.tip{display:none;position:absolute;top:8px;left:calc(50% + 10px);width:max-content;max-width:15rem;padding:8px 11px;border:1px solid var(--gold-lo);border-radius:10px;background:var(--bezel);box-shadow:0 12px 32px -12px #000;pointer-events:none}
.sl.r .tip{left:auto;right:calc(50% + 10px)}
.sl:hover .tip{display:block}
.tt{display:grid;gap:2px;font:12px/1.45 var(--sans);color:var(--mist)}
.tt b{color:var(--gold-hi);font-weight:600}
.tt span{display:flex;justify-content:space-between;gap:14px}
.tt i{font:normal 12px/1.45 var(--mono);color:var(--foam);direction:ltr;unicode-bidi:isolate}
.xl{display:flex;justify-content:space-between;margin-top:5px;font:11px/1.4 var(--mono);color:var(--mist-dim)}
.scroll{overflow-x:auto;margin-top:12px}
table.t{width:100%;border-collapse:collapse;font-size:.875rem}
.t th,.t td{padding:9px 10px;text-align:start;border-top:1px solid var(--rule-soft);vertical-align:baseline}
.t thead th{border-top:0;font:11px/1.3 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--mist-dim);font-weight:400;white-space:nowrap}
.t tbody th{font-weight:400;color:var(--mist)}
.t td{font:13px/1.4 var(--mono);font-variant-numeric:tabular-nums;color:var(--foam);white-space:nowrap}
.t .n{display:inline-block;direction:ltr;unicode-bidi:isolate}
.heat{border-collapse:separate;border-spacing:3px;font:12px/1.2 var(--mono);font-variant-numeric:tabular-nums}
.heat caption{caption-side:top;text-align:left;padding:0 3px 8px;font:12px/1.4 var(--sans);color:var(--mist-dim)}
.heat th{padding:4px 8px;font-weight:400;color:var(--mist)}
.heat td{border-radius:7px;text-align:center;min-width:54px}
.heat td.na{color:var(--mist-dim);background:var(--hull)}
.heat td a{display:block;padding:9px 6px;color:var(--foam);text-decoration:none;border-radius:7px}
.heat td a:hover{box-shadow:inset 0 0 0 1px var(--gold-hi)}
.heat td.own{box-shadow:0 0 0 2px var(--gold-hi)}
.box details{margin-top:14px}
.box dl{margin:0;display:grid;gap:10px}
.box dt{font-weight:600;color:var(--foam);font-size:.9375rem}
.box dd{margin:2px 0 0;color:var(--mist);font-size:.875rem}
.box ul{margin:12px 0 0;padding:0;list-style:none}
.box li{position:relative;font-size:.875rem;padding-block:10px;padding-inline-start:26px;border-top:1px solid var(--rule-soft);color:var(--mist)}
.box li::before{content:"—";position:absolute;inset-inline-start:2px;top:10px;color:var(--gold)}
.txt{margin:10px 0 0;color:var(--mist);font-size:.9375rem;text-wrap:pretty}
.txt.warn{color:var(--foam);padding:12px 14px;border:1px dashed var(--gold-lo);border-radius:12px;background:var(--bezel)}
.url{margin:8px 0 0;font:12px/1.5 var(--mono);overflow-wrap:anywhere;direction:ltr;text-align:left}
.err{margin:0;padding:14px 18px;border:1px dashed var(--dn);border-radius:12px;background:var(--deck);color:var(--foam)}
.verdict{display:grid;gap:14px;margin:18px 0 16px;padding:20px;border:1px solid var(--rule);border-radius:16px;background:linear-gradient(180deg,var(--deck2),var(--deck))}
.vrow{display:grid;gap:6px}
.vrow>span{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:.875rem;color:var(--mist)}
.vrow b{font:650 1.25rem/1.2 var(--mono);font-variant-numeric:tabular-nums;color:var(--foam);direction:ltr;unicode-bidi:isolate}
.vrow b em{font-style:normal;font-size:.875rem;margin-inline-start:8px}
.vbar{height:12px;border-radius:99px;background:var(--hull);border:1px solid var(--rule-soft);overflow:hidden}
.vbar i{display:block;height:100%;width:var(--w);border-radius:inherit;background:linear-gradient(90deg,var(--gold-lo),var(--gold-hi))}
.vbar.b i{background:linear-gradient(90deg,#2b5f68,var(--sea))}
.all{margin-top:8px;border:1px solid var(--rule);border-radius:16px;background:var(--hull);padding:4px 18px}
.all>summary{padding:14px 0;font-size:.875rem;letter-spacing:.02em;text-transform:none;color:var(--gold-hi)}
.all[open]{padding-bottom:12px}
:lang(fa) legend,:lang(fa) summary,:lang(fa) .tile span,:lang(fa) .t thead th{font-family:var(--sans);font-size:13px}
@media (max-width:60rem){.desk{grid-template-columns:1fr}.form{position:static}}
@media (max-width:44rem){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.box{padding:16px 14px}.form{padding:16px}.verdict{padding:16px}}
`;

// ---------------------------------------------------------------------------------------------
// Form

function numberField(t, spec, key, step) {
  const [lo, hi] = LIMITS[key];
  const label = t.field[key] || t[key];
  return `<label>${label}<input type="number" name="${key}" value="${spec[key]}" min="${lo}" max="${hi}" step="${step}" inputmode="decimal"></label>`;
}

function check(name, label, on) {
  return `<label class="ck"><input type="checkbox" name="${name}" value="1"${on ? ' checked' : ''}>${label}</label>`;
}

// Sade form: önce coin, plan/kural ve tutar; ayrıntılar «Gelişmiş ayarlar»ın içinde.
const ORDER = ['dca', 'hold', 'ma', 'rsi', 'bb', 'macd'];

function form(t, cfg, { lang, spec, coins, range }) {
  const p = t.simple;
  const coinField = coins.length
    ? `<fieldset><legend><b>1</b>${p.coin}</legend><div class="chips">${coins.map((c) => `<label><input type="radio" name="c" value="${attr(c)}"${c === spec.c ? ' checked' : ''}><span>${esc(symbolOf(c))}</span></label>`).join('')}</div></fieldset>`
    : '';
  const bounds = range ? ` min="${range.first}" max="${range.last}"` : '';
  const stopsOpen = spec.sl || spec.tp || spec.opt;
  const advOpen = Boolean(stopsOpen || spec.from || spec.to || spec.fee !== DEFAULTS.fee || spec.slip !== DEFAULTS.slip);
  const group = (s, body) => `<div class="grp g-${s}"><p class="fh">${t.about[s]}</p>${body}</div>`;
  const n = coins.length ? 1 : 0;
  return `<form class="form" method="get" action="/${lang}#r" novalidate>
${coinField}
<fieldset><legend><b>${n + 1}</b>${p.rule}</legend>
<div class="cards">${ORDER.map((s) => `<label><input type="radio" name="s" value="${s}"${spec.s === s ? ' checked' : ''}><span><b>${t.strategy[s]}</b><small>${p.short[s]}</small></span></label>`).join('')}</div>
</fieldset>
<fieldset><legend><b>${n + 2}</b>${p.amount}</legend>
<div class="grp g-dca"><div class="two">${numberField(t, spec, 'da', 'any')}<label>${t.field.de}<select name="de">${['m', 'w'].map((v) => `<option value="${v}"${spec.de === v ? ' selected' : ''}>${t.every[v]}</option>`).join('')}</select></label></div></div>
<div class="no-plan">${numberField(t, spec, 'cash', 'any')}</div>
</fieldset>
${coins.length ? `<fieldset><legend><b>${n + 3}</b>${p.period}</legend><div class="chips">${[['d', t.tfD], ['w', t.tfW]].map(([v, label]) => `<label><input type="radio" name="tf" value="${v}"${spec.tf === v ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>` : ''}
<button class="btn big run" type="submit">${t.run} <span aria-hidden="true">→</span></button>
<details class="adv"${advOpen ? ' open' : ''}><summary>${p.advanced}</summary><div>
<p class="fh">${p.advancedHint}</p>
<fieldset><legend>${t.secData}</legend>
<div class="two"><label>${t.from}<input type="date" name="from" value="${spec.from}"${bounds}></label><label>${t.to}<input type="date" name="to" value="${spec.to}"${bounds}></label></div>
<p class="fh">${t.rangeHint}</p>
</fieldset>
<fieldset class="about-rule"><legend>${t.secRule}</legend>
${group('ma', `<div class="two">${numberField(t, spec, 'f', 1)}${numberField(t, spec, 'l', 1)}</div>${check('e', t.field.e, spec.e)}`)}
${group('rsi', `<div class="three">${numberField(t, spec, 'rn', 1)}${numberField(t, spec, 'rl', 1)}${numberField(t, spec, 'rh', 1)}</div>`)}
${group('bb', `<div class="two">${numberField(t, spec, 'bn', 1)}${numberField(t, spec, 'bk', 0.1)}</div>`)}
${group('macd', `<div class="three">${numberField(t, spec, 'mf', 1)}${numberField(t, spec, 'ms', 1)}${numberField(t, spec, 'mg', 1)}</div>`)}
${group('hold', '')}
<div class="only-rule">${check('opt', t.opt, spec.opt)}</div>
</fieldset>
<fieldset><legend>${t.secMoney}</legend>
<div class="two">${numberField(t, spec, 'fee', 0.01)}${numberField(t, spec, 'slip', 0.01)}</div>
<p class="fh">${t.moneyHint}</p>
</fieldset>
<fieldset class="only-rule"><legend>${t.secStops}</legend>
<div class="two">${numberField(t, spec, 'sl', 0.1)}${numberField(t, spec, 'tp', 0.1)}</div>
${check('tr', t.tr, spec.tr)}
<p class="fh">${t.stopsHint}</p>
</fieldset>
<fieldset><legend>${t.csvTitle}</legend>
<p class="fh">${t.csvHint}</p>
<label>${t.csvFile}<input type="file" name="file" accept=".csv,.txt,text/csv,text/plain"></label>
<button class="alt" type="submit" formmethod="post" formenctype="multipart/form-data" formaction="/${lang}#r">${t.csvRun}</button>
</fieldset>
</div></details>
</form>`;
}

// ---------------------------------------------------------------------------------------------
// Sonuç parçaları

const signClass = (v) => (v > 0 ? ' class="up"' : v < 0 ? ' class="dn"' : '');
const tile = (label, value, v = 0) => `<div class="tile"><span>${label}</span><b${signClass(v)}>${value}</b></div>`;
const box = (title, body, cls = '') => `<div class="box${cls ? ` ${cls}` : ''}"><h3>${title}</h3>${body}</div>`;
const num = (text) => `<span class="n">${text}</span>`;
const legend = (items) => `<p class="lg">${items.map(([cls, label]) => `<span><i class="${cls}"></i>${label}</span>`).join('')}</p>`;

function table(head, rows) {
  return `<div class="scroll"><table class="t"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

// Çok kalabalık işaretleri seyreltir (eşit aralıklı).
function thin(list) {
  if (list.length <= MAX_MARKS) return list;
  const step = Math.ceil(list.length / MAX_MARKS);
  return list.filter((_, i) => i % step === 0);
}

function makeContext(t, cfg, lang, result, hist) {
  const csv = hist.source === 'csv';
  const f = formatFor(lang, csv ? null : cfg.currency);
  const { barDays } = result;
  // Süre birimi: günlük ve haftalık mumlarda mum sayısı; başka aralıklarda (örneğin hisse günleri) takvim günü.
  const unit = Math.abs(barDays - 1) < 0.08 ? 'd' : Math.abs(barDays - 7) < 0.5 ? 'w' : 'x';
  const span = (bars) => {
    if (!Number.isFinite(bars)) return '—';
    const n = unit === 'x' ? bars * barDays : bars;
    return t.bars({ n: Number.isInteger(n) ? f.int(n) : f.one(n), unit: unit === 'x' ? 'd' : unit });
  };
  const axis = (v) => {
    const a = Math.abs(v);
    return a >= 10000 ? f.short(v) : a >= 100 ? f.int(v) : a >= 10 ? f.one(v) : f.qty(v);
  };
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const tip = (sec, rows) => `<span class="tt" dir="${dir}"><b>${f.day(sec)}</b>${rows.filter(Boolean).map(([k, v]) => `<span>${k}<i>${v}</i></span>`).join('')}</span>`;
  return { t, f, unit, span, axis, tip, csv, w: result.w, bars: result.window.bars };
}

function figure(title, legendHtml, chart, note = '') {
  return `<div class="box"><h3>${title}</h3>${legendHtml}<div aria-hidden="true">${chart}</div>${note}</div>`;
}

function priceChart(cx, result, title) {
  const { t, f, w, axis, tip } = cx;
  const { spec } = result;
  const o = result.overlays || {};
  const series = [{ values: w.close, cls: 'p' }];
  const items = [['pl', t.legend.price]];
  let band = null;
  if (o.fast) {
    series.push({ values: o.slow, cls: 's' }, { values: o.fast, cls: 'f' });
    items.push(['f', t.legend.fast], ['s', t.legend.slow]);
  }
  if (o.upper) {
    band = { upper: o.upper, lower: o.lower };
    series.push({ values: o.middle, cls: 's' });
    items.push(['b', t.legend.band], ['s', t.legend.middle]);
  }
  const orders = result.dca ? result.dca.plan.orders : result.strat.sim.orders;
  const all = orders.map((ord) => ({ i: ord.i, v: ord.price, kind: result.dca ? 'dot' : ord.side === 'buy' ? 'up' : 'dn' }));
  const markers = thin(all);
  const zones = result.dca ? [] : result.strat.sim.trades.map((tr) => ({ from: tr.entryI, to: tr.exitI }));
  if (result.dca) items.push(['o', t.legend.buy]);
  else {
    items.push(['u', t.legend.buy]);
    if (isTrading(spec.s)) items.push(['d', t.legend.sell], ['z', t.legend.held]);
  }
  const chart = plot({
    t: w.t, height: 260, series, band, zones, markers, log: 'auto', fmtY: axis, fmtX: f.month,
    tip: (i) => tip(w.t[i], [
      [t.legend.price, f.money(w.close[i])],
      o.fast && o.fast[i] === o.fast[i] ? [t.legend.fast, f.money(o.fast[i])] : null,
      o.slow && o.slow[i] === o.slow[i] ? [t.legend.slow, f.money(o.slow[i])] : null,
      o.upper && o.upper[i] === o.upper[i] ? [t.legend.band, `${f.money(o.lower[i])} – ${f.money(o.upper[i])}`] : null,
    ]),
  });
  const note = markers.length < all.length ? `<p class="fh">${t.thinNote({ shown: markers.length, total: all.length })}</p>` : '';
  return figure(title, legend(items), chart, note);
}

function panelChart(cx, result) {
  const { t, f, w, tip } = cx;
  const p = result.panel || {};
  const { spec } = result;
  if (p.rsi) {
    const chart = plot({
      t: w.t, height: 150, series: [{ values: p.rsi, cls: 'f' }], levels: [{ v: spec.rl }, { v: spec.rh }], include: [0, 100],
      fmtY: f.int, fmtX: f.month, tip: (i) => tip(w.t[i], [[t.legend.rsi, f.one(p.rsi[i])]]),
    });
    return figure(`${t.legend.rsi} ${spec.rn}`, legend([['f', t.legend.rsi], ['v', `${t.legend.level} ${spec.rl} / ${spec.rh}`]]), chart);
  }
  if (p.macd) {
    const chart = plot({
      t: w.t, height: 150, series: [{ values: p.signal, cls: 's' }, { values: p.macd, cls: 'f' }], levels: [{ v: 0 }],
      fmtY: cx.axis, fmtX: f.month,
      tip: (i) => tip(w.t[i], [[t.legend.macd, f.ratio(p.macd[i])], [t.legend.signal, f.ratio(p.signal[i])]]),
    });
    return figure(t.legend.macd, legend([['f', t.legend.macd], ['s', t.legend.signal]]), chart);
  }
  return '';
}

function equityCharts(cx, result) {
  const { t, f, w, axis, tip } = cx;
  const own = result.strat.sim.value;
  const base = result.hold.sim.value;
  const trading = isTrading(result.spec.s);
  const cash = result.spec.cash;
  const equity = plot({
    t: w.t, height: 230, log: 'auto', levels: [{ v: cash }], fmtY: axis, fmtX: f.month,
    series: trading ? [{ values: base, cls: 'h' }, { values: own, cls: 'f', area: false }] : [{ values: own, cls: 'f' }],
    tip: (i) => tip(w.t[i], [
      [trading ? t.legend.strategy : t.legend.hold, f.money(own[i])],
      trading ? [t.legend.hold, f.money(base[i])] : null,
    ]),
  });
  const ddOwn = drawdownSeries(own);
  const ddBase = trading ? drawdownSeries(base) : null;
  const dd = plot({
    t: w.t, height: 160, include: [0], fmtY: f.pctShort, fmtX: f.month,
    series: trading ? [{ values: ddBase, cls: 'h' }, { values: ddOwn, cls: 'e', area: true }] : [{ values: ddOwn, cls: 'e', area: true }],
    tip: (i) => tip(w.t[i], [
      [trading ? t.legend.strategy : t.legend.hold, f.pct(ddOwn[i], false)],
      trading ? [t.legend.hold, f.pct(ddBase[i], false)] : null,
    ]),
  });
  const names = trading ? [['f', t.legend.strategy], ['h', t.legend.hold], ['v', t.legend.start]] : [['f', t.legend.hold], ['v', t.legend.start]];
  const ddNames = trading ? [['e', t.legend.strategy], ['h', t.legend.hold]] : [['e', t.legend.hold]];
  return figure(t.chartEquity, legend(names), equity) + figure(t.chartDrawdown, legend(ddNames), dd);
}

function planChart(cx, result) {
  const { t, f, w, axis, tip } = cx;
  const { plan } = result.dca;
  const chart = plot({
    t: w.t, height: 230, include: [0], fmtY: axis, fmtX: f.month,
    series: [{ values: plan.invested, cls: 'h', step: true }, { values: plan.value, cls: 'f', area: true }],
    tip: (i) => tip(w.t[i], [[t.legend.value, f.money(plan.value[i])], [t.legend.invested, f.money(plan.invested[i])]]),
  });
  return figure(t.chartPlan, legend([['f', t.legend.value], ['h', t.legend.invested]]), chart);
}

// Sade dille: kuralın (ya da al-tut'un) dönemde ne yaptığı.
function plainRule(cx, result) {
  const { t, f, w, unit } = cx;
  const { spec } = result;
  const sum = result.strat.sum;
  const hold = result.hold.sum;
  const trading = isTrading(spec.s);
  const tr = sum.trades;
  const out = [];
  if (trading && tr.total === 0) out.push(t.sayFlat({ start: f.money(spec.cash) }));
  else out.push(t.sayResult({ start: f.money(spec.cash), final: f.money(sum.final), ret: f.pct(Math.abs(sum.totalReturn), false), up: sum.totalReturn >= 0 }));
  if (trading) out.push(t.sayVsHold({ holdFinal: f.money(hold.final), holdRet: f.pct(hold.totalReturn), diff: f.money(Math.abs(sum.final - hold.final)), ahead: sum.final >= hold.final }));
  const worst = sum.worstDrawdown;
  if (worst && sum.maxDrawdown >= 0.01) {
    const value = result.strat.sim.value;
    out.push(t.sayDrawdown({ depth: f.pct(sum.maxDrawdown, false), peak: f.money(value[worst.peakI]), valley: f.money(value[worst.valleyI]), peakDate: f.day(w.t[worst.peakI]), valleyDate: f.day(w.t[worst.valleyI]) }));
    if (worst.recovered) {
      const bars = worst.endI - worst.valleyI;
      out.push(t.sayRecovered({ bars: unit === 'x' ? f.int(bars * result.barDays) : f.int(bars), unit: unit === 'x' ? 'd' : unit }));
    } else out.push(t.sayNotRecovered);
    if (sum.maxDrawdown >= 0.1 && sum.maxDrawdown < 0.99) out.push(t.sayRecoveryMath({ depth: f.pct(sum.maxDrawdown, false), needed: f.pct(1 / (1 - sum.maxDrawdown) - 1, false) }));
    if (trading) out.push(t.sayHoldDrawdown({ depth: f.pct(hold.maxDrawdown, false) }));
  }
  if (trading) {
    if (tr.closed > 0) out.push(t.sayTrades({ closed: tr.closed, wins: tr.wins, avgWin: f.pct(tr.avgWin), avgLoss: f.pct(tr.avgLoss) }));
    if (tr.open) out.push(t.sayOpen({ pnl: f.money(Math.abs(tr.openPnl)), up: tr.openPnl >= 0 }));
    if (tr.closed > 0 && tr.closed < 10) out.push(t.sayFewTrades({ closed: tr.closed }));
    if (spec.sl || spec.tp) {
      const by = (reason) => result.strat.sim.trades.filter((x) => !x.open && x.reason === reason).length;
      out.push(t.sayStops({ stop: by('stop'), trail: by('trail'), target: by('target') }));
    }
    if (sum.fees > 0 && result.free) out.push(t.sayCosts({ fees: f.money(sum.fees), freeRet: f.pct(result.free.totalReturn), ret: f.pct(sum.totalReturn) }));
    if (tr.total > 0) out.push(t.sayExposure({ share: f.pct(sum.exposure, false) }));
  }
  return out;
}

function plainPlan(cx, result) {
  const { t, f, w } = cx;
  const d = result.dca;
  const { plan } = d;
  const out = [];
  out.push(t.sayPlan({ buys: d.buys, amount: f.money(result.spec.da), paid: f.money(plan.paid), value: f.money(d.final), gain: f.money(Math.abs(d.gain)), gainPct: f.pct(d.gainPct), up: d.gain >= 0 }));
  out.push(t.sayPlanAvg({ avg: f.money(plan.averagePrice), last: f.money(d.lastPrice) }));
  if (d.worstI >= 0) out.push(t.sayPlanWorst({ worst: f.pct(Math.abs(d.worst), false), date: f.day(w.t[d.worstI]) }));
  out.push(t.sayPlanAhead({ share: f.pct(d.aheadShare, false) }));
  out.push(t.sayPlanLump({ paid: f.money(plan.paid), lumpValue: f.money(d.lump.final), lumpPct: f.pct(d.lump.gainPct), planValue: f.money(d.final) }));
  if (plan.fees > 0) out.push(t.sayPlanFees({ fees: f.money(plan.fees) }));
  return out;
}

function metricsTable(cx, result) {
  const { t, f, span } = cx;
  const a = result.strat.sum;
  const b = result.hold.sum;
  const trading = isTrading(result.spec.s);
  const long = result.window.days >= MIN_ANNUAL_DAYS;
  const cols = trading ? [a, b] : [a];
  const row = (label, cell) => `<tr><th scope="row">${label}</th>${cols.map((s, k) => `<td>${num(cell(s, k))}</td>`).join('')}</tr>`;
  const tradeOnly = (fn) => (s, k) => (k === 0 && trading ? fn(s.trades) : '—');
  const m = t.metric;
  const rows = [
    row(m.final, (s) => f.money(s.final)),
    row(m.totalReturn, (s) => f.pct(s.totalReturn)),
    row(m.annualReturn, (s) => (long ? f.pct(s.annualReturn) : '—')),
    row(m.volatility, (s) => f.pct(s.volatility, false)),
    row(m.maxDrawdown, (s) => f.pct(-s.maxDrawdown, false)),
    row(m.maxDrawdownBars, (s) => span(s.maxDrawdownBars)),
    row(m.sharpe, (s) => f.ratio(s.sharpe)),
    row(m.sortino, (s) => f.ratio(s.sortino)),
    row(m.calmar, (s) => (long ? f.ratio(s.calmar) : '—')),
    row(m.omega, (s) => f.ratio(s.omega)),
    row(m.exposure, (s) => f.pct(s.exposure, false)),
    row(m.fees, (s) => f.money(s.fees)),
  ];
  if (trading) {
    rows.push(
      row(m.closed, tradeOnly((x) => f.int(x.closed))),
      row(m.winRate, tradeOnly((x) => f.pct(x.winRate, false))),
      row(m.best, tradeOnly((x) => f.pct(x.best))),
      row(m.worst, tradeOnly((x) => f.pct(x.worst))),
      row(m.avgWin, tradeOnly((x) => f.pct(x.avgWin))),
      row(m.avgLoss, tradeOnly((x) => f.pct(x.avgLoss))),
      row(m.profitFactor, tradeOnly((x) => f.ratio(x.profitFactor))),
      row(m.expectancy, tradeOnly((x) => f.money(x.expectancy))),
      row(m.avgWinBars, tradeOnly((x) => span(x.avgWinBars))),
      row(m.avgLossBars, tradeOnly((x) => span(x.avgLossBars))),
    );
  }
  const head = trading ? [t.colMetric, t.colStrategy, t.colHold] : [t.colMetric, t.colHold];
  const glossary = `<details><summary>${t.glossaryTitle}</summary><div><dl>${t.glossary.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div></details>`;
  return box(t.metricsTitle, table(head, rows) + glossary);
}

function yearsTable(cx, result) {
  const { t, f } = cx;
  const years = result.years || [];
  if (years.length < 2) return '';
  const trading = isTrading(result.spec.s);
  const rows = years.map((y) => `<tr><th scope="row">${y.year}</th>${trading ? `<td>${num(f.pct(y.strategy))}</td>` : ''}<td>${num(f.pct(y.hold))}</td></tr>`);
  return box(t.yearsTitle, table(trading ? [t.colYear, t.colStrategy, t.colHold] : [t.colYear, t.colHold], rows));
}

function tradesTable(cx, result) {
  const { t, f, w, span } = cx;
  const trades = result.strat.sim.trades;
  if (!trades.length) return `<div class="box"><p class="txt">${t.sayNoTrades}</p></div>`;
  const rows = trades.map((tr, k) => `<tr><td>${k + 1}</td><td>${f.day(w.t[tr.entryI])}</td><td>${tr.open ? '—' : f.day(w.t[tr.exitI])}</td><td>${num(f.money(tr.entryPrice))}</td><td>${num(f.money(tr.exitPrice))}</td><td>${span(tr.exitI - tr.entryI)}</td><td><span class="n${tr.pnl > 0 ? ' up' : tr.pnl < 0 ? ' dn' : ''}">${f.pct(tr.ret)} · ${f.money(tr.pnl)}</span></td><td>${t.reason[tr.open ? 'open' : tr.reason] || ''}</td></tr>`);
  const head = [t.colNo, t.colEntry, t.colExit, t.colEntryPrice, t.colExitPrice, t.colDuration, t.colResult, t.colReason];
  return `<div class="box"><details${trades.length <= 12 ? ' open' : ''}><summary>${t.tradesTitle({ n: trades.length })}</summary>${table(head, rows)}</details></div>`;
}

function buysTable(cx, result) {
  const { t, f, w } = cx;
  const { orders } = result.dca.plan;
  const amount = f.money(result.spec.da);
  const rows = orders.map((o, k) => `<tr><td>${k + 1}</td><td>${f.day(w.t[o.i])}</td><td>${num(f.money(o.price))}</td><td>${num(f.qty(o.size))}</td><td>${num(amount)}</td></tr>`);
  return `<div class="box"><details><summary>${t.buysTitle({ n: orders.length })}</summary>${table([t.colNo, t.colDate, t.colPrice, t.colUnits, t.colPaid], rows)}</details></div>`;
}

function sweepBox(cx, result, lang) {
  const { t, f } = cx;
  const s = result.sweep;
  if (!s) return '';
  const { spec } = result;
  const iso = (text) => f.day(Date.parse(`${text}T00:00:00Z`) / 1000);
  const label = (c) => t.ruleLabel[spec.s]({ ...spec, [s.x]: c.x, [s.y]: c.y });
  let scale = 0;
  for (const row of s.grid) for (const c of row) if (c && Math.abs(c.ret) > scale) scale = Math.abs(c.ret);
  const cells = s.grid.map((row) => row.map((c) => (c ? {
    text: f.pctShort(c.ret),
    href: attr(`/${lang}?${specQuery(spec, { [s.x]: c.x, [s.y]: c.y })}#r`),
    v: scale ? c.ret / scale : 0,
    own: c.own,
  } : null)));
  const grid = heat({ xs: s.xs, ys: s.ys, cells, xTitle: t.axis[s.x], yTitle: t.axis[s.y], fmtAxis: f.qty });
  const be = s.bestEarly;
  return box(t.sweepTitle, `<p class="txt">${t.sweepLead({ count: s.count, from: iso(s.from), to: iso(s.to) })}</p>${grid}
<p class="txt">${t.sweepSpread({ best: f.pct(s.best.ret), bestLabel: label(s.best), worst: f.pct(s.worst.ret), worstLabel: label(s.worst), median: f.pct(s.median) })}</p>
<p class="txt">${t.sweepVsHold({ beat: s.beatHold, count: s.count, hold: f.pct(s.hold.full) })}</p>
<h3 class="more">${t.sweepSplitTitle}</h3>
<p class="txt">${t.sweepSplit({ splitDate: iso(s.splitDate), label: label(be), early: f.pct(be.early), late: f.pct(be.late), medianLate: f.pct(s.medianLate), holdLate: f.pct(s.hold.late) })}</p>
<p class="txt warn">${t.sweepWarn}</p>`);
}

function periodsBox(cx, result) {
  const { t, f, span } = cx;
  if (!result.periods.length) return '';
  const rows = result.periods.map((p) => `<tr><th scope="row">${span(p.bars)}</th><td>${f.int(p.count)}</td><td>${num(f.pct(p.positive, false))}</td><td>${num(f.pct(p.median))}</td><td>${num(f.pct(p.worst))}</td><td>${num(f.pct(p.best))}</td></tr>`);
  return box(t.periodsTitle, `<p class="txt">${t.periodsLead}</p>${table([t.colWait, t.colStarts, t.colPositive, t.colMedian, t.colWorst, t.colBest], rows)}`);
}

function dataBox(cx, cfg, result, hist, share) {
  const { t, f, csv } = cx;
  const iso = (text) => f.day(Date.parse(`${text}T00:00:00Z`) / 1000);
  const lines = [];
  if (csv) {
    lines.push(t.dataCsv({ rows: f.int(result.data.n), ohlc: Boolean(hist.ohlc) }));
    if (hist.dropped) lines.push(t.dataCsvDropped({ dropped: f.int(hist.dropped), kept: f.int(result.data.n) }));
    if (hist.skipped) lines.push(t.dataCsvSkipped({ skipped: f.int(hist.skipped) }));
  } else lines.push(t.dataSource({ pair: `${esc(symbolOf(result.spec.c))}/${esc(cfg.currency.toUpperCase())}` }));
  lines.push(t.dataRange({ first: iso(result.data.first), last: iso(result.data.last), n: f.int(result.data.n) }));
  if (!csv && result.spec.tf === 'w') lines.push(t.dataWeekly);
  const assume = isTrading(result.spec.s) ? t.assume : t.assume.filter((_, i) => i === 0 || i === 3);
  const shareHtml = share
    ? `<h3 class="more">${t.shareTitle}</h3><p class="fh">${t.shareHint}</p><p class="url"><a href="${attr(share)}">${esc(share)}</a></p>`
    : `<p class="txt">${t.csvNoShare}</p>`;
  return box(t.dataTitle, `${lines.map((l) => `<p class="txt">${l}</p>`).join('')}<ul>${assume.map((x) => `<li>${x}</li>`).join('')}</ul><p class="txt">${t.method}</p>${shareHtml}`);
}

// Sonucun özeti: iki satır, iki çubuk. Kural için «kural» ve «al-tut» hesabının sonu; düzenli alım için
// yatırılan para ve bugünkü değeri. Çubuklar yalnızca büyüklüğü gösterir, hiçbir şeyi önermez.
function verdict(cx, result) {
  const { t, f } = cx;
  const p = t.simple;
  const rows = [];
  if (result.dca) {
    const d = result.dca;
    rows.push([t.tile.paid, f.money(d.plan.paid), d.plan.paid, '', 'b']);
    rows.push([t.tile.value, f.money(d.final), d.final, f.pct(d.gainPct), '', d.gainPct]);
  } else {
    const sum = result.strat.sum;
    const start = f.money(result.spec.cash);
    if (isTrading(result.spec.s)) rows.push([`${t.legend.strategy} · ${p.fromTo}`, `${start} → ${f.money(sum.final)}`, sum.final, f.pct(sum.totalReturn), '', sum.totalReturn]);
    const hold = result.hold.sum;
    rows.push([`${t.legend.hold} · ${p.fromTo}`, `${start} → ${f.money(hold.final)}`, hold.final, f.pct(hold.totalReturn), 'b', hold.totalReturn]);
  }
  const max = Math.max(...rows.map((r) => r[2]), 1e-9);
  const html = rows.map(([label, text, v, pct, cls, sign]) => {
    const tone = sign > 0 ? ' class="up"' : sign < 0 ? ' class="dn"' : '';
    return `<div class="vrow"><span>${label}<b>${text}${pct ? `<em${tone}>${pct}</em>` : ''}</b></span><div class="vbar${cls ? ` ${cls}` : ''}" aria-hidden="true"><i style="--w:${Math.max(1.5, (v / max) * 100).toFixed(1)}%"></i></div></div>`;
  }).join('');
  return `<div class="verdict" aria-label="${attr(p.verdict)}">${html}</div>`;
}

function resultHtml(t, cfg, lang, result, hist, share) {
  const cx = makeContext(t, cfg, lang, result, hist);
  const { f, csv } = cx;
  const { spec } = result;
  const rule = t.ruleLabel[spec.s]({ ...spec, amount: f.money(spec.da), every: spec.de });
  const what = csv ? t.fileLabel : `${esc(symbolOf(spec.c))}/${esc(cfg.currency.toUpperCase())}`;
  const head = `<p class="kicker">${t.resultKicker}</p><h2>${what} · ${rule}</h2>
<p class="sub">${t.windowLine({ from: f.day(cx.w.t[0]), to: f.day(cx.w.t[cx.bars - 1]), bars: f.int(cx.bars), unit: cx.unit })}</p>
${result.window.warm > 0 && isTrading(spec.s) ? `<p class="sub dim">${t.warmLine({ bars: f.int(result.window.warm) })}</p>` : ''}`;
  const more = (body) => `<details class="all"><summary>${t.simple.allDetails}</summary>${body}</details>`;

  if (result.dca) {
    const d = result.dca;
    const tiles = [
      tile(t.tile.paid, f.money(d.plan.paid)), tile(t.tile.value, f.money(d.final)), tile(t.tile.gain, `${f.money(d.gain)} · ${f.pct(d.gainPct)}`, d.gain),
      tile(t.tile.avg, f.money(d.plan.averagePrice)), tile(t.tile.last, f.money(d.lastPrice)), tile(t.tile.buys, f.int(d.buys)),
    ].join('');
    return `${head}${verdict(cx, result)}
${box(t.plainTitle, `${plainPlan(cx, result).map((p) => `<p>${p}</p>`).join('')}<p class="cav">${t.sayCaveat}</p>`, 'plain')}
${planChart(cx, result)}<p class="fh hintline">${t.chartHint}</p>
${more(`<div class="tiles">${tiles}</div>${priceChart(cx, result, t.chartPlanPrice)}${logNote(cx, result)}
${buysTable(cx, result)}${periodsBox(cx, result)}${dataBox(cx, cfg, result, hist, share)}`)}`;
  }

  const sum = result.strat.sum;
  const hold = result.hold.sum;
  const trading = isTrading(spec.s);
  const tiles = (trading ? [
    tile(t.tile.final, f.money(sum.final)), tile(t.tile.ret, f.pct(sum.totalReturn), sum.totalReturn), tile(t.tile.hold, f.pct(hold.totalReturn), hold.totalReturn),
    tile(t.tile.mdd, f.pct(-sum.maxDrawdown, false), -sum.maxDrawdown), tile(t.tile.trades, f.int(sum.trades.closed)), tile(t.tile.win, f.pct(sum.trades.winRate, false)),
  ] : [
    tile(t.tile.final, f.money(sum.final)), tile(t.tile.ret, f.pct(sum.totalReturn), sum.totalReturn), tile(t.tile.mdd, f.pct(-sum.maxDrawdown, false), -sum.maxDrawdown),
  ]).join('');
  return `${head}${verdict(cx, result)}
${box(t.plainTitle, `${plainRule(cx, result).map((p) => `<p>${p}</p>`).join('')}<p class="cav">${t.sayCaveat}</p>`, 'plain')}
${equityCharts(cx, result)}<p class="fh hintline">${t.chartHint}</p>
${more(`<div class="tiles">${tiles}</div>${priceChart(cx, result, t.chartPrice)}${panelChart(cx, result)}${logNote(cx, result)}
${metricsTable(cx, result)}${yearsTable(cx, result)}${trading ? tradesTable(cx, result) : ''}${sweepBox(cx, result, lang)}${periodsBox(cx, result)}${dataBox(cx, cfg, result, hist, share)}`)}`;
}

// Eksen logaritmikse bunu söyler (grafik, en yüksek değer en düşüğün 20 katını geçince logaritmiğe döner).
function logNote(cx, result) {
  const wide = (arr) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] < lo) lo = arr[i];
      if (arr[i] > hi) hi = arr[i];
    }
    return lo > 0 && hi / lo > 20;
  };
  const lists = result.dca ? [result.w.close] : [result.w.close, result.strat.sim.value, result.hold.sim.value];
  return lists.some(wide) ? `<p class="fh hintline">${cx.t.logNote}</p>` : '';
}

function errorHtml(t, error) {
  let text = t.errNoData;
  if (error.kind === 'noCoins') text = t.errNoCoins;
  else if (error.kind === 'short') text = t.errShort({ have: error.have, need: error.need });
  else if (error.kind === 'csvEmpty') text = t.errCsvEmpty;
  else if (error.kind === 'csvColumns') text = t.errCsvColumns;
  else if (error.kind === 'csvRows') text = t.errCsvRows({ rows: error.rows });
  else if (error.kind === 'csvLarge') text = t.errCsvLarge;
  return `<p class="err" role="alert">${text}</p>`;
}

// Panelin «Strateji testi» bölümü. spec: sınırlanmış ayarlar. hist/result: veri ve test sonucu (yoksa null).
// error: { kind, … }. origin: sitenin kökü (paylaşım adresi için).
export function deskSection(cfg, { lang, spec, coins = [], hist = null, result = null, error = null, origin = '' }) {
  const L = LANGS.includes(lang) ? lang : 'tr';
  const t = deskText(L);
  const csv = hist?.source === 'csv';
  const share = !csv && origin && spec ? `${origin}/${L}?${specQuery(spec)}#test` : '';
  const range = hist && !csv ? { first: new Date(hist.t[0] * 1000).toISOString().slice(0, 10), last: new Date(hist.t[hist.t.length - 1] * 1000).toISOString().slice(0, 10) } : null;
  const body = result ? resultHtml(t, cfg, L, result, hist, share) : error ? errorHtml(t, error) : '';
  return `<section class="blk" id="test">
<p class="kicker">${t.kicker}</p>
<h2 class="big">${t.h1}</h2>
<p class="lead">${t.lead}</p>
<p class="note">${t.promise}</p>
<div class="desk">
${spec ? form(t, cfg, { lang: L, spec, coins, range }) : ''}
<div class="res" id="r">${body}</div>
</div>
</section>`;
}
