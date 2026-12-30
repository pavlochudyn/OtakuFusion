import { randomInt, createHmac } from 'node:crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { emailEnabled } from './email-enabled';
import { sameOrigin, limited } from './limit';
export async function verify(req: Request, send: boolean) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  if (!emailEnabled())
    return Response.json(
      { message: 'Email verification is not available' },
      { status: 503 }
    );
  const user = await getUserFromRequest();
  if (!user?.email) return new Response(null, { status: 401 });
  if (limited(req, 'verify:' + user.id, send ? 1 : 6))
    return Response.json({ message: 'Please wait a minute' }, { status: 429 });
  const body = await req.json().catch(() => null);
  if (body?.email !== user.email) return new Response(null, { status: 400 });
  const identifier = 'email:' + user.id;
  const digest = (code: string) =>
    createHmac('sha256', process.env.AUTH_SECRET!)
      .update(identifier + ':' + code)
      .digest('hex');
  if (send) {
    const code = String(randomInt(100000, 1000000));
    await prisma.$transaction([
      prisma.verificationToken.deleteMany({ where: { identifier } }),
      prisma.verificationToken.create({
        data: {
          identifier,
          token: digest(code),
          expires: new Date(Date.now() + 600000),
        },
      }),
    ]);
    const { sendVerificationEmail } = await import('@/lib/mailer');
    await sendVerificationEmail(user.email, code);
  } else {
    const result = z
      .string()
      .regex(/^\d{6}$/)
      .safeParse(body.code);
    if (!result.success) return new Response(null, { status: 400 });
    const ok = await prisma.$transaction(async (tx) => {
      const used = await tx.verificationToken.deleteMany({
        where: {
          identifier,
          token: digest(result.data),
          expires: { gt: new Date() },
        },
      });
      if (!used.count) return false;
      await tx.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      });
      return true;
    });
    if (!ok)
      return Response.json(
        { message: 'Invalid or expired code' },
        { status: 400 }
      );
  }
  return Response.json({ ok: true });
}
