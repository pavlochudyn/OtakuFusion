import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { beforeAll, afterAll, it, expect } from 'vitest';
import { syncTitle } from '../../../catalog/import.mjs';
import { catalogResponse } from './api';
const db = new PGlite();
const media = {
  id: 1535,
  title: { romaji: 'Death Note' },
  genres: ['Mystery'],
  episodes: 37,
};
const local = {
  id: 4891,
  anilist_id: 1535,
  title_ukrainian: 'Зошит смерті',
  has_ukrainian_dub: true,
  dubbing_studios: [{ name: 'Team' }],
};
const sync = (items: unknown[]) =>
  syncTitle(db, 1535, async (url: string) =>
    url.includes('graphql.anilist.co') ? { data: { Media: media } } : { items }
  );
const get = (path: string, q = '') =>
  catalogResponse(db, path.split('/'), new URLSearchParams(q));
beforeAll(async () => {
  await db.exec(await readFile('catalog/schema.sql', 'utf8'));
  await sync([local]);
  await sync([{ ...local, anilist_id: 88 }]);
}, 20000);
afterAll(async () => {
  await db.close();
});
it('keeps localization and stable identity on a missing match', async () => {
  expect(
    await (await get('anime', 'q=Зошит&uk=true&anilist_id=1535')).json()
  ).toMatchObject({ total: 1, items: [{ id: 1, anihub_id: 4891 }] });
  expect((await (await get('anime/1')).json()).title_en).toBe('Death Note');
});
it('filters and paginates without treating search as SQL', async () => {
  expect(
    await (await get('anime', 'team=Team&genre=Mystery&page=2')).json()
  ).toMatchObject({ total: 1, items: [] });
  expect((await (await get('anime', "q=' OR 1=1")).json()).total).toBe(0);
});
it('does not infer tracks from catalog metadata', async () => {
  expect(
    (await (await get('anime/1/tracks', 'episode=1')).json()).items
  ).toEqual([]);
  await db.query(
    "INSERT INTO of_episode_tracks(anime_id,episode,lang,kind,provider,state) VALUES(1,1,'ja','audio','fixture','available')"
  );
  expect(
    (await (await get('anime/1/tracks', 'episode=1')).json()).items
  ).toHaveLength(1);
  expect(
    (await (await get('anime/1/tracks', 'episode=2')).json()).items
  ).toHaveLength(0);
});
it.each(['genres', 'teams', 'schedule'])('lists %s', async (path) =>
  expect((await get(path)).status).toBe(200)
);
it.each(['limit=51', 'page=0', 'q=a&q=b', 'bad=1'])('rejects %s', async (q) =>
  expect((await get('anime', q)).status).toBe(400)
);
it('returns 404 for missing titles', async () =>
  expect((await get('anime/42')).status).toBe(404));
