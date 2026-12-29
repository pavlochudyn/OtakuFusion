import { z } from 'zod';
export const privateNames = ['manage', 'preferences', 'favorites'];
export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,30}$/, 'Use 3–30 letters (a–z), digits or underscores.')
  .refine((x) => !privateNames.includes(x), 'This username is reserved.');
export const password = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .max(72)
  .refine(
    (s) => new TextEncoder().encode(s).length <= 72,
    'Password exceeds 72 bytes.'
  );
export const register = z.strictObject({
  username,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email('Enter a valid email address.'),
  password,
});
export const login = z.strictObject({
  identifier: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Enter your email or username.')
    .max(254),
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(72)
    .refine(
      (s) => new TextEncoder().encode(s).length <= 72,
      'Password exceeds 72 bytes.'
    ),
});
