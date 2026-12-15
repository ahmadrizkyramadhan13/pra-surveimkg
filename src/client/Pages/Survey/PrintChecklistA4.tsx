import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '../../portal/portalRouter';
import { usePortal } from '../../context/PortalContext';
import BmkgLogo from '../../components/BmkgLogo';
import ThemeToggle from '../../components/ThemeToggle';
import {
  DOCUMENT_CONFIG,
  parseSurveyMatras,
  Survey,
  SURVEY_STATUS_LABELS,
  isApprovedAwaitingDeparture,
} from '../../types/domain';

export const PrintChecklistA4: React.FC = () => {
  const { surveyCode = '' } = useParams<{ surveyCode: string }>();
  const { isAdminPortal } = usePortal();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!surveyCode) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/surveys/${surveyCode}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { survey?: Survey }) => {
        if (data?.survey) {
          setSurvey(data.survey);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [surveyCode]);

  const formatDate = (iso?: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const ticketCode = survey?.surveyCode || surveyCode || '-';
  const mainItems = survey?.mainItems || [];
  const supportItems = survey?.supportItems || [];
  const teamMembers = survey?.teamMembers || [];
  const documents = survey?.documents || [];
  const surveyMatras = parseSurveyMatras(survey?.matras);
  const totalSupportUnits = supportItems.reduce((sum, item) => sum + (item.qtyBrought || 0), 0);

  const displayStatus = survey
    ? isApprovedAwaitingDeparture(survey.status, survey.plannedDeparture)
      ? 'Disetujui'
      : SURVEY_STATUS_LABELS[survey.status] || survey.status
    : '-';

  const docNumbers = documents
    .filter((d) => d.isUploaded && d.documentNumber)
    .map((d) => d.documentNumber)
    .join(' & ');

  const adminRegion = [survey?.district, survey?.city, survey?.province].filter(Boolean).join(', ');

  return (
    <div className="bg-slate-200 dark:bg-slate-950 text-slate-800 dark:text-slate-100 antialiased min-h-screen flex flex-col justify-between transition-colors">
      {/* BEGIN: TopToolbar */}
      <header
        className="no-print sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-2.5 flex items-center justify-between gap-3 shadow-sm"
        data-purpose="navigation-toolbar"
      >
        <div className="flex items-center space-x-4 flex-wrap gap-y-2">
          <Link
            to="/"
            className="inline-flex items-center text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <svg
              className="w-4 h-4 mr-1 text-slate-500 dark:text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
            {isAdminPortal ? 'Kembali ke Dashboard Admin' : 'Kembali ke Dashboard'}
          </Link>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-indigo-500/15 text-blue-700 dark:text-indigo-300 border border-blue-300 dark:border-indigo-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-indigo-400 mr-1.5" />
            STATUS: {displayStatus}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Kode Tiket:{' '}
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
              {ticketCode}
            </span>
          </span>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <ThemeToggle />
          <div className="flex items-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs text-slate-600 dark:text-slate-300">
            <span className="mx-2 font-medium">100% (A4)</span>
            <div className="h-3.5 w-px bg-slate-300 dark:bg-slate-600 mx-1.5" />
            <span className="font-semibold text-[11px] uppercase">FIT</span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center px-4 py-1.5 border border-transparent shadow-sm text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
          >
            <svg
              className="w-3.5 h-3.5 mr-1.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H9v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
            Cetak Lembar Ceklis (A4)
          </button>
        </div>
      </header>
      {/* END: TopToolbar */}

      {/* BEGIN: MainPrintPreviewCanvas */}
      <main
        className="flex-grow flex justify-center py-6 px-4 overflow-x-auto"
        data-purpose="document-canvas-wrapper"
      >
        <div
          className="a4-sheet bg-white text-black p-8 shadow-2xl relative border border-slate-300 flex flex-col justify-between"
          style={{ backgroundColor: '#ffffff', color: '#000000' }}
          data-purpose="printable-a4-page"
        >
          <div>
            {/* BEGIN: KopSurat */}
            <header className="pb-2.5 border-b-2 border-indigo-800" data-purpose="letterhead">
              <div className="flex items-center justify-between gap-3">
                <div className="w-16 h-16 flex-shrink-0 flex items-center justify-center">
                  <BmkgLogo forceLight className="w-16 h-16" alt="Logo Resmi BMKG" />
                </div>
                <div className="text-center flex-grow px-2">
                  <h1 className="text-[13px] font-extrabold tracking-tight text-slate-900 leading-tight uppercase">
                    Badan Meteorologi, Klimatologi, Dan Geofisika
                  </h1>
                  <h2 className="text-[10.5px] font-bold tracking-tight text-indigo-900 leading-tight uppercase mt-0.5">
                    Sistem Pra-Survei Telemetri &amp; Kesiapan Instrumen Lapangan
                  </h2>
                  <p className="text-[8px] text-slate-600 leading-snug mt-1">
                    Jalan Angkasa I No. 2 Kemayoran, Jakarta Pusat 10610 | Telepon: (021) 4246321 | www.bmkg.go.id
                  </p>
                </div>
                {/* Kode Tiket Menonjol di Kop Dokumen */}
                <div
                  className="border-2 border-indigo-800 bg-indigo-50 rounded-lg px-2.5 py-1.5 text-center min-w-[132px] flex-shrink-0 leading-tight"
                  data-purpose="prominent-ticket-code"
                >
                  <p className="text-[7px] uppercase font-extrabold tracking-wider text-indigo-700">
                    KODE TIKET SURVEI
                  </p>
                  <p className="font-mono-code font-black text-[13px] text-indigo-950 tracking-wide mt-0.5">
                    {ticketCode}
                  </p>
                  <p className="text-[7px] font-bold text-slate-600 mt-0.5">
                    FM-BMKG-ST-04 • {displayStatus}
                  </p>
                </div>
              </div>
              <div className="border-b border-indigo-200 mt-1.5" />
            </header>
            {/* END: KopSurat */}

            {/* BEGIN: DocumentTitleAndMetadata */}
            <section className="mt-2.5 text-center" data-purpose="document-title">
              <h2 className="text-[11.5px] font-black tracking-wide uppercase underline text-slate-900">
                Lembar Kontrol Kesiapan &amp; Ceklis Alat Survei Lapangan
              </h2>

              <div className="mt-2 border border-indigo-200 rounded-lg p-2.5 text-left grid grid-cols-2 gap-x-5 text-[8px] leading-relaxed bg-indigo-50/20">
                <div className="space-y-1">
                  <div className="flex">
                    <span className="w-28 text-slate-700 shrink-0">Kode Tiket</span>
                    <span className="w-2">:</span>
                    <span className="font-black text-indigo-950 font-mono-code">{ticketCode}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-700 shrink-0">Nama Kegiatan</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black">{survey?.title || '-'}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-700 shrink-0">Divisi / Matra</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black">
                      {survey?.division || '-'} ({surveyMatras.join(', ')})
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-700 shrink-0">Wilayah Admin.</span>
                    <span className="w-2">:</span>
                    <span className="text-black font-semibold">
                      {adminRegion || survey?.locationName || '-'}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-700 shrink-0">Rincian Lokasi</span>
                    <span className="w-2">:</span>
                    <span className="text-black">{survey?.locationDetail || '-'}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-700 shrink-0">Koordinat WGS-84</span>
                    <span className="w-2">:</span>
                    <span className="font-mono-code text-black">
                      {survey ? `${survey.latitude}, ${survey.longitude}` : '-'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex">
                    <span className="w-32 text-slate-700 shrink-0">Jadwal Rencana</span>
                    <span className="w-2">:</span>
                    <span className="font-semibold text-black">
                      {formatDate(survey?.plannedDeparture)} s/d {formatDate(survey?.plannedReturn)}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700 shrink-0">Tanggal Terbit</span>
                    <span className="w-2">:</span>
                    <span className="text-black font-medium">
                      {formatDate(survey?.verifiedAt || survey?.createdAt)}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700 shrink-0">Ketua Tim</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black">
                      {survey?.leaderName || '-'}{' '}
                      <span className="text-[7.5px] font-normal text-slate-600 font-mono-code">
                        (NIP: {survey?.leaderNip || '-'})
                      </span>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700 shrink-0">Verifikator Admin</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black">
                      {survey?.verifiedByAdmin?.name || '-'}{' '}
                      <span className="text-[7.5px] font-normal text-slate-600 font-mono-code">
                        (NIP: {survey?.verifiedByAdmin?.nip || '-'})
                      </span>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700 shrink-0">Nomor Surat Izin</span>
                    <span className="w-2">:</span>
                    <span className="font-mono text-[7.5px] text-slate-900">
                      {docNumbers || '-'}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700 shrink-0">Kelengkapan Surat</span>
                    <span className="w-2">:</span>
                    <span className="text-slate-900">
                      {DOCUMENT_CONFIG.map((cfg) => {
                        const d = documents.find((doc) => doc.docType === cfg.docType);
                        const mark = d?.isUploaded ? (d.isVerified ? '✓✓' : '✓') : '–';
                        return `${cfg.number}.${mark}`;
                      }).join(' | ')}
                    </span>
                  </div>
                </div>
              </div>
            </section>
            {/* END: DocumentTitleAndMetadata */}

            {/* BEGIN: TeamRoster */}
            <section className="mt-2.5" data-purpose="team-roster-manifest">
              <div className="flex items-center space-x-1.5 mb-1">
                <span className="w-2 h-3 bg-indigo-600 rounded-xs inline-block" />
                <h3 className="text-[9px] font-black uppercase tracking-wider text-indigo-950">
                  Bagian I: Daftar Personel Tim Survei ({teamMembers.length + 1} Personel)
                </h3>
              </div>
              <table className="w-full border-collapse border border-indigo-200 text-[7.5px]">
                <thead>
                  <tr className="bg-indigo-50 text-indigo-950 border-b border-indigo-200">
                    <th className="border border-indigo-200 px-1.5 py-1 text-center w-6">No</th>
                    <th className="border border-indigo-200 px-2 py-1 text-left">Nama Personel</th>
                    <th className="border border-indigo-200 px-2 py-1 text-left w-32">NIP (Opsional)</th>
                    <th className="border border-indigo-200 px-2 py-1 text-left w-28">Instansi</th>
                    <th className="border border-indigo-200 px-2 py-1 text-left w-32">Peran</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-1.5 py-1 text-center font-semibold">1</td>
                    <td className="border border-slate-300 px-2 py-1 font-bold text-slate-900">
                      {survey?.leaderName || '-'}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 font-mono-code text-slate-700">
                      {survey?.leaderNip || '-'}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-slate-800">BMKG</td>
                    <td className="border border-slate-300 px-2 py-1 font-semibold text-indigo-900">
                      Ketua Tim
                    </td>
                  </tr>
                  {teamMembers.map((m, idx) => (
                    <tr key={m.id ?? `${m.memberName}-${idx}`}>
                      <td className="border border-slate-300 px-1.5 py-1 text-center font-semibold">
                        {idx + 2}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 font-semibold text-slate-900">
                        {m.memberName}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 font-mono-code text-slate-700">
                        {m.memberNip || '-'}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-slate-800">
                        {m.institution || 'BMKG'}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-slate-700">
                        {m.roleInTeam || 'Anggota Tim'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            {/* END: TeamRoster */}

            {/* BEGIN: Section2PrimaryEquipment */}
            <section className="mt-2.5" data-purpose="primary-equipment-manifest">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-3 bg-indigo-600 rounded-xs inline-block" />
                  <h3 className="text-[9px] font-black uppercase tracking-wider text-indigo-950">
                    Bagian II: Manifes Alat Utama (1 Unit = 1 Kode Unik &amp; No. BMN)
                  </h3>
                </div>
                <span className="text-[7px] text-slate-500 italic">
                  *Dicentang saat keberangkatan &amp; kepulangan
                </span>
              </div>

              <table className="w-full border-collapse border border-indigo-200 text-[7.5px]">
                <thead>
                  <tr className="bg-indigo-50 text-indigo-950 border-b border-indigo-200">
                    <th className="border border-indigo-200 px-1 py-1 text-center font-bold w-6">No</th>
                    <th className="border border-indigo-200 px-1.5 py-1 text-left font-bold w-24">
                      Kode &amp; No. BMN
                    </th>
                    <th className="border border-indigo-200 px-1.5 py-1 text-left font-bold">
                      Nama Alat Utama
                    </th>
                    <th className="border border-indigo-200 px-1.5 py-1 text-left font-bold w-44">
                      Rekaman Uji Fungsi (Tgl / Voltase / Ket.)
                    </th>
                    <th className="border border-indigo-200 px-1.5 py-1 text-center font-bold w-16">
                      Status
                    </th>
                    <th className="border border-indigo-200 px-1.5 py-1 text-center font-bold w-32">
                      Cek Kembali
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="border border-slate-400 p-2.5 text-center">
                        Memuat data Alat Utama...
                      </td>
                    </tr>
                  ) : mainItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="border border-slate-400 p-2.5 text-center">
                        Belum ada Alat Utama yang terdaftar pada survei ini.
                      </td>
                    </tr>
                  ) : (
                    mainItems.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="border border-slate-400 px-1 py-1 text-center font-semibold">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1">
                          <div className="font-bold font-mono-code text-slate-900">
                            {item.mainUnit.equipmentCode}
                          </div>
                          <div className="font-mono text-[7px] text-slate-600">
                            BMN: {item.mainUnit.bmnNumber || '-'}
                          </div>
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 font-semibold text-slate-900">
                          {item.mainUnit.name}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-slate-800 leading-snug">
                          <div>
                            <span className="font-semibold">Tgl:</span> {formatDate(item.testedAt)}
                            {item.testVoltage ? ` | ${item.testVoltage}` : ''}
                          </div>
                          {item.preTestNotes && (
                            <div className="text-[7px] text-slate-600">{item.preTestNotes}</div>
                          )}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-center">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded font-bold text-[7px] bg-emerald-50 text-emerald-800 border border-emerald-300">
                            {item.preTestStatus === 'LOLOS' ? 'Lolos' : item.preTestStatus}
                          </span>
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-slate-700 text-center">
                          <div className="flex items-center justify-center space-x-1.5 text-[7px]">
                            <span className="inline-flex items-center space-x-0.5">
                              <span className="w-2.5 h-2.5 border border-slate-600 inline-block" />
                              <span>Baik</span>
                            </span>
                            <span className="inline-flex items-center space-x-0.5">
                              <span className="w-2.5 h-2.5 border border-slate-600 inline-block" />
                              <span>Rusak</span>
                            </span>
                            <span className="inline-flex items-center space-x-0.5">
                              <span className="w-2.5 h-2.5 border border-slate-600 inline-block" />
                              <span>Hilang</span>
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>
            {/* END: Section2PrimaryEquipment */}

            {/* BEGIN: Section3SupportEquipment */}
            <section className="mt-2.5" data-purpose="supporting-equipment-manifest">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-3 bg-indigo-600 rounded-xs inline-block" />
                  <h3 className="text-[9px] font-black uppercase tracking-wider text-indigo-950">
                    Bagian III: Manifes Alat Pendukung (Satuan Set / Paket — Tanpa BMN)
                  </h3>
                </div>
                <span className="text-[7px] text-slate-500 font-mono">
                  Total {totalSupportUnits} Satuan
                </span>
              </div>

              <table className="w-full border-collapse border border-indigo-200 text-[7.5px]">
                <thead>
                  <tr className="bg-indigo-50 text-indigo-950 border-b border-indigo-200">
                    <th className="border border-indigo-200 px-1 py-1 text-center font-bold w-6">No</th>
                    <th className="border border-indigo-200 px-2 py-1 text-left font-bold">
                      Nama Perkakas / Kelengkapan
                    </th>
                    <th className="border border-indigo-200 px-2 py-1 text-center font-bold w-24">
                      Jumlah Dibawa
                    </th>
                    <th className="border border-indigo-200 px-2 py-1 text-left font-bold w-28">
                      Cek Keluar
                    </th>
                    <th className="border border-indigo-200 px-2 py-1 text-left font-bold w-44">
                      Cek Kembali (Baik / Rusak-Hilang)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {supportItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="border border-slate-400 p-2.5 text-center">
                        Tidak ada Alat Pendukung yang terdaftar pada survei ini.
                      </td>
                    </tr>
                  ) : (
                    supportItems.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="border border-slate-400 px-1 py-1 text-center font-semibold">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 font-bold text-slate-900">
                          {item.supportCatalog.name}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-center font-bold text-slate-900">
                          {item.qtyBrought} {item.supportCatalog.unit || 'Set'}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-slate-700">
                          <div className="flex items-center space-x-1.5">
                            <span className="inline-block w-3 h-3 border border-slate-600 bg-white" />
                            <span>Lengkap ({item.qtyBrought})</span>
                          </div>
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-slate-700">
                          <div className="flex items-center justify-between text-[7px]">
                            <span>
                              Baik: <span className="font-mono underline">____</span>
                            </span>
                            <span>
                              Rusak/Hilang: <span className="font-mono underline">____</span>
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>
            {/* END: Section3SupportEquipment */}

            {/* BEGIN: Section4Signatures */}
            <section className="mt-3" data-purpose="endorsements-and-signatures">
              <div className="flex items-center space-x-1.5 mb-1.5">
                <span className="w-2 h-3 bg-indigo-600 rounded-xs inline-block" />
                <h3 className="text-[9px] font-black uppercase tracking-wider text-indigo-950">
                  Bagian IV: Lembar Pengesahan Tanda Tangan Fisik
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="border border-slate-400 p-2 flex flex-col justify-between h-32 bg-white">
                  <div>
                    <p className="text-[7px] text-slate-600">Disiapkan &amp; Diuji Oleh,</p>
                    <p className="text-[7.5px] font-bold text-black uppercase leading-tight mt-0.5">
                      Ketua Tim Survei Lapangan
                    </p>
                  </div>
                  <div className="my-auto flex justify-center items-center py-1">
                    <div className="w-24 h-10 border border-slate-300 rounded flex items-center justify-center text-[6px] italic text-slate-400 border-dashed">
                      [Tanda Tangan Basah]
                    </div>
                  </div>
                  <div>
                    <p className="text-[8px] font-bold text-black underline">
                      {survey?.leaderName || '-'}
                    </p>
                    <p className="text-[7px] text-slate-600 font-mono-code">
                      NIP: {survey?.leaderNip || '-'}
                    </p>
                  </div>
                </div>

                <div className="border border-slate-400 p-2 flex flex-col justify-between h-32 bg-white">
                  <div>
                    <p className="text-[7px] text-slate-600">Diverifikasi &amp; Disetujui Oleh,</p>
                    <p className="text-[7.5px] font-bold text-black uppercase leading-tight mt-0.5">
                      Admin Verifikator
                    </p>
                  </div>
                  <div className="my-auto flex justify-center items-center py-1">
                    {survey?.verifiedByAdmin ? (
                      <div className="w-24 h-10 border border-blue-600 rounded flex flex-col items-center justify-center p-1 text-[6px] leading-tight text-blue-800 bg-blue-50/60">
                        <div className="font-bold uppercase tracking-tight">BMKG PRA-SURVEI</div>
                        <div className="border-t border-b border-blue-500 my-0.5 px-1 font-bold text-blue-900 tracking-wider">
                          TERVERIFIKASI
                        </div>
                      </div>
                    ) : (
                      <div className="w-24 h-10 border border-slate-300 rounded flex items-center justify-center text-[6px] italic text-slate-400 border-dashed">
                        [Menunggu Verifikasi]
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-[8px] font-bold text-black underline">
                      {survey?.verifiedByAdmin?.name || '-'}
                    </p>
                    <p className="text-[7px] text-slate-600 font-mono-code">
                      NIP: {survey?.verifiedByAdmin?.nip || '-'}
                    </p>
                  </div>
                </div>

                <div className="border border-slate-400 p-2 flex flex-col justify-between h-32 bg-white">
                  <div>
                    <p className="text-[7px] text-slate-600">Diterima Kembali di Kantor,</p>
                    <p className="text-[7.5px] font-bold text-black uppercase leading-tight mt-0.5">
                      Petugas Penerima / BMN
                    </p>
                  </div>
                  <div className="my-auto flex justify-center items-center py-1">
                    <div className="w-24 h-10 border border-slate-300 rounded flex items-center justify-center text-[6px] italic text-slate-400 border-dashed">
                      [Tanda Tangan Setelah Kembali]
                    </div>
                  </div>
                  <div>
                    <p className="text-[8px] font-bold text-black">
                      {survey?.returnVerifiedBy?.name || '( ......................................... )'}
                    </p>
                    <p className="text-[7px] text-slate-600 font-mono-code">
                      NIP: {survey?.returnVerifiedBy?.nip || '.........................................'}
                    </p>
                  </div>
                </div>
              </div>
            </section>
            {/* END: Section4Signatures */}
          </div>

          {/* BEGIN: DocumentFooterSecurity */}
          <footer
            className="mt-3 pt-2 border-t border-slate-300 text-[7px] font-mono-code text-slate-600 flex justify-between items-center"
            data-purpose="security-hash-footer"
          >
            <div>
              <span className="font-bold text-slate-800">KODE TIKET:</span>{' '}
              <span>{ticketCode}</span>
            </div>
            <div>Dicetak oleh Sistem Pra-Survei BMKG | Selaras dengan Sistem Pasca-Survei</div>
            <div>Halaman 1 dari 1</div>
          </footer>
          {/* END: DocumentFooterSecurity */}
        </div>
      </main>
    </div>
  );
};

export default PrintChecklistA4;
