import { describe, expect, it } from 'vitest';
import type { ContinueWatchingEntry } from '@/shared/types/ContinueWatchingEntry';
import { parseContinueWatchingList } from './continue-watching-list';

function entry(
  partial: Partial<ContinueWatchingEntry> & Pick<ContinueWatchingEntry, 'id'>,
): ContinueWatchingEntry {
  return {
    data_id: Number(partial.id) || 1,
    episodeId: '1',
    updatedAt: 0,
    ...partial,
  };
}

describe('parseContinueWatchingList', () => {
  it('keeps the saved playback audio', () => {
    const raw = JSON.stringify([
      entry({ id: '101922', episodeId: '1', updatedAt: 5, playbackAudio: 'uk' }),
    ]);
    expect(parseContinueWatchingList(raw)[0]?.playbackAudio).toBe('uk');
  });
});
