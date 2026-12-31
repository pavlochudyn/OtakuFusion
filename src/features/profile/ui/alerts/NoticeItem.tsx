'use client';
import { TitleLink } from '@/components/ui/TitleLink';
import { Bell, Check } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { relativeTime } from '@/i18n/relative-time';
import type { Notice } from './useInbox';

export function NoticeItem({
  notice: n,
  busy,
  onRead,
  onOpen,
}: {
  notice: Notice;
  busy: boolean;
  onRead: () => void;
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation('common');
  return (
    <article data-unread={!n.read}>
      <Bell size={16} />
      <TitleLink
        href={'/watch/' + n.animeId}
        onClick={() => {
          onOpen();
          if (!n.read) onRead();
        }}
      >
        <strong>{n.title}</strong>
        <small>{t('alerts.item', { number: n.episode })}</small>
        <time dateTime={n.airedAt}>
          {relativeTime(new Date(n.airedAt), i18n.language)}
        </time>
      </TitleLink>
      {!n.read && (
        <button
          aria-label={t('alerts.read', { title: n.title })}
          disabled={busy}
          onClick={onRead}
        >
          <Check size={18} />
        </button>
      )}
    </article>
  );
}
