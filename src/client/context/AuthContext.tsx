import React, { createContext, useContext, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Role, User } from '../types/domain';
import { getPortalFromPath, PORTAL_USERS, roleToPortal } from './PortalContext';

interface AuthContextValue {
  user: User;
  loading: boolean;
  loginWithCredentials: (identifier: string, password: string, role?: Role) => Promise<User>;
  switchDemoUser: (role: Role) => Promise<User>;
  logoutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Identitas pengguna aktif DITURUNKAN dari prefix URL tab yang sedang dibuka:
 * - `/portal/user*`  -> USER  (Budi Santoso, S.Tr.)
 * - `/portal/admin*` -> ADMIN (Ahmad)
 * Tidak memakai localStorage / state global, sehingga dua tab berdampingan
 * (Portal User & Portal Admin) tidak saling menimpa peran.
 *
 * Wajib dirender di dalam <BrowserRouter>.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const portal = getPortalFromPath(location.pathname) ?? 'user';
  const user = PORTAL_USERS[portal];

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading: false,
      // Dipertahankan untuk kompatibilitas: identitas tetap mengikuti portal URL.
      loginWithCredentials: async (_identifier: string, _password: string, role?: Role) =>
        PORTAL_USERS[role ? roleToPortal(role) : portal],
      switchDemoUser: async (role: Role) => PORTAL_USERS[roleToPortal(role)],
      logoutUser: async () => {},
    }),
    [user, portal]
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
