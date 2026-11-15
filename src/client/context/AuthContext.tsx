import React, { createContext, useContext, useEffect, useState } from 'react';
import { Role, User } from '../types/domain';

interface AuthContextValue {
  user: User;
  loading: boolean;
  loginWithCredentials: (identifier: string, password: string, role?: Role) => Promise<User>;
  switchDemoUser: (role: Role) => Promise<User>;
  logoutUser: () => Promise<void>;
}

const DEFAULT_USER_BUDI: User = {
  id: 1,
  nip: '199104102015031004',
  name: 'Budi Santoso, S.Tr.',
  email: 'budi.santoso@bmkg.go.id',
  role: 'USER',
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(DEFAULT_USER_BUDI);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { user?: User | null }) => {
        if (data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const loginWithCredentials = async (identifier: string, password: string, role?: Role) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ identifier, password, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal login.');
    }
    setUser(data.user);
    return data.user as User;
  };

  const switchDemoUser = async (role: Role) => {
    const res = await fetch('/api/auth/demo-switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal mengganti peran demo.');
    }
    setUser(data.user);
    return data.user as User;
  };

  const logoutUser = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithCredentials,
        switchDemoUser,
        logoutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
