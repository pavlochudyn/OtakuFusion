import { expect, it, vi } from 'vitest';
import { anilistRequest } from '@/lib/anilist/client';
import { scheduleDay } from './schedule-week';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_cache: (read: unknown) => read }));
vi.mock('@/lib/anilist/client', () => ({ anilistRequest: vi.fn() }));

it('reads neighbouring days with one request and pauses after a failure', async () => {
  vi.mocked(anilistRequest).mockResolvedValueOnce({
    Page: {
      pageInfo: { hasNextPage: false },
      airingSchedules: [
        {
          episode: 4,
          airingAt: Date.parse('2026-11-06T00:00:00Z') / 1000,
          media: { id: 1 },
        },
      ],
    },
  });
  // 2026-11-05 starts a seven-day block.
  const [first, second] = await Promise.all(
    ['2026-11-05', '2026-11-06'].map(scheduleDay)
  );
  expect(first.airingSchedules).toHaveLength(0);
  expect(second.airingSchedules).toMatchObject([{ episode: 4 }]);
  expect(anilistRequest).toHaveBeenCalledOnce();
  vi.mocked(anilistRequest).mockRejectedValueOnce(new Error('429'));
  await expect(scheduleDay('2026-11-20')).rejects.toThrow('429');
  await expect(scheduleDay('2026-12-20')).rejects.toThrow('paused');
  expect(anilistRequest).toHaveBeenCalledTimes(2);
});
