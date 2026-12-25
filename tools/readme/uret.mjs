// README'nin görsellerini üretir: docs/readme/*.svg
//
//   node tools/readme/uret.mjs          (python3 + fonttools + brotli gerekir)
//
// Tasarım sitenin kendi dili: kobalt mavi, sarı bant, beyaz kart, kalın düz yazı ve
// mavi kare içinde yükselen çizgi işareti. Görseller GitHub'da <img> olarak
// gösterilir: betik yok, dış kaynak yok, yazı tipi gömülü. Hareket yalnız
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
import { strings } from '../../src/i18n.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const FONTS = join(HERE, 'fonts');
const OUT = join(HERE, '..', '..', 'docs', 'readme');

const AILE = {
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
  yazi: '#0a1433',
  gri: '#46506b',
  griAcik: '#5d6782',
  kart: '#ffffff',
  acik: '#eef2fd',
  cizgi: '#d3daeb',
  cizgiAcik: '#e3e8f4',
  mavi: '#1a3cff',
  maviOrta: '#8b9dff',
  maviSoluk: '#c3cdff',
  sari: '#ffd91a',
  kirmizi: '#cf1f3a',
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
function T(x, y, text, { aile = 'sans', size = 24, fill = C.yazi, anchor, weight, ls, cls = '', extra = '' } = {}) {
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
.sans{font-family:FYSans,'Segoe UI','Helvetica Neue',Arial,sans-serif}
.mono{font-family:FYMono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
@keyframes ping{0%{opacity:.9;transform:scale(.4)}70%,100%{opacity:0;transform:scale(1.6)}}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
@keyframes draw{0%{stroke-dashoffset:var(--L)}45%,100%{stroke-dashoffset:0}}
@keyframes sweep{from{transform:translateX(-160px)}to{transform:translateX(var(--W))}}
.ping{opacity:0;transform-box:fill-box;transform-origin:center;animation:ping 2.4s ease-out infinite}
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

// Zemin: beyaz kart, ince kenar çizgisi; GitHub'ın açık ve koyu temasında da okunur.
function zemin(id, w, h, { rx = 24, fill = C.kart, kenar = C.cizgi } = {}) {
  const defs = `<clipPath id="${id}-c"><rect width="${w}" height="${h}" rx="${rx}"/></clipPath>`;
  const alt = `<rect width="${w}" height="${h}" fill="${fill}"/>`;
  const ust = kenar ? `<rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="${rx - 0.75}" fill="none" stroke="${kenar}" stroke-width="1.5"/>` : '';
  return { defs, alt, ust };
}

// Sitenin işareti (src/shell.js MARK) ile aynı çizim.
function isaret(x, y, boy, { zeminRenk = C.mavi, cizgi = '#fff' } = {}) {
  return (
    `<g transform="translate(${x} ${y}) scale(${Math.round((boy / 48) * 1000) / 1000})"><rect width="48" height="48" rx="13" fill="${zeminRenk}"/>` +
    `<path d="M9 33l9-10 8 6 10-13" fill="none" stroke="${cizgi}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="37" cy="15" r="5.5" fill="${C.sari}"/></g>`
  );
}

// ------------------------------------------------------------------ metinler

// README İngilizcedir; görsellerin metinleri burada. Başka dil eklemek için aynı biçimde bir blok yeter.
const METIN = {
  en: {
    harf: 'en',
    ozellikler: ['Price alerts', 'Urgent news', 'Morning brief', 'Plan reminders', 'Savings summary', 'Strategy test', 'Four languages'],
    slogan: 'You save; it keeps watch.',
    sinir: 'No buy/sell advice · no price predictions',
    baslikDesc: 'You save; it keeps watch. A savings watchdog on Telegram: price alerts, urgent news, a morning brief, plan reminders, a savings summary and a strategy test, in four languages. No buy/sell advice, no price predictions.',
    dugme: { site: 'Live site', telegram: 'Open in Telegram', test: 'Strategy test desk', kur: 'Run your own copy' },
    esik: 'threshold',
    haber: ['Hack', 'Bankrupt', 'Ban'],
    plan: ['Buy day', 'Holding done', 'Year statement'],
    birikim: ['Invested', 'Average cost', 'Value now'],
    test: ['Rule', 'Hold'],
    kartlar: {
      fiyat: ['5 coins, 1h / 24h / 7d', 'Price alerts', 'Tells you when a threshold is hit.'],
      haber: ['10 outlets and Binance', 'Urgent news', 'Hacks, bankruptcies, bans: fast.'],
      ozet: ['Every morning', 'Morning brief', 'Prices, the market, five headlines.'],
      plan: ['Calendar', 'Plan reminders', 'Your buy day and holding period.'],
      birikim: ['/buy and /status', 'Savings summary', 'Invested, average cost, value.'],
      test: ['On the site', 'Strategy test desk', 'Try a rule on past prices.'],
    },
    neYapmaz: 'What it does not do',
    guven: [
      ['No exchange login', 'you type your purchases'],
      ['No passwords', 'no keys or seed words either'],
      ['No buy/sell calls', 'information, not advice'],
    ],
    guvenDesc: 'No exchange login: you type your purchases. No passwords: no API keys or seed words either. No buy/sell calls: information, not advice.',
  },
};
let M = METIN.en;

// Beş coin gibi beş çizgi: aynı noktadan başlar, kimi yükselir kimi düşer. Simgedir, veri değil.
function haftaCizgileri(x0, x1, y0) {
  const n = 26;
  const uclar = [-118, -52, 14, 58, 88];
  return uclar.map((uc, k) => {
    const rnd = tohum(11 + k * 7);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const dalga = Math.sin(t * 7 + k * 1.3) * 34 * Math.sin(Math.PI * t);
      pts.push([x0 + t * (x1 - x0), y0 + uc * t ** 1.4 + dalga + (i && i < n ? (rnd() - 0.5) * 20 : 0)]);
    }
    return pts;
  });
}

function baslik() {
  const W = 1000;
  const H = 620;
  const id = 'b';
  const z = zemin(id, W, H, { rx: 28, fill: C.mavi, kenar: null });
  const bantY = H - 76;

  const ad = isaret(56, 52, 92, { zeminRenk: '#fff', cizgi: C.mavi }) + T(172, 126, 'Kripto Asistan', { size: 82, fill: '#fff', weight: 800, ls: -3 });
  const slogan = T(56, 218, M.slogan, { size: 46, fill: '#fff', weight: 500, ls: -0.8 });
  const sinir = T(56, 264, M.sinir, { size: 27, fill: '#dfe4ff', weight: 500 });

  const [sariCizgi, ...oteki] = haftaCizgileri(56, 900, 420);
  const uc = sariCizgi[sariCizgi.length - 1];
  const cizgiler =
    `<line x1="56" y1="420" x2="944" y2="420" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-dasharray="3 9"/>` +
    oteki
      .map((p) => {
        const u = p[p.length - 1];
        return `<path d="${yol(p)}" fill="none" stroke="#c3cdff" stroke-width="3" stroke-linejoin="round"/><circle cx="${r1(u[0])}" cy="${r1(u[1])}" r="6" fill="#c3cdff"/>`;
      })
      .join('') +
    `<path d="${yol(sariCizgi)}" fill="none" stroke="${C.sari}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle class="ping" cx="${r1(uc[0])}" cy="${r1(uc[1])}" r="26" fill="none" stroke="${C.sari}" stroke-width="3"/>` +
    `<circle cx="${r1(uc[0])}" cy="${r1(uc[1])}" r="12" fill="${C.sari}"/>`;

  // kayan sarı bant: özellikler
  let x = 0;
  let parca = '';
  for (const o of M.ozellikler) {
    parca += T(x, 0, o, { size: 29, fill: C.yazi, weight: 700 });
    x += tw(o, 29, 'sans', { kalin: true }) + 54;
  }
  const seritW = r1(x);
  const bant =
    `<rect y="${bantY}" width="${W}" height="76" fill="${C.sari}"/>` +
    `<g transform="translate(56 ${H - 28})"><g class="serit">${parca}<g transform="translate(${seritW} 0)">${parca}</g></g></g>`;

  return svg({
    w: W,
    h: H,
    id,
    title: 'Kripto Asistan',
    desc: M.baslikDesc,
    css: `.serit{animation:kay 46s linear infinite}@keyframes kay{to{transform:translateX(-${seritW}px)}}`,
    defs: z.defs,
    body: `<g clip-path="url(#${id}-c)">${z.alt}${cizgiler}${ad}${slogan}${sinir}${bant}</g>`,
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
  const yazi = ana ? '#fff' : C.yazi;
  const cizgi = ana ? '#fff' : C.mavi;
  const zeminRect = `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="20" fill="${ana ? C.mavi : C.kart}" stroke="${ana ? C.mavi : C.maviOrta}" stroke-width="2.5"/>`;
  return svg({
    w: W,
    h: H,
    id,
    title: metin,
    desc: metin,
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

function cizilen(pts, { renk = C.mavi, kalinlik = 3, gecikme = 0 } = {}) {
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
      defs: `<linearGradient id="${id}-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.mavi}" stop-opacity=".2"/><stop offset="1" stop-color="${C.mavi}" stop-opacity="0"/></linearGradient>`,
      svg:
        `<path d="${alan}" fill="url(#${id}-a)"/>` +
        `<line x1="36" y1="${esik}" x2="564" y2="${esik}" stroke="${C.kirmizi}" stroke-opacity=".75" stroke-width="2" stroke-dasharray="7 7"/>` +
        T(36, esik + 26, M.esik, { size: 18, fill: C.kirmizi, weight: 600 }) +
        cizilen(pts) +
        `<circle class="ping" cx="${r1(kx)}" cy="${esik}" r="16" fill="none" stroke="${C.kirmizi}" stroke-width="2"/>` +
        `<circle cx="${r1(kx)}" cy="${esik}" r="6.5" fill="${C.kirmizi}"/>`,
    };
  },

  // Üç manşet satırı sırayla gelir; ilki acil (köz rengi nokta).
  haber() {
    const satirlar = [
      { etiket: M.haber[0], renk: C.kirmizi, boy: 300, saat: '09:15' },
      { etiket: M.haber[1], renk: C.mavi, boy: 250, saat: '09:30' },
      { etiket: M.haber[2], renk: C.mavi, boy: 280, saat: '09:45' },
    ];
    let s = '';
    satirlar.forEach((r, i) => {
      const y = 82 + i * 42;
      const ew = tw(r.etiket, 16, 'sans', { kalin: true }) + 20;
      s +=
        `<g class="m${i + 1}">` +
        `<rect x="36" y="${y}" width="528" height="34" rx="8" fill="${C.acik}" stroke="${i === 0 ? C.kirmizi : C.cizgi}" stroke-opacity="${i === 0 ? 0.6 : 1}" stroke-width="1.5"/>` +
        `<rect x="48" y="${y + 7}" width="${r1(ew)}" height="20" rx="4" fill="none" stroke="${r.renk}" stroke-width="1.5"/>` +
        T(57, y + 22.5, r.etiket, { size: 16, fill: r.renk, weight: 600 }) +
        `<rect x="${r1(48 + ew + 14)}" y="${y + 13}" width="${r.boy}" height="8" rx="4" fill="${i === 0 ? C.gri : C.griAcik}" fill-opacity="${i === 0 ? 0.75 : 0.45}"/>` +
        T(552, y + 22.5, r.saat, { aile: 'mono', size: 16, fill: C.griAcik, anchor: 'end' }) +
        (i === 0 ? `<circle class="ping" cx="36" cy="${y}" r="13" fill="none" stroke="${C.kirmizi}" stroke-width="2"/><circle cx="36" cy="${y}" r="5.5" fill="${C.kirmizi}"/>` : '') +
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
    let mesaj = `<rect x="262" y="80" width="302" height="116" rx="14" fill="${C.acik}" stroke="${C.cizgi}" stroke-width="1.5"/>`;
    mesaj += T(282, 108, '08:00', { size: 18, fill: C.mavi, weight: 600 });
    mesaj += `<rect x="350" y="96" width="120" height="8" rx="4" fill="${C.gri}" fill-opacity=".6"/>`;
    [190, 230, 170, 210, 150].forEach((b, i) => {
      const y = 124 + i * 14;
      mesaj += `<circle cx="287" cy="${y + 3}" r="3" fill="${i < 2 ? C.mavi : C.maviSoluk}"/><rect x="298" y="${y}" width="${b}" height="6" rx="3" fill="${C.griAcik}" fill-opacity="${i < 2 ? 0.7 : 0.4}"/>`;
    });
    return {
      defs:
        `<linearGradient id="${id}-gun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sari}"/><stop offset="1" stop-color="${C.mavi}"/></linearGradient>` +
        `<clipPath id="${id}-u"><rect x="0" y="0" width="${KW}" height="${uy}"/></clipPath>`,
      css: `.gunes{animation:dog 9s cubic-bezier(.22,1,.36,1) infinite}@keyframes dog{0%{transform:translateY(44px);opacity:.3}35%,100%{transform:none;opacity:1}}`,
      svg:
        `<g clip-path="url(#${id}-u)"><g class="gunes"><path d="${isinlar}" stroke="${C.maviOrta}" stroke-width="3" stroke-linecap="round"/>` +
        `<circle cx="${ux}" cy="${uy}" r="50" fill="url(#${id}-gun)"/></g></g>` +
        `<line x1="36" y1="${uy}" x2="240" y2="${uy}" stroke="${C.maviOrta}" stroke-width="2"/>` +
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
          s += `<rect x="${x}" y="${y}" width="${boy}" height="${boy}" rx="6" fill="${C.mavi}"/><rect class="ping" x="${x - 6}" y="${y - 6}" width="${boy + 12}" height="${boy + 12}" rx="10" fill="none" stroke="${C.sari}" stroke-width="2"/>`;
        else if (es(bekleme)) s += `<rect x="${x + 1}" y="${y + 1}" width="${boy - 2}" height="${boy - 2}" rx="6" fill="${C.acik}" stroke="${C.kirmizi}" stroke-width="2"/>`;
        else if (es(dokum)) s += `<rect x="${x + 1}" y="${y + 1}" width="${boy - 2}" height="${boy - 2}" rx="6" fill="${C.acik}" stroke="${C.gri}" stroke-width="2" stroke-dasharray="4 3"/>`;
        else s += `<rect x="${x}" y="${y}" width="${boy}" height="${boy}" rx="6" fill="${C.acik}" stroke="${C.cizgiAcik}"/>`;
      }
    const lx = 330;
    const lejant = [
      [`<rect x="${lx}" y="90" width="18" height="18" rx="4" fill="${C.mavi}"/>`, M.plan[0], C.yazi, 105],
      [`<rect x="${lx + 1}" y="129" width="16" height="16" rx="4" fill="none" stroke="${C.kirmizi}" stroke-width="2"/>`, M.plan[1], C.yazi, 143],
      [`<rect x="${lx + 1}" y="167" width="16" height="16" rx="4" fill="none" stroke="${C.gri}" stroke-width="2" stroke-dasharray="4 3"/>`, M.plan[2], C.yazi, 181],
    ];
    for (const [isaret, metin, renk, y] of lejant) s += isaret + T(lx + 30, y, metin, { size: 19, fill: renk, weight: 600 });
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
      s += `<rect class="sut" style="animation-delay:${r1(i * 0.12)}s" x="${x}" y="${200 - h}" width="${bw}" height="${h}" rx="4" fill="${i === n - 1 ? C.sari : `url(#${id}-s)`}"/>`;
    }
    const lx = 362;
    const satir = [
      [M.birikim[0], 170],
      [M.birikim[1], 120],
      [M.birikim[2], 150],
    ];
    satir.forEach(([ad, boy], i) => {
      const y = 98 + i * 40;
      s += T(lx, y, ad, { size: 20, fill: C.griAcik, weight: 600 });
      s += `<rect x="${lx}" y="${y + 9}" width="${boy}" height="7" rx="3.5" fill="${i === 0 ? C.mavi : C.maviOrta}"/>`;
    });
    return {
      defs: `<linearGradient id="${id}-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.mavi}"/><stop offset="1" stop-color="${C.maviSoluk}"/></linearGradient>`,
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
    const nokta = (i, renk) => `<circle cx="${r1(kural[i][0])}" cy="${r1(kural[i][1])}" r="5.5" fill="${renk}" stroke="${C.kart}" stroke-width="2"/>`;
    return {
      svg:
        `<path d="${yol(tut)}" fill="none" stroke="${C.griAcik}" stroke-width="2.4" stroke-dasharray="6 6" stroke-linecap="round"/>` +
        cizilen(kural, { renk: C.mavi, kalinlik: 3.2 }) +
        nokta(0, C.sari) +
        nokta(cik, C.kirmizi) +
        nokta(gir, C.sari) +
        `<line x1="384" y1="78" x2="410" y2="78" stroke="${C.mavi}" stroke-width="3.2" stroke-linecap="round"/>` +
        T(418, 84, M.test[0], { size: 17, fill: C.yazi, weight: 600 }) +
        `<line x1="384" y1="104" x2="410" y2="104" stroke="${C.griAcik}" stroke-width="2.4" stroke-dasharray="6 5"/>` +
        T(418, 110, M.test[1], { size: 17, fill: C.gri, weight: 600 }),
    };
  },
};

const KARTLAR = ['fiyat', 'haber', 'ozet', 'plan', 'birikim', 'test'];

function kart(ad) {
  const [etiket, baslik, satir] = M.kartlar[ad];
  const k = { ad, etiket, baslik, satir };

  const id = `k${k.ad}`;
  const z = zemin(id, KW, KH, { rx: 24, fill: C.kart });
  const c = CIZIM[k.ad](id);
  const bs = sigdir(k.baslik, 50, KW - 72, 'sans', { kalin: true });
  const ss = sigdir(k.satir, 31, KW - 72, 'sans', { kalin: true });
  const ust = T(36, 52, k.etiket, { size: 24, fill: C.griAcik, weight: 500 });
  const alt =
    `<line x1="36" y1="226" x2="${KW - 36}" y2="226" stroke="${C.cizgi}" stroke-width="1.5"/>` +
    T(36, 286, k.baslik, { size: bs, weight: 800, ls: -1.5 }) +
    T(36, 330, k.satir, { aile: 'sans', size: ss, fill: C.gri, weight: 500 });
  return svg({
    w: KW,
    h: KH,
    id,
    title: k.baslik,
    desc: `${k.baslik}: ${k.satir}`,
    css: c.css || '',
    defs: z.defs + (c.defs || ''),
    body: `<g clip-path="url(#${id}-c)">${z.alt}${ust}${c.svg}${alt}</g>${z.ust}`,
  });
}

// ------------------------------------------------------------------ güven şeridi

function guven() {
  const W = 1000;
  const H = 250;
  const id = 'g';
  const z = zemin(id, W, H, { rx: 24, fill: C.kart });
  const simgeler = [
    `<path d="M-14 4l-6 6a7 7 0 0 0 10 10l6-6M14-4l6-6a7 7 0 0 0-10-10l-6 6"/><path d="M-5 5l10-10" stroke-opacity=".35"/>`,
    `<rect x="-14" y="-3" width="28" height="22" rx="5"/><path d="M-8-3v-6a8 8 0 0 1 16 0v6"/><circle cx="0" cy="8" r="2.5"/>`,
    `<path d="M-18 12l10-10 7 6 13-14"/><path d="M6-6h6v6"/>`,
  ];
  let s = '';
  const ogeler = M.guven.map(([baslik, alt], i) => ({ baslik, alt, simge: simgeler[i] }));
  ogeler.forEach((o, i) => {
    const cx = 167 + i * 333;
    const cy = 80;
    s +=
      `<circle cx="${cx}" cy="${cy}" r="40" fill="${C.acik}" stroke="${C.cizgi}" stroke-width="1.5"/>` +
      `<g transform="translate(${cx} ${cy})" fill="none" stroke="${C.mavi}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${o.simge}</g>` +
      `<line x1="${cx - 28}" y1="${cy + 28}" x2="${cx + 28}" y2="${cy - 28}" stroke="${C.kirmizi}" stroke-width="3" stroke-linecap="round"/>` +
      T(cx, 170, o.baslik, { aile: 'sans', size: sigdir(o.baslik, 33, 300, 'sans', { kalin: true }), fill: C.yazi, weight: 600, anchor: 'middle' }) +
      T(cx, 208, o.alt, { size: sigdir(o.alt, 25, 300, 'sans', { kalin: true }), fill: C.gri, anchor: 'middle' });
    if (i) s += `<line x1="${cx - 166}" y1="48" x2="${cx - 166}" y2="${H - 48}" stroke="${C.cizgi}" stroke-width="1.5"/>`;
  });
  return svg({
    w: W,
    h: H,
    id,
    title: M.neYapmaz,
    desc: M.guvenDesc,
    defs: z.defs,
    body: `<g clip-path="url(#${id}-c)">${z.alt}${s}</g>${z.ust}`,
  });
}

// ------------------------------------------------------------------ örnek sohbet

// Mesajlar botun kendi metinleridir (src/i18n.js); yalnızca rakamlar ve tarihler örnek.
// Baştaki emoji atılır: gömülü yazı tiplerinde yok, sistemden sisteme farklı görünür.
const emojisiz = (t) => t.replace(/^[\p{Extended_Pictographic}️\s]+/u, '');

// <b>…</b> içeren satırı kalın/ince parçalara ayırıp kelime kelime sarar.
function sar(metin, size, maxW) {
  const satirlar = [];
  for (const paragraf of metin.split('\n')) {
    if (!paragraf.trim()) {
      satirlar.push([]);
      continue;
    }
    const kelimeler = [];
    let kalin = false;
    for (const parca of paragraf.split(/(<\/?b>)/)) {
      if (parca === '<b>') kalin = true;
      else if (parca === '</b>') kalin = false;
      else for (const k of parca.split(/(\s+)/)) if (k) kelimeler.push({ k, kalin });
    }
    let satir = [];
    let w = 0;
    for (const p of kelimeler) {
      const pw = tw(p.k, size, 'sans', { kalin: p.kalin });
      if (satir.length && w + pw > maxW && p.k.trim()) {
        satirlar.push(satir);
        satir = [];
        w = 0;
      }
      if (!satir.length && !p.k.trim()) continue;
      satir.push(p);
      w += pw;
    }
    satirlar.push(satir);
  }
  return satirlar;
}

function sohbet() {
  const bot = strings('en');
  const W = 1000;
  const id = 's';
  const fs = 27;
  const lh = 39;
  const maxW = 640;
  const mesajlar = [
    { etiket: 'When the price moves', metin: `${emojisiz(bot.alertDown(bot.window.day, '8.2'))}\nbitcoin: €78,400\n\n${bot.alertNote}` },
    { etiket: 'Two days before your buy day', metin: emojisiz(bot.planSoon) },
    { sen: true, metin: '/buy 50' },
    { metin: bot.buySaved({ date: '2026-12-03', amount: '€50.00', qty: '0.000638 BTC', free: '2027-12-04' }) },
    { etiket: 'When a holding period ends', metin: emojisiz(bot.holdDone({ date: '2025-12-03', qty: '0.000611 BTC' })) },
  ];
  let y = 136;
  let govde = '';
  let css = '';
  const n = mesajlar.length;
  mesajlar.forEach((m, i) => {
    let g = '';
    if (m.etiket) {
      g += `<circle cx="48" cy="${y + 2}" r="5" fill="${i === 0 ? C.kirmizi : C.mavi}"/>` + T(62, y + 9, m.etiket, { size: 20, fill: C.griAcik, weight: 600 });
      y += 26;
    }
    if (m.sen) {
      const bw = tw(m.metin, 28, 'mono') + 48;
      g += `<rect x="${r1(W - 40 - bw)}" y="${y}" width="${r1(bw)}" height="58" rx="18" fill="${C.mavi}"/>` + T(W - 40 - 24, y + 39, m.metin, { aile: 'mono', size: 28, fill: '#fff', anchor: 'end' });
      y += 58;
    } else {
      const satirlar = sar(m.metin, fs, maxW);
      const enGenis = Math.max(...satirlar.map((s) => s.reduce((t, p) => t + tw(p.k, fs, 'sans', { kalin: p.kalin }), 0)));
      const bh = satirlar.length * lh + 30;
      g += `<rect x="40" y="${y}" width="${r1(enGenis + 52)}" height="${bh}" rx="18" fill="${C.acik}" stroke="${C.cizgi}" stroke-width="1.5"/>`;
      satirlar.forEach((s, j) => {
        if (!s.length) return;
        const ic = s.map((p) => (p.kalin ? `<tspan font-weight="700" fill="${C.yazi}">${esc(p.k)}</tspan>` : esc(p.k))).join('');
        g += `<text x="66" y="${r1(y + 15 + lh * (j + 0.75))}" class="sans" font-size="${fs}" fill="${C.gri}" xml:space="preserve">${ic}</text>`;
      });
      y += bh;
    }
    y += 30;
    const bas = Math.round(3 + i * 13);
    govde += `<g class="sm${i}">${g}</g>`;
    css += `.sm${i}{animation:sm${i} 20s cubic-bezier(.22,1,.36,1) infinite both}@keyframes sm${i}{0%,${bas}%{opacity:0;transform:translateY(14px)}${bas + 4}%,93%{opacity:1;transform:none}98%,100%{opacity:0}}`;
  });
  const H = y + 54;
  const z = zemin(id, W, H, { rx: 28, fill: C.kart });
  const ust =
    `<line x1="0" y1="96" x2="${W}" y2="96" stroke="${C.cizgi}" stroke-width="1.5"/>` +
    isaret(38, 20, 56) +
    T(112, 46, 'Kripto Asistan', { aile: 'sans', size: 30, weight: 600 }) +
    T(112, 76, 'bot · checks every 15 minutes', { size: 19, fill: C.griAcik, weight: 600 }) +
    `<circle class="ping" cx="${W - 60}" cy="48" r="16" fill="none" stroke="${C.mavi}" stroke-width="2"/><circle cx="${W - 60}" cy="48" r="6" fill="${C.mavi}"/>`;
  const alt = T(40, H - 24, 'Real bot messages; numbers and dates are examples.', { size: 22, fill: C.griAcik });
  return svg({
    w: W,
    h: H,
    id,
    title: 'Example messages',
    desc: mesajlar.map((m) => (m.sen ? `You: ${m.metin}` : `${m.etiket ? m.etiket.toLowerCase() + ': ' : ''}${m.metin.replace(/<[^>]+>/g, '').replace(/\n+/g, ' ')}`)).join(' / '),
    css,
    defs: z.defs,
    body: `<g clip-path="url(#${id}-c)">${z.alt}${ust}${govde}${alt}</g>${z.ust}`,
  });
}

// ------------------------------------------------------------------ nasıl çalışır

function akis() {
  const W = 1000;
  const H = 440;
  const id = 'a';
  const z = zemin(id, W, H, { rx: 24, fill: C.kart });
  const kaynaklar = [
    ['Prices', 'CoinGecko · Kraken'],
    ['News', '10 outlets + Binance'],
    ['Your plan', 'purchases you type'],
  ];
  const cx = 560;
  const cy = 210;
  let s = '';
  kaynaklar.forEach(([ad, alt], i) => {
    const y = 48 + i * 116;
    s +=
      `<rect x="40" y="${y}" width="270" height="92" rx="16" fill="${C.kart}" stroke="${C.cizgi}" stroke-width="1.5"/>` +
      T(66, y + 42, ad, { aile: 'sans', size: 31, weight: 600 }) +
      T(66, y + 72, alt, { size: sigdir(alt, 22, 224), fill: C.gri }) +
      `<path class="akan" d="M310 ${y + 46}C400 ${y + 46} 400 ${cy} ${cx - 86} ${cy}" fill="none" stroke="${C.mavi}" stroke-width="2.5" stroke-dasharray="8 10"/>`;
  });
  s +=
    `<circle cx="${cx}" cy="${cy}" r="86" fill="${C.kart}" stroke="${C.cizgi}" stroke-width="1.5"/>` +
    isaret(cx - 48, cy - 48, 96) +
    T(cx, cy + 128, 'Assistant', { size: 36, weight: 800, ls: -1, anchor: 'middle' }) +
    T(cx, cy + 162, 'every 15 minutes', { size: 23, fill: C.gri, anchor: 'middle' }) +
    `<path class="akan" d="M${cx + 86} ${cy}H736" fill="none" stroke="${C.mavi}" stroke-width="2.5" stroke-dasharray="8 10"/>` +
    `<rect x="736" y="${cy - 70}" width="224" height="140" rx="16" fill="${C.kart}" stroke="${C.maviOrta}" stroke-width="1.5"/>` +
    `<g transform="translate(760 ${cy - 46})" fill="none" stroke="${C.mavi}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${SIMGE.telegram}</g>` +
    T(804, cy - 20, 'Telegram', { aile: 'sans', size: 31, weight: 600 }) +
    T(760, cy + 26, 'one message, only', { size: 21, fill: C.gri }) +
    T(760, cy + 52, 'when it matters', { size: 21, fill: C.gri });
  return svg({
    w: W,
    h: H,
    id,
    title: 'How it works',
    desc: 'Prices (CoinGecko, Kraken), news (ten outlets and Binance announcements) and your own plan flow into the assistant, which checks every 15 minutes and sends you one Telegram message only when something matters.',
    css: `.akan{animation:akan 1.6s linear infinite}@keyframes akan{to{stroke-dashoffset:-36}}`,
    defs: z.defs,
    body: `<g clip-path="url(#${id}-c)">${z.alt}${s}</g>${z.ust}`,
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
    const aile = ['mono', 'sans'].find((a) => sinif.includes(a)) || 'sans';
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
  'dugme-site.svg': dugme('site', M.dugme.site, SIMGE.site, { ana: true }),
  'dugme-telegram.svg': dugme('telegram', M.dugme.telegram, SIMGE.telegram),
  'dugme-test.svg': dugme('test', M.dugme.test, SIMGE.test),
  'dugme-kur.svg': dugme('kur', M.dugme.kur, SIMGE.kur),
  'ne-yapmaz.svg': guven(),
  'sohbet.svg': sohbet(),
  'akis.svg': akis(),
};
KARTLAR.forEach((ad) => (dosyalar[`kart-${ad}.svg`] = kart(ad)));

mkdirSync(OUT, { recursive: true });
for (const [ad, metin] of Object.entries(gom(dosyalar))) {
  writeFileSync(join(OUT, ad), metin);
  console.log(`${ad.padEnd(22)} ${(Buffer.byteLength(metin) / 1024).toFixed(1)} KB`);
}
