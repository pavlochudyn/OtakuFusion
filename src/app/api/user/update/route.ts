import { username } from '@/features/auth/lib/way-schema';
import { MAX_BIO } from '@/features/profile/bio';
import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
export async function PATCH(req: Request) {
  const user = await getUserFromRequest();
  if (!user) return new Response(null, { status: 401 });
  const parsed = z
    .strictObject({
      username: username.optional(),
      bio: z.string().trim().max(MAX_BIO).nullable().optional(),
    })
    .refine((v) => Object.keys(v).length > 0)
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { message: parsed.error.issues[0].message },
      { status: 400 }
    );
  try {
    await prisma.user.update({ where: { id: user.id }, data: parsed.data });
    return Response.json({ user: { ...user, ...parsed.data } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
      return Response.json({ message: 'Username already taken.' }, { status: 409 });
    throw e;
  }
}
