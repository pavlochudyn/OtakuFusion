import 'server-only';
import { v2 as cloudinary } from 'cloudinary';
import { prisma } from '@/lib/prisma';
import { env } from '@/lib/env';
import { resetIdentifier } from './password-reset';

/** Every avatar this account has uploaded, including replaced ones. */
async function deleteUploads(userId: string) {
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  )
    return;
  const options = {
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    invalidate: true,
    timeout: 8000,
  };
  // Cloudinary may keep the folder in the id or leave it out, depending on the account mode.
  for (const folder of ['avatars/', ''])
    await cloudinary.api.delete_resources_by_prefix(
      folder + 'avatar_' + userId + '_',
      options
    );
}

/** Removes the account with its comments, votes, reports, codes and uploads. */
export async function deleteAccount(userId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.discussion.deleteMany({ where: { owner: userId } });
    await tx.$executeRaw`UPDATE "Discussion" SET votes = votes - ${userId}::text WHERE votes ? ${userId}::text`;
    await tx.verificationToken.deleteMany({
      where: {
        identifier: { in: ['email:' + userId, resetIdentifier(userId)] },
      },
    });
    await tx.user.delete({ where: { id: userId } });
  });
  try {
    await deleteUploads(userId);
  } catch {
    // The account is gone. Log the id so the leftover file can be removed by hand.
    console.error(JSON.stringify({ event: 'avatar_cleanup_failed', userId }));
  }
}
