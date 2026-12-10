// Test masasının sayı biçimleri. Biçimleyiciler bir kez kurulur: sayfada yüzlerce sayı vardır ve her
// biri için yeniden kurmak işlemci süresini boşa harcar. Farsçada da Latin rakam kullanılır (sitenin
// geri kalanıyla aynı). currency boşsa (yüklenen dosya) para birimi simgesi yazılmaz.

const LOCALE = { tr: 'tr-TR', en: 'en-GB', de: 'de-DE', fa: 'fa-IR-u-nu-latn' };

export function makeFormat(lang, currency) {
  const locale = LOCALE[lang] || LOCALE.tr;
  const fixed = (digits) => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const coin = (digits) => (currency
    ? new Intl.NumberFormat(locale, { style: 'currency', currency: currency.toUpperCase(), minimumFractionDigits: digits, maximumFractionDigits: digits })
    : fixed(digits));
  const m0 = coin(0);
  const m2 = coin(2);
  const m4 = coin(4);
  const n0 = fixed(0);
  const n1 = fixed(1);
  const n2 = fixed(2);
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  const units = new Intl.NumberFormat(locale, { maximumFractionDigits: 6 });
  // İşaretle sayının arasına «birleştirici» konur: satır sonunda «−» tek başına kalmasın.
  const J = '\u2060';
  const sign = (v) => (v > 0 ? `+${J}` : v < 0 ? `−${J}` : '');
  const wrap = (text) => (lang === 'tr' ? `%${text}` : lang === 'de' ? `${text} %` : `${text}%`);

  const money = (v) => {
    if (!Number.isFinite(v)) return '—';
    const a = Math.abs(v);
    return (a >= 1000 ? m0 : a >= 1 || a === 0 ? m2 : m4).format(v).replace('-', `−${J}`);
  };
  // Oran (0,12) → yüzde metni. signed: artı/eksi işareti yazılsın mı.
  const pct = (v, signed = true) => {
    if (!Number.isFinite(v)) return v === Infinity ? '∞' : '—';
    const p = Math.abs(v * 100);
    const body = (p >= 1000 ? n0 : n1).format(p);
    return `${signed ? sign(v) : v < 0 ? `−${J}` : ''}${wrap(body)}`;
  };
  // Dar hücreler için: büyük yüzdelerde ondalık yok.
  const pctShort = (v) => {
    if (!Number.isFinite(v)) return '—';
    const p = Math.abs(v * 100);
    return `${sign(v)}${wrap((p >= 10 ? n0 : n1).format(p))}`;
  };
  const ratio = (v) => (Number.isFinite(v) ? n2.format(v).replace('-', `−${J}`) : v === Infinity ? '∞' : v === -Infinity ? '−∞' : '—');
  const int = (v) => (Number.isFinite(v) ? n0.format(v) : '—');
  const one = (v) => (Number.isFinite(v) ? n1.format(v) : '—');
  const short = (v) => (Number.isFinite(v) ? compact.format(v) : '');
  const qty = (v) => (Number.isFinite(v) ? units.format(v) : '—');
  return { money, pct, pctShort, ratio, int, one, short, qty };
}
