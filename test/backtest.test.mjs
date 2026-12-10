// Test motoru, vectorbt'in aynı girdilerle verdiği sayılarla karşılaştırılır. Referans dosyası
// `tools/vectorbt-referans.py` ile gerçek Kraken XBT/EUR verisinden üretilmiştir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sma, ema, rollingStd, rsi, bollinger, macd, atr, crossedAbove, crossedBelow, above, below } from '../src/backtest/indicators.js';
import { simulate, hold, accumulate } from '../src/backtest/engine.js';
import { summarize, drawdowns } from '../src/backtest/metrics.js';

const REF = JSON.parse(readFileSync(new URL('./fixtures/vectorbt-referans.json', import.meta.url), 'utf8'));
const TOL = 1e-9;

function near(actual, expected, label, tol = TOL) {
  if (expected === null) {
    assert.ok(!Number.isFinite(actual), `${label}: sonlu olmamalı, ${actual} geldi`);
    return;
  }
  const scale = Math.max(1, Math.abs(expected));
  assert.ok(Math.abs(actual - expected) <= tol * scale, `${label}: ${actual} ≠ ${expected}`);
}

function checkSeries(actual, ref, label, tol = TOL) {
  let first = null;
  let count = 0;
  let sum = 0;
  for (let i = 0; i < actual.length; i++) {
    if (Number.isFinite(actual[i])) {
      if (first === null) first = i;
      count++;
      sum += actual[i];
    }
  }
  assert.equal(first, ref.first_valid, `${label}: ilk geçerli sıra`);
  assert.equal(count, ref.count_valid, `${label}: geçerli değer sayısı`);
  if (ref.sum !== null) near(sum, ref.sum, `${label}: toplam`, tol);
  for (const [i, v] of ref.samples) near(actual[i], v, `${label}[${i}]`, tol);
}

const indices = (mask) => Array.from(mask).flatMap((v, i) => (v ? [i] : []));
const maskOf = (n, list) => {
  const m = new Uint8Array(n);
  for (const i of list) m[i] = 1;
  return m;
};

