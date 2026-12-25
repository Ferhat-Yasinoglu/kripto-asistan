// Botun Telegram profili: açıklama, kısa açıklama ve komut menüsü, dört dilde.
// /setup bunu webhook'la birlikte kurar; kullanıcı Telegram'ı hangi dilde kullanıyorsa o dildeki metni görür.
// Botun adı buradan değiştirilmez (ad değişikliği Telegram'da sıkı sınırlıdır; BotFather'dan yapılır).

import { LANGS } from './i18n.js';
import { PHOTO_ID, PHOTO_JPG } from './profile-photo.js';
import { loadPhoto, savePhoto } from './state.js';

// Sınırlar: açıklama 512, kısa açıklama 120 karakter; komut adı küçük Latin harf, açıklaması 256 karakter.
const TEXT = {
  tr: {
    description: 'Bitcoin ve büyük coinleri biriktirenler için uyanık bir nöbetçi.\n\n• Fiyat sert oynarsa çeyrek saat içinde haber verir\n• Hack, iflas, listeden çıkarma gibi acil haberleri hemen, kalanını sabah özetinde gönderir\n• Alım gününü ve bekleme süresini hatırlatır\n• Birikiminin özetini çıkarır\n\nAl-sat önerisi vermez, borsaya bağlanmaz, şifre istemez. Bilgi amaçlıdır; yatırım tavsiyesi değildir.',
    short: 'Fiyat, haber ve plan nöbetçisi. Al-sat önerisi vermez.',
    commands: [['durum', 'Fiyatlar ve birikiminin özeti'], ['alim', 'Alım kaydet: /alim 50 ya da /alim 50 eth'], ['alimlar', 'Alımların ve bekleme süreleri'], ['sil', 'Bir alımı sil: /sil 2'], ['plan', 'Düzenli alım günü: /plan 3'], ['haber', 'Son haberler'], ['piyasa', 'Piyasanın geneli ve en çok oynayanlar'], ['ozet', 'Günlük özet; /ozet kapat durdurur'], ['test', 'Strateji test masası: bir kuralı geçmiş veride dene'], ['dil', 'Dil seç: tr, de, en, fa'], ['yardim', 'Komut listesi']],
    forget: ['unut', 'Bütün kayıtlarını sil'],
    ask: ['sor', 'Bir şeyi sade dille açıklat'],
  },
  en: {
    description: 'An alert watchdog for people who save in Bitcoin and other large coins.\n\n• Tells you within fifteen minutes when a price moves sharply\n• Sends urgent news (hacks, insolvencies, delistings) at once and the rest in a morning brief\n• Reminds you of your purchase day and holding period\n• Summarises your savings\n\nNo buy or sell calls, no exchange connection, no passwords. For information only; not investment advice.',
    short: 'Price, news and plan watchdog. Never says buy or sell.',
    commands: [['status', 'Prices and your savings summary'], ['buy', 'Log a purchase: /buy 50 or /buy 50 eth'], ['buys', 'Your purchases and holding periods'], ['delete', 'Delete a purchase: /delete 2'], ['plan', 'Regular purchase day: /plan 3'], ['news', 'Latest news'], ['market', 'The whole market and biggest movers'], ['brief', 'Daily brief; /brief off stops it'], ['test', 'Strategy test desk: try a rule on past prices'], ['lang', 'Choose a language: tr, de, en, fa'], ['help', 'List of commands']],
    forget: ['forget', 'Delete everything stored about you'],
    ask: ['ask', 'Get a plain-language explanation'],
  },
  de: {
    description: 'Ein wacher Wächter für alle, die in Bitcoin und anderen großen Coins sparen.\n\n• Meldet starke Kursbewegungen innerhalb einer Viertelstunde\n• Schickt Eilmeldungen (Hacks, Insolvenzen, Delistings) sofort, den Rest im Morgenüberblick\n• Erinnert an Spartag und Haltefrist\n• Fasst deine Ersparnisse zusammen\n\nKeine Kauf- oder Verkaufstipps, keine Börsenanbindung, keine Passwörter. Nur zur Information; keine Anlageberatung.',
    short: 'Wächter für Kurs, Nachrichten und Sparplan. Keine Kauf- oder Verkaufstipps.',
    commands: [['status', 'Kurse und Übersicht deiner Ersparnisse'], ['kauf', 'Kauf eintragen: /kauf 50 oder /kauf 50 eth'], ['kaeufe', 'Deine Käufe und Haltefristen'], ['loeschen', 'Einen Kauf löschen: /loeschen 2'], ['plan', 'Spartag: /plan 3'], ['nachrichten', 'Aktuelle Nachrichten'], ['markt', 'Gesamtmarkt und größte Bewegungen'], ['ueberblick', 'Tagesüberblick; /ueberblick aus stoppt ihn'], ['test', 'Strategie-Testtisch: eine Regel an vergangenen Kursen prüfen'], ['sprache', 'Sprache wählen: tr, de, en, fa'], ['hilfe', 'Liste der Befehle']],
    forget: ['vergessen', 'Alles über dich Gespeicherte löschen'],
    ask: ['frage', 'Etwas einfach erklären lassen'],
  },
  fa: {
    description: 'نگهبانی هوشیار برای کسانی که بیت‌کوین و کوین‌های بزرگ پس‌انداز می‌کنند.\n\n• حرکت شدید قیمت را ظرف یک ربع ساعت خبر می‌دهد\n• خبرهای فوری (هک، ورشکستگی، حذف از صرافی) را همان لحظه و بقیه را در خلاصهٔ صبح می‌فرستد\n• روز خرید و مدت نگهداری را یادآوری می‌کند\n• خلاصهٔ پس‌انداز شما را نشان می‌دهد\n\nتوصیهٔ خرید یا فروش نمی‌کند، به صرافی وصل نمی‌شود و گذرواژه نمی‌خواهد. فقط برای آگاهی است؛ توصیهٔ سرمایه‌گذاری نیست.',
    short: 'نگهبان قیمت، خبر و برنامه. توصیهٔ خرید و فروش نمی‌کند.',
    commands: [['status', 'قیمت‌ها و خلاصهٔ پس‌انداز شما'], ['buy', 'ثبت خرید: /buy 50 یا /buy 50 eth'], ['buys', 'خریدها و مدت نگهداری'], ['delete', 'حذف یک خرید: /delete 2'], ['plan', 'روز خرید منظم: /plan 3'], ['news', 'تازه‌ترین خبرها'], ['market', 'وضعیت کل بازار و بیشترین تغییرها'], ['brief', 'خلاصهٔ روزانه؛ /brief off آن را متوقف می‌کند'], ['test', 'میز آزمون راهبرد: آزمودن یک قاعده روی قیمت‌های گذشته'], ['lang', 'انتخاب زبان: tr، de، en، fa'], ['help', 'فهرست دستورها']],
    forget: ['forget', 'پاک‌کردن همهٔ اطلاعات شما'],
    ask: ['ask', 'توضیح ساده'],
  },
};

