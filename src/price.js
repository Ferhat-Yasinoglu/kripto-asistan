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
export const KRAKEN_COINS = { bitcoin: 'XBT', ethereum: 'ETH', solana: 'SOL', litecoin: 'LTC', cardano: 'ADA', ripple: 'XRP', binancecoin: 'BNB' };
const COIN_NAMES = { bitcoin: 'Bitcoin', ethereum: 'Ethereum', solana: 'Solana', litecoin: 'Litecoin', cardano: 'Cardano', ripple: 'XRP', binancecoin: 'BNB' };
export const KRAKEN_CURRENCIES = new Set(['eur', 'usd', 'gbp', 'chf']);

function krakenPair(cfg, coin) {
  const base = KRAKEN_COINS[coin];
  return base && KRAKEN_CURRENCIES.has(cfg.currency) ? `${base}${cfg.currency.toUpperCase()}` : null;
}

// Kraken mumları: [zaman, açılış, en yüksek, en düşük, kapanış, …]; sayılar metin olarak gelir.
async function krakenCandles(cfg, interval, fetcher, since, coin = cfg.coin) {
  const pair = krakenPair(cfg, coin);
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
  // Son 7 günün saatlik kapanışları küçük grafik için (CoinGecko'nun 7 günlük fiyat dizisinin karşılığı).
  const from = Number(last[0]) - 168 * 3600;
  const spark = sparkline(rows.filter((row) => Number(row[0]) >= from).map(close));
  return { price, change1h: changeSince(1), change24h: changeSince(24), change7d: changeSince(168), ath: null, fromAth: null, spark };
}

export function parseMarket(rows, coin = null) {
  const list = Array.isArray(rows) ? rows : [];
  const row = (coin ? list.find((r) => r?.id === coin) : list[0]) ?? null;
  if (!row || !Number.isFinite(row.current_price)) return null;
  const pick = (v) => (Number.isFinite(v) ? v : null);
  return {
    price: row.current_price,
    change1h: pick(row.price_change_percentage_1h_in_currency),
    change24h: pick(row.price_change_percentage_24h_in_currency ?? row.price_change_percentage_24h),
    change7d: pick(row.price_change_percentage_7d_in_currency),
    ath: pick(row.ath),
    fromAth: pick(row.ath_change_percentage),
    // Gösterge tablosu için (sitede gösterilir, uyarılarda kullanılmaz).
    name: typeof row.name === 'string' ? row.name.slice(0, 40) : null,
    rank: Number.isInteger(row.market_cap_rank) ? row.market_cap_rank : null,
    cap: pick(row.market_cap),
    volume: pick(row.total_volume),
    high24h: pick(row.high_24h),
    low24h: pick(row.low_24h),
    spark: sparkline(row.sparkline_in_7d?.price),
  };
}

// 7 günlük saatlik fiyatlar (~168) 42 noktaya (4 saatte bir) indirilir; sayfadaki küçük grafik için.
export function sparkline(prices, points = 42) {
  const list = (Array.isArray(prices) ? prices : []).filter((v) => Number.isFinite(v) && v > 0);
  if (list.length < 8) return null;
  const step = (list.length - 1) / (points - 1);
  return Array.from({ length: points }, (_, i) => Number(list[Math.round(i * step)].toPrecision(6)));
}

// İzlenen bütün coinler tek istekte sorulur; yanıtta eksik kalan coin için Kraken'e düşülür.
// Dönen: { coinKimliği: { price, change24h, change7d, ath, fromAth } } — verisi alınamayan coin yer almaz.
export async function fetchMarkets(env, cfg, fetcher = fetch, coins = cfg.coins) {
  const out = {};
  const url = `${BASE}/coins/markets?vs_currency=${encodeURIComponent(cfg.currency)}`
    + `&ids=${encodeURIComponent(coins.join(','))}&price_change_percentage=1h,24h,7d&sparkline=true`;
  try {
    const res = await fetcher(url, { headers: headers(env) });
    if (res.ok) {
      const rows = await res.json();
      for (const coin of coins) {
        const market = parseMarket(rows, coin);
        if (market) out[coin] = market;
      }
    }
  } catch { /* yedek kaynağa geç */ }
  await Promise.all(coins.filter((c) => !out[c]).map(async (coin) => {
    const market = parseCandles(await krakenCandles(cfg, 60, fetcher, undefined, coin));
    if (market) out[coin] = { ...market, name: COIN_NAMES[coin] || null };
  }));
  return out;
}

export async function fetchMarket(env, cfg, fetcher = fetch, coin = cfg.coin) {
  return (await fetchMarkets(env, cfg, fetcher, [coin]))[coin] ?? null;
}

// Geçmiş bir günün fiyatı (alım kaydı girilirken fiyat verilmediyse).
export async function fetchPriceOn(env, cfg, date, fetcher = fetch, coin = cfg.coin) {
  const [y, m, d] = date.split('-');
  const url = `${BASE}/coins/${encodeURIComponent(coin)}/history?date=${d}-${m}-${y}&localization=false`;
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
  const rows = await krakenCandles(cfg, 1440, fetcher, day - 86400, coin);
  const row = rows?.find((r) => Number(r[0]) === day);
  const close = Number(row?.[4]);
  return Number.isFinite(close) && close > 0 ? close : null;
}
