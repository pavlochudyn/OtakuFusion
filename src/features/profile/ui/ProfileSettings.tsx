'use client';
import { clearProgress } from '@/features/watch/lib/progress-owner';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { localizeMessage } from '@/i18n/localize-message';

import { useTranslation } from '@/i18n/useTranslation';

import { ProfileSettingsAppearanceCard } from './profile-settings/ProfileSettingsAppearanceCard';
import { ProfileSettingsPlaybackCard } from './profile-settings/ProfileSettingsPlaybackCard';
import { ProfileSettingsDangerZone } from './profile-settings/ProfileSettingsDangerZone';
import { ProfileSettingsPasswordCard } from './profile-settings/ProfileSettingsPasswordCard';
import { ProfileSettingsSecurityAside } from './profile-settings/ProfileSettingsSecurityAside';
import { useProfilePasswordChange } from './profile-settings/useProfilePasswordChange';
import '../styles/profile-settings.scss';

export function ProfileSettings({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const { t } = useTranslation('common');
  const { user, logout } = useAuth();
  const password = useProfilePasswordChange(user?.email || user?.username);

  async function handleDeleteAccount(confirm: string) {
    const res = await fetch('/api/user/delete-account', {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm }),
    });

    if (!res.ok) {
      const message = (await res.json().catch(() => null))?.message;
      return message && res.status < 500
        ? localizeMessage(message)
        : t('settings.deleteFailed');
    }

    clearProgress();
    await logout();
    router.replace('/');
    return null;
  }

  if (!user) return null;

  return (
    <div className="profile-settings">
      <div className="profile-settings__intro">
        <h2 className="profile-settings__title">{t('settings.title')}</h2>
      </div>

      <div className="profile-settings__grid">
        <div>
          <ProfileSettingsAppearanceCard />
          <ProfileSettingsPlaybackCard />
          {hasPassword ? (
            <ProfileSettingsPasswordCard {...password} />
          ) : (
            <section className="profile-panel external-login">
              <h3>{t('settings.security')}</h3>
              <p>{t('settings.external')}</p>
            </section>
          )}
        </div>
        <div>
          <ProfileSettingsSecurityAside />
          <ProfileSettingsDangerZone
            hasPassword={hasPassword}
            username={user.username}
            onDeleteAccount={handleDeleteAccount}
          />
        </div>
      </div>
    </div>
  );
}
