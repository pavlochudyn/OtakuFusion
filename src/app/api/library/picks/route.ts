import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { anilistRequest } from '@/lib/anilist/client';
import type { AniListMedia } from '@/lib/anilist/types';
import { mapAniListMediaToAnimeInfo } from '@/lib/anilist/mapAniListMedia';
import { isBlockedAnimeMedia } from '@/lib/anime-content-policy';
export async function GET() {
  const user = await getUserFromRequest();
  if (!user) return new Response(null, { status: 401 });
  const list = await prisma.userAnimeStatus.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' },
    select: { animeId: true, status: true },
  });
  const ids = list
    .filter((r) => r.status === 'COMPLETED' || r.status === 'WATCHING')
    .slice(0, 5)
    .map((r) => r.animeId);
  const exclude = new Set(list.map((r) => r.animeId));
  const json = (items: unknown) =>
    Response.json(items, { headers: { 'Cache-Control': 'private, no-store' } });
  if (!ids.length) return json([]);
  try {
    const data = await anilistRequest<{ Page: { media: AniListMedia[] } }>(
      `query($ids:[Int]){
 Page(perPage:5){media(id_in:$ids,type:ANIME){id recommendations(sort:RATING_DESC,perPage:10){
 nodes{mediaRecommendation{id type title{romaji english native} genres isAdult coverImage{large} averageScore format seasonYear status episodes duration}}
 }}}
 }`,
      { ids }
    );
    const ranked = new Map<number, { media: AniListMedia; points: number }>();
    for (const seed of data.Page.media) {
      seed.recommendations?.nodes?.forEach((node, i) => {
        const media = node?.mediaRecommendation;
        if (
          !media ||
          media.type !== 'ANIME' ||
          exclude.has(media.id) ||
          isBlockedAnimeMedia(media) ||
          !media.coverImage?.large
        )
          return;
        ranked.set(media.id, {
          media,
          points: (ranked.get(media.id)?.points ?? 0) + 10 - i,
        });
      });
    }
    return json(
      [...ranked.values()]
        .sort((a, b) => b.points - a.points)
        .slice(0, 5)
        .map((v) => mapAniListMediaToAnimeInfo(v.media))
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
