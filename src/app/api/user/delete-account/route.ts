import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import {
  handleRouteError,
  jsonMessage,
  unauthorizedResponse,
} from '@/lib/http';
import { limited } from '@/server/auth/limit';
import { deleteAccount } from '@/server/auth/delete-account';

// A password account confirms with the password, a Google or AniList one with its username.
const schema = z.strictObject({ confirm: z.string().min(1).max(72) });
export async function DELETE(req: Request) {
  try {
    const user = await getUserFromRequest();
    if (!user) return unauthorizedResponse();
    if (limited(req, 'delete:' + user.id, 5))
      return jsonMessage('Too many attempts. Please wait a minute.', 429);
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return jsonMessage('Confirmation required.', 400);
    const { confirm } = parsed.data;
    const row = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    });
    if (!row) return unauthorizedResponse();
    if (row.passwordHash) {
      if (
        Buffer.byteLength(confirm) > 72 ||
        !(await bcrypt.compare(confirm, row.passwordHash))
      )
        return jsonMessage('Old password is incorrect.', 400);
    } else if (confirm.trim().toLowerCase() !== user.username.toLowerCase())
      return jsonMessage('Username does not match.', 400);
    await deleteAccount(user.id);
    return Response.json({ success: true });
  } catch (err) {
    return handleRouteError(err, 'Delete account error:');
  }
}
