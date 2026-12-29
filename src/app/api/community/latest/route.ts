import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
export async function GET() {
  try {
    await connectDB();
    if (!mongoose.connection.db) throw Error();
    const rows = await mongoose.connection.db
      .collection('anivey_discussion')
      .find(
        { spoiler: false },
        {
          projection: { author: 1, body: 1, animeId: 1, created: 1, rating: 1 },
        }
      )
      .sort({ _id: -1 })
      .limit(8)
      .toArray();
    return Response.json(
      rows.map((x) => ({
        id: String(x._id),
        author: x.author,
        animeId: x.animeId,
        excerpt: String(x.body).slice(0, 200),
        created: x.created,
        rating: x.rating,
      })),
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return Response.json([], { status: 503 });
  }
}
