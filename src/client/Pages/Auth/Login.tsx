import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Role } from '../../types/domain';

export const Login: React.FC = () => {
  const { loginWithCredentials, switchDemoUser } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState<Role>('USER');
  const [identifier, setIdentifier] = useState<string>('199104102015031004');
  const [password, setPassword] = useState<string>('KalibrasiBmkg2025!');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleRoleToggle = (role: Role) => {
    setSelectedRole(role);
    setErrorMessage(null);
    if (role === 'USER') {
      setIdentifier('199104102015031004');
    } else {
      setIdentifier('199905222026031001');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await loginWithCredentials(identifier, password, selectedRole);
      navigate('/');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (role: Role) => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await switchDemoUser(role);
      navigate('/');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal beralih akun demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-app-pattern min-h-screen flex items-center justify-center p-4 sm:p-6 md:p-10 text-gray-800 antialiased">
      {/* BEGIN: MainContainer */}
      <main
        className="w-full max-w-[1040px] bg-white rounded-[28px] shadow-2xl overflow-hidden flex flex-col lg:flex-row transition-all duration-300 border border-slate-100/60"
        data-purpose="login-modal-wrapper"
      >
        {/* BEGIN: LeftBrandingPanel */}
        <section
          className="lg:w-[48%] left-panel-gradient p-8 md:p-10 lg:p-11 flex flex-col justify-between relative overflow-hidden"
          data-purpose="branding-sidebar"
        >
          <div>
            {/* Logo and Organization Identifier */}
            <div className="flex items-center space-x-3 mb-8" data-purpose="bmkg-badge">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-200">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                  viewBox="0 0 24 24"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-extrabold text-slate-800 text-base tracking-tight">
                    BMKG
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500 text-white tracking-wide">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    PRA-SURVEI
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Badan Meteorologi, Klimatologi, dan Geofisika
                </p>
              </div>
            </div>

            {/* Main Banner Heading */}
            <h1 className="text-2xl md:text-[27px] font-black tracking-tight text-slate-900 leading-[1.25] mb-3">
              Portal Administrasi &amp; Siklus Peralatan Pra-Survei BMKG
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6 max-w-sm">
              Sistem Informasi Pra-Survei, Pengelolaan Logistik, dan Uji Kesiapan Peralatan Lapangan BMKG
            </p>

            {/* Feature Highlight Cards List */}
            <div className="space-y-3" data-purpose="feature-cards-list">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-3.5 hover:bg-white transition-colors duration-150">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0 text-brand-primary">
                  <svg
                    className="w-5 h-5 text-indigo-600"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-[13px] leading-tight">
                    1. Lokasi Peta &amp; Tim Survei
                  </h3>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                    Penentuan titik stasiun/koordinat dan personel pelaksana lapangan.
                  </p>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-3.5 hover:bg-white transition-colors duration-150">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-600">
                  <svg
                    className="w-5 h-5 text-indigo-600"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-[13px] leading-tight">
                    2. Unggah 2 Dokumen Surat
                  </h3>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                    Surat Persetujuan Unit &amp; Izin BMN/Surat Jalan - otomatis terceklis.
                  </p>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-3.5 hover:bg-white transition-colors duration-150">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-600">
                  <svg
                    className="w-5 h-5 text-indigo-600"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-[13px] leading-tight">
                    3. Katalog Bergambar &amp; Uji Alat
                  </h3>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                    Wajib uji 100% lolos untuk Alat Utama &amp; Pendukung sebelum berangkat.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Deputi Info Note */}
          <footer className="mt-8 pt-4 flex items-center space-x-2.5 text-slate-600">
            <svg
              className="w-5 h-5 text-indigo-600 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <path
                d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-[11px] font-medium leading-snug">
              Deputi Bidang Instrumentasi, Kalibrasi, Rekayasa &amp; Jaringan Komunikasi BMKG
            </span>
          </footer>
        </section>
        {/* END: LeftBrandingPanel */}

        {/* BEGIN: RightFormPanel */}
        <section
          className="lg:w-[52%] bg-white p-8 md:p-12 flex flex-col justify-between"
          data-purpose="login-form-area"
        >
          <div className="max-w-[400px] w-full mx-auto">
            {/* Title & Instruction */}
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Masuk ke Akun Anda
              </h2>
              <p className="text-xs text-slate-500 mt-1 font-normal">
                Gunakan kredensial NIP resmi BMKG untuk mengakses sistem.
              </p>
            </div>

            {/* Role Toggle Tabs */}
            <div className="bg-slate-100 p-1 rounded-full flex mb-4" data-purpose="role-selector">
              <button
                type="button"
                aria-pressed={selectedRole === 'USER'}
                onClick={() => handleRoleToggle('USER')}
                className={`w-1/2 py-2 text-xs font-semibold rounded-full transition-all focus:outline-none ${
                  selectedRole === 'USER'
                    ? 'bg-brand-primary text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                USER (Tim Survei / Penguji)
              </button>
              <button
                type="button"
                aria-pressed={selectedRole === 'ADMIN'}
                onClick={() => handleRoleToggle('ADMIN')}
                className={`w-1/2 py-2 text-xs font-semibold rounded-full transition-all focus:outline-none ${
                  selectedRole === 'ADMIN'
                    ? 'bg-brand-primary text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ADMIN (Verifikator)
              </button>
            </div>

            {/* Quick Demo Switcher Buttons */}
            <div className="mb-5 p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                  Quick Demo Switcher (1-Klik Login)
                </span>
                <span className="text-[10px] text-slate-500 font-mono">db_presurvei</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('USER')}
                  disabled={submitting}
                  className="px-2.5 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-left transition shadow-xs"
                >
                  <span className="block text-[10px] font-bold text-indigo-700">USER (Ketua Tim)</span>
                  <span className="block text-xs font-bold text-slate-800 truncate">
                    Budi Santoso, S.Tr.
                  </span>
                  <span className="block text-[10px] font-mono text-slate-400">
                    199104102015031004
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('ADMIN')}
                  disabled={submitting}
                  className="px-2.5 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-left transition shadow-xs"
                >
                  <span className="block text-[10px] font-bold text-indigo-700">ADMIN (Verifikator)</span>
                  <span className="block text-xs font-bold text-slate-800 truncate">
                    Ahmad Rizky Ramadhan
                  </span>
                  <span className="block text-[10px] font-mono text-slate-400">
                    199905222026031001
                  </span>
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {errorMessage}
              </div>
            )}

            {/* Authentication Form */}
            <form
              className="space-y-4"
              data-purpose="credential-form"
              onSubmit={handleSubmit}
            >
              {/* Input Field: NIP / Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5" htmlFor="identifier">
                  NIP / Email Kedinasan
                </label>
                <div className="relative rounded-xl shadow-none">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-600">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan NIP atau Email"
                    className="block w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 border-0 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-brand-primary"
                  />
                </div>
              </div>

              {/* Input Field: Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-800" htmlFor="password">
                    Kata Sandi
                  </label>
                  <span className="text-xs font-semibold text-blue-600">
                    Demo Aktif
                  </span>
                </div>
                <div className="relative rounded-xl shadow-none">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-600">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Kata sandi akun"
                    className="block w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 border-0 rounded-xl text-slate-800 focus:bg-white focus:ring-2 focus:ring-brand-primary"
                  />
                  <button
                    type="button"
                    aria-label="Sembunyikan atau tampilkan sandi"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-700 focus:outline-none"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Remember Me Option */}
              <div className="flex items-center pt-1">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-brand-primary focus:ring-brand-primary border-gray-300 rounded cursor-pointer"
                />
                <label
                  htmlFor="remember-me"
                  className="ml-2 block text-xs text-slate-700 select-none cursor-pointer"
                >
                  Ingat sesi saya di perangkat ini
                </label>
              </div>

              {/* Primary Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold flex items-center justify-center space-x-2 transition duration-150 shadow-md shadow-indigo-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-primary disabled:opacity-60"
                >
                  <span>{submitting ? 'Memproses...' : 'Masuk ke Sistem'}</span>
                  <svg
                    className="w-4 h-4 ml-1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </form>
          </div>

          {/* Telemetry Server Status Footer */}
          <div className="mt-8 text-center" data-purpose="server-status-footer">
            <p className="inline-flex items-center text-[11px] text-slate-500 font-medium space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1" />
              <span>v2.0</span>
              <span>•</span>
              <span>Terhubung ke Node Server Telemetri Pusat Kemayoran (db_presurvei)</span>
            </p>
          </div>
        </section>
        {/* END: RightFormPanel */}
      </main>
    </div>
  );
};

export default Login;
