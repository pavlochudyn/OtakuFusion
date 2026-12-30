import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { isBlockedAnimeMedia } from '@/lib/anime-content-policy';
import { remoteStatuses, toWay, toAni } from '@/features/profile/lib/sync';
import { z } from 'zod';
import type { UserAnimeStatus } from '@prisma/client';

const entry = z.object({
  status: z.enum(remoteStatuses),
  progress: z.number().int().nonnegative(),
  score: z.number().min(0).max(100),
  private: z.boolean(),
  updatedAt: z.number().int(),
});
const media = z.object({
  id: z.number().int().positive(),
  genres: z.array(z.string()),
  episodes: z.number().int().nullable(),
});
const fields = 'status progress score(format:POINT_100) private updatedAt';
const clean = {
  retryAt: null,
  dirtyStatus: false,
  dirtyProgress: false,
  dirtyScore: false,
};
const pending = {
  OR: [{ dirtyStatus: true }, { dirtyScore: true }, { dirtyProgress: true }],
};
export class SyncUnavailable extends Error {}
type Query = (q: string, v: Record<string, unknown>) => Promise<unknown>;
type Remote = z.infer<typeof entry>;
const values = (row: Remote) => ({
  status: toWay[row.status],
  progress: row.progress,
  score: Math.round(row.score),
});
export function changes(
  local: UserAnimeStatus,
  remote: Remote | null,
  total: number | null
) {
  const patch: Record<string, string | number> = {};
  if (remote?.private || remote?.status === 'REPEATING') return null;
  if (!remote || local.dirtyStatus) patch.status = toAni[local.status];
  if (local.dirtyScore || (!remote && local.score))
    patch.scoreRaw = local.score;
  if (
    (local.dirtyProgress || !remote) &&
    local.progress > (remote?.progress ?? 0)
  ) {
    if (total && local.progress > total) return null;
    patch.progress = local.progress;
    if (local.progress === total && local.status === 'WATCHING')
      patch.status = 'COMPLETED';
  }
  return patch;
}
export async function automatic(
  userId: string,
  owner: string,
  op: string,
  query: Query
) {
  const where = { id: userId, anilistId: owner };
  const account = await prisma.user.findFirstOrThrow({
    where,
    select: { aniSyncOwner: true, aniSyncAt: true },
  });
  const enabled = account.aniSyncOwner === owner;
  if (op === 'disable' || (op === 'enable' && !enabled)) {
    if (op === 'enable') {
      const viewer = z
        .object({ Viewer: z.object({ id: z.number() }) })
        .parse(await query('query { Viewer { id } }', {}));
      if (String(viewer.Viewer.id) !== owner) throw Error();
    }
    await prisma.$transaction([
      prisma.user.update({
        where,
        data: { aniSyncOwner: op === 'enable' ? owner : null, aniSyncAt: null },
      }),
      prisma.userAnimeStatus.updateMany({
        where: { userId, ...pending },
        data: clean,
      }),
    ]);
    return Response.json({ enabled: op === 'enable', more: op === 'enable' });
  }
  if (!enabled || op === 'state') return Response.json({ enabled });
  const guard = { ...where, aniSyncOwner: owner };
  const local = await prisma.userAnimeStatus.findFirst({
    where: {
      userId,
      ...pending,
      AND: [{ OR: [{ retryAt: null }, { retryAt: { lte: new Date() } }] }],
    },
    orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
  });
  if (local) {
    const id = local.animeId;
    try {
      const data = z
        .object({
          Viewer: z.object({ id: z.number() }),
          Media: media.extend({ mediaListEntry: entry.nullable() }),
        })
        .parse(
          await query(
            'query($id:Int!){Viewer{id} Media(id:$id,type:ANIME){id genres episodes mediaListEntry{' +
              fields +
              '}}}',
            { id }
          )
        );
      if (String(data.Viewer.id) !== owner) throw new SyncUnavailable();
      if (data.Media.id !== id) throw Error();
      let remote = data.Media.mediaListEntry;
      const patch = isBlockedAnimeMedia(data.Media)
        ? null
        : changes(local, remote, data.Media.episodes);
      const match = { id: local.id, updatedAt: local.updatedAt, user: guard };
      if (patch && Object.keys(patch).length) {
        if (
          !(await prisma.userAnimeStatus.findFirst({
            where: match,
            select: { id: true },
          }))
        )
          return Response.json({ enabled, more: true });
        const keys = Object.keys(patch);
        const args = keys.map((k) => k + ':$' + k).join(',');
        const defs = keys
          .map(
            (k) =>
              '$' + k + ':' + (k === 'status' ? 'MediaListStatus!' : 'Int!')
          )
          .join(',');
        const saved = z
          .object({ SaveMediaListEntry: entry.extend({ mediaId: z.number() }) })
          .parse(
            await query(
              'mutation($id:Int!,' +
                defs +
                '){SaveMediaListEntry(mediaId:$id,' +
                args +
                '){mediaId ' +
                fields +
                '}}',
              { id, ...patch }
            )
          ).SaveMediaListEntry;
        if (saved.mediaId !== id || saved.private) throw Error();
        remote = saved;
      }
      await prisma.userAnimeStatus.updateMany({
        where: match,
        data: { ...clean, ...(patch && remote ? values(remote) : {}) },
      });
      return Response.json({
        enabled,
        more: true,
        changed: true,
        skipped: !patch,
      });
    } catch (error) {
      // Keep pending edits but let other titles through on the next tick.
      if (!(error instanceof SyncUnavailable)) {
        await prisma.userAnimeStatus.updateMany({
          where: { id: local.id, updatedAt: local.updatedAt, user: guard },
          data: {
            retryAt: new Date(Date.now() + 300000),
            updatedAt: local.updatedAt,
          },
        });
        return Response.json({ enabled, more: true, deferred: true });
      }
      throw error;
    }
  }
  const since = account.aniSyncAt;
  const now = new Date();
  if (op !== 'pull' && since && now.getTime() - since.getTime() < 300000)
    return Response.json({ enabled });
  const incoming = new Map<number, ReturnType<typeof values>>();
  for (let page = 1; page <= 40; page++) {
    const result = z
      .object({
        Viewer: z.object({ id: z.number() }),
        MediaListCollection: z.object({
          hasNextChunk: z.boolean(),
          lists: z.array(
            z.object({ entries: z.array(entry.extend({ media })) })
          ),
        }),
      })
      .parse(
        await query(
          'query($user:Int!,$page:Int!){Viewer{id} MediaListCollection(userId:$user,type:ANIME,chunk:$page,perChunk:100){hasNextChunk lists{entries{' +
            fields +
            ' media{id genres episodes}}}}}',
          { user: Number(owner), page }
        )
      );
    if (String(result.Viewer.id) !== owner) throw Error();
    for (const list of result.MediaListCollection.lists)
      for (const item of list.entries) {
        if (
          item.private ||
          item.status === 'REPEATING' ||
          isBlockedAnimeMedia(item.media) ||
          (since && item.updatedAt * 1000 < since.getTime() - 2000)
        )
          continue;
        incoming.set(item.media.id, values(item));
      }
    if (!result.MediaListCollection.hasNextChunk) break;
    if (page === 40) throw Error();
  }
  const changed = await prisma.$transaction(
    async (tx) => {
      const locked = await tx.user.updateMany({
        where: { ...guard, aniSyncAt: since },
        data: { aniSyncAt: now },
      });
      if (!locked.count || !incoming.size) return false;
      const existing = await tx.userAnimeStatus.findMany({
        where: { userId, animeId: { in: [...incoming.keys()] } },
        select: {
          animeId: true,
          status: true,
          progress: true,
          score: true,
          updatedAt: true,
        },
      });
      const updates: Prisma.Sql[] = [];
      for (const row of existing) {
        const value = incoming.get(row.animeId)!;
        incoming.delete(row.animeId);
        if (
          row.status === value.status &&
          row.score === value.score &&
          row.progress === value.progress
        )
          continue;
        // Prisma stores UTC wall time in timestamp(3). A timestamptz cast would use the DB session zone.
        updates.push(
          Prisma.sql`(${row.animeId}::int,${value.status}::"AnimeStatus",${value.progress}::int,${value.score}::int,${row.updatedAt.toISOString().slice(0, 23)}::timestamp)`
        );
      }
      let count = 0;
      for (let i = 0; i < updates.length; i += 250) {
        count +=
          await tx.$executeRaw`UPDATE "UserAnimeStatus" s SET status=v.status, progress=v.progress,score=v.score,"updatedAt"=clock_timestamp() AT TIME ZONE 'UTC'
 FROM (VALUES ${Prisma.join(updates.slice(i, i + 250))}) v(anime,status,progress,score,stamp)
 WHERE s."userId"=${userId} AND s."animeId"=v.anime AND s."updatedAt"=v.stamp
 AND NOT (s."dirtyStatus" OR s."dirtyScore" OR s."dirtyProgress")`;
      }
      if (incoming.size)
        count += (
          await tx.userAnimeStatus.createMany({
            data: Array.from(incoming, ([animeId, v]) => ({
              userId,
              animeId,
              ...v,
            })),
            skipDuplicates: true,
          })
        ).count;
      return count > 0;
    },
    { timeout: 20000 }
  );
  return Response.json({ enabled, changed });
}
