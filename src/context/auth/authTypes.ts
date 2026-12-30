export interface LoginResult {
  ok: boolean;
  message?: string;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  avatar: string;
  role: string;
  bio?: string | null;
  anilistId?: string | null;
  isVerified: boolean;
  /** False while the server has no mailbox to send codes from. */
  canVerifyEmail?: boolean;
}

export interface AuthContextType {
  user: AuthUser | null;
  isAuth: boolean;
  isLoading: boolean;
  /** Saved watch progress of the current user has been loaded. */
  historyReady: boolean;
  profileSavePending: boolean;
  setProfileSavePending: (pending: boolean) => void;
  profileNavbarAvatarHold: boolean;
  setProfileNavbarAvatarHold: (hold: boolean) => void;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  refreshUser: () => Promise<void>;
}
