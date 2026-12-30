'use client';

import { useRouter } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';

import { ProfileEditAccountSection } from './profile-edit/ProfileEditAccountSection';
import { ProfileEditFormActions } from './profile-edit/ProfileEditFormActions';
import { ProfileEditIdentitySection } from './profile-edit/ProfileEditIdentitySection';
import { ProfileEditVerifyBanner } from './profile-edit/ProfileEditVerifyBanner';
import { useProfileEditForm } from './profile-edit/useProfileEditForm';
import '../styles/profile-edit.scss';
import { PublicSettings } from './sync/PublicSettings';

export function ProfileEditForm() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const {
    user,
    bio,
    setBio,
    fileInputId,
    username,
    preview,
    selectedPresetSrc,
    isLoading,
    usernameError,
    hasChanges,
    saveDisabled,
    handleAvatarChange,
    handlePresetSelect,
    handleUsernameChange,
    handleDiscard,
    handleSave,
  } = useProfileEditForm();

  if (!user) return null;

  return (
    <div className="profile-edit">
      <div className="profile-edit__intro">
        <h2 className="profile-edit__title">{t('profile.editTitle')}</h2>
      </div>

      {user.canVerifyEmail && user.email && !user.isVerified ? (
        <ProfileEditVerifyBanner
          onVerify={() =>
            router.push(
              `/auth/verification/verify-email?email=${encodeURIComponent(user.email)}`
            )
          }
        />
      ) : null}

      <form
        className="profile-edit__form"
        onSubmit={handleSave}
        aria-busy={isLoading}
      >
        <div className="profile-edit__grid">
          <div className="edit-primary">
            <ProfileEditIdentitySection
              bio={bio}
              onBioChange={setBio}
              fileInputId={fileInputId}
              username={username}
              usernameError={usernameError}
              preview={preview}
              selectedPresetSrc={selectedPresetSrc}
              avatarUrl={user.avatar}
              emailInitial={user.username[0]?.toUpperCase() ?? '?'}
              isLoading={isLoading}
              onAvatarChange={handleAvatarChange}
              onPresetSelect={handlePresetSelect}
              onUsernameChange={handleUsernameChange}
            />

            <ProfileEditFormActions
              hasChanges={hasChanges}
              isLoading={isLoading}
              saveDisabled={saveDisabled}
              onDiscard={handleDiscard}
            />
          </div>
          <aside>
            <ProfileEditAccountSection
              email={user.email}
              isVerified={user.isVerified}
              canVerifyEmail={user.canVerifyEmail}
              role={user.role}
            />
            <PublicSettings />
          </aside>
        </div>
      </form>
    </div>
  );
}
