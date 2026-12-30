import { NextResponse } from 'next/server';
import { getAniListMediaById, mapAniListMediaToAnimeInfo } from '@/lib/anilist';
import { getAniListMediaCards } from '@/lib/anilist/getMediaCards';
import {
  handleRouteError,
  jsonMessage,
  parseWithSchema,
  readJsonBody,
  unauthorizedResponse,
} from '@/lib/http';
import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { FavoriteAnimeBodySchema } from '@/shared/schemas/api';

/** Keeps a bookmark visible and removable while its details are unavailable. */
const placeholder = (id: string): AnimeInfo =>
  mapAniListMediaToAnimeInfo({
    id: Number(id),
    title: { english: 'Anime #' + id },
  });

export async function GET() {
  try {
    const user = await getUserFromRequest();
    if (!user) return unauthorizedResponse();
    const row = await prisma.user.findUnique({
      where: { id: user.id },
      select: { favoriteAnimeIds: true },
    });
    if (!row) return unauthorizedResponse();

    const ids = row.favoriteAnimeIds.filter((id) => /^[1-9]\d{0,8}$/.test(id));
    const cards = await getAniListMediaCards(ids.map(Number));
    const favorites = ids.flatMap((id) => {
      const media = cards.get(Number(id));
      if (media === null) return [];
      return [media ? mapAniListMediaToAnimeInfo(media) : placeholder(id)];
    });
    return NextResponse.json({ favorites });
  } catch (err) {
    return handleRouteError(err, 'GET /api/favorites');
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest();
    if (!user) return unauthorizedResponse();

    const json = await readJsonBody(req);
    if (!json.ok) return json.response;
    const parsed = parseWithSchema(FavoriteAnimeBodySchema, json.data);
    if (!parsed.ok) return parsed.response;
    const { animeId } = parsed.data;

    try {
      await getAniListMediaById(animeId);
    } catch {
      return jsonMessage('Anime not found.', 404);
    }
    // One statement, so simultaneous bookmarks cannot overwrite each other.
    await prisma.$executeRaw`UPDATE "User" SET "favoriteAnimeIds" = array_prepend(${animeId}::text, array_remove("favoriteAnimeIds", ${animeId}::text)) WHERE id = ${user.id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err, 'POST /api/favorites');
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getUserFromRequest();
    if (!user) return unauthorizedResponse();

    const animeId = new URL(req.url).searchParams.get('animeId')?.trim();
    if (!animeId) return jsonMessage('Missing animeId.', 400);
    await prisma.$executeRaw`UPDATE "User" SET "favoriteAnimeIds" = array_remove("favoriteAnimeIds", ${animeId}::text) WHERE id = ${user.id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err, 'DELETE /api/favorites');
  }
}
