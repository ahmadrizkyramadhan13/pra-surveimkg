import React, { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { mapToPortalPath, PortalKind } from '../context/PortalContext';

let serverSessionCleared = false;

/**
 * Pembungkus rute portal. Saat tab pertama kali memasuki portal, sesi cookie
 * server yang bersifat global (dibagi antar-tab) dibersihkan satu kali agar
 * setiap endpoint memakai aktor default sesuai perannya (USER untuk pengajuan,
 * ADMIN untuk verifikasi/katalog). Hasilnya, Tab Portal User & Tab Portal Admin
 * tidak saling menimpa peran. Tidak ada endpoint/payload backend yang diubah.
 */
export const PortalLayout: React.FC = () => {
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current || serverSessionCleared) return;
    didRun.current = true;
    serverSessionCleared = true;
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
  }, []);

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
