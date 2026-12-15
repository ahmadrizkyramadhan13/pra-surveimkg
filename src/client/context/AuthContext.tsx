import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Role, User } from '../types/domain';
import {
  clearActiveSession,
  EMPTY_USER,
  PORTAL_BASE,
  PortalKind,
  readActiveSession,
  roleToPortal,
  writePortalSession,
} from './portalSession';

export interface LoginResult {
  user: User;
  redirectTo: string;
}

interface AuthContextValue {
  user: User;
  loading: boolean;
  activeSession: User | null;
  userSession: User | null;
  adminSession: User | null;
  getSessionForPortal: (portal: PortalKind) => User | null;
  login: (identifier: string, password: string) => Promise<LoginResult>;
  loginPortal: (portal: PortalKind, identifier: string, password: string) => Promise<User>;
  logoutPortal: (portal?: PortalKind) => void;
  loginWithCredentials: (identifier: string, password: string, role?: Role) => Promise<User>;
  logoutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Isolasi Sesi per Tab berbasis `sessionStorage` (user + token Bearer dari backend):
 * - Setiap tab browser memiliki `sessionStorage` sendiri, sehingga Tab 1 dapat login
 *   sebagai `USER` di `/portal/user` dan Tab 2 sebagai `ADMIN` di `/portal/admin`
 *   secara simultan tanpa saling menimpa saat refresh (F5).
 * - Verifikasi kredensial memanggil `POST /api/auth/login` (1 pintu) dengan `credentials: 'omit'`
 *   agar tidak menulis cookie sesi global.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [activeSession, setActiveSession] = useState<User | null>(
    () => readActiveSession()?.user ?? null
  );

  const userSession = useMemo<User | null>(
    () => (activeSession?.role === 'USER' ? activeSession : null),
    [activeSession]
  );

  const adminSession = useMemo<User | null>(
    () => (activeSession?.role === 'ADMIN' ? activeSession : null),
    [activeSession]
  );

  const getSessionForPortal = useCallback(
    (targetPortal: PortalKind): User | null =>
      targetPortal === 'admin' ? adminSession : userSession,
    [adminSession, userSession]
  );

  const login = useCallback(
    async (rawIdentifier: string, password: string): Promise<LoginResult> => {
      const cleaned = rawIdentifier.trim();
      const trimmedPass = password;

      if (!cleaned || !trimmedPass) {
        throw new Error('NIP / Email dan kata sandi wajib diisi.');
      }

      let res: Response;
      try {
        res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'omit', // tanpa cookie: sesi tiap tab dipisah lewat token sessionStorage
          body: JSON.stringify({
            identifier: cleaned,
            password: trimmedPass,
          }),
        });
      } catch {
        throw new Error('Tidak dapat terhubung ke server autentikasi. Pastikan layanan backend aktif.');
      }

      const data = (await res.json().catch(() => ({}))) as {
        user?: User;
        token?: string;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'NIP / Email atau kata sandi tidak valid.');
      }

      const targetPortal = roleToPortal(data.user.role);
      const redirectTo = data.redirectTo || PORTAL_BASE[targetPortal];

      writePortalSession(targetPortal, data.user, data.token);
      setActiveSession(data.user);

      return { user: data.user, redirectTo };
    },
    []
  );

  const loginPortal = useCallback(
    async (_targetPortal: PortalKind, rawIdentifier: string, password: string): Promise<User> => {
      const result = await login(rawIdentifier, password);
      return result.user;
    },
    [login]
  );

  const logoutPortal = useCallback((_targetPortal?: PortalKind) => {
    clearActiveSession();
    setActiveSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: activeSession ?? EMPTY_USER,
      loading: false,
      activeSession,
      userSession,
      adminSession,
      getSessionForPortal,
      login,
      loginPortal,
      logoutPortal,
      loginWithCredentials: async (identifier: string, password: string) => {
        const result = await login(identifier, password);
        return result.user;
      },
      logoutUser: async () => {
        logoutPortal();
      },
    }),
    [activeSession, userSession, adminSession, getSessionForPortal, login, loginPortal, logoutPortal]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
