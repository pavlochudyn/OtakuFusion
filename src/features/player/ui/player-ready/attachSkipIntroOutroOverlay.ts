import type Artplayer from 'artplayer';
import { tStatic } from '@/i18n/t';
import type { Cue } from '../skipSegmentsPlayerUtils';
export function attachSkipIntroOutroOverlay(
  art: Artplayer,
  signal: AbortSignal
) {
  const root = art.layers.skipIntroOutro as HTMLElement;
  const button = root.querySelector<HTMLButtonElement>('[data-skip-segment]')!;
  const label = button.querySelector<HTMLElement>('.of-skip-segment__label')!;
  const ring = button.querySelector<SVGCircleElement>('[data-progress]')!;
  const times = button.querySelector<HTMLElement>('small')!;
  art.template.$player.appendChild(root);
  let cues: Cue[] = [];
  const current = () =>
    cues.find(
      (c) => art.video.currentTime >= c.start && art.video.currentTime < c.end
    );
  let shown: Cue | undefined;
  const sync = () => {
    const cue = current();
    if (cue) {
      ring.style.strokeDashoffset = String(
        (cue.end - art.video.currentTime) / (cue.end - cue.start)
      );
    }
    if (shown === cue) return;
    shown = cue;
    root.style.display = cue ? 'block' : 'none';
    if (!cue) return;
    root.dataset.segment = cue.kind;
    label.textContent = tStatic(
      cue.kind === 'intro' ? 'player.skipIntro' : 'player.skipOutro'
    );
    times.textContent = cue.title;
  };
  button.addEventListener(
    'click',
    (event) => {
      event.stopPropagation();
      event.preventDefault();
      const cue = current();
      if (cue) art.video.currentTime = cue.end;
      sync();
    },
    { signal }
  );
  for (const event of ['timeupdate', 'seeking', 'seeked', 'playing'])
    art.video.addEventListener(event, sync, { signal });
  return (next: Cue[]) => {
    cues = next;
    sync();
  };
}
