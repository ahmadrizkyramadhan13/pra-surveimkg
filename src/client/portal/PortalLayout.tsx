import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  mapToPortalPath,
  PORTAL_LOGIN_PATH,
  PortalKind,
} from '../context/PortalContext';

interface PortalLayoutProps {
  portal: PortalKind;
}

/**
 * Pembungkus & Route Guard portal terisolasi per tab (`sessionStorage`):
 * - `/portal/user/*` wajib memiliki sesi aktif `bmkg_user_session` (jika tidak -> `/portal/login`).
 * - `/portal/admin/*` wajib memiliki sesi aktif `bmkg_admin_session` (jika tidak -> `/portal/admin/login`).
 * Backend memvalidasi token Bearer per-tab, sehingga dua tab tidak saling menimpa.
 */
export const PortalLayout: React.FC<PortalLayoutProps> = ({ portal }) => {
  const { getSessionForPortal } = useAuth();
  const location = useLocation();

  const activeSession = getSessionForPortal(portal);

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
