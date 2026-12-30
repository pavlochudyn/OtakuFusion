import 'server-only';
import { unstable_cache } from 'next/cache';
import { createCatalog } from './catalog';

const LIMIT = 50;
const BATCH = 8;
// A sitemap file holds at most 50,000 addresses.
const MAX_PAGES = 900;

/** AniList ids of the anime with a Ukrainian translation. */
export async function readSitemapIds(base: string): Promise<string[]> {
  const catalog = createCatalog(base);
  const read = (page: number) =>
    catalog.browseLocal({ uk: 'true' }, page, LIMIT, 'score');
  const first = await read(1);
  const pages = Math.min(MAX_PAGES, Math.ceil(first.total / LIMIT));
  const ids = new Set(first.items.map((item) => item.id));
  for (let page = 2; page <= pages; page += BATCH) {
    const batch = Array.from(
      { length: Math.min(BATCH, pages - page + 1) },
      (_, i) => read(page + i)
    );
    for (const { items } of await Promise.all(batch))
      items.forEach((item) => ids.add(item.id));
  }
  return [...ids];
}

export const sitemapIds = unstable_cache(readSitemapIds, ['sitemap-ids-v1'], {
  revalidate: 86400,
});
