// Teknik göstergeler. Bağımsız yazılmıştır; sayılar vectorbt'in aynı ayarlardaki çıktısıyla
// karşılaştırılarak sınanır (test/backtest.test.mjs). Girdi dizilerinde yalnızca baştaki boşluklar
// (NaN) beklenir; fiyat dizileri veri katmanında doğrulanır.

const blank = (n) => new Float64Array(n).fill(NaN);

// Basit hareketli ortalama: pencere dolmadan ve pencerede boşluk varken değer vermez. Pencere toplamı
// birikimli toplamların farkıdır: iki ortalamanın tam eşit çıktığı mumlarda (iki ondalıklı fiyatlarda
// olur) yuvarlama da referansla aynı kalır, kesişme bir mum kaymaz.
export function sma(x, window) {
  const n = x.length;
  const out = blank(n);
  const total = new Float64Array(n);
  const gaps = new Int32Array(n);
  let sum = 0;
  let gap = 0;
  for (let i = 0; i < n; i++) {
    const v = x[i];
    if (v !== v) gap++;
    else sum = sum + v;
    total[i] = sum;
    gaps[i] = gap;
    if (i < window - 1) continue;
    const before = i >= window;
    if (gap - (before ? gaps[i - window] : 0) === 0) out[i] = (before ? sum - total[i - window] : sum) / window;
  }
  return out;
}

// Üstel hareketli ortalama (alfa = 2 / (pencere + 1), ilk gözlemle başlar): pencere kadar gözlem
// birikmeden değer vermez.
export function ema(x, window) {
  const n = x.length;
  const out = blank(n);
  const alpha = 2 / (window + 1);
  let avg = NaN;
  let seen = 0;
  for (let i = 0; i < n; i++) {
    const v = x[i];
    if (v === v) {
      seen++;
      avg = avg === avg ? (1 - alpha) * avg + alpha * v : v;
    }
    if (seen >= window) out[i] = avg;
  }
  return out;
}

export const movingAverage = (x, window, exponential = false) => (exponential ? ema(x, window) : sma(x, window));

// Pencere içi standart sapma (anakütle, n'e bölünür). Pencere başına baştan hesaplanır: fiyatlar
// büyük, sapmalar küçükken kayan toplamlardan daha doğrudur ve diziler kısa olduğu için ucuzdur.
export function rollingStd(x, window) {
  const n = x.length;
  const out = blank(n);
  for (let i = window - 1; i < n; i++) {
    let sum = 0;
    for (let j = i - window + 1; j <= i; j++) sum += x[j];
    if (sum !== sum) continue;
    const mean = sum / window;
    let sq = 0;
    for (let j = i - window + 1; j <= i; j++) sq += (x[j] - mean) * (x[j] - mean);
    out[i] = Math.sqrt(sq / window);
  }
  return out;
}

// RSI: kazançların ortalaması / kayıpların ortalaması. Varsayılan basit ortalamadır (vectorbt'in
// varsayılanı); `exponential` üstel ortalama kullanır. Grafik programlarındaki Wilder RSI'ı bundan
// biraz farklı çıkar.
export function rsi(close, window, exponential = false) {
  const n = close.length;
  const up = blank(n);
  const down = blank(n);
  for (let i = 1; i < n; i++) {
    const d = close[i] - close[i - 1];
    up[i] = d > 0 ? d : 0;
    down[i] = d < 0 ? -d : 0;
  }
  const gain = movingAverage(up, window, exponential);
  const loss = movingAverage(down, window, exponential);
  const out = blank(n);
  for (let i = 0; i < n; i++) out[i] = 100 - 100 / (1 + gain[i] / loss[i]);
  return out;
}

// Bollinger bantları: orta = ortalama, bantlar = orta ± k × standart sapma.
export function bollinger(close, window, k = 2) {
  const middle = sma(close, window);
  const sd = rollingStd(close, window);
  const n = close.length;
  const upper = blank(n);
  const lower = blank(n);
  for (let i = 0; i < n; i++) {
    upper[i] = middle[i] + k * sd[i];
    lower[i] = middle[i] - k * sd[i];
  }
  return { middle, upper, lower };
}

// MACD: hızlı ortalama − yavaş ortalama; sinyal = MACD'nin ortalaması. Alışılmış MACD üstel
// ortalama kullanır (varsayılan); vectorbt'in kendi varsayılanı basit ortalamadır.
export function macd(close, fast = 12, slow = 26, signal = 9, exponential = true) {
  const a = movingAverage(close, fast, exponential);
  const b = movingAverage(close, slow, exponential);
  const n = close.length;
  const line = blank(n);
  for (let i = 0; i < n; i++) line[i] = a[i] - b[i];
  const sig = movingAverage(line, signal, exponential);
  const hist = blank(n);
  for (let i = 0; i < n; i++) hist[i] = line[i] - sig[i];
  return { macd: line, signal: sig, hist };
}

// Gerçek aralık ortalaması (ATR): oynaklığın fiyat cinsinden ölçüsü. Varsayılan üstel ortalamadır.
export function atr(high, low, close, window = 14, exponential = true) {
  const n = close.length;
  const tr = blank(n);
  if (n) tr[0] = high[0] - low[0];
  for (let i = 1; i < n; i++) {
    tr[i] = Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1]));
  }
  return movingAverage(tr, window, exponential);
}

// a, b'nin altındayken üstüne çıktığı ilk mum. Eşitlik kesişme sayılmaz ama «altındaydı» bilgisini
// silmez; boşluk (NaN) her şeyi sıfırlar.
export function crossedAbove(a, b) {
  const n = a.length;
  const out = new Uint8Array(n);
  let armed = false;
  let above = false;
  for (let i = 0; i < n; i++) {
    const x = a[i];
    const y = b[i];
    if (x !== x || y !== y) {
      armed = false;
      above = false;
    } else if (x > y) {
      if (armed && !above) out[i] = 1;
      above = true;
    } else {
      above = false;
      if (x < y) armed = true;
    }
  }
  return out;
}

export const crossedBelow = (a, b) => crossedAbove(b, a);

// Düzey karşılaştırmaları: boşluk hiçbir koşulu sağlamaz.
export function below(a, level) {
  const out = new Uint8Array(a.length);
  const arr = typeof level === 'number' ? null : level;
  for (let i = 0; i < a.length; i++) out[i] = a[i] < (arr ? arr[i] : level) ? 1 : 0;
  return out;
}

export function above(a, level) {
  const out = new Uint8Array(a.length);
  const arr = typeof level === 'number' ? null : level;
  for (let i = 0; i < a.length; i++) out[i] = a[i] > (arr ? arr[i] : level) ? 1 : 0;
  return out;
}
