import { expect, it } from 'vitest';
import { libraryItems } from './library';
const list = [
  { title: 'Season 10', japanese_title: 'フリーレン' },
  { title: 'Season 2' },
];
it('filters by either title without case sensitivity', () => {
  expect(libraryItems(list, '  SEASON 2 ', false)).toEqual([list[1]]);
  expect(libraryItems(list, 'フリー', false)).toEqual([list[0]]);
});
it('keeps the original order when leaving alphabetical mode', () => {
  expect(libraryItems(list, '', true)).toEqual([list[1], list[0]]);
  expect(libraryItems(list, '', false)[0].title).toBe('Season 10');
});
