import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PORTAL_BASE, roleToPortal } from '../../context/PortalContext';
import BmkgLogo from '../../components/BmkgLogo';
import ThemeToggle from '../../components/ThemeToggle';

const WORKFLOW_STEPS = [
  {
    step: '1',
    title: 'Pengajuan & Dokumen',
    desc: 'Tetapkan koordinat lokasi peta, jadwal rencana, personel tim, dan unggah surat izin resmi.',
    icon: FileCheck2,
  },
  {
    step: '2',
    title: 'Uji Kelayakan Alat & Verifikasi Admin',
    desc: 'Catat hasil uji fungsi instrumen utama, stok paket pendukung, dan verifikasi keberangkatan.',
    icon: ShieldCheck,
  },
  {
    step: '3',
    title: 'Ceklis Kembali & Cetak A4',
    desc: 'Rekonsiliasi kondisi fisik peralatan saat kembali ke kantor serta cetak lembar ceklis A4.',
    icon: ClipboardCheck,
  },
];

export const PortalLogin: React.FC = () => {
  const { activeSession, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const stateFrom = (location.state as { from?: string } | null)?.from;

  if (activeSession) {
    const targetBase = PORTAL_BASE[roleToPortal(activeSession.role)];
    const safeRedirect =
      stateFrom && stateFrom.startsWith(targetBase) ? stateFrom : targetBase;
    return <Navigate to={safeRedirect} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier.trim()) {
      setErrorMessage('Mohon masukkan NIP atau email terlebih dahulu.');
      return;
    }
    if (!password) {
      setErrorMessage('Mohon masukkan kata sandi akun Anda.');
      return;
    }

    setSubmitting(true);
    try {
      const { redirectTo } = await login(identifier, password);
      const safeRedirect =
        stateFrom && stateFrom.startsWith(redirectTo) ? stateFrom : redirectTo;
      navigate(safeRedirect, { replace: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal memproses autentikasi. Silakan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center relative antialiased transition-colors duration-200 px-4 py-6">
      {/* Top-Right Theme Switcher */}
      <div className="fixed top-4 right-4 sm:top-5 sm:right-5 z-20">
        <ThemeToggle />
      </div>

      {/* Twin 2-Column Login Card (Fits 1280x720 - 1366x768 without vertical scroll) */}
      <main className="w-full max-w-[960px] mx-auto">
        <section
          className="grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg shadow-slate-900/5 dark:shadow-black/40 overflow-hidden"
          data-purpose="unified-login-card"
        >
          {/* Left Panel: BMKG Identity & 3-Step Pre-Survey Flow */}
          <div className="lg:col-span-6 bg-slate-50/90 dark:bg-slate-900/60 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              {/* Brand Row */}
              <div className="flex items-center gap-3.5">
                <BmkgLogo
                  className="h-12 w-12 shrink-0"
                  alt="Logo Badan Meteorologi, Klimatologi, dan Geofisika"
                />
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-500/30">
                    BMKG Instrumentasi &amp; Telemetri
                  </span>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1 leading-snug">
                    Sistem Pra-Survei Lapangan
                  </h1>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Platform kendali persiapan keberangkatan survei, pengujian kelayakan peralatan BMN,
                verifikasi dokumen resmi, hingga ceklis pengembalian instrumen lapangan.
              </p>

              {/* 3 Compact Workflow Cards */}
              <div className="space-y-2.5">
                {WORKFLOW_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80"
                    >
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-100 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {item.step}. {item.title}
                        </h2>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Institutional Footer */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-0.5">
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Badan Meteorologi, Klimatologi, dan Geofisika
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Deputi Bidang Instrumentasi, Kalibrasi, Rekayasa &amp; Jaringan Komunikasi
              </p>
            </div>
          </div>

          {/* Right Panel: Clean 1-Door Login Form */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center">
            <div className="w-full max-w-sm mx-auto space-y-5">
              <header className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  Masuk ke Portal
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Gunakan NIP atau email kedinasan Anda. Sistem akan mengarahkan ke portal sesuai peran akun.
                </p>
              </header>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-identifier"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    NIP / Email
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                      <UserRound className="w-4 h-4" />
                    </span>
                    <input
                      id="login-identifier"
                      name="identifier"
                      type="text"
                      autoComplete="username"
                      autoFocus
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Masukkan NIP atau email kedinasan"
                      className="block w-full pl-10 pr-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-600 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-600/20 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Masukkan kata sandi"
                      className="block w-full pl-10 pr-10 py-2.5 text-xs rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-600 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-600/20 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 focus:outline-none transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:opacity-60 disabled:cursor-not-allowed bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white shadow-sm focus-visible:ring-indigo-600"
                  >
                    <span>{submitting ? 'Memverifikasi...' : 'Masuk ke Sistem'}</span>
                    {!submitting && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </form>

              <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                Akses portal petugas dan administrator dipisahkan otomatis per tab sesi browser.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default PortalLogin;
