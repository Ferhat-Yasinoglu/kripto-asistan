// KV üzerinde küçük bir sarmalayıcı. Bütün durum tek kullanıcıya aittir (her kurulum bir kişi içindir).

async function get(kv, key, fallback) {
  const raw = await kv.get(key);
  if (raw == null) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

const put = (kv, key, value) => kv.put(key, JSON.stringify(value));

export const loadPurchases = (kv) => get(kv, 'purchases', []);
export const savePurchases = (kv, list) => put(kv, 'purchases', list);
export const loadCooldowns = (kv) => get(kv, 'cooldowns', {});
export const saveCooldowns = (kv, value) => put(kv, 'cooldowns', value);
export const loadSeen = (kv) => get(kv, 'seen', []);
export const saveSeen = (kv, ids) => put(kv, 'seen', ids.slice(-400));
// Sahiplik kaydı: { chatId }
export const loadSetup = (kv) => get(kv, 'setup', {});
export const saveSetup = (kv, value) => put(kv, 'setup', value);
// Telegram'dan değiştirilen ayarlar: { savingsPlanDay }
export const loadSettings = (kv) => get(kv, 'settings', {});
export const saveSettings = (kv, value) => put(kv, 'settings', value);
export const loadMeta = (kv) => get(kv, 'meta', {});
export const saveMeta = (kv, value) => put(kv, 'meta', value);
export const loadWebhook = (kv) => get(kv, 'webhook', null);
export const saveWebhook = (kv, value) => put(kv, 'webhook', value);
