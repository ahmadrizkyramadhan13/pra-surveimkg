import React, { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  mapToPortalPath,
  PORTAL_LOGIN_PATH,
  PortalKind,
} from '../context/PortalContext';

let serverSessionCleared = false;

interface PortalLayoutProps {
  portal: PortalKind;
}

/**
 * Pembungkus & Route Guard portal terisolasi per tab (`sessionStorage`):
 * - `/portal/user/*` wajib memiliki sesi aktif `bmkg_user_session` (jika tidak -> `/portal/login`).
 * - `/portal/admin/*` wajib memiliki sesi aktif `bmkg_admin_session` (jika tidak -> `/portal/admin/login`).
 *
 * Selain itu, cookie sesi global server dibersihkan satu kali saat memasuki portal
 * agar dua tab berdampingan (User & Admin) tidak saling menimpa peran pada request API.
 */
export const PortalLayout: React.FC<PortalLayoutProps> = ({ portal }) => {
  const { getSessionForPortal } = useAuth();
  const location = useLocation();
  const didRun = useRef(false);

  const activeSession = getSessionForPortal(portal);

  useEffect(() => {
    if (!activeSession || didRun.current || serverSessionCleared) return;
    didRun.current = true;
    serverSessionCleared = true;
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
  }, [activeSession]);

  if (!activeSession) {
    return (
      <Navigate
        to={PORTAL_LOGIN_PATH[portal]}
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  return <Outlet />;
};

/**
 * Redirect aman untuk rute lama tanpa prefix portal
 * (mis. `/surveys/create/step1`, `/admin/catalog`, `/admin/surveys/X/verify`).
 */
export const LegacyRedirect: React.FC = () => {
  const location = useLocation();
  const path = location.pathname;
  const isAdminPath =
    path.startsWith('/admin/') || /^\/surveys\/[^/]+\/(verify|confirm-return)$/.test(path);
  const portal: PortalKind = isAdminPath ? 'admin' : 'user';
  const target = mapToPortalPath(`${path}${location.search}`, portal);
  return <Navigate to={target} replace />;
};
