import { z } from 'zod';
import { password } from '@/features/auth/lib/way-schema';
import { limitedVisitor, sameOrigin } from '@/server/auth/limit';
import { resetPassword } from '@/server/auth/password-reset';

const schema = z.strictObject({
  token: z.string().regex(/^[\w-]{43}$/),
  password,
});
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  if (limitedVisitor(req, 'reset', 8))
    return Response.json(
      { message: 'Too many attempts. Please wait a minute.' },
      { status: 429 }
    );
  const parsed = schema.safeParse(await req.json().catch(() => null));
  const invalid = 'This link is invalid or has expired.';
  if (!parsed.success) {
    const issue = parsed.error.issues.find((x) => x.path[0] === 'password');
    return Response.json(
      { message: issue?.message ?? invalid },
      { status: 400 }
    );
  }
  try {
    const ok = await resetPassword(parsed.data.token, parsed.data.password);
    return ok
      ? Response.json({ ok: true })
      : Response.json({ message: invalid }, { status: 400 });
  } catch {
    return Response.json(
      { message: 'Service temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }
}
