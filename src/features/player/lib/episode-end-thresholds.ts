/** Mark episode watched ~3.5 min before end (credits/outro). */
export const EPISODE_WATCHED_BEFORE_END_SEC = 210;

const SHORT_EPISODE_WATCHED_PROGRESS = 0.85;

export function getVideoRemainingSeconds(
  currentTime: number,
  duration: number,
): number | null {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) {
    return null;
  }
  return Math.max(0, duration - currentTime);
}

export function shouldMarkEpisodeWatched(
  currentTime: number,
  duration: number,
): boolean {
  const remaining = getVideoRemainingSeconds(currentTime, duration);
  if (remaining == null) return false;

  if (duration <= EPISODE_WATCHED_BEFORE_END_SEC * 2) {
    return currentTime / duration >= SHORT_EPISODE_WATCHED_PROGRESS;
  }

  return remaining <= EPISODE_WATCHED_BEFORE_END_SEC;
}
