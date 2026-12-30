'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslation } from '@/i18n/useTranslation';
import { ArrowUpRight, ShieldCheck, ArrowDown } from 'lucide-react';
import './WayInfo.scss';

export function InfoHero({ policy = false }: { policy?: boolean }) {
  const { t } = useTranslation('common');
  const section = policy ? 'privacy' : 'about';
  return (
    <header className="wi-hero" id="overview">
      <div>
        <nav aria-label="Aniway">
          <Link href="/about" aria-current={!policy ? 'page' : undefined}>
            {t('about.title')}
          </Link>
          <Link
            href="/privacy-policy"
            aria-current={policy ? 'page' : undefined}
          >
            {t('privacy.title')}
          </Link>
        </nav>
        <h1>{t(section + '.title')}</h1>
        {policy && (
          <small>
            {t('privacy.effective')} {t('privacy.effectiveDate')}
          </small>
        )}
        <p>{t(section + '.intro')}</p>
        {!policy && (
          <a className="wi-primary" href="#features">
            {t('about.s3Title').replace(/^\d+\.\s*/, '')}{' '}
            <ArrowDown size={16} />
          </a>
        )}
      </div>
      <div className="wi-mark" aria-hidden="true">
        <i />
        <i />
        {policy ? (
          <ShieldCheck strokeWidth={1.35} />
        ) : (
          <Image
            src="/brand/way-mark.svg"
            width={144}
            height={144}
            alt=""
            unoptimized
          />
        )}
      </div>
    </header>
  );
}
const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();

export function Contacts() {
  return (
    <div className="wi-links">
      {[
        ...(email ? [[email, 'mailto:' + email]] : []),
        ['GitHub', 'https://github.com/pavlochudyn'],
        ['LinkedIn', 'https://www.linkedin.com/in/pavlo-chudyn-978547246'],
      ].map(([label, url]) => (
        <a key={label} href={url} target="_blank" rel="noopener noreferrer">
          {label}
          <ArrowUpRight size={15} />
        </a>
      ))}
    </div>
  );
}
