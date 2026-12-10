// Fiyat uyarısı kuralları. Saf fonksiyonlar: aynı girdi, aynı çıktı; test edilebilir.

const HOUR = 3600 * 1000;
// Saatlik pencere «şu an bir şey oluyor» uyarısıdır; kısa sürede yinelenmesin diye 3 saat bekler.
const WINDOWS = [
  { key: 'hour', field: 'change1h', threshold: 'hourThreshold', cooldown: 3 * HOUR },
  { key: 'day', field: 'change24h', threshold: 'dayThreshold', cooldown: 24 * HOUR },
  { key: 'week', field: 'change7d', threshold: 'weekThreshold', cooldown: 72 * HOUR },
];

// Dönen: { alerts: [{ window, change, direction }], cooldowns }
// Aynı yöndeki uyarı bekleme süresi dolmadan yinelenmez; yön değişirse hemen bildirilir.
export function priceAlerts(market, cfg, cooldowns, now) {
  const next = { ...cooldowns };
  const alerts = [];
  for (const w of WINDOWS) {
    const change = market?.[w.field];
    if (!Number.isFinite(change) || Math.abs(change) < cfg[w.threshold]) continue;
    const direction = change > 0 ? 'up' : 'down';
    const last = cooldowns[w.key];
    if (last && last.direction === direction && now - last.at < w.cooldown) continue;
    alerts.push({ window: w.key, change, direction });
    next[w.key] = { at: now, direction };
  }
  return { alerts, cooldowns: next };
}
