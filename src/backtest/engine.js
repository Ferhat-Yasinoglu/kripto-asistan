// Geçmiş veride alım-satım simülasyonu. Bağımsız yazılmıştır; kurallar vectorbt'in
// `Portfolio.from_signals` varsayılanlarıyla aynı sonucu verecek biçimde seçilmiş ve onun çıktısıyla
// sınanmıştır (test/backtest.test.mjs):
//
// - Yalnız alış yönü: sinyal gelince eldeki nakdin tamamıyla alınır, çıkışta tamamı satılır.
// - İşlem, sinyalin oluştuğu mumun kapanışında gerçekleşir. Fiyat kayması alışta fiyatı yükseltir,
//   satışta düşürür; komisyon işlem tutarı üzerinden alınır.
// - Aynı mumda hem giriş hem çıkış sinyali varsa ikisi de yok sayılır.
// - Zarar-kes / kâr-al, girişten sonraki mumdan başlayarak denetlenir ve sinyalden önce gelir.
//   Seviye girişin yapıldığı kapanışa göre hesaplanır; izleyen zarar-kes en yüksek fiyatı izler.
//   Mum açılışta seviyeyi geçmişse açılış fiyatından, mum içinde değmişse seviyeden satılır
//   (limit emir gibi: fiyat kayması eklenmez). Açılış / en yüksek / en düşük verilmezse kapanış
//   kullanılır.

const MIN_SIZE = 1e-8;

export function simulate({
  close,
  open = null,
  high = null,
  low = null,
  entries,
  exits,
  cash: initialCash = 100,
  fee = 0,
  slippage = 0,
  stopLoss = 0,
  takeProfit = 0,
  trailing = false,
}) {
  const n = close.length;
  const value = new Float64Array(n);
  const inMarket = new Uint8Array(n);
  const orders = [];
  const trades = [];
  const useStops = stopLoss > 0 || takeProfit > 0;

  let cash = initialCash;
  let units = 0;
  let current = null; // açık işlem
  let entryRef = NaN; // girişin yapıldığı kapanış
  let trailRef = NaN; // izleyen zarar-kesin dayandığı fiyat

  const sell = (i, price, reason) => {
    const proceeds = units * price;
    const fees = proceeds * fee;
    cash += proceeds - fees;
    orders.push({ i, side: 'sell', size: units, price, fees, reason });
    const pnl = units * (price - current.entryPrice) - current.entryFees - fees;
    trades.push({
      ...current,
      exitI: i,
      exitPrice: price,
      exitFees: fees,
      pnl,
      ret: pnl / (units * current.entryPrice),
      open: false,
      reason,
    });
    units = 0;
    current = null;
  };

  for (let i = 0; i < n; i++) {
    const c = close[i];
    let stopPrice = NaN;
    let stopReason = '';

    if (useStops && units > 0) {
      const o = open ? open[i] : c;
      const lo = low ? low[i] : Math.min(o, c);
      const hi = high ? high[i] : Math.max(o, c);
      if (stopLoss > 0) {
        const level = (trailing ? trailRef : entryRef) * (1 - stopLoss);
        if (o <= level) stopPrice = o;
        else if (lo <= level && level <= hi) stopPrice = level;
        if (stopPrice === stopPrice) stopReason = trailing ? 'trail' : 'stop';
      }
      if (stopPrice !== stopPrice && takeProfit > 0) {
        const level = entryRef * (1 + takeProfit);
        if (level <= o) stopPrice = o;
        else if (lo <= level && level <= hi) stopPrice = level;
        if (stopPrice === stopPrice) stopReason = 'target';
      }
      if (trailing && hi > trailRef) trailRef = hi;
    }

    if (stopPrice === stopPrice) {
      sell(i, stopPrice, stopReason);
    } else {
      const enter = entries[i] === 1 || entries[i] === true;
      const exit = exits[i] === 1 || exits[i] === true;
      if (enter && exit) {
        // çelişen sinyaller: ikisi de yok sayılır
      } else if (enter && units === 0 && cash > 0) {
        const price = c * (1 + slippage);
        const spend = cash / (1 + fee);
        const size = spend / price;
        if (size >= MIN_SIZE) {
          const fees = cash - spend;
          orders.push({ i, side: 'buy', size, price, fees, reason: 'signal' });
          current = { entryI: i, size, entryPrice: price, entryFees: fees };
          units = size;
          cash = 0;
          entryRef = c;
          trailRef = c;
        }
      } else if (exit && units > 0) {
        sell(i, c * (1 - slippage), 'signal');
      }
    }

    value[i] = cash + units * c;
    inMarket[i] = units > 0 ? 1 : 0;
  }

  if (current) {
    const last = n - 1;
    const pnl = units * (close[last] - current.entryPrice) - current.entryFees;
    trades.push({
      ...current,
      exitI: last,
      exitPrice: close[last],
      exitFees: 0,
      pnl,
      ret: pnl / (units * current.entryPrice),
      open: true,
      reason: 'open',
    });
  }

  return { value, inMarket, orders, trades, initialCash, finalCash: cash, finalUnits: units };
}

// Al ve tut: ilk mumda tamamı alınır, sona kadar beklenir.
export function hold({ close, cash = 100, fee = 0, slippage = 0 }) {
  const n = close.length;
  const entries = new Uint8Array(n);
  if (n) entries[0] = 1;
  return simulate({ close, entries, exits: new Uint8Array(n), cash, fee, slippage });
}

// Düzenli alım: `buys` ile işaretli her mumda `amount` kadar para harcanır (komisyon ve fiyat
// kayması bu tutarın içindedir). Para dışarıdan geldiği için getiri oranı «yatırılan paraya göre»
// hesaplanır; Sharpe gibi oranlar bu akışta anlamlı değildir.
export function accumulate({ close, buys, amount, fee = 0, slippage = 0 }) {
  const n = close.length;
  const value = new Float64Array(n);
  const invested = new Float64Array(n);
  const orders = [];
  let units = 0;
  let paid = 0;
  let fees = 0;
  for (let i = 0; i < n; i++) {
    if (buys[i]) {
      const price = close[i] * (1 + slippage);
      const spend = amount / (1 + fee);
      const size = spend / price;
      orders.push({ i, side: 'buy', size, price, fees: amount - spend, reason: 'plan' });
      units += size;
      paid += amount;
      fees += amount - spend;
    }
    value[i] = units * close[i];
    invested[i] = paid;
  }
  return { value, invested, orders, units, paid, fees, averagePrice: units > 0 ? paid / units : NaN };
}
