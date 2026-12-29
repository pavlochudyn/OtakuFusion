import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { statuses } from '@/features/watch/list';
import { limited, sameOrigin } from '@/server/auth/limit';
import { getAniListMediaById } from '@/lib/anilist';
import { assertAnimeMediaAllowed } from '@/lib/anime-content-policy';
type Context = { params: Promise<{ id: string }> };
const body = z.strictObject({ status: z.enum(statuses) });
const fail = (status: number) => Response.json({ error: status }, { status });
async function handle(req: Request, { params }: Context) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) return fail(400);
  const animeId = Number(id);
  const user = await getUserFromRequest();
  if (req.method !== 'GET') {
    if (!user) return fail(401);
    if (!sameOrigin(req)) return fail(403);
    if (limited(req, 'list:' + user.id, 40)) return fail(429);
    const key = { userId: user.id, animeId };
    if (req.method === 'DELETE')
      await prisma.userAnimeStatus.deleteMany({ where: key });
    else {
      const input = body.safeParse(await req.json().catch(() => null));
      if (!input.success) return fail(400);
      try {
        assertAnimeMediaAllowed(await getAniListMediaById(id));
      } catch {
        return fail(422);
      }
      await prisma.userAnimeStatus.upsert({
        where: { userId_animeId: key },
        create: { ...key, ...input.data },
        update: input.data,
      });
    }
  }
  const grouped = prisma.userAnimeStatus.groupBy({
    by: ['status'],
    where: { animeId },
    _count: { _all: true },
  });
  const [rows, entry] = await prisma.$transaction(
    [
      grouped,
      prisma.userAnimeStatus.findUnique({
        where: { userId_animeId: { animeId, userId: user?.id ?? '' } },
        select: { status: true },
      }),
    ],
    { isolationLevel: 'RepeatableRead' }
  );
  const counts = Object.fromEntries(
    statuses.map((s) => [s, rows.find((r) => r.status === s)?._count._all ?? 0])
  );
  return Response.json(
    { counts, mine: entry?.status ?? null },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
export { handle as GET, handle as PUT, handle as DELETE };
