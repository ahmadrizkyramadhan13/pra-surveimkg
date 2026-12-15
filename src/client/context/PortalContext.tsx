import { useLocation } from 'react-router-dom';
import { User } from '../types/domain';
import { useAuth } from './AuthContext';
import {
  EMPTY_USER,
  getPortalFromPath,
  LOGIN_PATH,
  mapToPortalPath,
  PORTAL_BASE,
  PORTAL_LOGIN_PATH,
  PORTAL_SESSION_KEYS,
  PortalKind,
  roleToPortal,
} from './portalSession';

export {
  getPortalFromPath,
  LOGIN_PATH,
  mapToPortalPath,
  PORTAL_BASE,
  PORTAL_LOGIN_PATH,
  PORTAL_SESSION_KEYS,
  roleToPortal,
};
export type { PortalKind };

export interface PortalInfo {
  portal: PortalKind;
  base: string;
  loginPath: string;
  isAdminPortal: boolean;
  isUserPortal: boolean;
  user: User;
  toPath: (path: string) => string;
}

export function usePortal(): PortalInfo {
  const location = useLocation();
  const { userSession, adminSession } = useAuth();
  const portal = getPortalFromPath(location.pathname) ?? 'user';
  const sessionUser = portal === 'admin' ? adminSession : userSession;

  return {
    portal,
    base: PORTAL_BASE[portal],
    loginPath: PORTAL_LOGIN_PATH[portal],
    isAdminPortal: portal === 'admin',
    isUserPortal: portal === 'user',
    user: sessionUser ?? EMPTY_USER,
    toPath: (path: string) => mapToPortalPath(path, portal),
  };
}
