# Kripto Asistan

Telegram üzerinden çalışan, Bitcoin birikimi yapanlar için küçük bir nöbetçi. Fiyatı, haberleri ve senin planını izler;
önemli bir şey olduğunda haber verir. **Al-sat önerisi vermez, fiyat tahmini yapmaz.**

*English summary below.*

## Ne yapar

- **Fiyat uyarısı:** Fiyat 24 saatte ya da 7 günde belirlediğin orandan fazla oynarsa bir kez haber verir.
- **Haberler:** RSS beslemelerinden başlıkları toplar. İzlediğin kelimeler (örneğin `haltefrist`, `bafin`, `hack`) geçen
  haberleri aynı gün, kalanını haftada bir gönderir.
- **Plan hatırlatmaları:** Düzenli alım günün, alımlarının bekleme süresinin dolduğu gün, yıl başında işlem dökümü.
- **Birikim özeti:** Elle girdiğin alımlardan toplam yatırımı, ortalama maliyeti ve güncel değeri hesaplar.
- **Açıklama (isteğe bağlı):** Bir yapay zekâ anahtarı girersen haberleri sade dille özetler ve sorularını yanıtlar.
  Anahtar olmadan öbür her şey ücretsiz çalışır.

## Ne yapmaz

- Borsa hesabına bağlanmaz; şifre, API anahtarı ya da kurtarma kelimesi istemez. Alımlarını sen yazarsın.
- «Şimdi al», «şimdi sat» demez. Gösterdiği her şey bilgi amaçlıdır; yatırım ya da vergi tavsiyesi değildir.
- Vergi kurallarını bilmez: bekleme süresi yalnızca senin ayarladığın bir sayaçtır (`HOLDING_PERIOD_YEARS`). Kurallar ülkeye
  göre değişir ve değişebilir; satmadan önce güncel durumu doğrula.

## Komutlar

| Komut | Ne yapar |
| --- | --- |
| `/durum` | Fiyat ve birikiminin özeti |
| `/alim 50` | Bugün 50 birimlik alım kaydeder |
| `/alim 50 2026-12-01` | Geçmiş tarihli alım (fiyatı o günden bulur) |
| `/alim 50 2026-12-01 85000` | Fiyatı elle verirsin |
| `/alimlar` | Alımların ve bekleme süreleri |
| `/sil 2` | 2 numaralı alımı siler |
| `/haber` | Son haberler |
| `/sor …` | Sade dille açıklama (yapay zekâ anahtarı gerekir) |

İngilizce karşılıkları da çalışır: `/status`, `/buy`, `/buys`, `/delete`, `/news`, `/ask`.

## Kurulum

Her kurulum tek kişi içindir: kendi Cloudflare hesabında, kendi Telegram botunla çalışır. Ücretsiz Cloudflare planı yeter.
Gerekenler: bir Cloudflare hesabı, Node.js 20+ ve Telegram.

1. **Kodu al**
   ```sh
   git clone https://github.com/Ferhat-Yasinoglu/kripto-asistan
   cd kripto-asistan
   npm install
   npx wrangler login
   ```
2. **Depolama alanını aç** ve çıkan `id` değerini `wrangler.toml` içindeki `REPLACE_WITH_YOUR_KV_ID` yerine yaz.
   ```sh
   npx wrangler kv namespace create STATE
   ```
3. **Telegram botunu oluştur.** Telegram'da `@BotFather` ile konuş, `/newbot` yaz, verdiği token'ı sakla.
4. **Gizli değerleri gir.** Bunlar hiçbir dosyaya yazılmaz.
   ```sh
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler secret put WEBHOOK_SECRET        # kendi uyduracağın 32+ karakter: harf, rakam, _ ve -
   ```
5. **Yayına al.** Çıktıdaki adresi (`https://kripto-asistan.<hesap>.workers.dev`) not et.
   ```sh
   npm run deploy
   ```
6. **Telegram'ı bağla.** Tarayıcıda `https://kripto-asistan.<hesap>.workers.dev/setup` adresini aç; `"ok":true` görmelisin.
   Worker, webhook'u kayıtlı token ve gizli değerle kendi adresine kurar. (Komut satırından: `npm run webhook`.)
7. **Sohbet numaranı kaydet.** Botuna Telegram'dan `/start` yaz; sana bir numara söyler. Onu gir ve yeniden yayına al:
   ```sh
   npx wrangler secret put TELEGRAM_CHAT_ID
   npm run deploy
   ```
   Bundan sonra bot yalnızca sana yanıt verir.
