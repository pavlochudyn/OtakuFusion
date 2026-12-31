'use client';
import { Headphones } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import {
  setRussianAudio,
  useRussianAudio,
} from '@/features/watch/lib/russian-audio';

export function ProfileSettingsPlaybackCard() {
  const { t } = useTranslation('common');
  const russian = useRussianAudio();
  return (
    <section
      className="profile-settings__card profile-panel"
      aria-labelledby="playback-heading"
    >
      <div className="profile-settings__card-head">
        <span className="profile-settings__card-icon" aria-hidden>
          <Headphones size={18} />
        </span>
        <div>
          <h3 id="playback-heading" className="profile-settings__card-title">
            {t('settings.playback')}
          </h3>
          <p className="profile-settings__card-desc">
            {t('settings.playbackHint')}
          </p>
        </div>
      </div>
      <label className="profile-settings__switch">
        <span>
          {t('settings.russianAudio')}
          <small id="russian-audio-hint">
            {t('settings.russianAudioHint')}
          </small>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-describedby="russian-audio-hint"
          checked={russian}
          onChange={(event) => setRussianAudio(event.target.checked)}
        />
      </label>
    </section>
  );
}
