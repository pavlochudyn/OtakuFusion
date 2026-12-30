import { after } from 'next/server';
import { z } from 'zod';
import { emailEnabled } from '@/server/auth/email-enabled';
import { clientIp, limitedVisitor, sameOrigin } from '@/server/auth/limit';
import { overSharedLimit } from '@/server/auth/shared-limit';
import { createResetLink } from '@/server/auth/password-reset';

const schema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).email(),
  lang: z.enum(['en', 'uk', 'de']).default('en'),
});
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  if (!emailEnabled())
    return Response.json(
      { message: 'Service temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { message: 'Enter a valid email address.' },
      { status: 400 }
    );
  const { email, lang } = parsed.data;
  const ip = clientIp(req);
  if (
    limitedVisitor(req, 'forgot', 5) ||
    (ip && (await overSharedLimit('forgot', ip, 5)))
  )
    return Response.json(
      { message: 'Too many attempts. Please wait a minute.' },
      { status: 429 }
    );
  // The answer and its timing are the same whether or not the account exists.
  after(async () => {
    try {
      if (await overSharedLimit('forgot-email', email, 1)) return;
      const link = await createResetLink(email);
      if (!link) return;
      const { sendPasswordResetEmail } = await import('@/lib/mailer');
      await sendPasswordResetEmail(email, link, lang);
    } catch (err) {
      console.error(
        JSON.stringify({
          event: 'reset_mail_failed',
          name: (err as Error).name,
        })
      );
    }
  });
  return Response.json({ ok: true });
}
