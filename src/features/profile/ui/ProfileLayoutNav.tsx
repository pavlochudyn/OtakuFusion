'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MagneticGroup } from './Indicator';
export function ProfileLayoutNav() {
  const path = usePathname();
  return (
    <MagneticGroup className="way-switch" label="Profile">
      {[
        ['/profile', 'Statistics'],
        ['/profile/favorites', 'Library'],
        ['/profile/manage/achievements', 'Achievements'],
      ].map(([href, name]) => (
        <Link
          key={href}
          href={href.endsWith('/favorites') ? href + '?tab=lists' : href}
          aria-current={path === href ? 'page' : undefined}
        >
          {name}
        </Link>
      ))}
    </MagneticGroup>
  );
}
