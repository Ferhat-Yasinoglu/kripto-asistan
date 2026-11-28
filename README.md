# Kripto Asistan

Telegram üzerinden çalışan, Bitcoin birikimi yapanlar için küçük bir nöbetçi. Fiyatı, haberleri ve senin planını izler;
önemli bir şey olduğunda haber verir. **Al-sat önerisi vermez, fiyat tahmini yapmaz.**

![Kripto Asistan: «Sakin bir nöbetçi. Sen biriktir; o izlesin, gerektiğinde haber versin.» Yanında örnek bir Telegram sohbeti: fiyat uyarısı, plan hatırlatması ve /alim 50 komutu](docs/kapak.png)

**[Telegram'da aç: @fy_kripto_asistan_bot](https://t.me/fy_kripto_asistan_bot)** · **[Canlı site](https://kripto-asistan.fyajan.com/)** · [Kendi kopyanı kur](#kurulum)

Bot herkese açık: Telegram'da «Başlat»a basman yeter; hesap, e-posta ya da şifre gerekmez. Sakladığı tek şey sohbet
numaran ve senin yazdığın alımlardır; `/unut` hepsini siler.

**İçindekiler:** [Örnek mesajlar](#örnek-mesajlar) · [Kimin için](#kimin-için) · [Ne yapar](#ne-yapar) · [Ne yapmaz](#ne-yapmaz) · [Komutlar](#komutlar) · [Kurulum](#kurulum) ·
[Ortak kip](#ortak-kip-isteğe-bağlı) · [Tanıtım sayfası](#tanıtım-sayfası) · [Ayarlar](#ayarlar) · [Veriler nereye gider](#veriler-nereye-gider) ·
[Nasıl çalışır](#nasıl-çalışır) · [Geliştirme](#geliştirme) · [English](#english) · [Lisans](#lisans--license)

| | |
| --- | --- |
| **Ne** | Tek bir Cloudflare Worker ve bir Telegram botu |
| **Kimin için** | Bitcoin'i düzenli alıp uzun süre tutan, konuya yeni biri |
| **Maliyet** | Ücretsiz Cloudflare planı yeter; yapay zekâ özeti isteğe bağlı ve ücretlidir |
| **Hemen dene** | [@fy_kripto_asistan_bot](https://t.me/fy_kripto_asistan_bot) (ortak kip, en çok 40 kullanıcı) |
| **Kendi kopyan** | Bilgisayarsız, telefonun tarayıcısından altı adım |
| **Diller** | Türkçe, Almanca, İngilizce ve Farsça (bot ve site) |
| **Lisans** | MIT |

## Örnek mesajlar

![Solda kendiliğinden gelen mesajlar: fiyat düşüşü uyarısı, alım gününden iki gün önce hatırlatma, bekleme süresi doldu bildirimi. Sağda komutlar ve yanıtları: /alim 50, /durum, /plan 3](docs/sohbet.png)

Sakin günlerde hiçbir şey gelmez. Asistan yalnızca fiyat belirlediğin eşiği aştığında, izlediğin bir konu haberlere
düştüğünde ya da planında bir tarih geldiğinde yazar.

## Kimin için

- **Uygun:** Her ay sabit bir tutarla Bitcoin ya da büyük coinlerden alıp yıllarca tutmayı planlayan, fiyatı her gün
  izlemek istemeyen biri.
- **Uygun değil:** Al-sat yapan, sinyal ya da fiyat tahmini arayan biri. Bu araç bilerek bunları yapmaz.

## Ne yapar

- **Fiyat uyarısı:** Beş büyük coini izler: Bitcoin (BTC), Ethereum (ETH), Solana (SOL), XRP ve BNB. Biri 24 saatte ya da
  7 günde belirlediğin orandan fazla oynarsa bir kez haber verir; aynı saatte oynayan coinler tek mesajda toplanır.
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
| `/durum` | İzlenen coinlerin fiyatı ve coin başına birikim özetin |
| `/alim 50` | Bugün 50 birimlik alım kaydeder |
| `/alim 50 2026-12-01` | Geçmiş tarihli alım (fiyatı o günden bulur) |
| `/alim 50 2026-12-01 85000` | Fiyatı elle verirsin |
| `/alim 50 eth` | Başka coin için adını eklersin: `btc`, `eth`, `sol`, `xrp`, `bnb` (yazmazsan Bitcoin) |
| `/alimlar` | Alımların ve bekleme süreleri |
| `/sil 2` | 2 numaralı alımı siler |
| `/plan 3` | Düzenli alım günün ayın 3'ü; `/plan kapat` kapatır |
| `/haber` | Son haberler |
| `/sor …` | Sade dille açıklama (yapay zekâ anahtarı gerekir; ortak kipte kapalı) |
| `/unut` | Bütün kayıtlarını siler ve bildirimleri durdurur (yalnızca ortak kipte) |
| `/dil de` | Dili değiştirir: `tr`, `de`, `en`, `fa` |
| `/yardim` | Komut listesi |

İngilizce karşılıkları da çalışır: `/status`, `/buy`, `/buys`, `/delete`, `/plan`, `/news`, `/ask`, `/forget`, `/lang`,
`/help`. Almancaları: `/kauf`, `/kaeufe`, `/loeschen`, `/nachrichten`, `/frage`, `/vergessen`, `/sprache`, `/hilfe`.

**Dil:** Ortak kipte bot, ilk mesajda Telegram'ın bildirdiği dili kullanır (Türkçe, Almanca, İngilizce, Farsça); başka
bir dilse kurulumun dilinde yazar. `/dil` ile seçilen dil her zaman önce gelir. Uyarılar ve hatırlatmalar herkese kendi
dilinde gider. Tek kullanıcılı kipte `LANGUAGE` ayarı geçerlidir.
Komut olmayan düz bir mesaj `/sor` gibi işlenir.

## Kurulum

Varsayılan kurulum tek kişi içindir: kendi Cloudflare hesabında, kendi Telegram botunla çalışır. Ücretsiz Cloudflare planı
yeter. Bilgisayar gerekmez; adımların hepsi telefonun tarayıcısından yapılabilir.

1. **Telegram botunu oluştur.** Telegram'da `@BotFather` ile konuş, `/newbot` yaz, bir ad ve `bot` ile biten bir kullanıcı
   adı ver. Verdiği token'ı sakla; kimseyle paylaşma.
2. **Depoyu kendi GitHub hesabına al.** Bu sayfanın üstündeki **Fork** düğmesi.
3. **Cloudflare'e bağla.** [Cloudflare panosu](https://dash.cloudflare.com) → **Workers & Pages** → **Create application**
   → **GitHub** → kendi `kripto-asistan` deponu seç → **Save and Deploy**. Proje adını `kripto-asistan` olarak bırak
   (`wrangler.toml` içindeki `name` ile aynı olmalı). Depolama alanı kendiliğinden açılır.
4. **Token'ı gir.** Açılan Worker'da **Settings** → **Variables and Secrets** → **Add** → tür **Secret**, ad
   `TELEGRAM_BOT_TOKEN`, değer BotFather'ın verdiği token → **Deploy**.
5. **Telegram'ı bağla.** Tarayıcıda `https://kripto-asistan.<hesap>.workers.dev/setup` adresini aç (adres Worker sayfasında
   yazar); `"ok":true` görmelisin. Worker, webhook için rastgele bir gizli değer üretir, KV'de saklar ve Telegram'a kendi
   adresini bildirir. Adresi yeniden açmak gizli değeri yeniler.
   Aynı adım botun Telegram profilini de doldurur: açıklama, kısa açıklama ve komut menüsü dört dilde yazılır
   (yanıtta `"profile":{"ok":true…}`). Botun adı ve resmi BotFather'dan ayarlanır; kare profil resmi
   `docs/profil.png` dosyasında hazır (`/setuserpic`).
6. **Sahiplen.** Botuna Telegram'dan `/start` yaz. İlk `/start` yazan sohbet botun sahibi olur; bot bundan sonra yalnızca
   o sohbete yanıt verir. Bu yüzden 5. adımdan hemen sonra yap.

Sonra `/alim 50` ile ilk alımını kaydedebilir, `/plan 3` ile düzenli alım gününü söyleyebilir, `/durum` ile özete
bakabilirsin. Uyarılar kendiliğinden gelir.

Denetim: `https://kripto-asistan.<hesap>.workers.dev/health` adresinde `storage`, `telegram`, `webhookSecret` ve `owner`
değerleri `true` olmalı. Bu sayfa hiçbir gizli değer göstermez.

İsteğe bağlı gizli değerler (aynı yerden, tür **Secret**): `ANTHROPIC_API_KEY` (haber özeti ve `/sor`; kullanım başına
ücretlidir), `COINGECKO_API_KEY` (ücretsiz «demo» anahtarı; fiyat isteği sınıra takılırsa), `TELEGRAM_CHAT_ID` (sahibi
elle sabitlemek istersen).

Komut satırını tercih edersen: `npm install`, `npx wrangler login`, `npx wrangler secret put TELEGRAM_BOT_TOKEN`,
`npm run deploy`, ardından 5. ve 6. adım.

## Ortak kip (isteğe bağlı)

Varsayılan kurulum tek kişiliktir. `PUBLIC_MODE` değeri `true` ve `BOT_USERNAME` botun kullanıcı adı olarak ayarlanırsa
bot `/start` yazan herkese hizmet verir ve Worker'ın ana adresi (`https://…workers.dev/`) «Telegram'da aç» düğmeli bir
tanıtım sayfası gösterir. İkisi de Cloudflare panosundan düz değişken olarak eklenebilir.

- Her kullanıcının alımları ve plan günü kendi sohbet numarası altında ayrı tutulur; `/unut` hepsini siler.
- Fiyat uyarıları ve haberler herkese, hatırlatmalar yalnızca ilgili kişiye gider.
- `/sor` ortak kipte kapalıdır.
- `MAX_USERS` varsayılanı 40'tır: ücretsiz Cloudflare planı bir çalıştırmada en çok 50 dış istek yapabilir ve her
  bildirim bir istektir. Daha fazla kullanıcı için ücretli Workers planı gerekir.
- Botu işleten kişi başkalarının verisini tutmuş olur. Bulunduğun ülkede bunun gerektirdiği bilgilendirmeleri
  (örneğin Almanya'da Impressum ve Datenschutzerklärung) kendin sağlamalısın; `OPERATOR_CONTACT` sayfada gösterilir.

## Tanıtım sayfası

Worker'ın ana adresi (`https://…workers.dev/`) aracı anlatan tek sayfalık bir tanıtım gösterir. Ortak kipte düğme botu,
tek kullanıcılı kipte bu depoyu açar.

- **Dört dil:** `/` tarayıcının diline göre açılır; `/tr`, `/de`, `/en`, `/fa` doğrudan o dilde. Farsça sağdan sola dizilir.
- **Canlı fiyat şeridi:** İzlenen her coin için botun saatte bir ölçtüğü fiyatı, 24 saatlik ve 7 günlük değişimi gösterir. Sayfa dışarıya istek
  yapmaz; rakamlar botun son ölçümünden okunur ve ölçüm saati altında yazar. Henüz ölçüm yoksa şerit görünmez.
- **Hareket:** Pusula işareti, örnek sohbet, kayan şerit ve kaydırdıkça beliren bölümler yalnızca CSS ile canlanır. Sayfada
  betik, izleme kodu ya da dış kaynak yoktur; «hareketi azalt» tercihi bütün hareketi durdurur.

![Tanıtım sayfası: siyah zemin, altın başlık, «Telegram'da aç» düğmesi, dört özellik kartı, «ne yapmaz» ve «hangi veriyi saklar» listeleri](docs/tanitim.png)

## Ayarlar

`wrangler.toml` içindeki `[vars]` bölümünden ya da Cloudflare panosundan (Worker → Settings → Variables and Secrets)
değişir. Dosyayı değiştirdiysen yeniden yayına al; panodan eklenen değişkenler yayında korunur.

| Ayar | Varsayılan | Anlamı |
| --- | --- | --- |
| `LANGUAGE` | `tr` | Kurulumun dili: `tr`, `de`, `en` ya da `fa` |
| `TIMEZONE` | `Europe/Berlin` | Hatırlatmaların saat dilimi |
| `COINS` | beş coin | İzlenen coinler, virgülle ayrılmış CoinGecko kimlikleri; ilki ana coin (en çok 8) |
| `CURRENCY` | `eur` | Para birimi |
| `DAY_THRESHOLD` | `7` | 24 saatte ±% kaç oynarsa uyarsın |
| `WEEK_THRESHOLD` | `15` | 7 günde ±% kaç oynarsa uyarsın |
| `DIGEST_HOUR` | `8` | Günlük kontrolün yerel saati |
| `WEEKLY_DIGEST_DAY` | `1` | Haftalık haber günü (1 = Pazartesi, 0 = kapalı) |
| `SAVINGS_PLAN_DAY` | boş | Düzenli alım günün (1-28); Telegram'dan `/plan` ile de ayarlanır |
| `HOLDING_PERIOD_YEARS` | `1` | Bekleme süresi sayacı; `0` kapatır |
| `NEWS_FEEDS` | dört besleme | Virgülle ayrılmış `https://` RSS/Atom adresleri |
| `WATCH_KEYWORDS` | bkz. `src/config.js` | Başlıkta geçince aynı gün bildirilecek kelimeler |
| `AI_MODEL` | `claude-opus-5-5` | Yalnızca anahtar girildiyse kullanılır |
| `PUBLIC_MODE` | boş | `true`: ortak kip (yukarıya bak) |
| `BOT_USERNAME` | boş | Tanıtım sayfasındaki düğmenin açacağı bot (`@` olmadan) |
| `MAX_USERS` | `40` | Ortak kipte en çok kullanıcı |
| `OPERATOR_CONTACT` | boş | Tanıtım sayfasında gösterilecek işleten bilgisi |

## Veriler nereye gider

- **Sende kalır:** Alım kayıtların, kendi Cloudflare hesabındaki KV deposunda durur. Ortak kipte kullanıcıların
  sohbet numaraları ve alımları da botu işletenin KV deposunda durur.
- **CoinGecko, yanıt vermezse Kraken:** Yalnızca coin adı ve para birimi (fiyat sorgusu).
- **Haber siteleri:** Yalnızca besleme adresine istek.
- **Telegram:** Sana gönderilen mesajlar.
- **Anthropic (yalnızca anahtar girdiysen):** Haber başlıkları, sorduğun soru ve tek satırlık özet (fiyat, alım sayısı,
  toplam yatırım). Anahtar girmezsen hiçbir şey gitmez.

İzleme kodu, analitik ya da üçüncü taraf betik yoktur.

## Nasıl çalışır

Worker saatte bir uyanır (`17 * * * *`), fiyata bakar ve eşik aşıldıysa bir kez uyarır; aynı yöndeki uyarı 24 saat
(haftalık pencerede 72 saat) yinelenmez. Günde bir kez, `DIGEST_HOUR` saatinden sonra hatırlatmaları ve haberleri denetler.
Telegram'dan gelen mesajlar `/telegram` adresine düşer ve gizli bir başlıkla doğrulanır.

| Adres | Ne yapar |
| --- | --- |
| `GET /` | Tanıtım sayfası (betiksiz, dış kaynaksız) |
| `GET /health` | Kurulum durumu; gizli değer içermez |
| `GET /setup` | Telegram webhook'unu bu Worker'a bağlar; botun açıklamasını ve komut menüsünü yazar |
| `POST /telegram` | Telegram webhook'u |

| Dosya | İçeriği |
| --- | --- |
| `src/index.js` | Worker giriş noktası ve adresler |
| `src/app.js` | Zamanlanmış kontrol ve Telegram komutları |
| `src/rules.js` | Fiyat uyarısı kuralları |
| `src/plan.js` | Alımlar, ortalama maliyet, bekleme süresi, hatırlatmalar |
| `src/price.js` | Fiyat verisi (CoinGecko, yedek Kraken) |
| `src/news.js` | RSS/Atom okuma ve haber seçimi |
| `src/ai.js` | İsteğe bağlı yapay zekâ özeti |
| `src/telegram.js`, `src/setup.js` | Telegram API, webhook kurulumu, sahiplik |
| `src/profile.js` | Botun Telegram profili: açıklama ve komut menüsü, dört dilde |
| `src/site.js` | Tanıtım sayfası |
| `src/i18n.js`, `src/config.js`, `src/state.js`, `src/time.js` | Metinler, ayarlar, KV, tarih yardımcıları |

## Geliştirme

```sh
npm test                      # ağ gerektirmez
npx wrangler deploy --dry-run # paket kontrolü
npm run dev                   # yerelde; zamanlanmış işi denemek için: curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"
```

README görselleri `docs/kaynak/` altındaki HTML dosyalarının ekran görüntüleridir; örnek mesajlar botun kendi
metinlerinden üretilir.

Yeni dil eklemek için `src/i18n.js` (bot) ve `src/site.js` (tanıtım sayfası) içine birer blok eklemek yeter. Katkılarda tek kural: araç al-sat yönlendirmesi yapmaz.

---

## English

**Try it:** [@fy_kripto_asistan_bot](https://t.me/fy_kripto_asistan_bot) · [live site](https://kripto-asistan.fyajan.com/)

A small Telegram watchdog for people who save in Bitcoin. It watches the price, news headlines and your own plan, and
tells you when something matters. **It never gives buy/sell signals or price predictions.**

- **Price alerts** for five large coins (BTC, ETH, SOL, XRP, BNB) when one moves more than your threshold in 24 hours or
  7 days (once per move, grouped into one message). Log a purchase in another coin with `/buy 50 eth`.
- **News:** headlines from RSS feeds; ones matching your watch keywords the same day, the rest weekly.
- **Plan reminders:** your regular purchase day, the day a purchase completes its holding period, a yearly statement nudge.
- **Savings summary** from purchases you log by hand: invested, average cost, current value.
- **Optional AI explanations** if you add an Anthropic API key. Everything else works for free without it.

It does not connect to any exchange and never asks for passwords, API keys or seed phrases. The holding period is only a
counter you configure; it is not tax advice, and rules differ by country and change.

Commands: `/status`, `/buy 50`, `/buy 50 2026-12-01 [price]`, `/buys`, `/delete 2`, `/plan 3`, `/news`, `/ask …`, `/help`;
in shared mode also `/forget`.

By default each deployment serves one person: your own Cloudflare account and your own Telegram bot. No computer needed:

1. Create a bot with `@BotFather` (`/newbot`) and keep the token private.
2. Fork this repository.
3. Cloudflare dashboard → Workers & Pages → Create application → GitHub → pick your fork → Save and Deploy. Keep the
   project name `kripto-asistan`. Storage is provisioned automatically.
4. Worker → Settings → Variables and Secrets → add a **Secret** named `TELEGRAM_BOT_TOKEN`.
5. Open `https://kripto-asistan.<account>.workers.dev/setup`; it registers the Telegram webhook and should show
   `"ok":true`.
6. Send `/start` to your bot. The first chat to do so becomes the owner; the bot answers nobody else.

The bot and the landing page speak Turkish, German, English and Persian. In shared mode the bot follows each user's
Telegram language and `/lang de` switches it; in single-user mode set `LANGUAGE` in `wrangler.toml`. The page is served
at `/tr`, `/de`, `/en` and `/fa`. `GET /health` shows the setup state without exposing any
secret.

**Shared mode (optional):** with `PUBLIC_MODE = "true"` and `BOT_USERNAME` set, the bot serves everyone who sends
`/start` (up to `MAX_USERS`, 40 by default on the free plan), keeps each person's purchases separately, disables `/ask`,
and the Worker's root address shows a landing page with an “Open in Telegram” button. The operator then holds other
people's data and is responsible for the notices their country requires; `OPERATOR_CONTACT` is shown on the page.

## Lisans / License

MIT. Yazılım «olduğu gibi» sunulur; kararların ve sonuçları sana aittir.
