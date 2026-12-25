// Ortam değişkenlerini tek yerde okur ve doğrular. Gizli değerler de buradan geçer ama hiçbir yere yazılmaz.

// Zamanlayıcılar; wrangler.toml'daki [triggers] ile aynı olmalı (sınama denetler).
export const MARKET_CRON = '2,17,32,47 * * * *';
export const NEWS_CRON = '9,24,39,54 * * * *';

// Haber kaynakları: dünya geneli (İngilizce), Almanca, Türkçe, Farsça yayınlar ve borsa duyuruları.
// «binance:<katalog>» Binance'in duyuru sayfasıdır (48: yeni listelemeler, 161: listeden çıkarmalar).
// Kaynaklar her turda gruplar hâlinde sırayla okunur; yanıt vermeyen kaynak öbürlerini etkilemez.
// Liste canlıda doğrulanmıştır (`/health?feeds=1`); Worker'dan okunamayan kaynaklar buraya alınmaz.
export const DEFAULT_FEEDS = [
  'https://cointelegraph.com/rss',
  'https://decrypt.co/feed',
  'https://www.theblock.co/rss.xml',
  'https://cryptoslate.com/feed/',
  'https://bitcoinmagazine.com/feed',
  'https://www.btc-echo.de/feed/',
  'https://www.blocktrainer.de/feed',
  'https://koinbulteni.com/feed',
  'https://arzdigital.com/feed/',
  'https://blog.kraken.com/feed',
  'binance:48',
  'binance:161',
];

// Başlıkta geçerse haber günlük özette öne alınır.
export const DEFAULT_WATCH = [
  'haltefrist', 'krypto-steuer', 'kryptosteuer', 'spekulationsfrist', 'abgeltungsteuer',
  'bafin', 'mica', 'bitpanda', 'etf', 'halving', 'sec ', 'fed ', 'ecb ', 'ezb ', 'listing', 'will list',
  'regulation', 'regulierung', 'steuer', 'tax ', 'vergi', 'yasa', 'binance', 'coinbase', 'kraken',
];

// Başlıkta geçerse haber özeti beklemeden, çeyrek saat içinde gönderilir (günde sınırlı sayıda).
// Sonu boşlukla biten kelime tam sözcük olarak, öbürleri sözcük başı olarak aranır.
export const DEFAULT_CRITICAL = [
  'hack', 'exploit', 'drained', 'stolen', 'delist', 'bankrupt', 'insolven', 'depeg', 'de-peg',
  'halts withdrawals', 'suspends withdrawals', 'pauses withdrawals', 'withdrawals halted', 'withdrawals suspended',
  'auszahlungen gestoppt', 'insolvenz', 'verbot', 'ban ', 'bans ', 'banned',
  'hacklendi', 'çalındı', 'iflas', 'çekimleri durdurdu', 'yasakla',
  'هک شد', 'ورشکست', 'برداشت‌ها متوقف',
];

