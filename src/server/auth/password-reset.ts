import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';

const LIFETIME = 30 * 60 * 1000;
const hash = (token: string) =>
  createHash('sha256')
    .update('reset:' + token)
    .digest('hex');
export const resetIdentifier = (userId: string) => 'reset:' + userId;

/** Creates a one-time link. Only its hash is stored. Null when no password account exists. */
export async function createResetLink(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });
  if (!user?.passwordHash) return null;
  const token = randomBytes(32).toString('base64url');
  const identifier = resetIdentifier(user.id);
  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: {
        identifier,
        token: hash(token),
        expires: new Date(Date.now() + LIFETIME),
      },
    }),
  ]);
  // The fragment is never sent to a server, so the token stays out of access logs.
  return new URL('/auth/reset-password#' + token, process.env.AUTH_URL).href;
}

/** Uses the link once, sets the password and signs every device out. */
export async function resetPassword(token: string, password: string) {
  const where = { token: hash(token), expires: { gt: new Date() } };
  const row = await prisma.verificationToken.findFirst({
    where: { ...where, identifier: { startsWith: 'reset:' } },
  });
  if (!row) return false;
  const passwordHash = await bcrypt.hash(password, 12);
  const id = row.identifier.slice('reset:'.length);
  return prisma.$transaction(async (tx) => {
    const used = await tx.verificationToken.deleteMany({
      where: { ...where, identifier: row.identifier },
    });
    if (!used.count) return false;
    const changed = await tx.user.updateMany({
      where: { id },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    // Opening the link proves that the mailbox belongs to this person.
    await tx.user.updateMany({
      where: { id, emailVerified: null },
      data: { emailVerified: new Date() },
    });
    return changed.count === 1;
  });
}