for (const key of ['daily', 'weekly']) {
  const ref = REF[key];
  const close = Float64Array.from(ref.close);
  const open = Float64Array.from(ref.open);
  const high = Float64Array.from(ref.high);
  const low = Float64Array.from(ref.low);
  const n = close.length;
  const barDays = ref.bar_days;
  const ind = ref.indicators;

  test(`göstergeler vectorbt ile aynı (${key})`, () => {
    for (const w of [5, 20, 50]) {
      checkSeries(sma(close, w), ind[`sma${w}`], `sma${w}`);
      checkSeries(ema(close, w), ind[`ema${w}`], `ema${w}`);
    }
    checkSeries(rollingStd(close, 20), ind.mstd20, 'mstd20');
    for (const w of [7, 14]) {
      checkSeries(rsi(close, w), ind[`rsi${w}`], `rsi${w}`);
      checkSeries(rsi(close, w, true), ind[`rsi${w}_ewm`], `rsi${w}_ewm`);
    }
    const bb = bollinger(close, 20, 2);
    checkSeries(bb.upper, ind.bb20_upper, 'bb üst');
    checkSeries(bb.middle, ind.bb20_middle, 'bb orta');
    checkSeries(bb.lower, ind.bb20_lower, 'bb alt');
    const plain = macd(close, 12, 26, 9, false);
    checkSeries(plain.macd, ind.macd_default, 'macd basit');
    checkSeries(plain.signal, ind.macd_default_signal, 'macd basit sinyal', 1e-8);
    checkSeries(plain.hist, ind.macd_default_hist, 'macd basit fark', 1e-8);
    const expo = macd(close, 12, 26, 9, true);
    checkSeries(expo.macd, ind.macd_ewm, 'macd üstel');
    checkSeries(expo.signal, ind.macd_ewm_signal, 'macd üstel sinyal');
    checkSeries(atr(high, low, close, 14), ind.atr14, 'atr14');
  });

  const signals = {
    sma20_50: () => {
      const a = sma(close, 20);
      const b = sma(close, 50);
      return [crossedAbove(a, b), crossedBelow(a, b)];
    },
    ema12_26: () => {
      const a = ema(close, 12);
      const b = ema(close, 26);
      return [crossedAbove(a, b), crossedBelow(a, b)];
    },
    rsi14_30_70: () => {
      const r = rsi(close, 14);
      return [below(r, 30), above(r, 70)];
    },
    bb20_2: () => {
      const bb = bollinger(close, 20, 2);
      return [below(close, bb.lower), above(close, bb.upper)];
    },
    macd_ewm_12_26_9: () => {
      const m = macd(close, 12, 26, 9, true);
      return [crossedAbove(m.macd, m.signal), crossedBelow(m.macd, m.signal)];
    },
  };

  test(`sinyaller vectorbt ile aynı mumlarda (${key})`, () => {
    for (const [name, make] of Object.entries(signals)) {
      const [en, ex] = make();
      assert.deepEqual(indices(en), ref.signals[name].entries, `${name} giriş`);
      assert.deepEqual(indices(ex), ref.signals[name].exits, `${name} çıkış`);
    }
  });

  const run = (name, sc) => {
    const p = sc.params;
    if (name.startsWith('hold')) return hold({ close, cash: p.init_cash, fee: p.fees, slippage: p.slippage });
    const base = name.replace(/_(free|sl10_tp20|sl10|tp20|trail10)?(_close|_ohlc)?$/, '').replace(/_free$/, '');
    const sig = ref.signals[base] ?? ref.signals[name];
    assert.ok(sig, `${name}: sinyal bulunamadı (${base})`);
    return simulate({
      close,
      ...(p.ohlc ? { open, high, low } : {}),
      entries: maskOf(n, sig.entries),
      exits: maskOf(n, sig.exits),
      cash: p.init_cash,
      fee: p.fees,
      slippage: p.slippage,
      stopLoss: p.sl_stop ?? 0,
      takeProfit: p.tp_stop ?? 0,
      trailing: p.sl_trail ?? false,
    });
  };

  for (const [name, sc] of Object.entries(ref.scenarios)) {
    test(`${key} · ${name}: emirler, işlemler ve ölçütler vectorbt ile aynı`, () => {
      const sim = run(name, sc);

      assert.equal(sim.orders.length, sc.orders.length, 'emir sayısı');
      sim.orders.forEach((o, k) => {
        const r = sc.orders[k];
        assert.equal(o.i, r.i, `emir ${k} mumu`);
        assert.equal(o.side === 'buy' ? 0 : 1, r.side, `emir ${k} yönü`);
        near(o.size, r.size, `emir ${k} miktar`);
        near(o.price, r.price, `emir ${k} fiyat`);
        near(o.fees, r.fees, `emir ${k} komisyon`);
      });

      assert.equal(sim.trades.length, sc.trades.length, 'işlem sayısı');
      sim.trades.forEach((t, k) => {
        const r = sc.trades[k];
        assert.equal(t.entryI, r.entry_i, `işlem ${k} giriş`);
        assert.equal(t.exitI, r.exit_i, `işlem ${k} çıkış`);
        assert.equal(t.open ? 0 : 1, r.status, `işlem ${k} durumu`);
        near(t.entryPrice, r.entry_price, `işlem ${k} giriş fiyatı`);
        near(t.exitPrice, r.exit_price, `işlem ${k} çıkış fiyatı`);
        near(t.pnl, r.pnl, `işlem ${k} kâr/zarar`);
        near(t.ret, r.return, `işlem ${k} getiri`);
      });

      checkSeries(sim.value, sc.value, 'değer dizisi');
      const s = summarize(sim, close, barDays);
      checkSeries(s.returns, sc.returns, 'getiri dizisi');

      const st = sc.stats;
      near(s.final, st.end_value, 'son değer');
      near(s.totalReturn * 100, st.total_return_pct, 'toplam getiri');
      near(s.benchmarkReturn * 100, st.benchmark_return_pct, 'al-tut getirisi');
      near(s.fees, st.total_fees_paid, 'komisyon toplamı');
      near(s.maxDrawdown * 100, st.max_drawdown_pct, 'en büyük düşüş');
      near(s.maxDrawdownBars, st.max_drawdown_duration_bars, 'en uzun düşüş süresi');
      assert.equal(s.trades.total, st.total_trades, 'işlem sayısı');
      assert.equal(s.trades.closed, st.closed_trades, 'kapanan işlem');
      assert.equal(s.trades.open, st.open_trades, 'açık işlem');
      near(s.trades.openPnl, st.open_trade_pnl, 'açık işlem kâr/zarar');
      near(s.trades.winRate * 100, st.win_rate_pct, 'kazanma oranı');
      near(s.trades.best * 100, st.best_trade_pct, 'en iyi işlem');
      near(s.trades.worst * 100, st.worst_trade_pct, 'en kötü işlem');
      near(s.trades.avgWin * 100, st.avg_winning_trade_pct, 'ortalama kazanç');
      near(s.trades.avgLoss * 100, st.avg_losing_trade_pct, 'ortalama kayıp');
      near(s.trades.avgWinBars, st.avg_winning_duration_bars, 'kazanan işlem süresi');
      near(s.trades.avgLossBars, st.avg_losing_duration_bars, 'kaybeden işlem süresi');
      near(s.trades.profitFactor, st.profit_factor, 'kâr faktörü');
      near(s.trades.expectancy, st.expectancy, 'beklenti');
      near(s.sharpe, st.sharpe, 'Sharpe');
      near(s.sortino, st.sortino, 'Sortino');
      near(s.calmar, st.calmar, 'Calmar');
      near(s.omega, st.omega, 'Omega');
      near(s.annualReturn, sc.returns_stats.annualized_return, 'yıllık getiri');
      near(s.volatility, sc.returns_stats.annualized_volatility, 'yıllık oynaklık');
      near(s.downside, sc.returns_stats.downside_risk, 'aşağı yön riski');
      near(-s.maxDrawdown, sc.returns_stats.max_drawdown, 'en büyük düşüş (getiriden)');

      const dd = drawdowns(sim.value);
      assert.equal(dd.length, sc.drawdowns.length, 'düşüş dönemi sayısı');
      dd.forEach((d, k) => {
        const r = sc.drawdowns[k];
        assert.equal(d.peakI, r.peak_i, `düşüş ${k} tepe`);
        assert.equal(d.valleyI, r.valley_i, `düşüş ${k} dip`);
        assert.equal(d.endI, r.end_i, `düşüş ${k} bitiş`);
        assert.equal(d.recovered ? 1 : 0, r.status, `düşüş ${k} durumu`);
      });
    });
  }

  test(`${key} · düzenli alım vectorbt ile aynı`, () => {
    const d = ref.dca;
    const r = accumulate({ close, buys: maskOf(n, d.buy_idx), amount: d.params.amount, fee: d.params.fees });
    assert.equal(r.orders.length, d.orders.length);
    r.orders.forEach((o, k) => {
      assert.equal(o.i, d.orders[k].i);
      near(o.size, d.orders[k].size, `alım ${k} miktar`);
      near(o.price, d.orders[k].price, `alım ${k} fiyat`);
      near(o.fees, d.orders[k].fees, `alım ${k} komisyon`);
    });
    near(r.units, d.final_units, 'toplam adet');
    near(r.value[n - 1], d.final_value, 'son değer');
    checkSeries(r.value, d.asset_value, 'değer dizisi');
    near(r.paid, d.params.amount * d.buy_idx.length, 'yatırılan');
  });

  test(`${key} · parametre taraması vectorbt ile aynı`, () => {
    const { fasts, slows, total_return: grid, params } = ref.sweep;
    const cache = new Map();
    const ma = (w) => cache.get(w) ?? cache.set(w, sma(close, w)).get(w);
    fasts.forEach((f, a) => {
      slows.forEach((s, b) => {
        const want = grid[a][b];
        if (f >= s || s >= n) return assert.equal(want, null);
        const sim = simulate({
          close,
          entries: crossedAbove(ma(f), ma(s)),
          exits: crossedBelow(ma(f), ma(s)),
          cash: params.init_cash,
          fee: params.fees,
          slippage: params.slippage,
        });
        near((sim.value[n - 1] - params.init_cash) / params.init_cash, want, `tarama ${f}/${s}`);
      });
    });
  });
}

