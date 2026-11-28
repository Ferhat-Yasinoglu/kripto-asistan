// Kullanıcının kendi planı: elle girilen alımlar, ortalama maliyet, bekleme süresi tarihleri.
// Borsaya bağlanılmaz; alımlar /alim komutuyla girilir.

import { addDays, daysBetween, holdingEnd } from './time.js';

export function addPurchase(list, { date, amount, price, coin }) {
  const entry = { date, amount, price, qty: amount / price, ...(coin ? { coin } : {}) };
  return [...list, entry].sort((a, b) => a.date.localeCompare(b.date));
}

export function removePurchase(list, index) {
  if (!Number.isInteger(index) || index < 1 || index > list.length) return null;
  return list.filter((_, i) => i !== index - 1);
}

export function summarize(list, currentPrice) {
  const invested = list.reduce((s, p) => s + p.amount, 0);
  const qty = list.reduce((s, p) => s + p.qty, 0);
  const value = Number.isFinite(currentPrice) ? qty * currentPrice : null;
  return {
    count: list.length,
    invested,
    qty,
    avgPrice: qty > 0 ? invested / qty : null,
    value,
    pnl: value == null ? null : value - invested,
    pnlPct: value == null || invested <= 0 ? null : ((value - invested) / invested) * 100,
  };
}

export function withHolding(list, years, today) {
  return list.map((p, i) => {
    if (!years) return { ...p, index: i + 1, freeFrom: null, daysLeft: null };
    const freeFrom = holdingEnd(p.date, years);
    return { ...p, index: i + 1, freeFrom, daysLeft: Math.max(0, daysBetween(today, freeFrom)) };
  });
}

// Günlük hatırlatmalar. Dönen öğeler i18n anahtarı + parametre taşır.
export function reminders(list, cfg, local) {
  const out = [];
  if (cfg.savingsPlanDay) {
    if (local.day === cfg.savingsPlanDay) out.push({ key: 'planToday' });
    else if (addDays(local.date, 2).slice(8) === String(cfg.savingsPlanDay).padStart(2, '0')) out.push({ key: 'planSoon' });
  }
  if (cfg.holdingYears) {
    for (const p of withHolding(list, cfg.holdingYears, local.date)) {
      const left = daysBetween(local.date, p.freeFrom);
      if (left === 0) out.push({ key: 'holdDone', p });
      else if (left === 7) out.push({ key: 'holdSoon', p });
    }
  }
  if (local.date.slice(5) === '01-10' && list.length) out.push({ key: 'yearStatement' });
  return out;
}
