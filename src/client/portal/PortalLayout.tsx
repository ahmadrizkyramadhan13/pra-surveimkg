import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LOGIN_PATH,
  mapToPortalPath,
  PORTAL_BASE,
  PortalKind,
  roleToPortal,
} from '../context/PortalContext';

interface PortalLayoutProps {
  portal: PortalKind;
}

/**
 * Pembungkus & Route Guard portal terisolasi per tab (`sessionStorage`):
 * - Jika tab belum memiliki sesi aktif -> redirect ke `/login`.
 * - Jika tab ber-role `USER` mengakses `/portal/admin*` -> redirect ke `/portal/user`.
 * - Jika tab ber-role `ADMIN` mengakses `/portal/user*` -> redirect ke `/portal/admin`.
 * Backend memvalidasi token Bearer per-tab, sehingga dua tab tidak saling menimpa.
 */
export const PortalLayout: React.FC<PortalLayoutProps> = ({ portal }) => {
  const { activeSession } = useAuth();
  const location = useLocation();

  if (!activeSession) {
    return (
      <Navigate
        to={LOGIN_PATH}
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  const sessionPortal = roleToPortal(activeSession.role);
  if (sessionPortal !== portal) {
    return <Navigate to={PORTAL_BASE[sessionPortal]} replace />;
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
