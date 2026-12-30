'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { WaySelect } from '@/components/ui/WaySelect';
import { Card } from '@/features/catalog/ui/Card/Card';
import { colors, statuses } from '@/features/watch/lib/list';
import type { LibraryRow } from './useLibraryCards';

export function ShelfItem({
  row: r,
  episode: ep,
  busy,
  onStatus,
}: {
  row: LibraryRow & { title: string };
  episode?: number;
  busy: boolean;
  onStatus: (status: string) => void;
}) {
  const { t } = useTranslation('common');
  return (
    <div className="shelf-item">
      {r.anime ? (
        <Card anime={r.anime} />
      ) : (
        <p className="shelf-missing">
          {r.title} · {t('lists.noMetadata')}
        </p>
      )}
      <small className="shelf-progress" style={{ color: colors[r.status] }}>
        ● {t('lists.' + r.status)}{' '}
        {r.progress ? ' · ' + t('lists.watched', { count: r.progress }) : ''}{' '}
        {r.score ? ' · ' + r.score / 10 + '/10' : ''}{' '}
        {ep ? ' · ' + t('lists.ep', { number: ep }) : ''}
      </small>
      <WaySelect
        label={t('lists.change')}
        value={r.status}
        options={[
          ...statuses.map((s) => ({
            value: s,
            label: t('lists.' + s),
            disabled: busy,
          })),
          {
            value: '',
            label: t('lists.remove'),
            disabled: busy,
          },
        ]}
        onChange={onStatus}
      />
    </div>
  );
}
