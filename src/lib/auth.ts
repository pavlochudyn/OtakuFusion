import { auth } from '@/auth';
import { emailEnabled } from '@/server/auth/email-enabled';
import { prisma } from './prisma';
export async function getUserFromRequest() {
  if (!process.env.AUTH_SECRET) return null;
  const id = (await auth())?.user?.id;
  if (!id) return null;
  const u = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      avatar: true,
      email: true,
      role: true,
      emailVerified: true,
      anilistId: true,
      aniSyncOwner: true,
      bio: true,
    },
  });
  if (!u) return null;
  return {
    ...u,
    _id: id,
    email: u.email ?? '',
    avatar: u.avatar ?? '',
    isVerified: !!u.emailVerified,
    canVerifyEmail: emailEnabled(),
  };
}
