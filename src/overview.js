// Piyasanın geneli: toplam değerin değişimi, Bitcoin'in payı, korku-açgözlülük göstergesi ve
// sabit coinlerin 1 dolardan sapması. Hiçbir istek kullanıcıya ait bilgi taşımaz.
// Kaynaklar: CoinGecko (/global, /simple/price, /coins/markets) ve alternative.me (gösterge).

const CG = 'https://api.coingecko.com/api/v3';
const HOUR = 3600 * 1000;
const STABLES = ['tether', 'usd-coin'];
// En çok oynayanlar listesine girmeyenler: sabit coinler ve başka bir coinin sarılmış kopyaları.
const NOT_MOVERS = /^(usdt|usdc|dai|usds|usde|fdusd|pyusd|tusd|usdd|busd|usd1|wbtc|weth|steth|wsteth|weeth|cbbtc|wbeth|reth)$/i;

const headers = (env) => {
  const h = { accept: 'application/json', 'user-agent': 'kripto-asistan' };
  if (env.COINGECKO_API_KEY) h['x-cg-demo-api-key'] = env.COINGECKO_API_KEY;
  return h;
};

async function getJson(url, init, fetcher) {
  try {
    const res = await fetcher(url, init);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const finite = (v) => (Number.isFinite(v) ? v : null);

// Dönen alanların her biri, kaynağı yanıt vermezse null olur; hiçbiri uydurulmaz.
export async function fetchOverview(env, cfg, fetcher = fetch) {
  const [global, mood, stable] = await Promise.all([
    getJson(`${CG}/global`, { headers: headers(env) }, fetcher),
    getJson('https://api.alternative.me/fng/?limit=1', { headers: { accept: 'application/json' } }, fetcher),
    getJson(`${CG}/simple/price?ids=${STABLES.join(',')}&vs_currencies=usd`, { headers: headers(env) }, fetcher),
  ]);
  const moodValue = Number.parseInt(mood?.data?.[0]?.value, 10);
  return {
    capChange24h: finite(global?.data?.market_cap_change_percentage_24h_usd),
    btcDominance: finite(global?.data?.market_cap_percentage?.btc),
    mood: Number.isFinite(moodValue) && moodValue >= 0 && moodValue <= 100 ? moodValue : null,
    stable: Object.fromEntries(STABLES.map((id) => [id, finite(stable?.[id]?.usd)]).filter(([, v]) => v != null)),
  };
}

// Göstergenin beş kademesi (i18n anahtarı).
export const moodKey = (v) => (v <= 24 ? 'fear2' : v <= 44 ? 'fear' : v <= 55 ? 'neutral' : v <= 74 ? 'greed' : 'greed2');

// En büyük 100 coin içinde son 24 saatte en çok yükselen ve düşen üçer coin.
export function pickMovers(rows) {
  const list = (Array.isArray(rows) ? rows : [])
    .filter((r) => r && typeof r.symbol === 'string' && !NOT_MOVERS.test(r.symbol) && Number.isFinite(r.price_change_percentage_24h))
    .map((r) => ({ sym: r.symbol.toUpperCase().slice(0, 10), change: r.price_change_percentage_24h }));
  const sorted = [...list].sort((a, b) => b.change - a.change);
  return { up: sorted.slice(0, 3).filter((m) => m.change > 0), down: sorted.slice(-3).reverse().filter((m) => m.change < 0) };
}

export async function fetchMovers(env, cfg, fetcher = fetch) {
  const rows = await getJson(`${CG}/coins/markets?vs_currency=${encodeURIComponent(cfg.currency)}&order=market_cap_desc&per_page=100&page=1`, { headers: headers(env) }, fetcher);
  return rows ? pickMovers(rows) : null;
}

// Piyasa geneli uyarılar: toplam değer sert oynarsa ve bir sabit coin 1 dolardan saparsa.
// Bekleme süreleri coin uyarılarıyla aynı kayıtta, «_» ile başlayan anahtarlarda tutulur.
export function overviewAlerts(overview, cfg, cooldowns, now) {
  const next = { ...cooldowns };
  const alerts = [];
  const cap = overview?.capChange24h;
  if (Number.isFinite(cap) && Math.abs(cap) >= cfg.marketThreshold) {
    const direction = cap > 0 ? 'up' : 'down';
    const last = cooldowns._market;
    if (!(last && last.direction === direction && now - last.at < 24 * HOUR)) {
      alerts.push({ type: 'market', change: cap, direction });
      next._market = { at: now, direction };
    }
  }
  for (const [coin, price] of Object.entries(overview?.stable || {})) {
    if (!Number.isFinite(price) || Math.abs(price - 1) < cfg.depegThreshold / 100) continue;
    const key = `_depeg:${coin}`;
    if (cooldowns[key] && now - cooldowns[key].at < 12 * HOUR) continue;
    alerts.push({ type: 'depeg', coin, price });
    next[key] = { at: now };
  }
  return { alerts, cooldowns: next };
}
