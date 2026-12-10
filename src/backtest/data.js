// Geçmiş fiyat verisi. İki kaynak var:
//   1. Kraken'in herkese açık mum verisi (anahtar gerekmez): günlük mumlar yaklaşık son iki yılı,
//      haftalık mumlar coinin Kraken'de listelendiği günden bugünü kapsar (istek başına en çok 720 mum).
//   2. Ziyaretçinin yüklediği CSV dosyası: bellekte okunur, hiçbir yere yazılmaz.
// Dışarıya yalnızca coin, para birimi ve mum aralığı gider; ziyaretçiye ait hiçbir bilgi gönderilmez.
// Henüz kapanmamış son mum hiçbir zaman teste girmez.

import { KRAKEN_COINS, KRAKEN_CURRENCIES } from '../price.js';

const KRAKEN = 'https://api.kraken.com/0/public/OHLC';
const INTERVAL = { d: 1440, w: 10080 };
const BAR_DAYS = { d: 1, w: 7 };
const CACHE_SECONDS = 1800;
const DAY = 86400;

export const MAX_CSV_BYTES = 400 * 1024;
export const MAX_BARS = 3000;
const MIN_ROWS = 30;

// Test masasında seçilebilen coinler: kurulumun izlediği coinlerden Kraken'de karşılığı olanlar.
export function historyCoins(cfg) {
  if (!KRAKEN_CURRENCIES.has(cfg.currency)) return [];
  return cfg.coins.filter((c) => KRAKEN_COINS[c]);
}

const series = (rows, col) => Float64Array.from(rows, (r) => r[col]);

function pack(rows, barDays, source) {
  return { t: series(rows, 0), open: series(rows, 1), high: series(rows, 2), low: series(rows, 3), close: series(rows, 4), barDays, source };
}

// Kraken yanıtını doğrular: sayılar sonlu ve artı, zaman sıralı. Son (kapanmamış) mum atılır.
export function parseKraken(body, tf) {
  const key = Object.keys(body?.result ?? {}).find((k) => k !== 'last');
  const raw = key ? body.result[key] : null;
  if (!Array.isArray(raw) || raw.length < MIN_ROWS + 1) return null;
  const rows = [];
  let prev = -Infinity;
  for (let i = 0; i < raw.length - 1; i++) {
    const r = raw[i];
    const row = [Number(r?.[0]), Number(r?.[1]), Number(r?.[2]), Number(r?.[3]), Number(r?.[4])];
    if (!row.every((v) => Number.isFinite(v) && v > 0) || row[0] <= prev) return null;
    prev = row[0];
    rows.push(row);
  }
  return pack(rows, BAR_DAYS[tf], 'kraken');
}

const compact = (h) => JSON.stringify({ t: Array.from(h.t), o: Array.from(h.open), h: Array.from(h.high), l: Array.from(h.low), c: Array.from(h.close) });

function expand(j, tf) {
  if (!Array.isArray(j?.t) || !Array.isArray(j.c) || j.t.length !== j.c.length || j.t.length < MIN_ROWS) return null;
  return { t: Float64Array.from(j.t), open: Float64Array.from(j.o), high: Float64Array.from(j.h), low: Float64Array.from(j.l), close: Float64Array.from(j.c), barDays: BAR_DAYS[tf], source: 'kraken' };
}

// cache: Cloudflare'in `caches.default` nesnesi (yoksa her istek Kraken'e gider). cacheBase: anahtar
// adreslerinin kökü (kendi alan adımız). Dönen: geçmiş ya da null (kaynak yanıt vermedi).
export async function loadHistory(cfg, coin, tf, { fetcher = fetch, cache = null, cacheBase = 'https://cache.invalid', waitUntil = null } = {}) {
  const base = KRAKEN_COINS[coin];
  if (!base || !KRAKEN_CURRENCIES.has(cfg.currency) || !INTERVAL[tf]) return null;
  const pair = `${base}${cfg.currency.toUpperCase()}`;
  const key = `${cacheBase}/_cache/ohlc/${pair}/${INTERVAL[tf]}`;
  if (cache) {
    try {
      const hit = await cache.match(key);
      const stored = hit ? expand(await hit.json(), tf) : null;
      if (stored) return stored;
    } catch { /* önbellek okunamadıysa kaynağa gidilir */ }
  }
  let hist = null;
  try {
    const res = await fetcher(`${KRAKEN}?pair=${pair}&interval=${INTERVAL[tf]}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    hist = parseKraken(await res.json(), tf);
  } catch {
    return null;
  }
  if (hist && cache) {
    const put = cache.put(key, new Response(compact(hist), { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${CACHE_SECONDS}` } })).catch(() => {});
    if (waitUntil) waitUntil(put);
    else await put;
  }
  return hist;
}

// ---------------------------------------------------------------------------------------------
// CSV

