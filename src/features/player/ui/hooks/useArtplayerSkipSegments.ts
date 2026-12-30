import type Artplayer from 'artplayer';
import type { StreamingData } from '@/shared/types/StreamingTypes';
import { tStatic } from '@/i18n/t';
import { cuesFor, type Backup, type Cue } from '../skipSegmentsPlayerUtils';
import { attachSkipIntroOutroOverlay } from '../player-ready/attachSkipIntroOutroOverlay';

export function attachArtplayerSkipSegmentsOnReady(
  art: Artplayer,
  segments: StreamingData['skipSegments'],
  mal?: number | null,
  episode?: number | null
) {
  const controller = new AbortController();
  const { signal } = controller;
  const updateOverlay = attachSkipIntroOutroOverlay(art, signal);
  const plugin = art.plugins.artplayerPluginChapter as
    | { update: (arg: { chapters: Cue[] }) => void }
    | undefined;
  let backup: Backup[] = [];
  let requested = false;
  const update = () => {
    if (signal.aborted) return;
    const duration = art.video.duration;
    const cues = cuesFor(segments, duration, backup);
    updateOverlay(cues);
    plugin?.update({
      chapters: cues.map((c) => ({
        ...c,
        title:
          tStatic(c.kind === 'intro' ? 'player.intro' : 'player.outro') +
          ' · ' +
          c.title,
      })),
    });
    if (
      !mal ||
      !episode ||
      requested ||
      cues.length === 2 ||
      !Number.isFinite(duration) ||
      duration <= 0
    )
      return;
    requested = true;
    void fetch('/api/watch/segments?mal=' + mal + '&episode=' + episode, {
      signal,
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (Array.isArray(rows)) {
          backup = rows;
          update();
        }
      })
      .catch(() => {
        /* Provider cues remain available offline. */
      });
  };
  art.video.addEventListener('durationchange', update, { signal });
  art.video.addEventListener('loadedmetadata', update, { signal });
  art.on('destroy', () => controller.abort());
  update();
}
