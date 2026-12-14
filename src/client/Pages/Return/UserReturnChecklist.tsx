import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '../../portal/portalRouter';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import { ReturnCondition, Survey } from '../../types/domain';

interface MainReturnRow {
  id: number;
  mainUnitId: number;
  equipmentCode: string;
  name: string;
  bmnNumber: string | null;
  photoUrl: string;
  returnCondition: ReturnCondition;
  returnNotes: string;
}

interface SupportReturnRow {
  id: number;
  supportCatalogId: number;
  name: string;
  unit: string;
  photoUrl: string;
  qtyBrought: number;
  qtyReturnedGood: number;
  qtyDamagedOrLost: number;
  returnNotes: string;
}

export const UserReturnChecklist: React.FC = () => {
  const { surveyCode = 'SRV-2026-001' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [actualDeparture, setActualDeparture] = useState<string>('2026-03-01');
  const [returnedAt, setReturnedAt] = useState<string>('2026-03-07');
  const [scheduleNotes, setScheduleNotes] = useState<string>(
    'Perpanjangan 2 hari di lapangan karena cuaca hujan deras saat instalasi tiang sensor AWS dan kalibrasi basah.'
  );
  const [mainRows, setMainRows] = useState<MainReturnRow[]>([]);
  const [supportRows, setSupportRows] = useState<SupportReturnRow[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/surveys/${surveyCode}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { survey?: Survey }) => {
        if (data?.survey) {
          const s = data.survey;
          setSurvey(s);
          const depStr = (s.actualDeparture || s.plannedDeparture || '2026-03-01').slice(
            0,
            10
          );
          const retStr = (s.returnedAt || s.plannedReturn || '2026-03-07').slice(0, 10);
          setActualDeparture(depStr);
          setReturnedAt(retStr);
          if (s.scheduleNotes) setScheduleNotes(s.scheduleNotes);

          setMainRows(
            (s.mainItems || []).map((m) => ({
              id: m.id,
              mainUnitId: m.mainUnitId,
              equipmentCode: m.mainUnit.equipmentCode,
              name: m.mainUnit.name,
              bmnNumber: m.mainUnit.bmnNumber ?? null,
              photoUrl: m.mainUnit.photoUrl,
              returnCondition: m.returnCondition || 'BAIK',
              returnNotes:
                m.returnNotes || 'Kondisi fisik utuh, sensor berfungsi normal',
            }))
          );

          setSupportRows(
            (s.supportItems || []).map((sp) => ({
              id: sp.id,
              supportCatalogId: sp.supportCatalogId,
              name: sp.supportCatalog.name,
              unit: sp.supportCatalog.unit,
              photoUrl: sp.supportCatalog.photoUrl,
              qtyBrought: sp.qtyBrought,
              qtyReturnedGood: sp.qtyReturnedGood ?? sp.qtyBrought,
              qtyDamagedOrLost: sp.qtyDamagedOrLost ?? 0,
              returnNotes: sp.returnNotes || 'Lengkap dan bersih',
            }))
          );
        }
      })
      .catch(() => {});
  }, [surveyCode]);

  const mainGoodCount = mainRows.filter((m) => m.returnCondition === 'BAIK').length;
  const mainDamagedCount = mainRows.filter((m) => m.returnCondition === 'RUSAK').length;
  const mainLostCount = mainRows.filter((m) => m.returnCondition === 'HILANG').length;

  const supportGoodSum = supportRows.reduce((acc, s) => acc + s.qtyReturnedGood, 0);
  const supportDamagedSum = supportRows.reduce((acc, s) => acc + s.qtyDamagedOrLost, 0);
  const hasSupportMismatch = supportRows.some(
    (s) => s.qtyReturnedGood + s.qtyDamagedOrLost !== s.qtyBrought
  );

  const handleSubmitReturn = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!actualDeparture || !returnedAt || !scheduleNotes.trim()) {
      setErrorMsg(
        'Tanggal berangkat aktual (actualDeparture), tanggal tiba kembali (returnedAt), dan catatan jadwal (scheduleNotes) wajib diisi.'
      );
      return;
    }

    if (new Date(returnedAt) < new Date(actualDeparture)) {
      setErrorMsg(
        'Tanggal tiba kembali di kantor (returnedAt) tidak boleh lebih awal dari tanggal berangkat aktual (actualDeparture).'
      );
      return;
    }

    for (const m of mainRows) {
      if (
        (m.returnCondition === 'RUSAK' || m.returnCondition === 'HILANG') &&
        !m.returnNotes.trim()
      ) {
        setErrorMsg(
          `Catatan kondisi kembali (returnNotes) wajib diisi untuk Alat Utama ${m.equipmentCode} yang berstatus ${m.returnCondition}.`
        );
        return;
      }
    }

    for (const s of supportRows) {
      if (s.qtyReturnedGood < 0 || s.qtyDamagedOrLost < 0) {
        setErrorMsg(
          `Kuantitas kembali pada ${s.name} tidak boleh bernilai negatif.`
        );
        return;
      }
      if (s.qtyReturnedGood + s.qtyDamagedOrLost !== s.qtyBrought) {
        setErrorMsg(
          `Validasi matematika gagal pada ${s.name}: qtyReturnedGood (${s.qtyReturnedGood}) + qtyDamagedOrLost (${s.qtyDamagedOrLost}) harus sama dengan qtyBrought (${s.qtyBrought}).`
        );
        return;
      }
      if (s.qtyDamagedOrLost > 0 && !s.returnNotes.trim()) {
        setErrorMsg(
          `Catatan pengembalian (returnNotes) wajib diisi untuk ${s.name} karena terdapat ${s.qtyDamagedOrLost} unit rusak atau hilang.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/surveys/${surveyCode}/return-checklist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          actualDeparture,
          returnedAt,
          scheduleNotes: scheduleNotes.trim(),
          mainItems: mainRows.map((m) => ({
            id: m.id,
            mainUnitId: m.mainUnitId,
            equipmentCode: m.equipmentCode,
            returnCondition: m.returnCondition,
            returnNotes: m.returnNotes.trim(),
          })),
          supportItems: supportRows.map((s) => ({
            id: s.id,
            supportCatalogId: s.supportCatalogId,
            name: s.name,
            qtyReturnedGood: s.qtyReturnedGood,
            qtyDamagedOrLost: s.qtyDamagedOrLost,
            returnNotes: s.returnNotes.trim(),
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan ceklis pengembalian alat.');
      }

      if (data.survey) {
        setSurvey(data.survey);
      }
      setSuccessMsg(
        data.message ||
          'Ceklis pengembalian alat berhasil disimpan (status: RETURN_CHECKED).'
      );
      setTimeout(() => {
        navigate('/portal/user');
      }, 900);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan ceklis pengembalian.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '01 Mar 2026';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased text-[13px] transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main
        className="flex-1 max-w-7xl w-full mx-auto px-6 sm:px-8 py-6 space-y-6 pb-20"
        data-purpose="survey-detail-container"
      >
        {/* Header Card & Breadcrumbs */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-xs font-medium">
              <Link
                to="/"
                className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              >
                Beranda Survei
              </Link>
              <span>›</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {surveyCode}
              </span>
              <span>›</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                Ceklis Pengembalian Alat
              </span>
            </nav>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span className="font-bold text-[11px] tracking-wider uppercase text-amber-700 dark:text-amber-300 whitespace-nowrap">
                Ceklis Pengembalian Lapangan
              </span>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  Ceklis Pengembalian &amp; Kondisi Fisik Alat Lapangan
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-xs whitespace-nowrap">
                  {surveyCode}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Lokasi:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {survey?.locationName}
                </strong>{' '}
                • Formulir pencatatan kondisi fisik saat peralatan tiba kembali di kantor oleh Ketua
                Tim Survei.
              </p>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                Ketua Tim Survei
              </span>
            </div>
          </div>
        </section>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {successMsg}
          </div>
        )}

        {/* Section 1: Realisasi Waktu Kepulangan */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-bold font-mono">
                  1
                </span>
                Realisasi Waktu Kepulangan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pencatatan waktu aktual peralatan tiba kembali di kantor BMKG.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold whitespace-nowrap">
              Jadwal Fleksibel
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
            {/* Baseline Read-only Plan */}
            <div className="bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Rencana Jadwal Awal
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                    Arsip Rencana
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {formatDate(survey?.plannedDeparture)} s/d{' '}
                  {formatDate(survey?.plannedReturn)}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
                ✓ Tercatat pada Surat Tugas Awal
              </div>
            </div>

            {/* Actual Times Inputs */}
            <div className="bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                    Waktu Realisasi Lapangan
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Tanggal Berangkat Aktual *
                    </label>
                    <input
                      type="date"
                      value={actualDeparture}
                      onChange={(e) => setActualDeparture(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-medium focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Tiba Kembali di Kantor *
                    </label>
                    <input
                      type="date"
                      value={returnedAt}
                      onChange={(e) => setReturnedAt(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-emerald-50/50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/40 rounded-lg text-emerald-900 dark:text-emerald-200 font-semibold focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 text-[11px] text-slate-500 dark:text-slate-400">
                Waktu saat staf logistik menerima penyerahan barang di kantor.
              </div>
            </div>

            {/* Schedule Notes */}
            <div className="bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Catatan Realisasi Jadwal *
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                    Wajib Diisi
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={scheduleNotes}
                  onChange={(e) => setScheduleNotes(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Tabel Ceklis Kembali Alat Utama */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-bold font-mono">
                  2
                </span>
                Ceklis Pengembalian Alat Utama (Dicek Per Kode Unik Fisik)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Setiap instrumen utama diverifikasi berdasarkan kode fisik unik. Jika Rusak atau
                Hilang, catatan kondisi wajib diisi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold whitespace-nowrap">
                {mainGoodCount} BAIK
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold whitespace-nowrap">
                {mainDamagedCount} RUSAK
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-semibold whitespace-nowrap">
                {mainLostCount} HILANG
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-3 w-16 text-center">Foto</th>
                  <th className="py-3 px-3 w-32">Kode Unik</th>
                  <th className="py-3 px-3">Nama Alat &amp; No. BMN</th>
                  <th className="py-3 px-4 w-64 text-center">Kondisi Saat Kembali</th>
                  <th className="py-3 px-4 min-w-[280px]">Catatan Kondisi Kembali</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {mainRows.map((row, idx) => {
                  const isRusak = row.returnCondition === 'RUSAK';
                  const isHilang = row.returnCondition === 'HILANG';
                  const isIssue = isRusak || isHilang;
                  return (
                    <tr
                      key={row.id}
                      className={
                        isIssue
                          ? 'bg-rose-50/40 dark:bg-rose-500/10 hover:bg-rose-50/60 dark:hover:bg-rose-500/15 transition-colors'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="py-3 px-3 text-center">
                        <div className="w-12 h-12 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0 mx-auto p-1">
                          <img
                            src={row.photoUrl}
                            alt={row.name}
                            className="w-10 h-10 object-contain"
                          />
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-mono font-bold text-xs px-2 py-1 rounded border inline-block ${
                            isIssue
                              ? 'text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-500/20 border-rose-200 dark:border-rose-500/35'
                              : 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 border-indigo-100 dark:border-indigo-500/30'
                          }`}
                        >
                          {row.equipmentCode}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100 text-xs">
                          {row.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                          No. BMN: {row.bmnNumber || '- (Opsional)'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setMainRows((prev) =>
                                prev.map((m, i) =>
                                  i === idx ? { ...m, returnCondition: 'BAIK' } : m
                                )
                              )
                            }
                            className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                              row.returnCondition === 'BAIK'
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-500/15'
                            }`}
                          >
                            BAIK
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMainRows((prev) =>
                                prev.map((m, i) =>
                                  i === idx
                                    ? {
                                        ...m,
                                        returnCondition: 'RUSAK',
                                        returnNotes:
                                          m.returnNotes ===
                                          'Kondisi fisik utuh, sensor berfungsi normal'
                                            ? ''
                                            : m.returnNotes,
                                      }
                                    : m
                                )
                              )
                            }
                            className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                              isRusak
                                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                            }`}
                          >
                            RUSAK
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMainRows((prev) =>
                                prev.map((m, i) =>
                                  i === idx
                                    ? {
                                        ...m,
                                        returnCondition: 'HILANG',
                                        returnNotes:
                                          m.returnNotes ===
                                          'Kondisi fisik utuh, sensor berfungsi normal'
                                            ? ''
                                            : m.returnNotes,
                                      }
                                    : m
                                )
                              )
                            }
                            className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                              isHilang
                                ? 'bg-slate-800 dark:bg-slate-600 text-white border-slate-800 dark:border-slate-500 shadow-2xs'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                          >
                            HILANG
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={row.returnNotes}
                          onChange={(e) =>
                            setMainRows((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, returnNotes: e.target.value } : m
                              )
                            )
                          }
                          placeholder={
                            isHilang
                              ? 'Wajib isi kronologi kehilangan alat...'
                              : isRusak
                              ? 'Wajib isi kronologi / rincian kerusakan alat...'
                              : 'Catatan kondisi kembali...'
                          }
                          className={`w-full text-xs rounded-lg px-3 py-1.5 border bg-white dark:bg-slate-800/90 placeholder:text-slate-400 dark:placeholder:text-slate-500 ${
                            isIssue
                              ? 'border-rose-300 dark:border-rose-500/50 text-rose-900 dark:text-rose-200 font-medium'
                              : 'border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                          }`}
                        />
                        {isIssue && (
                          <p className="text-[10px] text-rose-700 dark:text-rose-300 mt-1">
                            Otomatis mengunci unit <strong>{row.equipmentCode}</strong> di katalog
                            master (<strong>{isHilang ? 'HILANG' : 'RUSAK / DALAM_PERBAIKAN'}</strong>)
                            setelah dikonfirmasi Admin.
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Ceklis Pengembalian Alat Pendukung */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-bold font-mono">
                  3
                </span>
                3. Ceklis Pengembalian Alat Pendukung
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dicek per kuantitas Set. Pastikan seluruh perkakas yang dibawa terdistribusi ke
                kondisi Baik atau Rusak/Hilang.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-3 w-16 text-center">Foto</th>
                  <th className="py-3 px-3">Nama Perkakas</th>
                  <th className="py-3 px-3 text-center w-20">Satuan</th>
                  <th className="py-3 px-3 text-center w-24 bg-slate-100/70 dark:bg-slate-800">
                    Qty Dibawa
                  </th>
                  <th className="py-3 px-3 text-center w-28">Qty Kembali Baik</th>
                  <th className="py-3 px-3 text-center w-32">Qty Rusak / Hilang</th>
                  <th className="py-3 px-4 text-center w-44">Status Validasi</th>
                  <th className="py-3 px-4 min-w-[240px]">Catatan Pengembalian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {supportRows.map((row, idx) => {
                  const sum = row.qtyReturnedGood + row.qtyDamagedOrLost;
                  const isMathMatch = sum === row.qtyBrought;
                  const hasDamage = row.qtyDamagedOrLost > 0;

                  return (
                    <tr
                      key={row.id}
                      className={
                        hasDamage
                          ? 'bg-amber-50/40 dark:bg-amber-500/10 hover:bg-amber-50/60 dark:hover:bg-amber-500/15 transition-colors'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="py-3 px-3 text-center">
                        <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto p-1">
                          <img
                            src={row.photoUrl}
                            alt={row.name}
                            className="w-8 h-8 object-contain"
                          />
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100 text-xs">
                          {row.name}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-slate-600 dark:text-slate-300">
                        {row.unit}
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-700 dark:text-slate-200 bg-slate-50/80 dark:bg-slate-800/60">
                        {row.qtyBrought}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min={0}
                          max={row.qtyBrought}
                          value={row.qtyReturnedGood}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setSupportRows((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, qtyReturnedGood: val } : s
                              )
                            );
                          }}
                          className="w-16 text-center font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/40 rounded-md py-1 text-xs"
                        />
                      </td>
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min={0}
                          max={row.qtyBrought}
                          value={row.qtyDamagedOrLost}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setSupportRows((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, qtyDamagedOrLost: val } : s
                              )
                            );
                          }}
                          className="w-16 text-center font-bold text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-md py-1 text-xs"
                        />
                      </td>
                      <td className="py-3 px-4 text-center">
                        {isMathMatch ? (
                          hasDamage ? (
                            <span className="min-w-[130px] inline-flex justify-center items-center text-center px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/35 font-bold text-[11px] whitespace-nowrap">
                              Selisih Tercatat
                            </span>
                          ) : (
                            <span className="min-w-[130px] inline-flex justify-center items-center text-center px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-bold text-[11px] whitespace-nowrap">
                              Cocok
                            </span>
                          )
                        ) : (
                          <span className="min-w-[130px] inline-flex justify-center items-center text-center px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/35 font-bold text-[11px] whitespace-nowrap">
                            Tidak Cocok
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={row.returnNotes}
                          onChange={(e) =>
                            setSupportRows((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, returnNotes: e.target.value } : s
                              )
                            )
                          }
                          placeholder={
                            hasDamage
                              ? 'Wajib isi alasan kerusakan/kehilangan...'
                              : 'Catatan pengembalian...'
                          }
                          className={`w-full text-xs rounded-lg px-2.5 py-1 border bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 ${
                            hasDamage
                              ? 'border-amber-300 dark:border-amber-500/50'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Summary Grid & Bottom Action Bar */}
        <section className="sticky bottom-4 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xl space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">Alat Utama</span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-500/30 whitespace-nowrap">
                  {mainGoodCount} Baik
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-500/30 whitespace-nowrap">
                  {mainDamagedCount} Rusak
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold border border-slate-300 dark:border-slate-700 whitespace-nowrap">
                  {mainLostCount} Hilang
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Alat Pendukung (Set)
              </span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-500/30 whitespace-nowrap">
                  {supportGoodSum} Set Baik
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-500/30 whitespace-nowrap">
                  {supportDamagedSum} Set Rusak/Hilang
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Status Kelengkapan
              </span>
              <span
                className={`min-w-[130px] inline-flex justify-center items-center px-3 py-0.5 rounded-full font-bold border whitespace-nowrap ${
                  hasSupportMismatch
                    ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                    : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                }`}
              >
                {hasSupportMismatch ? 'Periksa Jumlah Set' : 'Siap Dikirim'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Link
              to="/"
              className="w-full sm:w-auto text-center px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors font-semibold text-xs border border-slate-200 dark:border-slate-700 whitespace-nowrap"
            >
              Kembali ke Dashboard
            </Link>
            <button
              type="button"
              disabled={submitting || hasSupportMismatch}
              onClick={handleSubmitReturn}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-all font-semibold text-xs flex items-center justify-center shadow-sm disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <span>
                {submitting
                  ? 'Menyimpan Ceklis...'
                  : 'Simpan & Kirim Ceklis Pengembalian'}
              </span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default UserReturnChecklist;
