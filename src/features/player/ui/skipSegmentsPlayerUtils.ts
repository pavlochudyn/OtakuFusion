import type { StreamingData } from '@/shared/types/StreamingTypes';
import type { ChapterItem } from './artPlayerPluginChapter';
export type Cue = ChapterItem & { kind: 'intro' | 'outro' };
export type Backup = {
  kind: string;
  start: number;
  end: number;
  duration: number;
};
export function clock(seconds: number) {
  const n = Math.floor(seconds);
  const pad = (v: number) => String(v).padStart(2, '0');
  return (
    (n >= 3600 ? Math.floor(n / 3600) + ':' : '') +
    pad(Math.floor(n / 60) % 60) +
    ':' +
    pad(n % 60)
  );
}
export function cuesFor(
  segments: StreamingData['skipSegments'],
  duration: number,
  backup: Backup[] = []
) {
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const valid = (s: { start: number; end: number }) =>
    Number.isFinite(s.start) &&
    Number.isFinite(s.end) &&
    s.start >= 0 &&
    s.end > s.start &&
    s.end <= duration + 1;
  const cues: Cue[] = [];
  for (const kind of ['intro', 'outro'] as const) {
    const own = segments?.[kind];
    const row =
      own && valid(own)
        ? own
        : backup
            .filter(
              (s) =>
                s.kind === (kind === 'intro' ? 'op' : 'ed') &&
                valid(s) &&
                Math.abs(s.duration - duration) <= 5
            )
            .sort(
              (a, b) =>
                Math.abs(a.duration - duration) -
                Math.abs(b.duration - duration)
            )[0];
    if (!row || row.start >= duration) continue;
    const end = Math.min(row.end, duration);
    const title = clock(row.start) + ' – ' + clock(end);
    cues.push({ kind, start: row.start, end, title });
  }
  if (cues.length === 2 && cues[0].end > cues[1].start) {
    if (
      segments?.outro &&
      valid(segments.outro) &&
      (!segments.intro || !valid(segments.intro))
    )
      return cues.slice(1);
    return cues.slice(0, 1);
  }
  return cues;
}
