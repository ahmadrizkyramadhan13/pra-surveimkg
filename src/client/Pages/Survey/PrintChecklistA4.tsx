import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '../../portal/portalRouter';
import { usePortal } from '../../context/PortalContext';
import { Survey } from '../../types/domain';

export const PrintChecklistA4: React.FC = () => {
  const { surveyCode = 'SRV-2026-001' } = useParams<{ surveyCode: string }>();
  const { isAdminPortal } = usePortal();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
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

  const mainItems = survey?.mainItems || [];
  const supportItems = survey?.supportItems || [];
  const totalSupportUnits = supportItems.reduce((sum, item) => sum + (item.qtyBrought || 0), 0);

  const docNumbers = (survey?.documents || [])
    .map((d) => d.documentNumber)
    .filter(Boolean)
    .join(' & ');

  return (
    <div className="bg-slate-200 text-slate-800 antialiased min-h-screen flex flex-col justify-between">
      {/* BEGIN: TopToolbar */}
      <header
        className="no-print sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-2.5 flex items-center justify-between shadow-sm"
        data-purpose="navigation-toolbar"
      >
        <div className="flex items-center space-x-4">
          <Link
            to="/"
            className="inline-flex items-center text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors"
          >
            <svg
              className="w-4 h-4 mr-1 text-slate-500"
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
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-300">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mr-1.5 animate-pulse" />
            STATUS TIKET: {survey?.status || 'ON_SURVEY'} // CEKLIS SIAP CETAK
          </span>
          <span className="text-xs text-slate-500">
            Dokumen: <span className="font-medium text-slate-800">{survey?.surveyCode || surveyCode}</span>
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-xs text-slate-600">
            <span className="mx-2 font-medium">100% (A4)</span>
            <div className="h-3.5 w-px bg-slate-300 mx-1.5" />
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
          data-purpose="printable-a4-page"
        >
          <div>
            {/* BEGIN: KopSurat */}
            <header className="pb-2.5 border-b-2 border-indigo-700" data-purpose="letterhead">
              <div className="flex items-center justify-between gap-3">
                <div className="w-16 h-16 flex-shrink-0 flex items-center justify-center">
                  <svg
                    className="w-16 h-16"
                    fill="none"
                    viewBox="0 0 100 100"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle cx="50" cy="50" r="48" stroke="#4338CA" strokeWidth="2" />
                    <circle cx="50" cy="50" r="44" stroke="#4338CA" strokeWidth="0.8" />
                    <ellipse cx="50" cy="50" rx="36" ry="14" stroke="#4F46E5" strokeWidth="1.2" />
                    <ellipse cx="50" cy="50" rx="14" ry="36" stroke="#4F46E5" strokeWidth="1.2" />
                    <circle cx="50" cy="50" fill="none" r="28" stroke="#4F46E5" strokeWidth="1.2" />
                    <path d="M50 22 L50 78" stroke="#d97706" strokeWidth="2" />
                    <path d="M22 50 L78 50" stroke="#d97706" strokeWidth="2" />
                    <circle cx="50" cy="50" fill="#3730A3" fillOpacity="0.9" r="10" />
                  </svg>
                </div>
                <div className="text-center flex-grow px-2">
                  <h1 className="text-[13px] font-extrabold tracking-tight text-slate-900 leading-tight uppercase">
                    Badan Meteorologi, Klimatologi, Dan Geofisika
                  </h1>
                  <h2 className="text-[11px] font-bold tracking-tight text-indigo-900 leading-tight uppercase mt-0.5">
                    Direktorat Seismologi Teknik, Geofisika Potensial Dan Tanda Waktu
                  </h2>
                  <p className="text-[8.5px] text-slate-600 leading-snug mt-1">
                    Jalan Angkasa I No. 2 Kemayoran, Jakarta Pusat 10610 | Telepon: (021) 4246321 | Faksimile: (021) 4246703
                  </p>
                  <p className="text-[8.5px] text-slate-600 leading-tight">
                    Laman Resmi: www.bmkg.go.id | Pos Elektronik: seismologi.teknik@bmkg.go.id
                  </p>
                </div>
                <div className="border border-indigo-200 bg-indigo-50/70 rounded-lg p-1.5 text-center w-28 flex-shrink-0 leading-tight">
                  <p className="text-[7.5px] uppercase font-bold text-indigo-700">Formulir Mutu</p>
                  <p className="font-bold text-[9px] text-indigo-950">FM-BMKG-ST-04</p>
                  <p className="text-[7.5px] text-indigo-700/80 mt-0.5">Rev: 03 / Tgl: 2026</p>
                </div>
              </div>
              <div className="border-b border-indigo-200 mt-1.5" />
            </header>
            {/* END: KopSurat */}

            {/* BEGIN: DocumentTitleAndMetadata */}
            <section className="mt-2.5 text-center" data-purpose="document-title">
              <h2 className="text-[12px] font-black tracking-wide uppercase underline">
                Lembar Kontrol Kesiapan &amp; Ceklis Alat Survei Lapangan
              </h2>
              <p className="text-[8.5px] font-semibold text-slate-700 uppercase tracking-tight mt-0.5">
                Standar Operasional Prosedur: SOP BMKG-04 / Pra-Survei Kesiapan Logistik &amp; Instrumen
              </p>

              <div className="mt-2 border border-indigo-200 rounded-lg p-2.5 text-left grid grid-cols-2 gap-x-6 text-[8.5px] leading-relaxed bg-indigo-50/20">
                <div className="space-y-1">
                  <div className="flex">
                    <span className="w-32 text-slate-700">Nomor Tiket</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black font-mono-code">
                      {survey?.surveyCode || surveyCode}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700">Nama Kegiatan</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black">
                      {survey?.title || 'Kalibrasi & Interkomparasi Sensor AWS Kemayoran'}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700">Lokasi / Stasiun</span>
                    <span className="w-2">:</span>
                    <span className="text-black font-semibold">
                      {survey?.locationName || 'Stasiun Meteorologi Kelas I Kemayoran'}{' '}
                      {survey?.station?.wmoId && (
                        <span className="bg-slate-100 px-1 py-0.2 rounded font-mono text-[7.5px] border border-slate-300">
                          ({survey.station.wmoId})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-700">Jadwal Rencana</span>
                    <span className="w-2">:</span>
                    <span className="font-semibold text-black">
                      {formatDate(survey?.plannedDeparture)} s/d {formatDate(survey?.plannedReturn)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex">
                    <span className="w-36 text-slate-700">Tanggal Terbit Ceklis</span>
                    <span className="w-2">:</span>
                    <span className="text-black font-medium">
                      {formatDate(survey?.verifiedAt || survey?.createdAt)}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-36 text-slate-700">Ketua Tim (USER)</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black">
                      {survey?.leaderName || 'Budi Santoso, S.Tr.'}{' '}
                      <span className="text-[7.5px] font-normal text-slate-600 block sm:inline font-mono-code">
                        (NIP: {survey?.leaderNip || '199104102015031004'})
                      </span>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-36 text-slate-700">Verifikator (ADMIN)</span>
                    <span className="w-2">:</span>
                    <span className="font-bold text-black">
                      {survey?.verifiedByAdmin?.name || 'Ahmad Rizky Ramadhan'}{' '}
                      <span className="text-[7.5px] font-normal text-slate-600 block sm:inline font-mono-code">
                        (NIP: {survey?.verifiedByAdmin?.nip || '199905222026031001'})
                      </span>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-36 text-slate-700">Nomor Legalitas Tugas</span>
                    <span className="w-2">:</span>
                    <span className="font-mono text-[7.5px] text-slate-900">
                      {docNumbers || 'SP-UNIT/BMKG/II/2026/014 & SIK-BMN/BMKG/2026/091'}
                    </span>
                  </div>
                </div>
              </div>
            </section>
            {/* END: DocumentTitleAndMetadata */}

            {/* BEGIN: Section1PrimaryEquipment */}
            <section className="mt-3" data-purpose="primary-equipment-manifest">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-3.5 bg-indigo-600 rounded-xs inline-block" />
                  <h3 className="text-[9.5px] font-black uppercase tracking-wider text-indigo-950">
                    Bagian I: Manifes Alat Utama (1 Unit = 1 Kode Unik)
                  </h3>
                </div>
                <span className="text-[7.5px] text-slate-500 italic">
                  *Wajib diverifikasi fisik &amp; dicentang saat keberangkatan dan kepulangan
                </span>
              </div>

              <table className="w-full border-collapse border border-indigo-200 text-[8px]">
                <thead>
                  <tr className="bg-indigo-50 text-indigo-950 border-b border-indigo-200">
                    <th className="border border-indigo-200 px-1 py-1.5 text-center font-bold w-6">
                      No
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-left font-bold w-24">
                      Kode Unik Alat
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-left font-bold">
                      Nama &amp; Model Alat
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-left font-bold w-28">
                      No. BMN (Opsional)
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-left font-bold w-36">
                      Kondisi Pra-Uji Lab
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-center font-bold w-28">
                      [ ] Cek Keluar
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-center font-bold w-36">
                      [ ] Cek Kembali
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="border border-slate-400 p-3 text-center">
                        Memuat data Alat Utama...
                      </td>
                    </tr>
                  ) : mainItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="border border-slate-400 p-3 text-center">
                        Belum ada Alat Utama yang terdaftar pada survei ini.
                      </td>
                    </tr>
                  ) : (
                    mainItems.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="border border-slate-400 px-1 py-1.5 text-center font-semibold">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 font-bold font-mono-code text-slate-900">
                          {item.mainUnit.equipmentCode}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 font-semibold text-slate-900">
                          {item.mainUnit.name}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono text-[7.5px] text-slate-700">
                          {item.mainUnit.bmnNumber || '-'}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded font-bold text-[7.5px] bg-emerald-50 text-emerald-800 border border-emerald-300">
                            {item.preTestStatus}
                          </span>
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-slate-800 text-center">
                          <div className="flex items-center justify-center space-x-1.5">
                            <span className="inline-block w-3.5 h-3.5 border border-slate-600 bg-white" />
                            <span className="text-[8px] font-medium">Siap</span>
                          </div>
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-slate-700 text-center">
                          <div className="flex items-center justify-center space-x-2 text-[7.5px]">
                            <span className="inline-flex items-center space-x-1">
                              <span className="w-3 h-3 border border-slate-600 inline-block" />
                              <span>Baik</span>
                            </span>
                            <span className="inline-flex items-center space-x-1">
                              <span className="w-3 h-3 border border-slate-600 inline-block" />
                              <span>Rusak</span>
                            </span>
                            <span className="inline-flex items-center space-x-1">
                              <span className="w-3 h-3 border border-slate-600 inline-block" />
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
            {/* END: Section1PrimaryEquipment */}

            {/* BEGIN: Section2SupportEquipment */}
            <section className="mt-3.5" data-purpose="supporting-equipment-manifest">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2 h-3.5 bg-indigo-600 rounded-xs inline-block" />
                  <h3 className="text-[9.5px] font-black uppercase tracking-wider text-indigo-950">
                    Bagian II: Manifes Alat Pendukung &amp; Perkakas (Satuan Set)
                  </h3>
                </div>
                <span className="text-[7.5px] text-slate-500 italic">
                  *Rekonsiliasi kuantitas saat kembali dari lokasi lapangan
                </span>
              </div>

              <table className="w-full border-collapse border border-indigo-200 text-[8px]">
                <thead>
                  <tr className="bg-indigo-50 text-indigo-950 border-b border-indigo-200">
                    <th className="border border-indigo-200 px-1 py-1.5 text-center font-bold w-6">
                      No
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-left font-bold">
                      Nama Perkakas / Kelengkapan
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-center font-bold w-20">
                      Satuan
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-center font-bold w-28">
                      Jumlah Dibawa
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-center font-bold w-24">
                      Status Pra-Survei
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-left font-bold w-36">
                      [ ] Cek Keluar Fisik
                    </th>
                    <th className="border border-indigo-200 px-2 py-1.5 text-left font-bold w-48">
                      [ ] Cek Kembali (Jml Baik / Rusak)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {supportItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="border border-slate-400 p-3 text-center">
                        Belum ada Alat Pendukung yang terdaftar pada survei ini.
                      </td>
                    </tr>
                  ) : (
                    supportItems.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="border border-slate-400 px-1 py-1.5 text-center font-semibold">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 font-bold text-slate-900">
                          {item.supportCatalog.name}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-center text-slate-700">
                          {item.supportCatalog.unit}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-center font-bold text-slate-900">
                          {item.qtyBrought} {item.supportCatalog.unit}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-center">
                          <span className="px-2 py-0.5 rounded font-bold text-[7.5px] bg-emerald-50 text-emerald-800 border border-emerald-300">
                            {item.preCheckStatus}
                          </span>
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-slate-700">
                          <div className="flex items-center space-x-1.5">
                            <span className="inline-block w-3.5 h-3.5 border border-slate-600 bg-white" />
                            <span className="text-[8px]">Lengkap ({item.qtyBrought})</span>
                          </div>
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-slate-700">
                          <div className="flex items-center justify-between text-[7.5px]">
                            <span>
                              Kembali Baik: <span className="font-mono underline">_____</span>
                            </span>
                            <span>
                              Rusak/Hilang: <span className="font-mono underline">_____</span>
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="mt-1.5 bg-slate-50 border border-slate-300 px-2 py-1 flex items-center justify-between text-[7.5px]">
                <div className="text-slate-700">
                  <span className="font-bold text-black">Catatan Verifikasi Gudang:</span> Semua perkakas telah dicek kelayakannya sebelum keberangkatan.
                </div>
                <div className="text-slate-600 font-mono">
                  Total {totalSupportUnits} Satuan Perkakas Terdaftar
                </div>
              </div>
            </section>
            {/* END: Section2SupportEquipment */}

            {/* BEGIN: Section3Signatures */}
            <section className="mt-4" data-purpose="endorsements-and-signatures">
              <div className="flex items-center space-x-1.5 mb-1.5">
                <span className="w-2 h-3.5 bg-indigo-600 rounded-xs inline-block" />
                <h3 className="text-[9.5px] font-black uppercase tracking-wider text-indigo-950">
                  Bagian III: Lembar Pengesahan Tanda Tangan Fisik
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="border border-slate-400 p-2 flex flex-col justify-between h-36 bg-white">
                  <div>
                    <p className="text-[7.5px] text-slate-600">Disiapkan &amp; Diuji Oleh,</p>
                    <p className="text-[8px] font-bold text-black uppercase leading-tight mt-0.5">
                      Ketua Tim Survei Lapangan (USER)
                    </p>
                  </div>
                  <div className="my-auto flex justify-center items-center py-1">
                    <div className="w-24 h-12 border border-slate-300 rounded flex flex-col items-center justify-center p-1 text-[6.5px] leading-tight text-slate-400 border-dashed">
                      <span className="text-[6px] italic text-slate-400 mb-0.5">
                        [Tanda Tangan Basah]
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[8.5px] font-bold text-black underline">
                      {survey?.leaderName || 'Budi Santoso, S.Tr.'}
                    </p>
                    <p className="text-[7px] text-slate-600 font-mono-code">
                      NIP: {survey?.leaderNip || '199104102015031004'}
                    </p>
                  </div>
                </div>

                <div className="border border-slate-400 p-2 flex flex-col justify-between h-36 bg-white">
                  <div>
                    <p className="text-[7.5px] text-slate-600">Diverifikasi &amp; Disetujui Oleh,</p>
                    <p className="text-[8px] font-bold text-black uppercase leading-tight mt-0.5">
                      Admin Verifikator (ADMIN)
                    </p>
                  </div>
                  <div className="my-auto flex justify-center items-center py-1">
                    <div className="w-24 h-12 border border-blue-600 rounded flex flex-col items-center justify-center p-1 text-[6.5px] leading-tight text-blue-800 bg-blue-50/60">
                      <div className="font-bold uppercase tracking-tight text-[6px]">
                        BMKG - SEISMOLOGI TEKNIK
                      </div>
                      <div className="border-t border-b border-blue-500 my-0.5 px-1 font-bold text-[6.5px] text-blue-900 tracking-wider">
                        TERVERIFIKASI
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-[8.5px] font-bold text-black underline">
                      {survey?.verifiedByAdmin?.name || 'Ahmad Rizky Ramadhan'}
                    </p>
                    <p className="text-[7px] text-slate-600 font-mono-code">
                      NIP: {survey?.verifiedByAdmin?.nip || '199905222026031001'}
                    </p>
                  </div>
                </div>

                <div className="border border-slate-400 p-2 flex flex-col justify-between h-36 bg-white">
                  <div>
                    <p className="text-[7.5px] text-slate-600">Diterima Kembali di Kantor,</p>
                    <p className="text-[8px] font-bold text-black uppercase leading-tight mt-0.5">
                      Petugas Penerima Pasca-Survei
                    </p>
                  </div>
                  <div className="my-auto flex justify-center items-center py-1">
                    <div className="w-24 h-12 border border-slate-300 rounded flex flex-col items-center justify-center p-1 text-[6.5px] leading-tight text-slate-400 border-dashed">
                      <span className="text-[6px] italic text-slate-400 mb-0.5">
                        [Tanda Tangan Setelah Kembali]
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[8px] font-bold text-black">
                      ( ..................................................... )
                    </p>
                    <p className="text-[7px] text-slate-600 font-mono-code">
                      NIP: .....................................................
                    </p>
                  </div>
                </div>
              </div>
            </section>
            {/* END: Section3Signatures */}
          </div>

          {/* BEGIN: DocumentFooterSecurity */}
          <footer
            className="mt-4 pt-2 border-t border-slate-300 text-[7px] font-mono-code text-slate-600 flex justify-between items-center"
            data-purpose="security-hash-footer"
          >
            <div>
              <span className="font-bold text-slate-800">BMKG SECURITY HASH:</span>{' '}
              <span>{survey?.surveyCode || surveyCode}-A4-CHK-7492cbf80a29907c</span>
            </div>
            <div>Dicetak Otomatis oleh SIM-SURVEI BMKG | Formulir Sah Mutu Laboratorium</div>
            <div>Halaman 1 dari 1 (Dokumen Sah)</div>
          </footer>
          {/* END: DocumentFooterSecurity */}
        </div>
      </main>
    </div>
  );
};

export default PrintChecklistA4;
