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

export async function fetchNews(cfg, fetcher = fetch) {
  const results = await Promise.allSettled(cfg.feeds.map(async (url) => {
    const res = await fetcher(url, { headers: { 'user-agent': 'kripto-asistan', accept: 'application/rss+xml, application/atom+xml, text/xml' } });
    if (!res.ok) return [];
    return parseFeed(await res.text(), new URL(url).hostname.replace(/^www\./, ''));
  }));
  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

export const isWatched = (item, watch) => watch.some((k) => item.title.toLowerCase().includes(k));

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
    .map((it) => ({ ...it, watched: isWatched(it, cfg.watch) }))
    .sort((a, b) => Number(b.watched) - Number(a.watched) || (b.at ?? 0) - (a.at ?? 0));
  return { watched: ranked.filter((it) => it.watched).slice(0, limit), top: ranked.slice(0, limit), all: fresh };
}
