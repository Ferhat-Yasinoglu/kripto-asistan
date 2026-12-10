// Betiksiz grafikler. Çizgiler SVG'dir (genişliğe göre esner, çizgi kalınlığı sabit kalır); eksen
// yazıları, alış/satış işaretleri ve «üzerine gelince değer» kutuları HTML'dir, böylece telefonda da
// okunaklı kalır. Üzerine gelme (ya da dokunma) yalnızca CSS ile çalışır. Grafikler her dilde soldan
// sağa akar. Buraya gelen bütün metinler çağıran tarafından kaçışlanmış olmalıdır.

const W = 1000;
const H = 1000;
const MAX_POINTS = 400;
const SLICES = 64;

const r1 = (v) => (Math.round(v * 10) / 10).toString();
const r2 = (v) => (Math.round(v * 100) / 100).toString();

// Çizilecek sıralar: çok uzun dizilerde eşit aralıklı örnekleme (son mum her zaman dahil).
function pick(n) {
  if (n <= MAX_POINTS) return null;
  const step = Math.ceil(n / MAX_POINTS);
  const out = [];
  for (let i = 0; i < n; i += step) out.push(i);
  if (out[out.length - 1] !== n - 1) out.push(n - 1);
  return out;
}

function niceTicks(min, max, log) {
  if (log) {
    const out = [];
    for (let p = Math.floor(Math.log10(min)); p <= Math.ceil(Math.log10(max)); p++) {
      for (const m of [1, 2, 5]) {
        const v = m * 10 ** p;
        if (v >= min && v <= max) out.push(v);
      }
    }
    if (out.length > 6) return out.filter((v) => Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-9);
    return out;
  }
  const span = max - min;
  if (!(span > 0)) return [min];
  const raw = span / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

// Seçenekler:
//   t: mum zamanları (saniye)            height: piksel
//   series: [{ values, cls, step?, area? }]   area: çizginin altı `areaTo` düzeyine kadar doldurulur
//   band: { upper, lower }               zones: [{ from, to }] (mum sıraları)
//   levels: [{ v, cls }]                 markers: [{ i, v, kind }]  kind: 'up' | 'dn' | 'dot'
//   log: 'auto' | true | false           fmtY: (v) => metin          fmtX: (saniye) => metin
//   tip: (i) => HTML                     include: eksene mutlaka girecek değerler
export function plot({ t, height = 220, series, band = null, zones = [], levels = [], markers = [], log = false, fmtY, fmtX, tip = null, include = [], areaTo = 0 }) {
  const n = t.length;
  let min = Infinity;
  let max = -Infinity;
  const see = (v) => {
    if (v === v && v !== Infinity && v !== -Infinity) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
  };
  for (const s of series) for (let i = 0; i < n; i++) see(s.values[i]);
  if (band) for (let i = 0; i < n; i++) { see(band.upper[i]); see(band.lower[i]); }
  for (const l of levels) see(l.v);
  for (const v of include) see(v);
  if (!(max >= min)) return '';
  const useLog = (log === true || (log === 'auto' && min > 0 && max / min > 20)) && min > 0;
  if (max === min) { max += Math.abs(max) * 0.05 || 1; min -= Math.abs(min) * 0.05 || 1; }
  const f = useLog ? Math.log : (v) => v;
  const pad = (f(max) - f(min)) * 0.06;
  // Sıfıra dayanan eksenlerde (yatırılan para, tepeden düşüş) sıfırın ötesine boşluk bırakılmaz.
  const lo = !useLog && min === 0 ? 0 : f(min) - pad;
  const hi = !useLog && max === 0 ? 0 : f(max) + pad;
  const X = (i) => (n > 1 ? (i / (n - 1)) * W : W / 2);
  const Y = (v) => (1 - (f(v) - lo) / (hi - lo)) * H;
  const idx = pick(n);
  const each = (fn) => {
    if (idx) for (const i of idx) fn(i);
    else for (let i = 0; i < n; i++) fn(i);
  };

  const line = (values, step) => {
    let d = '';
    let pen = false;
    each((i) => {
      const v = values[i];
      if (v !== v || (useLog && v <= 0)) { pen = false; return; }
      const x = r1(X(i));
      const y = Y(v);
      if (!pen) d += `M${x} ${r1(y)}`;
      else d += step ? `H${x}V${r1(y)}` : `L${x} ${r1(y)}`;
      pen = true;
    });
    return d;
  };

  let svg = '';
  const ticks = niceTicks(useLog ? Math.exp(lo) : lo, useLog ? Math.exp(hi) : hi, useLog);
  for (const v of ticks) svg += `<path class="gr" d="M0 ${r1(Y(v))}H${W}"/>`;
  for (const z of zones) {
    const x0 = X(z.from);
    svg += `<rect class="zn" x="${r1(x0)}" y="0" width="${r1(Math.max(1, X(z.to) - x0))}" height="${H}"/>`;
  }
  if (band) {
    let up = '';
    const down = [];
    each((i) => {
      if (band.upper[i] !== band.upper[i]) return;
      up += `${up ? 'L' : 'M'}${r1(X(i))} ${r1(Y(band.upper[i]))}`;
      down.push(`L${r1(X(i))} ${r1(Y(band.lower[i]))}`);
    });
    if (up) svg += `<path class="bd" d="${up}${down.reverse().join('')}Z"/>`;
  }
  for (const l of levels) svg += `<path class="lv ${l.cls || ''}" d="M0 ${r1(Y(l.v))}H${W}"/>`;
  for (const s of series) {
    const d = line(s.values, s.step);
    if (!d) continue;
    if (s.area) {
      let first = -1;
      let last = -1;
      each((i) => { if (s.values[i] === s.values[i]) { if (first < 0) first = i; last = i; } });
      svg += `<path class="ar ${s.cls}" d="${d}L${r1(X(last))} ${r1(Y(areaTo))}L${r1(X(first))} ${r1(Y(areaTo))}Z"/>`;
    }
    svg += `<path class="ln ${s.cls}" d="${d}"/>`;
  }

  let html = `<div class="plot" dir="ltr" style="height:${height}px"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${svg}</svg>`;
  for (const v of ticks) {
    const top = (Y(v) / H) * 100;
    if (top > 3 && top < 97) html += `<span class="yl" style="top:${r1(top)}%">${fmtY(v)}</span>`;
  }
  for (const m of markers) {
    if (!(m.v === m.v)) continue;
    html += `<i class="mk ${m.kind}" style="left:${r2((X(m.i) / W) * 100)}%;top:${r2((Y(m.v) / H) * 100)}%"></i>`;
  }
  if (tip) {
    const count = Math.min(n, SLICES);
    const width = 100 / count;
    for (let k = 0; k < count; k++) {
      const i = Math.min(n - 1, Math.round(((k + 0.5) * n) / count - 0.5));
      html += `<div class="sl${k >= count / 2 ? ' r' : ''}" style="left:${r2(k * width)}%;width:${r2(width)}%"><span class="tip">${tip(i)}</span></div>`;
    }
  }
  html += '</div><div class="xl" dir="ltr" aria-hidden="true">';
  const marks = n > 1 ? [0, 0.25, 0.5, 0.75, 1] : [0];
  for (const p of marks) html += `<span>${fmtX(t[Math.round(p * (n - 1))])}</span>`;
  return `${html}</div>`;
}

// Parametre ızgarası: her hücre renkli bir bağlantıdır. cells[y][x] = { text, href, v, own } | null.
// v: −1…1 arası renk şiddeti (eksi = zarar rengi, artı = altın).
export function heat({ xs, ys, cells, xTitle, yTitle, fmtAxis }) {
  // Izgara her dilde soldan sağa akar; eksen adları kendi yönünde kalsın diye yalıtılır.
  let html = `<div class="scroll" dir="ltr"><table class="heat"><caption><bdi>${yTitle}</bdi> ↓ · <bdi>${xTitle}</bdi> →</caption><thead><tr><td></td>`;
  for (const x of xs) html += `<th scope="col">${fmtAxis(x)}</th>`;
  html += '</tr></thead><tbody>';
  ys.forEach((y, a) => {
    html += `<tr><th scope="row">${fmtAxis(y)}</th>`;
    xs.forEach((x, b) => {
      const c = cells[a][b];
      if (!c) { html += '<td class="na" aria-hidden="true">·</td>'; return; }
      const alpha = r2(0.1 + Math.min(1, Math.abs(c.v)) * 0.55);
      const color = c.v < 0 ? `rgba(255,122,69,${alpha})` : `rgba(212,168,64,${alpha})`;
      html += `<td${c.own ? ' class="own"' : ''} style="background:${color}"><a href="${c.href}">${c.text}</a></td>`;
    });
    html += '</tr>';
  });
  return `${html}</tbody></table></div>`;
}
