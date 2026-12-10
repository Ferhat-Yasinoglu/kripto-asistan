// Uygulama mantığı: zamanlanmış kontrol ve Telegram komutları. Ağ ve saat dışarıdan verilir (test edilebilsin diye).

import { readConfig, symbolOf, coinFromArg } from './config.js';
import { localParts, isDate } from './time.js';
import * as state from './state.js';
import { fetchMarket, fetchMarkets, fetchPriceOn } from './price.js';
import { priceAlerts } from './rules.js';
import { addPurchase, removePurchase, summarize, withHolding, reminders } from './plan.js';
import { fetchFeeds, feedGroup, selectNews } from './news.js';
import { fetchOverview, fetchMovers, overviewAlerts, moodKey } from './overview.js';
import { strings, formatters, esc, LANGS, pickLang } from './i18n.js';
import { send, parseCommand, parseAmount } from './telegram.js';
import * as ai from './ai.js';
import { ownerChat, claimOwner } from './setup.js';
import { deskText } from './backtest/lang/index.js';

// Telegram'dan verilen ayar, wrangler.toml'daki varsayılanın önüne geçer.
// scope: ortak kipte kullanıcının sohbet numarası (ayarlar kişiye özeldir); tek kullanıcılı kipte null.
async function loadConfig(env, scope = null) {
  const cfg = readConfig(env);
  if (!env.STATE) return cfg;
  const settings = await state.loadSettings(env.STATE, scope);
  if (settings.savingsPlanDay === 0) cfg.savingsPlanDay = null;
  else if (Number.isInteger(settings.savingsPlanDay)) cfg.savingsPlanDay = settings.savingsPlanDay;
  // Dil kişiye özeldir: /dil ile seçilen ya da ilk mesajda Telegram'ın bildirdiği dil.
  cfg.brief = settings.brief !== false;
  cfg.langChosen = LANGS.includes(settings.lang);
  if (cfg.langChosen) cfg.lang = settings.lang;
  return cfg;
}

function contextLine(cfg, f, market, summary) {
  const parts = [`${cfg.coin}: ${market ? f.money(market.price) : '?'}`];
  if (market) parts.push(`24h ${f.pct(market.change24h)}`, `7d ${f.pct(market.change7d)}`);
  if (summary?.count) parts.push(`purchases ${summary.count}`, `invested ${f.money(summary.invested)}`);
  parts.push(`holding period years ${cfg.holdingYears}`);
  return parts.join(' | ');
}

const newsLines = (items) => items.map((it) => `• <a href="${esc(it.link)}">${esc(it.title)}</a> <i>${esc(it.source)}</i>`).join('\n');

function buyView(p, f) {
  return { index: p.index, date: p.date, amount: f.money(p.amount), qty: f.qty(p.qty, p.coin), free: p.freeFrom, daysLeft: p.daysLeft };
}

// Eski kayıtlarda coin alanı yoktur; onlar ana coine aittir.
const coinOf = (p, cfg) => p.coin || cfg.coin;

// Coin başına birikim satırları ve (birden çok coin varsa) toplam.
function savingsText(purchases, markets, cfg, t, f) {
  const lines = [t.savingsTitle(purchases.length)];
  let invested = 0;
  let value = 0;
  let complete = true;
  let held = 0;
  for (const coin of [...new Set([...cfg.coins, ...purchases.map((p) => coinOf(p, cfg))])]) {
    const own = purchases.filter((p) => coinOf(p, cfg) === coin);
    if (!own.length) continue;
    held += 1;
    const sum = summarize(own, markets[coin]?.price);
    invested += sum.invested;
    if (sum.value == null) complete = false; else value += sum.value;
    lines.push(t.holdingRow({ sym: symbolOf(coin), qty: f.qty(sum.qty, coin), invested: f.money(sum.invested), avg: f.money(sum.avgPrice), value: f.money(sum.value), pnl: f.pct(sum.pnlPct) }));
  }
  if (held > 1 && complete) lines.push(t.totalRow({ invested: f.money(invested), value: f.money(value), pnl: f.pct(invested > 0 ? ((value - invested) / invested) * 100 : null) }));
  return lines.join('\n');
}

// Coin fiyat satırları (özet, /durum).
function priceRows(markets, cfg, t, f) {
  return cfg.coins.filter((c) => markets?.[c]).map((c) => t.priceRow({ sym: symbolOf(c), price: f.money(markets[c].price), d: f.pct(markets[c].change24h), w: f.pct(markets[c].change7d) }));
}

