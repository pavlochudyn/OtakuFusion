import { z } from 'zod';
import type { AniListMedia } from '@/lib/anilist/types';

export const mediaId = z.number().int().positive().max(2147483647);
export const searchQuery = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .refine((value) => !Array.from(value).some((c) => c.charCodeAt(0) < 32));
const text = z.string().nullish();
const number = z.number().nullish();
export const media = z.object({
  aniveyId: mediaId.optional(),
  titleUk: text,
  teams: z.array(z.string()).optional(),
  idMal: mediaId.nullish(),
  description: text,
  bannerImage: text,
  id: mediaId,
  title: z.object({ english: text, romaji: text, native: text }).nullish(),
  coverImage: z
    .object({ extraLarge: text, large: text, medium: text })
    .nullish(),
  genres: z.array(z.string()),
  synonyms: z.array(z.string()).nullish(),
  format: text,
  status: text,
  duration: number,
  episodes: number,
  averageScore: number,
  popularity: number,
  favourites: number,
  seasonYear: number,
  isAdult: z.boolean().nullish(),
  startDate: z.object({ year: number, month: number, day: number }).nullish(),
}) satisfies z.ZodType<AniListMedia>;
export const searchResponse = z.object({
  errors: z.array(z.unknown()).max(0).optional(),
  data: z.object({ Page: z.object({ media: z.array(media).max(50) }) }),
});
