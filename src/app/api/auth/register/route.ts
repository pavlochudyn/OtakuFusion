import { register } from '@/features/auth/lib/way-schema';
import { clientIp, limitedVisitor, sameOrigin } from '@/server/auth/limit';
import { overSharedLimit } from '@/server/auth/shared-limit';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
export async function POST(req: Request) {
  if (!process.env.AUTH_SECRET)
    return Response.json({ message: 'Auth unavailable' }, { status: 503 });
  if (Number(req.headers.get('content-length')) > 8192)
    return new Response(null, { status: 413 });
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  const ip = clientIp(req);
  if (
    limitedVisitor(req, 'register', 6) ||
    (ip && (await overSharedLimit('register', ip, 6)))
  )
    return Response.json(
      { message: 'Too many attempts. Please wait a minute.' },
      { status: 429 }
    );
  const parsed = register.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { message: parsed.error.issues[0].message },
      { status: 400 }
    );
  const { username, email, password } = parsed.data;
  try {
    await prisma.user.create({
      data: { username, email, passwordHash: await bcrypt.hash(password, 12) },
      select: { id: true },
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
      return Response.json(
        { message: 'This email or username is already in use.' },
        { status: 409 }
      );
    return Response.json(
      { message: 'Registration is temporarily unavailable.' },
      { status: 503 }
    );
  }
}
