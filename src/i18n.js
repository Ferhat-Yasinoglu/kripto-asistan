// Görünen bütün metinler. Yeni dil eklemek için bu dosyaya bir blok eklemek yeter.
// Metinler Telegram'a HTML olarak gider; değişkenler çağıran tarafta kaçışlanır.

const tr = {
  disclaimer: 'Bu bilgi amaçlıdır; yatırım ya da vergi tavsiyesi değildir.',
  help: [
    '<b>Kripto Asistan</b> — fiyatı, haberleri ve planını izler; al-sat önerisi vermez.',
    '',
    '/durum — fiyat ve birikiminin özeti',
    '/alim 50 — bugün 50 birimlik alım kaydet',
    '/alim 50 2026-12-01 — geçmiş tarihli alım',
    '/alim 50 2026-12-01 85000 — fiyatı elle ver',
    '/alimlar — alımların ve bekleme süreleri',
    '/sil 2 — 2 numaralı alımı sil',
    '/haber — son haberler',
    '/plan 3 — düzenli alım günün ayın 3\'ü; iki gün önce ve o gün hatırlatırım',
    '/sor soru — bir şeyi sade dille açıklat (yapay zekâ anahtarı gerekir)',
  ].join('\n'),
  claimed: '✅ Kurulum tamam. Bu bot artık yalnızca bu sohbete yanıt verir.',
  unknown: 'Bu komutu tanımıyorum. /yardim yazabilirsin.',
  priceUnavailable: 'Fiyat verisine şu an ulaşılamıyor; biraz sonra yeniden dene.',
  alertUp: (w, pct) => `📈 <b>${w} +%${pct}</b> yükseldi.`,
  alertDown: (w, pct) => `📉 <b>${w} −%${pct}</b> düştü.`,
  window: { day: 'Son 24 saatte', week: 'Son 7 günde' },
  alertNote: 'Planın düzenli alımsa bir şey yapman gerekmiyor: düşüşte aynı parayla daha fazla, yükselişte daha az alırsın.',
  status: (m) => `<b>${m.coin}</b>: ${m.price}\n24 saat: ${m.d}   7 gün: ${m.w}\nZirveden uzaklık: ${m.ath}`,
  portfolio: (s) => `\n<b>Birikimin</b> (${s.count} alım)\nYatırdığın: ${s.invested}\nElindeki: ${s.qty}\nOrtalama maliyet: ${s.avg}\nBugünkü değeri: ${s.value} (${s.pnl})`,
  noPurchases: 'Henüz alım kaydı yok. Örnek: <code>/alim 50</code>',
  buyUsage: 'Kullanım: <code>/alim tutar [YYYY-AA-GG] [fiyat]</code>\nÖrnek: <code>/alim 50 2026-12-01</code>',
  buyFuture: 'Gelecek tarihli alım kaydedilemez.',
  buyNoPrice: 'O günün fiyatını bulamadım. Fiyatı elle yaz: <code>/alim 50 2026-12-01 85000</code>',
  buySaved: (b) => `Kaydedildi: ${b.date} — ${b.amount} → ${b.qty}${b.free ? `\nBekleme süresi ${b.free} tarihinde doluyor.` : ''}`,
  buyRow: (b) => `${b.index}. ${b.date} — ${b.amount} → ${b.qty}${b.free ? ` · ${b.daysLeft > 0 ? `${b.free} (${b.daysLeft} gün kaldı)` : 'süre doldu ✓'}` : ''}`,
  holdNote: 'Bekleme süresi kuralı değişebilir; satmadan önce güncel durumu doğrula.',
  deleteUsage: 'Kullanım: <code>/sil numara</code> (numaralar /alimlar listesinde)',
  deleted: 'Silindi.',
  planToday: '🗓 Bugün düzenli alım günün. Hesabında yeterli para olduğuna bak; alım gerçekleşince <code>/alim tutar</code> ile kaydet.',
  planSoon: '🗓 Düzenli alım günün iki gün sonra. Hesabına para aktarman gerekiyorsa şimdi tam zamanı.',
  holdDone: (b) => `✅ ${b.date} tarihli alımın (${b.qty}) bekleme süresi bugün doldu.`,
  holdSoon: (b) => `⏳ ${b.date} tarihli alımın (${b.qty}) bekleme süresi 7 gün sonra, ${b.free} tarihinde doluyor.`,
  yearStatement: '🧾 Yeni yıl: borsandan geçen yılın işlem dökümünü (PDF/CSV) indirip sakla. Vergi beyanında alım tarihleri gerekebilir.',
  newsWatched: '🔔 <b>Dikkatini çekebilecek haberler</b>',
  newsWeekly: '📰 <b>Haftanın haberleri</b>',
  newsNow: '📰 <b>Son haberler</b>',
  newsNone: 'Yeni haber yok.',
  newsNote: 'Haberlerin çoğu bir hafta sonra unutulur; başlığa göre işlem yapma.',
  aiOff: 'Bu özellik için bir yapay zekâ anahtarı (ANTHROPIC_API_KEY) tanımlanmalı. Onsuz fiyat uyarıları, hatırlatmalar ve haber başlıkları çalışmaya devam eder.',
  aiFailed: 'Şu an yanıt üretemiyorum; biraz sonra yeniden dene.',
  askUsage: 'Kullanım: <code>/sor Haltefrist ne demek?</code>',
  planUsage: 'Kullanım: <code>/plan 3</code> (ayın 1-28. günü) ya da <code>/plan kapat</code>',
  planSet: (day) => `Düzenli alım günün: her ayın ${day}. günü. İki gün önce ve o gün hatırlatacağım.`,
  planOff: 'Düzenli alım hatırlatması kapalı. Açmak için: <code>/plan 3</code>',
  forgetHelp: '/unut — bütün kayıtlarını siler',
  welcome: 'Hoş geldin. Bundan sonra sert fiyat hareketlerini ve önemli haberleri sana da bildireceğim.\nSakladığım tek şey bu sohbetin numarası ve senin yazdığın alımlar; /unut hepsini siler.',
  full: 'Şu an yeni kullanıcı alamıyorum; kullanıcı sınırı doldu. Kod açık: kendi kopyanı kurabilirsin.',
  forgotten: 'Bütün kayıtların silindi ve bildirimler durduruldu. Yeniden başlamak için /start yaz.',
  askPublicOff: 'Soru yanıtlama bu ortak botta kapalı. Öbür komutlar için /yardim yaz.',
};

