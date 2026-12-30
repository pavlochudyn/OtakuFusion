'use client';
import { clearProgress } from '@/features/watch/lib/progress-owner';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/lib/toast';

import { useTranslation } from '@/i18n/useTranslation';

import { ProfileSettingsAppearanceCard } from './profile-settings/ProfileSettingsAppearanceCard';
import { ProfileSettingsDangerZone } from './profile-settings/ProfileSettingsDangerZone';
import { ProfileSettingsPasswordCard } from './profile-settings/ProfileSettingsPasswordCard';
import { ProfileSettingsSecurityAside } from './profile-settings/ProfileSettingsSecurityAside';
import { useProfilePasswordChange } from './profile-settings/useProfilePasswordChange';
import '../profile-settings.scss';

export function ProfileSettings({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const { t } = useTranslation('common');
  const { user, logout } = useAuth();
  const password = useProfilePasswordChange(user?.email || user?.username);

  async function handleDeleteAccount() {
    const res = await fetch('/api/user/delete-account', {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!res.ok) {
      toast.error(t('settings.deleteFailed'));
      throw new Error('delete_failed');
    }

    clearProgress();
    await logout();
    router.replace('/');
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
          {hasPassword ? (
            <ProfileSettingsPasswordCard {...password} />
          ) : (
            <section className="profile-panel external-login">
              <h3>Sign-in security</h3>
              <p>
                You sign in through an external account. Manage your password
                with your sign-in provider.
              </p>
            </section>
          )}
        </div>
        <div>
          <ProfileSettingsSecurityAside />
          <ProfileSettingsDangerZone onDeleteAccount={handleDeleteAccount} />
        </div>
      </div>
    </div>
  );
}
