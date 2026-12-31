'use client';
import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import type { OfficialService } from '../../lib/official-services';

const LOGOS: Record<string, string> = {
  // The view box leaves out the wordmark, unreadable at this size.
  Crunchyroll: '/icon/Crunchyroll_Logo.svg#svgView(viewBox(19,0,213,213))',
  Netflix: '/icon/Netflix_icon.svg',
};

export function TitleServices({ services }: { services: OfficialService[] }) {
  const { t } = useTranslation('common');
  return (
    <section className="av-card av-services" aria-labelledby="services-heading">
      <h2 id="services-heading" className="av-label">
        {t('watch.official')}
      </h2>
      <ul>
        {services.map(({ name, color, url }) => (
          <li key={name}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('watch.officialOpen', { name })}
            >
              {LOGOS[name] ? (
                <Image
                  src={LOGOS[name]}
                  alt=""
                  width={22}
                  height={22}
                  unoptimized
                />
              ) : (
                <i style={{ background: color }} aria-hidden="true">
                  {name[0]}
                </i>
              )}
              {name}
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <small>{t('watch.officialHint')}</small>
    </section>
  );
}
