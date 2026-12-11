// README'nin görsellerini üretir: docs/readme/*.svg
//
//   node tools/readme/uret.mjs          (python3 + fonttools + brotli gerekir)
//
// Tasarım sitenin «Pusula» dili: siyah, altın, köpük beyazı; serif başlık, mono
// okuma değerleri, ızgara, köşebentler, dönen pusula. Görseller GitHub'da <img>
// olarak gösterilir: betik yok, dış kaynak yok, yazı tipi gömülü. Hareket yalnız
// CSS ile; «hareketi azalt» açıkken her şey durur ve görselin taban hali okunur
// (bu yüzden taban hal her zaman bitmiş hal: çizgiler çizilmiş, yazılar yerinde).
//
// Telefonda README ~360 px genişliğe sığar: 1000 px'lik görseldeki yazı üçte bire
// küçülür. Bu yüzden yazılar büyük, satırlar kısa. Kartlardaki çizimler gerçek veri
// değil, simgedir; sayı içermezler.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FONTS = join(HERE, 'fonts');
const OUT = join(HERE, '..', '..', 'docs', 'readme');

const AILE = {
  serif: { ad: 'FYSerif', stil: 'normal', dosyalar: ['instrument-serif-latin.woff2', 'instrument-serif-latin-ext.woff2'] },
  it: { ad: 'FYSerif', stil: 'italic', dosyalar: ['instrument-serif-italic-latin.woff2', 'instrument-serif-italic-latin-ext.woff2'] },
  sans: { ad: 'FYSans', stil: 'normal', agirlik: '100 900', dosyalar: ['geist-latin.woff2'] },
  mono: { ad: 'FYMono', stil: 'normal', agirlik: '100 900', dosyalar: ['geistmono-latin.woff2'] },
};

const py = (komut, girdi) =>
  JSON.parse(
    execFileSync('python3', [join(HERE, 'yazi.py'), komut], {
      input: JSON.stringify(girdi),
      maxBuffer: 64 * 1024 * 1024,
      // fonttools bazı kümeleri karma sırasıyla geziyor; tohum sabit değilse
      // aynı girdi her çalışmada başka bayt üretir.
      env: { ...process.env, PYTHONHASHSEED: '0' },
    }).toString('utf8'),
  );

const OLCU = py('olcu', Object.fromEntries(Object.entries(AILE).map(([k, a]) => [k, a.dosyalar.map((d) => join(FONTS, d))])));

// ------------------------------------------------------------------ palet

const C = {
  void: '#040405',
  hull: '#0a0a0c',
  deck: '#111013',
  bezel: '#1a1712',
  rule: '#2e281b',
  ruleSoft: '#1d1a13',
  goldDeep: '#6b4a12',
  goldLo: '#8c6a1e',
  gold: '#d4a840',
  goldHi: '#ffd36e',
  foam: '#f7f0df',
  mist: '#bfb293',
  mistDim: '#8a7e64',
  ember: '#ff7a45',
};

// ------------------------------------------------------------------ metin

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const r1 = (v) => Math.round(v * 10) / 10;

// Metnin genişliği (px), gömülü yazı tipinin harf genişliklerinden.
function tw(text, size, aile = 'sans', { ls = 0, kalin = false } = {}) {
  const g = OLCU[aile];
  let w = 0;
  for (const ch of String(text)) w += g[ch] ?? 0.55;
  w *= size;
  if (kalin && aile !== 'mono') w *= 1.04;
  return w + ls * [...String(text)].length;
}

// <text>; sınıf aileyi seçer (yazı tipi gömücü de sınıfa bakar).
function T(x, y, text, { aile = 'sans', size = 24, fill = C.foam, anchor, weight, ls, cls = '', extra = '' } = {}) {
  const a = [`x="${r1(x)}"`, `y="${r1(y)}"`, `class="${[aile, cls].filter(Boolean).join(' ')}"`, `font-size="${size}"`, `fill="${fill}"`];
  if (anchor) a.push(`text-anchor="${anchor}"`);
  if (weight) a.push(`font-weight="${weight}"`);
  if (ls) a.push(`letter-spacing="${ls}"`);
  if (extra) a.push(extra);
  return `<text ${a.join(' ')}>${esc(text)}</text>`;
}

// Verilen genişliğe sığana kadar küçült.
function sigdir(text, size, maxW, aile, opt) {
  let s = size;
  while (s > 10 && tw(text, s, aile, opt) > maxW) s -= 1;
  return s;
}

// ------------------------------------------------------------------ ortak parçalar

