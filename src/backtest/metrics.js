// Sonuç ölçütleri. Tanımlar bilinen finans formülleridir; sayılar vectorbt'in `stats()` çıktısıyla
// karşılaştırılarak sınanır. Yıllıklandırmada yıl 365 gün sayılır (kripto her gün işlem görür).

const YEAR_DAYS = 365;

// Değer dizisinden mum getirileri; ilk getiri başlangıç sermayesine göredir.
export function returnsOf(value, initial) {
  const out = new Float64Array(value.length);
  let prev = initial;
  for (let i = 0; i < value.length; i++) {
    out[i] = prev === 0 ? 0 : (value[i] - prev) / prev;
    prev = value[i];
  }
  return out;
}

// Tepeden düşüş dizisi (0 = tepede, −0,3 = tepenin %30 altında).
export function drawdownSeries(value) {
  const out = new Float64Array(value.length);
  let peak = -Infinity;
  for (let i = 0; i < value.length; i++) {
    if (value[i] > peak) peak = value[i];
    out[i] = peak > 0 ? value[i] / peak - 1 : 0;
  }
  return out;
}

// Düşüş dönemleri: tepe, dip, toparlanma. Süre, tepenin altında geçen mum sayısıdır; toparlanmamış
// son dönemde son mum da sayılır.
export function drawdowns(value) {
  const list = [];
  let peakI = 0;
  let cur = null;
  for (let i = 1; i < value.length; i++) {
    const v = value[i];
    if (cur) {
      if (v >= value[cur.peakI]) {
        cur.endI = i;
        cur.recovered = true;
        cur.bars = i - cur.startI;
        list.push(cur);
        cur = null;
        peakI = i;
      } else if (v < value[cur.valleyI]) {
        cur.valleyI = i;
      }
    } else if (v < value[peakI]) {
      cur = { peakI, startI: i, valleyI: i, endI: i, recovered: false, bars: 0 };
    } else {
      peakI = i;
    }
  }
  if (cur) {
    cur.endI = value.length - 1;
    cur.bars = cur.endI - cur.startI + 1;
    list.push(cur);
  }
  for (const d of list) d.depth = value[d.valleyI] / value[d.peakI] - 1;
  return list;
}

function mean(a) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return a.length ? s / a.length : NaN;
}

function std(a, ddof = 1) {
  if (a.length <= ddof) return NaN;
  const m = mean(a);
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m);
  return Math.sqrt(s / (a.length - ddof));
}

// Getiri dizisinden risk ölçütleri. `barDays`: bir mumun gün cinsinden uzunluğu.
export function riskStats(returns, barDays = 1) {
  const n = returns.length;
  const perYear = YEAR_DAYS / barDays;
  if (n < 2) return { perYear, annualReturn: NaN, volatility: NaN, sharpe: NaN, sortino: NaN, omega: NaN, downside: NaN };
  let growth = 1;
  let gains = 0;
  let losses = 0;
  let downSq = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < n; i++) {
    const r = returns[i];
    growth *= 1 + r;
    if (r > 0) gains += r;
    else if (r < 0) {
      losses -= r;
      downSq += r * r;
    }
    if (r < lo) lo = r;
    if (r > hi) hi = r;
  }
  const avg = mean(returns);
  const sd = std(returns, 1);
  const flat = lo === hi;
  const downside = Math.sqrt(downSq / n) * Math.sqrt(perYear);
  return {
    perYear,
    annualReturn: growth ** (perYear / n) - 1,
    volatility: sd * Math.sqrt(perYear),
    sharpe: sd === 0 || flat ? (avg === 0 ? NaN : Math.sign(avg) * Infinity) : (avg / sd) * Math.sqrt(perYear),
    sortino: downside === 0 ? (avg === 0 ? NaN : Infinity) : (avg * perYear) / downside,
    omega: losses === 0 ? Infinity : gains / losses,
    downside,
  };
}

// Kapanmış işlemlerin özeti. Açık işlem kazanma oranına ve ortalamalara girmez.
export function tradeStats(trades) {
  const closed = trades.filter((t) => !t.open);
  const openTrade = trades.find((t) => t.open) ?? null;
  const wins = closed.filter((t) => t.pnl > 0);
  const losses = closed.filter((t) => t.pnl < 0);
  const sum = (list, f) => list.reduce((s, t) => s + f(t), 0);
  const avg = (list, f) => (list.length ? sum(list, f) / list.length : NaN);
  const grossWin = sum(wins, (t) => t.pnl);
  const grossLoss = -sum(losses, (t) => t.pnl);
  return {
    total: trades.length,
    closed: closed.length,
    open: openTrade ? 1 : 0,
    openPnl: openTrade ? openTrade.pnl : 0,
    wins: wins.length,
    losses: losses.length,
    winRate: closed.length ? wins.length / closed.length : NaN,
    best: closed.length ? Math.max(...closed.map((t) => t.ret)) : NaN,
    worst: closed.length ? Math.min(...closed.map((t) => t.ret)) : NaN,
    avgWin: avg(wins, (t) => t.ret),
    avgLoss: avg(losses, (t) => t.ret),
    avgWinBars: avg(wins, (t) => t.exitI - t.entryI),
    avgLossBars: avg(losses, (t) => t.exitI - t.entryI),
    profitFactor: closed.length ? (grossLoss === 0 ? (grossWin === 0 ? NaN : Infinity) : grossWin / grossLoss) : NaN,
    expectancy: avg(closed, (t) => t.pnl),
  };
}

// Bir simülasyon sonucunun tam özeti.
export function summarize(sim, close, barDays = 1) {
  const { value, initialCash } = sim;
  const n = value.length;
  const final = n ? value[n - 1] : initialCash;
  const returns = returnsOf(value, initialCash);
  const risk = riskStats(returns, barDays);
  const dds = drawdowns(value);
  let worst = null;
  let longest = 0;
  for (const d of dds) {
    if (!worst || d.depth < worst.depth) worst = d;
    if (d.bars > longest) longest = d.bars;
  }
  const maxDrawdown = worst ? -worst.depth : 0;
  let exposed = 0;
  if (sim.inMarket) for (let i = 0; i < n; i++) exposed += sim.inMarket[i];
  return {
    initial: initialCash,
    final,
    totalReturn: (final - initialCash) / initialCash,
    benchmarkReturn: n ? close[n - 1] / close[0] - 1 : NaN,
    fees: sim.orders.reduce((s, o) => s + o.fees, 0),
    orders: sim.orders.length,
    maxDrawdown,
    worstDrawdown: worst,
    maxDrawdownBars: longest,
    exposure: n ? exposed / n : 0,
    ...risk,
    calmar: maxDrawdown === 0 ? NaN : risk.annualReturn / maxDrawdown,
    trades: tradeStats(sim.trades),
    returns,
  };
}
