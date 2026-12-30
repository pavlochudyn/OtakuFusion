'use client';
import { currentOwner } from '@/features/watch/lib/progress-owner';
import { selectProgressOwner } from '@/features/watch/lib/continue-watching-sync';

import { privateNames } from '@/features/auth/way-schema';
import {profilePane} from '@/features/profile/ui/profilePane';
import { usePathname } from 'next/navigation';
import { InitialLoader } from '@/components/ui/InitialLoader/InitialLoader';
import { createContext, useContext, useEffect, useState } from 'react';

import {
  fetchAuthMe,
  loginWithCredentials,
  logoutSession,
} from './auth/authSessionApi';
import type { AuthContextType, AuthUser } from './auth/authTypes';

type AuthProviderProps = {
  children: React.ReactNode;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileSavePending, setProfileSavePending] = useState(false);
  const [profileNavbarAvatarHold, setProfileNavbarAvatarHold] = useState(false);
  useEffect(() => {
    if (!isLoading) return;
    let cancelled = false;
    fetchAuthMe()
      .then(async (nextUser) => {
        if (cancelled) return;
        await selectProgressOwner(nextUser?.id ?? null);
        if (!cancelled) setUser(nextUser);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isLoading]);

  const login = async (email: string, password: string) => {
    const result = await loginWithCredentials(email, password);
    if (!result.ok || !result.user) {
      return { ok: false, message: result.message };
    }
    await selectProgressOwner(result.user.id);
    setUser(result.user);
    return { ok: true };
  };

  const logout = async () => {
    await logoutSession();
    await selectProgressOwner(null);
    setUser(null);
    setIsLoading(false);
    setProfileNavbarAvatarHold(false);
    setProfileSavePending(false);
  };

  const refreshUser = async () => {
    try {
      const nextUser = await fetchAuthMe();
      if (currentOwner() !== (nextUser?.id ?? null))
        await selectProgressOwner(nextUser?.id ?? null);
      setUser(nextUser);
    } catch {
      await selectProgressOwner(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuth: !!user,
        isLoading,
        profileSavePending,
        setProfileSavePending,
        profileNavbarAvatarHold,
        setProfileNavbarAvatarHold,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
      {profileSavePending ? (
        <div className="fixed inset-x-0 top-[60px] bottom-0 z-[50] flex bg-zinc-950">
          <InitialLoader variant="container" className="min-h-0 flex-1" />
        </div>
      ) : null}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

export function AuthContent({ children }: AuthProviderProps) {
  const path = usePathname();
  const publicPage =
    path === '/' ||
    path === '/privacy-policy' ||
    path === '/about' ||
    path === '/anime' ||
    path === '/library' ||
    path.startsWith('/discover/') ||
    path === '/search' ||
    path === '/teams' ||
    path === '/auth/login' ||
    path === '/auth/register' ||
    (path.startsWith('/profile/') &&
      !privateNames.includes(path.split('/')[2]));
  const { isLoading } = useAuth();
  return isLoading && !publicPage && !profilePane(path) ? <InitialLoader /> : children;
}
