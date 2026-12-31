import { expect, it } from 'vitest';
import { pageHref, pageList } from './page-list';

it.each([
  [1, 1, [1]],
  [1, 3, [1, 2, 3]],
  [1, 20, [1, 2, 3, 4, 'gap', 20]],
  [4, 20, [1, 2, 3, 4, 5, 'gap', 20]],
  [10, 20, [1, 'gap', 9, 10, 11, 'gap', 20]],
  [20, 20, [1, 'gap', 17, 18, 19, 20]],
])('lists pages around %i of %i', (page, last, expected) => {
  expect(pageList(page, last, page < last)).toEqual(expected);
});

it('does not promise pages when the length is unknown', () => {
  expect(pageList(1, undefined, true)).toEqual([1, 2, 'gap']);
  expect(pageList(7, undefined, true)).toEqual([1, 'gap', 6, 7, 8, 'gap']);
  expect(pageList(7, undefined, false)).toEqual([1, 'gap', 6, 7]);
});

it('builds links and keeps the first page clean', () => {
  expect(pageHref('/anime', 1)).toBe('/anime');
  expect(pageHref('/anime', 2)).toBe('/anime?page=2');
  expect(pageHref('/anime?genre=Drama', 3)).toBe('/anime?genre=Drama&page=3');
});
