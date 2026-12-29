import { it, expect } from 'vitest';
import { released } from './releases';
it('limits alerts to subscribed broadcasts after subscription and through now', () => {
  const item = {
    id: '8',
    episode_no: 4,
    title: 'A',
    releaseDate: '2026-03-05',
    time: '09:00:00',
  };
  const now = Date.parse('2026-03-05T09:00:00Z');
  const since = new Map([[8, new Date(now - 1)]]);
  expect(
    released(
      [
        item,
        { ...item, id: '5' },
        { ...item, time: '08:00:00' },
        { ...item, time: '10:00:00' },
        { ...item, episode_no: 0 },
      ],
      since,
      now
    )
  ).toEqual([{ animeId: 8, title: 'A', episode: 4, airedAt: new Date(now) }]);
});
