// Telegram Bot API. Mesajlar yalnızca yapılandırılmış sohbete gider.

const LIMIT = 4000;

export function chunk(text) {
  const parts = [];
  let rest = text;
  while (rest.length > LIMIT) {
    let cut = rest.lastIndexOf('\n', LIMIT);
    if (cut < LIMIT / 2) cut = LIMIT;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\n/, '');
  }
  if (rest) parts.push(rest);
  return parts;
}

export async function send(env, chatId, text, fetcher = fetch) {
  if (!env.TELEGRAM_BOT_TOKEN || !chatId) return false;
  let ok = true;
  for (const part of chunk(text)) {
    const res = await fetcher(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: part, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    ok = ok && res.ok;
  }
  return ok;
}

// Sabit zamanlı karşılaştırma: webhook gizli değeri zamanlama farkından sızmasın.
export function safeEqual(a, b) {
  const x = String(a ?? '');
  const y = String(b ?? '');
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return diff === 0;
}

const ALIASES = {
  start: 'help', help: 'help', yardim: 'help',
  durum: 'status', status: 'status',
  alim: 'buy', buy: 'buy',
  alimlar: 'buys', buys: 'buys',
  sil: 'delete', delete: 'delete',
  haber: 'news', haberler: 'news', news: 'news',
  sor: 'ask', ask: 'ask',
};

export function parseCommand(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  if (!raw.startsWith('/')) return { name: 'ask', args: [], rest: raw };
  const [head, ...args] = raw.split(/\s+/);
  const word = head.slice(1).split('@')[0].toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');
  return { name: ALIASES[word] || 'unknown', args, rest: raw.slice(head.length).trim(), isStart: word === 'start' };
}

export const parseAmount = (text) => {
  const n = Number.parseFloat(String(text || '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 1e9 ? n : null;
};

// Webhook'u Worker'ın kendi adresine kurar. Token ve gizli değer ortamdan okunur; yanıta hiçbiri yazılmaz.
// Hedef her zaman bu Worker'ın /telegram yolu olduğu için tekrar çağrılması zararsızdır.
export async function setupWebhook(env, origin, fetcher = fetch) {
  const missing = [];
  if (!env.TELEGRAM_BOT_TOKEN) missing.push('TELEGRAM_BOT_TOKEN');
  if (!env.WEBHOOK_SECRET) missing.push('WEBHOOK_SECRET');
  if (missing.length) return { ok: false, status: 400, error: 'missing_secrets', missing };
  if (!/^[A-Za-z0-9_-]{16,256}$/.test(env.WEBHOOK_SECRET)) {
    return { ok: false, status: 400, error: 'bad_webhook_secret', hint: 'WEBHOOK_SECRET: 16-256 karakter; yalnızca harf, rakam, _ ve -' };
  }
  if (!origin.startsWith('https://')) return { ok: false, status: 400, error: 'https_required' };
  let body = {};
  try {
    const res = await fetcher(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setWebhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: `${origin}/telegram`, secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message'] }),
    });
    body = await res.json().catch(() => ({}));
  } catch {
    return { ok: false, status: 502, error: 'telegram_unreachable' };
  }
  if (!body.ok) return { ok: false, status: 502, error: 'telegram_rejected', description: String(body.description || '').slice(0, 200) };
  return { ok: true, status: 200, webhook: `${origin}/telegram` };
}
