import {
  receiptStatus,
  receiptRetention,
} from '@/features/watch/lib/progress-receipt';
import { advance } from '@/features/profile/lib/episode-sync';
import { getAniListMediaById } from '@/lib/anilist';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { handleRouteError, unauthorizedResponse } from '@/lib/http';
import { ContinueWatchingEntrySchema } from '@/shared/schemas/api';
import {
  parseContinueWatchingEntries,
  MAX_CONTINUE_WATCHING_ENTRIES,
} from '@/features/watch/lib/continue-watching-list';
import { continueWatchingEpisodeParam } from '@/features/watch/lib/continue-watching-display';
import { isBlockedAnimeInfo } from '@/lib/anime-content-policy';

const id = z.string().min(1).max(64);
const action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('remove'), animeId: id }),
  z.object({
    type: z.literal('progress'),
    entry: ContinueWatchingEntrySchema,
    seconds: z.number().int().min(0).max(120),
  }),
  z.object({
    type: z.literal('complete'),
    activity: z.object({
      animeId: id,
      episodeId: z.string().min(1).max(128),
      episodeNum: z.number().int().nonnegative().optional(),
      data_id: z.number().int().positive().optional(),
      title: z.string().max(500).optional(),
      poster: z.string().max(2000).optional(),
      genres: z.array(z.string().max(80)).max(20).optional(),
      watchedAt: z.number().int().positive(),
    }),
  }),
]);

export async function GET() {
  try {
    const user = await getUserFromRequest();
    if (!user) return unauthorizedResponse();
    const where = { userId: user.id };
    const [doc, rows, sum] = await prisma.$transaction([
      prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { continueWatching: true },
      }),
      prisma.episodeProgress.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        take: 600,
        select: { entry: true, completion: true },
      }),
      prisma.episodeProgress.aggregate({ where, _sum: { seconds: true } }),
    ]);
    return Response.json(
      {
        owner: user.id,
        entries: parseContinueWatchingEntries(doc.continueWatching),
        rows,
        seconds: sum._sum.seconds ?? 0,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (e) {
    return handleRouteError(e, 'GET /api/progress');
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest();
    if (!user || req.headers.get('x-way-owner') !== user.id)
      return unauthorizedResponse();
    const eventId = req.headers.get('x-way-event');
    if (eventId !== null) {
      if (!z.string().uuid().safeParse(eventId.split(':').at(-1)).success)
        return new Response(null, { status: 400 });
      const status = receiptStatus(eventId, Date.now());
      if (status !== 200) return new Response(null, { status });
    }
    const result = action.safeParse(await req.json().catch(() => null));
    if (!result.success) return new Response(null, { status: 400 });
    const data = result.data;
    if (
      data.type !== 'remove' &&
      isBlockedAnimeInfo({
        genres:
          data.type === 'progress' ? data.entry.genres : data.activity.genres,
      })
    )
      return new Response(null, { status: 400 });
    const userId = user.id;
    const id =
      data.type === 'complete' &&
      data.activity.episodeNum &&
      /^[1-9]\d{0,8}$/.test(data.activity.animeId)
        ? data.activity.animeId
        : null;
    const media = id ? await getAniListMediaById(id).catch(() => null) : null;
    await prisma.$transaction(async (tx) => {
      // Serialize per account so simultaneous tabs cannot replace each other's shelf.
      const [doc] = await tx.$queryRaw<
        { continueWatching: unknown }[]
      >`SELECT "continueWatching" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
      if (eventId) {
        const receipt = await tx.progressReceipt.createMany({
          data: [{ userId, eventId }],
          skipDuplicates: true,
        });
        if (!receipt.count) return;
        // Amortize cleanup. Never delete an ID that can still be replayed.
        if (eventId.endsWith('00')) {
          await tx.$executeRaw`DELETE FROM "ProgressReceipt" WHERE ctid IN (
 SELECT ctid FROM "ProgressReceipt" WHERE "createdAt" < ${new Date(Date.now() - receiptRetention).toISOString().slice(0, 23)}::timestamp
 AND "eventId" LIKE '%:%' ORDER BY "createdAt" LIMIT 512 FOR UPDATE SKIP LOCKED)`;
        }
      }
      if (data.type === 'complete') {
        const completion = { ...data.activity, watchedAt: Date.now() };
        const key = {
          userId,
          animeId: completion.animeId,
          episode: continueWatchingEpisodeParam({
            ...completion,
            id: completion.animeId,
            data_id: completion.data_id ?? 0,
          }),
        };
        await tx.episodeProgress.upsert({
          where: { userId_animeId_episode: key },
          create: { ...key, completion },
          update: { completion },
        });
        if (id && completion.episodeNum) {
          const key = { userId, animeId: Number(id) };
          const where = { userId_animeId: key };
          const old = await tx.userAnimeStatus.findUnique({ where });
          // A new title needs a content check. Existing entries can queue progress offline.
          if (!old && !media) return;
          const next = advance(old, completion.episodeNum, media?.episodes);
          if (next) {
            const sync =
              !!user.anilistId && user.aniSyncOwner === user.anilistId;
            const update = {
              ...next,
              retryAt: null,
              dirtyProgress: sync,
              ...(old?.status !== next.status ? { dirtyStatus: sync } : {}),
            };
            await tx.userAnimeStatus.upsert({
              where,
              create: { ...key, ...update },
              update,
            });
          }
        }
        return;
      }
      const list = parseContinueWatchingEntries(doc.continueWatching);
      const animeId = data.type === 'remove' ? data.animeId : data.entry.id;
      const next = list.filter((item) => item.id !== animeId);
      if (data.type === 'progress') {
        const entry = { ...data.entry, updatedAt: Date.now() };
        const key = {
          userId,
          animeId,
          episode: continueWatchingEpisodeParam(entry),
        };
        await tx.episodeProgress.upsert({
          where: { userId_animeId_episode: key },
          create: { ...key, entry, seconds: data.seconds },
          update: { entry, seconds: { increment: data.seconds } },
        });
        next.unshift(entry);
      }
      await tx.user.update({
        where: { id: userId },
        data: {
          continueWatching: JSON.parse(
            JSON.stringify(next.slice(0, MAX_CONTINUE_WATCHING_ENTRIES))
          ),
        },
      });
    });
    return new Response(null, { status: 204 });
  } catch (e) {
    return handleRouteError(e, 'POST /api/progress');
  }
}
