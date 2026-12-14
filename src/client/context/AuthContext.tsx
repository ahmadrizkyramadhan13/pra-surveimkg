import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Role, User } from '../types/domain';
import {
  clearPortalSession,
  EMPTY_USER,
  getPortalFromPath,
  PortalKind,
  readPortalSession,
  roleToPortal,
  writePortalSession,
} from './portalSession';

interface AuthContextValue {
  user: User;
  loading: boolean;
  userSession: User | null;
  adminSession: User | null;
  getSessionForPortal: (portal: PortalKind) => User | null;
  loginPortal: (portal: PortalKind, identifier: string, password: string) => Promise<User>;
  logoutPortal: (portal: PortalKind) => void;
  loginWithCredentials: (identifier: string, password: string, role?: Role) => Promise<User>;
  logoutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Isolasi Sesi per Tab berbasis `sessionStorage` (user + token Bearer dari backend):
 * - `bmkg_user_session`  -> sesi Portal Petugas Survei (`/portal/user/*`)
 * - `bmkg_admin_session` -> sesi Portal Administrator (`/portal/admin/*`)
 *
 * Verifikasi kredensial memanggil `POST /api/auth/login` dengan `credentials: 'omit'`
 * agar tidak menulis cookie sesi global yang saling menimpa antar-tab.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const portal = getPortalFromPath(location.pathname) ?? 'user';

  const [userSession, setUserSession] = useState<User | null>(() => readPortalSession('user'));
  const [adminSession, setAdminSession] = useState<User | null>(() => readPortalSession('admin'));

  const getSessionForPortal = useCallback(
    (targetPortal: PortalKind): User | null =>
      targetPortal === 'admin' ? adminSession : userSession,
    [adminSession, userSession]
  );

  const loginPortal = useCallback(
    async (targetPortal: PortalKind, rawIdentifier: string, password: string): Promise<User> => {
      const cleaned = rawIdentifier.trim();
      const trimmedPass = password;

      if (!cleaned || !trimmedPass) {
        throw new Error('NIP / Email dan kata sandi wajib diisi.');
      }

      const expectedRole: Role = targetPortal === 'admin' ? 'ADMIN' : 'USER';

      let res: Response;
      try {
        res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Portal': targetPortal },
          credentials: 'omit', // tanpa cookie: sesi tiap tab dipisah lewat token sessionStorage
          body: JSON.stringify({
            identifier: cleaned,
            password: trimmedPass,
            role: expectedRole,
          }),
        });
      } catch {
        throw new Error('Tidak dapat terhubung ke server autentikasi. Pastikan layanan backend aktif.');
      }

      const data = (await res.json().catch(() => ({}))) as { user?: User; token?: string; error?: string };

      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'NIP / Email atau kata sandi tidak valid.');
      }

      if (data.user.role !== expectedRole) {
        if (targetPortal === 'user') {
          throw new Error(
            'Akun yang dimasukkan tidak memiliki akses ke Portal Petugas Survei.'
          );
        }
        throw new Error('Akun yang dimasukkan tidak memiliki hak akses Administrator.');
      }

      writePortalSession(targetPortal, data.user, data.token);
      if (targetPortal === 'admin') {
        setAdminSession(data.user);
      } else {
        setUserSession(data.user);
      }

      return data.user;
    },
    []
  );

  const logoutPortal = useCallback((targetPortal: PortalKind) => {
    clearPortalSession(targetPortal);
    if (targetPortal === 'admin') {
      setAdminSession(null);
    } else {
      setUserSession(null);
    }
  }, []);

  const activeUser = useMemo<User>(() => {
    const sess = portal === 'admin' ? adminSession : userSession;
    return sess ?? EMPTY_USER;
  }, [portal, adminSession, userSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: activeUser,
      loading: false,
      userSession,
      adminSession,
      getSessionForPortal,
      loginPortal,
      logoutPortal,
      loginWithCredentials: async (identifier: string, password: string, role?: Role) =>
        loginPortal(role ? roleToPortal(role) : portal, identifier, password),
      logoutUser: async () => {
        logoutPortal(portal);
      },
    }),
    [activeUser, userSession, adminSession, getSessionForPortal, loginPortal, logoutPortal, portal]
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
