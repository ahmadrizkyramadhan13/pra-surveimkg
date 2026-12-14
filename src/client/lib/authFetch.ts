import { clearPortalSession, getPortalFromPath, PORTAL_LOGIN_PATH, readPortalToken } from '../context/portalSession';

/**
 * Menyisipkan token sesi per-tab (sessionStorage) dan header `X-Portal` pada seluruh
 * request `/api/*`. Portal ditentukan dari path tab aktif, sehingga tab Admin dan tab User
 * selalu memakai identitasnya sendiri. Jika backend membalas 401 (token kedaluwarsa),
 * sesi tab dibersihkan dan pengguna diarahkan ke halaman login portalnya.
 */
export function installAuthFetch(): void {
  if (typeof window === 'undefined' || (window as unknown as { __authFetch?: boolean }).__authFetch) return;
  (window as unknown as { __authFetch?: boolean }).__authFetch = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
    const isApi = url.startsWith('/api/');
    const isLogin = url.startsWith('/api/auth/login');
    const portal = getPortalFromPath(window.location.pathname);

    if (!isApi || isLogin || !portal) {
      return originalFetch(input, init);
    }

    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    const token = readPortalToken(portal);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('X-Portal', portal);

    const response = await originalFetch(input, { ...init, headers });

    if (response.status === 401 && !url.startsWith('/api/auth/')) {
      clearPortalSession(portal);
      window.location.replace(PORTAL_LOGIN_PATH[portal]);
    }
    return response;
  };
}
