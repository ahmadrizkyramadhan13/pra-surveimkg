import { clearActiveSession, LOGIN_PATH, readActiveSession } from '../context/portalSession';

/**
 * Menyisipkan token sesi per-tab (sessionStorage) dan header `X-Portal` pada seluruh
 * request `/api/*` berdasarkan sesi aktif di `sessionStorage` tab (tidak bergantung pada prefix URL),
 * sehingga tab Admin dan tab User selalu memakai identitasnya sendiri. Jika backend membalas 401
 * (token kedaluwarsa), sesi tab dibersihkan dan pengguna diarahkan ke `/login`.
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

    if (!isApi || isLogin) {
      return originalFetch(input, init);
    }

    const activeSession = readActiveSession();
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    if (activeSession) {
      if (!headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${activeSession.token}`);
      }
      if (!headers.has('X-Portal')) {
        headers.set('X-Portal', activeSession.portal);
      }
    }

    const response = await originalFetch(input, { ...init, headers });

    if (response.status === 401 && !url.startsWith('/api/auth/')) {
      clearActiveSession();
      window.location.replace(LOGIN_PATH);
    }
    return response;
  };
}
