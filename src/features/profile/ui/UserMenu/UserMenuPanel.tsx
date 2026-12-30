'use client';
import {
  ArrowUpRight,
  Bookmark,
  ChevronRight,
  LibraryBig,
  LogOut,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { VerifiedSealIcon } from '@/components/icons/verified-seal-icon';
import { cloudinaryAvatarUrl } from '@/shared/utils/cloudinary-avatar-url';
import type { User } from './user-menu-types';

interface UserMenuPanelProps {
  user: User;
  loading: boolean;
  menuRef: React.RefObject<HTMLDivElement | null>;
  close: () => void;
  onLogout: () => void;
}

export function UserMenuPanel({
  user,
  loading,
  menuRef,
  close,
  onLogout,
}: UserMenuPanelProps) {
  const { t } = useTranslation('common');
  const path = usePathname();
  const tab = useSearchParams().get('tab');
  const library = path === '/profile/favorites';
  const links = [
    {
      href: '/profile/favorites?tab=lists',
      label: t('library.name'),
      Icon: LibraryBig,
      active: library && tab !== 'favorites',
    },
    {
      href: '/profile/favorites?tab=favorites',
      label: t('nav.favorites'),
      Icon: Bookmark,
      active: library && tab === 'favorites',
    },
    {
      href: '/profile/preferences',
      label: t('userMenu.settings'),
      Icon: Settings,
      active: path === '/profile/preferences',
    },
  ];
  return (
    <div ref={menuRef} className="user-menu__panel">
      <Link
        href="/profile"
        onClick={close}
        className="user-menu__profile"
        aria-current={path === '/profile' ? 'page' : undefined}
      >
        <Avatar className="user-menu__profile-avatar">
          <AvatarImage
            className="h-full w-full object-cover"
            src={cloudinaryAvatarUrl(user.avatar, 88)}
            alt=""
          />
          <AvatarFallback>{user.username[0]?.toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="user-menu__profile-meta">
          <strong>
            <b>{user.username}</b>
            {user.isVerified && (
              <VerifiedSealIcon
                className="h-4 w-4 shrink-0"
                title={t('profile.emailVerified')}
              />
            )}
          </strong>
          <small>{t('footer.profile')}</small>
        </div>
        <ArrowUpRight size={17} aria-hidden />
      </Link>
      <nav aria-label={t('footer.account')}>
        {links.map(({ href, label, Icon, active }) => (
          <Link
            className="user-menu__item"
            href={href}
            key={href}
            aria-current={active ? 'page' : undefined}
            onClick={close}
          >
            <Icon size={17} aria-hidden />
            {label}
            <ChevronRight size={14} aria-hidden />
          </Link>
        ))}
      </nav>
      <div className="user-menu__footer">
        <button
          type="button"
          className="user-menu__item"
          disabled={loading}
          onClick={onLogout}
        >
          <LogOut size={17} aria-hidden />
          {loading ? t('userMenu.loggingOut') : t('userMenu.logout')}
        </button>
      </div>
    </div>
  );
}
