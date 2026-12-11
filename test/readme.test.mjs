// README'nin hareketli görselleri (docs/readme/*.svg, tools/readme/uret.mjs üretir).
// GitHub bunları <img> olarak gösterir: betik ve dış kaynak çalışmaz, olmamalı da.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const kok = fileURLToPath(new URL('..', import.meta.url));
const klasor = `${kok}docs/readme/`;
const svgler = readdirSync(klasor).filter((f) => f.endsWith('.svg'));
const readme = readFileSync(`${kok}README.md`, 'utf8');

test('README görselleri kendi kendine yeter: betik, dış kaynak, olay yok', () => {
  assert.ok(svgler.length >= 12);
  for (const f of svgler) {
    const s = readFileSync(klasor + f, 'utf8');
    assert.doesNotMatch(s, /<script|<foreignObject|\son[a-z]+=/i, f);
    // tek dış adres SVG ad alanı olabilir
    const adresler = [...s.matchAll(/(?:href|src)=["']([^"']+)|url\(\s*["']?([^)"']+)/g)].map((m) => m[1] || m[2]);
    for (const a of adresler) assert.ok(a.startsWith('#') || a.startsWith('data:font/woff2;base64,'), `${f}: ${a.slice(0, 40)}`);
    assert.match(s, /@font-face\{font-family:FY/, `${f}: yazı tipi gömülü değil`);
    assert.match(s, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/, f);
    assert.match(s, /<title id="[^"]+">[^<]+<\/title>/, f);
    assert.ok(Buffer.byteLength(s) < 64 * 1024, `${f} çok büyük`);
  }
});

test('README her görseli kullanır, kullandığı her görsel vardır', () => {
  for (const f of svgler) assert.ok(readme.includes(`docs/readme/${f}`), `README'de yok: ${f}`);
  for (const m of readme.matchAll(/(?:src="|\]\()(docs\/[^")]+)/g)) assert.ok(existsSync(kok + m[1]), `dosya yok: ${m[1]}`);
});

test('README görsellerinin alt metni var', () => {
  for (const m of readme.matchAll(/<img\b[^>]*>/g)) assert.match(m[0], /\salt="[^"]{3,}"/, m[0]);
});
