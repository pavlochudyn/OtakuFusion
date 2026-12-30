import { describe, expect, it } from 'vitest';

import type { ContinueWatchingEntry } from '@/shared/types/ContinueWatchingEntry';

import { findContinueWatchingEntry } from './resolve-continue-watching-cta';

const continueEntry: ContinueWatchingEntry = {
  id: '195600',
  data_id: 195600,
  episodeId: 'ep-2',
  episodeNum: 2,
  updatedAt: 1,
};

describe('findContinueWatchingEntry', () => {
  it('matches by anime id or data_id', () => {
    expect(findContinueWatchingEntry([continueEntry], '195600')).toBe(continueEntry);
    expect(findContinueWatchingEntry([continueEntry], 'other', 195600)).toBe(continueEntry);
    expect(findContinueWatchingEntry([continueEntry], 'missing')).toBeUndefined();
  });
});
