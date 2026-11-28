// Sahiplik: botun sahibi, ilk /start yazan özel sohbettir ve KV'de durur.
// TELEGRAM_CHAT_ID tanımlıysa o geçerlidir (sahibi elle sabitlemek ya da değiştirmek için).

import * as state from './state.js';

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
