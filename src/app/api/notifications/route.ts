import { z } from 'zod';
import { unstable_cache } from 'next/cache';
import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getAniListMediaById, getAniListScheduleByDate } from '@/lib/anilist';
import { assertAnimeMediaAllowed } from '@/lib/anime-content-policy';
import { limited, sameOrigin } from '@/server/auth/limit';
import { released } from '@/features/profile/lib/releases';
const schedule = unstable_cache(getAniListScheduleByDate, ['episode-alerts'], {
  revalidate: 300,
});
const fail = (status: number) => new Response(null, { status });
export async function GET(req: Request) {
  const user = await getUserFromRequest();
  if (!user) return fail(401);
  const userId = user.id;
  const cursor = new URL(req.url).searchParams.get('before');
  const profile = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      alertsEnabled: true,
      subscriptions: { select: { animeId: true, since: true } },
    },
  });
  let delayed = false;
  const since = new Map(profile.subscriptions.map((s) => [s.animeId, s.since]));
  if (!cursor && profile.alertsEnabled && since.size) {
    const now = Date.now(),
      first = Math.min(...Array.from(since.values(), (d) => d.getTime()));
    const days = Array.from({ length: 7 }, (_, i) =>
      new Date(now - i * 86400000).toISOString().slice(0, 10)
    ).filter((day) => day >= new Date(first).toISOString().slice(0, 10));
    const data = await Promise.allSettled(days.map((day) => schedule(day)));
    delayed = data.some((r) => r.status === 'rejected');
    const rows = released(
      data.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])),
      since,
      now
    );
    if (rows.length)
      await prisma.episodeNotice.createMany({
        data: rows.map((r) => ({ ...r, userId })),
        skipDuplicates: true,
      });
  }
  const [items, unread] = await prisma.$transaction([
    prisma.episodeNotice.findMany({
      where: { userId },
      orderBy: [{ airedAt: 'desc' }, { id: 'desc' }],
      take: 21,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        title: true,
        animeId: true,
        episode: true,
        airedAt: true,
        read: true,
      },
    }),
    prisma.episodeNotice.count({ where: { userId, read: false } }),
  ]);
  return Response.json(
    {
      items: items.slice(0, 20),
      more: items.length > 20,
      unread,
      enabled: profile.alertsEnabled,
      subscriptions: [...since.keys()],
      delayed,
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
const action = z.union([
  z.strictObject({ read: z.string().min(1).max(64) }),
  z.strictObject({ enabled: z.boolean() }),
  z.strictObject({
    animeId: z.number().int().positive().max(999999999),
    subscribe: z.boolean(),
  }),
]);
export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return fail(403);
  const user = await getUserFromRequest();
  if (!user) return fail(401);
  const userId = user.id;
  if (limited(req, 'alerts:' + userId, 60)) return fail(429);
  const a = action.safeParse(await req.json().catch(() => null));
  if (!a.success) return fail(400);
  const d = a.data;
  if ('read' in d)
    await prisma.episodeNotice.updateMany({
      where: {
        userId,
        read: false,
        ...(d.read === 'all' ? {} : { id: d.read }),
      },
      data: { read: true },
    });
  else if ('enabled' in d) {
    await prisma.$transaction(async (tx) => {
      const changed = await tx.user.updateMany({
        where: { id: userId, alertsEnabled: !d.enabled },
        data: { alertsEnabled: d.enabled },
      });
      if (d.enabled && changed.count)
        await tx.animeSubscription.updateMany({
          where: { userId },
          data: { since: new Date() },
        });
    });
  } else {
    const key = { userId, animeId: d.animeId };
    if (d.subscribe) {
      try {
        assertAnimeMediaAllowed(await getAniListMediaById(String(d.animeId)));
      } catch {
        return fail(422);
      }
      await prisma.animeSubscription.upsert({
        where: { userId_animeId: key },
        create: key,
        update: {},
      });
    } else await prisma.animeSubscription.deleteMany({ where: key });
  }
  return Response.json({ ok: true });
}