const NAMES = {
  date: ['date', 'time', 'timestamp', 'datetime', 'datum', 'zeit', 'tarih', 'unix', 'open time', 'opentime'],
  close: ['close', 'adj close', 'adj_close', 'adjclose', 'price', 'last', 'schluss', 'schlusskurs', 'zuletzt', 'kapanış', 'kapanis', 'şimdi', 'simdi', 'son', 'c'],
  open: ['open', 'eröffnung', 'eroffnung', 'açılış', 'acilis', 'o'],
  high: ['high', 'hoch', 'yüksek', 'yuksek', 'h'],
  low: ['low', 'tief', 'düşük', 'dusuk', 'l'],
};

function splitLine(line, sep) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
    } else if (ch === sep && !quoted) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

// «1,234.56», «1.234,56», «1234,56», «1 234.56» biçimlerini okur.
function amount(text, commaIsDecimal) {
  let s = String(text ?? '').trim().replace(/[\s '€$£%]/g, '');
  if (!s) return NaN;
  const dot = s.lastIndexOf('.');
  const comma = s.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (comma >= 0) s = commaIsDecimal || !/^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
  return /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
}

// Tarih → UTC saniye. ISO, gün.ay.yıl, ay/gün/yıl (ilk sayı 12'den büyükse gün/ay/yıl), Unix saniye ya da milisaniye.
function moment(text) {
  const s = String(text ?? '').trim();
  if (/^\d{9,10}$/.test(s)) return Number(s);
  if (/^\d{12,13}$/.test(s)) return Math.floor(Number(s) / 1000);
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) / 1000;
  m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]) / 1000;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return +m[1] > 12 ? Date.UTC(+m[3], +m[2] - 1, +m[1]) / 1000 : Date.UTC(+m[3], +m[1] - 1, +m[2]) / 1000;
  m = s.match(/^([A-Za-z]{3})[a-z]* (\d{1,2}),? (\d{4})/);
  if (m) {
    const month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[1].toLowerCase());
    if (month >= 0) return Date.UTC(+m[3], month, +m[2]) / 1000;
  }
  return NaN;
}

// Dönen: { hist } ya da { error: 'empty' | 'columns' | 'rows', rows? }. Başlık satırı zorunludur.
export function parseCsv(text) {
  const lines = String(text ?? '').replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { error: 'empty' };
  const head = lines[0];
  const sep = [';', '\t', ','].find((s) => head.includes(s)) || ',';
  const cols = splitLine(head, sep).map((c) => c.trim().toLowerCase().replace(/^"|"$/g, ''));
  const find = (kind) => cols.findIndex((c) => NAMES[kind].includes(c));
  const iDate = find('date');
  const iClose = find('close');
  if (iDate < 0 || iClose < 0) return { error: 'columns' };
  const iOpen = find('open');
  const iHigh = find('high');
  const iLow = find('low');
  const ohlc = iOpen >= 0 && iHigh >= 0 && iLow >= 0;
  const commaIsDecimal = sep !== ',';

  const rows = [];
  let skipped = 0;
  for (let i = 1; i < lines.length; i++) {
    const cell = splitLine(lines[i], sep);
    const when = moment(cell[iDate]);
    const close = amount(cell[iClose], commaIsDecimal);
    if (!Number.isFinite(when) || !(close > 0)) { skipped++; continue; }
    if (!ohlc) { rows.push([when, close, close, close, close]); continue; }
    const o = amount(cell[iOpen], commaIsDecimal);
    const h = amount(cell[iHigh], commaIsDecimal);
    const l = amount(cell[iLow], commaIsDecimal);
    // Mum tutarsızsa (eksik ya da en yüksek < en düşük) yalnızca kapanışı kullanılır.
    rows.push(o > 0 && h > 0 && l > 0 && h >= l && h >= close && l <= close ? [when, o, h, l, close] : [when, close, close, close, close]);
  }
  rows.sort((p, q) => p[0] - q[0]);
  const unique = [];
  for (const row of rows) {
    if (unique.length && unique[unique.length - 1][0] === row[0]) unique[unique.length - 1] = row;
    else unique.push(row);
  }
  if (unique.length < MIN_ROWS) return { error: 'rows', rows: unique.length };
  const kept = unique.length > MAX_BARS ? unique.slice(unique.length - MAX_BARS) : unique;
  // Mum aralığı verinin kendisinden ölçülür (hisse verisinde hafta sonları yoktur; yıllıklandırma buna göre olur).
  const barDays = (kept[kept.length - 1][0] - kept[0][0]) / (kept.length - 1) / DAY;
  if (!(barDays > 0)) return { error: 'rows', rows: kept.length };
  const hist = pack(kept, barDays, 'csv');
  hist.ohlc = ohlc;
  hist.skipped = skipped;
  hist.dropped = unique.length - kept.length;
  return { hist };
}
