import { afterEach, expect, it, vi } from 'vitest';
import { defaultCatalog, isRefresh, publicMedia } from './public-media';
import { getAniListMediaPage } from '@/lib/anilist';
import { cardPreview } from './card-preview';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_cache: (read: unknown) => read }));
vi.mock('@/lib/anilist', () => ({ getAniListMediaPage: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

it('distinguishes production regeneration from the initial build', () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('NEXT_PHASE', 'phase-production-build');
  expect(isRefresh()).toBe(false);
  vi.stubEnv('NEXT_PHASE', 'phase-production-server');
  expect(isRefresh()).toBe(true);
});

it.each([{ media: [] }, { media: [{ id: 7 }], degraded: true }])(
  'rejects incomplete ISR results but allows SSR fallback',
  async (page) => {
    vi.mocked(getAniListMediaPage).mockResolvedValue(page);
    await expect(publicMedia({ page: 1 }, true)).rejects.toThrow('Incomplete');
    await expect(defaultCatalog()).resolves.toEqual(page);
    expect(getAniListMediaPage).toHaveBeenLastCalledWith({
      page: 1,
      sort: ['POPULARITY_DESC'],
      perPage: 25,
    });
  }
);
it('keeps content policy and avoids splitting an emoji in previews', () => {
  const item = {
    id: '1',
    data_id: 1,
    poster: '',
    title: 'Title',
    japanese_title: 'Title',
    description: 'a'.repeat(199) + '🎬 more',
    genres: ['Drama', 'Mystery', 'Action'],
    adultContent: false,
  };
  expect(cardPreview(item)).toEqual({
    ...item,
    description: 'a'.repeat(199) + '…',
  });
  expect(item.description).toContain('more');
});
