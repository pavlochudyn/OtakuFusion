import { signIn, signOut } from 'next-auth/react';
import type { AuthUser, LoginResult } from './authTypes';
export async function fetchAuthMe(): Promise<AuthUser | null> {
  const res = await fetch('/api/auth/me', { cache: 'no-store' });
  return res.ok ? (await res.json()).user : null;
}
export async function loginWithCredentials(
  identifier: string,
  password: string
): Promise<LoginResult & { user?: AuthUser }> {
  const result = await signIn('credentials', {
    identifier,
    password,
    redirect: false,
  });
  if (!result?.ok || result.error)
    return {
      ok: false,
      message: 'Sign-in failed. Check your details or try again later.',
    };
  const user = await fetchAuthMe();
  return user
    ? { ok: true, user }
    : { ok: false, message: 'Could not start a session.' };
}
export async function logoutSession() {
  await signOut({ redirect: false });
}
