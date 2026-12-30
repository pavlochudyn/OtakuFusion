import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { password } from '@/features/auth/lib/way-schema';

import { prisma } from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { resetIdentifier } from '@/server/auth/password-reset';
import { ChangePasswordBodySchema } from '@/shared/schemas/api';
import {
  handleRouteError,
  jsonMessage,
  parseWithSchema,
  readJsonBody,
  unauthorizedResponse,
} from '@/lib/http';

export async function PATCH(req: NextRequest) {
  try {
    const currentUser = await getUserFromRequest();
    if (!currentUser) {
      return unauthorizedResponse();
    }

    const json = await readJsonBody(req);
    if (!json.ok) return json.response;

    const parsed = parseWithSchema(ChangePasswordBodySchema, json.data);
    if (!parsed.ok) return parsed.response;

    const { oldPassword, newPassword } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { id: currentUser.id },
    });
    if (!user?.passwordHash || !password.safeParse(newPassword).success) {
      return jsonMessage('Invalid password or external account.', 400);
    }

    if (Buffer.byteLength(oldPassword) > 72)
      return jsonMessage('Invalid old password.', 400);
    const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isMatch) {
      return jsonMessage('Old password is incorrect.', 400);
    }
    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id, passwordHash: user.passwordHash },
        data: { passwordHash: hashed, sessionVersion: { increment: 1 } },
      }),
      // An old reset link must not undo this change.
      prisma.verificationToken.deleteMany({
        where: { identifier: resetIdentifier(user.id) },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleRouteError(err, 'Change password error:');
  }
}
