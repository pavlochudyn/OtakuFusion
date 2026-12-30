import { randomBytes } from 'node:crypto';

import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getAniListMediaById } from '@/lib/anilist';
import {
  postSchema,
  actionSchema,
  voteSchema,
  discussionQuery,
  type Thread,
} from '@/features/community/contracts';
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
const fail = (status: number) => json({ error: status }, status);
export async function GET(req: Request) {
  const query = discussionQuery.safeParse(
    Object.fromEntries(new URL(req.url).searchParams)
  );
  if (!query.success) return fail(400);
  const { animeId, tab, page } = query.data;
  try {
    const user = await getUserFromRequest();
    const viewer = user ? String(user._id) : '';
    const filter = {
      animeId,
      ...(tab === 'all'
        ? {}
        : { rating: tab === 'comments' ? null : { not: null } }),
    };
    const [rows, total] = await Promise.all([
      prisma.discussion.findMany({
        where: filter,
        orderBy: [{ created: 'desc' }, { id: 'desc' }],
        skip: 15 * (page - 1),
        take: 15,
      }),
      prisma.discussion.count({ where: filter }),
    ]);
    return json({
      items: rows.map((x) => ({
        id: x.id,
        animeId,
        author: x.author,
        body: x.body,
        rating: x.rating,
        spoiler: x.spoiler,
        created: x.created.toISOString(),
        votes: Object.values(x.votes as Record<string, number>).reduce(
          (a, b) => a + b,
          0
        ),
        mine: (x.votes as Record<string, number>)[viewer] ?? 0,
        own: x.owner === viewer,
        canDelete:
          x.owner === viewer ||
          user?.role === 'ADMIN' ||
          user?.role === 'MODERATOR',
      })),
      total,
      more: page * 15 < total,
    } satisfies Thread);
  } catch {
    return fail(503);
  }
}
async function mutate(req: Request) {
  if (
    req.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
    req.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail(403);
  if (Number(req.headers.get('content-length')) > 16000) return fail(413);
  const body: unknown = await req.json().catch(() => null);
  const parsed = (
    req.method === 'POST'
      ? postSchema
      : req.method === 'PATCH'
        ? voteSchema
        : actionSchema
  ).safeParse(body);
  if (!parsed.success) return fail(400);
  try {
    const user = await getUserFromRequest();
    if (!user) return fail(401);

    const owner = String(user._id);
    const data = parsed.data;
    if ('body' in data) {
      if (
        await prisma.discussion.findFirst({
          where: { owner, created: { gt: new Date(Date.now() - 10000) } },
          select: { id: true },
        })
      )
        return fail(429);
      await getAniListMediaById(data.animeId);
      await prisma.discussion.create({
        data: {
          ...data,
          id: randomBytes(12).toString('hex'),
          owner,
          author: user.username,
        },
      });
      return json({ ok: true }, 201);
    }
    const filter = {
      id: data.id,
      animeId: data.animeId,
    };
    if ('value' in data) {
      // Update only this account's key, even when other voters write concurrently.
      const count =
        await prisma.$executeRaw`UPDATE "Discussion" SET votes=CASE WHEN ${data.value}::int=0 THEN votes - ${owner}::text ELSE votes || jsonb_build_object(${owner}::text,${data.value}::int) END WHERE id=${data.id} AND "animeId"=${data.animeId} AND owner<>${owner}`;
      return count ? json({ ok: true }) : fail(404);
    }
    const result = await prisma.discussion.deleteMany({
      where: {
        ...filter,
        ...(user.role === 'ADMIN' || user.role === 'MODERATOR'
          ? {}
          : { owner }),
      },
    });
    return result.count ? json({ ok: true }) : fail(404);
  } catch {
    return fail(503);
  }
}
export { mutate as POST, mutate as PATCH, mutate as DELETE };
