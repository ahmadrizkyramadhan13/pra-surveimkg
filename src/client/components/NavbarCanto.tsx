import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardCheck,
  Printer,
  ShieldCheck,
  PackageCheck,
  Menu,
  LogOut,
  Search,
  ExternalLink,
  History,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePortal } from '../context/PortalContext';
import { useSidebar } from '../context/SidebarContext';
import BmkgLogo from './BmkgLogo';
import ThemeToggle from './ThemeToggle';

interface NavbarCantoProps {
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

function getPageMeta(
  pathname: string,
  isAdminPortal: boolean
): { title: string; breadcrumb: string } {
  if (pathname === '/portal/admin' || pathname === '/portal/admin/') {
    return { title: 'Dashboard Admin', breadcrumb: 'Kendali & Verifikasi Admin / Beranda' };
  }
  if (
    pathname === '/portal/user' ||
    pathname === '/portal/user/' ||
    pathname === '/' ||
    pathname === '/dashboard'
  ) {
    return { title: 'Dashboard Survei', breadcrumb: 'Operasional Survei / Beranda' };
  }
  if (pathname.includes('/step1')) {
    return { title: 'Pengajuan Survei — Langkah 1', breadcrumb: 'Operasional Survei / Lokasi & Tim' };
  }
  if (pathname.includes('/step2')) {
    return {
      title: 'Pengajuan Survei — Langkah 2',
      breadcrumb: 'Operasional Survei / Unggah Surat Izin',
    };
  }
  if (pathname.includes('/step3')) {
    return {
      title: 'Pengajuan Survei — Langkah 3',
      breadcrumb: 'Operasional Survei / Uji Kesiapan Alat',
    };
  }
  if (pathname.includes('/step4')) {
    return {
      title: 'Pengajuan Survei — Langkah 4',
      breadcrumb: 'Operasional Survei / Tinjau & Ajukan',
    };
  }
  if (pathname.includes('/revision')) {
    return { title: 'Revisi Pengajuan Survei', breadcrumb: 'Operasional Survei / Perbaikan Tiket' };
  }
  if (pathname.includes('/approved')) {
    return {
      title: 'Persetujuan Keberangkatan',
      breadcrumb: isAdminPortal
        ? 'Kendali & Verifikasi Admin / Status Berangkat'
        : 'Operasional Survei / Siap Berangkat',
    };
  }
  if (pathname.includes('/verification') || pathname.includes('/verify')) {
    return {
      title: 'Verifikasi Pengajuan Survei',
      breadcrumb: 'Kendali & Verifikasi Admin / Verifikasi',
    };
  }
  if (pathname.includes('/return-checklist')) {
    return { title: 'Ceklis Pengembalian Alat', breadcrumb: 'Operasional Survei / Ceklis Kembali' };
  }
  if (pathname.includes('/confirm-return') || pathname.includes('/catalog')) {
    return {
      title: 'Katalog & Rekonsiliasi Alat',
      breadcrumb: 'Kendali & Verifikasi Admin / Katalog & Rekonsiliasi',
    };
  }
  if (pathname.endsWith('/history')) {
    return {
      title: 'Histori Survei',
      breadcrumb: isAdminPortal
        ? 'Kendali & Verifikasi Admin / Histori'
        : 'Operasional Survei / Histori',
    };
  }
  if (pathname.includes('/print-checklist')) {
    return {
      title: 'Cetak Ceklis A4',
      breadcrumb: isAdminPortal
        ? 'Kendali & Verifikasi Admin / Cetak A4'
        : 'Operasional Survei / Cetak A4',
    };
  }
  return { title: 'BMKG Pra-Survei', breadcrumb: 'Sistem Telemetri Lapangan' };
}

export const NavbarCanto: React.FC<NavbarCantoProps> = ({
  searchQuery = '',
  onSearchChange,
}) => {
  const { portal, base, loginPath, isAdminPortal, user } = usePortal();
  const { logoutPortal } = useAuth();
  const { isSidebarOpen, toggleSidebar } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      toggleSidebar();
    } else {
      setMobileOpen((prev) => !prev);
    }
  };

  const handleLogout = () => {
    logoutPortal(portal);
    navigate(loginPath, { replace: true });
  };

  const initials = user.name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const pageMeta = getPageMeta(location.pathname, isAdminPortal);

  const activeSurveyCodeMatch = location.pathname.match(
    /\/(?:surveys|verification|return-checklist|print-checklist)\/([^/]+)/
  );
  const currentSurveyCode = activeSurveyCodeMatch?.[1];
  const postSurveyBaseUrl = (import.meta.env.VITE_POST_SURVEY_URL || '').replace(/\/+$/, '');
  const pascaSurveiUrl =
    currentSurveyCode && currentSurveyCode !== 'create'
      ? `${postSurveyBaseUrl}?surveyCode=${encodeURIComponent(currentSurveyCode)}`
      : postSurveyBaseUrl || '#';

  const normalizedPath = location.pathname.replace(/\/+$/, '');

  const primaryNavItems = isAdminPortal
    ? [
        {
          label: 'Dashboard Admin',
          to: '/portal/admin',
          icon: LayoutDashboard,
          active: normalizedPath === '/portal/admin',
        },
        {
          label: 'Verifikasi Pengajuan',
          to: '/portal/admin/verification',
          icon: ShieldCheck,
          active:
            location.pathname.includes('/verification') || location.pathname.includes('/verify'),
        },
        {
          label: 'Katalog & Rekonsiliasi',
          to: '/portal/admin/catalog',
          icon: PackageCheck,
          active:
            location.pathname.includes('/catalog') || location.pathname.includes('/confirm-return'),
        },
        {
          label: 'Cetak Ceklis A4',
          to: '/portal/admin/print-checklist',
          icon: Printer,
          active: location.pathname.includes('/print-checklist'),
        },
        {
          label: 'Histori',
          to: '/portal/admin/history',
          icon: History,
          active: location.pathname.endsWith('/history'),
        },
      ]
    : [
        {
          label: 'Dashboard',
          to: '/portal/user',
          icon: LayoutDashboard,
          active: normalizedPath === '/portal/user',
        },
        {
          label: 'Ajukan Survei',
          to: '/portal/user/surveys/create/step1',
          icon: PlusCircle,
          active:
            location.pathname.includes('/step') ||
            location.pathname.includes('/revision') ||
            location.pathname.includes('/surveys/create'),
        },
        {
          label: 'Ceklis Kembali',
          to: '/portal/user/return-checklist',
          icon: ClipboardCheck,
          active: location.pathname.includes('/return-checklist'),
        },
        {
          label: 'Cetak Ceklis A4',
          to: '/portal/user/print-checklist',
          icon: Printer,
          active: location.pathname.includes('/print-checklist'),
        },
        {
          label: 'Histori',
          to: '/portal/user/history',
          icon: History,
          active: location.pathname.endsWith('/history'),
        },
      ];

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 dark:bg-black/65 backdrop-blur-[1px] lg:hidden print:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* A. Left Sidebar Navigation (240px / w-60, clean without duplicate footer profile/switcher) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-200 ease-out print:hidden no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isSidebarOpen ? 'lg:translate-x-0' : 'lg:-translate-x-full'}`}
        data-purpose="left-sidebar-canto"
      >
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Header Sidebar */}
          <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center shrink-0">
            <Link to={base} className="flex items-center gap-2.5 min-w-0">
              <BmkgLogo className="w-8 h-8 shrink-0" alt="Logo BMKG" />
              <div className="min-w-0">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight leading-none block truncate">
                  BMKG Pra-Survei
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block mt-0.5 truncate">
                  {isAdminPortal ? 'Portal Administrator' : 'Portal Petugas Survei'}
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 space-y-5 flex-1" aria-label="Navigasi Utama">
            <div>
              <p className="px-3 mb-2 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {isAdminPortal ? 'Kendali & Verifikasi' : 'Operasional Survei'}
              </p>
              <ul className="space-y-1">
                {primaryNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-colors ${
                          item.active
                            ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200/70 dark:border-indigo-500/30'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 font-medium border border-transparent'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.active
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Single Sistem Terkait Link */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <p className="px-3 mb-2 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Sistem Terkait
              </p>
              <ul className="space-y-1">
                <li>
                  <a
                    href={pascaSurveiUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-indigo-50/70 dark:hover:bg-indigo-500/10 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-800 transition-colors"
                    title="Buka Website Pasca-Survei / Arsip Laporan"
                  >
                    <span className="truncate font-semibold">Sistem Pasca-Survei</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        {/* Quiet System Footer */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80 shrink-0">
          <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-snug">
            BMKG Telemetri · v2.0
          </p>
        </div>
      </aside>

      {/* B. Slim Top Utility Header (h-14) */}
      <header
        className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-5 h-14 flex items-center justify-between gap-3 print:hidden no-print transition-colors"
        data-purpose="slim-top-header-canto"
      >
        {/* Left: Sidebar Toggle + Active Page Title / Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleToggleSidebar}
            className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 w-8 h-8 flex items-center justify-center transition-colors text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
            title={isSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
            aria-label="Toggle sidebar navigasi"
            data-purpose="sidebar-toggle-pill"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-tight truncate">
              {pageMeta.title}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate hidden sm:block">
              {pageMeta.breadcrumb}
            </p>
          </div>
        </div>

        {/* Right: Search, Identity + Avatar, Theme Toggle, Logout (Single Location) */}
        <div className="flex items-center gap-2 shrink-0">
          {onSearchChange && (
            <div className="relative hidden xl:block w-52">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari kode tiket, lokasi"
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-full text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors"
              />
            </div>
          )}

          {/* Active Portal Identity + User Profile */}
          <div
            className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80"
            data-purpose="active-portal-badge"
          >
            <div className="w-6 h-6 rounded-full bg-indigo-600 text-white font-semibold text-[11px] flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="hidden md:flex items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[140px]">
                {user.name}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-500/30 whitespace-nowrap">
                {isAdminPortal ? 'Admin' : 'Petugas'}
              </span>
            </div>
            <span className="md:hidden text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
              {isAdminPortal ? 'Admin' : 'Petugas'}
            </span>
          </div>

          <ThemeToggle />

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800/90 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-500/30 text-xs font-medium transition-colors whitespace-nowrap"
            title="Keluar dari Sesi"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>
    </>
  );
};

export default NavbarCanto;
