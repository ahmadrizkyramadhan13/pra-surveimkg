import { Role, User } from '../types/domain';

export type PortalKind = 'user' | 'admin';

export const PORTAL_BASE: Record<PortalKind, string> = {
  user: '/portal/user',
  admin: '/portal/admin',
};

export const PORTAL_LOGIN_PATH: Record<PortalKind, string> = {
  user: '/portal/login',
  admin: '/portal/admin/login',
};

export const PORTAL_SESSION_KEYS: Record<PortalKind, string> = {
  user: 'bmkg_user_session',
  admin: 'bmkg_admin_session',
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
  if (
    pathname === PORTAL_BASE.admin ||
    pathname.startsWith(`${PORTAL_BASE.admin}/`)
  ) {
    return 'admin';
  }
  if (
    pathname === PORTAL_BASE.user ||
    pathname.startsWith(`${PORTAL_BASE.user}/`)
  ) {
    return 'user';
  }
  return null;
}

export function roleToPortal(role: Role): PortalKind {
  return role === 'ADMIN' ? 'admin' : 'user';
}

export function readPortalSession(portal: PortalKind): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PORTAL_SESSION_KEYS[portal]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<User>;
    const expectedRole: Role = portal === 'admin' ? 'ADMIN' : 'USER';
    if (
      parsed &&
      typeof parsed.id === 'number' &&
      typeof parsed.nip === 'string' &&
      typeof parsed.name === 'string' &&
      parsed.role === expectedRole
    ) {
      return {
        id: parsed.id,
        nip: parsed.nip,
        name: parsed.name,
        email: parsed.email || '',
        role: parsed.role,
      };
    }
    window.sessionStorage.removeItem(PORTAL_SESSION_KEYS[portal]);
    return null;
  } catch {
    return null;
  }
}

export function writePortalSession(portal: PortalKind, user: User): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PORTAL_SESSION_KEYS[portal], JSON.stringify(user));
  } catch {
    // Ignore storage write errors
  }
}

export function clearPortalSession(portal: PortalKind): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PORTAL_SESSION_KEYS[portal]);
  } catch {
    // Ignore storage remove errors
  }
}

/**
 * Menerjemahkan path internal lama (tanpa prefix portal) menjadi path portal
 * yang sesuai dengan portal aktif, sehingga tombol di Portal Admin tidak pernah
 * melempar ke Portal User (dan sebaliknya).
 */
export function mapToPortalPath(rawPath: string, portal: PortalKind): string {
  if (!rawPath.startsWith('/')) return rawPath;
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
