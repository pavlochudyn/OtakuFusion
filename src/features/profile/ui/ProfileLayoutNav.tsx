'use client';
import { useTranslation } from '@/i18n/useTranslation';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MagneticGroup } from './Indicator';
export function ProfileLayoutNav() {
  const { t } = useTranslation('common');
  const path = usePathname();
  return (
    <MagneticGroup className="way-switch" label={t('footer.profile')}>
      {[
        ['/profile', 'profile.statistics'],
        ['/profile/favorites', 'library.name'],
        ['/profile/manage/achievements', 'profile.achievements'],
      ].map(([href, name]) => (
        <Link
          key={href}
          href={href.endsWith('/favorites') ? href + '?tab=lists' : href}
          aria-current={path === href ? 'page' : undefined}
        >
          {t(name)}
        </Link>
      ))}
    </MagneticGroup>
  );
}
