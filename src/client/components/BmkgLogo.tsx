import React from 'react';
import { useTheme } from '../context/ThemeContext';

interface BmkgLogoProps {
  className?: string;
  alt?: string;
  /** Paksa menggunakan logo mode terang (mis. untuk lembar cetak A4 kertas putih) */
  forceLight?: boolean;
}

export const BmkgLogo: React.FC<BmkgLogoProps> = ({
  className = 'w-10 h-10',
  alt = 'Logo Resmi BMKG',
  forceLight = false,
}) => {
  const { isDark } = useTheme();
  const src = forceLight || !isDark ? '/images/logo-bmkg.png' : '/images/logo-bmkg-white.png';

  return (
    <img
      src={src}
      alt={alt}
      className={`object-contain shrink-0 select-none ${className}`}
      draggable={false}
    />
  );
};

export default BmkgLogo;
