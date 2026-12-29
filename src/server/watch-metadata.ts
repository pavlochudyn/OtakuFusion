import 'server-only';
import { cache } from 'react';
import { getWatchAnimeCatalogMeta } from '@/lib/api/anime-info';

// Share one request between generateMetadata and the streamed client tree.
export const watchMetadata = cache((id: string) =>
  getWatchAnimeCatalogMeta(id).catch(() => null)
);
