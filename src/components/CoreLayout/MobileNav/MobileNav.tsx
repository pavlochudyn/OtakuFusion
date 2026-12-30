'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, House, LayoutGrid, Sparkles, UserRound } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { useAuth } from '@/context/AuthContext';
import { NavPending } from '../Navbar/NavPending';
import './MobileNav.scss';

/** The main sections within thumb reach. Shown on phones only. */
export function MobileNav() {
  const { t } = useTranslation('common');
  const path = usePathname();
  const { isAuth } = useAuth();
  const links = [
    ['/', t('nav.home'), House, path === '/'],
    ['/anime', t('nav.catalogShort'), LayoutGrid, path.startsWith('/anime')],
    ['/discover/new', t('nav.new'), Sparkles, path === '/discover/new'],
    ['/library', t('nav.library'), Heart, path === '/library'],
    [
      isAuth ? '/profile' : '/auth/login',
      t(isAuth ? 'footer.profile' : 'nav.signIn'),
      UserRound,
      path.startsWith('/profile') || path.startsWith('/auth'),
    ],
  ] as const;
  return (
    <nav className="mobile-nav" aria-label={t('footer.navigation')}>
      {links.map(([href, name, Icon, current]) => (
        <Link
          key={href}
          href={href}
          aria-current={current ? 'page' : undefined}
        >
          <span>
            <Icon size={20} aria-hidden />
          </span>
          {name}
          <NavPending />
        </Link>
      ))}
    </nav>
  );
}
