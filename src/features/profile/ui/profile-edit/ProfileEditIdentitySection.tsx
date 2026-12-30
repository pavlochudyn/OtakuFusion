import { Camera } from 'lucide-react';
import { localizeMessage } from '@/i18n/localize-message';
import { useTranslation } from '@/i18n/useTranslation';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import {
  isPresetAvatarSrc,
  presetLabelFromSrc,
} from '@/shared/constants/preset-avatars';
import { cloudinaryAvatarUrl } from '@/shared/utils/cloudinary-avatar-url';

import { ProfileEditPresetAvatars } from './ProfileEditPresetAvatars';

interface ProfileEditIdentitySectionProps {
  bio: string;
  onBioChange: (next: string) => void;
  fileInputId: string;
  username: string;
  usernameError: string | null;
  preview: string | null;
  selectedPresetSrc: string | null;
  avatarUrl: string;
  emailInitial: string;
  isLoading: boolean;
  onAvatarChange: (file: File | undefined) => void;
  onPresetSelect: (src: string) => void;
  onUsernameChange: (value: string) => void;
}

export function ProfileEditIdentitySection({
  bio,
  onBioChange,
  fileInputId,
  username,
  usernameError,
  preview,
  selectedPresetSrc,
  avatarUrl,
  emailInitial,
  isLoading,
  onAvatarChange,
  onPresetSelect,
  onUsernameChange,
}: ProfileEditIdentitySectionProps) {
  const { t } = useTranslation('common');
  const displayAvatarSrc =
    preview || cloudinaryAvatarUrl(avatarUrl, 160) || avatarUrl;
  const activeSrc = selectedPresetSrc ?? (preview ? '' : avatarUrl);
  const presetLabel = isPresetAvatarSrc(activeSrc)
    ? presetLabelFromSrc(activeSrc)
    : null;
  const isCustomPhoto =
    !presetLabel &&
    Boolean(displayAvatarSrc) &&
    (preview?.startsWith('blob:') === true ||
      activeSrc.includes('cloudinary.com'));

  return (
    <section className="profile-edit__card profile-panel">
      <h3 className="profile-edit__card-title">
        {t('profile.publicIdentity')}
      </h3>

      <div className="profile-edit__avatar-block">
        <div className="profile-edit__avatar-preview">
          <Avatar
            className={cn(
              'profile-edit__avatar',
              (selectedPresetSrc || isPresetAvatarSrc(avatarUrl)) &&
                'profile-edit__avatar--preset'
            )}
          >
            <AvatarImage
              src={displayAvatarSrc}
              alt=""
              className="h-full w-full object-cover"
            />
            <AvatarFallback className="text-3xl">{emailInitial}</AvatarFallback>
          </Avatar>
          {presetLabel ? (
            <p className="profile-edit__avatar-name">{presetLabel}</p>
          ) : isCustomPhoto ? (
            <p className="profile-edit__avatar-name">
              {t('profile.customPhoto')}
            </p>
          ) : null}
        </div>

        <div className="profile-edit__upload-row">
          {!isLoading ? (
            <>
              <label htmlFor={fileInputId} className="profile-edit__avatar-btn">
                <Camera aria-hidden size={16} />
                {t('profile.uploadPhoto')}
              </label>
              <input
                id={fileInputId}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(e) => {
                  onAvatarChange(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </>
          ) : null}
          <p className="profile-edit__avatar-hint">{t('profile.uploadHint')}</p>
        </div>
      </div>

      <div className="edit-fields">
        <label className="profile-edit__field">
          <span className="profile-edit__label">{t('auth.username')}</span>
          <input
            className={cn(
              'profile-edit__input',
              usernameError && 'profile-edit__input--error'
            )}
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            autoComplete="username"
            maxLength={30}
            disabled={isLoading}
          />
          <span className="profile-edit__field-hint">
            {t('profile.usernameHint')}
          </span>
          {usernameError ? (
            <span className="profile-edit__field-error">
              {localizeMessage(usernameError)}
            </span>
          ) : null}
        </label>
        <label className="profile-edit__field">
          <span className="profile-edit__label">
            {t('profile.bio')} <small>{bio.length} / 500</small>
          </span>
          <textarea
            className="profile-edit__input"
            value={bio}
            disabled={isLoading}
            maxLength={500}
            placeholder={t('profile.bioPlaceholder')}
            onChange={(event) => onBioChange(event.target.value)}
          />
        </label>
      </div>
      <ProfileEditPresetAvatars
        selectedSrc={selectedPresetSrc}
        currentAvatarSrc={activeSrc}
        disabled={isLoading}
        onSelect={onPresetSelect}
      />
    </section>
  );
}
