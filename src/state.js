// KV üzerinde küçük bir sarmalayıcı. Tek kullanıcılı kipte bütün durum sahibine aittir; ortak kipte kişisel kayıtlar sohbet numarasıyla ayrılır.

async function get(kv, key, fallback) {
  const raw = await kv.get(key);
  if (raw == null) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

const put = (kv, key, value) => kv.put(key, JSON.stringify(value));

// scope: ortak (çok kullanıcılı) kipte sohbet numarası; tek kullanıcılı kipte null.
const scoped = (name, scope) => (scope ? `${name}:${scope}` : name);
export const loadPurchases = (kv, scope = null) => get(kv, scoped('purchases', scope), []);
export const savePurchases = (kv, list, scope = null) => put(kv, scoped('purchases', scope), list);
export const loadCooldowns = (kv) => get(kv, 'cooldowns', {});
export const saveCooldowns = (kv, value) => put(kv, 'cooldowns', value);
export const loadSeen = (kv) => get(kv, 'seen', []);
export const saveSeen = (kv, ids) => put(kv, 'seen', ids.slice(-1500));
// Son haberler havuzu: günlük özet ve /haber buradan okur (kaynaklar sırayla tarandığı için).
export const loadPool = (kv) => get(kv, 'pool', []);
export const savePool = (kv, items) => put(kv, 'pool', items.slice(-120));
// Kaynakların son durumu: [{ feed, ok, count, at }] — /health?feeds=1 gösterir.
export const loadFeedReport = (kv) => get(kv, 'feeds', {});
export const saveFeedReport = (kv, value) => put(kv, 'feeds', value);
// Sahiplik kaydı: { chatId }
export const loadSetup = (kv) => get(kv, 'setup', {});
export const saveSetup = (kv, value) => put(kv, 'setup', value);
// Telegram'dan değiştirilen ayarlar: { savingsPlanDay }
export const loadSettings = (kv, scope = null) => get(kv, scoped('settings', scope), {});
export const saveSettings = (kv, value, scope = null) => put(kv, scoped('settings', scope), value);
// Ortak kipte kayıtlı sohbet numaraları.
export const loadUsers = (kv) => get(kv, 'users', []);
export const saveUsers = (kv, ids) => put(kv, 'users', ids);
export async function forget(kv, scope = null) {
  await kv.delete(scoped('purchases', scope));
  await kv.delete(scoped('settings', scope));
}
// Son ölçülen fiyat: tanıtım sayfasındaki canlı şerit buradan okur (sayfa dış istek yapmaz).
export const loadMarket = (kv) => get(kv, 'market', null);
export const saveMarket = (kv, value) => put(kv, 'market', value);
// Site yapay zekâsı: günlük soru sayacı { day, n } (soru saklanmaz) ve dil başına son piyasa yorumu.
export const loadAsks = (kv) => get(kv, 'asks', {});
export const saveAsks = (kv, value) => put(kv, 'asks', value);
export const loadBrief = (kv) => get(kv, 'brief', {});
export const saveBrief = (kv, value) => put(kv, 'brief', value);
// Telegram'a yüklenmiş profil resminin kimliği.
export const loadPhoto = (kv) => get(kv, 'photo', null);
export const savePhoto = (kv, id) => put(kv, 'photo', id);
export const loadMeta = (kv) => get(kv, 'meta', {});
export const saveMeta = (kv, value) => put(kv, 'meta', value);
export const loadWebhook = (kv) => get(kv, 'webhook', null);
export const saveWebhook = (kv, value) => put(kv, 'webhook', value);
