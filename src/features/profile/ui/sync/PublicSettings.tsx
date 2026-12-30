'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { useProviders } from '@/features/auth/hooks/useProviders';
import { LibrarySync } from './LibrarySync';
import { Link2, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { signIn } from 'next-auth/react';
export function PublicSettings() {
  const { t } = useTranslation('common');
  const providers = useProviders();
  const { user } = useAuth();
  if (!user) return null;
  return (
    <section className="profile-panel connections">
      <h3>
        <Link2 size={17} /> {t('sync.accounts')}
      </h3>
      <div>
        AniList
        {user.anilistId ? (
          <span>
            <Check size={14} />
            {t('sync.connected')}
          </span>
        ) : (
          <button
            type="button"
            disabled={!providers.enabled('anilist')}
            onClick={() => signIn('anilist', { redirectTo: '/profile/manage' })}
          >
            {t('sync.link')}{' '}
            {!providers.enabled('anilist') && ' (' + providers.hint + ')'}
          </button>
        )}
      </div>
      {user.anilistId && <LibrarySync key={user.id} />}
    </section>
  );
}