test('simülasyon: çelişen sinyaller yok sayılır, nakit yoksa alınmaz', () => {
  const close = Float64Array.from([10, 11, 12, 13]);
  const both = simulate({ close, entries: [1, 0, 0, 0], exits: [1, 0, 0, 0], cash: 100 });
  assert.equal(both.orders.length, 0);
  assert.equal(both.value[3], 100);
  const twice = simulate({ close, entries: [1, 1, 0, 0], exits: [0, 0, 0, 1], cash: 100 });
  assert.deepEqual(twice.orders.map((o) => [o.i, o.side]), [[0, 'buy'], [3, 'sell']]);
  assert.equal(twice.value[3], 130);
});

test('simülasyon: zarar-kes açılışta boşlukla geçilirse açılıştan satılır', () => {
  const close = Float64Array.from([100, 100, 70, 80]);
  const open = Float64Array.from([100, 100, 80, 70]);
  const high = Float64Array.from([100, 101, 82, 80]);
  const low = Float64Array.from([100, 99, 69, 70]);
  const sim = simulate({ close, open, high, low, entries: [1, 0, 0, 0], exits: [0, 0, 0, 0], cash: 100, stopLoss: 0.1 });
  assert.deepEqual(sim.orders.map((o) => [o.i, o.side, o.price, o.reason]), [[0, 'buy', 100, 'signal'], [2, 'sell', 80, 'stop']]);
  assert.equal(sim.value[3], 80);
});
