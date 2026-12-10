"""Test masası motorunun karşılaştırıldığı referans değerleri üretir.

Kendi motorumuz bağımsız bir JavaScript uygulamasıdır; vectorbt'ten kod içermez. Bu betik yalnızca
vectorbt'i (https://github.com/polakowo/vectorbt) aynı girdilerle çalıştırıp çıktısını kaydeder;
`npm test` bizim motorun aynı sayıları verdiğini denetler.

Kullanım (vectorbt kurulu bir Python ortamında):
    python tools/vectorbt-referans.py günlük.json haftalık.json test/fixtures/vectorbt-referans.json
İlk iki dosya Kraken'in /0/public/OHLC yanıtlarıdır (interval=1440 ve interval=10080).
"""
import json
import sys
import warnings

warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
import vectorbt as vbt

SAMPLES = 48


def load(path):
    body = json.load(open(path))
    key = [k for k in body["result"] if k != "last"][0]
    rows = body["result"][key][:-1]  # son mum henüz kapanmamıştır
    idx = pd.to_datetime([r[0] for r in rows], unit="s")
    frame = pd.DataFrame(
        {name: [float(r[i]) for r in rows] for i, name in enumerate(["open", "high", "low", "close"], start=1)},
        index=idx,
    )
    return frame


def num(v):
    if v is None:
        return None
    v = float(v)
    return None if not np.isfinite(v) else v


def series_check(s):
    """Uzun bir diziyi küçük ama sıkı bir denetime indirger: ilk geçerli sıra, toplam ve örnek değerler."""
    a = np.asarray(s, dtype=float)
    valid = np.flatnonzero(np.isfinite(a))
    picks = sorted(set(np.linspace(0, len(a) - 1, SAMPLES).astype(int).tolist()))
    return {
        "first_valid": int(valid[0]) if len(valid) else None,
        "count_valid": int(len(valid)),
        "sum": num(a[valid].sum()) if len(valid) else None,
        "samples": [[int(i), num(a[i])] for i in picks],
    }


def true_idx(mask):
    return np.flatnonzero(np.asarray(mask, dtype=bool)).astype(int).tolist()


def td_bars(td, bar):
    return None if pd.isna(td) else float(pd.Timedelta(td) / bar)


def portfolio_out(pf, bar):
    st = pf.stats()
    orders = pf.orders.values
    trades = pf.trades.values
    value = pf.value()
    rets = pf.returns()
    racc = rets.vbt.returns(freq=bar)
    dd = pf.drawdowns
    out = {
        "orders": [
            {"i": int(o["idx"]), "side": int(o["side"]), "size": float(o["size"]), "price": float(o["price"]), "fees": float(o["fees"])}
            for o in orders
        ],
        "trades": [
            {
                "entry_i": int(t["entry_idx"]), "exit_i": int(t["exit_idx"]), "size": float(t["size"]),
                "entry_price": float(t["entry_price"]), "exit_price": float(t["exit_price"]),
                "entry_fees": float(t["entry_fees"]), "exit_fees": float(t["exit_fees"]),
                "pnl": float(t["pnl"]), "return": float(t["return"]), "status": int(t["status"]),
            }
            for t in trades
        ],
        "value": series_check(value),
        "returns": series_check(rets),
        "final_value": num(pf.final_value()),
        "total_return": num(pf.total_return()),
        "stats": {
            "end_value": num(st["End Value"]),
            "total_return_pct": num(st["Total Return [%]"]),
            "benchmark_return_pct": num(st["Benchmark Return [%]"]),
            "max_gross_exposure_pct": num(st["Max Gross Exposure [%]"]),
            "total_fees_paid": num(st["Total Fees Paid"]),
            "max_drawdown_pct": num(st["Max Drawdown [%]"]),
            "max_drawdown_duration_bars": td_bars(st["Max Drawdown Duration"], bar),
            "total_trades": int(st["Total Trades"]),
            "closed_trades": int(st["Total Closed Trades"]),
            "open_trades": int(st["Total Open Trades"]),
            "open_trade_pnl": num(st["Open Trade PnL"]),
            "win_rate_pct": num(st["Win Rate [%]"]),
            "best_trade_pct": num(st["Best Trade [%]"]),
            "worst_trade_pct": num(st["Worst Trade [%]"]),
            "avg_winning_trade_pct": num(st["Avg Winning Trade [%]"]),
            "avg_losing_trade_pct": num(st["Avg Losing Trade [%]"]),
            "avg_winning_duration_bars": td_bars(st["Avg Winning Trade Duration"], bar),
            "avg_losing_duration_bars": td_bars(st["Avg Losing Trade Duration"], bar),
            "profit_factor": num(st["Profit Factor"]),
            "expectancy": num(st["Expectancy"]),
            "sharpe": num(st["Sharpe Ratio"]),
            "calmar": num(st["Calmar Ratio"]),
            "omega": num(st["Omega Ratio"]),
            "sortino": num(st["Sortino Ratio"]),
        },
        "returns_stats": {
            "annualized_return": num(racc.annualized()),
            "annualized_volatility": num(racc.annualized_volatility()),
            "downside_risk": num(racc.downside_risk()),
            "max_drawdown": num(racc.max_drawdown()),
            "value_at_risk": num(racc.value_at_risk()),
            "tail_ratio": num(racc.tail_ratio()),
        },
        "drawdowns": [
            {
                "peak_i": int(r["peak_idx"]), "start_i": int(r["start_idx"]), "valley_i": int(r["valley_idx"]),
                "end_i": int(r["end_idx"]), "peak_val": float(r["peak_val"]), "valley_val": float(r["valley_val"]),
                "end_val": float(r["end_val"]), "status": int(r["status"]),
            }
            for r in dd.values
        ],
    }
    return out