const TABAN_CSS = `
.serif{font-family:FYSerif,'Iowan Old Style',Georgia,serif}
.it{font-family:FYSerif,'Iowan Old Style',Georgia,serif;font-style:italic}
.sans{font-family:FYSans,'Segoe UI','Helvetica Neue',Arial,sans-serif}
.mono{font-family:FYMono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes spinr{to{transform:rotate(-360deg)}}
@keyframes seek{0%,100%{transform:rotate(-7deg)}22%{transform:rotate(9deg)}45%{transform:rotate(-3deg)}68%{transform:rotate(5deg)}85%{transform:rotate(-1deg)}}
@keyframes breathe{from{opacity:.55}to{opacity:1}}
@keyframes ping{0%{opacity:.9;transform:scale(.4)}70%,100%{opacity:0;transform:scale(1.6)}}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
@keyframes draw{0%{stroke-dashoffset:var(--L)}45%,100%{stroke-dashoffset:0}}
@keyframes sweep{from{transform:translateX(-160px)}to{transform:translateX(var(--W))}}
.ping{opacity:0;transform-box:fill-box;transform-origin:center;animation:ping 2.4s ease-out infinite}
.breathe{animation:breathe 7s ease-in-out infinite alternate}
.draw{animation:draw 7s cubic-bezier(.22,1,.36,1) infinite}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

function svg({ w, h, id, title, desc, css = '', defs = '', body }) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="${id}-t ${id}-d">` +
    `<title id="${id}-t">${esc(title)}</title><desc id="${id}-d">${esc(desc)}</desc>` +
    `<style>/*@FONTS@*/${TABAN_CSS}${css}</style>` +
    `<defs>${defs}</defs>${body}</svg>\n`
  );
}

// Köşebentler: dört köşede kısa altın açılar.
function kosebent(w, h, p = 16, l = 22, renk = C.goldLo, { yalnizUst = false } = {}) {
  const d = [
    `M${p} ${p + l}V${p}H${p + l}`,
    `M${w - p - l} ${p}H${w - p}V${p + l}`,
    ...(yalnizUst
      ? []
      : [`M${p} ${h - p - l}V${h - p}H${p + l}`, `M${w - p - l} ${h - p}H${w - p}V${h - p - l}`]),
  ].join('');
  return `<path d="${d}" fill="none" stroke="${renk}" stroke-width="1.5"/>`;
}

// Zemin: koyu dolgu, ızgara, kenar çizgisi; köşeleri yuvarlatılmış.
function zemin(id, w, h, { rx = 24, fill = C.deck, izgara = 40 } = {}) {
  const defs =
    `<clipPath id="${id}-c"><rect width="${w}" height="${h}" rx="${rx}"/></clipPath>` +
    `<pattern id="${id}-g" width="${izgara}" height="${izgara}" patternUnits="userSpaceOnUse"><path d="M${izgara} 0H0V${izgara}" fill="none" stroke="${C.gold}" stroke-opacity=".07"/></pattern>`;
  const alt = `<rect width="${w}" height="${h}" fill="${fill}"/><rect width="${w}" height="${h}" fill="url(#${id}-g)"/>`;
  const ust = `<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="${rx - 0.75}" fill="none" stroke="${C.rule}" stroke-width="1.5"/>`;
  return { defs, alt, ust };
}

// Pusula: dış derece halkası (yavaş, ters), iç halka (60 sn), arayan ibre.
// Sitenin işaretiyle (MARK) aynı geometri, büyütülmüş ve kalın çizgisiz.
function pusula(cx, cy, R) {
  const k = R / 21;
  const P = (r, deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))];
  };
  const cizgi = (r0, r1_, deg) => {
    const [x0, y0] = P(r0, deg);
    const [x1, y1] = P(r1_, deg);
    return `M${x0} ${y0}L${x1} ${y1}`;
  };
  // dış derece halkası
  const Rd = R * 1.42;
  let ince = '';
  let kalin = '';
  for (let d = 0; d < 360; d += 5) {
    if (d % 45 === 0) kalin += cizgi(Rd - 12, Rd + 4, d);
    else ince += cizgi(Rd - (d % 15 === 0 ? 8 : 4), Rd, d);
  }
  const dis =
    `<g class="dis"><circle cx="${cx}" cy="${cy}" r="${r1(Rd)}" fill="none" stroke="${C.ruleSoft}"/>` +
    `<path d="${ince}" stroke="${C.goldDeep}" stroke-width="1.4"/><path d="${kalin}" stroke="${C.goldLo}" stroke-width="2"/></g>`;
  // iç halka
  let kardinal = '';
  for (const d of [0, 90, 180, 270]) kardinal += cizgi(18 * k, 23 * k, d);
  let capraz = '';
  for (const d of [45, 135, 225, 315]) capraz += cizgi(17 * k, 19.5 * k, d);
  let ara = '';
  for (let d = 0; d < 360; d += 10) if (d % 45) ara += cizgi(R - 5, R, d);
  const halka =
    `<g class="halka"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${C.goldLo}" stroke-width="2"/>` +
    `<path d="${kardinal}" stroke="${C.gold}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="${capraz}" stroke="${C.goldDeep}" stroke-width="2"/><path d="${ara}" stroke="${C.goldDeep}" stroke-width="1.2"/></g>`;
  const ic = `<circle cx="${cx}" cy="${cy}" r="${r1(16.5 * k)}" fill="${C.hull}" fill-opacity=".6" stroke="${C.rule}" stroke-width="1.5"/>`;
  // ibre
  const ust = cy - 15 * k;
  const alt = cy + 15 * k;
  const yan = 4 * k;
  const ibre =
    `<g class="ibre"><path d="M${cx} ${r1(ust)}L${r1(cx + yan)} ${cy}L${cx} ${r1(alt)}L${r1(cx - yan)} ${cy}Z" fill="${C.bezel}" stroke="${C.goldLo}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M${cx} ${r1(ust)}L${r1(cx + yan)} ${cy}H${r1(cx - yan)}Z" fill="${C.goldHi}"/></g>`;
  const gobek =
    `<circle class="ping" cx="${cx}" cy="${cy}" r="${r1(5 * k)}" fill="none" stroke="${C.goldHi}" stroke-width="1.5"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r1(1.6 * k)}" fill="${C.void}" stroke="${C.goldHi}" stroke-width="2"/>`;
  // kuzey işareti (köz rengi), sabit
  const [nx, ny] = P(Rd + 10, 0);
  const kuzey = `<path d="M${nx} ${r1(ny + 2)}l-9 -16h18z" fill="${C.ember}"/>`;
  const css =
    `.dis{transform-origin:${cx}px ${cy}px;animation:spinr 140s linear infinite}` +
    `.halka{transform-origin:${cx}px ${cy}px;animation:spin 60s linear infinite}` +
    `.ibre{transform-origin:${cx}px ${cy}px;animation:seek 6s ease-in-out infinite}`;
  return { svg: dis + halka + ic + ibre + gobek + kuzey, css };
}

