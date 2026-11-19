import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, MapPinned, ShieldCheck, UserRound } from 'lucide-react';
import { PORTAL_BASE, PORTAL_USERS } from '../../context/PortalContext';

export const PortalGateway: React.FC = () => {
  return (
    <div className="min-h-screen bg-app-pattern flex flex-col">
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-10">
        <div className="w-full max-w-5xl space-y-8">
          {/* Branding */}
          <header className="text-center space-y-3">
            <div className="inline-flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#4F46E5] flex items-center justify-center text-white shadow-md shadow-indigo-600/25">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <div className="text-left">
                <p className="font-black text-slate-900 text-base tracking-tight leading-none">
                  BMKG SURVEI
                </p>
                <p className="text-[11px] text-slate-500 font-medium mt-1">
                  Sistem Pra-Survei Lapangan v2.0
                </p>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Pilih Portal Akses Sistem
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed">
              Persiapan keberangkatan survei lapangan BMKG: pengajuan rencana, uji kesiapan alat,
              verifikasi keberangkatan, hingga rekonsiliasi pengembalian peralatan ke kantor.
            </p>
          </header>

          {/* 2 Portal Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Portal User */}
            <article className="bg-white border border-[#ECEEF2] rounded-2xl p-6 shadow-sm flex flex-col gap-5 hover:shadow-md hover:border-indigo-200 transition">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <MapPinned className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold uppercase tracking-wider">
                    User
                  </span>
                  <h2 className="text-base font-bold text-slate-900 mt-1.5 leading-snug">
                    Portal Petugas / Ketua Tim Survei
                  </h2>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed flex-1">
                Pengajuan rencana survei baru, pemetaan titik lokasi alat, pengisian ceklis
                pengembalian peralatan, dan cetak lembar ceklis A4.
              </p>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-[#ECEEF2]">
                <div className="w-9 h-9 rounded-full bg-[#EEF0FF] border border-indigo-200 text-[#4F46E5] flex items-center justify-center shrink-0">
                  <UserRound className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Akun Demo Aktif
                  </p>
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {PORTAL_USERS.user.name}{' '}
                    <span className="font-medium text-slate-500">(Petugas Survei)</span>
                  </p>
                </div>
              </div>
              <Link
                to={PORTAL_BASE.user}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/20 transition active:scale-[0.99]"
              >
                Masuk Portal Survei
                <ArrowRight className="w-4 h-4" />
              </Link>
            </article>

            {/* Portal Admin */}
            <article className="bg-white border border-[#ECEEF2] rounded-2xl p-6 shadow-sm flex flex-col gap-5 hover:shadow-md hover:border-slate-300 transition">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                    Admin
                  </span>
                  <h2 className="text-base font-bold text-slate-900 mt-1.5 leading-snug">
                    Portal Verifikator &amp; Pengelola
                  </h2>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed flex-1">
                Verifikasi &amp; persetujuan pengajuan survei, pemantauan sebaran lapangan,
                konfirmasi rekonsiliasi pengembalian alat, dan pengelolaan katalog master.
              </p>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-[#ECEEF2]">
                <div className="w-9 h-9 rounded-full bg-slate-200 border border-slate-300 text-slate-800 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Akun Demo Aktif
                  </p>
                  <p className="text-xs font-bold text-slate-800 truncate">
                    Ahmad <span className="font-medium text-slate-500">(Administrator)</span>
                  </p>
                </div>
              </div>
              <Link
                to={PORTAL_BASE.admin}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm shadow-md shadow-slate-900/20 transition active:scale-[0.99]"
              >
                Masuk Portal Admin
                <ArrowRight className="w-4 h-4" />
              </Link>
            </article>
          </section>

          <p className="text-center text-[11px] text-slate-400">
            Tip demo: buka Portal Survei dan Portal Admin di dua tab berdampingan — peran setiap tab
            terkunci sesuai alamat portal.
          </p>
        </div>
      </main>
    </div>
  );
};

export default PortalGateway;
