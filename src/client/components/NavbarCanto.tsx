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
  PanelLeftClose,
  LogOut,
  Search,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSidebar } from '../context/SidebarContext';

interface NavbarCantoProps {
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

function getPageMeta(pathname: string): { title: string; breadcrumb: string } {
  if (pathname === '/' || pathname === '/dashboard') {
    return { title: 'Dashboard Survei', breadcrumb: 'Operasional Survei / Beranda' };
  }
  if (pathname.includes('/step1')) {
    return { title: 'Pengajuan Survei — Langkah 1', breadcrumb: 'Operasional Survei / Lokasi & Tim' };
  }
  if (pathname.includes('/step2')) {
    return { title: 'Pengajuan Survei — Langkah 2', breadcrumb: 'Operasional Survei / Unggah Surat Izin' };
  }
  if (pathname.includes('/step3')) {
    return { title: 'Pengajuan Survei — Langkah 3', breadcrumb: 'Operasional Survei / Uji Kesiapan Alat' };
  }
  if (pathname.includes('/step4')) {
    return { title: 'Pengajuan Survei — Langkah 4', breadcrumb: 'Operasional Survei / Tinjau & Ajukan' };
  }
  if (pathname.includes('/revision')) {
    return { title: 'Revisi Pengajuan Survei', breadcrumb: 'Operasional Survei / Perbaikan Tiket' };
  }
  if (pathname.includes('/approved')) {
    return { title: 'Persetujuan Keberangkatan', breadcrumb: 'Operasional Survei / Siap Berangkat' };
  }
  if (pathname.includes('/verify')) {
    return { title: 'Verifikasi Keberangkatan Admin', breadcrumb: 'Verifikasi & Master Data / Verifikasi' };
  }
  if (pathname.includes('/return-checklist')) {
    return { title: 'Ceklis Pengembalian Alat', breadcrumb: 'Operasional Survei / Ceklis Kembali' };
  }
  if (pathname.includes('/confirm-return') || pathname.includes('/catalog')) {
    return { title: 'Katalog & Rekonsiliasi Alat', breadcrumb: 'Verifikasi & Master Data / Katalog' };
  }
  if (pathname.includes('/print-checklist')) {
    return { title: 'Cetak Ceklis A4', breadcrumb: 'Operasional Survei / Cetak A4' };
  }
  return { title: 'BMKG Pra-Survei', breadcrumb: 'Sistem Telemetri Lapangan' };
}

export const NavbarCanto: React.FC<NavbarCantoProps> = ({
  searchQuery = '',
  onSearchChange,
}) => {
  const { user, switchDemoUser, logoutUser } = useAuth();
  const { isSidebarOpen, setSidebarOpen, toggleSidebar } = useSidebar();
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

  const handleCloseSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setSidebarOpen(false);
    } else {
      setMobileOpen(false);
    }
  };

  const handleQuickSwitch = async (role: 'USER' | 'ADMIN') => {
    await switchDemoUser(role);
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const initials = user.name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const pageMeta = getPageMeta(location.pathname);

  const navGroup1 = [
    {
      label: 'Dashboard',
      to: '/',
      icon: LayoutDashboard,
      active: location.pathname === '/' || location.pathname === '/dashboard',
    },
    {
      label: 'Ajukan Survei',
      to: '/surveys/create/step1',
      icon: PlusCircle,
      active: location.pathname.includes('/step'),
    },
    {
      label: 'Ceklis Kembali',
      to: '/surveys/SRV-2026-001/return-checklist',
      icon: ClipboardCheck,
      active: location.pathname.includes('/return-checklist'),
    },
    {
      label: 'Cetak Ceklis A4',
      to: '/surveys/SRV-2026-001/print-checklist',
      icon: Printer,
      active: location.pathname.includes('/print-checklist'),
    },
  ];

  const activeSurveyCodeMatch = location.pathname.match(/\/surveys\/([^/]+)/);
  const currentSurveyCode = activeSurveyCodeMatch?.[1];
  const pascaSurveiUrl =
    currentSurveyCode && currentSurveyCode !== 'create'
      ? `http://localhost:3002?surveyCode=${encodeURIComponent(currentSurveyCode)}`
      : 'http://localhost:3002';

  const navGroup2 = [
    {
      label: 'Verifikasi Admin',
      to: '/admin/surveys/SRV-2026-002/verify',
      icon: ShieldCheck,
      active: location.pathname.includes('/verify'),
    },
    {
      label: 'Katalog & Rekonsiliasi',
      to: '/admin/catalog',
      icon: PackageCheck,
      active:
        location.pathname.includes('/confirm-return') ||
        location.pathname.includes('/catalog'),
    },
  ];

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden print:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* A. Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#ECEEF2] flex flex-col justify-between transition-all duration-300 ease-in-out print:hidden no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isSidebarOpen ? 'lg:translate-x-0' : 'lg:-translate-x-full'}`}
        data-purpose="left-sidebar-canto"
      >
        {/* Top Brand + Navigation Groups */}
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Header Sidebar */}
          <div className="h-16 px-5 border-b border-[#ECEEF2] flex items-center justify-between shrink-0">
            <Link to="/" className="flex items-center gap-2.5 group min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#4F46E5] flex items-center justify-center text-white shadow-sm shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="font-bold text-slate-900 text-sm tracking-tight leading-none block truncate">
                  BMKG SURVEI
                </span>
                <span className="text-[10px] text-slate-500 font-medium block mt-0.5 truncate">
                  Pra-Survei Lapangan v2.0
                </span>
              </div>
            </Link>
          </div>
          {/* Navigation Menu */}
          <nav className="p-4 space-y-6 flex-1" aria-label="Navigasi Utama">
            {/* Grup Menu 1: Operasional Survei */}
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Operasional Survei
              </p>
              <ul className="space-y-1">
                {navGroup1.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors ${
                          item.active
                            ? 'bg-[#EEF0FF] text-[#4F46E5] font-semibold'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.active ? 'text-[#4F46E5]' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Grup Menu 2: Verifikasi & Master Data */}
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Verifikasi &amp; Master Data
              </p>
              <ul className="space-y-1">
                {navGroup2.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-colors ${
                          item.active
                            ? 'bg-[#EEF0FF] text-[#4F46E5] font-semibold'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            item.active ? 'text-[#4F46E5]' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <a
                    href={pascaSurveiUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100/80 border border-emerald-200/70 transition-colors"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <ExternalLink className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span className="truncate font-semibold">Pasca-Survei / Arsip</span>
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white text-emerald-700 border border-emerald-200">
                      :3002
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        {/* Footer Sidebar: Module Switcher & User Profile Card */}
        <div className="p-4 border-t border-[#ECEEF2] space-y-3 bg-white shrink-0">
          {/* Module Switcher */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-[#ECEEF2] text-[11px] font-semibold">
            <Link
              to="/"
              className="px-2 py-1.5 rounded-lg bg-white text-[#4F46E5] shadow-sm font-bold flex items-center justify-center gap-1.5 truncate"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5] shrink-0" />
              <span className="truncate">Pra-Survei</span>
            </Link>
            <a
              href={pascaSurveiUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-white/70 transition flex items-center justify-center gap-1 truncate"
              title="Buka Website Pasca-Survei / Arsip Laporan"
            >
              <span className="truncate">Pasca-Survei</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>

          {/* User Profile Card */}
          <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-[#ECEEF2]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#EEF0FF] border border-indigo-200 flex items-center justify-center text-[#4F46E5] font-bold text-xs shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-slate-800 leading-tight truncate">
                    {user.name}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="px-1.5 py-0.2 bg-[#EEF0FF] text-[#4F46E5] text-[9px] font-bold rounded border border-indigo-200">
                    {user.role}
                  </span>
                  <p className="text-[10px] text-slate-400 font-mono leading-none truncate">
                    {user.nip}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar Sistem / Halaman Login"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* B. Slim Top Utility Header */}
      <header
        className="sticky top-0 z-30 bg-[#F4F5F7]/80 backdrop-blur border-b border-[#ECEEF2] px-4 sm:px-6 h-16 flex items-center justify-between gap-4 print:hidden no-print"
        data-purpose="slim-top-header-canto"
      >
        {/* Left: Hamburger Pill Toggle + Active Page Title / Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleToggleSidebar}
            className="rounded-full border border-[#ECEEF2] bg-white hover:bg-slate-50 px-3 py-1.5 shadow-sm flex items-center justify-center transition text-slate-600 hover:text-slate-900 shrink-0"
            title={isSidebarOpen ? 'Sembunyikan Sidebar' : 'Tampilkan Sidebar'}
            aria-label="Toggle sidebar navigasi"
            data-purpose="sidebar-toggle-pill"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 leading-tight truncate">
              {pageMeta.title}
            </h2>
            <p className="text-[11px] text-slate-500 leading-tight truncate hidden sm:block">
              {pageMeta.breadcrumb}
            </p>
          </div>
        </div>

        {/* Right: Optional Search, Quick Demo Switcher & Online Sync Badge */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {onSearchChange && (
            <div className="relative hidden md:block w-56">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari kode tiket, stasiun..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#ECEEF2] rounded-full text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#4F46E5] transition"
              />
            </div>
          )}

          {/* Quick Demo Switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-full bg-white border border-[#ECEEF2] text-[11px]"
            data-purpose="quick-demo-switcher"
          >
            <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 hidden sm:inline">
              Demo:
            </span>
            <button
              type="button"
              onClick={() => handleQuickSwitch('USER')}
              className={`px-2.5 py-1 rounded-full font-bold transition ${
                user.role === 'USER'
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Beralih ke USER: Budi Santoso (NIP 199104102015031004)"
            >
              USER (Budi)
            </button>
            <button
              type="button"
              onClick={() => handleQuickSwitch('ADMIN')}
              className={`px-2.5 py-1 rounded-full font-bold transition ${
                user.role === 'ADMIN'
                  ? 'bg-[#4F46E5] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Beralih ke ADMIN: Ahmad Rizky Ramadhan (NIP 199905222026031001)"
            >
              ADMIN (Ahmad)
            </button>
          </div>

          {/* Online Sync Badge */}
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Online Sync</span>
          </div>
        </div>
      </header>
    </>
  );
};

export default NavbarCanto;
