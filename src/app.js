// Uygulama mantığı: zamanlanmış kontrol ve Telegram komutları. Ağ ve saat dışarıdan verilir (test edilebilsin diye).

import { readConfig, symbolOf, coinFromArg } from './config.js';
import { localParts, isDate } from './time.js';
import * as state from './state.js';
import { fetchMarket, fetchMarkets, fetchPriceOn } from './price.js';
import { priceAlerts } from './rules.js';
import { addPurchase, removePurchase, summarize, withHolding, reminders } from './plan.js';
import { fetchNews, selectNews } from './news.js';
import { strings, formatters, esc, LANGS, pickLang } from './i18n.js';
import { send, parseCommand, parseAmount } from './telegram.js';
import * as ai from './ai.js';
import { ownerChat, claimOwner } from './setup.js';

// Telegram'dan verilen ayar, wrangler.toml'daki varsayılanın önüne geçer.
// scope: ortak kipte kullanıcının sohbet numarası (ayarlar kişiye özeldir); tek kullanıcılı kipte null.
async function loadConfig(env, scope = null) {
  const cfg = readConfig(env);
  if (!env.STATE) return cfg;
  const settings = await state.loadSettings(env.STATE, scope);
  if (settings.savingsPlanDay === 0) cfg.savingsPlanDay = null;
  else if (Number.isInteger(settings.savingsPlanDay)) cfg.savingsPlanDay = settings.savingsPlanDay;
  // Dil kişiye özeldir: /dil ile seçilen ya da ilk mesajda Telegram'ın bildirdiği dil.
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

// ---- Zamanlanmış kontrol (saatte bir) ----
export async function runScheduled(env, deps = {}) {
  const fetcher = deps.fetch || fetch;
  const now = deps.now ?? Date.now();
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
  const sent = [];
  const tell = async (id, text) => { if (await send(env, id, text, fetcher).catch(() => false)) sent.push(text); };
  // Herkese kendi dilinde yazılır. Kişinin ayarı yalnızca ona mesaj gidecekse okunur ve tur boyunca saklanır.
  const views = new Map();
  const viewOf = async (id) => {
    if (!views.has(id)) {
      const own = cfg.publicMode ? await loadConfig(env, id) : cfg;
      views.set(id, { cfg: own, t: strings(own.lang), f: formatters(own) });
    }
    return views.get(id);
  };
  const say = async (build) => { for (const id of recipients) await tell(id, build(await viewOf(id))); };

  // 1) Fiyat uyarıları: izlenen her coin ayrı değerlendirilir, hepsi tek mesajda toplanır.
  const markets = await fetchMarkets(env, cfg, fetcher).catch(() => ({}));
  const market = markets[cfg.coin] ?? null;
  if (Object.keys(markets).length) {
    await state.saveMarket(env.STATE, { coins: markets, at: now });
    const before = await state.loadCooldowns(env.STATE);
    const after = { ...before };
    const hits = [];
    for (const coin of cfg.coins) {
      if (!markets[coin]) continue;
      const { alerts, cooldowns } = priceAlerts(markets[coin], cfg, before[coin] || {}, now);
      if (alerts.length) { hits.push({ coin, alerts }); after[coin] = cooldowns; }
    }
    if (hits.length) {
      await say(({ t, f }) => {
        const blocks = hits.map(({ coin, alerts }) => {
          const lines = alerts.map((a) => (a.direction === 'up' ? t.alertUp : t.alertDown)(t.window[a.window], f.abs(a.change)));
          return `<b>${symbolOf(coin)}</b> ${f.money(markets[coin].price)}\n${lines.join('\n')}`;
        });
        return `${blocks.join('\n\n')}\n\n${t.alertNote}`;
      });
      await state.saveCooldowns(env.STATE, after);
    }
  }

  // 2) Günde bir kez: hatırlatmalar ve haberler
  const meta = await state.loadMeta(env.STATE);
  if (local.hour >= cfg.digestHour && meta.lastDaily !== local.date) {
    await state.saveMeta(env.STATE, { ...meta, lastDaily: local.date });
    // Hatırlatmalar kişiseldir: herkesin kendi alımları ve kendi plan günü.
    let purchases = [];
    for (const id of recipients) {
      const own = await state.loadPurchases(env.STATE, scopeOf(id));
      const { cfg: ownCfg, t, f } = await viewOf(id);
      if (!cfg.publicMode) purchases = own;
      const notes = reminders(own, ownCfg, local).map((r) => {
        const text = t[r.key];
        return typeof text === 'function' ? text(buyView(r.p, f)) : text;
      });
      if (notes.length) {
        const holdTouched = notes.some((n) => n.startsWith('✅') || n.startsWith('⏳'));
        await tell(id, notes.join('\n\n') + (holdTouched ? `\n\n${t.holdNote}` : ''));
      }
    }

    const items = await fetchNews(cfg, fetcher);
    const seen = await state.loadSeen(env.STATE);
    const firstRun = seen.length === 0;
    const picked = selectNews(items, seen, cfg, now);
    const weekly = cfg.weeklyDigestDay !== 0 && local.weekday === cfg.weeklyDigestDay;
    const chosen = weekly ? picked.top : picked.watched;
    // İlk çalıştırmada birikmiş haberler gönderilmez; yalnızca «görüldü» diye işaretlenir.
    if (chosen.length && !firstRun) {
      // Özet tek kez üretilir (kurulumun diliyle); başlıklar ve notlar herkese kendi dilinde gider.
      let summary = null;
      if (cfg.hasAi) summary = await ai.summarizeNews(env, cfg, chosen, contextLine(cfg, formatters(cfg), market, summarize(purchases, market?.price)));
      await say(({ t }) => `${weekly ? t.newsWeekly : t.newsWatched}\n${newsLines(chosen)}${summary ? `\n\n${esc(summary)}` : ''}\n\n<i>${t.newsNote} ${t.disclaimer}</i>`);
    }
    await state.saveSeen(env.STATE, [...seen, ...picked.all.map((it) => it.id)]);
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
      const rows = cfg.coins.filter((c) => markets[c]).map((c) => t.priceRow({ sym: symbolOf(c), price: f.money(markets[c].price), d: f.pct(markets[c].change24h), w: f.pct(markets[c].change7d) }));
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
      const items = await fetchNews(cfg, fetcher);
      const picked = selectNews(items, [], cfg, now, { maxAgeDays: 3 });
      if (!picked.top.length) return reply(t.newsNone);
      return reply(`${t.newsNow}\n${newsLines(picked.top)}\n\n<i>${t.newsNote}</i>`);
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
