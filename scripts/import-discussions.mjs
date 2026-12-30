import { PrismaClient } from '@prisma/client';
import mongoose from 'mongoose';
import { z } from 'zod';
const apply = process.argv.includes('--apply');
const db = new PrismaClient();
const post = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/),
  animeId: z.string().regex(/^[1-9]\d*$/),
  owner: z.string().min(1),
  author: z.string(),
  body: z.string(),
  spoiler: z.boolean(),
  rating: z.number().int().min(1).max(10).nullable(),
  created: z.date(),
  votes: z.record(z.string(), z.union([z.literal(-1), z.literal(1)])),
});
try {
  if (!process.env.MONGODB_URI || !process.env.DATABASE_URL)
    throw Error('Missing database URLs');
  await mongoose.connect(process.env.MONGODB_URI, {
    autoIndex: false,
    autoCreate: false,
  });
  const cursor = mongoose.connection.db
    .collection('anivey_discussion')
    .find({});
  let checked = 0,
    inserted = 0;
  let batch = [];
  async function flush() {
    if (apply && batch.length)
      inserted += (
        await db.discussion.createMany({ data: batch, skipDuplicates: true })
      ).count;
    batch = [];
  }
  for await (const row of cursor) {
    batch.push(post.parse({ ...row, id: String(row._id) }));
    checked++;
    if (batch.length === 250) await flush();
  }
  await flush();
  console.log({ apply, checked, inserted });
} finally {
  await Promise.all([db.$disconnect(), mongoose.disconnect()]);
}
