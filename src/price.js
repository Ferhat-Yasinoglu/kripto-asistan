// Fiyat verisi: CoinGecko'nun herkese açık API'si. Anahtar isteğe bağlıdır (ücretsiz «demo» anahtarı
// hız sınırını yükseltir). Kullanıcıya ait hiçbir bilgi gönderilmez; yalnızca coin ve para birimi.

const BASE = 'https://api.coingecko.com/api/v3';

function headers(env) {
  const h = { accept: 'application/json', 'user-agent': 'kripto-asistan' };
  if (env.COINGECKO_API_KEY) h['x-cg-demo-api-key'] = env.COINGECKO_API_KEY;
  return h;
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
  const res = await fetcher(url, { headers: headers(env) });
  if (!res.ok) return null;
  return parseMarket(await res.json());
}

// Geçmiş bir günün fiyatı (alım kaydı girilirken fiyat verilmediyse).
export async function fetchPriceOn(env, cfg, date, fetcher = fetch) {
  const [y, m, d] = date.split('-');
  const url = `${BASE}/coins/${encodeURIComponent(cfg.coin)}/history?date=${d}-${m}-${y}&localization=false`;
  const res = await fetcher(url, { headers: headers(env) });
  if (!res.ok) return null;
  const body = await res.json();
  const price = body?.market_data?.current_price?.[cfg.currency];
  return Number.isFinite(price) ? price : null;
}
