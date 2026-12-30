import { signIn, signOut } from 'next-auth/react';
import type { AuthUser, LoginResult } from './authTypes';
/** Null means signed out. A failed request throws, because it proves nothing. */
export async function fetchAuthMe(): Promise<AuthUser | null> {
  const res = await fetch('/api/auth/me', {
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error('Session check failed');
  return (await res.json()).user;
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
