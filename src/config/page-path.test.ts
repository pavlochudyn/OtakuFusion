import { expect, it } from 'vitest';
import uk from '@/i18n/locales/uk/common.json';
import { DISCOVER_NAV_SECTIONS } from '@/shared/data/discover-nav';
import { pageKey } from './page-path';

const key = (path: string, query = '') =>
  pageKey(path, new URLSearchParams(query));

it('has a title for every section', () => {
  for (const { id } of DISCOVER_NAV_SECTIONS)
    expect(uk.pages).toHaveProperty(key('/discover/' + id) ?? 'missing');
  expect(key('/')).toBe('home');
});

it('keeps titles that name a search, a team or an anime', () => {
  expect(key('/search')).toBe('search');
  expect(key('/search', 'keyword=naruto')).toBeUndefined();
  expect(key('/teams', 'team=AniFan')).toBeUndefined();
  expect(key('/watch/1')).toBeUndefined();
  expect(key('/constructor')).toBeUndefined();
});