// Piyasa geneli satırı; kaynağı yanıt vermeyen parça yazılmaz, hiçbiri yoksa boş döner.
function overviewLine(overview, t, f) {
  if (!overview) return '';
  const parts = [];
  if (Number.isFinite(overview.capChange24h)) parts.push(t.capPart(f.pct(overview.capChange24h)));
  if (Number.isFinite(overview.btcDominance)) parts.push(t.domPart(f.pct(overview.btcDominance).replace(/^[+−]/, '')));
  if (Number.isFinite(overview.mood)) parts.push(t.moodPart(overview.mood, t.mood[moodKey(overview.mood)]));
  return parts.length ? `${t.overviewTitle}: ${parts.join(' · ')}` : '';
}

const STABLE_SYMBOLS = { tether: 'USDT', 'usd-coin': 'USDC' };
const QUARTER = 15 * 60 * 1000;
const BREAKING_MAX_AGE = 6 * 3600 * 1000;

// ---- Zamanlanmış kontrol (çeyrek saatte bir) ----
// kind: 'market' (fiyat ve piyasa uyarıları) · 'news' (acil haberler, günlük özet, hatırlatmalar) · yoksa ikisi.
// İki iş ayrı zamanlayıcılarda koşar, çünkü ücretsiz Cloudflare planı bir çalıştırmada 50 dış istekle
// sınırlıdır. Aynı sebeple bir çalıştırmada her kullanıcıya en çok BİR mesaj gider: bölümler birleştirilir.
export async function runScheduled(env, deps = {}) {
  const fetcher = deps.fetch || fetch;
  const now = deps.now ?? Date.now();
  const doMarket = !deps.kind || deps.kind === 'market';
  const doNews = !deps.kind || deps.kind === 'news';
  const cfg = await loadConfig(env);
  if (!cfg.hasTelegram || !env.STATE) return { skipped: 'telegram' };
  // Alıcılar: ortak kipte kayıtlı herkes, tek kullanıcılı kipte yalnızca botun sahibi.
  let recipients;
  if (cfg.publicMode) {
    recipients = await state.loadUsers(env.STATE);
    if (!recipients.length) return { skipped: 'no_users' };
  } else {
    const owner = await ownerChat(env);
    if (!owner) return { skipped: 'telegram' };
    recipients = [owner];
  }
  const scopeOf = (id) => (cfg.publicMode ? id : null);
  const local = localParts(new Date(now), cfg.timezone);
  // Herkese kendi dilinde yazılır. Kişinin ayarı yalnızca ona mesaj gidecekse okunur ve tur boyunca saklanır.
  const views = new Map();
  const viewOf = async (id) => {
    if (!views.has(id)) {
      const own = cfg.publicMode ? await loadConfig(env, id) : cfg;
      views.set(id, { cfg: own, t: strings(own.lang), f: formatters(own) });
    }
    return views.get(id);
  };
  const outbox = new Map();
  const add = (id, text) => { if (text) outbox.set(id, [...(outbox.get(id) || []), text]); };
  const addAll = async (build) => { for (const id of recipients) add(id, build(await viewOf(id))); };

  let snapshot = await state.loadMarket(env.STATE);

  // 1) Fiyat ve piyasa uyarıları
  if (doMarket) {
    const [markets, overview] = await Promise.all([
      fetchMarkets(env, cfg, fetcher).catch(() => ({})),
      fetchOverview(env, cfg, fetcher).catch(() => null),
    ]);
    if (Object.keys(markets).length) {
      snapshot = { coins: markets, overview, at: now };
      await state.saveMarket(env.STATE, snapshot);
    }
    const before = await state.loadCooldowns(env.STATE);
    let after = { ...before };
    const hits = [];
    for (const coin of cfg.coins) {
      if (!markets[coin]) continue;
      const { alerts, cooldowns } = priceAlerts(markets[coin], cfg, before[coin] || {}, now);
      if (alerts.length) { hits.push({ coin, alerts }); after[coin] = cooldowns; }
    }
    const wide = overviewAlerts(overview, cfg, after, now);
    after = wide.cooldowns;
    if (hits.length || wide.alerts.length) {
      await addAll(({ t, f }) => {
        const blocks = wide.alerts.map((a) => (a.type === 'market'
          ? (a.direction === 'up' ? t.marketUp : t.marketDown)(f.abs(a.change))
          : t.depeg(STABLE_SYMBOLS[a.coin] || a.coin.toUpperCase(), a.price.toFixed(3))));
        for (const { coin, alerts } of hits) {
          const lines = alerts.map((a) => (a.direction === 'up' ? t.alertUp : t.alertDown)(t.window[a.window], f.abs(a.change)));
          blocks.push(`<b>${symbolOf(coin)}</b> ${f.money(markets[coin].price)}\n${lines.join('\n')}`);
        }
        return `${blocks.join('\n\n')}\n\n${t.alertNote}`;
      });
      await state.saveCooldowns(env.STATE, after);
    }
  }

  // 2) Haberler: kaynaklar gruplar hâlinde sırayla okunur; acil olanlar hemen, kalanı günlük özette.
  if (doNews) {
    const meta = await state.loadMeta(env.STATE);
    const seen = await state.loadSeen(env.STATE);
    const firstRun = seen.length === 0;
    const group = feedGroup(cfg.feeds, Math.floor(now / QUARTER));
    const { items, report } = await fetchFeeds(group, fetcher);
    const picked = selectNews(items, seen, cfg, now, { maxAgeDays: 3, limit: 50 });
    let pool = await state.loadPool(env.STATE);
    if (picked.all.length) {
      pool = [...pool, ...picked.all.map(({ id, title, link, source, at, level }) => ({ id, title, link, source, at: at ?? now, level }))].slice(-120);
      await state.savePool(env.STATE, pool);
      await state.saveSeen(env.STATE, [...seen, ...picked.all.map((it) => it.id)]);
    }
    const feedReport = await state.loadFeedReport(env.STATE);
    for (const r of report) feedReport[r.feed] = { ok: r.ok, count: r.count, at: now };
    await state.saveFeedReport(env.STATE, Object.fromEntries(Object.entries(feedReport).filter(([feed]) => cfg.feeds.includes(feed))));

    // Acil haberler: yalnızca son altı saatte yayımlananlar; günlük sayısı sınırlıdır.
    // İlk çalıştırmada birikmiş haberler gönderilmez, yalnızca «görüldü» diye işaretlenir.
    const today = meta.breaking?.date === local.date ? meta.breaking.count : 0;
    const room = Math.max(0, cfg.maxBreakingPerDay - today);
    const breaking = firstRun ? [] : picked.all.filter((it) => it.level === 2 && now - (it.at ?? now) <= BREAKING_MAX_AGE).slice(0, Math.min(3, room));
    let nextMeta = meta;
    if (breaking.length) nextMeta = { ...nextMeta, breaking: { date: local.date, count: today + breaking.length } };

    const daily = local.hour >= cfg.digestHour && meta.lastDaily !== local.date;
    if (daily) {
      nextMeta = { ...nextMeta, lastDaily: local.date, lastBriefAt: now };
      // Özetin haberleri: son özetten beri havuza girenler (en çok son 36 saat), önemliler önde.
      const since = Math.max(meta.lastBriefAt || 0, now - 36 * 3600 * 1000);
      const headlines = firstRun ? [] : pool.filter((it) => (it.at ?? 0) > since).sort((a, b) => b.level - a.level || (b.at ?? 0) - (a.at ?? 0)).slice(0, 5);
      let summary = null;
      if (cfg.hasAi && !cfg.publicMode && headlines.length) {
        const own = await state.loadPurchases(env.STATE, null);
        summary = await ai.summarizeNews(env, cfg, headlines, contextLine(cfg, formatters(cfg), snapshot?.coins?.[cfg.coin] ?? null, summarize(own, null)));
      }
      for (const id of recipients) {
        const { cfg: ownCfg, t, f } = await viewOf(id);
        // Hatırlatmalar kişiseldir: herkesin kendi alımları ve kendi plan günü. Özet kapalı olsa da gider.
        const own = await state.loadPurchases(env.STATE, scopeOf(id));
        const notes = reminders(own, ownCfg, local).map((r) => {
          const text = t[r.key];
          return typeof text === 'function' ? text(buyView(r.p, f)) : text;
        });
        const holdTouched = notes.some((n) => n.startsWith('✅') || n.startsWith('⏳'));
        const noteText = notes.length ? notes.join('\n\n') + (holdTouched ? `\n\n${t.holdNote}` : '') : '';
        if (ownCfg.brief) {
          const rows = priceRows(snapshot?.coins, cfg, t, f);
          const parts = [t.briefTitle(local.date)];
          if (rows.length) parts.push(rows.join('\n'));
          const line = overviewLine(snapshot?.overview, t, f);
          if (line) parts.push(line);
          if (headlines.length) parts.push(`${t.briefNews}\n${newsLines(headlines)}${summary ? `\n\n${esc(summary)}` : ''}`);
          // Fiyat da haber de yoksa boş bir özet gönderilmez.
          if (parts.length > 1) add(id, `${parts.join('\n\n')}${noteText ? `\n\n${noteText}` : ''}\n\n<i>${t.newsNote} ${t.disclaimer}</i>`);
          else add(id, noteText);
        } else {
          add(id, noteText);
        }
      }
    }
    if (breaking.length) await addAll(({ t }) => `${t.breakingTitle}\n${newsLines(breaking)}\n\n<i>${t.newsNote}</i>`);
    if (nextMeta !== meta) await state.saveMeta(env.STATE, nextMeta);
  }

  // Bir çalıştırmada kişi başına tek mesaj.
  const sent = [];
  for (const [id, parts] of outbox) {
    const text = parts.join('\n\n———\n\n');
    if (await send(env, id, text, fetcher).catch(() => false)) sent.push(text);
  }
  return { sent };
}

