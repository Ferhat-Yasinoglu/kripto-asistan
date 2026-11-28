// Kurulum: bilgisayar gerektirmesin diye webhook ve sahiplik Worker'ın içinde çözülür.
//  - Webhook gizli değeri ilk kullanımda üretilir ve KV'de durur (WEBHOOK_SECRET tanımlıysa o kullanılır).
//  - /health açıldığında Worker kendi adresini Telegram'a webhook olarak kaydeder.
//  - Botun sahibi, ilk /start yazan sohbettir (TELEGRAM_CHAT_ID tanımlıysa o kullanılır).

import * as state from './state.js';
import { setWebhook } from './telegram.js';

const RETRY_MS = 60 * 1000;

function randomSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function webhookSecret(env) {
  if (env.WEBHOOK_SECRET) return env.WEBHOOK_SECRET;
  const setup = await state.loadSetup(env.STATE);
  if (setup.secret) return setup.secret;
  const secret = randomSecret();
  await state.saveSetup(env.STATE, { ...setup, secret });
  return secret;
}

// Dönen: webhook bu adrese kayıtlı mı. Başarısız denemeler dakikada bir kezle sınırlıdır.
export async function ensureWebhook(env, origin, deps = {}) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.STATE || !origin.startsWith('https://')) return false;
  const now = deps.now ?? Date.now();
  const target = `${origin}/telegram`;
  const secret = await webhookSecret(env);
  const setup = await state.loadSetup(env.STATE);
  if (setup.webhook === target) return true;
  if (setup.triedAt && now - setup.triedAt < RETRY_MS) return false;
  const ok = await setWebhook(env, target, secret, deps.fetch || fetch).catch(() => false);
  await state.saveSetup(env.STATE, { ...setup, webhook: ok ? target : setup.webhook, triedAt: now });
  return ok;
}

export async function ownerChat(env) {
  if (env.TELEGRAM_CHAT_ID) return String(env.TELEGRAM_CHAT_ID).trim();
  return (await state.loadSetup(env.STATE)).chatId || null;
}

export async function claimOwner(env, chatId) {
  const setup = await state.loadSetup(env.STATE);
  if (setup.chatId) return setup.chatId === chatId;
  await state.saveSetup(env.STATE, { ...setup, chatId });
  return true;
}