def crossover_signals(a, b):
    return a.vbt.crossed_above(b), a.vbt.crossed_below(b)


def build(frame, bar, label):
    close = frame["close"]
    out = {"label": label, "bar_days": bar / pd.Timedelta("1D"), "dates": [d.strftime("%Y-%m-%d") for d in frame.index]}
    for name in ["open", "high", "low", "close"]:
        out[name] = [float(v) for v in frame[name]]

    # ---- göstergeler
    ind = {}
    for n in (5, 20, 50):
        ind[f"sma{n}"] = series_check(vbt.MA.run(close, n).ma)
        ind[f"ema{n}"] = series_check(vbt.MA.run(close, n, ewm=True).ma)
    ind["mstd20"] = series_check(vbt.MSTD.run(close, 20).mstd)
    ind["mstd20_ewm"] = series_check(vbt.MSTD.run(close, 20, ewm=True).mstd)
    for n in (7, 14):
        ind[f"rsi{n}"] = series_check(vbt.RSI.run(close, n).rsi)
        ind[f"rsi{n}_ewm"] = series_check(vbt.RSI.run(close, n, ewm=True).rsi)
    bb = vbt.BBANDS.run(close, 20, alpha=2)
    ind["bb20_upper"] = series_check(bb.upper)
    ind["bb20_middle"] = series_check(bb.middle)
    ind["bb20_lower"] = series_check(bb.lower)
    ind["bb20_percent_b"] = series_check(bb.percent_b)
    ind["bb20_bandwidth"] = series_check(bb.bandwidth)
    macd = vbt.MACD.run(close, 12, 26, 9)
    ind["macd_default"] = series_check(macd.macd)
    ind["macd_default_signal"] = series_check(macd.signal)
    ind["macd_default_hist"] = series_check(macd.hist)
    macd_e = vbt.MACD.run(close, 12, 26, 9, macd_ewm=True, signal_ewm=True)
    ind["macd_ewm"] = series_check(macd_e.macd)
    ind["macd_ewm_signal"] = series_check(macd_e.signal)
    atr = vbt.ATR.run(frame["high"], frame["low"], close, 14)
    ind["atr14"] = series_check(atr.atr)
    out["indicators"] = ind

    # ---- sinyaller
    sma20, sma50 = vbt.MA.run(close, 20).ma, vbt.MA.run(close, 50).ma
    ema12, ema26 = vbt.MA.run(close, 12, ewm=True).ma, vbt.MA.run(close, 26, ewm=True).ma
    ma_en, ma_ex = crossover_signals(sma20, sma50)
    ema_en, ema_ex = crossover_signals(ema12, ema26)
    rsi14 = vbt.RSI.run(close, 14).rsi
    rsi_en, rsi_ex = rsi14 < 30, rsi14 > 70
    bb_en, bb_ex = close < bb.lower, close > bb.upper
    macd_en, macd_ex = crossover_signals(macd_e.macd, macd_e.signal)
    out["signals"] = {
        "sma20_50": {"entries": true_idx(ma_en), "exits": true_idx(ma_ex)},
        "ema12_26": {"entries": true_idx(ema_en), "exits": true_idx(ema_ex)},
        "rsi14_30_70": {"entries": true_idx(rsi_en), "exits": true_idx(rsi_ex)},
        "bb20_2": {"entries": true_idx(bb_en), "exits": true_idx(bb_ex)},
        "macd_ewm_12_26_9": {"entries": true_idx(macd_en), "exits": true_idx(macd_ex)},
    }

    # ---- senaryolar
    cost = dict(init_cash=10000, fees=0.001, slippage=0.0005, freq=bar)
    ohlc = dict(open=frame["open"], high=frame["high"], low=frame["low"])
    sc = {}
    sc["hold"] = {"params": {"init_cash": 10000, "fees": 0, "slippage": 0}, **portfolio_out(vbt.Portfolio.from_holding(close, init_cash=10000, freq=bar), bar)}
    sc["hold_costs"] = {"params": {"init_cash": 10000, "fees": 0.001, "slippage": 0.0005}, **portfolio_out(vbt.Portfolio.from_holding(close, **cost), bar)}
    sc["sma20_50_free"] = {"params": {"init_cash": 100, "fees": 0, "slippage": 0}, **portfolio_out(vbt.Portfolio.from_signals(close, ma_en, ma_ex, freq=bar), bar)}
    sc["sma20_50"] = {"params": {"init_cash": 10000, "fees": 0.001, "slippage": 0.0005}, **portfolio_out(vbt.Portfolio.from_signals(close, ma_en, ma_ex, **cost), bar)}
    sc["ema12_26"] = {"params": {"init_cash": 10000, "fees": 0.001, "slippage": 0.0005}, **portfolio_out(vbt.Portfolio.from_signals(close, ema_en, ema_ex, **cost), bar)}
    sc["rsi14_30_70"] = {"params": {"init_cash": 10000, "fees": 0.001, "slippage": 0.0005}, **portfolio_out(vbt.Portfolio.from_signals(close, rsi_en, rsi_ex, **cost), bar)}
    sc["bb20_2"] = {"params": {"init_cash": 10000, "fees": 0.001, "slippage": 0.0005}, **portfolio_out(vbt.Portfolio.from_signals(close, bb_en, bb_ex, **cost), bar)}
    sc["macd_ewm_12_26_9"] = {"params": {"init_cash": 10000, "fees": 0.001, "slippage": 0.0005}, **portfolio_out(vbt.Portfolio.from_signals(close, macd_en, macd_ex, **cost), bar)}
    # zarar-kes / kâr-al / izleyen zarar-kes: yalnız kapanışla ve tam mumla (açılış, en yüksek, en düşük)
    for key, kw in {
        "sl10": dict(sl_stop=0.10),
        "tp20": dict(tp_stop=0.20),
        "sl10_tp20": dict(sl_stop=0.10, tp_stop=0.20),
        "trail10": dict(sl_stop=0.10, sl_trail=True),
    }.items():
        sc[f"sma20_50_{key}_close"] = {"params": {**cost_params(cost), **stop_params(kw), "ohlc": False}, **portfolio_out(vbt.Portfolio.from_signals(close, ma_en, ma_ex, **cost, **kw), bar)}
        sc[f"sma20_50_{key}_ohlc"] = {"params": {**cost_params(cost), **stop_params(kw), "ohlc": True}, **portfolio_out(vbt.Portfolio.from_signals(close, ma_en, ma_ex, **cost, **ohlc, **kw), bar)}
    out["scenarios"] = sc

    # ---- düzenli alım: her ayın ilk mumunda sabit tutar (masraf dahil); nakit baştan yeterli
    amount = 100.0
    month = pd.Series(frame.index.to_period("M"), index=frame.index)
    first_of_month = month != month.shift(1)
    spend = pd.Series(np.nan, index=frame.index)
    spend[first_of_month] = amount / (1 + 0.001)
    n_buys = int(first_of_month.sum())
    pf = vbt.Portfolio.from_orders(close, size=spend, size_type="value", fees=0.001, init_cash=amount * n_buys, freq=bar)
    out["dca"] = {
        "params": {"amount": amount, "fees": 0.001, "slippage": 0, "rule": "first bar of each calendar month"},
        "buy_idx": true_idx(first_of_month),
        "orders": [{"i": int(o["idx"]), "size": float(o["size"]), "price": float(o["price"]), "fees": float(o["fees"])} for o in pf.orders.values],
        "final_units": num(pf.assets().iloc[-1]),
        "final_cash": num(pf.cash().iloc[-1]),
        "final_value": num(pf.final_value()),
        "asset_value": series_check(pf.asset_value()),
    }

    # ---- parametre taraması: hızlı ve yavaş ortalama pencereleri
    fasts = [5, 10, 15, 20, 30, 40]
    slows = [20, 40, 60, 100, 150, 200]
    grid = []
    for f in fasts:
        row = []
        for s in slows:
            if f >= s or s >= len(close):
                row.append(None)
                continue
            a, b = vbt.MA.run(close, f).ma, vbt.MA.run(close, s).ma
            en, ex = crossover_signals(a, b)
            row.append(num(vbt.Portfolio.from_signals(close, en, ex, **cost).total_return()))
        grid.append(row)
    out["sweep"] = {"fasts": fasts, "slows": slows, "total_return": grid, "params": cost_params(cost)}
    return out


def cost_params(cost):
    return {"init_cash": cost["init_cash"], "fees": cost["fees"], "slippage": cost["slippage"]}


def stop_params(kw):
    return {"sl_stop": kw.get("sl_stop"), "tp_stop": kw.get("tp_stop"), "sl_trail": bool(kw.get("sl_trail", False))}


def main():
    daily_path, weekly_path, out_path = sys.argv[1:4]
    import numba

    result = {
        "meta": {
            "vectorbt": vbt.__version__, "numpy": np.__version__, "pandas": pd.__version__, "numba": numba.__version__,
            "source": "Kraken public OHLC, XBT/EUR; last (unfinished) candle dropped",
            "note": "Reference output only. No vectorbt code is included in this repository.",
        },
        "daily": build(load(daily_path), pd.Timedelta("1D"), "XBT/EUR daily"),
        "weekly": build(load(weekly_path), pd.Timedelta("7D"), "XBT/EUR weekly"),
    }
    with open(out_path, "w") as fh:
        json.dump(result, fh, separators=(",", ":"))
    print("wrote", out_path)


if __name__ == "__main__":
    main()
