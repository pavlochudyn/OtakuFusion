import { tStatic } from '@/i18n/t';

export const TRACKS_PANEL_LAYER = 'tracksPanel';
export const TRACKS_PANEL_CLASS = 'of-tracks-panel';

export function createTracksPanelLayer() {
  return {
    name: TRACKS_PANEL_LAYER,
    html: `
      <div class="${TRACKS_PANEL_CLASS}" data-tracks-panel hidden>
        <div class="${TRACKS_PANEL_CLASS}__cols">
          <section data-pane="captions" class="${TRACKS_PANEL_CLASS}__col">
            <h3 class="${TRACKS_PANEL_CLASS}__heading">${tStatic('player.subtitles')}</h3>
            <ul class="${TRACKS_PANEL_CLASS}__list" data-tracks-subs></ul>
            <details><summary>${tStatic('player.appearance')}</summary>
            <div data-captions role="group" aria-label="${tStatic('player.size')}"><button type="button" class="of-tracks-panel__item" data-caption="size" value="0">${tStatic('player.small')}</button><button type="button" class="of-tracks-panel__item" data-caption="size" value="1">${tStatic('player.normal')}</button><button type="button" class="of-tracks-panel__item" data-caption="size" value="2">${tStatic('player.large')}</button></div>
<div data-captions role="group" aria-label="${tStatic('player.color')}"><button type="button" class="of-tracks-panel__item" data-caption="color" value="0">${tStatic('player.white')}</button><button type="button" class="of-tracks-panel__item" data-caption="color" value="1">${tStatic('player.gold')}</button><button type="button" class="of-tracks-panel__item" data-caption="color" value="2">${tStatic('player.ice')}</button></div>
            </details>
          </section>
          <section data-pane="speed">
            <h3 class="of-tracks-panel__heading">${tStatic('player.speed')}</h3>
            <input data-rate-slider type="range" min="0.25" max="2" step="0.25" value="1" aria-label="${tStatic('player.speed')}"/>
            <div data-speed>${[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => `<button type="button" class="of-tracks-panel__item" data-track-kind="speed" data-track-id="${rate}">${rate}</button>`).join('')}</div>
          </section>
          <section data-pane="quality">
            <h3 class="${TRACKS_PANEL_CLASS}__heading">${tStatic('player.quality')}</h3>
            <ul class="${TRACKS_PANEL_CLASS}__list" data-tracks-quality></ul>
            <button type="button" aria-pressed="false" hidden data-compare>${tStatic('player.compare')} · A/B</button>
            <small data-upscale-note role="status" hidden></small>
            <button type="button" role="switch" aria-checked="true" data-autoplay>${tStatic('player.autoplay')}</button>
          </section>
        </div>
      </div>
    `,
    style: {
      position: 'absolute',
      right: 'max(16px, env(safe-area-inset-right, 0px))',
      bottom:
        'var(--of-up-next-bottom, calc(env(safe-area-inset-bottom, 0px) + clamp(72px, 12dvh, 110px)))',
      zIndex: '10050',
      pointerEvents: 'none',
    } as Partial<CSSStyleDeclaration>,
  };
}
