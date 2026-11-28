// Uygulama mantığı: zamanlanmış kontrol ve Telegram komutları. Ağ ve saat dışarıdan verilir (test edilebilsin diye).

import { readConfig } from './config.js';
import { localParts, isDate } from './time.js';
import * as state from './state.js';
import { fetchMarket, fetchPriceOn } from './price.js';
import { priceAlerts } from './rules.js';
import { addPurchase, removePurchase, summarize, withHolding, reminders } from './plan.js';
import { fetchNews, selectNews } from './news.js';
import { strings, formatters, esc } from './i18n.js';
import { send, parseCommand, parseAmount } from './telegram.js';
import * as ai from './ai.js';
import { ownerChat, claimOwner } from './setup.js';

// Telegram'dan verilen ayar, wrangler.toml'daki varsayılanın önüne geçer.
async function loadConfig(env) {
  const cfg = readConfig(env);
  if (!env.STATE) return cfg;
  const settings = await state.loadSettings(env.STATE);
  if (settings.savingsPlanDay === 0) cfg.savingsPlanDay = null;
  else if (Number.isInteger(settings.savingsPlanDay)) cfg.savingsPlanDay = settings.savingsPlanDay;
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
  return { index: p.index, date: p.date, amount: f.money(p.amount), qty: f.qty(p.qty), free: p.freeFrom, daysLeft: p.daysLeft };
}

// ---- Zamanlanmış kontrol (saatte bir) ----
export async function runScheduled(env, deps = {}) {
  const fetcher = deps.fetch || fetch;
  const now = deps.now ?? Date.now();
  const cfg = await loadConfig(env);
  const owner = cfg.hasTelegram && env.STATE ? await ownerChat(env) : null;
  if (!owner) return { skipped: 'telegram' };
  const t = strings(cfg.lang);
  const f = formatters(cfg);
  const local = localParts(new Date(now), cfg.timezone);
  const sent = [];
  const say = async (text) => { if (await send(env, owner, text, fetcher)) sent.push(text); };

  // 1) Fiyat uyarıları
  const market = await fetchMarket(env, cfg, fetcher).catch(() => null);
  if (market) {
    const before = await state.loadCooldowns(env.STATE);
    const { alerts, cooldowns } = priceAlerts(market, cfg, before, now);
    if (alerts.length) {
      const lines = alerts.map((a) => (a.direction === 'up' ? t.alertUp : t.alertDown)(t.window[a.window], f.abs(a.change)));
      await say(`${lines.join('\n')}\n${cfg.coin}: ${f.money(market.price)}\n\n${t.alertNote}`);
      await state.saveCooldowns(env.STATE, cooldowns);
    }
  }

  // 2) Günde bir kez: hatırlatmalar ve haberler
  const meta = await state.loadMeta(env.STATE);
  if (local.hour >= cfg.digestHour && meta.lastDaily !== local.date) {
    await state.saveMeta(env.STATE, { ...meta, lastDaily: local.date });
    const purchases = await state.loadPurchases(env.STATE);

    const notes = reminders(purchases, cfg, local).map((r) => {
      const text = t[r.key];
      return typeof text === 'function' ? text(buyView(r.p, f)) : text;
    });
    if (notes.length) {
      const holdTouched = notes.some((n) => n.startsWith('✅') || n.startsWith('⏳'));
      await say(notes.join('\n\n') + (holdTouched ? `\n\n${t.holdNote}` : ''));
    }

    const items = await fetchNews(cfg, fetcher);
    const seen = await state.loadSeen(env.STATE);
    const firstRun = seen.length === 0;
    const picked = selectNews(items, seen, cfg, now);
    const weekly = cfg.weeklyDigestDay !== 0 && local.weekday === cfg.weeklyDigestDay;
    const chosen = weekly ? picked.top : picked.watched;
    // İlk çalıştırmada birikmiş haberler gönderilmez; yalnızca «görüldü» diye işaretlenir.
    if (chosen.length && !firstRun) {
      let text = `${weekly ? t.newsWeekly : t.newsWatched}\n${newsLines(chosen)}`;
      if (cfg.hasAi) {
        const summary = await ai.summarizeNews(env, cfg, chosen, contextLine(cfg, f, market, summarize(purchases, market?.price)));
        if (summary) text += `\n\n${esc(summary)}`;
      }
      await say(`${text}\n\n<i>${t.newsNote} ${t.disclaimer}</i>`);
    }
    await state.saveSeen(env.STATE, [...seen, ...picked.all.map((it) => it.id)]);
  }
  return { sent };
}

