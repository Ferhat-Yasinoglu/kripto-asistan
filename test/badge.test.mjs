import { test } from 'node:test';
import assert from 'node:assert/strict';
import { badgeSvg } from '../src/badge.js';
import worker from '../src/index.js';

const now = Date.UTC(2026, 11, 13, 12, 0);
const snap = (min) => ({ at: now - min * 60000, coins: { bitcoin: {}, ethereum: {}, solana: {}, ripple: {}, binancecoin: {} } });

test('rozet: son ölçümün yaşı ve coin sayısı', () => {
  assert.match(badgeSvg(snap(4), now), /LIVE: checked 4 min ago · 5 coins watched/);
  assert.match(badgeSvg(snap(0), now), /checked just now/);
  assert.match(badgeSvg(snap(90), now), /PAUSED: checked 1 h ago/);
  assert.match(badgeSvg(null, now), /SETUP: waiting for the first check/);
  assert.match(badgeSvg(snap(4), now, 'tr'), /CANLI: 4 dk önce baktı · 5 coin izleniyor/);
  assert.match(badgeSvg(snap(4), now, 'xx'), /LIVE/);
});

test('rozet: betik, dış kaynak ve kaçmamış girdi yok', () => {
  const s = badgeSvg(snap(4), now, '<script>');
  assert.doesNotMatch(s, /<script|href=|url\(/);
});

test('rozet adresi: SVG, önbelleksiz', async () => {
  const kv = new Map([['market', JSON.stringify(snap(3))]]);
  const env = { STATE: { get: async (k, type) => (kv.has(k) ? (type === 'json' ? JSON.parse(kv.get(k)) : kv.get(k)) : null), put: async () => {} } };
  const res = await worker.fetch(new Request('https://x.test/badge.svg'), env, { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /image\/svg\+xml/);
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.match(await res.text(), /coins watched/);
});
