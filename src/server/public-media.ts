import 'server-only';
import { unstable_cache } from 'next/cache';
import { getAniListMediaPage } from '@/lib/anilist';

import { PHASE_PRODUCTION_BUILD } from 'next/constants';

// Build and dev may render partial feeds. An ISR refresh must fail before
// publishing a placeholder over an existing production page.
export function isRefresh() {
  return (
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD
  );
}

type Params = Parameters<typeof getAniListMediaPage>[0];
type Page = Awaited<ReturnType<typeof getAniListMediaPage>>;

// A degraded catalog is still useful for this render, but must not replace good data in the Data Cache.
class PartialPage extends Error {
  constructor(readonly page: Page) {
    super('Incomplete public catalog page');
  }
}
const read = unstable_cache(
  async (params: Params) => {
    const result = await getAniListMediaPage(params);
    if (!result.media?.length || result.degraded) throw new PartialPage(result);
    return result;
  },
  [
    'public-media-v1',
    process.env.ANIVEY_API_URL ?? 'default',
    process.env.ANIVEY_CATALOG ?? 'on',
  ],
  { revalidate: 300 }
);

export async function publicMedia(
  params: Params,
  required = false
): Promise<Page> {
  if (params.search || (params.page ?? 1) > 2)
    return getAniListMediaPage(params);
  try {
    return await read(params);
  } catch (error) {
    if (!required && error instanceof PartialPage) return error.page;
    throw error;
  }
}

export function defaultCatalog() {
  return publicMedia({ page: 1, sort: ['POPULARITY_DESC'], perPage: 25 });
}