// ------------------------------------------------------------------ başlık

const OZELLIKLER = ['Fiyat uyarısı', 'Acil haberler', 'Günlük özet', 'Plan hatırlatması', 'Birikim özeti', 'Strateji testi', 'Dört dil'];

function baslik() {
  const W = 1000;
  const H = 620;
  const id = 'b';
  const z = zemin(id, W, H, { rx: 28, fill: C.hull, izgara: 40 });
  const cx = W / 2;
  const cy = 182;
  const p = pusula(cx, cy, 92);

  const parilti =
    `<radialGradient id="${id}-p" cx="${cx}" cy="${cy}" r="420" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${C.gold}" stop-opacity=".24"/><stop offset=".55" stop-color="${C.gold}" stop-opacity=".06"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${id}-k" x1="0" x2="1"><stop offset="0" stop-color="${C.goldHi}" stop-opacity="0"/><stop offset=".5" stop-color="${C.goldHi}"/><stop offset="1" stop-color="${C.goldHi}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="${id}-f" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".1" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="${id}-m"><rect y="${H - 76}" width="${W}" height="76" fill="url(#${id}-f)"/></mask>`;

  // üst köşe yazıları
  const kunye =
    T(58, 64, 'N 000° · BİRİKİM NÖBETÇİSİ', { aile: 'mono', size: 19, fill: C.mistDim, ls: 2.5 }) +
    T(W - 58, 64, 'TELEGRAM · MIT', { aile: 'mono', size: 19, fill: C.mistDim, ls: 2.5, anchor: 'end' });

  // ad, slogan, sınır
  const ad = T(cx, 408, 'Kripto Asistan', { aile: 'serif', size: 118, anchor: 'middle', cls: 'r1' });
  const slogan = T(cx, 470, 'Sen biriktir; o izlesin.', { aile: 'it', size: 50, fill: C.gold, anchor: 'middle', cls: 'r2' });
  const sinirMetin = 'Al-sat önerisi vermez · fiyat tahmini yapmaz';
  const sinirW = tw(sinirMetin, 23, 'sans', { kalin: true }) + 48;
  const sinir =
    `<g class="r3"><rect x="${r1(cx - sinirW / 2)}" y="497" width="${r1(sinirW)}" height="44" rx="22" fill="${C.void}" fill-opacity=".7" stroke="${C.rule}" stroke-width="1.5"/>` +
    T(cx, 526, sinirMetin, { aile: 'sans', size: 23, fill: C.mist, anchor: 'middle', weight: 500 }) +
    `</g>`;

  // kayan bant: özellikler, aralarında altın baklava
  const bs = 22;
  const bls = 3;
  const bosluk = 30;
  let x = 0;
  let parca = '';
  for (const o of OZELLIKLER) {
    const s = o.toLocaleUpperCase('tr');
    parca += T(x, 0, s, { aile: 'mono', size: bs, fill: C.mist, ls: bls });
    x += tw(s, bs, 'mono', { ls: bls }) + bosluk;
    parca += `<rect x="${r1(x - 5)}" y="-13" width="9" height="9" transform="rotate(45 ${r1(x - 0.5)} -8.5)" fill="${C.gold}"/>`;
    x += bosluk;
  }
  const seritW = r1(x);
  const bantY = H - 76;
  const bant =
    `<line x1="0" y1="${bantY}" x2="${W}" y2="${bantY}" stroke="${C.rule}" stroke-width="1.5"/>` +
    `<rect class="kuyruk" x="0" y="${bantY - 0.75}" width="140" height="1.5" fill="url(#${id}-k)"/>` +
    `<g mask="url(#${id}-m)"><g transform="translate(56 ${H - 30})"><g class="serit">${parca}<g transform="translate(${seritW} 0)">${parca}</g></g></g></g>`;

  const css =
    p.css +
    `.serit{animation:kay 46s linear infinite}@keyframes kay{to{transform:translateX(-${seritW}px)}}` +
    `.kuyruk{--W:${W + 160}px;animation:sweep 9s linear infinite}` +
    `.r1,.r2,.r3{animation:rise 1s cubic-bezier(.22,1,.36,1) backwards}.r2{animation-delay:.15s}.r3{animation-delay:.3s}`;

  return svg({
    w: W,
    h: H,
    id,
    title: 'Kripto Asistan',
    desc:
      'Sen biriktir; o izlesin. Telegram üzerinden çalışan birikim nöbetçisi: fiyat uyarısı, acil haberler, günlük özet, plan hatırlatması, birikim özeti, strateji testi; dört dilde. Al-sat önerisi vermez, fiyat tahmini yapmaz.',
    css,
    defs: z.defs + parilti,
    body:
      `<g clip-path="url(#${id}-c)">${z.alt}<ellipse class="breathe" cx="${cx}" cy="${cy}" rx="520" ry="420" fill="url(#${id}-p)"/>` +
      p.svg +
      kunye +
      ad +
      slogan +
      sinir +
      bant +
      `</g>${z.ust}${kosebent(W, H, 18, 26, C.goldLo, { yalnizUst: true })}`,
  });
}

