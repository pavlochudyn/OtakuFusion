'use client';
import Link from 'next/link';
import { useTranslation } from '@/i18n/useTranslation';
import { Alerts } from '@/features/profile/ui/alerts/Alerts';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  resolveReturnPath,
  withNextQuery,
} from '@/features/auth/lib/safe-next-path';
import { UserMenu } from '@/features/profile/ui/UserMenu/user-menu';

export const NavbarList = () => {
  const { t } = useTranslation('common');
  const { isAuth, user, isLoading } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const loginHref = withNextQuery(
    '/auth/login',
    resolveReturnPath(
      pathname,
      searchParams.toString() ? `?${searchParams.toString()}` : ''
    )
  );
  if (isLoading) return <div aria-busy="true" className="av-account-pending" />;
  return (
    <div className="flex h-full items-center">
      {isAuth && user ? (
        <div className="way-account">
          <Alerts />
          <UserMenu user={user} />
        </div>
      ) : (
        <Link className="av-login" href={loginHref}>
          {t('nav.signIn')}
        </Link>
      )}
    </div>
  );
};
