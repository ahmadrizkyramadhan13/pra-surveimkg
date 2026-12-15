import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '../../portal/portalRouter';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import StatusBadge from '../../components/StatusBadge';
import {
  MainEquipmentUnit,
  MATRAS_BY_DIVISION,
  SupportEquipmentCatalog,
  Survey,
  SurveyDivision,
  SurveyMatra,
  UnitAvailability,
  UnitCondition,
} from '../../types/domain';

export const ConfirmReturnAndCatalog: React.FC = () => {
  const { surveyCode } = useParams<{ surveyCode: string }>();
  const { user } = useAuth();
  const { isSidebarOpen } = useSidebar();
  const isAdmin = user.role === 'ADMIN';
  const activeSurveyCode = surveyCode || 'SRV-2026-001';

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [mainUnits, setMainUnits] = useState<MainEquipmentUnit[]>([]);
  const [supportCatalogs, setSupportCatalogs] = useState<SupportEquipmentCatalog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  const [returnAdminNotes, setReturnAdminNotes] = useState<string>(
    'Fisik instrumen telah diterima di gudang instrumentasi Kemayoran. Unit yang terkendala langsung diserahkan ke teknisi internal kalibrasi untuk perbaikan. Stok perkakas dihitung ulang dan cocok.'
  );

  // Catalog Tabs & Modals
  const [activeCatalogTab, setActiveCatalogTab] = useState<'utama' | 'pendukung'>('utama');
  const [showAddMainModal, setShowAddMainModal] = useState<boolean>(false);
  const [showAddSupportModal, setShowAddSupportModal] = useState<boolean>(false);
  const [editingMainUnit, setEditingMainUnit] = useState<MainEquipmentUnit | null>(null);
  const [editingSupportCat, setEditingSupportCat] = useState<SupportEquipmentCatalog | null>(null);

  // Add/Edit Main Equipment Form State
  const [mainCode, setMainCode] = useState<string>('');
  const [mainName, setMainName] = useState<string>('');
  const [mainCategory, setMainCategory] = useState<string>('Sensor Utama');
  const [mainDivision, setMainDivision] = useState<SurveyDivision>('METEOROLOGI');
  const [mainMatra, setMainMatra] = useState<SurveyMatra>('DARAT');
  const [mainBmn, setMainBmn] = useState<string>('');
  const [mainCondition, setMainCondition] = useState<UnitCondition>('BAIK');
  const [mainAvailability, setMainAvailability] = useState<UnitAvailability>('TERSEDIA');
  const [mainPhotoFile, setMainPhotoFile] = useState<File | null>(null);

  // Add/Edit Support Catalog Form State
  const [suppName, setSuppName] = useState<string>('');
  const [suppUnit, setSuppUnit] = useState<string>('Set');
  const [suppTotalStock, setSuppTotalStock] = useState<number>(10);
  const [suppAvailableQty, setSuppAvailableQty] = useState<number>(10);
  const [suppPhotoFile, setSuppPhotoFile] = useState<File | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [surveyRes, catRes] = await Promise.all([
        fetch(`/api/surveys/${activeSurveyCode}`, { credentials: 'include' }),
        fetch('/api/catalog', { credentials: 'include' }),
      ]);
      const surveyData = await surveyRes.json();
      const catData = await catRes.json();

      if (surveyData.survey) {
        setSurvey(surveyData.survey);
        if (surveyData.survey.returnAdminNotes) {
          setReturnAdminNotes(surveyData.survey.returnAdminNotes);
        }
      }
      if (catData.mainUnits) setMainUnits(catData.mainUnits);
      if (catData.supportCatalogs) setSupportCatalogs(catData.supportCatalogs);
    } catch {
      setErrorMsg('Gagal memuat data konfirmasi pengembalian & katalog master.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeSurveyCode]);

  const handleConfirmReturn = async () => {
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`/api/admin/surveys/${activeSurveyCode}/confirm-return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ returnAdminNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mengonfirmasi pengembalian alat.');
      } else {
        setSuccessMsg(
          data.message ||
            'Konfirmasi pengembalian berhasil! Siklus survei ditutup (COMPLETED) dan stok katalog telah diperbarui secara atomik.'
        );
        await loadData();
      }
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat mengeksekusi transaksi konfirmasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnCorrection = async () => {
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`/api/admin/surveys/${activeSurveyCode}/return-correction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ returnAdminNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mengembalikan ceklis ke User.');
      } else {
        setSuccessMsg(
          data.message || 'Ceklis dikembalikan ke User untuk dikoreksi (Status: ON_SURVEY).'
        );
        await loadData();
      }
    } catch {
      setErrorMsg('Gagal menghubungi server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecoverMainUnit = async (code: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await fetch(`/api/admin/catalog/main/${code}/recover`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memulihkan unit alat utama.');
      } else {
        setSuccessMsg(
          data.message || `Unit ${code} berhasil dipulihkan menjadi BAIK & TERSEDIA.`
        );
        await loadData();
      }
    } catch {
      setErrorMsg('Gagal menghubungi server.');
    }
  };

  const openCreateMainModal = () => {
    setEditingMainUnit(null);
    setMainCode('');
    setMainName('');
    setMainCategory('Sensor Utama');
    setMainDivision('METEOROLOGI');
    setMainMatra('DARAT');
    setMainBmn('');
    setMainCondition('BAIK');
    setMainAvailability('TERSEDIA');
    setMainPhotoFile(null);
    setShowAddMainModal(true);
  };

  const openEditMainModal = (u: MainEquipmentUnit) => {
    setEditingMainUnit(u);
    setMainCode(u.equipmentCode);
    setMainName(u.name);
    setMainCategory(u.category);
    setMainDivision(
      (['METEOROLOGI', 'KLIMATOLOGI', 'GEOFISIKA'].includes(u.division)
        ? u.division
        : 'METEOROLOGI') as SurveyDivision
    );
    setMainMatra(
      (['DARAT', 'LAUT', 'UDARA'].includes(u.matra) ? u.matra : 'DARAT') as SurveyMatra
    );
    setMainBmn(u.bmnNumber || '');
    setMainCondition(u.condition);
    setMainAvailability(u.availability);
    setMainPhotoFile(null);
    setShowAddMainModal(true);
  };

  const handleSaveMainUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('equipmentCode', mainCode);
    formData.append('name', mainName);
    formData.append('category', mainCategory);
    formData.append('division', mainDivision);
    formData.append('matra', mainMatra);
    formData.append('bmnNumber', mainBmn);
    formData.append('condition', mainCondition);
    formData.append('availability', mainAvailability);
    if (mainPhotoFile) {
      formData.append('photo', mainPhotoFile);
    }

    const url = editingMainUnit
      ? `/api/admin/catalog/main/${editingMainUnit.id}`
      : '/api/admin/catalog/main';
    const method = editingMainUnit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan Alat Utama.');
      } else {
        setSuccessMsg(
          editingMainUnit
            ? `Alat Utama ${mainCode} berhasil diperbarui.`
            : `Alat Utama ${mainCode} berhasil ditambahkan ke katalog.`
        );
        setShowAddMainModal(false);
        await loadData();
      }
    } catch {
      setErrorMsg('Gagal menyimpan Alat Utama.');
    }
  };

  const openCreateSupportModal = () => {
    setEditingSupportCat(null);
    setSuppName('');
    setSuppUnit('Set');
    setSuppTotalStock(10);
    setSuppAvailableQty(10);
    setSuppPhotoFile(null);
    setShowAddSupportModal(true);
  };

  const openEditSupportModal = (c: SupportEquipmentCatalog) => {
    setEditingSupportCat(c);
    setSuppName(c.name);
    setSuppUnit(c.unit);
    setSuppTotalStock(c.totalStock);
    setSuppAvailableQty(c.availableQty);
    setSuppPhotoFile(null);
    setShowAddSupportModal(true);
  };

  const handleSaveSupportCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('name', suppName);
    formData.append('unit', suppUnit);
    formData.append('totalStock', String(suppTotalStock));
    formData.append('availableQty', String(suppAvailableQty));
    if (suppPhotoFile) {
      formData.append('photo', suppPhotoFile);
    }

    const url = editingSupportCat
      ? `/api/admin/catalog/support/${editingSupportCat.id}`
      : '/api/admin/catalog/support';
    const method = editingSupportCat ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan Alat Pendukung.');
      } else {
        setSuccessMsg(
          editingSupportCat
            ? `Kategori Alat Pendukung "${suppName}" berhasil diperbarui.`
            : `Kategori Alat Pendukung "${suppName}" berhasil ditambahkan.`
        );
        setShowAddSupportModal(false);
        await loadData();
      }
    } catch {
      setErrorMsg('Gagal menyimpan Alat Pendukung.');
    }
  };

  const mainSurveyItems = survey?.mainItems || [];
  const supportSurveyItems = survey?.supportItems || [];

  const goodMainItems = mainSurveyItems.filter((m) => (m.returnCondition || 'BAIK') === 'BAIK');
  const damagedMainItems = mainSurveyItems.filter((m) => m.returnCondition === 'RUSAK');
  const lostMainItems = mainSurveyItems.filter((m) => m.returnCondition === 'HILANG');

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased min-h-screen flex flex-col transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-8">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            to="/"
          >
            Beranda Survei
          </Link>
          <span>/</span>
          <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
            {activeSurveyCode}
          </span>
          <span>/</span>
          <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
            Konfirmasi Pengembalian Alat &amp; Manajemen Katalog Master
          </span>
        </nav>

        {/* Page Title & Ticket Header */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 whitespace-nowrap">
                  Rekonsiliasi &amp; Katalog
                </span>
                <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  Konfirmasi Pengembalian Alat &amp; Manajemen Katalog Master
                </h1>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-4xl leading-relaxed">
                Verifikasi laporan kondisi fisik peralatan yang tiba kembali di kantor, pembaruan
                otomatis kuota stok gudang, dan pengelolaan katalog instrumen lapangan.
              </p>
            </div>
            <div className="shrink-0">
              {survey && <StatusBadge status={survey.status} />}
            </div>
          </div>

          {survey && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                    Kode Tiket Survei
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                    {survey.surveyCode}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
                <div className="truncate">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                    Nama Kegiatan
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {survey.title}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
                    Fase Dokumen
                  </div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Rekonsiliasi Pasca-Survei ({survey.status})
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {!isAdmin && (
          <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-900 dark:text-indigo-200 text-xs font-medium flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
              i
            </span>
            <span>
              <strong>Mode Lihat Saja:</strong> Pengelolaan master katalog peralatan dan konfirmasi
              pengembalian hanya dapat dilakukan oleh Administrator.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            {successMsg}
          </div>
        )}

        {/* PANEL ATAS (BAGIAN 1): Konfirmasi Ceklis Pengembalian Fisik */}
        {survey && (
          <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold">
                  1
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Bagian 1: Verifikasi Laporan Pengembalian Alat &amp; Penutupan Siklus Survei
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Admin tidak perlu menguji ulang alat; cukup verifikasi laporan pengembalian dari
                    petugas lapangan (khususnya status aset ber-BMN: BAIK / RUSAK / HILANG) lalu
                    konfirmasi selesai.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-medium text-slate-500 dark:text-slate-300 shrink-0">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Tahap: Verifikasi Laporan Pengembalian
              </span>
            </div>

            {/* Header Card: Info Penyerahan & Realisasi Jadwal */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80">
              <div className="space-y-1">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                  Diserahkan Oleh
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {survey.leaderName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ketua Tim Survei (NIP: {survey.leaderNip})
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                  Waktu Tiba di Kantor
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {survey.returnedAt
                    ? new Date(survey.returnedAt).toLocaleString('id-ID')
                    : 'Belum diisi (Menunggu Ceklis User)'}
                </div>
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                  Rencana Awal:{' '}
                  {new Date(survey.plannedReturn).toLocaleDateString('id-ID')}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                  Catatan Jadwal Realisasi Tim
                </div>
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                  {survey.scheduleNotes || 'Tidak ada catatan perubahan jadwal.'}
                </p>
              </div>
            </div>

            {/* Pratinjau Dampak Pembaruan Inventaris */}
            <div className="bg-gradient-to-r from-indigo-50/70 via-blue-50/50 to-indigo-50/70 dark:from-indigo-500/10 dark:via-slate-800/60 dark:to-indigo-500/10 p-4 rounded-xl border border-indigo-200 dark:border-indigo-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-300 font-bold text-xs">
                  <span>Pratinjau Dampak Pembaruan Inventaris</span>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 whitespace-nowrap">
                  Otomatis Saat Konfirmasi
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      Alat Utama BAIK ({goodMainItems.length})
                    </span>
                    <span className="text-[10px] font-mono bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded font-bold">
                      {goodMainItems.length} Unit
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                    {goodMainItems.map((m) => m.mainUnit.equipmentCode).join(', ') || '—'}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Pulih ke{' '}
                    <code className="text-emerald-700 dark:text-emerald-400 font-semibold font-mono">
                      BAIK / TERSEDIA
                    </code>
                    .
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-700 dark:text-rose-400">
                      Alat Utama RUSAK ({damagedMainItems.length})
                    </span>
                    <span className="text-[10px] font-mono bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 px-1.5 py-0.5 rounded font-bold">
                      {damagedMainItems.length} Unit
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                    {damagedMainItems.map((m) => m.mainUnit.equipmentCode).join(', ') || 'Tidak ada'}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Dikunci ke{' '}
                    <code className="text-rose-700 dark:text-rose-400 font-semibold font-mono">
                      RUSAK / DALAM_PERBAIKAN
                    </code>
                    .
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Alat Utama HILANG ({lostMainItems.length})
                    </span>
                    <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-bold">
                      {lostMainItems.length} Unit
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                    {lostMainItems.map((m) => m.mainUnit.equipmentCode).join(', ') || 'Tidak ada'}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Dikunci ke{' '}
                    <code className="text-slate-800 dark:text-slate-200 font-semibold font-mono">
                      HILANG / HILANG
                    </code>{' '}
                    (tidak bisa dipinjam).
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      Rekonsiliasi Paket Set
                    </span>
                    <span className="text-[10px] font-mono bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 px-1.5 py-0.5 rounded font-bold">
                      {supportSurveyItems.length} Paket
                    </span>
                  </div>
                  <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 leading-snug">
                    {supportSurveyItems.map((s) => {
                      const good = s.qtyReturnedGood ?? s.qtyBrought;
                      const lost = s.qtyDamagedOrLost ?? 0;
                      return (
                        <li key={s.id}>
                          • <strong className="text-slate-700 dark:text-slate-200">{s.supportCatalog.name}:</strong> +{good} Set
                          {lost > 0 ? `, stok -${lost} Set` : ''}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>

            {/* Tabel Verifikasi Laporan Pengembalian */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tabel Verifikasi Laporan Pengembalian
                </h3>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  {mainSurveyItems.length + supportSurveyItems.length} Komponen Terdata dalam Tiket{' '}
                  {survey.surveyCode}
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold text-[11px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Item, Kode &amp; Nomor BMN</th>
                      <th className="py-3 px-4">Laporan Kondisi Lapangan</th>
                      <th className="py-3 px-4">Status Verifikasi BMN Admin</th>
                      <th className="py-3 px-4">Dampak Katalog Master</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 font-normal">
                    {mainSurveyItems.map((m) => {
                      const isDamaged = m.returnCondition === 'RUSAK';
                      const isLost = m.returnCondition === 'HILANG';
                      const isIssue = isDamaged || isLost;
                      return (
                        <tr
                          key={m.id}
                          className={
                            isIssue
                              ? 'hover:bg-rose-50/30 dark:hover:bg-rose-500/15 transition-colors bg-rose-50/15 dark:bg-rose-500/10'
                              : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors'
                          }
                        >
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-mono font-bold ${
                                  isIssue
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-indigo-600 dark:text-indigo-400'
                                }`}
                              >
                                {m.mainUnit.equipmentCode}
                              </span>
                              {m.mainUnit.bmnNumber && (
                                <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 font-mono text-[10px] font-bold text-indigo-800 dark:text-indigo-300">
                                  BMN: {m.mainUnit.bmnNumber}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-800 dark:text-slate-200 mt-0.5">
                              {m.mainUnit.name}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {isLost ? (
                              <>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-slate-800 dark:bg-slate-700 text-white">
                                  HILANG
                                </span>
                                {m.returnNotes && (
                                  <div className="text-[10px] text-rose-700 dark:text-rose-300 mt-0.5">
                                    &ldquo;{m.returnNotes}&rdquo;
                                  </div>
                                )}
                              </>
                            ) : isDamaged ? (
                              <>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300">
                                  RUSAK
                                </span>
                                {m.returnNotes && (
                                  <div className="text-[10px] text-rose-700 dark:text-rose-300 mt-0.5">
                                    &ldquo;{m.returnNotes}&rdquo;
                                  </div>
                                )}
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                BAIK
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {isLost ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
                                Dilaporkan Hilang (Dikunci)
                              </span>
                            ) : isDamaged ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                                Dilaporkan Rusak (Dikunci)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                                ✓ Sesuai Laporan: Baik
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {isLost ? (
                              <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200 font-semibold">
                                Dikunci ke HILANG (Tidak dapat dipinjam)
                              </span>
                            ) : isDamaged ? (
                              <span className="font-mono text-[11px] text-rose-700 dark:text-rose-400 font-semibold">
                                Dikunci ke DALAM_PERBAIKAN (Tidak dapat dipinjam)
                              </span>
                            ) : (
                              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                                Pulih ke TERSEDIA
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    {supportSurveyItems.map((s) => {
                      const good = s.qtyReturnedGood ?? s.qtyBrought;
                      const lost = s.qtyDamagedOrLost ?? 0;
                      return (
                        <tr
                          key={s.id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {s.supportCatalog.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Dibawa: {s.qtyBrought} {s.supportCatalog.unit}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                              {good} Baik, {lost} Rusak/Hilang
                            </div>
                            {s.returnNotes && (
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                ({s.returnNotes})
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                              ✓ Sesuai Laporan Tim ({good} + {lost} = {s.qtyBrought})
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
                              availableQty +{good}
                              {lost > 0 ? `, totalStock -${lost}` : ''}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Input Catatan Admin */}
            <div className="space-y-1.5">
              <label
                className="block text-xs font-bold text-slate-900 dark:text-slate-100"
                htmlFor="returnAdminNotes"
              >
                Catatan Pemeriksaan Admin
              </label>
              <textarea
                id="returnAdminNotes"
                rows={3}
                value={returnAdminNotes}
                onChange={(e) => setReturnAdminNotes(e.target.value)}
                className="w-full text-xs bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all leading-relaxed"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                <span>
                  Catatan ini disimpan permanen pada berkas audit logistik {survey.surveyCode}.
                </span>
                <span>{returnAdminNotes.length} karakter</span>
              </div>
            </div>

            {/* Dua Tombol Keputusan Admin + Tautan Pasca-Survei */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              {(survey.status === 'RETURN_CHECKED' || survey.status === 'COMPLETED') && (
                <a
                  href={`http://localhost:3002?surveyCode=${encodeURIComponent(survey.surveyCode)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-semibold text-xs transition-colors"
                >
                  <span>Buka Arsip / Laporan Pasca-Survei →</span>
                </a>
              )}

              <button
                type="button"
                disabled={submitting || !isAdmin || survey.status === 'COMPLETED'}
                onClick={handleReturnCorrection}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 font-semibold text-xs transition-colors disabled:opacity-50"
              >
                <span>Kembalikan ke Tim untuk Koreksi</span>
              </button>

              <button
                type="button"
                disabled={submitting || !isAdmin || survey.status === 'COMPLETED'}
                onClick={handleConfirmReturn}
                className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-white font-semibold text-xs transition-all shadow-xs ${
                  survey.status === 'COMPLETED'
                    ? 'bg-emerald-600 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50'
                }`}
              >
                <span>
                  {survey.status === 'COMPLETED'
                    ? '✓ Siklus Survei Selesai'
                    : submitting
                    ? 'Memproses Konfirmasi...'
                    : '✓ Konfirmasi Pengembalian & Tutup Siklus Survei'}
                </span>
              </button>
            </div>
          </section>
        )}

        {/* PANEL BAWAH (BAGIAN 2): Admin Catalog Master Control */}
        <section
          id="panel-master-katalog"
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold">
                2
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Bagian 2: Katalog Master Peralatan &amp; Kontrol Stok Gudang
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pembaruan data inventaris pusat, unggah foto alat, nomor BMN opsional, dan pemeliharaan kuota stok
                </p>
              </div>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={
                    activeCatalogTab === 'utama' ? openCreateMainModal : openCreateSupportModal
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
                >
                  <span>
                    {activeCatalogTab === 'utama'
                      ? '+ Tambah Alat Utama Baru'
                      : '+ Tambah Paket Alat Pendukung'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Navigation Tabs for Catalog */}
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800 gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveCatalogTab('utama')}
              className={`px-4 py-2.5 text-xs border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
                activeCatalogTab === 'utama'
                  ? 'font-bold border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                  : 'font-semibold border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>
                Katalog Alat Utama (1 Unit = 1 Kode Unik) - {mainUnits.length} Unit Terdaftar
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveCatalogTab('pendukung')}
              className={`px-4 py-2.5 text-xs border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
                activeCatalogTab === 'pendukung'
                  ? 'font-bold border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                  : 'font-semibold border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>
                Katalog Alat Pendukung (Per Kuantitas Unit) - {supportCatalogs.length} Kategori Terdaftar
              </span>
            </button>
          </div>

          {/* TAB 1: Alat Utama */}
          {activeCatalogTab === 'utama' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Menampilkan {mainUnits.length} instrumen utama yang teregistrasi dalam sistem kalibrasi pusat.
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  BMN bersifat Opsional (Nullable)
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold text-[11px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4 w-16">Foto Alat</th>
                      <th className="py-3 px-4">Kode Unik Alat</th>
                      <th className="py-3 px-4">Nama Perangkat</th>
                      <th className="py-3 px-4">Divisi &amp; Matra</th>
                      <th className="py-3 px-4">No. BMN (Opsional)</th>
                      <th className="py-3 px-4">Kondisi Fisik</th>
                      <th className="py-3 px-4">Status Ketersediaan</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 font-normal">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="py-6 text-center text-slate-500 dark:text-slate-400"
                        >
                          Memuat katalog...
                        </td>
                      </tr>
                    ) : (
                      mainUnits.map((unit) => {
                        const isLocked =
                          unit.condition === 'RUSAK' ||
                          unit.condition === 'HILANG' ||
                          unit.availability === 'DALAM_PERBAIKAN' ||
                          unit.availability === 'HILANG';
                        return (
                          <tr
                            key={unit.id}
                            className={
                              isLocked
                                ? 'hover:bg-rose-50/20 dark:hover:bg-rose-500/15 transition-colors bg-rose-50/10 dark:bg-rose-500/5'
                                : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors'
                            }
                          >
                            <td className="py-3 px-4">
                              <img
                                src={unit.photoUrl}
                                alt={unit.name}
                                className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                              />
                            </td>
                            <td
                              className={`py-3 px-4 font-mono font-bold ${
                                isLocked
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-indigo-600 dark:text-indigo-400'
                              }`}
                            >
                              {unit.equipmentCode}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {unit.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {unit.category}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 mr-1">
                                {unit.division}
                              </span>
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                {unit.matra}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {unit.bmnNumber || '—'}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                                  unit.condition === 'BAIK'
                                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : unit.condition === 'HILANG'
                                    ? 'bg-slate-800 dark:bg-slate-700 text-white font-bold'
                                    : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 font-bold'
                                }`}
                              >
                                {unit.condition}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  unit.availability === 'TERSEDIA'
                                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : unit.availability === 'DIPINJAM'
                                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                                    : unit.availability === 'HILANG'
                                    ? 'bg-slate-800 dark:bg-slate-700 text-white'
                                    : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    unit.availability === 'TERSEDIA'
                                      ? 'bg-emerald-500'
                                      : unit.availability === 'DIPINJAM'
                                      ? 'bg-indigo-500'
                                      : 'bg-rose-500'
                                  }`}
                                />
                                {unit.availability}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {isLocked && (
                                  <button
                                    type="button"
                                    onClick={() => handleRecoverMainUnit(unit.equipmentCode)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
                                  >
                                    Pulihkan ke BAIK
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditMainModal(unit)}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium transition-colors"
                                >
                                  Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: Alat Pendukung */}
          {activeCatalogTab === 'pendukung' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Menampilkan {supportCatalogs.length} kategori toolkit dan peralatan pendukung kalibrasi lapangan.
                </span>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                  Tipe: Batch Inventory Pool (Tanpa Kode Unik per Barang)
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold text-[11px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4 w-16">Foto</th>
                      <th className="py-3 px-4">Kategori Alat Pendukung</th>
                      <th className="py-3 px-4">Total Stok Gudang</th>
                      <th className="py-3 px-4">Tersedia (Ready to Loan)</th>
                      <th className="py-3 px-4">Kondisi &amp; Catatan Logistik</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 font-normal">
                    {supportCatalogs.map((cat) => (
                      <tr
                        key={cat.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <img
                            src={cat.photoUrl}
                            alt={cat.name}
                            className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-slate-100">
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Perkakas &amp; Material Lapangan
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                          {cat.totalStock} {cat.unit}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded">
                            {cat.availableQty} {cat.unit}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            ✓ Siap Pakai ({cat.availableQty}/{cat.totalStock} {cat.unit})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openEditSupportModal(cat)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium transition-colors"
                          >
                            Atur Kuota
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Modal Tambah/Edit Alat Utama */}
        {showAddMainModal && (
          <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {editingMainUnit ? 'Edit Alat Utama' : 'Tambah Alat Utama Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddMainModal(false)}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Tutup ✕
                </button>
              </div>
              <form onSubmit={handleSaveMainUnit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kode Unik Alat *
                  </label>
                  <input
                    type="text"
                    required
                    value={mainCode}
                    onChange={(e) => setMainCode(e.target.value)}
                    placeholder="Contoh: CAL-TH-09"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Perangkat *
                  </label>
                  <input
                    type="text"
                    required
                    value={mainName}
                    onChange={(e) => setMainName(e.target.value)}
                    placeholder="Contoh: Vaisala HMP155 Sensor"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Kategori *
                    </label>
                    <input
                      type="text"
                      required
                      value={mainCategory}
                      onChange={(e) => setMainCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      No. BMN (Opsional)
                    </label>
                    <input
                      type="text"
                      value={mainBmn}
                      onChange={(e) => setMainBmn(e.target.value)}
                      placeholder="Kosongkan jika non-BMN"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Divisi *
                    </label>
                    <select
                      value={mainDivision}
                      onChange={(e) => {
                        const div = e.target.value as SurveyDivision;
                        setMainDivision(div);
                        if (!MATRAS_BY_DIVISION[div].includes(mainMatra)) {
                          setMainMatra('DARAT');
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="METEOROLOGI">METEOROLOGI</option>
                      <option value="KLIMATOLOGI">KLIMATOLOGI</option>
                      <option value="GEOFISIKA">GEOFISIKA</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Matra *
                    </label>
                    <select
                      value={mainMatra}
                      onChange={(e) => setMainMatra(e.target.value as SurveyMatra)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      {MATRAS_BY_DIVISION[mainDivision].map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Kondisi Fisik
                    </label>
                    <select
                      value={mainCondition}
                      onChange={(e) => setMainCondition(e.target.value as UnitCondition)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="BAIK">BAIK</option>
                      <option value="RUSAK">RUSAK</option>
                      <option value="HILANG">HILANG</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Ketersediaan
                    </label>
                    <select
                      value={mainAvailability}
                      onChange={(e) => setMainAvailability(e.target.value as UnitAvailability)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="TERSEDIA">TERSEDIA</option>
                      <option value="DIPINJAM">DIPINJAM</option>
                      <option value="DALAM_PERBAIKAN">DALAM_PERBAIKAN</option>
                      <option value="HILANG">HILANG</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Upload Foto Alat (JPG/PNG)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setMainPhotoFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-700 dark:text-slate-300"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddMainModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                  >
                    Simpan Alat Utama
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Tambah/Edit Alat Pendukung */}
        {showAddSupportModal && (
          <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {editingSupportCat
                    ? 'Atur Kuota Alat Pendukung'
                    : 'Tambah Kategori Alat Pendukung'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddSupportModal(false)}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Tutup ✕
                </button>
              </div>
              <form onSubmit={handleSaveSupportCatalog} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Kategori Alat Pendukung *
                  </label>
                  <input
                    type="text"
                    required
                    value={suppName}
                    onChange={(e) => setSuppName(e.target.value)}
                    placeholder="Contoh: Obeng Presisi Set"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Satuan *
                  </label>
                  <input
                    type="text"
                    required
                    value={suppUnit}
                    onChange={(e) => setSuppUnit(e.target.value)}
                    placeholder="Set"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Total Stok Gudang
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={suppTotalStock}
                      onChange={(e) => setSuppTotalStock(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Stok Tersedia
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={suppTotalStock}
                      required
                      value={suppAvailableQty}
                      onChange={(e) => setSuppAvailableQty(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Upload Foto Alat Pendukung
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setSuppPhotoFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-700 dark:text-slate-300"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddSupportModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                  >
                    Simpan Kuota Pendukung
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ConfirmReturnAndCatalog;