// ------------------------------------------------------------------ düğmeler

const SIMGE = {
  site: `<circle cx="16" cy="16" r="12.5"/><ellipse cx="16" cy="16" rx="5.5" ry="12.5"/><path d="M3.5 16h25M5.5 9.5h21M5.5 22.5h21"/>`,
  telegram: `<path d="M3 15.2 28.5 4.5 23.8 27.5l-8.2-6.4-4.1 4.4.4-7.2L28.5 4.5"/>`,
  test: `<path d="M4 4v24h24"/><path d="M8 21l6-7 5 4 8-10"/><circle cx="27" cy="8" r="1.6"/>`,
  kur: `<circle cx="9" cy="7" r="3.2"/><circle cx="23" cy="7" r="3.2"/><circle cx="16" cy="25.5" r="3.2"/><path d="M9 10.2v2.6c0 2.6 2.1 4.2 4.7 4.2H16m0 0h2.3c2.6 0 4.7-1.6 4.7-4.2v-2.6M16 17v5.3"/>`,
};

function dugme(ad, metin, simge, { ana = false } = {}) {
  const H = 88;
  const fs = 31;
  const metinW = tw(metin, fs, 'sans', { kalin: true });
  const W = Math.round(30 + 32 + 16 + metinW + 36);
  const id = `d${ad}`;
  const yazi = ana ? C.void : C.foam;
  const cizgi = ana ? C.void : C.gold;
  const defs = ana
    ? `<linearGradient id="${id}-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.goldHi}"/><stop offset="1" stop-color="${C.gold}"/></linearGradient>` +
      `<linearGradient id="${id}-s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<clipPath id="${id}-c"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="${(H - 4) / 2}"/></clipPath>`
    : '';
  const zeminRect = ana
    ? `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="${(H - 4) / 2}" fill="url(#${id}-a)"/>` +
      `<g clip-path="url(#${id}-c)"><rect class="parla" x="0" y="0" width="120" height="${H}" fill="url(#${id}-s)" transform="skewX(-20)"/></g>`
    : `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="${(H - 4) / 2}" fill="${C.deck}" stroke="${C.goldLo}" stroke-width="2"/>`;
  const css = ana ? `.parla{--W:${W + 200}px;animation:sweep 4.5s cubic-bezier(.45,0,.2,1) infinite}` : '';
  return svg({
    w: W,
    h: H,
    id,
    title: metin,
    desc: metin,
    css,
    defs,
    body:
      zeminRect +
      `<g transform="translate(30 ${(H - 32) / 2})" fill="none" stroke="${cizgi}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${simge}</g>` +
      T(30 + 32 + 16, H / 2 + fs * 0.35, metin, { aile: 'sans', size: fs, fill: yazi, weight: 600 }),
  });
}

// ------------------------------------------------------------------ özellik kartları

const KW = 600;
const KH = 360;

