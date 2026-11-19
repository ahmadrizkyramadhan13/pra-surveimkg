import React, { forwardRef, useCallback } from 'react';
import {
  Link as RouterLink,
  LinkProps,
  NavigateOptions,
  To,
  useNavigate as useRouterNavigate,
} from 'react-router-dom';
import { mapToPortalPath, usePortal } from '../context/PortalContext';

/**
 * Pengganti `Link` & `useNavigate` yang sadar-portal.
 * Seluruh path absolut lama (mis. `/surveys/X/step3`, `/admin/catalog`, `/`)
 * otomatis diterjemahkan ke prefix portal aktif (`/portal/user/...` atau
 * `/portal/admin/...`) sehingga tidak ada tombol yang salah lempar portal.
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function PortalLink(
  { to, ...rest },
  ref
) {
  const { toPath } = usePortal();
  const mapped: To = typeof to === 'string' ? toPath(to) : to;
  return <RouterLink ref={ref} to={mapped} {...rest} />;
});

export function useNavigate() {
  const navigate = useRouterNavigate();
  const { portal } = usePortal();
  return useCallback(
    (to: To | number, options?: NavigateOptions) => {
      if (typeof to === 'number') {
        navigate(to);
        return;
      }
      navigate(typeof to === 'string' ? mapToPortalPath(to, portal) : to, options);
    },
    [navigate, portal]
  );
}
