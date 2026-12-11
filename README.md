<div align="center">

<a href="https://kripto-asistan.fyajan.com/"><img src="docs/readme/baslik.svg" width="100%" alt="Kripto Asistan: «Sen biriktir; o izlesin.» Dönen bir pusula; altında «Al-sat önerisi vermez · fiyat tahmini yapmaz» ve kayan bir şeritte özellikler: fiyat uyarısı, acil haberler, günlük özet, plan hatırlatması, birikim özeti, strateji testi, dört dil"></a>

<a href="https://kripto-asistan.fyajan.com/"><img src="docs/readme/dugme-site.svg" height="44" alt="Canlı site"></a>
<a href="https://t.me/fy_kripto_asistan_bot"><img src="docs/readme/dugme-telegram.svg" height="44" alt="Telegram'da aç"></a>
<a href="https://kripto-asistan.fyajan.com/tr/test"><img src="docs/readme/dugme-test.svg" height="44" alt="Strateji test masası"></a>
<a href="#kurulum"><img src="docs/readme/dugme-kur.svg" height="44" alt="Kendi kopyanı kur"></a>

🌐 **[kripto-asistan.fyajan.com](https://kripto-asistan.fyajan.com/)** · [Türkçe](https://kripto-asistan.fyajan.com/tr) · [Deutsch](https://kripto-asistan.fyajan.com/de) · [English](https://kripto-asistan.fyajan.com/en) · [فارسی](https://kripto-asistan.fyajan.com/fa)

<sub>README in English: [below](#english) · Lisans: [MIT](#lisans--license)</sub>

</div>

Telegram üzerinden çalışan, Bitcoin birikimi yapanlar için küçük bir nöbetçi. Fiyatı, haberleri ve senin planını izler;
önemli bir şey olduğunda haber verir. **Al-sat önerisi vermez, fiyat tahmini yapmaz.**

Bot herkese açık: Telegram'da «Başlat»a basman yeter; hesap, e-posta ya da şifre gerekmez. Sakladığı tek şey sohbet
numaran ve senin yazdığın alımlardır; `/unut` hepsini siler.

<p align="center">
<a href="#ne-yapar"><img src="docs/readme/kart-fiyat.svg" width="49%" alt="01 Fiyat uyarısı: beş coin, 1 saat, 24 saat ve 7 gün; eşik aşılınca hemen haber verir"></a>
<a href="#ne-yapar"><img src="docs/readme/kart-haber.svg" width="49%" alt="02 Acil haberler: on yayın ve Binance duyuruları; hack, iflas, yasak gibi haberler çeyrek saat içinde"></a>
<a href="#ne-yapar"><img src="docs/readme/kart-ozet.svg" width="49%" alt="03 Günlük özet: her sabah fiyatlar, piyasa ve beş haber"></a>
<a href="#ne-yapar"><img src="docs/readme/kart-plan.svg" width="49%" alt="04 Plan hatırlatması: alım günü, bekleme süresinin dolduğu gün ve yıl dökümü"></a>
<a href="#ne-yapar"><img src="docs/readme/kart-birikim.svg" width="49%" alt="05 Birikim özeti: /alim ile yazdığın alımlardan toplam, ortalama maliyet ve güncel değer"></a>
<a href="#strateji-test-masası"><img src="docs/readme/kart-test.svg" width="49%" alt="06 Strateji test masası: bir kuralı geçmiş fiyatlarda dene ve al-tut ile karşılaştır"></a>
</p>

<p align="center">
<a href="#ne-yapmaz"><img src="docs/readme/ne-yapmaz.svg" width="100%" alt="Ne yapmaz: borsaya bağlanmaz (alımları sen yazarsın), şifre istemez (anahtar ya da kurtarma kelimesi de), al-sat demez (bilgi verir, tavsiye vermez)"></a>
</p>

**İçindekiler:** [Örnek mesajlar](#örnek-mesajlar) · [Kimin için](#kimin-için) · [Ne yapar](#ne-yapar) · [Ne yapmaz](#ne-yapmaz) · [Komutlar](#komutlar) · [Kurulum](#kurulum) ·
[Ortak kip](#ortak-kip-isteğe-bağlı) · [Tanıtım sayfası](#tanıtım-sayfası) · [Strateji test masası](#strateji-test-masası) · [Ayarlar](#ayarlar) · [Veriler nereye gider](#veriler-nereye-gider) ·
[Nasıl çalışır](#nasıl-çalışır) · [Geliştirme](#geliştirme) · [English](#english) · [Lisans](#lisans--license)

| | |
| --- | --- |
| **Ne** | Tek bir Cloudflare Worker ve bir Telegram botu |
| **Kimin için** | Bitcoin'i düzenli alıp uzun süre tutan, konuya yeni biri |
| **Maliyet** | Ücretsiz Cloudflare planı yeter; yapay zekâ özeti isteğe bağlı ve ücretlidir |
| **Canlı site** | [https://kripto-asistan.fyajan.com/](https://kripto-asistan.fyajan.com/) (dört dil; strateji test masası `/tr/test`) |
| **Hemen dene** | [@fy_kripto_asistan_bot](https://t.me/fy_kripto_asistan_bot) (ortak kip, en çok 40 kullanıcı) |
| **Kendi kopyan** | Bilgisayarsız, telefonun tarayıcısından altı adım |
| **Diller** | Türkçe, Almanca, İngilizce ve Farsça (bot ve site) |
| **Lisans** | MIT |

## Örnek mesajlar

![Solda kendiliğinden gelen mesajlar: fiyat düşüşü uyarısı, alım gününden iki gün önce hatırlatma, bekleme süresi doldu bildirimi. Sağda komutlar ve yanıtları: /alim 50, /durum, /plan 3](docs/sohbet.png)

Asistan çeyrek saatte bir bakar. Her sabah kısa bir özet gönderir; gün içinde yalnızca bir fiyat eşiği aşıldığında,
acil bir haber çıktığında ya da planında bir tarih geldiğinde yazar. Bir çalıştırmada kişi başına en çok bir mesaj gider;
sabah özetini `/ozet kapat` ile durdurabilirsin.

## Kimin için

- **Uygun:** Her ay sabit bir tutarla Bitcoin ya da büyük coinlerden alıp yıllarca tutmayı planlayan, fiyatı her gün
  izlemek istemeyen biri.
- **Uygun değil:** Al-sat yapan, sinyal ya da fiyat tahmini arayan biri. Bu araç bilerek bunları yapmaz.

## Ne yapar

- **Fiyat uyarısı:** Beş büyük coini izler: Bitcoin (BTC), Ethereum (ETH), Solana (SOL), XRP ve BNB. Biri 1 saatte,
  24 saatte ya da 7 günde belirlediğin orandan fazla oynarsa haber verir; aynı anda oynayan coinler tek mesajda toplanır.
- **Piyasa geneli:** Piyasanın toplam değeri sert oynarsa ya da USDT/USDC 1 dolardan saparsa uyarır. `/piyasa` toplam
  değerin değişimini, Bitcoin'in payını, korku-açgözlülük göstergesini ve ilk 100 coin içinde en çok oynayanları gösterir.
- **Acil haberler:** Dünya genelinde on yayını (İngilizce, Almanca, Türkçe, Farsça) ve Binance'in listeleme ve
  listeden çıkarma duyurularını tarar. Hack, iflas, çekimlerin durdurulması, yasak ve listeden çıkarma gibi haberleri
  çeyrek saat içinde gönderir (günde en çok altı).
- **Günlük özet:** Her sabah fiyatlar, piyasanın durumu ve öne çıkan beş haber; önemli olanlar önde.
- **Plan hatırlatmaları:** Düzenli alım günün, alımlarının bekleme süresinin dolduğu gün, yıl başında işlem dökümü.
- **Birikim özeti:** Elle girdiğin alımlardan toplam yatırımı, ortalama maliyeti ve güncel değeri hesaplar.
- **Strateji test masası:** Bir alım-satım kuralının ya da düzenli alım planının geçmiş fiyatlarda ne sonuç verdiğini
  sitede dener; al-tut ile karşılaştırır ve sonucu sade dille anlatır. Ayrıntısı [aşağıda](#strateji-test-masası).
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
| `/piyasa` | Piyasanın geneli ve en çok oynayan coinler |
| `/ozet` | Günlük özet şimdi; `/ozet kapat` sabah özetini durdurur, `/ozet ac` açar |
| `/test` | Strateji test masasının adresini verir |
| `/sor …` | Sade dille açıklama (yapay zekâ anahtarı gerekir; ortak kipte kapalı) |
| `/unut` | Bütün kayıtlarını siler ve bildirimleri durdurur (yalnızca ortak kipte) |
| `/dil de` | Dili değiştirir: `tr`, `de`, `en`, `fa` |
| `/yardim` | Komut listesi |

İngilizce karşılıkları da çalışır: `/status`, `/buy`, `/buys`, `/delete`, `/plan`, `/news`, `/market`, `/brief`, `/test`, `/ask`,
`/forget`, `/lang`, `/help`. Almancaları: `/kauf`, `/kaeufe`, `/loeschen`, `/nachrichten`, `/markt`, `/ueberblick`, `/frage`,
`/vergessen`, `/sprache`, `/hilfe`.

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
tek kullanıcılı kipte bu depoyu açar. Bu deponun canlı sayfası: [https://kripto-asistan.fyajan.com/](https://kripto-asistan.fyajan.com/).

- **Dört dil:** `/` tarayıcının diline göre açılır; `/tr`, `/de`, `/en`, `/fa` doğrudan o dilde. Farsça sağdan sola dizilir.
- **Canlı fiyat şeridi:** İzlenen her coin için botun saatte bir ölçtüğü fiyatı, 24 saatlik ve 7 günlük değişimi gösterir. Sayfa dışarıya istek
  yapmaz; rakamlar botun son ölçümünden okunur ve ölçüm saati altında yazar. Henüz ölçüm yoksa şerit görünmez.
- **Hareket:** Pusula işareti, örnek sohbet, kayan şerit ve kaydırdıkça beliren bölümler yalnızca CSS ile canlanır. Sayfada
  betik, izleme kodu ya da dış kaynak yoktur; «hareketi azalt» tercihi bütün hareketi durdurur.

![Tanıtım sayfası: siyah zemin, altın başlık, «Telegram'da aç» düğmesi, dört özellik kartı, «ne yapmaz» ve «hangi veriyi saklar» listeleri](docs/tanitim.png)

## Strateji test masası

`/tr/test` (ve `/de/test`, `/en/test`, `/fa/test`) adresinde bir deneme masası vardır: bir kural seçersin, geçmiş
fiyatlarda ne olduğunu hesaplar. **Al-sat önerisi değildir; yalnızca geçmiş veride hesap yapar ve geleceği söylemez.**

![Strateji test masası: solda ayarlar (coin, günlük ya da haftalık veri, kural, pencereler), sağda sonuç kutuları, «sade dille» özet ve kuralla al-tut'u yan yana gösteren paranın değeri grafiği](docs/test-masasi.png)

- **Kurallar:** ortalama kesişimi (SMA ya da EMA), RSI, Bollinger bantları, MACD, al-tut ve düzenli alım (ayda ya da
  haftada bir sabit tutar). Bütün pencereler ve eşikler ayarlanır.
- **Para ve masraf:** başlangıç sermayesi, komisyon, fiyat kayması; isteğe bağlı zarar-kes, izleyen zarar-kes ve kâr-al.
- **Sonuç:** son değer, toplam ve yıllık getiri, en büyük düşüş ve süresi, kazanma oranı, Sharpe, Sortino, Calmar,
  Omega, kâr faktörü, işlem listesi, yıl yıl getiriler; her biri al-tut ile yan yana. Altında «sade dille» bir özet:
  ne kazandırdı, en kötü anda ne kadar eridi, masraflar ne götürdü, kaç işlemden çıkıyor bu sonuç.
- **Grafikler:** paranın değeri, tepeden düşüş, fiyat üzerinde alış-satış işaretleri ve gösterge çizgileri. Üzerine
  gelince ya da dokununca o günün değerleri görünür. Hepsi SVG ve CSS'tir; sayfada betik yoktur.
- **Yakın ayarlar:** istenirse komşu ayarlar da denenir ve bir ısı haritasında gösterilir. Dönem ikiye bölünür: ilk
  bölümde en iyi çıkan ayarın ikinci bölümde ne yaptığı yazılır. Amaç «en iyi ayarı» bulmak değil, geçmişe uydurmanın
  ne kadar yanıltıcı olduğunu göstermektir.
- **Bekleme süreleri:** «herhangi bir gün alıp 1 ay, 3 ay, 1 yıl bekleseydin» tablosu (kaç başlangıç artıda bitti,
  ortanca, en kötü, en iyi).
- **Veri:** Kraken'in herkese açık mumları. Günlük veri yaklaşık son iki yılı, haftalık veri coinin Kraken'de
  listelendiği günden bugünü kapsar (Kraken istek başına en çok 720 mum verir). Henüz kapanmamış mum hesaba girmez.
- **Kendi verin:** hisse, endeks ya da başka bir coin için içinde tarih ve kapanış sütunu olan bir CSV yüklenebilir
  (en çok 400 KB, son 3000 satır). Dosya bellekte okunur, hiçbir yere yazılmaz.
- **Adres = ayarlar:** her test kendi adresinde durur (`/tr/test?c=bitcoin&tf=w&s=ma&f=20&l=50`); kaydedilebilir ve
  paylaşılabilir. Yüklenen dosyayla yapılan testin adresi olmaz.

**Hesap nasıl doğrulandı:** Kurallar ve ölçütler, açık kaynaklı [vectorbt](https://github.com/polakowo/vectorbt)
kütüphanesinin varsayılanlarıyla aynı sonucu verecek biçimde yazıldı. `tools/vectorbt-referans.py` vectorbt'i gerçek
Kraken verisiyle çalıştırıp `test/fixtures/vectorbt-referans.json` dosyasını üretir; sınamalar göstergeleri, sinyalleri,
her emri, her işlemi, değer eğrisini ve ölçütleri bu dosyayla karşılaştırır (göreli fark en çok 10⁻⁹). Bu depoda
vectorbt'in kodu yoktur: vectorbt Python ile yazılmıştır ve lisansı (Apache 2.0 + Commons Clause) MIT lisanslı bir
depoya kod aktarmaya uygun değildir; buradaki uygulama bağımsızdır.

Varsayımlar sayfanın altında da yazar: işlem sinyal mumunun kapanışından ve paranın tamamıyla yapılır, açığa satış ve
kaldıraç yoktur, vergi hesaba katılmaz, RSI basit ortalamayla hesaplanır.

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
| `HOUR_THRESHOLD` | `4` | 1 saatte ±% kaç oynarsa uyarsın |
| `MARKET_THRESHOLD` | `6` | Piyasanın toplam değeri 24 saatte ±% kaç oynarsa uyarsın |
| `DEPEG_THRESHOLD` | `1` | USDT/USDC 1 dolardan % kaç saparsa uyarsın |
| `DIGEST_HOUR` | `8` | Günlük özetin yerel saati |
| `MAX_BREAKING_PER_DAY` | `6` | Günde en çok kaç acil haber (0 kapatır) |
| `CRITICAL_KEYWORDS` | bkz. `src/config.js` | Başlıkta geçince haberi acil yapan kelimeler |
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
- **CoinGecko, yanıt vermezse Kraken:** Yalnızca coin adı ve para birimi (fiyat ve piyasa geneli sorgusu).
- **Kraken (test masası):** Geçmiş mumlar için yalnızca coin, para birimi ve mum aralığı. Yanıt yarım saat, üretilen
  sayfa on dakika Cloudflare'in geçici önbelleğinde durur; ziyaretçiye ait hiçbir şey saklanmaz.
- **Yüklenen CSV dosyası:** Yalnızca o isteğin belleğinde okunur; KV'ye, önbelleğe ya da başka bir yere yazılmaz.
- **alternative.me:** Korku-açgözlülük göstergesi için parametresiz bir istek.
- **Haber siteleri ve Binance duyuruları:** Yalnızca besleme ya da duyuru adresine istek.
- **Telegram:** Sana gönderilen mesajlar.
- **Anthropic (yalnızca anahtar girdiysen):** Haber başlıkları, sorduğun soru ve tek satırlık özet (fiyat, alım sayısı,
  toplam yatırım). Anahtar girmezsen hiçbir şey gitmez.

İzleme kodu, analitik ya da üçüncü taraf betik yoktur.

## Nasıl çalışır

Worker'ın iki zamanlayıcısı vardır; ikisi de çeyrek saatte bir çalışır:

- **Fiyat turu** (`2,17,32,47`): fiyatlara ve piyasanın geneline bakar. Eşik aşıldıysa uyarır; aynı yöndeki uyarı saatlik
  pencerede 3, günlükte 24, haftalıkta 72 saat yinelenmez.
- **Haber turu** (`9,24,39,54`): kaynakları beşerli gruplar hâlinde sırayla okur (her kaynağa 45 dakikada bir sıra
  gelir), acil haberleri gönderir, `DIGEST_HOUR` saatinden sonraki ilk turda günlük özeti ve hatırlatmaları yollar.

İki tur ayrıdır, çünkü ücretsiz Cloudflare planı bir çalıştırmada 50 dış istekle sınırlıdır; aynı sebeple bir turda her
kullanıcıya tek mesaj gider. Kaynakların son durumu `GET /health?feeds=1` ile görülür.

Telegram'dan gelen mesajlar `/telegram` adresine düşer ve gizli bir başlıkla doğrulanır.

| Adres | Ne yapar |
| --- | --- |
| `GET /` | Tanıtım sayfası (betiksiz, dış kaynaksız) |
| `GET /{dil}/test` | Strateji test masası; ayarlar adrestedir, kurallı olmayan adres kurallısına yönlenir |
| `POST /{dil}/test` | Yüklenen CSV dosyasıyla test (en çok 400 KB; dosya saklanmaz) |
| `GET /health` | Kurulum durumu; gizli değer içermez |
| `GET /setup` | Telegram webhook'unu bu Worker'a bağlar; botun açıklamasını ve komut menüsünü yazar |
| `POST /telegram` | Telegram webhook'u |

| Dosya | İçeriği |
| --- | --- |
| `src/index.js` | Worker giriş noktası ve adresler |
| `src/app.js` | Zamanlanmış kontrol ve Telegram komutları |
| `src/rules.js` | Fiyat uyarısı kuralları |
| `src/overview.js` | Piyasa geneli: toplam değer, Bitcoin payı, gösterge, sabit coin sapması, en çok oynayanlar |
| `src/plan.js` | Alımlar, ortalama maliyet, bekleme süresi, hatırlatmalar |
| `src/price.js` | Fiyat verisi (CoinGecko, yedek Kraken) |
| `src/news.js` | RSS/Atom okuma ve haber seçimi |
| `src/ai.js` | İsteğe bağlı yapay zekâ özeti |
| `src/telegram.js`, `src/setup.js` | Telegram API, webhook kurulumu, sahiplik |
| `src/profile.js` | Botun Telegram profili: açıklama ve komut menüsü, dört dilde |
| `src/site.js`, `src/shell.js` | Tanıtım sayfası ve sayfaların ortak kabuğu (renkler, pusula işareti) |
| `src/backtest/indicators.js`, `engine.js`, `metrics.js` | Göstergeler, işlem simülasyonu, sonuç ölçütleri |
| `src/backtest/strategies.js`, `run.js` | Ayarların okunması ve sınırlanması, kurallar, test koşusu, parametre taraması |
| `src/backtest/data.js` | Kraken mumları, önbellek, CSV okuma |
| `src/backtest/page.js`, `chart.js`, `format.js`, `route.js` | Sayfa, SVG grafikler, sayı biçimleri, istekler |
| `src/backtest/lang/` | Test masasının metinleri, dört dilde |
| `src/i18n.js`, `src/config.js`, `src/state.js`, `src/time.js` | Metinler, ayarlar, KV, tarih yardımcıları |

## Geliştirme

```sh
npm test                      # ağ gerektirmez
npx wrangler deploy --dry-run # paket kontrolü
npm run dev                   # yerelde; zamanlanmış işi denemek için: curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"
```

Test masasının referans değerlerini yeniden üretmek için (isteğe bağlı; Python ve `pip install vectorbt` gerekir):
`python tools/vectorbt-referans.py günlük.json haftalık.json test/fixtures/vectorbt-referans.json` — girdiler Kraken'in
`OHLC` yanıtlarıdır (`interval=1440` ve `interval=10080`).

README'nin başındaki hareketli görseller (`docs/readme/*.svg`) `node tools/readme/uret.mjs` ile üretilir
(Python, `pip install fonttools brotli`). Betik yok, dış kaynak yok; yazı tipleri (Instrument Serif, Geist, Geist Mono;
SIL OFL 1.1, lisansları `tools/readme/fonts/` altında) her görsele yalnızca kullandığı harflere indirgenerek gömülür.
Öbür README görselleri `docs/kaynak/` altındaki HTML dosyalarının ekran görüntüleridir; örnek mesajlar botun kendi
metinlerinden üretilir. `docs/kapak.png` deponun paylaşım görseli (Settings → Social preview) için hazırdır. `docs/test-masasi.png` ise test masasının kendi sayfasıdır (Kraken'in haftalık BTC/EUR mumlarıyla,
`/tr/test?c=bitcoin&tf=w&s=ma&f=10&l=30`, 1280 piksel genişlikte).

Yeni dil eklemek için `src/i18n.js` (bot) ve `src/site.js` (tanıtım sayfası) içine birer blok, `src/backtest/lang/` altına bir dosya eklemek yeter. Katkılarda tek kural: araç al-sat yönlendirmesi yapmaz.

---

## English

**Live site: [https://kripto-asistan.fyajan.com/](https://kripto-asistan.fyajan.com/)** · **Try it:** [@fy_kripto_asistan_bot](https://t.me/fy_kripto_asistan_bot) · [strategy test desk](https://kripto-asistan.fyajan.com/en/test)

A small Telegram watchdog for people who save in Bitcoin. It watches the price, news headlines and your own plan, and
tells you when something matters. **It never gives buy/sell signals or price predictions.**

- **Price alerts** for five large coins (BTC, ETH, SOL, XRP, BNB) when one moves more than your threshold in 1 hour,
  24 hours or 7 days (grouped into one message). Log a purchase in another coin with `/buy 50 eth`.
- **Market-wide alerts** when total market value swings or USDT/USDC drifts from 1 dollar; `/market` shows total value,
  Bitcoin's share, the fear and greed index and the biggest movers in the top 100.
- **News:** ten publications in four languages plus Binance listing and delisting announcements, checked every
  fifteen minutes. Urgent items (hacks, insolvencies, halted withdrawals, bans, delistings) go out at once, at most six
  a day; everything else comes in a morning brief with prices and the state of the market (`/brief off` stops it).
- **Plan reminders:** your regular purchase day, the day a purchase completes its holding period, a yearly statement nudge.
- **Savings summary** from purchases you log by hand: invested, average cost, current value.
- **Strategy test desk** on the site (`/en/test`): try a moving-average crossover, RSI, Bollinger or MACD rule, or a
  regular savings plan, on past prices; compare it with buy-and-hold and read the result in plain language. Set capital,
  fee, slippage, stop-loss and take-profit; see equity, drawdown and trade charts, a full metric table, a heatmap of
  neighbouring settings with an out-of-sample check, and a table of every possible holding period. Data comes from
  Kraken's public candles (daily: about two years; weekly: since listing) or from a CSV file you upload (read in memory,
  never stored). The page has no scripts. It describes the past only and never suggests a trade. The numbers are checked
  against [vectorbt](https://github.com/polakowo/vectorbt) output on real data; the implementation here is independent
  and contains no vectorbt code.
- **Optional AI explanations** if you add an Anthropic API key. Everything else works for free without it.

It does not connect to any exchange and never asks for passwords, API keys or seed phrases. The holding period is only a
counter you configure; it is not tax advice, and rules differ by country and change.

Commands: `/status`, `/buy 50`, `/buy 50 2026-12-01 [price]`, `/buys`, `/delete 2`, `/plan 3`, `/news`, `/market`, `/brief`,
`/test`, `/ask …`, `/help`;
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
