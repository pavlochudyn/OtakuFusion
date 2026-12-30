import { bindUpscaling } from '../bindUpscaling';
import { attachCaptionStyle } from '../playback-preferences/captionStyle';
import { bindAutoplay } from '../playback-preferences/autoplay';
import type Artplayer from 'artplayer';

import { TRACKS_PANEL_CLASS } from '../player-layers/tracksPanelLayer';
import {
  syncPlaybackRate,
  getPanelElement,
  getTracksPanelModel,
  setTracksPanelOpen,
} from './tracksPanelModel';

export function attachNetflixTracksPanel(art: Artplayer): () => void {
  const layer = art.layers.tracksPanel as HTMLElement | undefined;
  if (!layer) return () => undefined;

  const clearUpscaling = bindUpscaling(art.video, layer);
  const clearCaptions = attachCaptionStyle(art, layer);
  const range = layer.querySelector<HTMLInputElement>('[data-rate-slider]');
  const changeRate = () => {
    if (range) art.playbackRate = range.valueAsNumber;
  };
  const sync = () => syncPlaybackRate(art);
  const stop = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') event.stopPropagation();
  };
  range?.addEventListener('input', changeRate);
  range?.addEventListener('keydown', stop);
  art.on('video:ratechange', sync);
  const autoplay = layer.querySelector<HTMLButtonElement>('[data-autoplay]');
  const unbind = autoplay ? bindAutoplay(art, autoplay) : undefined;
  const onLayerClick = (event: Event) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>(
      `.${TRACKS_PANEL_CLASS}__item`
    );
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const kind = button.dataset.trackKind;
    const id = button.dataset.trackId;
    if (!kind || !id) return;
    if (button.disabled || button.getAttribute('aria-disabled') === 'true')
      return;
    setTracksPanelOpen(art, false);
    if (kind === 'speed') {
      art.playbackRate = Number(id);
      return;
    }
    const model = getTracksPanelModel(art);
    if (!model) return;

    if (kind === 'quality') {
      if (model.quality.some((item) => item.id === id && item.active)) return;
      model.onSelectQuality(id);
      return;
    }

    if (model.subtitles.some((item) => item.id === id && item.active)) return;
    model.onSelectSubtitle(id);
  };

  const onDocumentPointer = (event: Event) => {
    const panel = getPanelElement(art);
    if (!panel || panel.hidden) return;
    const target = event.target as Node | null;
    if (!target) return;
    if (panel.contains(target)) return;
    if ((target as HTMLElement).closest?.('[data-way-menu]')) return;
    setTracksPanelOpen(art, false);
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    if (!getPanelElement(art) || getPanelElement(art)?.hidden) return;
    setTracksPanelOpen(art, false);
  };

  art.proxy(layer as HTMLDivElement, 'click', onLayerClick);
  document.addEventListener('pointerdown', onDocumentPointer, true);
  document.addEventListener('keydown', onKeydown);

  return () => {
    range?.removeEventListener('input', changeRate);
    range?.removeEventListener('keydown', stop);
    art.off('video:ratechange', sync);
    clearUpscaling();
    clearCaptions();
    unbind?.();
    document.removeEventListener('pointerdown', onDocumentPointer, true);
    document.removeEventListener('keydown', onKeydown);
    setTracksPanelOpen(art, false);
  };
}
