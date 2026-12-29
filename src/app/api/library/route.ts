import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getAniListMediaById, mapAniListMediaToAnimeInfo } from '@/lib/anilist';
import { isBlockedAnimeInfo } from '@/lib/anime-content-policy';
export async function GET(req: Request) {
  const user = await getUserFromRequest();
  if (!user) return new Response(null, { status: 401 });
  const rows = await prisma.userAnimeStatus.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' },
    select: { animeId: true, status: true, score: true, progress: true },
  });
  if (!new URL(req.url).searchParams.has('cards')) return Response.json(rows);
  const result = [];
  for (let i = 0; i < rows.length; i += 6) {
    if (req.signal.aborted) break;
    result.push(
      ...(await Promise.all(
        rows.slice(i, i + 6).map(async (row) => {
          try {
            const anime = mapAniListMediaToAnimeInfo(
              await getAniListMediaById(String(row.animeId))
            );
            return isBlockedAnimeInfo(anime) ? null : { ...row, anime };
          } catch {
            return { ...row, anime: null };
          }
        })
      ))
    );
  }
  return Response.json(result.filter(Boolean));
}
