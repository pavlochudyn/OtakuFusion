import { afterEach, expect, it, vi } from 'vitest';
import { readSitemapIds } from './sitemap-ids';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
afterEach(() => vi.unstubAllGlobals());

const row = (id: number, genres: string[] = []) => ({
  anilist_id: id,
  title_en: 'Title ' + id,
  genres,
  teams: [],
});

it('reads every page once and skips blocked titles', async () => {
  const seen: string[] = [];
  vi.stubGlobal('fetch', async (url: URL) => {
    const page = Number(url.searchParams.get('page'));
    seen.push(url.searchParams.get('uk') + ':' + page);
    return Response.json({
      total: 501,
      items: page === 3 ? [row(3), row(99, ['Hentai'])] : [row(page)],
    });
  });
  const ids = await readSitemapIds('http://127.0.0.1:4000');
  expect(ids).toHaveLength(11);
  expect(ids).not.toContain('99');
  expect(new Set(seen).size).toBe(11);
  expect(seen[0]).toBe('true:1');
});

it('fails as a whole, so a partial list is never cached', async () => {
  vi.stubGlobal('fetch', async (url: URL) =>
    url.searchParams.get('page') === '2'
      ? new Response(null, { status: 503 })
      : Response.json({ total: 150, items: [row(1)] })
  );
  await expect(readSitemapIds('http://127.0.0.1:4000')).rejects.toThrow();
});
