import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readWebCatalog } from '@/lib/api/web-catalog';
import { publicSchedule } from './public-schedule';
import { scheduleDay } from './schedule-week';

const cached = vi.hoisted(() => vi.fn());
vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({
  unstable_cache: (read: (date: string) => unknown) => (date: string) => {
    cached(date);
    return read(date);
  },
}));
vi.mock('@/lib/api/web-catalog', async (original) => ({
  ...(await original<typeof import('@/lib/api/web-catalog')>()),
  readWebCatalog: vi.fn(),
}));
vi.mock('./schedule-week', () => ({ scheduleDay: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-30T12:00:00Z') });
});
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

it('shares near dates through the cache and reads far dates directly', async () => {
  vi.mocked(readWebCatalog).mockResolvedValue({ airingSchedules: [] });
  await publicSchedule('2027-01-02');
  await publicSchedule('2031-01-02');
  expect(cached.mock.calls).toEqual([['2027-01-02']]);
  expect(readWebCatalog).toHaveBeenCalledTimes(2);
});

it('returns a partial day without storing it and reports a failure', async () => {
  const day = { degraded: true, airingSchedules: [] };
  vi.mocked(readWebCatalog).mockResolvedValueOnce(day);
  await expect(publicSchedule('2027-01-02')).resolves.toBe(day);
  vi.mocked(readWebCatalog).mockRejectedValueOnce(new Error('down'));
  vi.mocked(scheduleDay).mockRejectedValueOnce(new Error('paused'));
  await expect(publicSchedule('2027-01-02')).rejects.toThrow('down');
});

it('asks AniList directly when the catalogue API is down', async () => {
  vi.mocked(readWebCatalog).mockRejectedValueOnce(new Error('down'));
  vi.mocked(scheduleDay).mockResolvedValueOnce({
    airingSchedules: [
      { airingAt: 1, episode: 2, media: { id: 3, genres: [] } },
    ],
  });
  await expect(publicSchedule('2027-01-02')).resolves.toMatchObject({
    airingSchedules: [{ episode: 2, media: { id: 3 } }],
  });
});
