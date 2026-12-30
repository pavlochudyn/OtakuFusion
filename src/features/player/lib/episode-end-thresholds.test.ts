import { describe, expect, it } from 'vitest';

import {
  EPISODE_WATCHED_BEFORE_END_SEC,
  getVideoRemainingSeconds,
  shouldMarkEpisodeWatched,
} from './episode-end-thresholds';

describe('episode-end-thresholds', () => {
  it('computes remaining seconds', () => {
    expect(getVideoRemainingSeconds(100, 500)).toBe(400);
    expect(getVideoRemainingSeconds(500, 500)).toBe(0);
    expect(getVideoRemainingSeconds(0, 0)).toBeNull();
  });

  it('marks watched ~3.5 min before end on normal episodes', () => {
    const duration = 1440;
    const threshold = duration - EPISODE_WATCHED_BEFORE_END_SEC;

    expect(shouldMarkEpisodeWatched(threshold - 1, duration)).toBe(false);
    expect(shouldMarkEpisodeWatched(threshold, duration)).toBe(true);
    expect(shouldMarkEpisodeWatched(duration - 1, duration)).toBe(true);
  });

  it('marks watched by progress on short episodes', () => {
    const duration = 300;

    expect(shouldMarkEpisodeWatched(200, duration)).toBe(false);
    expect(shouldMarkEpisodeWatched(255, duration)).toBe(true);
  });
});
