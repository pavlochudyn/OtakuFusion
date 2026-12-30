import { z } from 'zod';

export const ChangePasswordBodySchema = z.object({
  oldPassword: z.string().min(1, 'Old password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const PresetAvatarBodySchema = z.object({
  presetId: z
    .string()
    .min(1, 'Preset id is required')
    .regex(/^\d{2}$/, 'Invalid preset id.'),
});

export const FavoriteAnimeBodySchema = z.object({
  animeId: z.string().regex(/^[1-9]\d{0,8}$/, 'Invalid anime id.'),
});

export const ContinueWatchingEntrySchema = z.object({
  id: z.string().min(1).max(64),
  data_id: z.number().int().positive(),
  episodeId: z.string().min(1).max(128),
  episodeNum: z.number().int().nonnegative().optional(),
  poster: z.string().max(2000).optional(),
  title: z.string().max(500).optional(),
  japanese_title: z.string().max(500).optional(),
  adultContent: z.boolean().optional(),
  genres: z.array(z.string().max(80)).max(20).optional(),
  positionSeconds: z.number().nonnegative().max(86_400).optional(),
  durationSeconds: z.number().positive().max(86_400).optional(),
  updatedAt: z.number().int().nonnegative().optional(),
  watchStreamProvider: z
    .enum(['hikka', 'anikoto'])
    .optional()
    .transform((v) => (v === 'anikoto' ? 'hikka' : v)),
  streamLang: z.enum(['sub', 'dub']).optional(),
  subtitle:z.string().max(200).optional(),
  playbackAudio: z.enum(['uk', 'ja', 'en']).optional(),
});
