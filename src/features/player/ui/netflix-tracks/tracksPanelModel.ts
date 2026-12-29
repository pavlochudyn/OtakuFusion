import type Artplayer from 'artplayer';

import { TRACKS_PANEL_CLASS } from '../player-layers/tracksPanelLayer';

export interface TracksSubtitleOption {
  id: string;
  label: string;
  active: boolean;
  url: string;
}

export interface TracksQualityOption {
  id: string;
  label: string;
  active: boolean;
}

export interface TracksPanelModel {
  subtitles: TracksSubtitleOption[];
  quality: TracksQualityOption[];
  onSelectSubtitle: (id: string) => void;
  onSelectQuality: (id: string) => void;
}

const models = new WeakMap<Artplayer, TracksPanelModel>();

export function getTracksPanelModel(art: Artplayer): TracksPanelModel | null {
  return models.get(art) ?? null;
}

export function patchTracksPanelModel(
  art: Artplayer,
  patch: Partial<TracksPanelModel>
): void {
  const prev = models.get(art);
  const next: TracksPanelModel = {
    subtitles: prev?.subtitles ?? [],
    quality: prev?.quality ?? [],
    onSelectSubtitle: prev?.onSelectSubtitle ?? (() => undefined),
    onSelectQuality: prev?.onSelectQuality ?? (() => undefined),
    ...patch,
  };
  models.set(art, next);
  renderTracksPanel(art, next);
}

function revealActiveTrack(list: HTMLElement): void {
  const active = list.querySelector<HTMLElement>('[aria-current="true"]');
  if (!active) return;
  const nextTop =
    active.offsetTop - list.clientHeight / 2 + active.offsetHeight / 2;
  list.scrollTop = Math.max(0, nextTop);
}

function optionButton(
  option: { id: string; label: string; active: boolean },
  kind: 'sub' | 'quality'
): string {
  const label = option.label.replace(
    /^(.+?)\s*\(-\s*\1\s*\(([^()]+)\)\)$/i,
    '$1 ($2)'
  );
  const pressed = option.active ? 'true' : 'false';
  const activeClass = option.active
    ? ` ${TRACKS_PANEL_CLASS}__item--active`
    : '';
  const locked = option.active
    ? ' disabled aria-disabled="true" aria-current="true"'
    : '';
  return `<li>
    <button type="button" class="${TRACKS_PANEL_CLASS}__item${activeClass}" data-track-kind="${kind}" data-track-id="${escapeAttr(option.id)}" aria-pressed="${pressed}"${locked}>
      <span class="${TRACKS_PANEL_CLASS}__check" aria-hidden="true">${option.active ? '✓' : ''}</span>
      <span class="${TRACKS_PANEL_CLASS}__label">${escapeHtml(label)}</span>
    </button>
  </li>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function escapeAttr(value: string): string {
  return escapeHtml(value);
}

export function renderTracksPanel(
  art: Artplayer,
  model: TracksPanelModel
): void {
  const layer = art.layers.tracksPanel as HTMLElement | undefined;
  if (!layer) return;
  const subList = layer.querySelector<HTMLElement>('[data-tracks-subs]');
  const qualityList = layer.querySelector<HTMLElement>('[data-tracks-quality]');

  if (subList) {
    subList.innerHTML = model.subtitles
      .map((item) => optionButton(item, 'sub'))
      .join('');
    revealActiveTrack(subList);
  }
  if (qualityList) {
    qualityList.innerHTML = model.quality
      .map((item) => optionButton(item, 'quality'))
      .join('');
  }
  const trigger = art.template.$player.querySelector<HTMLElement>(
    '[data-way-menu="captions"]'
  );
  trigger?.classList.toggle(
    'has-captions',
    model.subtitles.some((item) => item.active && !!item.url)
  );
}

export function isTracksPanelOpen(art: Artplayer): boolean {
  const panel = getPanelElement(art);
  return Boolean(panel && !panel.hidden);
}

export function setTracksPanelOpen(art: Artplayer, open: boolean): void {
  const panel = getPanelElement(art);
  const layer = art.layers.tracksPanel as HTMLElement | undefined;
  if (!panel || !layer) return;
  panel.hidden = !open;
  art.template.$player
    .querySelectorAll<HTMLElement>('[data-way-menu]')
    .forEach((el) => {
      el.setAttribute(
        'aria-expanded',
        String(open && el.dataset.wayMenu === panel.dataset.menu)
      );
    });
  layer.style.pointerEvents = 'none';
  if (open) art.controls.show = true;
}

export function toggleTracksPanel(
  art: Artplayer,
  menu: 'quality' | 'captions' | 'speed'
): void {
  const panel = getPanelElement(art);
  if (!panel) return;
  const open = panel.hidden || panel.dataset.menu !== menu;
  panel.dataset.menu = menu;
  panel.querySelectorAll<HTMLElement>('[data-pane]').forEach((el) => {
    el.hidden = el.dataset.pane !== menu;
  });
  if (menu === 'speed') syncPlaybackRate(art);
  setTracksPanelOpen(art, open);
  const list = panel.querySelector<HTMLElement>('[data-tracks-subs]');
  if (open && list && menu === 'captions') revealActiveTrack(list);
}

export function getPanelElement(art: Artplayer): HTMLElement | null {
  const layer = art.layers.tracksPanel as HTMLElement | undefined;
  return layer?.querySelector<HTMLElement>('[data-tracks-panel]') ?? null;
}

export function syncPlaybackRate(art: Artplayer) {
  const panel = getPanelElement(art);
  const input = panel?.querySelector<HTMLInputElement>('[data-rate-slider]');
  if (!input) return;
  input.value = String(art.playbackRate);
  input.setAttribute('aria-valuetext', input.value + '×');
  panel
    ?.querySelectorAll<HTMLButtonElement>('[data-track-kind="speed"]')
    .forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(Number(button.dataset.trackId) === art.playbackRate)
      )
    );
}
