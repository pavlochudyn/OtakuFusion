'use client';
import { currentOwner } from '@/features/watch/lib/progress-owner';
import { selectProgressOwner } from '@/features/watch/lib/continue-watching-sync';

import { privateNames } from '@/features/auth/lib/way-schema';
import { profilePane } from '@/features/profile/ui/profilePane';
import { usePathname } from 'next/navigation';
import { InitialLoader } from '@/components/ui/InitialLoader/InitialLoader';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import {
  fetchAuthMe,
  loginWithCredentials,
  logoutSession,
} from './auth/authSessionApi';
import { loadSession } from './auth/loadSession';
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
  // Watch history loads after the user, so the header does not wait for it.
  const [historyReady, setHistoryReady] = useState(false);
  const stopLoading = useRef(() => {});
  useEffect(() => {
    let current = true;
    const stop = loadSession({
      load: fetchAuthMe,
      onUser: async (nextUser) => {
        const history = selectProgressOwner(nextUser?.id ?? null);
        setUser(nextUser);
        setIsLoading(false);
        await history;
        if (current) setHistoryReady(true);
      },
      onUnknown: () => {
        setIsLoading(false);
        setHistoryReady(true);
      },
    });
    stopLoading.current = stop;
    return () => {
      current = false;
      stop();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const result = await loginWithCredentials(email, password);
    if (!result.ok || !result.user) {
      return { ok: false, message: result.message };
    }
    stopLoading.current();
    await selectProgressOwner(result.user.id);
    setUser(result.user);
    setIsLoading(false);
    setHistoryReady(true);
    return { ok: true };
  };

  const logout = async () => {
    stopLoading.current();
    await logoutSession();
    await selectProgressOwner(null);
    setUser(null);
    setIsLoading(false);
    setHistoryReady(true);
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
      // Keep the current user. The session is most likely still alive.
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuth: !!user,
        isLoading,
        historyReady,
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

const subscribe = () => () => {};

/**
 * The server renders every page before the session is known. A streamed section can
 * hydrate after the session has loaded, so it has to match that HTML first.
 */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  const hydrating = useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );
  return useMemo(
    () =>
      hydrating
        ? {
            ...ctx,
            user: null,
            isAuth: false,
            isLoading: true,
            historyReady: false,
            profileSavePending: false,
            profileNavbarAvatarHold: false,
          }
        : ctx,
    [ctx, hydrating]
  );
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
  const { isLoading, historyReady } = useAuth();
  // A title page needs the saved position before the player starts.
  return (isLoading || !historyReady) && !publicPage && !profilePane(path) ? (
    <InitialLoader />
  ) : (
    children
  );
}
