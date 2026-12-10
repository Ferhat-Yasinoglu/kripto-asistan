// Haberler: RSS/Atom beslemeleri. Bağımlılık olmasın diye küçük bir ayrıştırıcı; beslemelerden yalnızca
// başlık, bağlantı ve tarih alınır. Besleme içeriği güvenilmez veridir: asla komut olarak yorumlanmaz.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decode(text) {
  return String(text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Number.parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

const tag = (block, name) => block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1] ?? '';

export function parseFeed(xml, source) {
  const items = [];
  const blocks = String(xml || '').match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  for (const block of blocks) {
    const title = decode(tag(block, 'title')).slice(0, 300);
    let link = decode(tag(block, 'link'));
    if (!link) link = block.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '';
    if (!title || !/^https:\/\//.test(link)) continue;
    const when = Date.parse(decode(tag(block, 'pubDate') || tag(block, 'published') || tag(block, 'updated')));
    const id = decode(tag(block, 'guid') || tag(block, 'id')) || link;
    items.push({ id, title, link, at: Number.isFinite(when) ? when : null, source });
  }
  return items;
}

// Binance duyuruları RSS sunmaz; duyuru sayfasının kullandığı herkese açık JSON okunur.
export function parseBinance(body, catalog) {
  const lists = (body?.data?.catalogs || []).flatMap((c) => c?.articles || []);
  return lists
    .filter((a) => a && typeof a.title === 'string' && /^[A-Za-z0-9]{8,64}$/.test(String(a.code || '')))
    .map((a) => ({
      id: `binance:${a.code}`,
      title: decode(a.title).slice(0, 300),
      link: `https://www.binance.com/en/support/announcement/${a.code}`,
      at: Number.isFinite(a.releaseDate) ? a.releaseDate : null,
      source: catalog === '161' ? 'binance · delisting' : 'binance',
    }));
}

async function fetchOne(feed, fetcher) {
  const binance = feed.match(/^binance:(\d+)$/);
  if (binance) {
    const url = `https://www.binance.com/bapi/apex/v1/public/apex/cms/article/list/query?type=1&pageNo=1&pageSize=15&catalogId=${binance[1]}`;
    const res = await fetcher(url, { headers: { accept: 'application/json', 'user-agent': 'kripto-asistan' } });
    if (!res.ok) return { feed, ok: false, items: [] };
    return { feed, ok: true, items: parseBinance(await res.json(), binance[1]) };
  }
  const res = await fetcher(feed, { headers: { 'user-agent': 'kripto-asistan', accept: 'application/rss+xml, application/atom+xml, text/xml' } });
  if (!res.ok) return { feed, ok: false, items: [] };
  return { feed, ok: true, items: parseFeed(await res.text(), new URL(feed).hostname.replace(/^www\./, '')) };
}

// Verilen kaynakları okur. Dönen: { items, report: [{ feed, ok, count }] } — hata ayrıntısı dışarı verilmez.
export async function fetchFeeds(feeds, fetcher = fetch) {
  const results = await Promise.all(feeds.map((feed) => fetchOne(feed, fetcher).catch(() => ({ feed, ok: false, items: [] }))));
  return { items: results.flatMap((r) => r.items), report: results.map((r) => ({ feed: r.feed, ok: r.ok, count: r.items.length })) };
}

export async function fetchNews(cfg, fetcher = fetch) {
  return (await fetchFeeds(cfg.feeds, fetcher)).items;
}

// Bir turda okunacak kaynak grubu. Ücretsiz Cloudflare planı bir çalıştırmada 50 dış istekle sınırlıdır;
// bildirimlere yer kalsın diye kaynaklar en çok `size`'lık gruplara bölünür ve turlar sırayla dolaşır.
export function feedGroup(feeds, turn, size = 5) {
  const groups = Math.max(1, Math.ceil(feeds.length / size));
  const index = ((turn % groups) + groups) % groups;
  return feeds.filter((_, i) => i % groups === index);
}

// Sonu boşlukla biten anahtar tam sözcük olarak, öbürleri sözcük başı olarak aranır
// («hack» → hacked, hackers; «ban » → ban ama bank değil).
export function matches(title, keyword) {
  const text = ` ${String(title).toLowerCase().replace(/[^\p{L}\p{N}-]+/gu, ' ')} `;
  const word = keyword.trim().replace(/[^\p{L}\p{N}-]+/gu, ' ');
  if (!word) return false;
  return keyword.endsWith(' ') ? text.includes(` ${word} `) : text.includes(` ${word}`);
}

export const isWatched = (item, watch) => watch.some((k) => matches(item.title, k));

// 2: hemen bildirilir · 1: özette öne alınır · 0: sıradan. Binance'in listeden çıkarma duyuruları her zaman 2'dir.
export function levelOf(item, cfg) {
  if (item.source === 'binance · delisting' || cfg.critical.some((k) => matches(item.title, k))) return 2;
  return isWatched(item, cfg.watch) ? 1 : 0;
}

// Görülmemiş ve son `maxAgeDays` gün içindeki haberleri seçer; izlenen kelimeler öne alınır.
export function selectNews(items, seen, cfg, now, { maxAgeDays = 7, limit = 6 } = {}) {
  const seenSet = new Set(seen);
  const titles = new Set();
  const fresh = items.filter((it) => {
    if (seenSet.has(it.id)) return false;
    if (it.at != null && now - it.at > maxAgeDays * 86400000) return false;
    const key = it.title.toLowerCase();
    if (titles.has(key)) return false;
    titles.add(key);
    return true;
  });
  const ranked = fresh
    .map((it) => ({ ...it, level: levelOf(it, cfg) }))
    .map((it) => ({ ...it, watched: it.level > 0 }))
    .sort((a, b) => b.level - a.level || (b.at ?? 0) - (a.at ?? 0));
  return { watched: ranked.filter((it) => it.watched).slice(0, limit), top: ranked.slice(0, limit), all: ranked };
}
