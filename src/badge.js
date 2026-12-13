// Canlı durum rozeti: GET /badge.svg → «LIVE · checked 4 min ago · 5 coins watched».
// README'de <img> olarak gösterilir; her açılışta zamanlayıcının son fiyat ölçümünden okunur.
// Kimseye ait bilgi içermez (kullanıcı sayısı da yok); betik ve dış kaynak yok.

const TEXT = {
  en: {
    live: 'LIVE',
    paused: 'PAUSED',
    setup: 'SETUP',
    ago: (m) => (m < 1 ? 'checked just now' : m < 60 ? `checked ${m} min ago` : `checked ${Math.floor(m / 60)} h ago`),
    coins: (n) => `${n} coins watched`,
    none: 'waiting for the first check',
  },
  tr: {
    live: 'CANLI',
    paused: 'DURDU',
    setup: 'KURULUM',
    ago: (m) => (m < 1 ? 'az önce baktı' : m < 60 ? `${m} dk önce baktı` : `${Math.floor(m / 60)} sa önce baktı`),
    coins: (n) => `${n} coin izleniyor`,
    none: 'ilk ölçüm bekleniyor',
  },
  de: {
    live: 'LIVE',
    paused: 'PAUSE',
    setup: 'SETUP',
    ago: (m) => (m < 1 ? 'gerade geprüft' : m < 60 ? `vor ${m} Min. geprüft` : `vor ${Math.floor(m / 60)} Std. geprüft`),
    coins: (n) => `${n} Coins im Blick`,
    none: 'erste Messung steht aus',
  },
};

// Zamanlayıcı çeyrek saatte bir ölçer; üç tur kaçarsa rozet «durdu» der.
const STALE_MIN = 45;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function badgeSvg(snapshot, now, lang = 'en') {
  const t = TEXT[lang] || TEXT.en;
  const at = Number(snapshot?.at);
  const count = snapshot?.coins ? Object.keys(snapshot.coins).length : 0;
  let state = 'setup';
  let detail = t.none;
  if (at > 0 && count) {
    const min = Math.max(0, Math.floor((now - at) / 60000));
    state = min > STALE_MIN ? 'paused' : 'live';
    detail = `${t.ago(min)} · ${t.coins(count)}`;
  }
  const label = t[state];
  // Eş aralıklı yazı: harf başına 0,6 em; textLength genişliği her yazı tipinde sabitler.
  const cw = 13 * 0.6;
  const lw = Math.round(label.length * cw + 40);
  const dw = Math.round([...detail].length * cw + 24);
  const W = lw + dw;
  const live = state === 'live';
  const dot = live ? '#ffd36e' : state === 'paused' ? '#ff7a45' : '#8a7e64';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="28" viewBox="0 0 ${W} 28" role="img" aria-label="${esc(`${label}: ${detail}`)}">` +
    `<title>${esc(`${label}: ${detail}`)}</title>` +
    `<style>text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'DejaVu Sans Mono',monospace;font-size:13px}` +
    `.p{transform-box:fill-box;transform-origin:center;animation:p 2.4s ease-out infinite;opacity:0}` +
    `@keyframes p{0%{opacity:.9;transform:scale(.5)}70%,100%{opacity:0;transform:scale(1.8)}}` +
    `@media (prefers-reduced-motion:reduce){.p{animation:none}}</style>` +
    `<rect x=".5" y=".5" width="${W - 1}" height="27" rx="13.5" fill="#1a1712" stroke="#2e281b"/>` +
    `<path d="M14 .5H${lw}V27.5H14A13.5 13.5 0 0 1 14 .5Z" fill="#0a0a0c"/>` +
    `<line x1="${lw}" y1="1" x2="${lw}" y2="27" stroke="#2e281b"/>` +
    (live ? `<circle class="p" cx="16" cy="14" r="5" fill="none" stroke="${dot}" stroke-width="1.5"/>` : '') +
    `<circle cx="16" cy="14" r="4" fill="${dot}"/>` +
    `<text x="28" y="18.5" fill="${live ? '#ffd36e' : '#bfb293'}" textLength="${Math.round(label.length * cw)}" lengthAdjust="spacingAndGlyphs" font-weight="700">${esc(label)}</text>` +
    `<text x="${lw + 12}" y="18.5" fill="#f7f0df" textLength="${Math.round([...detail].length * cw)}" lengthAdjust="spacingAndGlyphs">${esc(detail)}</text>` +
    `</svg>`;
}
