'use client';
import { Clock3, X } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';

export function RecentSearches({
  recent,
  onPick,
  onRemove,
}: {
  recent: string[];
  onPick: (query: string) => void;
  onRemove: (query: string) => void;
}) {
  const { t } = useTranslation('common');
  return (
    <div className="av-history">
      {recent.length ? (
        <>
          <strong>{t('nav.recent')}</strong>
          {recent.map((x) => (
            <div key={x}>
              <button onClick={() => onPick(x)}>
                <Clock3 size={15} />
                {x}
              </button>
              <button
                aria-label={t('nav.remove') + ' ' + x}
                onClick={() => onRemove(x)}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </>
      ) : (
        <p>{t('nav.hint')}</p>
      )}
    </div>
  );
}