const en = {
  disclaimer: 'For information only; not investment or tax advice.',
  help: [
    '<b>Kripto Asistan</b> — watches price, news and your plan; never gives buy/sell signals.',
    '',
    '/status — price and savings summary',
    '/buy 50 — log a purchase of 50 today',
    '/buy 50 2026-12-01 — log a past purchase',
    '/buy 50 2026-12-01 85000 — give the price yourself',
    '/buys — your purchases and holding periods',
    '/delete 2 — delete purchase no. 2',
    '/news — latest news',
    '/plan 3 — your regular purchase day is the 3rd; I remind you two days before and on the day',
    '/ask question — plain-language explanation (needs an AI key)',
  ].join('\n'),
  claimed: '✅ Setup complete. This bot now answers only this chat.',
  unknown: 'Unknown command. Try /help.',
  priceUnavailable: 'Price data is unavailable right now; try again shortly.',
  alertUp: (w, pct) => `📈 <b>${w}: up ${pct}%</b>.`,
  alertDown: (w, pct) => `📉 <b>${w}: down ${pct}%</b>.`,
  window: { day: 'Last 24 hours', week: 'Last 7 days' },
  alertNote: 'If your plan is regular buying, there is nothing to do: the same money buys more when the price is down and less when it is up.',
  status: (m) => `<b>${m.coin}</b>: ${m.price}\n24h: ${m.d}   7d: ${m.w}\nFrom all-time high: ${m.ath}`,
  portfolio: (s) => `\n<b>Your savings</b> (${s.count} purchases)\nInvested: ${s.invested}\nHolding: ${s.qty}\nAverage cost: ${s.avg}\nValue today: ${s.value} (${s.pnl})`,
  noPurchases: 'No purchases logged yet. Example: <code>/buy 50</code>',
  buyUsage: 'Usage: <code>/buy amount [YYYY-MM-DD] [price]</code>\nExample: <code>/buy 50 2026-12-01</code>',
  buyFuture: 'A purchase cannot be dated in the future.',
  buyNoPrice: 'Could not find the price for that day. Give it yourself: <code>/buy 50 2026-12-01 85000</code>',
  buySaved: (b) => `Saved: ${b.date} — ${b.amount} → ${b.qty}${b.free ? `\nHolding period ends on ${b.free}.` : ''}`,
  buyRow: (b) => `${b.index}. ${b.date} — ${b.amount} → ${b.qty}${b.free ? ` · ${b.daysLeft > 0 ? `${b.free} (${b.daysLeft} days left)` : 'period complete ✓'}` : ''}`,
  holdNote: 'Holding-period rules can change; check the current law before selling.',
  deleteUsage: 'Usage: <code>/delete number</code> (numbers are in /buys)',
  deleted: 'Deleted.',
  planToday: '🗓 Today is your regular purchase day. Check that the account is funded; once it executes, log it with <code>/buy amount</code>.',
  planSoon: '🗓 Your regular purchase is in two days. If you need to transfer money first, now is the time.',
  holdDone: (b) => `✅ The holding period of your ${b.date} purchase (${b.qty}) is complete today.`,
  holdSoon: (b) => `⏳ The holding period of your ${b.date} purchase (${b.qty}) ends in 7 days, on ${b.free}.`,
  yearStatement: '🧾 New year: download last year\'s transaction statement (PDF/CSV) from your exchange and keep it. Tax returns may need the purchase dates.',
  newsWatched: '🔔 <b>News you may want to see</b>',
  newsWeekly: '📰 <b>This week\'s news</b>',
  newsNow: '📰 <b>Latest news</b>',
  newsNone: 'No new headlines.',
  newsNote: 'Most headlines are forgotten within a week; do not trade on them.',
  aiOff: 'This feature needs an AI key (ANTHROPIC_API_KEY). Price alerts, reminders and headlines keep working without it.',
  aiFailed: 'I cannot produce an answer right now; try again shortly.',
  askUsage: 'Usage: <code>/ask What is a holding period?</code>',
  planUsage: 'Usage: <code>/plan 3</code> (day 1-28 of the month) or <code>/plan off</code>',
  planSet: (day) => `Your regular purchase day: day ${day} of each month. I will remind you two days before and on the day.`,
  planOff: 'Regular purchase reminders are off. To turn on: <code>/plan 3</code>',
  forgetHelp: '/forget — delete everything stored about you',
  welcome: 'Welcome. From now on I will also tell you about sharp price moves and important news.\nAll I store is this chat\'s id and the purchases you type; /forget deletes everything.',
  full: 'I cannot take new users right now; the user limit is reached. The code is open: you can run your own copy.',
  forgotten: 'Everything stored about you was deleted and notifications stopped. Send /start to begin again.',
  askPublicOff: 'Question answering is turned off on this shared bot. Send /help for the other commands.',
};

const ALL = { tr, en };
export const strings = (lang) => ALL[lang] || tr;

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function formatters(cfg) {
  const locale = cfg.lang === 'en' ? 'en-GB' : 'tr-TR';
  const money = (v) => (Number.isFinite(v)
    ? new Intl.NumberFormat(locale, { style: 'currency', currency: cfg.currency.toUpperCase(), maximumFractionDigits: v >= 100 ? 0 : 2 }).format(v)
    : '—');
  const one = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const abs = (v) => one.format(Math.abs(v));
  const pct = (v) => (Number.isFinite(v) ? `${v > 0 ? '+' : v < 0 ? '−' : ''}%${abs(v)}` : '—');
  const symbol = cfg.coin === 'bitcoin' ? 'BTC' : cfg.coin === 'ethereum' ? 'ETH' : cfg.coin;
  const qty = (v) => `${new Intl.NumberFormat(locale, { minimumFractionDigits: v >= 1 ? 4 : 6, maximumFractionDigits: v >= 1 ? 4 : 6 }).format(v)} ${symbol}`;
  return { money, pct, abs, qty };
}