// Sabit tohumlu sözde rastgele: her çalıştırmada aynı çizim.
function tohum(s) {
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const yol = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('');
const uzunluk = (pts) => pts.slice(1).reduce((t, [x, y], i) => t + Math.hypot(x - pts[i][0], y - pts[i][1]), 0);

function cizilen(pts, { renk = C.gold, kalinlik = 3, gecikme = 0 } = {}) {
  const L = Math.ceil(uzunluk(pts));
  return `<path class="draw" d="${yol(pts)}" fill="none" stroke="${renk}" stroke-width="${kalinlik}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${L}" style="--L:${L}${gecikme ? `;animation-delay:${gecikme}s` : ''}"/>`;
}

const CIZIM = {
  // Fiyat çizgisi gezinir, sonunda eşiğin altına iner; kesiştiği yerde köz rengi nokta.
  fiyat(id) {
    const esik = 160;
    const pts = [];
    const n = 24;
    const rnd = tohum(7);
    for (let i = 0; i <= n; i++) {
      const x = 36 + (i * 528) / n;
      let y = 112 + Math.sin(i / 2.6) * 16 + (rnd() - 0.5) * 18;
      if (i > 17) y += (i - 17) * 11;
      pts.push([x, y]);
    }
    // kesişme noktası
    let kx = 0;
    let ky = esik;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      if (y0 < esik && y1 >= esik) {
        kx = x0 + ((esik - y0) / (y1 - y0)) * (x1 - x0);
        break;
      }
    }
    const alan = `${yol(pts)}L564 200L36 200Z`;
    return {
      defs: `<linearGradient id="${id}-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.gold}" stop-opacity=".2"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></linearGradient>`,
      svg:
        `<path d="${alan}" fill="url(#${id}-a)"/>` +
        `<line x1="36" y1="${esik}" x2="564" y2="${esik}" stroke="${C.ember}" stroke-opacity=".75" stroke-width="2" stroke-dasharray="7 7"/>` +
        T(36, esik + 26, 'EŞİK', { aile: 'mono', size: 18, fill: C.ember, ls: 2 }) +
        cizilen(pts) +
        `<circle class="ping" cx="${r1(kx)}" cy="${esik}" r="16" fill="none" stroke="${C.ember}" stroke-width="2"/>` +
        `<circle cx="${r1(kx)}" cy="${esik}" r="6.5" fill="${C.ember}"/>`,
    };
  },

  // Üç manşet satırı sırayla gelir; ilki acil (köz rengi nokta).
  haber() {
    const satirlar = [
      { etiket: 'HACK', renk: C.ember, boy: 300, saat: '09:15' },
      { etiket: 'İFLAS', renk: C.goldLo, boy: 250, saat: '09:30' },
      { etiket: 'YASAK', renk: C.goldLo, boy: 280, saat: '09:45' },
    ];
    let s = '';
    satirlar.forEach((r, i) => {
      const y = 82 + i * 42;
      const ew = tw(r.etiket, 16, 'mono', { ls: 1.5 }) + 18;
      s +=
        `<g class="m${i + 1}">` +
        `<rect x="36" y="${y}" width="528" height="34" rx="8" fill="${C.bezel}" stroke="${i === 0 ? C.ember : C.rule}" stroke-opacity="${i === 0 ? 0.6 : 1}" stroke-width="1.5"/>` +
        `<rect x="48" y="${y + 7}" width="${r1(ew)}" height="20" rx="4" fill="none" stroke="${r.renk}" stroke-width="1.5"/>` +
        T(57, y + 22.5, r.etiket, { aile: 'mono', size: 16, fill: r.renk, ls: 1.5 }) +
        `<rect x="${r1(48 + ew + 14)}" y="${y + 13}" width="${r.boy}" height="8" rx="4" fill="${i === 0 ? C.mist : C.mistDim}" fill-opacity="${i === 0 ? 0.75 : 0.45}"/>` +
        T(552, y + 22.5, r.saat, { aile: 'mono', size: 16, fill: C.mistDim, anchor: 'end' }) +
        (i === 0 ? `<circle class="ping" cx="36" cy="${y}" r="13" fill="none" stroke="${C.ember}" stroke-width="2"/><circle cx="36" cy="${y}" r="5.5" fill="${C.ember}"/>` : '') +
        `</g>`;
    });
    return {
      css:
        `.m1,.m2,.m3{animation:12s cubic-bezier(.22,1,.36,1) infinite both}.m1{animation-name:h1}.m2{animation-name:h2}.m3{animation-name:h3}` +
        `@keyframes h1{0%,3%{opacity:0;transform:translateY(10px)}9%,92%{opacity:1;transform:none}98%,100%{opacity:0}}` +
        `@keyframes h2{0%,14%{opacity:0;transform:translateY(10px)}20%,92%{opacity:1;transform:none}98%,100%{opacity:0}}` +
        `@keyframes h3{0%,25%{opacity:0;transform:translateY(10px)}31%,92%{opacity:1;transform:none}98%,100%{opacity:0}}`,
      svg: s,
    };
  },

  // Ufukta doğan güneş; yanında sabah mesajı: saat ve beş haber satırı.
  ozet(id) {
    const ux = 136;
    const uy = 196;
    let isinlar = '';
    for (let d = -80; d <= 80; d += 20) {
      const a = ((d - 90) * Math.PI) / 180;
      isinlar += `M${r1(ux + 62 * Math.cos(a))} ${r1(uy + 62 * Math.sin(a))}L${r1(ux + 80 * Math.cos(a))} ${r1(uy + 80 * Math.sin(a))}`;
    }
    let mesaj = `<rect x="262" y="80" width="302" height="116" rx="14" fill="${C.bezel}" stroke="${C.rule}" stroke-width="1.5"/>`;
    mesaj += T(282, 108, '08:00', { aile: 'mono', size: 18, fill: C.gold, ls: 1 });
    mesaj += `<rect x="350" y="96" width="120" height="8" rx="4" fill="${C.mist}" fill-opacity=".6"/>`;
    [190, 230, 170, 210, 150].forEach((b, i) => {
      const y = 124 + i * 14;
      mesaj += `<circle cx="287" cy="${y + 3}" r="3" fill="${i < 2 ? C.gold : C.goldDeep}"/><rect x="298" y="${y}" width="${b}" height="6" rx="3" fill="${C.mistDim}" fill-opacity="${i < 2 ? 0.7 : 0.4}"/>`;
    });
    return {
      defs:
        `<linearGradient id="${id}-gun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.goldHi}"/><stop offset="1" stop-color="${C.gold}"/></linearGradient>` +
        `<clipPath id="${id}-u"><rect x="0" y="0" width="${KW}" height="${uy}"/></clipPath>`,
      css: `.gunes{animation:dog 9s cubic-bezier(.22,1,.36,1) infinite}@keyframes dog{0%{transform:translateY(44px);opacity:.3}35%,100%{transform:none;opacity:1}}`,
      svg:
        `<g clip-path="url(#${id}-u)"><g class="gunes"><path d="${isinlar}" stroke="${C.goldLo}" stroke-width="3" stroke-linecap="round"/>` +
        `<circle cx="${ux}" cy="${uy}" r="50" fill="url(#${id}-gun)"/></g></g>` +
        `<line x1="36" y1="${uy}" x2="240" y2="${uy}" stroke="${C.goldLo}" stroke-width="2"/>` +
        mesaj,
    };
  },

  // Takvim: alım günü (altın, nabız), bekleme süresinin dolduğu gün (köz), yıl dökümü.
  plan() {
    const boy = 30;
    const ara = 8;
    let s = '';
    const alim = [1, 4];
    const bekleme = [2, 1];
    const dokum = [0, 0];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 7; c++) {
        const x = 36 + c * (boy + ara);
        const y = 84 + r * (boy + ara);
        const es = (p) => p[0] === r && p[1] === c;
        if (es(alim))
          s += `<rect x="${x}" y="${y}" width="${boy}" height="${boy}" rx="6" fill="${C.gold}"/><rect class="ping" x="${x - 6}" y="${y - 6}" width="${boy + 12}" height="${boy + 12}" rx="10" fill="none" stroke="${C.goldHi}" stroke-width="2"/>`;
        else if (es(bekleme)) s += `<rect x="${x + 1}" y="${y + 1}" width="${boy - 2}" height="${boy - 2}" rx="6" fill="${C.bezel}" stroke="${C.ember}" stroke-width="2"/>`;
        else if (es(dokum)) s += `<rect x="${x + 1}" y="${y + 1}" width="${boy - 2}" height="${boy - 2}" rx="6" fill="${C.bezel}" stroke="${C.mist}" stroke-width="2" stroke-dasharray="4 3"/>`;
        else s += `<rect x="${x}" y="${y}" width="${boy}" height="${boy}" rx="6" fill="${C.bezel}" stroke="${C.ruleSoft}"/>`;
      }
    const lx = 330;
    const lejant = [
      [`<rect x="${lx}" y="90" width="18" height="18" rx="4" fill="${C.gold}"/>`, 'ALIM GÜNÜ', C.foam, 105],
      [`<rect x="${lx + 1}" y="129" width="16" height="16" rx="4" fill="none" stroke="${C.ember}" stroke-width="2"/>`, 'BEKLEME DOLDU', C.foam, 143],
      [`<rect x="${lx + 1}" y="167" width="16" height="16" rx="4" fill="none" stroke="${C.mist}" stroke-width="2" stroke-dasharray="4 3"/>`, 'YIL DÖKÜMÜ', C.foam, 181],
    ];
    for (const [isaret, metin, renk, y] of lejant) s += isaret + T(lx + 30, y, metin, { aile: 'mono', size: 19, fill: renk, ls: 1.5 });
    return { svg: s };
  },

  // Her ay aynı tutar: biriken toplam sütun sütun büyür; yanda üç okuma.
  birikim(id) {
    const n = 9;
    const bw = 24;
    const ara = 9;
    let s = '';
    for (let i = 0; i < n; i++) {
      const h = 14 + i * 13;
      const x = 36 + i * (bw + ara);
      s += `<rect class="sut" style="animation-delay:${r1(i * 0.12)}s" x="${x}" y="${200 - h}" width="${bw}" height="${h}" rx="4" fill="${i === n - 1 ? C.goldHi : `url(#${id}-s)`}"/>`;
    }
    const lx = 362;
    const satir = [
      ['TOPLAM', 170],
      ['ORT. MALİYET', 120],
      ['GÜNCEL DEĞER', 150],
    ];
    satir.forEach(([ad, boy], i) => {
      const y = 98 + i * 40;
      s += T(lx, y, ad, { aile: 'mono', size: 17, fill: C.mistDim, ls: 1.5 });
      s += `<rect x="${lx}" y="${y + 9}" width="${boy}" height="7" rx="3.5" fill="${i === 0 ? C.gold : C.goldLo}"/>`;
    });
    return {
      defs: `<linearGradient id="${id}-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.gold}"/><stop offset="1" stop-color="${C.goldDeep}"/></linearGradient>`,
      css: `.sut{transform-box:fill-box;transform-origin:bottom;animation:boy 8s cubic-bezier(.22,1,.36,1) infinite backwards}@keyframes boy{0%{transform:scaleY(0)}18%,100%{transform:none}}`,
      svg: s,
    };
  },

  // Kural (altın, çizilir) ile al-tut (kesik çizgi) yan yana. Kural düşüşün bir
  // kısmında dışarıda bekler, sonra geri girer ve al-tutun biraz altında biter:
  // görsel bir kuralın «kazandığını» söylemez, iki yolun nasıl ayrıştığını gösterir.
  test() {
    const rnd = tohum(42);
    const n = 30;
    const duz = [[0, 30], [9, 85], [16, 25], [30, 105]];
    const deger = [];
    for (let i = 0; i <= n; i++) {
      const j = duz.findIndex(([d]) => d >= i);
      const [d0, v0] = duz[Math.max(0, j - 1)];
      const [d1, v1] = duz[j];
      const v = d1 === d0 ? v1 : v0 + ((i - d0) / (d1 - d0)) * (v1 - v0);
      deger.push(v + (i && i < n ? (rnd() - 0.5) * 9 : 0));
    }
    const cik = 11;
    const gir = 23;
    const kuralD = deger.map((v, i) => (i <= cik ? v : i < gir ? deger[cik] : deger[cik] + v - deger[gir]));
    const y = (v) => 205 - v;
    const x = (i) => 36 + (i * 528) / n;
    const tut = deger.map((v, i) => [x(i), y(v)]);
    const kural = kuralD.map((v, i) => [x(i), y(v)]);
    const nokta = (i, renk) => `<circle cx="${r1(kural[i][0])}" cy="${r1(kural[i][1])}" r="5.5" fill="${renk}" stroke="${C.deck}" stroke-width="2"/>`;
    return {
      svg:
        `<path d="${yol(tut)}" fill="none" stroke="${C.mistDim}" stroke-width="2.4" stroke-dasharray="6 6" stroke-linecap="round"/>` +
        cizilen(kural, { renk: C.gold, kalinlik: 3.2 }) +
        nokta(0, C.goldHi) +
        nokta(cik, C.ember) +
        nokta(gir, C.goldHi) +
        `<line x1="384" y1="78" x2="410" y2="78" stroke="${C.gold}" stroke-width="3.2" stroke-linecap="round"/>` +
        T(418, 84, 'KURAL', { aile: 'mono', size: 17, fill: C.foam, ls: 1.5 }) +
        `<line x1="384" y1="104" x2="410" y2="104" stroke="${C.mistDim}" stroke-width="2.4" stroke-dasharray="6 5"/>` +
        T(418, 110, 'AL-TUT', { aile: 'mono', size: 17, fill: C.mist, ls: 1.5 }),
    };
  },
};

