import { it, expect } from 'vitest';
import { rankAnimeSearchMedia } from './anime-search-rank';
import { matchesKind } from './filter-kind';
const results = [
  { id: 1, titleUk: 'Фрірен: Герой', format: 'SPECIAL' },
  { id: 2, titleUk: 'Фрірен, що проводжає в останню путь', format: 'TV' },
];
it('ranks the series first for a shared Ukrainian prefix', () =>
  expect(rankAnimeSearchMedia(results, 'Фрірен')[0].id).toBe(2));
it('preserves explicit special title matches', () =>
  expect(rankAnimeSearchMedia(results, 'Фрірен: Герой')[0].id).toBe(1));
it('requires teams for UA and respects format', () => {
  const item = { tvInfo: { showType: 'TV' } };
  expect(matchesKind(item, 'ua')).toBe(false);
  expect(matchesKind({ ...item, teams: ['Studio'] }, 'ua')).toBe(true);
  expect(matchesKind(item, 'MOVIE')).toBe(false);
  expect(matchesKind(item, 'TV')).toBe(true);
});
