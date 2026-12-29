import mongoose from 'mongoose';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');
const reserved = new Set(['favorites', 'manage', 'preferences']);
const rows = [];
const names = new Set();
const emails = new Set();
try {
  if (!process.env.MONGODB_URI || !process.env.DATABASE_URL)
    throw Error('Missing database URLs');
  if (await prisma.user.count())
    throw Error('Import requires an empty destination User table');
  await mongoose.connect(process.env.MONGODB_URI, {
    autoIndex: false,
    autoCreate: false,
  });
  const cursor = mongoose.connection.db
    .collection('users')
    .find(
      {},
      {
        projection: {
          refreshToken: 0,
          verificationCode: 0,
          verificationCodeExpires: 0,
        },
      }
    );
  for await (const u of cursor) {
    const id = String(u._id),
      email = z.email().parse(String(u.email).trim().toLowerCase());
    if (emails.has(email) || !/^\$2[aby]\$\d\d\$.{53}$/.test(u.password))
      throw Error('Check legacy email or hash for id ' + id);
    emails.add(email);
    let username = String(u.username).trim().toLowerCase();
    if (
      !/^[a-z0-9_]{3,30}$/.test(username) ||
      reserved.has(username) ||
      names.has(username)
    ) {
      username = 'way_' + id;
      console.warn('Renamed legacy id ' + id + ' to ' + username);
    }
    if (names.has(username)) throw Error('Username collision for ' + id);
    names.add(username);
    rows.push({
      id,
      username,
      email,
      passwordHash: u.password,
      avatar: u.avatar || null,
      role: u.role === 'admin' ? 'ADMIN' : 'USER',
      createdAt: u.createdAt || new Date(),
      emailVerified: u.isVerified ? u.updatedAt || new Date() : null,
      favoriteAnimeIds: u.favoriteAnimeIds || [],
      continueWatching: u.continueWatching || [],
    });
  }
  if (apply)
    await prisma.$transaction(
      async (tx) => {
        for (let i = 0; i < rows.length; i += 200)
          await tx.user.createMany({ data: rows.slice(i, i + 200) });
      },
      { timeout: 120000 }
    );
  console.log(apply ? 'Imported' : 'Dry run, eligible users:', rows.length);
} finally {
  await mongoose.disconnect();
  await prisma.$disconnect();
}