const KARTLAR = [
  { ad: 'fiyat', no: '01', etiket: 'BEŞ COİN · 1S · 24S · 7G', baslik: 'Fiyat uyarısı', satir: 'Eşik aşılınca hemen haber verir.' },
  { ad: 'haber', no: '02', etiket: 'ON YAYIN + BİNANCE', baslik: 'Acil haberler', satir: 'Hack, iflas, yasak: çeyrek saatte.' },
  { ad: 'ozet', no: '03', etiket: 'HER SABAH', baslik: 'Günlük özet', satir: 'Fiyatlar, piyasa ve beş haber.' },
  { ad: 'plan', no: '04', etiket: 'TAKVİM', baslik: 'Plan hatırlatması', satir: 'Alım günü ve bekleme süresi.' },
  { ad: 'birikim', no: '05', etiket: '/alim · /durum', baslik: 'Birikim özeti', satir: 'Toplam, ortalama maliyet, değer.' },
  { ad: 'test', no: '06', etiket: 'SİTEDE · /test', baslik: 'Strateji test masası', satir: 'Bir kuralı geçmiş fiyatta dene.' },
];

function kart(k) {
  const id = `k${k.ad}`;
  const z = zemin(id, KW, KH, { rx: 24, fill: C.deck, izgara: 30 });
  const c = CIZIM[k.ad](id);
  const bs = sigdir(k.baslik, 60, KW - 72, 'serif');
  const ss = sigdir(k.satir, 31, KW - 72, 'sans', { kalin: true });
  const ust =
    T(36, 50, k.no, { aile: 'mono', size: 19, fill: C.gold, ls: 2 }) +
    `<line x1="72" y1="44" x2="96" y2="44" stroke="${C.goldDeep}" stroke-width="1.5"/>` +
    T(KW - 36, 50, k.etiket, { aile: 'mono', size: 17, fill: C.mistDim, ls: 2, anchor: 'end' });
  const alt =
    `<line x1="36" y1="226" x2="${KW - 36}" y2="226" stroke="${C.rule}" stroke-width="1.5"/>` +
    T(36, 286, k.baslik, { aile: 'serif', size: bs }) +
    T(36, 330, k.satir, { aile: 'sans', size: ss, fill: C.mist, weight: 500 });
  return svg({
    w: KW,
    h: KH,
    id,
    title: k.baslik,
    desc: `${k.baslik}: ${k.satir}`,
    css: c.css || '',
    defs: z.defs + (c.defs || ''),
    body: `<g clip-path="url(#${id}-c)">${z.alt}${ust}${c.svg}${alt}</g>${z.ust}${kosebent(KW, KH, 12, 16, C.goldDeep)}`,
  });
}

