// Fiyat verisi: önce CoinGecko'nun herkese açık API'si. Anahtar isteğe bağlıdır (ücretsiz «demo» anahtarı
// hız sınırını yükseltir). CoinGecko yanıt vermezse (anahtarsız isteklerde Cloudflare'in paylaşılan
// adresleri sık sık sınıra takılır) yaygın coinler için Kraken'in herkese açık mum verisi kullanılır.
// Kullanıcıya ait hiçbir bilgi gönderilmez; yalnızca coin ve para birimi.

const BASE = 'https://api.coingecko.com/api/v3';

function headers(env) {
  const h = { accept: 'application/json', 'user-agent': 'kripto-asistan' };
  if (env.COINGECKO_API_KEY) h['x-cg-demo-api-key'] = env.COINGECKO_API_KEY;
  return h;
}

const KRAKEN = 'https://api.kraken.com/0/public/OHLC';
const KRAKEN_COINS = { bitcoin: 'XBT', ethereum: 'ETH', solana: 'SOL', litecoin: 'LTC', cardano: 'ADA', ripple: 'XRP' };
const KRAKEN_CURRENCIES = new Set(['eur', 'usd', 'gbp', 'chf']);

function krakenPair(cfg) {
  const base = KRAKEN_COINS[cfg.coin];
  return base && KRAKEN_CURRENCIES.has(cfg.currency) ? `${base}${cfg.currency.toUpperCase()}` : null;
}

// Kraken mumları: [zaman, açılış, en yüksek, en düşük, kapanış, …]; sayılar metin olarak gelir.
async function krakenCandles(cfg, interval, fetcher, since) {
  const pair = krakenPair(cfg);
  if (!pair) return null;
  try {
    const res = await fetcher(`${KRAKEN}?pair=${pair}&interval=${interval}${since ? `&since=${since}` : ''}`, { headers: { accept: 'application/json' } });
    if (!res.ok) return null;
    const body = await res.json();
    const key = Object.keys(body?.result ?? {}).find((k) => k !== 'last');
    const rows = key ? body.result[key] : null;
    return Array.isArray(rows) && rows.length ? rows : null;
  } catch {
    return null;
  }
}

// Saatlik mumlardan güncel fiyat ile 24 saatlik ve 7 günlük değişim. Zirve bilgisi bu kaynakta yoktur.
export function parseCandles(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const close = (row) => { const v = Number(row?.[4]); return Number.isFinite(v) && v > 0 ? v : null; };
  const last = rows[rows.length - 1];
  const price = close(last);
  if (price == null) return null;
  const changeSince = (hours) => {
    const target = Number(last[0]) - hours * 3600;
    let ref = null;
    for (const row of rows) { if (Number(row[0]) <= target) ref = row; else break; }
    const old = close(ref);
    return old == null ? null : ((price - old) / old) * 100;
  };
  return { price, change24h: changeSince(24), change7d: changeSince(168), ath: null, fromAth: null };
}

export function parseMarket(rows) {
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row || !Number.isFinite(row.current_price)) return null;
  const pick = (v) => (Number.isFinite(v) ? v : null);
  return {
    price: row.current_price,
    change24h: pick(row.price_change_percentage_24h_in_currency ?? row.price_change_percentage_24h),
    change7d: pick(row.price_change_percentage_7d_in_currency),
    ath: pick(row.ath),
    fromAth: pick(row.ath_change_percentage),
  };
}

export async function fetchMarket(env, cfg, fetcher = fetch) {
  const url = `${BASE}/coins/markets?vs_currency=${encodeURIComponent(cfg.currency)}`
    + `&ids=${encodeURIComponent(cfg.coin)}&price_change_percentage=24h,7d`;
  try {
    const res = await fetcher(url, { headers: headers(env) });
    if (res.ok) {
      const market = parseMarket(await res.json());
      if (market) return market;
    }
  } catch { /* yedek kaynağa geç */ }
  return parseCandles(await krakenCandles(cfg, 60, fetcher));
}

// Geçmiş bir günün fiyatı (alım kaydı girilirken fiyat verilmediyse).
export async function fetchPriceOn(env, cfg, date, fetcher = fetch) {
  const [y, m, d] = date.split('-');
  const url = `${BASE}/coins/${encodeURIComponent(cfg.coin)}/history?date=${d}-${m}-${y}&localization=false`;
  try {
    const res = await fetcher(url, { headers: headers(env) });
    if (res.ok) {
      const body = await res.json();
      const price = body?.market_data?.current_price?.[cfg.currency];
      if (Number.isFinite(price)) return price;
    }
  } catch { /* yedek kaynağa geç */ }
  // Yedek: Kraken günlük mumu (o günün kapanışı; yaklaşık son iki yıl).
  const day = Date.UTC(Number(y), Number(m) - 1, Number(d)) / 1000;
  const rows = await krakenCandles(cfg, 1440, fetcher, day - 86400);
  const row = rows?.find((r) => Number(r[0]) === day);
  const close = Number(row?.[4]);
  return Number.isFinite(close) && close > 0 ? close : null;
}
