import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PORTAL_BASE, PortalKind } from '../../context/PortalContext';
import BmkgLogo from '../../components/BmkgLogo';
import ThemeToggle from '../../components/ThemeToggle';

interface PortalLoginProps {
  portal: PortalKind;
}

export const PortalLogin: React.FC<PortalLoginProps> = ({ portal }) => {
  const { getSessionForPortal, loginPortal } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = portal === 'admin';
  const existingSession = getSessionForPortal(portal);

  const [identifier, setIdentifier] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const stateFrom = (location.state as { from?: string } | null)?.from;
  const safeRedirect =
    stateFrom && stateFrom.startsWith(PORTAL_BASE[portal]) ? stateFrom : PORTAL_BASE[portal];

  if (existingSession) {
    return <Navigate to={safeRedirect} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier.trim()) {
      setErrorMessage('Mohon masukkan NIP atau Username terlebih dahulu.');
      return;
    }
    if (!password) {
      setErrorMessage('Mohon masukkan kata sandi akun Anda.');
      return;
    }

    setSubmitting(true);
    try {
      await loginPortal(portal, identifier, password);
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 bg-app-pattern text-slate-900 dark:text-slate-100 flex flex-col justify-between relative antialiased transition-colors duration-200">
      {/* Top-Right Theme Switcher */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20">
        <ThemeToggle />
      </div>

      {/* Centered Login Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[430px] space-y-5">
          <section
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl shadow-slate-900/5 dark:shadow-black/40 p-7 sm:p-8 space-y-6"
            data-purpose={isAdmin ? 'admin-login-card' : 'user-login-card'}
          >
            {/* Header Branding */}
            <header className="text-center space-y-3">
              <div className="flex justify-center">
                <BmkgLogo
                  className="h-14 w-14 sm:h-16 sm:w-16"
                  alt="Logo Badan Meteorologi, Klimatologi, dan Geofisika"
                />
              </div>

              <div className="space-y-1.5">
                {isAdmin && (
                  <div className="flex justify-center">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-slate-100 dark:bg-indigo-500/15 text-slate-700 dark:text-indigo-300 border border-slate-300 dark:border-indigo-500/30">
                      <ShieldCheck className="w-3 h-3" />
                      ADMINISTRATOR
                    </span>
                  </div>
                )}

                <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                  Sistem Pra-Survei Lapangan
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {isAdmin
                    ? 'Portal Verifikasi & Pengelolaan Sistem'
                    : 'Masuk ke Portal Petugas Survei'}
                </p>
              </div>
            </header>

            {/* Validation Error Message */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* NIP / Username */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  NIP / Username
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
                    placeholder="Masukkan NIP atau username kedinasan"
                    className="block w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                </div>
              </div>

              {/* Password */}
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
                    className="block w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 focus:outline-none transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:opacity-60 disabled:cursor-not-allowed ${
                    isAdmin
                      ? 'bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white shadow-md shadow-slate-900/15 dark:shadow-indigo-950/40 focus-visible:ring-slate-900 dark:focus-visible:ring-indigo-500'
                      : 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 dark:shadow-indigo-950/40 focus-visible:ring-indigo-600'
                  }`}
                >
                  <span>
                    {submitting
                      ? 'Memverifikasi...'
                      : isAdmin
                      ? 'Masuk ke Panel Admin'
                      : 'Masuk'}
                  </span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </form>

            {/* Institutional Divider Footer */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center space-y-0.5">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Badan Meteorologi, Klimatologi, dan Geofisika
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">
                Deputi Bidang Instrumentasi, Kalibrasi, Rekayasa &amp; Jaringan Komunikasi
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default PortalLogin;
