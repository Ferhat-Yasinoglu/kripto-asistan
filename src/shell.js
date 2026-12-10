// Sayfaların ortak kabuğu: tasarım değişkenleri, pusula işareti, üst çubuk ve alt bilgi.
// Tanıtım sayfası (site.js) ve test masası (backtest/page.js) aynı kabuğu kullanır.

import { esc } from './i18n.js';

export const NAME = 'Kripto Asistan';
export const REPO = 'https://github.com/Ferhat-Yasinoglu/kripto-asistan';
export const attr = (s) => esc(s).replace(/"/g, '&quot;');

// Pusula işareti: dış halka ağır ağır döner, ibre kuzeyi arar gibi salınır (yalnızca transform).
export const MARK = '<svg class="mark" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true"><g class="ring"><circle cx="24" cy="24" r="21" stroke="#8c6a1e"/><path d="M24 1v5M24 42v5M1 24h5M42 24h5" stroke="#d4a840"/><path d="M7.7 7.7l2.5 2.5M37.8 37.8l2.5 2.5M40.3 7.7l-2.5 2.5M10.2 37.8l-2.5 2.5" stroke="#6b4a12"/></g><circle cx="24" cy="24" r="16.5" stroke="#2e281b"/><g class="needle"><path d="m24 9 4 15-4 15-4-15z" fill="#1a1712" stroke="#8c6a1e"/><path d="m24 9 4 15h-8z" fill="#ffd36e"/></g><circle cx="24" cy="24" r="1.6" fill="#040405" stroke="#ffd36e"/></svg>';

export const NAMES = { tr: 'Türkçe', de: 'Deutsch', en: 'English', fa: 'فارسی' };

// Hareket kuralları Pusula'nın tanıtım sayfasındaki gibidir: yalnızca transform ve opacity oynar,
// parlamalar hareket etmez, «hareketi azalt» tercihi her şeyi durdurur. Betik yoktur.
export const CSS = `
:root{color-scheme:dark;--void:#040405;--hull:#0a0a0c;--deck:#111013;--bezel:#1a1712;--rule:#2e281b;--rule-soft:#1d1a13;--graticule:rgba(212,168,64,.07);--gold-deep:#6b4a12;--gold-lo:#8c6a1e;--gold:#d4a840;--gold-hi:#ffd36e;--foam:#f7f0df;--mist:#bfb293;--mist-dim:#8a7e64;--ember:#ff7a45;--serif:ui-serif,"New York","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,Roboto,sans-serif;--mono:ui-monospace,"JetBrains Mono","Fira Code","SF Mono",Menlo,Consolas,monospace;--ease:cubic-bezier(.16,1,.3,1)}
*{box-sizing:border-box}
html{background:var(--void);overflow-x:clip}
body{margin:0;background:var(--void);color:var(--foam);font:16px/1.6 var(--sans);-webkit-font-smoothing:antialiased;position:relative;isolation:isolate;min-height:100vh;overflow-x:hidden}
body::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(to right,var(--graticule) 1px,transparent 1px),linear-gradient(to bottom,var(--graticule) 1px,transparent 1px);background-size:48px 48px}
body::before{content:"";position:absolute;inset:0 0 auto;height:44rem;z-index:-1;pointer-events:none;background:radial-gradient(60rem 30rem at 50% -8rem,rgba(212,168,64,.14),transparent 70%);animation:breathe 7s ease-in-out infinite alternate}
main{max-width:72rem;margin:0 auto;padding:0 16px}
.bar{display:flex;align-items:center;gap:12px;padding:18px 0;border-bottom:1px solid var(--rule-soft);position:relative;overflow-x:clip}
.bar::after{content:"";position:absolute;inset-inline-start:0;bottom:0;width:120px;height:1px;background:linear-gradient(90deg,transparent,var(--gold-hi),transparent);animation:comet 9s linear infinite}
.bar b{font:500 1.25rem/1 var(--serif);letter-spacing:-.01em}
.mark{flex:none}
.mark .ring{transform-origin:24px 24px;animation:spin 60s linear infinite}
.mark .needle{transform-origin:24px 24px;animation:seek 6s ease-in-out infinite}
.bar .nv{font:12px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;text-decoration:none;color:var(--gold-hi);padding:9px 12px;border-radius:999px;border:1px solid var(--gold-lo);background:var(--bezel);white-space:nowrap}
.bar .nv:hover{border-color:var(--gold-hi)}
.langs{margin-inline-start:auto;display:flex;gap:4px}
.langs a{font:12px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;text-decoration:none;color:var(--mist);padding:9px 10px;border-radius:999px;border:1px solid transparent;transition:color .18s,border-color .18s}
.langs a:hover{color:var(--gold-hi);border-color:var(--rule)}
.langs a[aria-current]{color:var(--gold-hi);border-color:var(--gold-lo);background:var(--bezel)}
.kicker{font:12px/1.4 var(--mono);font-variant-numeric:tabular-nums;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin:0}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,26rem);gap:56px;align-items:center;padding:72px 0 56px;position:relative}
.hero>div>*{animation:rise .9s var(--ease) backwards}
.hero>div>:nth-child(2){animation-delay:.08s}.hero>div>:nth-child(3){animation-delay:.16s}.hero>div>:nth-child(4){animation-delay:.24s}.hero>div>:nth-child(5){animation-delay:.32s}.hero>div>:nth-child(6){animation-delay:.4s}
h1{font:500 clamp(2.375rem,.95rem + 5.8vw,5.25rem)/.98 var(--serif);letter-spacing:-.02em;text-wrap:balance;margin:16px 0 20px}
.italic{font:italic clamp(1.125rem,.9rem + 1vw,1.6rem)/1.2 var(--serif);color:var(--gold-hi);margin:0 0 24px;text-wrap:balance}
.lead{font-size:clamp(1rem,.94rem + .3vw,1.125rem);color:var(--mist);max-width:40rem;margin:0 0 32px;text-wrap:pretty}
.cta{position:relative;display:inline-flex;align-items:center;gap:10px;min-height:48px;padding:12px 26px;border-radius:999px;background:linear-gradient(180deg,var(--gold-hi),var(--gold));color:#1a1206;font-weight:650;text-decoration:none;transition:transform .18s var(--ease)}
.cta::before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 1px rgba(255,211,110,.5),0 8px 32px -8px rgba(212,168,64,.75);animation:pulse 3.2s ease-in-out infinite}
.cta:hover{transform:translateY(-2px)}
.cta:active{transform:translateY(0) scale(.98)}
.cta .arr{display:inline-block;transition:transform .18s var(--ease)}
.cta:hover .arr{transform:translateX(4px)}
[dir=rtl] .bar::after{animation-name:cometr}
[dir=rtl] .cta .arr{transform:scaleX(-1)}
[dir=rtl] .cta:hover .arr{transform:scaleX(-1) translateX(4px)}
.cta:focus-visible,a:focus-visible{outline:none;box-shadow:0 0 0 2px var(--void),0 0 0 4px var(--gold-hi)}
.hint{font-size:.875rem;color:var(--mist-dim);margin:16px 0 0;max-width:34rem}
.panel{position:relative;background:var(--deck);border:1px solid var(--rule);border-radius:20px;padding:24px;box-shadow:0 24px 64px -28px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,228,160,.06)}
.panel::before{--b:10px;--c:var(--gold);content:"";position:absolute;inset:-1px;pointer-events:none;background:linear-gradient(var(--c),var(--c)) top left/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) top left/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) top right/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) top right/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) bottom left/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) bottom left/1px var(--b) no-repeat,linear-gradient(var(--c),var(--c)) bottom right/var(--b) 1px no-repeat,linear-gradient(var(--c),var(--c)) bottom right/1px var(--b) no-repeat;transition:transform .7s var(--ease)}
.panel:hover::before{transform:scale(1.025)}
.chat{display:flex;flex-direction:column;gap:10px;padding:18px;animation:rise 1s var(--ease) .3s backwards}
.chat .head{display:flex;align-items:center;gap:10px;padding-bottom:14px;border-bottom:1px solid var(--rule);font:12px/1 var(--mono);letter-spacing:.06em;color:var(--mist)}
.dot{position:relative;flex:none;width:9px;height:9px;border-radius:50%;background:var(--gold-hi)}
.dot::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1px solid var(--gold-hi);animation:ping 2.4s ease-out infinite}
.b{max-width:88%;padding:10px 14px;border-radius:14px;border:1px solid var(--rule);background:var(--bezel);font-size:.9375rem;line-height:1.45;white-space:pre-line;animation:12s linear infinite both}
.b b{font-weight:650}
.b.u{align-self:flex-end;background:rgba(212,168,64,.16);border-color:var(--gold-lo);color:var(--gold-hi);font:.875rem/1.45 var(--mono);direction:ltr}
.b:nth-of-type(2){animation-name:m1}.b:nth-of-type(3){animation-name:m2}.b:nth-of-type(4){animation-name:m3}.b:nth-of-type(5){animation-name:m4}
.live{margin:0 0 8px;border:1px solid var(--rule);border-radius:20px;background:var(--hull);overflow:hidden;position:relative}
.live::after{content:"";position:absolute;top:0;bottom:0;width:30%;inset-inline-start:0;background:linear-gradient(90deg,transparent,rgba(255,211,110,.07),transparent);animation:sweep 6s cubic-bezier(.37,0,.63,1) infinite;pointer-events:none}
.live table{width:100%;border-collapse:collapse}
.live th,.live td{padding:13px 22px;text-align:start;border-top:1px solid var(--rule-soft)}
.live thead th{border-top:0;font:12px/1.3 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--mist-dim);font-weight:400}
.live thead th:first-child{color:var(--gold-hi);letter-spacing:.14em;white-space:nowrap}
.live thead .dot{display:inline-block;margin-inline-end:10px;vertical-align:middle}
.live tbody th{font:600 .9375rem/1 var(--mono);letter-spacing:.06em;color:var(--gold)}
.live .n{display:inline-block;font:600 clamp(.95rem,.8rem + .6vw,1.3rem)/1.1 var(--mono);font-variant-numeric:tabular-nums;color:var(--foam);direction:ltr;unicode-bidi:isolate;white-space:nowrap}
.live .n small{font-size:.7em;color:var(--gold)}
.live tbody tr{transition:background-color .18s}
.live tbody tr:hover{background:rgba(212,168,64,.05)}
.mood{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.mood span{display:inline-flex;align-items:baseline;gap:8px;padding:9px 14px;border:1px solid var(--rule);border-radius:999px;background:var(--hull);font-size:.875rem;color:var(--mist)}
.mood i{font-style:normal}
.mood .n{font:600 .9375rem/1 var(--mono);color:var(--foam);direction:ltr;unicode-bidi:isolate}
.mood .n small{font-size:.7em;color:var(--gold)}
.livenote{font:12px/1.4 var(--mono);color:var(--mist-dim);margin:0 0 8px;letter-spacing:.04em}
.tick{overflow:hidden;border-block:1px solid var(--rule-soft);margin:40px 0 0;padding:14px 0;direction:ltr;mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.tick div{display:flex;gap:40px;width:max-content;animation:marquee 38s linear infinite}
.tick span{font:12px/1 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--mist-dim);white-space:nowrap;display:flex;align-items:center;gap:40px}
.tick span::after{content:"";width:5px;height:5px;transform:rotate(45deg);background:var(--gold-lo)}
section{padding:56px 0;border-top:1px solid var(--rule-soft)}
.tick+section{border-top:0}
h2{font:500 clamp(1.75rem,1.25rem + 2vw,2.75rem)/1.04 var(--serif);letter-spacing:-.02em;margin:10px 0 28px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.grid .panel{transition:transform .28s var(--ease),border-color .28s}
.grid .panel:hover{transform:translateY(-4px);border-color:var(--gold-lo)}
.panel .no{font:600 13px/1 var(--mono);letter-spacing:.06em;color:var(--gold-lo);font-variant-numeric:tabular-nums}
.panel h3{font:600 1.25rem/1.25 var(--sans);margin:14px 0 8px}
.panel p{margin:0;color:var(--mist)}
.cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px}
ul{margin:0;padding:0;list-style:none}
li{position:relative;padding-block:14px;padding-inline-start:30px;border-top:1px solid var(--rule);color:var(--mist)}
li:last-child{border-bottom:1px solid var(--rule)}
li::before{position:absolute;inset-inline-start:2px;top:14px;font:600 13px/1.85 var(--mono)}
.nots li::before{content:"✕";color:var(--ember)}
.data li::before{content:"—";color:var(--gold)}
.note{margin:20px 0 0;padding:14px 18px;border:1px dashed var(--gold-lo);border-radius:12px;background:var(--bezel);color:var(--foam);font-size:.9375rem}
footer{margin-top:16px;background:var(--hull);border-top:1px solid var(--rule)}
footer div{max-width:72rem;margin:0 auto;padding:32px 16px 40px;color:var(--mist-dim);font-size:.875rem}
footer p{margin:0 0 6px}
a{color:var(--gold-hi)}
:lang(fa){letter-spacing:0!important;font-style:normal!important}
:lang(fa) h1,:lang(fa) h2,:lang(fa) .bar b,:lang(fa) .italic{font-family:var(--sans);font-weight:700}
:lang(fa) h1{line-height:1.25}
:lang(fa) .kicker,:lang(fa) .tick span,:lang(fa) .live thead th,:lang(fa) .chat .head,:lang(fa) .livenote,:lang(fa) .italic,:lang(fa) .bar .nv{font-family:var(--sans)}
:lang(fa) .kicker,:lang(fa) .tick span,:lang(fa) .live thead th{font-size:13px}
@keyframes rise{from{opacity:0;transform:translateY(18px)}}
@keyframes breathe{from{opacity:.55}to{opacity:1}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes seek{0%,100%{transform:rotate(-7deg)}22%{transform:rotate(9deg)}45%{transform:rotate(-3deg)}68%{transform:rotate(5deg)}85%{transform:rotate(-1deg)}}
@keyframes comet{from{transform:translateX(-140px)}to{transform:translateX(min(100vw,72rem))}}
@keyframes cometr{from{transform:translateX(140px)}to{transform:translateX(max(-100vw,-72rem))}}
@keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes ping{from{opacity:.9;transform:scale(.4)}to{opacity:0;transform:scale(1.5)}}
@keyframes sweep{from{transform:translateX(-120%)}to{transform:translateX(460%)}}
@keyframes marquee{to{transform:translateX(-50%)}}
@keyframes m1{0%,3%{opacity:0;transform:translateY(8px)}7%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@keyframes m2{0%,18%{opacity:0;transform:translateY(8px)}22%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@keyframes m3{0%,36%{opacity:0;transform:translateY(8px)}40%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@keyframes m4{0%,50%{opacity:0;transform:translateY(8px)}54%,93%{opacity:1;transform:none}98%,100%{opacity:0}}
@supports (animation-timeline:view()){
.reveal{animation:rise linear both;animation-timeline:view();animation-range:entry 0% entry 55%}
}
@media (min-width:40rem){main,footer div{padding-left:24px;padding-right:24px}}
@media (min-width:64rem){main,footer div{padding-left:32px;padding-right:32px}.hero{padding:104px 0 72px}section{padding:80px 0}}
@media (max-width:60rem){.hero{grid-template-columns:1fr;gap:40px;padding:48px 0 40px}.chat{max-width:30rem}}
@media (max-width:44rem){.grid,.cols{grid-template-columns:1fr}.cols{gap:40px}.live th,.live td{padding:12px 10px}.live th:first-child{padding-inline-start:16px}.langs a{padding:9px 7px}.bar b{display:none}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;