// ---- Telegram komutları ----
export async function handleMessage(env, message, deps = {}) {
  const fetcher = deps.fetch || fetch;
  const now = deps.now ?? Date.now();
  const cfg = await loadConfig(env);
  const t = strings(cfg.lang);
  const f = formatters(cfg);
  const chatId = String(message?.chat?.id ?? '');
  if (!chatId) return null;
  const reply = (text) => send(env, chatId, text, fetcher).then(() => text);

  const cmd = parseCommand(message.text);
  if (!cmd) return null;

  // Kurulum: botun sahibi, ilk /start yazan sohbettir. Sahip belli olduktan sonra başka sohbetlere hiç yanıt verilmez.
  const owner = await ownerChat(env);
  if (!owner) {
    const isPrivate = !message.chat.type || message.chat.type === 'private';
    if (!cmd.isStart || !isPrivate || !env.STATE || !(await claimOwner(env, chatId))) return null;
    return reply(`${t.claimed}\n\n${t.help}\n\n<i>${t.disclaimer}</i>`);
  }
  if (chatId !== owner) return null;

  const local = localParts(new Date(now), cfg.timezone);

  switch (cmd.name) {
    case 'help':
      return reply(`${t.help}\n\n<i>${t.disclaimer}</i>`);

    case 'status': {
      const market = await fetchMarket(env, cfg, fetcher).catch(() => null);
      if (!market) return reply(t.priceUnavailable);
      const purchases = await state.loadPurchases(env.STATE);
      let text = t.status({ coin: esc(cfg.coin), price: f.money(market.price), d: f.pct(market.change24h), w: f.pct(market.change7d), ath: f.pct(market.fromAth) });
      if (purchases.length) {
        const s = summarize(purchases, market.price);
        text += `\n${t.portfolio({ count: s.count, invested: f.money(s.invested), qty: f.qty(s.qty), avg: f.money(s.avgPrice), value: f.money(s.value), pnl: f.pct(s.pnlPct) })}`;
      } else {
        text += `\n\n${t.noPurchases}`;
      }
      return reply(`${text}\n\n<i>${t.disclaimer}</i>`);
    }

    case 'buy': {
      const amount = parseAmount(cmd.args[0]);
      const date = cmd.args[1] ?? local.date;
      if (amount == null || !isDate(date) || (cmd.args[2] != null && parseAmount(cmd.args[2]) == null)) return reply(t.buyUsage);
      if (date > local.date) return reply(t.buyFuture);
      let price = parseAmount(cmd.args[2]);
      if (price == null) {
        price = date === local.date
          ? (await fetchMarket(env, cfg, fetcher).catch(() => null))?.price ?? null
          : await fetchPriceOn(env, cfg, date, fetcher).catch(() => null);
      }
      if (price == null) return reply(t.buyNoPrice);
      const list = addPurchase(await state.loadPurchases(env.STATE), { date, amount, price });
      await state.savePurchases(env.STATE, list);
      const saved = withHolding(list, cfg.holdingYears, local.date).find((p) => p.date === date && p.amount === amount && p.price === price);
      return reply(t.buySaved(buyView(saved, f)) + (saved.freeFrom ? `\n<i>${t.holdNote}</i>` : ''));
    }

    case 'buys': {
      const list = withHolding(await state.loadPurchases(env.STATE), cfg.holdingYears, local.date);
      if (!list.length) return reply(t.noPurchases);
      const rows = list.map((p) => t.buyRow(buyView(p, f))).join('\n');
      return reply(rows + (cfg.holdingYears ? `\n\n<i>${t.holdNote}</i>` : ''));
    }

    case 'delete': {
      const next = removePurchase(await state.loadPurchases(env.STATE), Number(cmd.args[0]));
      if (!next) return reply(t.deleteUsage);
      await state.savePurchases(env.STATE, next);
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
      const settings = await state.loadSettings(env.STATE);
      if (['kapat', 'off', '0'].includes(arg)) {
        await state.saveSettings(env.STATE, { ...settings, savingsPlanDay: 0 });
        return reply(t.planOff);
      }
      const day = /^\d{1,2}$/.test(arg) ? Number(arg) : 0;
      if (day < 1 || day > 28) return reply(t.planUsage);
      await state.saveSettings(env.STATE, { ...settings, savingsPlanDay: day });
      return reply(t.planSet(day));
    }

    case 'ask': {
      if (!cmd.rest) return reply(t.askUsage);
      if (!cfg.hasAi) return reply(t.aiOff);
      const market = await fetchMarket(env, cfg, fetcher).catch(() => null);
      const purchases = await state.loadPurchases(env.STATE);
      const text = await ai.answer(env, cfg, cmd.rest, contextLine(cfg, f, market, summarize(purchases, market?.price)));
      return reply(text ? `${esc(text)}\n\n<i>${t.disclaimer}</i>` : t.aiFailed);
    }

    default:
      return reply(t.unknown);
  }
}
