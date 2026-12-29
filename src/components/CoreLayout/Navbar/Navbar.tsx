'use client';
import {
  restoreMotion,
  toggleMotion,
  useMotionEnabled,
} from '@/components/ui/motionPreference';
import { MagneticGroup } from '@/features/profile/ui/Indicator';
import { WayLogo } from '@/components/WayLogo';
import Link, { useLinkStatus } from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  ChevronDown,
  Menu,
  Shuffle,
  X,
  CalendarDays,
  Info,
  LayoutGrid,
  Heart,
  UsersRound,
  ShieldCheck,
} from 'lucide-react';
import { catalogPage } from '@/lib/api/web-catalog';
import { NavbarList } from './NavbarList/NavbarList';
import { QuickSearch } from './QuickSearch';
import './Navbar.scss';

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span aria-hidden className="way-pending" /> : null;
}
export function Navbar() {
  const { t } = useTranslation('common');
  const animate = useMotionEnabled();
  useEffect(restoreMotion, []);
  const path = usePathname(),
    router = useRouter();
  const [open, set] = useState<'anime' | 'more' | 'mobile' | null>(null);
  const [randomError, failRandom] = useState(false);
  const [busy, loading] = useState(false);
  const root = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: Event) {
      if (!root.current?.contains(e.target as Node)) set(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        set(null);
        opener.current?.focus();
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  async function random() {
    loading(true);
    failRandom(false);
    try {
      const items = (
        await catalogPage({
          sort: ['POPULARITY_DESC'],
          perPage: 50,
          page: 1 + Math.floor(Math.random() * 5),
        })
      )?.media;
      if (!items?.length) throw Error();
      router.push(
        '/watch/' + items[Math.floor(Math.random() * items.length)].id
      );
      set(null);
    } catch {
      failRandom(true);
    } finally {
      loading(false);
    }
  }
  function link(url: string, name: string) {
    return (
      <Link
        key={url}
        href={url}
        prefetch
        aria-current={path === url ? 'page' : undefined}
        onClick={() => set(null)}
      >
        {name}
        <Pending />
      </Link>
    );
  }
  const main = ['new', 'top'].map((id) =>
    link('/discover/' + id, t('nav.' + id))
  );
  const anime = (
    <div className="av-more av-shortcuts">
      {(
        [
          ['/anime', 'catalog', LayoutGrid],
          ['/discover/new', 'schedule', CalendarDays],
        ] as const
      ).map(([url, id, Icon]) => (
        <Link
          key={url}
          href={url}
          aria-current={path === url ? 'page' : undefined}
          onClick={() => set(null)}
        >
          <Icon size={17} />
          <span>
            {t('nav.' + id)}
            <small>{t('audit.' + id)}</small>
          </span>
          <Pending />
        </Link>
      ))}
      <button type="button" disabled={busy} aria-busy={busy} onClick={random}>
        <Shuffle size={17} />
        <span>
          {t('nav.random')}
          <small role="status">
            {t(
              busy
                ? 'actions.loading'
                : randomError
                  ? 'actions.retry'
                  : 'audit.random'
            )}
          </small>
        </span>
      </button>
      {randomError && <small role="alert">{t('search.unavailable')}</small>}
    </div>
  );
  const more = (
    <div className="av-more">
      {(
        [
          ['/library', 'library', Heart],
          ['/teams', 'teams', UsersRound],
          ['/about', 'about', Info],
          ['/privacy-policy', 'privacy', ShieldCheck],
        ] as const
      ).map(([url, id, Icon]) => (
        <Link key={String(url)} href={String(url)} onClick={() => set(null)}>
          <Icon size={16} />
          <span>
            {t('nav.' + String(id))}
            <small>{t('audit.' + id)}</small>
          </span>
          <Pending />
        </Link>
      ))}
      <button
        type="button"
        className="way-motion-toggle"
        role="switch"
        aria-checked={animate}
        onClick={toggleMotion}
      >
        <Sparkles size={16} /> <span>{t('actions.motion')}</span>
        <i aria-hidden="true" />
      </button>
    </div>
  );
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
            failRandom(false);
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
    <nav className="navbar av-nav" ref={root}>
      {trigger('mobile')}
      <Link prefetch href="/" className="av-brand" onClick={() => set(null)}>
        <WayLogo />
        <Pending />
      </Link>
      <MagneticGroup activeOnly className="av-links">
        {trigger('anime')}
        {main}
        {trigger('more')}
      </MagneticGroup>
      <div className="av-tools">
        <QuickSearch onOpen={() => set(null)} />
        <Suspense fallback={<div aria-busy="true" style={{ width: 75 }} />}>
          <NavbarList />
        </Suspense>
      </div>
    </nav>
  );
}
