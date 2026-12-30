'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { useProviders } from '../../hooks/useProviders';

export function ProviderButtons({
  busy,
  onChoose,
}: {
  busy: string;
  onChoose: (id: string) => void;
}) {
  const { t } = useTranslation('common');
  const providers = useProviders();
  return (
    <>
      {['Google', 'AniList'].map((x) => (
        <button
          type="button"
          key={x}
          className="way-provider"
          disabled={!providers.enabled(x.toLowerCase())}
          onClick={() => onChoose(x.toLowerCase())}
        >
          <b aria-hidden>{x === 'Google' ? 'G' : 'AL'}</b>
          {t('auth.continueWith', { name: x })}
          {!providers.enabled(x.toLowerCase()) && (
            <span className="way-provider-note">{providers.hint}</span>
          )}
          {busy === x.toLowerCase() && <span role="status">…</span>}
        </button>
      ))}
    </>
  );
}
