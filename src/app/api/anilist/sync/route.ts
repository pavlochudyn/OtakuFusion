import { automatic, SyncUnavailable } from './automatic';
import { getToken } from 'next-auth/jwt';
import { sessionCookieName } from '@/auth';
import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sameOrigin, limited } from '@/server/auth/limit';
import { isBlockedAnimeMedia } from '@/lib/anime-content-policy';
import { z } from 'zod';
import {
  canApply,
  change,
  remoteStatuses,
  toAni,
  toWay,
  type Row,
} from '@/features/profile/lib/sync';
const media = z.object({
  id: z.number().int().positive(),
  genres: z.array(z.string()),
  title: z.object({ userPreferred: z.string() }),
});
const entry = z.object({
  status: z.enum(remoteStatuses),
  private: z.boolean(),
});
const fields = 'id genres title { userPreferred }';
const response = (message: string, status: number) =>
  Response.json({ message }, { status });
class Reconnect extends SyncUnavailable {}
class Busy extends SyncUnavailable {}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return response('Invalid origin', 403);
  const user = await getUserFromRequest();
  if (!user?.anilistId) return response('Connect AniList first.', 401);
  if (limited(req, 'sync:' + user.id, 25))
    return response('Please wait a minute.', 429);
  const body = await req.json().catch(() => null);
  const op = z
    .enum(['state', 'tick', 'pull', 'enable', 'disable'])
    .safeParse(body?.auto);
  if (
    op.success &&
    (op.data === 'state' ||
      (op.data === 'tick' && user.aniSyncOwner !== user.anilistId))
  )
    return Response.json({ enabled: user.aniSyncOwner === user.anilistId });
  if (op.success && op.data === 'disable')
    return automatic(user.id, user.anilistId, op.data, async () => {
      throw Error();
    });
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    cookieName: sessionCookieName,
    salt: sessionCookieName,
  });
  if (
    token?.sub !== user.id ||
    token.aniOwner !== user.anilistId ||
    typeof token.aniAccess !== 'string'
  )
    return response('Reconnect AniList to sync.', 401);
  if (op.success) {
    try {
      return await automatic(user.id, user.anilistId, op.data, query);
    } catch (error) {
      if (error instanceof Reconnect)
        return response('Reconnect AniList to sync.', 401);
      return response(
        'Sync paused. Your local changes are safe.',
        error instanceof Busy ? 429 : 503
      );
    }
  }
  const input = z
    .union([z.object({ preview: z.literal(true) }).strict(), change])
    .safeParse(body);
  if (!input.success) return response('Invalid change.', 400);
  async function query(query: string, variables: Record<string, unknown>) {
    const result = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        Authorization: 'Bearer ' + token!.aniAccess,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(10000),
    }).catch(() => {
      throw new SyncUnavailable();
    });
    if (result.status === 401) throw new Reconnect();
    if (result.status === 429) throw new Busy();
    if (result.status >= 500) throw new SyncUnavailable();
    if (!result.ok) throw Error();
    const json = await result.json();
    if (json.errors?.length || !json.data) throw Error();
    return json.data;
  }
  try {
    const userId = user.id;
    if ('preview' in input.data) {
      const local = await prisma.userAnimeStatus.findMany({
        where: { userId },
        select: { animeId: true, status: true },
        orderBy: { updatedAt: 'desc' },
      });
      const pending = new Map(local.map((v) => [v.animeId, v.status]));
      const rows: Row[] = [];
      let skipped = 0;
      const seen = new Set<number>();
      for (let page = 1; ; page++) {
        if (page > 40)
          return response('Library too large for a complete preview.', 422);
        const data = await query(
          'query($page:Int!,$user:Int!){Viewer{id} MediaListCollection(userId:$user,type:ANIME,chunk:$page,perChunk:100){hasNextChunk lists{entries{status private media{' +
            fields +
            '}}}}}',
          { page, user: Number(user.anilistId) }
        );
        if (String(data.Viewer?.id) !== user.anilistId) throw new Reconnect();
        const parsed = z
          .object({
            hasNextChunk: z.boolean(),
            lists: z.array(
              z.object({ entries: z.array(entry.extend({ media })) })
            ),
          })
          .parse(data.MediaListCollection);
        for (const item of parsed.lists.flatMap((list) => list.entries)) {
          const animeId = item.media.id;
          if (seen.has(animeId)) continue;
          seen.add(animeId);
          const way = pending.get(animeId) ?? null;
          pending.delete(animeId);
          if (item.private || isBlockedAnimeMedia(item.media)) {
            skipped++;
            continue;
          }
          if (way !== toWay[item.status])
            rows.push({
              animeId,
              way,
              remote: item.status,
              title: item.media.title.userPreferred,
            });
        }
        if (!parsed.hasNextChunk) break;
      }
      const ids = [...pending.keys()];
      if (ids.length > 1000)
        return response('Too many local titles for a complete preview.', 422);
      for (let index = 0; index < ids.length; index += 50) {
        const batch = ids.slice(index, index + 50);
        const data = await query(
          'query($ids:[Int]){Page(perPage:50){media(id_in:$ids,type:ANIME){' +
            fields +
            '}}}',
          { ids: batch }
        );
        const titles = z.array(media).parse(data.Page.media);
        skipped += batch.length - titles.length;
        for (const title of titles) {
          if (isBlockedAnimeMedia(title)) {
            skipped++;
            continue;
          }
          rows.push({
            animeId: title.id,
            way: pending.get(title.id)!,
            remote: null,
            title: title.title.userPreferred,
          });
        }
      }
      return Response.json(
        { rows, skipped },
        { headers: { 'Cache-Control': 'private, no-store' } }
      );
    }
    const item = input.data;
    const { animeId } = item;
    const data = await query(
      'query($id:Int!){Viewer{id} Media(id:$id,type:ANIME){' +
        fields +
        ' mediaListEntry{status private}}}',
      { id: animeId }
    );
    if (String(data.Viewer?.id) !== user.anilistId) throw new Reconnect();
    const current = media
      .extend({ mediaListEntry: entry.nullable() })
      .parse(data.Media);
    if (
      current.id !== animeId ||
      current.mediaListEntry?.private ||
      isBlockedAnimeMedia(current)
    )
      return response('This entry cannot be synced.', 403);
    const local = await prisma.userAnimeStatus.findUnique({
      where: { userId_animeId: { userId, animeId } },
    });
    const stale = () => response('Library changed. Refresh the preview.', 409);
    if (
      !canApply(
        item,
        local?.status ?? null,
        current.mediaListEntry?.status ?? null
      )
    )
      return stale();
    if (item.direction === 'import' && item.remote) {
      const status = toWay[item.remote];
      const result = local
        ? await prisma.userAnimeStatus.updateMany({
            where: {
              userId,
              animeId,
              status: local.status,
              updatedAt: local.updatedAt,
            },
            data: { status },
          })
        : await prisma.userAnimeStatus.createMany({
            data: [{ userId, animeId, status }],
            skipDuplicates: true,
          });
      if (!result.count) return stale();
    } else if (item.direction === 'export' && item.way) {
      const status = toAni[item.way];
      const saved = await query(
        'mutation($id:Int!,$status:MediaListStatus!){SaveMediaListEntry(mediaId:$id,status:$status){mediaId status}}',
        { id: animeId, status }
      );
      if (
        saved.SaveMediaListEntry?.mediaId !== animeId ||
        saved.SaveMediaListEntry?.status !== status
      )
        throw Error();
    } else return stale();
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof Reconnect)
      return response('Reconnect AniList to sync.', 401);
    if (error instanceof Busy)
      return response('AniList is busy. Try again in a minute.', 429);
    return response('Sync could not be confirmed. Refresh the preview.', 503);
  }
}
