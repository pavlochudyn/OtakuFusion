import { tStatic } from '@/i18n/t';
import type Artplayer from 'artplayer';

import { toggleTracksPanel } from '../netflix-tracks/tracksPanelModel';
import { captionsIcon, gearIcon } from '../PlayerIcons';
import {
  bindNetflixVolumeControl,
  NETFLIX_VOLUME_CONTROL_HTML,
} from '../player-volume/netflixVolumeControl';

type ArtplayerControlOption = NonNullable<
  ConstructorParameters<typeof Artplayer>[0]['controls']
>[number];

export function getArtplayerSkipControls(): ArtplayerControlOption[] {
  return [
    {
      name: 'ofVolume',
      position: 'left',
      index: 15,
      html: NETFLIX_VOLUME_CONTROL_HTML,
      mounted(el) {
        bindNetflixVolumeControl(this, el);
      },
    },
    ...(['speed', 'captions', 'quality'] as const).map(
      (name, index): ArtplayerControlOption => ({
        name:
          name === 'speed'
            ? 'waySpeed'
            : name === 'captions'
              ? 'wayCaptions'
              : 'waySettings',
        position: 'right',
        index: 65 + index,
        html:
          name === 'speed'
            ? '<span data-rate-label>1×</span>'
            : name === 'captions'
              ? captionsIcon
              : gearIcon,
        tooltip:
          name === 'speed'
            ? tStatic('player.speed')
            : name === 'captions'
              ? tStatic('player.subtitles')
              : tStatic('player.settings'),
        mounted(el) {
          el.dataset.wayMenu = name;
          if (name === 'speed') {
            const label = el.querySelector('[data-rate-label]');
            const sync = () => {
              if (label) label.textContent = this.playbackRate + '×';
            };
            this.on('video:ratechange', sync);
            sync();
          }
          el.setAttribute(
            'aria-label',
            name === 'speed'
              ? tStatic('player.speed')
              : name === 'captions'
                ? tStatic('player.subtitles')
                : tStatic('player.settings')
          );
          el.setAttribute('aria-expanded', 'false');
          el.setAttribute('role', 'button');
          el.tabIndex = 0;
          el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              el.click();
            }
          });
        },
        click(_component, event) {
          event.preventDefault();
          event.stopPropagation();
          toggleTracksPanel(this, name);
        },
      })
    ),
  ];
}
