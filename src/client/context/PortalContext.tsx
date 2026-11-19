import { useLocation } from 'react-router-dom';
import { Role, User } from '../types/domain';

/**
 * Arsitektur 2 Pintu (Portal USER & Portal ADMIN).
 *
 * Peran aktif ditentukan LANGSUNG dari prefix URL tab yang sedang dibuka,
 * BUKAN dari localStorage/session global. Dengan begitu, Tab 1 (`/portal/user`)
 * dan Tab 2 (`/portal/admin`) dapat berjalan berdampingan di browser yang sama
 * tanpa saling menimpa peran.
 */
export type PortalKind = 'user' | 'admin';

export const PORTAL_BASE: Record<PortalKind, string> = {
  user: '/portal/user',
  admin: '/portal/admin',
};

export const PORTAL_USERS: Record<PortalKind, User> = {
  user: {
    id: 1,
    nip: '199104102015031004',
    name: 'Budi Santoso, S.Tr.',
    email: 'budi.santoso@bmkg.go.id',
    role: 'USER',
  },
  admin: {
    id: 2,
    nip: '199905222026031001',
    name: 'Ahmad Rizky Ramadhan',
    email: 'ahmad.rizky@bmkg.go.id',
    role: 'ADMIN',
  },
};

export function getPortalFromPath(pathname: string): PortalKind | null {
  if (pathname === PORTAL_BASE.admin || pathname.startsWith(`${PORTAL_BASE.admin}/`)) {
    return 'admin';
  }
  if (pathname === PORTAL_BASE.user || pathname.startsWith(`${PORTAL_BASE.user}/`)) {
    return 'user';
  }
  return null;
}

export function roleToPortal(role: Role): PortalKind {
  return role === 'ADMIN' ? 'admin' : 'user';
}

/**
 * Menerjemahkan path internal lama (tanpa prefix portal) menjadi path portal
 * yang sesuai dengan portal aktif, sehingga tombol di Portal Admin tidak pernah
 * melempar ke Portal User (dan sebaliknya).
 */
export function mapToPortalPath(rawPath: string, portal: PortalKind): string {
  if (!rawPath.startsWith('/')) return rawPath; // path relatif dibiarkan apa adanya
  if (rawPath.startsWith('/portal/')) return rawPath;

  const [pathOnly, ...rest] = rawPath.split(/(?=[?#])/);
  const suffix = rest.join('');
  const base = PORTAL_BASE[portal];
  const path = pathOnly.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '/dashboard' || path === '/login') {
    return `${base}${suffix}`;
  }

  const verifyMatch = path.match(/^\/(?:admin\/)?surveys\/([^/]+)\/verify$/);
  const confirmMatch = path.match(/^\/admin\/surveys\/([^/]+)\/confirm-return$/);
  const surveyMatch = path.match(/^\/surveys\/([^/]+)\/([^/]+)$/);

  if (portal === 'admin') {
    if (verifyMatch) return `${base}/verification/${verifyMatch[1]}${suffix}`;
    if (confirmMatch) return `${base}/surveys/${confirmMatch[1]}/confirm-return${suffix}`;
    if (path === '/admin/catalog') return `${base}/catalog${suffix}`;
    if (path.startsWith('/admin/')) return `${base}${suffix}`;
    if (surveyMatch) {
      const [, code, sub] = surveyMatch;
      if (sub === 'print-checklist') return `${base}/surveys/${code}/print-checklist${suffix}`;
      if (sub === 'approved') return `${base}/surveys/${code}/approved${suffix}`;
      if (sub === 'return-checklist') return `${base}/surveys/${code}/confirm-return${suffix}`;
      if (sub === 'revision') return `${base}/verification${suffix}`;
      // Langkah wizard (step1-4) bukan wewenang Admin -> pratinjau ceklis A4 read-only
      if (code === 'create') return `${base}${suffix}`;
      return `${base}/surveys/${code}/print-checklist${suffix}`;
    }
    return `${base}${suffix}`;
  }

  // Portal USER
  if (verifyMatch) return `${base}/surveys/${verifyMatch[1]}/step4${suffix}`;
  if (confirmMatch || path.startsWith('/admin/')) return `${base}${suffix}`;
  if (path.startsWith('/surveys/')) return `${base}${path}${suffix}`;
  return `${base}${suffix}`;
}

export interface PortalInfo {
  portal: PortalKind;
  base: string;
  isAdminPortal: boolean;
  isUserPortal: boolean;
  user: User;
  toPath: (path: string) => string;
}

export function usePortal(): PortalInfo {
  const location = useLocation();
  const portal = getPortalFromPath(location.pathname) ?? 'user';
  return {
    portal,
    base: PORTAL_BASE[portal],
    isAdminPortal: portal === 'admin',
    isUserPortal: portal === 'user',
    user: PORTAL_USERS[portal],
    toPath: (path: string) => mapToPortalPath(path, portal),
  };
}
