import mongoose from 'mongoose';

import { getUserFromRequest } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import { getAniListMediaById } from '@/lib/anilist';
import {
  postSchema,
  actionSchema,
  voteSchema,
  discussionQuery,
  type Post,
  type Thread,
} from '@/features/community/contracts';
type RecordDoc = Post & {
  author: string;
  owner: string;
  created: Date;
  votes: Record<string, number>;
};
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
const fail = (status: number) => json({ error: status }, status);
function collection() {
  if (!mongoose.connection.db) throw Error('offline');
  return mongoose.connection.db.collection<RecordDoc>('anivey_discussion');
}
export async function GET(req: Request) {
  const query = discussionQuery.safeParse(
    Object.fromEntries(new URL(req.url).searchParams)
  );
  if (!query.success) return fail(400);
  const { animeId, tab, page } = query.data;
  try {
    await connectDB();
    const user = await getUserFromRequest();
    const viewer = user ? String(user._id) : '';
    const filter = {
      animeId,
      ...(tab === 'all'
        ? {}
        : { rating: tab === 'comments' ? null : { $ne: null } }),
    };
    const db = collection();
    const [rows, total] = await Promise.all([
      db
        .find(filter)
        .sort({ _id: -1 })
        .skip(15 * (page - 1))
        .limit(15)
        .toArray(),
      db.countDocuments(filter),
    ]);
    return json({
      items: rows.map((x) => ({
        id: x._id.toString(),
        animeId,
        author: x.author,
        body: x.body,
        rating: x.rating,
        spoiler: x.spoiler,
        created: x.created.toISOString(),
        votes: Object.values(x.votes).reduce((a, b) => a + b, 0),
        mine: x.votes[viewer] ?? 0,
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
    await connectDB();
    const owner = String(user._id);
    const db = collection(),
      data = parsed.data;
    if ('body' in data) {
      if (
        await db.findOne({
          owner,
          created: { $gt: new Date(Date.now() - 10000) },
        })
      )
        return fail(429);
      await getAniListMediaById(data.animeId);
      await db.insertOne({
        ...data,
        owner,
        author: user.username,
        created: new Date(),
        votes: {},
      });
      return json({ ok: true }, 201);
    }
    const filter = {
      _id: new mongoose.mongo.ObjectId(data.id),
      animeId: data.animeId,
    };
    if ('value' in data) {
      const field = 'votes.' + owner;
      const result = await db.updateOne(
        { ...filter, owner: { $ne: owner } },
        data.value === 0
          ? { $unset: { [field]: '' } }
          : { $set: { [field]: data.value } }
      );
      return result.matchedCount ? json({ ok: true }) : fail(404);
    }
    const result = await db.deleteOne({
      ...filter,
      ...(user.role === 'ADMIN' || user.role === 'MODERATOR' ? {} : { owner }),
    });
    return result.deletedCount ? json({ ok: true }) : fail(404);
  } catch {
    return fail(503);
  }
}
export { mutate as POST, mutate as PATCH, mutate as DELETE };
