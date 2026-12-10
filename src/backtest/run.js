// Bir testi baştan sona çalıştırır: dönem seçimi, kural, simülasyon, karşılaştırmalar. Sayfa ve bot
// aynı sonucu kullanır. Burada metin üretilmez; yalnızca sayılar.

import { simulate, hold, accumulate } from './engine.js';
import { summarize } from './metrics.js';
import { buildSignals, warmup, sweepAxes, isTrading } from './strategies.js';

export const MIN_BARS = 30;
const DAY = 86400;

export const dateOf = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);

function firstAtOrAfter(t, sec) {
  let lo = 0;
  let hi = t.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (t[mid] < sec) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// Düzenli alım günleri: her takvim ayının ya da her haftanın (pazartesi başlar) ilk mumu.
export function planMask(t, every) {
  const mask = new Uint8Array(t.length);
  let last = null;
  for (let i = 0; i < t.length; i++) {
    const d = new Date(t[i] * 1000);
    const key = every === 'w' ? Math.floor((t[i] / DAY + 3) / 7) : d.getUTCFullYear() * 12 + d.getUTCMonth();
    if (key !== last) mask[i] = 1;
    last = key;
  }
  return mask;
}

// «Herhangi bir gün alıp N mum bekleseydin» dağılımı: kaç başlangıç, kaçı artıda, ortanca, en kötü, en iyi.
export function holdingPeriods(close, horizons, minCount = 20) {
  const out = [];
  for (const bars of horizons) {
    const count = close.length - bars;
    if (count < minCount) continue;
    const r = new Float64Array(count);
    let up = 0;
    for (let i = 0; i < count; i++) {
      r[i] = close[i + bars] / close[i] - 1;
      if (r[i] > 0) up++;
    }
    r.sort();
    const mid = count >> 1;
    out.push({ bars, count, positive: up / count, median: count % 2 ? r[mid] : (r[mid - 1] + r[mid]) / 2, worst: r[0], best: r[count - 1] });
  }
  return out;
}

// Takvim yılı getirileri: strateji ve al-tut yan yana.
function yearly(t, value, base, initial) {
  const rows = [];
  let prevV = initial;
  let prevB = initial;
  for (let i = 0; i < t.length; i++) {
    const year = new Date(t[i] * 1000).getUTCFullYear();
    const lastOfYear = i === t.length - 1 || new Date(t[i + 1] * 1000).getUTCFullYear() !== year;
    if (!lastOfYear) continue;
    rows.push({ year, strategy: value[i] / prevV - 1, hold: base[i] / prevB - 1 });
    prevV = value[i];
    prevB = base[i];
  }
  return rows;
}

const HORIZONS = { d: [30, 90, 180, 365], w: [4, 13, 26, 52, 104, 208] };

function costs(spec) {
  return { cash: spec.cash, fee: spec.fee / 100, slippage: spec.slip / 100 };
}

function stops(spec) {
  return { stopLoss: spec.sl / 100, takeProfit: spec.tp / 100, trailing: spec.tr };
}

// hist: { t: saniye cinsinden mum açılışları, close, open?, high?, low?, barDays }.
export function runTest(spec, hist) {
  const { t, close } = hist;
  const n = close.length;
  const barDays = hist.barDays;
  const fromI = spec.from ? firstAtOrAfter(t, Date.parse(`${spec.from}T00:00:00Z`) / 1000) : 0;
  const toI = spec.to ? firstAtOrAfter(t, Date.parse(`${spec.to}T00:00:00Z`) / 1000 + DAY) - 1 : n - 1;
  const warm = warmup(spec);
  const a = Math.max(fromI, warm);
  const b = toI;
  const bars = b - a + 1;
  if (bars < MIN_BARS) return { error: 'short', have: Math.max(0, bars), need: MIN_BARS, warm, total: n };

  const cut = (arr) => (arr ? arr.subarray(a, b + 1) : null);
  const w = { t: cut(t), close: cut(close), open: cut(hist.open), high: cut(hist.high), low: cut(hist.low) };
  const base = hold({ close: w.close, ...costs(spec) });
  const baseSum = summarize(base, w.close, barDays);
  const result = {
    spec,
    barDays,
    window: { a, b, bars, warm: a - fromI, from: dateOf(t[a]), to: dateOf(t[b]), days: Math.round(bars * barDays) },
    data: { n, first: dateOf(t[0]), last: dateOf(t[n - 1]) },
    w,
    hold: { sim: base, sum: baseSum },
    periods: holdingPeriods(w.close, HORIZONS[spec.tf] || HORIZONS.d),
  };

  if (spec.s === 'dca') {
    const buys = planMask(w.t, spec.de);
    const plan = accumulate({ close: w.close, buys, amount: spec.da, fee: spec.fee / 100, slippage: spec.slip / 100 });
    const lump = hold({ close: w.close, cash: plan.paid, fee: spec.fee / 100, slippage: spec.slip / 100 });
    let worst = 0;
    let worstI = -1;
    let ahead = 0;
    let active = 0;
    for (let i = 0; i < bars; i++) {
      if (!plan.invested[i]) continue;
      active++;
      const r = plan.value[i] / plan.invested[i] - 1;
      if (r >= 0) ahead++;
      if (r < worst) { worst = r; worstI = i; }
    }
    const final = plan.value[bars - 1];
    result.dca = {
      plan,
      buys: plan.orders.length,
      final,
      gain: final - plan.paid,
      gainPct: plan.paid ? final / plan.paid - 1 : NaN,
      lastPrice: w.close[bars - 1],
      worst,
      worstI,
      aheadShare: active ? ahead / active : NaN,
      lump: { sim: lump, final: lump.value[bars - 1], gainPct: plan.paid ? lump.value[bars - 1] / plan.paid - 1 : NaN },
    };
    return result;
  }

  if (!isTrading(spec.s)) {
    result.strat = result.hold;
    result.years = yearly(w.t, base.value, base.value, spec.cash);
    return result;
  }

  const sig = buildSignals(spec, close);
  const args = { close: w.close, open: w.open, high: w.high, low: w.low, entries: cut(sig.entries), exits: cut(sig.exits), ...costs(spec), ...stops(spec) };
  const sim = simulate(args);
  const sum = summarize(sim, w.close, barDays);
  const free = simulate({ ...args, fee: 0, slippage: 0 });
  result.strat = { sim, sum };
  result.free = { final: free.value[bars - 1], totalReturn: free.value[bars - 1] / spec.cash - 1 };
  result.overlays = Object.fromEntries(Object.entries(sig.overlays || {}).map(([k, v]) => [k, cut(v)]));
  result.panel = Object.fromEntries(Object.entries(sig.panel || {}).map(([k, v]) => [k, cut(v)]));
  result.years = yearly(w.t, sim.value, base.value, spec.cash);
  if (spec.opt) result.sweep = sweep(spec, hist, fromI, b);
  return result;
}

// Parametre taraması. Bütün hücreler aynı dönemde sınanır (en uzun pencerenin ısınması beklenir).
// Dönem ayrıca ikiye bölünür: ilk üçte ikide en iyi çıkan ayarın son üçte birde ne yaptığına bakılır.
// Bu, «geçmişe en iyi uyan ayar» ile «sonradan işe yarayan ayar» arasındaki farkı gösterir.
function sweep(spec, hist, fromI, b) {
  const { close } = hist;
  const axes = sweepAxes(spec, Math.floor((b + 1) / 3));
  if (!axes) return null;
  let warm = 0;
  for (const x of axes.xs) for (const y of axes.ys) if (axes.valid(x, y)) warm = Math.max(warm, warmup({ ...spec, [axes.x]: x, [axes.y]: y }));
  const a = Math.max(fromI, warm);
  const bars = b - a + 1;
  if (bars < MIN_BARS * 2) return null;
  const split = a + Math.floor((bars * 2) / 3);
  const part = (arr, lo, hi) => (arr ? arr.subarray(lo, hi + 1) : null);
  const run = (sig, lo, hi) => {
    const sim = simulate({
      close: part(close, lo, hi), open: part(hist.open, lo, hi), high: part(hist.high, lo, hi), low: part(hist.low, lo, hi),
      entries: part(sig.entries, lo, hi), exits: part(sig.exits, lo, hi), ...costs(spec), ...stops(spec),
    });
    return { ret: sim.value[hi - lo] / spec.cash - 1, trades: sim.trades.length };
  };
  const holdRet = (lo, hi) => {
    const sim = hold({ close: part(close, lo, hi), ...costs(spec) });
    return sim.value[hi - lo] / spec.cash - 1;
  };

  const cells = [];
  const grid = axes.ys.map((y) => axes.xs.map((x) => {
    if (!axes.valid(x, y)) return null;
    const sig = buildSignals({ ...spec, [axes.x]: x, [axes.y]: y }, close);
    const full = run(sig, a, b);
    const cell = { x, y, ret: full.ret, trades: full.trades, early: run(sig, a, split - 1).ret, late: run(sig, split, b).ret, own: x === spec[axes.x] && y === spec[axes.y] };
    cells.push(cell);
    return cell;
  }));
  if (!cells.length) return null;

  const by = (f) => cells.reduce((best, c) => (f(c) > f(best) ? c : best));
  const sorted = (f) => cells.map(f).sort((p, q) => p - q);
  const median = (list) => (list.length % 2 ? list[list.length >> 1] : (list[list.length / 2 - 1] + list[list.length / 2]) / 2);
  const holdFull = holdRet(a, b);
  return {
    x: axes.x,
    y: axes.y,
    xs: axes.xs,
    ys: axes.ys,
    grid,
    count: cells.length,
    from: dateOf(hist.t[a]),
    to: dateOf(hist.t[b]),
    splitDate: dateOf(hist.t[split]),
    hold: { full: holdFull, early: holdRet(a, split - 1), late: holdRet(split, b) },
    best: by((c) => c.ret),
    worst: by((c) => -c.ret),
    median: median(sorted((c) => c.ret)),
    beatHold: cells.filter((c) => c.ret > holdFull).length,
    bestEarly: by((c) => c.early),
    medianLate: median(sorted((c) => c.late)),
  };
}
