'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppUser = { uid: string; email: string; displayName: string; emailVerified: true };
interface AuthContextValue {
  user: AppUser | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue>({
  user: null, authReady: false, signingIn: false, authError: null,
  signInWithEmail: async () => {}, registerWithEmail: async () => {}, signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { cache: 'no-store', credentials: 'same-origin' })
      .then((response) => response.json())
      .then((data) => { if (active) setUser(data.user ?? null); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);

  const authenticate = useCallback(async (path: string, values: Record<string, string>) => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const response = await fetch(path, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        credentials: 'same-origin', body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Connexion impossible.');
      setUser(data.user);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connexion impossible.';
      setAuthError(message);
      throw error;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback((email: string, password: string) => authenticate('/api/auth/login', { email, password }), [authenticate]);
  const registerWithEmail = useCallback((displayName: string, email: string, password: string) => authenticate('/api/auth/register', { displayName, email, password }), [authenticate]);

  const signOut = useCallback(async () => {
    await fetch('/api/auth/session', { method: 'DELETE', credentials: 'same-origin' });
    setUser(null);
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const keys = await window.caches.keys();
        await Promise.all(keys.filter((key) => key.startsWith('carnet-suivi-')).map(async (key) => {
          const cache = await window.caches.open(key);
          const requests = await cache.keys();
          await Promise.all(requests.filter((request) => new URL(request.url).pathname.startsWith('/cours/')).map((request) => cache.delete(request)));
        }));
      } catch { /* Cache API can be unavailable in restricted browsers. */ }
    }
  }, []);

  return <AuthContext.Provider value={{ user, authReady, signingIn, authError, signInWithEmail, registerWithEmail, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