function num(value, fallback, min, max) {
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function list(value, fallback) {
  if (!value || !String(value).trim()) return fallback;
  return String(value).split(',').map((s) => s.trim()).filter(Boolean);
}

// İzlenen coinler: CoinGecko kimliği → kısa ad. Yeni coin eklemek için buraya bir satır ve COINS ayarı yeter.
export const SYMBOLS = { bitcoin: 'BTC', ethereum: 'ETH', solana: 'SOL', ripple: 'XRP', binancecoin: 'BNB', cardano: 'ADA', litecoin: 'LTC' };
export const DEFAULT_COINS = ['bitcoin', 'ethereum', 'solana', 'ripple', 'binancecoin'];
export const symbolOf = (coin) => SYMBOLS[coin] || String(coin).toUpperCase();

// Kullanıcının yazdığı adı («eth», «ETH», «ethereum») izlenen coinlerden birine çevirir; yoksa null.
export function coinFromArg(arg, coins) {
  const word = String(arg || '').toLowerCase();
  return coins.find((c) => c === word || symbolOf(c).toLowerCase() === word) || null;
}

function readCoins(env) {
  // COINS tanımlıysa o liste; yalnızca eski COIN ayarı varsa tek coin; hiçbiri yoksa varsayılan beşli.
  const raw = env.COINS ? list(env.COINS, []) : env.COIN ? [env.COIN] : DEFAULT_COINS;
  const coins = [...new Set(raw.map((c) => String(c).toLowerCase()).filter((c) => /^[a-z0-9-]{2,40}$/.test(c)))].slice(0, 8);
  return coins.length ? coins : DEFAULT_COINS;
}

export function readConfig(env) {
  const planDay = Number.parseInt(env.SAVINGS_PLAN_DAY, 10);
  return {
    lang: ['tr', 'en', 'de', 'fa'].includes(env.LANGUAGE) ? env.LANGUAGE : 'tr',
    timezone: env.TIMEZONE || 'Europe/Berlin',
    coins: readCoins(env),
    coin: readCoins(env)[0], // ana coin: geriye dönük kayıtlar ve varsayılan alım
    currency: (env.CURRENCY || 'eur').toLowerCase(),
    dayThreshold: num(env.DAY_THRESHOLD, 7, 1, 90),
    weekThreshold: num(env.WEEK_THRESHOLD, 15, 1, 95),
    digestHour: Math.round(num(env.DIGEST_HOUR, 8, 0, 23)),
    savingsPlanDay: planDay >= 1 && planDay <= 28 ? planDay : null,
    holdingYears: Math.round(num(env.HOLDING_PERIOD_YEARS, 1, 0, 10)),
    hourThreshold: num(env.HOUR_THRESHOLD, 4, 1, 50),
    marketThreshold: num(env.MARKET_THRESHOLD, 6, 1, 50),
    depegThreshold: num(env.DEPEG_THRESHOLD, 1, 0.2, 20),
    maxBreakingPerDay: Math.round(num(env.MAX_BREAKING_PER_DAY, 6, 0, 30)),
    feeds: list(env.NEWS_FEEDS, DEFAULT_FEEDS).filter((u) => u.startsWith('https://') || /^binance:\d{1,5}$/.test(u)).slice(0, 24),
    watch: list(env.WATCH_KEYWORDS, DEFAULT_WATCH).map((k) => k.toLowerCase()),
    critical: list(env.CRITICAL_KEYWORDS, DEFAULT_CRITICAL).map((k) => k.toLowerCase()),
    aiModel: env.AI_MODEL || 'claude-opus-5-5',
    hasTelegram: Boolean(env.TELEGRAM_BOT_TOKEN),
    hasAi: Boolean(env.ANTHROPIC_API_KEY),
    // Sitenin yapay zekâsı (assistant.js): Pusula ağ geçidi (anahtar varsa) ve Workers AI.
    pusulaUrl: /^https:\/\/[^\s]+$/.test(env.PUSULA_URL || '') ? env.PUSULA_URL.replace(/\/+$/, '') : 'https://pusula.fyajan.com/v1',
    pusulaKey: env.PUSULA_API_KEY || null,
    pusulaModel: env.PUSULA_MODEL || 'auto',
    workersModel: env.WORKERS_AI_MODEL || '@cf/google/gemma-4-26b-a4b-it',
    asksPerDay: Math.round(num(env.ASKS_PER_DAY, 100, 0, 5000)),
    // Ortak kip: bot /start yazan herkese hizmet verir; her kullanıcının kaydı ayrı tutulur.
    publicMode: String(env.PUBLIC_MODE || '').toLowerCase() === 'true',
    maxUsers: Math.round(num(env.MAX_USERS, 40, 1, 5000)),
    botUsername: /^[A-Za-z0-9_]{5,32}$/.test(String(env.BOT_USERNAME || '').replace(/^@/, '')) ? String(env.BOT_USERNAME).replace(/^@/, '') : null,
    operator: String(env.OPERATOR_CONTACT || '').slice(0, 300),
  };
}
