'use client';
import { Suspense, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { WayLogo } from '@/components/WayLogo';
import { MagneticGroup } from '@/features/profile/ui/Indicator';
import { useDismiss } from '@/hooks/useDismiss';
import { NavbarList } from './NavbarList/NavbarList';
import { AnimeMenu, InfoMenu } from './NavMenus';
import { NavPending } from './NavPending';
import { QuickSearch } from './QuickSearch/QuickSearch';
import { useRandomAnime } from './useRandomAnime';
import './Navbar.scss';

export function Navbar() {
  const { t } = useTranslation('common');
  const path = usePathname(),
    router = useRouter();
  const [open, set] = useState<'anime' | 'more' | 'mobile' | null>(null);
  const close = () => set(null);
  const random = useRandomAnime(close);
  const root = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  useDismiss(open !== null, root, (byKeyboard) => {
    close();
    if (byKeyboard) opener.current?.focus();
  });
  function link(url: string, name: string) {
    return (
      <Link
        key={url}
        href={url}
        prefetch
        aria-current={path === url ? 'page' : undefined}
        onClick={close}
      >
        {name}
        <NavPending />
      </Link>
    );
  }
  const main = ['new', 'top'].map((id) =>
    link('/discover/' + id, t('nav.' + id))
  );
  const anime = <AnimeMenu random={random} onNavigate={close} />;
  const more = <InfoMenu onNavigate={close} />;
  function warmCatalog() {
    if (path !== '/anime') router.prefetch('/anime');
  }
  function warmInfo() {
    router.prefetch('/privacy-policy');
    router.prefetch('/about');
  }
  function trigger(id: 'anime' | 'more' | 'mobile') {
    const current =
      id === 'anime'
        ? path.startsWith('/anime')
        : id === 'more' &&
          ['/library', '/teams', '/about', '/privacy-policy'].includes(path);
    return (
      <div className={'av-drop av-' + id}>
        <button
          onPointerEnter={id === 'anime' ? warmCatalog : warmInfo}
          onFocus={id === 'anime' ? warmCatalog : warmInfo}
          data-current={current}
          aria-expanded={open === id}
          aria-label={id === 'mobile' ? t('nav.menu') : undefined}
          onClick={(e) => {
            if (id === 'mobile' && open !== id) warmCatalog();
            opener.current = e.currentTarget;
            random.reset();
            set(open === id ? null : id);
          }}
        >
          {id === 'mobile' ? (
            open === id ? (
              <X />
            ) : (
              <Menu />
            )
          ) : (
            <>
              {t('nav.' + id)}
              <ChevronDown size={14} />
            </>
          )}
        </button>
        {open === id && (
          <div className="av-panel">
            {id === 'mobile' ? (
              <>
                <div className="av-formats">{main}</div>
                {anime}
                {more}
              </>
            ) : id === 'anime' ? (
              anime
            ) : (
              more
            )}
          </div>
        )}
      </div>
    );
  }
  return (
    <nav className="navbar av-nav" aria-label={t('nav.menu')} ref={root}>
      {trigger('mobile')}
      <Link prefetch href="/" className="av-brand" onClick={close}>
        <WayLogo />
        <NavPending />
      </Link>
      <MagneticGroup className="av-links">
        {trigger('anime')}
        {main}
        {trigger('more')}
      </MagneticGroup>
      <div className="av-tools">
        <QuickSearch onOpen={close} />
        <Suspense
          fallback={<div aria-busy="true" className="av-account-pending" />}
        >
          <NavbarList />
        </Suspense>
      </div>
    </nav>
  );
}
