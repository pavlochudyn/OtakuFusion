'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Flag, Pencil, Settings, Share2, Plus } from 'lucide-react';
import { canModerate } from '@/features/community/contracts';
import { useTranslation } from '@/i18n/useTranslation';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { VerifiedSealIcon } from '@/components/icons/verified-seal-icon';
import { cloudinaryAvatarUrl } from '@/shared/utils/cloudinary-avatar-url';

interface ProfileHeroProps {
  username: string;
  avatar?: string | null;
  isVerified?: boolean;
}

export function ProfileHero({
  username,
  avatar,
  isVerified,
}: ProfileHeroProps) {
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const [message, set] = useState('share');
  const path = usePathname();
  const initial = username.trim().charAt(0).toUpperCase() || '?';

  return (
    <header className="profile-hero">
      <Avatar className="profile-hero__avatar">
        <AvatarImage
          src={cloudinaryAvatarUrl(avatar, 120)}
          alt=""
          className="h-full w-full object-cover"
        />
        <AvatarFallback className="text-2xl">{initial}</AvatarFallback>
      </Avatar>
      <div className="profile-hero__meta">
        <h1 className="profile-hero__name">
          {username}
          {isVerified ? (
            <VerifiedSealIcon
              className="h-5 w-5 shrink-0 text-zinc-100"
              title={t('profile.emailVerified')}
            />
          ) : null}
        </h1>
        {user?.bio ? (
          <p>{user.bio}</p>
        ) : (
          <Link className="add-bio" href="/profile/manage">
            <Plus size={14} />
            {t('profile.addBio')}
          </Link>
        )}
      </div>
      <div className="identity-actions">
        <Link
          className="av-edit"
          aria-current={path === '/profile/manage' ? 'page' : undefined}
          href="/profile/manage"
        >
          <Pencil size={15} />
          {t('profile.edit')}
        </Link>
        <Link
          aria-current={path === '/profile/preferences' ? 'page' : undefined}
          aria-label={t('settings.title')}
          href="/profile/preferences"
        >
          <Settings size={15} />
        </Link>
        {canModerate(user?.role) && (
          <Link aria-label={t('community.reports')} href="/moderation">
            <Flag size={15} />
          </Link>
        )}
        <button
          className="text-violet-300"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                location.origin + '/profile/' + encodeURIComponent(username)
              );
              set('copied');
            } catch {
              set('copyFailed');
            }
          }}
        >
          <Share2 size={15} />
          {t('profile.' + message)}
        </button>
      </div>
    </header>
  );
}
