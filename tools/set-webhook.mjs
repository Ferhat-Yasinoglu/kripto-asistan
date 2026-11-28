// Telegram'a webhook adresini bildirir. Değerler ortam değişkeninden okunur, dosyaya yazılmaz:
//   TELEGRAM_BOT_TOKEN=… WEBHOOK_SECRET=… WORKER_URL=https://kripto-asistan.<hesap>.workers.dev npm run webhook
const { TELEGRAM_BOT_TOKEN, WEBHOOK_SECRET, WORKER_URL } = process.env;
if (!TELEGRAM_BOT_TOKEN || !WEBHOOK_SECRET || !WORKER_URL) {
  console.error('TELEGRAM_BOT_TOKEN, WEBHOOK_SECRET ve WORKER_URL ortam değişkenleri gerekli.');
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{16,256}$/.test(WEBHOOK_SECRET)) {
  console.error('WEBHOOK_SECRET 16-256 karakter olmalı; yalnızca harf, rakam, _ ve - içerebilir.');
  process.exit(1);
}
const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    url: `${WORKER_URL.replace(/\/$/, '')}/telegram`,
    secret_token: WEBHOOK_SECRET,
    allowed_updates: ['message'],
    drop_pending_updates: true,
  }),
});
const body = await res.json().catch(() => ({}));
console.log(body.ok ? 'Webhook kuruldu.' : `Kurulamadı: ${body.description || res.status}`);
process.exit(body.ok ? 0 : 1);
