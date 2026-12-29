import { expect, it } from 'vitest';
import { parseCatalog, catalogUrl } from './filters';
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
