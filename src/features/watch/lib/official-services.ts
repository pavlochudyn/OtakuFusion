/** Streaming services that hold licences, in the order they are shown. */
const SERVICES = [
  { name: 'Crunchyroll', color: '#f88b24', hosts: ['crunchyroll.com'] },
  { name: 'Netflix', color: '#e50914', hosts: ['netflix.com'] },
  {
    name: 'Prime Video',
    color: '#1a98ff',
    hosts: ['primevideo.com', 'amazon.com', 'amazon.de'],
  },
  { name: 'Disney+', color: '#3f6df5', hosts: ['disneyplus.com'] },
  { name: 'ADN', color: '#0096ff', hosts: ['animationdigitalnetwork.com'] },
  { name: 'HIDIVE', color: '#00aeef', hosts: ['hidive.com'] },
  { name: 'Hulu', color: '#1ce783', hosts: ['hulu.com'] },
] as const;

export interface OfficialService {
  name: string;
  color: string;
  url: string;
}

type Link = { url?: string | null; type?: string | null } | null;

/**
 * Picks the official services from AniList's links, one link per service.
 * The address decides, not the label, so an edited AniList entry cannot
 * put another site behind a known name.
 */
export function officialServices(links?: Link[] | null): OfficialService[] {
  const urls = (links ?? []).flatMap((link) => {
    if (link?.type !== 'STREAMING' || !link.url) return [];
    try {
      const url = new URL(link.url);
      if (url.protocol === 'http:') url.protocol = 'https:';
      return url.protocol === 'https:' ? [url] : [];
    } catch {
      return [];
    }
  });
  return SERVICES.flatMap(({ name, color, hosts }) => {
    const url = urls.find(({ hostname }) =>
      hosts.some((host) => hostname === host || hostname.endsWith('.' + host))
    );
    return url ? [{ name, color, url: url.href }] : [];
  });
}
