'use client';

import { useTranslation } from '@/i18n/useTranslation';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useDropdown } from '@/hooks/useDropdown';
import { cloudinaryAvatarUrl } from '@/shared/utils/cloudinary-avatar-url';

import { UserMenuPanel } from './UserMenuPanel';
import type { User } from './user-menu-types';
import { useNavAvatarHold } from './useNavAvatarHold';
import './user-menu.scss';

export type { User } from './user-menu-types';

type UserMenuProps = {
  user: User;
};

export function UserMenu({ user }: UserMenuProps) {
  const { t } = useTranslation('common');
  const { isOpen, toggle, close, triggerRef, menuRef } = useDropdown<
    HTMLButtonElement,
    HTMLDivElement
  >();
  const [loading, setLoading] = useState(false);
  const {
    logout,
    profileSavePending,
    profileNavbarAvatarHold,
    setProfileNavbarAvatarHold,
  } = useAuth();
  const router = useRouter();

  const showNavAvatarSkeleton = profileSavePending || profileNavbarAvatarHold;

  useNavAvatarHold(
    user?.avatar,
    profileNavbarAvatarHold,
    setProfileNavbarAvatarHold
  );

  async function handleLogout() {
    try {
      setLoading(true);
      close();
      await logout();
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className={`user-menu${isOpen ? ' user-menu--open' : ''}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isOpen) {
          close();
          triggerRef.current?.focus();
          return;
        }
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        if (!isOpen) toggle();
        requestAnimationFrame(() => {
          const items = Array.from(
            menuRef.current?.querySelectorAll<HTMLElement>(
              'a,button:enabled'
            ) ?? []
          );
          const current = items.findIndex(
            (el) => el === document.activeElement
          );
          const index =
            current < 0
              ? step > 0
                ? 0
                : items.length - 1
              : (current + step + items.length) % items.length;
          items[index]?.focus();
        });
      }}
    >
      <button
        type="button"
        className="user-menu__avatar-wrap"
        ref={triggerRef}
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={t('profile.menu', { name: user.username })}
      >
        {showNavAvatarSkeleton ? (
          <Skeleton className="h-9 min-h-0 w-9 shrink-0 rounded-full" />
        ) : (
          <Avatar className="h-9 w-9 items-center justify-center">
            <AvatarImage
              className="h-9 w-9 rounded-full object-cover"
              src={cloudinaryAvatarUrl(user?.avatar, 36)}
              alt=""
            />
            <AvatarFallback className="user-menu__initial">
              {user.username?.[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
        )}
      </button>

      {isOpen ? (
        <UserMenuPanel
          user={user}
          loading={loading}
          menuRef={menuRef}
          close={close}
          onLogout={handleLogout}
        />
      ) : null}
    </div>
  );
}