8. **Denetle.** `https://…workers.dev/health` adresinde `telegram`, `chat`, `webhookSecret`, `storage` değerleri `true` olmalı.

İsteğe bağlı: `npx wrangler secret put ANTHROPIC_API_KEY` (haber özeti ve `/sor`; kullanım başına ücretlidir),
`npx wrangler secret put COINGECKO_API_KEY` (ücretsiz «demo» anahtarı; fiyat isteği sınıra takılırsa).

## Ayarlar

`wrangler.toml` içindeki `[vars]` bölümünden değişir; değiştirdikten sonra `npm run deploy`.

| Ayar | Varsayılan | Anlamı |
| --- | --- | --- |
| `LANGUAGE` | `tr` | `tr` ya da `en` |
| `TIMEZONE` | `Europe/Berlin` | Hatırlatmaların saat dilimi |
| `COIN` / `CURRENCY` | `bitcoin` / `eur` | CoinGecko coin kimliği ve para birimi |
| `DAY_THRESHOLD` | `7` | 24 saatte ±% kaç oynarsa uyarsın |
| `WEEK_THRESHOLD` | `15` | 7 günde ±% kaç oynarsa uyarsın |
| `DIGEST_HOUR` | `8` | Günlük kontrolün yerel saati |
| `WEEKLY_DIGEST_DAY` | `1` | Haftalık haber günü (1 = Pazartesi, 0 = kapalı) |
| `SAVINGS_PLAN_DAY` | boş | Düzenli alım günün (1-28) |
| `HOLDING_PERIOD_YEARS` | `1` | Bekleme süresi sayacı; `0` kapatır |
| `NEWS_FEEDS` | dört besleme | Virgülle ayrılmış `https://` RSS/Atom adresleri |
| `WATCH_KEYWORDS` | bkz. `src/config.js` | Başlıkta geçince aynı gün bildirilecek kelimeler |
| `AI_MODEL` | `claude-opus-5-5` | Yalnızca anahtar girildiyse kullanılır |

## Veriler nereye gider

- **Sende kalır:** Alım kayıtların, kendi Cloudflare hesabındaki KV deposunda durur.
- **CoinGecko, yanıt vermezse Kraken:** Yalnızca coin adı ve para birimi (fiyat sorgusu).
- **Haber siteleri:** Yalnızca besleme adresine istek.
- **Telegram:** Sana gönderilen mesajlar.
- **Anthropic (yalnızca anahtar girdiysen):** Haber başlıkları, sorduğun soru ve tek satırlık özet (fiyat, alım sayısı,
  toplam yatırım). Anahtar girmezsen hiçbir şey gitmez.

İzleme kodu, analitik ya da üçüncü taraf betik yoktur.

## Geliştirme

```sh
npm test                      # ağ gerektirmez
npx wrangler deploy --dry-run # paket kontrolü
npm run dev                   # yerelde; zamanlanmış işi denemek için: curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"
```

Yeni dil eklemek için `src/i18n.js` içine bir blok eklemek yeter. Katkılarda tek kural: araç al-sat yönlendirmesi yapmaz.

---

## English

A small Telegram watchdog for people who save in Bitcoin. It watches the price, news headlines and your own plan, and
tells you when something matters. **It never gives buy/sell signals or price predictions.**

- **Price alerts** when the price moves more than your threshold in 24 hours or 7 days (once per move).
- **News:** headlines from RSS feeds; ones matching your watch keywords the same day, the rest weekly.
- **Plan reminders:** your regular purchase day, the day a purchase completes its holding period, a yearly statement nudge.
- **Savings summary** from purchases you log by hand: invested, average cost, current value.
- **Optional AI explanations** if you add an Anthropic API key. Everything else works for free without it.

It does not connect to any exchange and never asks for passwords, API keys or seed phrases. The holding period is only a
counter you configure; it is not tax advice, and rules differ by country and change.

Each deployment serves one person: your own Cloudflare account and your own Telegram bot. Set `LANGUAGE = "en"` in
`wrangler.toml` and follow the setup steps above (`wrangler kv namespace create STATE`, the secrets, `npm run deploy`,
`npm run webhook`, then `/start` to get your chat id).

## Lisans / License

MIT. Yazılım «olduğu gibi» sunulur; kararların ve sonuçları sana aittir.
