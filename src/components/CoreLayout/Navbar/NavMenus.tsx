'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarDays,
  Heart,
  Info,
  LayoutGrid,
  ShieldCheck,
  Shuffle,
  UsersRound,
} from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { NavPending } from './NavPending';
import type { useRandomAnime } from './useRandomAnime';

export function AnimeMenu({
  random,
  onNavigate,
}: {
  random: ReturnType<typeof useRandomAnime>;
  onNavigate: () => void;
}) {
  const { t } = useTranslation('common');
  const path = usePathname();
  return (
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
          onClick={onNavigate}
        >
          <Icon size={17} />
          <span>
            {t('nav.' + id)}
            <small>{t('audit.' + id)}</small>
          </span>
          <NavPending />
        </Link>
      ))}
      <button
        type="button"
        disabled={random.busy}
        aria-busy={random.busy}
        onClick={random.open}
      >
        <Shuffle size={17} />
        <span>
          {t('nav.random')}
          <small role="status">
            {t(
              random.busy
                ? 'actions.loading'
                : random.failed
                  ? 'actions.retry'
                  : 'audit.random'
            )}
          </small>
        </span>
      </button>
      {random.failed && <small role="alert">{t('search.unavailable')}</small>}
    </div>
  );
}

export function InfoMenu({ onNavigate }: { onNavigate: () => void }) {
  const { t } = useTranslation('common');
  return (
    <div className="av-more">
      {(
        [
          ['/library', 'library', Heart],
          ['/teams', 'teams', UsersRound],
          ['/about', 'about', Info],
          ['/privacy-policy', 'privacy', ShieldCheck],
        ] as const
      ).map(([url, id, Icon]) => (
        <Link key={url} href={url} onClick={onNavigate}>
          <Icon size={16} />
          <span>
            {t('nav.' + id)}
            <small>{t('audit.' + id)}</small>
          </span>
          <NavPending />
        </Link>
      ))}
    </div>
  );
}
