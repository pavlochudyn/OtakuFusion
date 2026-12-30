import type { MetadataRoute } from 'next';

import { DISCOVER_NAV_SECTIONS } from '@/shared/data/discover-nav';
import { getSiteMetadataUrl } from '@/lib/site-metadata-url';
import { sitemapIds } from '@/server/anivey/sitemap-ids';

// The catalog is not available during the build, so read it on request.
// The list itself is cached for a day.
export const dynamic = 'force-dynamic';

const pages: [string, 'daily' | 'weekly' | 'monthly' | 'yearly', number][] = [
  ['', 'daily', 1],
  ['/anime', 'daily', 0.9],
  ['/teams', 'weekly', 0.7],
  ['/search', 'weekly', 0.7],
  ['/about', 'monthly', 0.5],
  ['/privacy-policy', 'yearly', 0.3],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteMetadataUrl();
  const base = process.env.ANIVEY_API_URL;
  // Without the catalog the main pages are still listed.
  const ids = base ? await sitemapIds(base).catch(() => []) : [];

  return [
    ...pages.map(([path, changeFrequency, priority]) => ({
      url: siteUrl + path,
      changeFrequency,
      priority,
    })),
    ...DISCOVER_NAV_SECTIONS.map(({ id }) => ({
      url: `${siteUrl}/discover/${id}`,
      changeFrequency: 'daily' as const,
      priority: 0.75,
    })),
    ...ids.map((id) => ({
      url: `${siteUrl}/watch/${id}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
