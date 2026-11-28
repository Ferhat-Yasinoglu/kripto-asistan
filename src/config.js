// Ortam değişkenlerini tek yerde okur ve doğrular. Gizli değerler de buradan geçer ama hiçbir yere yazılmaz.

export const DEFAULT_FEEDS = [
  'https://www.btc-echo.de/feed/',
  'https://www.blocktrainer.de/feed',
  'https://cointelegraph.com/rss',
  'https://www.coindesk.com/arc/outboundfeeds/rss/',
];

// Bu kelimelerden biri başlıkta geçerse haber haftalık özeti beklemeden aynı gün gönderilir.
export const DEFAULT_WATCH = [
  'haltefrist', 'krypto-steuer', 'kryptosteuer', 'spekulationsfrist', 'abgeltungsteuer',
  'bafin', 'mica', 'insolvenz', 'bankrupt', 'hack', 'exploit', 'delist', 'bitpanda',
  'etf', 'ban ', 'verbot', 'halving',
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

export function readConfig(env) {
  const planDay = Number.parseInt(env.SAVINGS_PLAN_DAY, 10);
  return {
    lang: ['tr', 'en', 'de', 'fa'].includes(env.LANGUAGE) ? env.LANGUAGE : 'tr',
    timezone: env.TIMEZONE || 'Europe/Berlin',
    coin: (env.COIN || 'bitcoin').toLowerCase(),
    currency: (env.CURRENCY || 'eur').toLowerCase(),
    dayThreshold: num(env.DAY_THRESHOLD, 7, 1, 90),
    weekThreshold: num(env.WEEK_THRESHOLD, 15, 1, 95),
    digestHour: Math.round(num(env.DIGEST_HOUR, 8, 0, 23)),
    weeklyDigestDay: Math.round(num(env.WEEKLY_DIGEST_DAY, 1, 0, 7)),
    savingsPlanDay: planDay >= 1 && planDay <= 28 ? planDay : null,
    holdingYears: Math.round(num(env.HOLDING_PERIOD_YEARS, 1, 0, 10)),
    feeds: list(env.NEWS_FEEDS, DEFAULT_FEEDS).filter((u) => u.startsWith('https://')),
    watch: list(env.WATCH_KEYWORDS, DEFAULT_WATCH).map((k) => k.toLowerCase()),
    aiModel: env.AI_MODEL || 'claude-opus-5-5',
    hasTelegram: Boolean(env.TELEGRAM_BOT_TOKEN),
    hasAi: Boolean(env.ANTHROPIC_API_KEY),
    // Ortak kip: bot /start yazan herkese hizmet verir; her kullanıcının kaydı ayrı tutulur.
    publicMode: String(env.PUBLIC_MODE || '').toLowerCase() === 'true',
    maxUsers: Math.round(num(env.MAX_USERS, 40, 1, 5000)),
    botUsername: /^[A-Za-z0-9_]{5,32}$/.test(String(env.BOT_USERNAME || '').replace(/^@/, '')) ? String(env.BOT_USERNAME).replace(/^@/, '') : null,
    operator: String(env.OPERATOR_CONTACT || '').slice(0, 300),
  };
}
