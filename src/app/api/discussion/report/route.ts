import { Prisma } from '@prisma/client';
import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { limited, sameOrigin } from '@/server/auth/limit';
import {
  canModerate,
  dismissSchema,
  reportSchema,
} from '@/features/community/contracts';

const reply = (status: number) =>
  Response.json(status === 200 ? { ok: true } : { error: status }, { status });

/** Anyone signed in can report a post once. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply(403);
  const parsed = reportSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply(400);
  const { id, reason } = parsed.data;
  try {
    const user = await getUserFromRequest();
    if (!user) return reply(401);
    if (limited(req, 'report:' + user.id, 10)) return reply(429);
    const post = await prisma.discussion.findUnique({
      where: { id },
      select: { owner: true },
    });
    if (!post) return reply(404);
    if (post.owner === user.id) return reply(400);
    await prisma.discussionReport.createMany({
      data: { discussionId: id, userId: user.id, reason },
      skipDuplicates: true,
    });
    return reply(200);
  } catch (err) {
    // The post was removed between the two queries.
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2003'
    )
      return reply(404);
    return reply(503);
  }
}

/** A moderator keeps the post and clears its reports. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return reply(403);
  const parsed = dismissSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply(400);
  try {
    const user = await getUserFromRequest();
    if (!user) return reply(401);
    if (!canModerate(user.role)) return reply(403);
    await prisma.discussionReport.deleteMany({
      where: { discussionId: parsed.data.id },
    });
    return reply(200);
  } catch {
    return reply(503);
  }
}
