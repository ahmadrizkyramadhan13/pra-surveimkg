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

  const displayShortName = user.name;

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

      {/* A. Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-all duration-300 ease-in-out print:hidden no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isSidebarOpen ? 'lg:translate-x-0' : 'lg:-translate-x-full'}`}
        data-purpose="left-sidebar-canto"
      >
        {/* Top Brand + Navigation Groups */}
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Header Sidebar with Official BMKG Logo */}
          <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <Link to={base} className="flex items-center gap-3 group min-w-0">
              <BmkgLogo className="w-9 h-9" alt="Logo BMKG" />
              <div className="min-w-0">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight leading-none block truncate">
                  BMKG SURVEI
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block mt-0.5 truncate">
                  {isAdminPortal ? 'Portal Administrator v2.0' : 'Portal Petugas Survei v2.0'}
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation Menu */}
          <nav className="p-4 space-y-6 flex-1" aria-label="Navigasi Utama">
            {/* Grup Menu Utama sesuai Portal Aktif */}
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {isAdminPortal ? 'Kendali & Verifikasi Admin' : 'Operasional Survei'}
              </p>
              <ul className="space-y-1">
                {primaryNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors ${
                          item.active
                            ? isAdminPortal
                              ? 'bg-slate-900 dark:bg-indigo-500/20 text-white dark:text-indigo-200 border border-transparent dark:border-indigo-500/30 font-semibold shadow-xs'
                              : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.active
                              ? isAdminPortal
                                ? 'text-emerald-400 dark:text-indigo-300'
                                : 'text-indigo-600 dark:text-indigo-400'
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

            {/* Grup Menu 2: Sistem Terkait */}
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Sistem Terkait
              </p>
              <ul className="space-y-1">
                <li>
                  <a
                    href={pascaSurveiUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-500/10 hover:bg-emerald-100/80 dark:hover:bg-emerald-500/20 border border-emerald-200/70 dark:border-emerald-500/25 transition-colors"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <ExternalLink className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span className="whitespace-nowrap font-semibold">Sistem Pasca-Survei</span>
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        {/* Footer Sidebar: Module Switcher & User Profile Card */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-white dark:bg-slate-900 shrink-0">
          {/* Module Switcher */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80 text-[11px] font-semibold">
            <Link
              to={base}
              className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
              <span className="whitespace-nowrap">Pra-Survei</span>
            </Link>
            <a
              href={pascaSurveiUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-white/70 dark:hover:bg-slate-700/60 transition flex items-center justify-center gap-1 whitespace-nowrap"
              title="Buka Website Pasca-Survei / Arsip Laporan"
            >
              <span className="whitespace-nowrap">Pasca-Survei</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>

          {/* User Profile Card */}
          <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border ${
                  isAdminPortal
                    ? 'bg-slate-900 dark:bg-indigo-500/20 border-slate-700 dark:border-indigo-500/30 text-emerald-400 dark:text-indigo-300'
                    : 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300'
                }`}
              >
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                    {displayShortName}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`px-1.5 py-0.2 text-[9px] font-bold rounded border ${
                      isAdminPortal
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30'
                    }`}
                  >
                    {user.role}
                  </span>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono leading-none truncate">
                    {user.nip}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar dari Sesi"
              aria-label="Keluar dari Sesi"
              className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-lg transition shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* B. Slim Top Utility Header */}
      <header
        className="sticky top-0 z-30 bg-slate-50/85 dark:bg-slate-900/85 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between gap-3 print:hidden no-print transition-colors"
        data-purpose="slim-top-header-canto"
      >
        {/* Left: Hamburger Pill Toggle + Active Page Title / Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleToggleSidebar}
            className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-3 py-1.5 shadow-sm flex items-center justify-center transition text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
            title={isSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
            aria-label="Toggle sidebar navigasi"
            data-purpose="sidebar-toggle-pill"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
              {pageMeta.title}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight truncate hidden sm:block">
              {pageMeta.breadcrumb}
            </p>
          </div>
        </div>

        {/* Right: Search, Theme Toggle, Active Portal Identity Badge, Logout */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {onSearchChange && (
            <div className="relative hidden xl:block w-52">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari kode tiket, stasiun..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-full text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>
          )}

          {/* Theme Switcher */}
          <ThemeToggle />

          {/* Active Portal Identity Badge */}
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-semibold ${
              isAdminPortal
                ? 'bg-slate-900 dark:bg-slate-800 border-slate-800 dark:border-slate-700 text-white dark:text-slate-100 shadow-xs'
                : 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/30 text-indigo-800 dark:text-indigo-200'
            }`}
            data-purpose="active-portal-badge"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isAdminPortal ? 'bg-emerald-400' : 'bg-indigo-600 dark:bg-indigo-400'
              }`}
            />
            <span className="font-bold whitespace-nowrap">
              {isAdminPortal ? 'Portal Administrator' : 'Portal Petugas Survei'}
            </span>
            <span
              className={`hidden md:inline whitespace-nowrap pl-2 border-l truncate max-w-[160px] ${
                isAdminPortal
                  ? 'border-slate-700 text-slate-300 font-medium'
                  : 'border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300 font-medium'
              }`}
            >
              {displayShortName}
            </span>
          </div>

          {/* Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800/90 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-500/30 text-[11px] font-semibold shadow-xs transition whitespace-nowrap"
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
