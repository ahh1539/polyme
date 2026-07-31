'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
} from 'react';
import { authClient } from '@/lib/auth/client';
import type { AuthState, AuthUser } from '@/lib/auth/types';

type AuthContextValue = AuthState & {
  signInWithGoogle: (callbackUrl?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function mapUser(user: {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const session = authClient.useSession();

  const signInWithGoogle = useCallback(async (callbackUrl?: string) => {
    const result = await authClient.signIn.social({
      provider: 'google',
      callbackURL:
        callbackUrl ??
        (typeof window === 'undefined'
          ? '/create'
          : `${window.location.pathname}${window.location.search}`),
    });
    if (result.error) {
      throw new Error('Google sign-in could not be started.');
    }
  }, []);

  const signOut = useCallback(async () => {
    const result = await authClient.signOut();
    if (result.error) throw new Error('Sign out could not be completed.');
  }, []);

  const refreshSession = useCallback(async () => {
    await session.refetch();
  }, [session]);

  const value = useMemo<AuthContextValue>(() => {
    const user = session.data?.user ? mapUser(session.data.user) : null;
    const status = session.isPending
      ? 'loading'
      : session.error
        ? 'unavailable'
        : user
          ? 'signed-in'
          : 'signed-out';

    return {
      status,
      user,
      error: session.error ? 'Account services are unavailable.' : null,
      signInWithGoogle,
      signOut,
      refreshSession,
    };
  }, [refreshSession, session, signInWithGoogle, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return value;
}
