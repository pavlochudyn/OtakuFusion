import { expect, it } from 'vitest';
import {
  activeFilters,
  catalogUrl,
  parseCatalog,
  toggleGenre,
} from './filters';
it('keeps several known genres and the 18+ choice', () => {
  const params = parseCatalog({
    genre: 'Drama,Nope,Comedy,Drama',
    adult: 'false',
  });
  expect(params).toEqual({ genre: 'Drama,Comedy', adult: 'false', page: 1 });
  expect(parseCatalog({ adult: 'maybe' }).adult).toBeUndefined();
  expect(toggleGenre(params.genre, 'Drama')).toBe('Comedy');
  expect(toggleGenre(undefined, 'Drama')).toBe('Drama');
});
it('lists every active filter with the change that removes it', () => {
  const params = parseCatalog({
    genre: 'Drama,Comedy',
    year_min: '2020',
    uk: 'true',
    mode: 'list',
  });
  const active = activeFilters(params);
  expect(active.map((f) => f.key + ':' + f.value)).toEqual([
    'year:2020–…',
    'uk:true',
    'genre:Drama',
    'genre:Comedy',
  ]);
  expect(active[2].clear).toEqual({ genre: 'Comedy' });
});
it('discards repeated or unknown filters and bounds pages', () =>
  expect(
    parseCatalog({
      page: '10001',
      sort: 'bad',
      genre: ['Comedy'],
      format: 'TV',
    })
  ).toEqual({ format: 'TV', page: 1 }));
it('keeps filters on catalog pagination', () =>
  expect(
    catalogUrl(
      parseCatalog({ page: '3', genre: 'Slice of Life', status: 'FINISHED' })
    )
  ).toBe('/anime?genre=Slice+of+Life&status=FINISHED&page=3'));

it('retains Ukrainian content, view and valid year bounds', () =>
  expect(
    parseCatalog({
      uk: 'true',
      year_min: '2025',
      year_max: '2010',
      mode: 'list',
    })
  ).toMatchObject({
    uk: 'true',
    year_min: '2010',
    year_max: '2025',
    sort: 'updated',
    mode: 'list',
  }));
