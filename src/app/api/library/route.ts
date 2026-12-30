import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { mapAniListMediaToAnimeInfo } from '@/lib/anilist';
import { filterAniListMediaArray } from '@/lib/anime-content-policy';
import { anilistRequest } from '@/lib/anilist/client';
import type { AniListMedia } from '@/lib/anilist/types';
export async function GET(req: Request) {
  const user = await getUserFromRequest();
  if (!user) return new Response(null, { status: 401 });
  const params = new URL(req.url).searchParams;
  const ids = params.get('ids')?.split(',').map(Number);
  if (
    ids &&
    (ids.length > 50 ||
      ids.some((id) => !Number.isSafeInteger(id) || id < 1 || id > 2147483647))
  )
    return new Response(null, { status: 400 });
  const rows = await prisma.userAnimeStatus.findMany({
    where: { userId: user.id, ...(ids && { animeId: { in: ids } }) },
    orderBy: [{ updatedAt: 'desc' }, { animeId: 'asc' }],
    select: { animeId: true, status: true, score: true, progress: true },
  });
  if (!params.has('cards')) return Response.json(rows);

  const result = [];
  for (let i = 0; i < rows.length; i += 50) {
    req.signal.throwIfAborted();
    const batch = rows.slice(i, i + 50);
    try {
      const { Page } = await anilistRequest<{
        Page: { media: AniListMedia[] };
      }>(
        'query($ids:[Int]){Page(perPage:50){media(id_in:$ids,type:ANIME){id idMal title{romaji english native} coverImage{extraLarge large medium} format duration status episodes averageScore seasonYear genres synonyms isAdult startDate{year month day}}}}',
        { ids: batch.map((r) => r.animeId) },
        req.signal
      );
      const allowed = new Map(
        filterAniListMediaArray(Page.media).map((m) => [m.id, m])
      );
      const returned = new Set(Page.media.map((m) => m.id));
      const cards = batch.flatMap((row) => {
        const m = allowed.get(row.animeId);
        if (!m && returned.has(row.animeId)) return [];
        return [{ ...row, anime: m ? mapAniListMediaToAnimeInfo(m) : null }];
      });
      result.push(...cards);
    } catch {
      req.signal.throwIfAborted();
      result.push(...batch.map((row) => ({ ...row, anime: null })));
    }
  }
  return Response.json(result.filter(Boolean));
}
