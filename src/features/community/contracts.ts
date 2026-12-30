import { z } from 'zod';
export const animeKey = z
  .string()
  .regex(/^[1-9]\d{0,9}$/)
  .refine((v) => Number(v) <= 2147483647);
const objectId = z.string().regex(/^[a-f0-9]{24}$/);
export const postSchema = z.strictObject({
  animeId: animeKey,
  body: z.string().trim().min(1).max(2000),
  spoiler: z.boolean(),
  rating: z.number().int().min(1).max(10).nullable(),
});
export const actionSchema = z.strictObject({ id: objectId, animeId: animeKey });
export const voteSchema = actionSchema.extend({
  value: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
});
export const reportReasons = ['spam', 'abuse', 'spoiler', 'other'] as const;
export const reportSchema = z.strictObject({
  id: objectId,
  reason: z.enum(reportReasons),
});
export const dismissSchema = z.strictObject({ id: objectId });
export const canModerate = (role?: string | null) =>
  role === 'ADMIN' || role === 'MODERATOR';
export const discussionQuery = z.object({
  animeId: animeKey,
  tab: z.enum(['all', 'comments', 'reviews']).default('all'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export type Post = z.infer<typeof postSchema>;
export interface Entry extends Post {
  id: string;
  author: string;
  created: string;
  votes: number;
  mine: number;
  own: boolean;
  canDelete: boolean;
}
export interface Thread {
  items: Entry[];
  total: number;
  more: boolean;
}
