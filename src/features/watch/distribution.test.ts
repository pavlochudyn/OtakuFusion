import { it, expect } from 'vitest';
import { distribution } from './distribution';
it('maps AniList statuses including rewatches and absent categories', () => {
  expect(
    distribution([
      { status: 'CURRENT', amount: 3 },
      { status: 'REPEATING', amount: 2 },
      { status: 'PLANNING', amount: 4 },
      { status: 'PAUSED', amount: 1 },
      { status: 'DROPPED', amount: 7 },
    ])
  ).toEqual({ WATCHING: 5, PLANNED: 4, ON_HOLD: 1, DROPPED: 7, COMPLETED: 0 });
});
