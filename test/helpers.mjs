export function fakeKV(initial = {}) {
  const map = new Map(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
  return { get: async (k) => (map.has(k) ? map.get(k) : null), put: async (k, v) => { map.set(k, v); }, delete: async (k) => { map.delete(k); }, dump: (k) => JSON.parse(map.get(k) ?? 'null') };
}

export const MARKET = (over = {}) => [{
  id: 'bitcoin',
  current_price: 80000, price_change_percentage_24h_in_currency: 1, price_change_percentage_7d_in_currency: 2,
  ath: 100000, ath_change_percentage: -20, ...over,
}];

export const FEED = (items) => `<?xml version="1.0"?><rss><channel>${items.map((it) => `<item><title><![CDATA[${it.title}]]></title><link>${it.link}</link><guid>${it.id ?? it.link}</guid><pubDate>${new Date(it.at).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`;

// Sahte ağ: Telegram'a gidenleri toplar, CoinGecko ve beslemeleri verilen veriden yanıtlar.
export function fakeNet({ market = MARKET(), history = null, feed = FEED([]), failPrice = false } = {}) {
  const sent = [];
  const calls = [];
  const fetcher = async (url, init = {}) => {
    calls.push(String(url));
    const u = String(url);
    if (u.includes('api.telegram.org')) {
      sent.push(JSON.parse(init.body));
      return new Response('{"ok":true}', { status: 200 });
    }
    if (u.includes('/coins/markets')) return failPrice ? new Response('', { status: 429 }) : Response.json(market);
    if (u.includes('/history')) return history == null ? new Response('{}', { status: 200 }) : Response.json({ market_data: { current_price: { eur: history } } });
    return new Response(feed, { status: 200 });
  };
  return { fetcher, sent, calls };
}

export const ENV = (over = {}) => ({
  TELEGRAM_BOT_TOKEN: 'test-token', TELEGRAM_CHAT_ID: '42', WEBHOOK_SECRET: 'secret-secret-secret',
  LANGUAGE: 'tr', TIMEZONE: 'Europe/Berlin', NEWS_FEEDS: 'https://news.example/feed', STATE: fakeKV(), ...over,
});