// ------------------------------------------------------------------ güven şeridi

function guven() {
  const W = 1000;
  const H = 250;
  const id = 'g';
  const z = zemin(id, W, H, { rx: 24, fill: C.hull, izgara: 40 });
  const ogeler = [
    {
      baslik: 'Borsaya bağlanmaz',
      alt: 'alımları sen yazarsın',
      simge: `<path d="M-14 4l-6 6a7 7 0 0 0 10 10l6-6M14-4l6-6a7 7 0 0 0-10-10l-6 6"/><path d="M-5 5l10-10" stroke-opacity=".35"/>`,
    },
    {
      baslik: 'Şifre istemez',
      alt: 'anahtar ya da kelime de',
      simge: `<rect x="-14" y="-3" width="28" height="22" rx="5"/><path d="M-8-3v-6a8 8 0 0 1 16 0v6"/><circle cx="0" cy="8" r="2.5"/>`,
    },
    {
      baslik: 'Al-sat demez',
      alt: 'bilgi verir, tavsiye vermez',
      simge: `<path d="M-18 12l10-10 7 6 13-14"/><path d="M6-6h6v6"/>`,
    },
  ];
  let s = '';
  ogeler.forEach((o, i) => {
    const cx = 167 + i * 333;
    const cy = 80;
    s +=
      `<circle cx="${cx}" cy="${cy}" r="40" fill="${C.bezel}" stroke="${C.rule}" stroke-width="1.5"/>` +
      `<g transform="translate(${cx} ${cy})" fill="none" stroke="${C.gold}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${o.simge}</g>` +
      `<line x1="${cx - 28}" y1="${cy + 28}" x2="${cx + 28}" y2="${cy - 28}" stroke="${C.ember}" stroke-width="3" stroke-linecap="round"/>` +
      T(cx, 170, o.baslik, { aile: 'sans', size: sigdir(o.baslik, 33, 300, 'sans', { kalin: true }), fill: C.foam, weight: 600, anchor: 'middle' }) +
      T(cx, 208, o.alt, { aile: 'it', size: sigdir(o.alt, 30, 300, 'it'), fill: C.gold, anchor: 'middle' });
    if (i) s += `<line x1="${cx - 166}" y1="48" x2="${cx - 166}" y2="${H - 48}" stroke="${C.rule}" stroke-width="1.5"/>`;
  });
  return svg({
    w: W,
    h: H,
    id,
    title: 'Ne yapmaz',
    desc: 'Borsaya bağlanmaz: alımları sen yazarsın. Şifre istemez: anahtar ya da kurtarma kelimesi de istemez. Al-sat demez: bilgi verir, tavsiye vermez.',
    defs: z.defs,
    body: `<g clip-path="url(#${id}-c)">${z.alt}${s}</g>${z.ust}${kosebent(W, H, 14, 20, C.goldDeep)}`,
  });
}