// Bir dil için Telegram'a gidecek üç istek gövdesi. site: kısa açıklamanın sonuna eklenen adres (sığarsa).
export function profileFor(lang, cfg, site) {
  const t = TEXT[lang] || TEXT.tr;
  const commands = [...t.commands];
  if (cfg.publicMode) commands.splice(commands.length - 1, 0, t.forget);
  else if (cfg.hasAi) commands.splice(commands.length - 1, 0, t.ask);
  const withSite = site ? `${t.short} ${site}` : t.short;
  return {
    description: t.description,
    short: withSite.length <= 120 ? withSite : t.short,
    commands: commands.map(([command, description]) => ({ command, description })),
  };
}

// Varsayılan (dil kodu olmadan) kurulumun dilidir; ayrıca dört dilin her biri kendi koduyla kaydedilir.
// Dönen: başarılı istek sayısı ve toplam; hata ayrıntısı dışarı verilmez.
export async function setupProfile(env, cfg, origin, fetcher = fetch) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, done: 0, total: 0 };
  const site = String(origin || '').replace(/^https:\/\//, '');
  const api = (method, body) => fetcher(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  }).then(async (res) => (await res.json().catch(() => ({}))).ok === true).catch(() => false);
  const calls = [];
  for (const code of ['', ...LANGS]) {
    const p = profileFor(code || cfg.lang, cfg, site);
    const scope = code ? { language_code: code } : {};
    calls.push(api('setMyDescription', { description: p.description, ...scope }));
    calls.push(api('setMyShortDescription', { short_description: p.short, ...scope }));
    calls.push(api('setMyCommands', { commands: p.commands, ...scope }));
  }
  const results = await Promise.all(calls);
  const done = results.filter(Boolean).length;
  return { ok: done === results.length, done, total: results.length };
}

// Botun profil resmi. /setup herkese açık olduğu için aynı resim yalnızca bir kez yüklenir (kimliği KV'de durur).
// Dönen: 'set' | 'same' | 'failed'
export async function setupPhoto(env, fetcher = fetch) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.STATE) return 'failed';
  if (await loadPhoto(env.STATE) === PHOTO_ID) return 'same';
  const form = new FormData();
  form.set('photo', JSON.stringify({ type: 'static', photo: 'attach://file' }));
  form.set('file', new Blob([Uint8Array.from(atob(PHOTO_JPG), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }), 'profil.jpg');
  const ok = await fetcher(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/setMyProfilePhoto`, { method: 'POST', body: form })
    .then(async (res) => (await res.json().catch(() => ({}))).ok === true).catch(() => false);
  if (!ok) return 'failed';
  await savePhoto(env.STATE, PHOTO_ID);
  return 'set';
}
