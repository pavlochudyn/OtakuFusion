import { it, expect } from 'vitest';
import { evaluate, episodes } from './levels';
const badge = {
  id: 'play',
  group: 0,
  value: 11,
  name: 'Play',
  unit: 'Episodes',
  steps: [1, 10, 25],
};
it('merges AniList and local episode totals by title', () => {
  expect([
    ...episodes(
      [
        { animeId: 1, progress: 6 },
        { animeId: 2, progress: 2 },
      ],
      new Map([
        [1, 4],
        [2, 5],
        [3, 1],
      ])
    ).values(),
  ]).toEqual([6, 5, 1]);
});
it('grants each newly reached level once', () => {
  const first = evaluate([badge], []);
  expect(first.missing.map((m) => m.level)).toEqual([1, 2]);
  expect(first.items[0].goal).toBe(25);
  const history = first.missing.map((m) => ({
    ...m,
    unlockedAt: new Date(1000),
  }));
  const second = evaluate([{ ...badge, value: 0 }], history);
  expect(second.missing).toHaveLength(0);
  expect(second.items[0]).toMatchObject({ level: 2, date: 1000 });
  expect(evaluate([{ ...badge, value: 25 }], history).missing).toEqual([
    { badge: 'play', level: 3 },
  ]);
});
it('caps the progress ring at the final level', () => {
  expect(evaluate([{ ...badge, value: 100 }], []).items[0]).toMatchObject({
    level: 3,
    ratio: 1,
  });
});