// ------------------------------------------------------------------ yazı tiplerini göm

const varlik = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

function harfler(svgMetni) {
  const kume = {};
  for (const m of svgMetni.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const sinif = (/class="([^"]*)"/.exec(m[1]) || [, ''])[1].split(/\s+/);
    const aile = ['it', 'serif', 'mono', 'sans'].find((a) => sinif.includes(a)) || 'sans';
    kume[aile] ||= new Set();
    for (const ch of varlik(m[2].replace(/<[^>]+>/g, ''))) if (ch.trim()) kume[aile].add(ch);
  }
  return kume;
}

const aralik = (kodlar) => {
  const r = [];
  for (let i = 0; i < kodlar.length; ) {
    let j = i;
    while (j + 1 < kodlar.length && kodlar[j + 1] === kodlar[j] + 1) j++;
    r.push(i === j ? `U+${kodlar[i].toString(16)}` : `U+${kodlar[i].toString(16)}-${kodlar[j].toString(16)}`);
    i = j + 1;
  }
  return r.join(',');
};

function gom(dosyalar) {
  const isler = [];
  const plan = {};
  for (const [ad, metin] of Object.entries(dosyalar)) {
    plan[ad] = [];
    for (const [aile, set] of Object.entries(harfler(metin))) {
      const yazi = [...set].sort().join('');
      for (const d of AILE[aile].dosyalar) {
        plan[ad].push({ aile, i: isler.length });
        isler.push({ file: join(FONTS, d), text: yazi });
      }
    }
  }
  const sonuc = py('indirge', isler);
  const cikti = {};
  for (const [ad, metin] of Object.entries(dosyalar)) {
    let css = '';
    for (const { aile, i } of plan[ad]) {
      const r = sonuc[i];
      if (!r) continue;
      const A = AILE[aile];
      css +=
        `@font-face{font-family:${A.ad};font-style:${A.stil};` +
        (A.agirlik ? `font-weight:${A.agirlik};` : '') +
        `unicode-range:${aralik(r.kodlar)};src:url(data:font/woff2;base64,${r.b64}) format("woff2")}`;
    }
    cikti[ad] = metin.replace('/*@FONTS@*/', css);
  }
  return cikti;
}

// ------------------------------------------------------------------ yaz

const dosyalar = {
  'baslik.svg': baslik(),
  'dugme-site.svg': dugme('site', 'Canlı site', SIMGE.site, { ana: true }),
  'dugme-telegram.svg': dugme('telegram', "Telegram'da aç", SIMGE.telegram),
  'dugme-test.svg': dugme('test', 'Strateji test masası', SIMGE.test),
  'dugme-kur.svg': dugme('kur', 'Kendi kopyanı kur', SIMGE.kur),
  'ne-yapmaz.svg': guven(),
};
for (const k of KARTLAR) dosyalar[`kart-${k.ad}.svg`] = kart(k);

mkdirSync(OUT, { recursive: true });
for (const [ad, metin] of Object.entries(gom(dosyalar))) {
  writeFileSync(join(OUT, ad), metin);
  console.log(`${ad.padEnd(22)} ${(Buffer.byteLength(metin) / 1024).toFixed(1)} KB`);
}