// ---- Telegram komutları ----
export async function handleMessage(env, message, deps = {}) {
  const fetcher = deps.fetch || fetch;
  const now = deps.now ?? Date.now();
  const chatId = String(message?.chat?.id ?? '');
  if (!chatId) return null;
  const publicMode = readConfig(env).publicMode && Boolean(env.STATE);
  const isPrivate = !message.chat.type || message.chat.type === 'private';
  // Ortak kip: yalnızca birebir sohbetler; her kullanıcının kaydı kendi sohbet numarası altında tutulur.
  if (publicMode && (!isPrivate || !/^\d{1,20}$/.test(chatId))) return null;
  const scope = publicMode ? chatId : null;
  const cfg = await loadConfig(env, scope);
  // Ortak kipte dil seçilmemişse Telegram'ın bildirdiği dil kullanılır ve ilk yetkili mesajda saklanır.
  const detected = publicMode && !cfg.langChosen ? pickLang(message.from?.language_code) : null;
  if (detected) cfg.lang = detected;
  let t = strings(cfg.lang);
  const f = formatters(cfg);
  const reply = (text) => send(env, chatId, text, fetcher).then(() => text);

  const cmd = parseCommand(message.text);
  if (!cmd) return null;

  // Kurulum: botun sahibi, ilk /start yazan sohbettir. Sahip belli olduktan sonra başka sohbetlere hiç yanıt verilmez.
  if (publicMode) {
    const users = await state.loadUsers(env.STATE);
    if (!users.includes(chatId) && cmd.name !== 'forget') {
      if (users.length >= cfg.maxUsers) return reply(t.full);
      await state.saveUsers(env.STATE, [...users, chatId]);
      if (!cmd.isStart) await send(env, chatId, t.welcome, fetcher);
    }
    if (detected && cmd.name !== 'forget' && cmd.name !== 'lang') {
      await state.saveSettings(env.STATE, { ...(await state.loadSettings(env.STATE, scope)), lang: detected }, scope);
    }
    if (cmd.isStart) return reply(`${t.welcome}\n\n${t.help}\n${t.forgetHelp}\n\n<i>${t.disclaimer}</i>`);
  } else {
    const owner = await ownerChat(env);
    if (!owner) {
      if (!cmd.isStart || !isPrivate || !env.STATE || !(await claimOwner(env, chatId))) return null;
      return reply(`${t.claimed}\n\n${t.help}\n\n<i>${t.disclaimer}</i>`);
    }
    if (chatId !== owner) return null;
  }

  const local = localParts(new Date(now), cfg.timezone);

  switch (cmd.name) {
    case 'help':
      return reply(`${t.help}${publicMode ? `\n${t.forgetHelp}` : ''}\n\n<i>${t.disclaimer}</i>`);

    case 'status': {
      const markets = await fetchMarkets(env, cfg, fetcher).catch(() => ({}));
      const rows = priceRows(markets, cfg, t, f);
      if (!rows.length) return reply(t.priceUnavailable);
      const purchases = await state.loadPurchases(env.STATE, scope);
      const savings = purchases.length ? savingsText(purchases, markets, cfg, t, f) : t.noPurchases;
      return reply(`${rows.join('\n')}\n\n${savings}\n\n<i>${t.disclaimer}</i>`);
    }

    case 'buy': {
      // Coin adı (btc, eth, …) argümanların herhangi bir yerinde olabilir; yazılmazsa ana coin.
      const words = cmd.args.filter((x) => /^[a-z][a-z0-9-]*$/i.test(x));
      if (words.length > 1) return reply(t.buyUsage);
      const coin = words.length ? coinFromArg(words[0], cfg.coins) : cfg.coin;
      if (!coin) return reply(t.coinUnknown(cfg.coins.map((c) => symbolOf(c).toLowerCase()).join(', ')));
      const args = cmd.args.filter((x) => !words.includes(x));
      const amount = parseAmount(args[0]);
      const date = args[1] ?? local.date;
      if (amount == null || !isDate(date) || (args[2] != null && parseAmount(args[2]) == null)) return reply(t.buyUsage);
      if (date > local.date) return reply(t.buyFuture);
      let price = parseAmount(args[2]);
      if (price == null) {
        price = date === local.date
          ? (await fetchMarket(env, cfg, fetcher, coin).catch(() => null))?.price ?? null
          : await fetchPriceOn(env, cfg, date, fetcher, coin).catch(() => null);
      }
      if (price == null) return reply(t.buyNoPrice);
      const list = addPurchase(await state.loadPurchases(env.STATE, scope), { date, amount, price, coin });
      await state.savePurchases(env.STATE, list, scope);
      const saved = withHolding(list, cfg.holdingYears, local.date).find((p) => p.date === date && p.amount === amount && p.price === price && p.coin === coin);
      return reply(t.buySaved(buyView(saved, f)) + (saved.freeFrom ? `\n<i>${t.holdNote}</i>` : ''));
    }

    case 'buys': {
      const list = withHolding(await state.loadPurchases(env.STATE, scope), cfg.holdingYears, local.date);
      if (!list.length) return reply(t.noPurchases);
      const rows = list.map((p) => t.buyRow(buyView(p, f))).join('\n');
      return reply(rows + (cfg.holdingYears ? `\n\n<i>${t.holdNote}</i>` : ''));
    }

    case 'delete': {
      const next = removePurchase(await state.loadPurchases(env.STATE, scope), Number(cmd.args[0]));
      if (!next) return reply(t.deleteUsage);
      await state.savePurchases(env.STATE, next, scope);
      return reply(t.deleted);
    }

    case 'news': {
      // Zamanlayıcının biriktirdiği havuzdan okunur; havuz boşsa (yeni kurulum) ilk kaynak grubu canlı okunur.
      let pool = await state.loadPool(env.STATE);
      if (!pool.length) pool = selectNews((await fetchFeeds(feedGroup(cfg.feeds, 0), fetcher)).items, [], cfg, now, { maxAgeDays: 3, limit: 50 }).all;
      const latest = pool.filter((it) => now - (it.at ?? now) <= 3 * 86400000).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, 8);
      if (!latest.length) return reply(t.newsNone);
      return reply(`${t.newsNow}\n${newsLines(latest)}\n\n<i>${t.newsNote}</i>`);
    }

    case 'market': {
      const [snapshot, overview, movers] = await Promise.all([
        state.loadMarket(env.STATE),
        fetchOverview(env, cfg, fetcher).catch(() => null),
        fetchMovers(env, cfg, fetcher).catch(() => null),
      ]);
      const parts = [];
      // Canlı yanıt gelmeyen parça için son ölçümdeki değer kullanılır.
      const saved = snapshot?.overview || {};
      const pick = (k) => (Number.isFinite(overview?.[k]) ? overview[k] : saved[k]);
      const line = overviewLine({ capChange24h: pick('capChange24h'), btcDominance: pick('btcDominance'), mood: pick('mood') }, t, f);
      if (line) parts.push(line);
      const rows = priceRows(snapshot?.coins, cfg, t, f);
      if (rows.length) parts.push(rows.join('\n'));
      const list = (title, items) => (items?.length ? `<b>${title}</b>\n${items.map((m) => `${esc(m.sym)} ${f.pct(m.change)}`).join(' · ')}` : '');
      for (const block of [list(t.moversUp, movers?.up), list(t.moversDown, movers?.down)]) if (block) parts.push(block);
      if (!parts.length) return reply(t.marketUnavailable);
      return reply(`${parts.join('\n\n')}\n\n<i>${t.disclaimer}</i>`);
    }

    case 'brief': {
      const arg = (cmd.args[0] || '').toLowerCase();
      const settings = await state.loadSettings(env.STATE, scope);
      if (['kapat', 'off', 'aus', '0'].includes(arg)) {
        await state.saveSettings(env.STATE, { ...settings, brief: false }, scope);
        return reply(t.briefOff);
      }
      if (['ac', 'aç', 'on', 'an', '1'].includes(arg)) {
        await state.saveSettings(env.STATE, { ...settings, brief: true }, scope);
        return reply(t.briefOn);
      }
      // Argümansız: özetin şimdiki hâli (saklanan son ölçümden; dışarıya istek yapmaz).
      const snapshot = await state.loadMarket(env.STATE);
      const pool = await state.loadPool(env.STATE);
      const headlines = pool.filter((it) => now - (it.at ?? now) <= 36 * 3600 * 1000).sort((a, b) => b.level - a.level || (b.at ?? 0) - (a.at ?? 0)).slice(0, 5);
      const parts = [t.briefTitle(local.date)];
      const rows = priceRows(snapshot?.coins, cfg, t, f);
      if (rows.length) parts.push(rows.join('\n'));
      const line = overviewLine(snapshot?.overview, t, f);
      if (line) parts.push(line);
      if (headlines.length) parts.push(`${t.briefNews}\n${newsLines(headlines)}`);
      if (parts.length === 1) return reply(t.marketUnavailable);
      return reply(`${parts.join('\n\n')}\n\n${cfg.brief ? t.briefOn : t.briefOff}\n\n<i>${t.disclaimer}</i>`);
    }

    case 'plan': {
      const arg = (cmd.args[0] || '').toLowerCase();
      if (!arg) return reply(cfg.savingsPlanDay ? t.planSet(cfg.savingsPlanDay) : t.planOff);
      const settings = await state.loadSettings(env.STATE, scope);
      if (['kapat', 'off', 'aus', '0'].includes(arg)) {
        await state.saveSettings(env.STATE, { ...settings, savingsPlanDay: 0 }, scope);
        return reply(t.planOff);
      }
      const day = /^\d{1,2}$/.test(arg) ? Number(arg) : 0;
      if (day < 1 || day > 28) return reply(t.planUsage);
      await state.saveSettings(env.STATE, { ...settings, savingsPlanDay: day }, scope);
      return reply(t.planSet(day));
    }

    case 'lang': {
      const want = pickLang(cmd.args[0]);
      if (!want) return reply(t.langUsage);
      await state.saveSettings(env.STATE, { ...(await state.loadSettings(env.STATE, scope)), lang: want }, scope);
      t = strings(want);
      return reply(`${t.langSet}\n\n${t.help}${publicMode ? `\n${t.forgetHelp}` : ''}`);
    }

    case 'test': {
      // Strateji test masası bir web sayfasıdır; bot yalnızca kullanıcının dilindeki adresi verir.
      if (!deps.origin) return reply(t.unknown);
      return reply(deskText(cfg.lang).botTest({ url: `${deps.origin}/${cfg.lang}/test` }));
    }

    case 'forget': {
      // Yalnızca ortak kipte: kullanıcının bütün kayıtlarını siler ve bildirim listesinden çıkarır.
      if (!publicMode) return reply(t.unknown);
      await state.forget(env.STATE, scope);
      await state.saveUsers(env.STATE, (await state.loadUsers(env.STATE)).filter((id) => id !== chatId));
      return reply(t.forgotten);
    }

    case 'ask': {
      // Ortak botta kapalı: yanıtların masrafı işletene yazılır ve kişiye özel tavsiye gibi okunabilir.
      if (publicMode) return reply(t.askPublicOff);
      if (!cmd.rest) return reply(t.askUsage);
      if (!cfg.hasAi) return reply(t.aiOff);
      const market = await fetchMarket(env, cfg, fetcher).catch(() => null);
      const purchases = await state.loadPurchases(env.STATE, scope);
      const text = await ai.answer(env, cfg, cmd.rest, contextLine(cfg, f, market, summarize(purchases, market?.price)));
      return reply(text ? `${esc(text)}\n\n<i>${t.disclaimer}</i>` : t.aiFailed);
    }

    default:
      return reply(t.unknown);
  }
}
