import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import LeafletMapPicker from '../../components/LeafletMapPicker';
import { Station, Survey, SurveyTeamMember } from '../../types/domain';

export const Step1LocationTeam: React.FC = () => {
  const { surveyCode: paramSurveyCode } = useParams<{ surveyCode?: string }>();
  const { user } = useAuth();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const isEditMode = Boolean(paramSurveyCode);

  const [surveyCode, setSurveyCode] = useState<string>(paramSurveyCode || 'SRV-2026-005');
  const [title, setTitle] = useState<string>('Kalibrasi & Interkomparasi Sensor AWS Kemayoran');
  const [stations, setStations] = useState<Station[]>([]);
  const [selectedStationCode, setSelectedStationCode] = useState<string>('ST-MET-KMY-01');
  const [locationName, setLocationName] = useState<string>(
    'Stasiun Meteorologi Kelas I Kemayoran'
  );
  const [latitude, setLatitude] = useState<number>(-6.1558);
  const [longitude, setLongitude] = useState<number>(106.8414);
  const [plannedDeparture, setPlannedDeparture] = useState<string>('2026-03-01');
  const [plannedReturn, setPlannedReturn] = useState<string>('2026-03-05');
  const [leaderName, setLeaderName] = useState<string>(user.name || 'Budi Santoso, S.Tr.');
  const [leaderNip, setLeaderNip] = useState<string>(user.nip || '199104102015031004');
  const [teamMembers, setTeamMembers] = useState<SurveyTeamMember[]>([
    {
      memberName: 'Johanes Kevin, S.Tr.Inst',
      memberNip: '199408142019021002',
      roleInTeam: 'Teknisi Uji Alat',
    },
    {
      memberName: 'Rizwan Pratama, A.Md.Inst',
      memberNip: '199601112020121003',
      roleInTeam: 'Anggota Tim',
    },
  ]);

  const [newMemberName, setNewMemberName] = useState<string>('');
  const [newMemberNip, setNewMemberNip] = useState<string>('');
  const [newMemberRole, setNewMemberRole] = useState<string>('Anggota Tim');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/stations', { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { stations?: Station[] }) => {
        if (data.stations) setStations(data.stations);
      })
      .catch(() => {});

    if (isEditMode && paramSurveyCode) {
      fetch(`/api/surveys/${paramSurveyCode}`, { credentials: 'include' })
        .then((res) => res.json())
        .then((data: { survey?: Survey }) => {
          if (data.survey) {
            const s = data.survey;
            setSurveyCode(s.surveyCode);
            setTitle(s.title);
            setSelectedStationCode(s.stationCode || '');
            setLocationName(s.locationName);
            setLatitude(s.latitude);
            setLongitude(s.longitude);
            setPlannedDeparture(s.plannedDeparture.slice(0, 10));
            setPlannedReturn(s.plannedReturn.slice(0, 10));
            setLeaderName(s.leaderName);
            setLeaderNip(s.leaderNip);
            if (s.teamMembers) {
              setTeamMembers(s.teamMembers);
            }
          }
        })
        .catch(() => {});
    } else {
      fetch('/api/surveys/next-code', { credentials: 'include' })
        .then((res) => res.json())
        .then((data: { surveyCode?: string }) => {
          if (data.surveyCode) setSurveyCode(data.surveyCode);
        })
        .catch(() => {});
    }
  }, [isEditMode, paramSurveyCode]);

  const handleStationChange = (code: string) => {
    setSelectedStationCode(code);
    const found = stations.find((st) => st.stationCode === code);
    if (found) {
      setLocationName(found.locationName);
      setLatitude(found.latitude);
      setLongitude(found.longitude);
    }
  };

  const handleCoordinatesChange = (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
  };

  const handleAddMember = () => {
    if (!newMemberName.trim() || !newMemberNip.trim()) {
      setErrorMsg('Nama anggota dan NIP anggota wajib diisi berdampingan.');
      return;
    }
    if (teamMembers.some((m) => m.memberNip.trim() === newMemberNip.trim())) {
      setErrorMsg('NIP anggota tersebut sudah ada di dalam daftar tim.');
      return;
    }
    setErrorMsg(null);
    setTeamMembers((prev) => [
      ...prev,
      {
        memberName: newMemberName.trim(),
        memberNip: newMemberNip.trim(),
        roleInTeam: newMemberRole.trim() || 'Anggota Tim',
      },
    ]);
    setNewMemberName('');
    setNewMemberNip('');
    setNewMemberRole('Anggota Tim');
  };

  const handleRemoveMember = (nip: string) => {
    setTeamMembers((prev) => prev.filter((m) => m.memberNip !== nip));
  };

  const durationDays = (() => {
    const d1 = new Date(plannedDeparture);
    const d2 = new Date(plannedReturn);
    const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff + 1 : 0;
  })();

  const saveStep1 = async (proceedToStep2: boolean) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (new Date(plannedReturn) <= new Date(plannedDeparture)) {
      setErrorMsg(
        'Tanggal rencana kembali (plannedReturn) wajib lebih besar dari tanggal rencana berangkat (plannedDeparture).'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        stationCode: selectedStationCode || null,
        locationName,
        latitude: Number(latitude),
        longitude: Number(longitude),
        plannedDeparture: new Date(`${plannedDeparture}T07:30:00+07:00`).toISOString(),
        plannedReturn: new Date(`${plannedReturn}T17:00:00+07:00`).toISOString(),
        leaderName,
        leaderNip,
        teamMembers,
      };

      const url = isEditMode ? `/api/surveys/${surveyCode}/step1` : '/api/surveys';
      const method = isEditMode ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan Langkah 1.');
      }

      const savedCode = data.survey?.surveyCode || surveyCode;
      setSurveyCode(savedCode);
      setSuccessMsg('Langkah 1 berhasil disimpan sebagai DRAFT.');

      if (proceedToStep2) {
        navigate(`/surveys/${savedCode}/step2`);
      } else if (!isEditMode) {
        navigate(`/surveys/${savedCode}/step1`, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data Langkah 1.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`bg-[#F4F5F7] text-slate-700 min-h-screen flex flex-col text-sm antialiased transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 p-6 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        {/* Breadcrumbs & Header Section */}
        <div className="flex flex-col gap-2">
          <nav className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
            <Link className="hover:text-slate-600" to="/">
              Survei Saya
            </Link>
            <span>&gt;</span>
            <span className="text-slate-600 font-semibold">
              {isEditMode ? `Edit Survei (${surveyCode})` : 'Ajukan Survei Baru'}
            </span>
          </nav>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
                {isEditMode ? `Langkah 1: Lokasi & Tim (${surveyCode})` : 'Ajukan Survei Baru'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Lengkapi instrumen administratif dan rincian stasiun telemetry sebelum validasi peralatan.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 tracking-wide">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>STATUS TIKET: DRAFT</span>
            </div>
          </div>
        </div>

        {/* BEGIN: StepperHeader */}
        <section
          className="bg-white rounded-2xl border border-[#ECEEF2] p-2 shadow-sm"
          data-purpose="survey-progress-stepper"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            {/* Step 1: Active */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 relative">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-sm">
                1
              </div>
              <div>
                <span className="block text-[10px] font-bold tracking-wider text-indigo-600 uppercase">
                  LANGKAH 1 (AKTIF)
                </span>
                <span className="block text-xs font-bold text-slate-900">Lokasi &amp; Tim</span>
              </div>
              <div className="absolute bottom-0 left-6 right-6 h-0.5 bg-indigo-600 rounded-full" />
            </div>

            {/* Step 2 */}
            <button
              type="button"
              onClick={() => isEditMode && navigate(`/surveys/${surveyCode}/step2`)}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition text-left"
            >
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-500 font-bold flex items-center justify-center text-xs shrink-0">
                2
              </div>
              <div>
                <span className="block text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  LANGKAH 2
                </span>
                <span className="block text-xs font-medium text-slate-600">Dokumen Surat</span>
              </div>
            </button>

            {/* Step 3 */}
            <div className="flex items-center gap-3 p-3 rounded-xl">
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-500 font-bold flex items-center justify-center text-xs shrink-0">
                3
              </div>
              <div>
                <span className="block text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  LANGKAH 3
                </span>
                <span className="block text-xs font-medium text-slate-600">
                  Uji Alat &amp; Ceklis
                </span>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex items-center gap-3 p-3 rounded-xl">
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-500 font-bold flex items-center justify-center text-xs shrink-0">
                4
              </div>
              <div>
                <span className="block text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                  LANGKAH 4
                </span>
                <span className="block text-xs font-medium text-slate-600">
                  Tinjau &amp; Ajukan
                </span>
              </div>
            </div>
          </div>
        </section>
        {/* END: StepperHeader */}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
            {successMsg}
          </div>
        )}

        {/* BEGIN: FormContainer */}
        <div
          className="bg-white rounded-2xl border border-[#ECEEF2] p-6 sm:p-8 shadow-sm space-y-8"
          data-purpose="survey-step-1-form"
        >
          {/* SECTION 1: Identitas Survei */}
          <div className="space-y-4">
            <div className="border-b border-[#ECEEF2] pb-3">
              <h2 className="text-sm font-bold text-slate-800">
                1. Identitas Tiket &amp; Kegiatan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Penomoran otomatis dan rincian agenda tugas survei lapangan.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-800">
                    Kode Tiket (surveyCode)
                  </label>
                  <span className="inline-flex items-center text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    Dibuat otomatis oleh sistem
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={surveyCode}
                    className="w-full text-xs font-semibold font-mono border border-[#ECEEF2] rounded-xl px-4 py-2.5 bg-slate-100 text-slate-700 cursor-not-allowed select-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Nama Kegiatan Survei (title) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 bg-white"
                />
                <p className="text-[11px] text-slate-400">
                  Judul kegiatan resmi sesuai surat tugas kedinasan BMKG
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 2: Lokasi & Peta Interaktif Leaflet */}
          <div
            className="border border-[#ECEEF2] rounded-2xl p-6 space-y-5 bg-slate-50/50"
            data-purpose="georeference-card"
          >
            <div className="border-b border-slate-200/80 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  2. Lokasi Stasiun &amp; Georeferensi (Peta Leaflet OpenStreetMap)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Penetapan koordinat stasiun telemetry menggunakan sistem koordinat WGS-84.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-600 bg-white px-2.5 py-1 rounded-full border border-slate-200 shadow-xs">
                EPSG: 4326 (WGS-84)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Kode Stasiun (stationCode - Opsional) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-800">
                    Kode Stasiun (stationCode - Opsional)
                  </label>
                  <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    ✓ Database Terkoneksi
                  </span>
                </div>
                <select
                  value={selectedStationCode}
                  onChange={(e) => handleStationChange(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 shadow-sm"
                >
                  {stations.map((st) => (
                    <option key={st.stationCode} value={st.stationCode}>
                      {st.stationCode} ({st.wmoId || 'BMKG'}) — {st.locationName}
                    </option>
                  ))}
                  <option value="">-- Tandai Baru di Peta (Tanpa Kode WMO) --</option>
                </select>
                <p className="text-[11px] text-slate-400">
                  Pilih stasiun dari master database atau tandai langsung di peta
                </p>
              </div>

              {/* Nama Lokasi (locationName - Required) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Nama Lokasi (locationName) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 bg-white"
                />
                <p className="text-[11px] text-slate-400">
                  Nama resmi fasilitas, stasiun, atau tapak pengukuran.
                </p>
              </div>
            </div>

            {/* Dua Koordinat Input */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Latitude (Lintang WGS-84) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.000001"
                    value={latitude}
                    onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono font-medium border border-slate-200 rounded-xl pl-4 pr-12 py-2.5 bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 shadow-sm"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs text-slate-400 font-semibold font-mono">
                    ° LS
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Longitude (Bujur WGS-84) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.000001"
                    value={longitude}
                    onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono font-medium border border-slate-200 rounded-xl pl-4 pr-12 py-2.5 bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 shadow-sm"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs text-slate-400 font-semibold font-mono">
                    ° BT
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Leaflet Map Picker */}
            <LeafletMapPicker
              latitude={latitude}
              longitude={longitude}
              locationName={locationName}
              onChangeCoordinates={handleCoordinatesChange}
            />
          </div>

          {/* SECTION 3: Jadwal Rencana Keberangkatan & Kepulangan */}
          <div
            className="border border-[#ECEEF2] rounded-2xl p-6 space-y-4 bg-slate-50/50"
            data-purpose="operational-schedule-section"
          >
            <div className="border-b border-slate-200/80 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  3. Jadwal Rencana Keberangkatan &amp; Kepulangan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Estimasi rentang waktu operasional pelaksanaan kalibrasi instrumen di tapak survei.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Durasi Terencana: {durationDays} Hari
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Tanggal Rencana Berangkat (plannedDeparture) <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={plannedDeparture}
                  onChange={(e) => setPlannedDeparture(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 bg-white text-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Tanggal Rencana Kembali (plannedReturn) <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={plannedReturn}
                  onChange={(e) => setPlannedReturn(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 bg-white text-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-sm"
                />
              </div>
            </div>

            <div className="p-3.5 bg-indigo-50/80 border border-indigo-100 rounded-2xl flex items-start gap-3">
              <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                i
              </div>
              <div className="text-xs">
                <span className="font-bold text-slate-900 block mb-0.5">
                  Durasi Rencana: {durationDays} Hari Kerja.
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  <strong className="text-indigo-700">Catatan PRD v2.0:</strong> Jadwal kepulangan fisik bersifat fleksibel dan dicatat pada kolom{' '}
                  <code className="bg-white/80 px-1 py-0.5 rounded border border-indigo-200 text-indigo-800 font-mono">
                    returnedAt
                  </code>{' '}
                  saat barang tiba kembali di kantor.
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 4: Personel Tim Lapangan */}
          <div className="space-y-5" data-purpose="survey-team-section">
            <div className="border-b border-[#ECEEF2] pb-3">
              <h2 className="text-sm font-bold text-slate-800">4. Personel Tim Lapangan</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Data ketua dan teknisi pelaksana tugas survei lapangan (Role: USER / Surveyor BMKG).
              </p>
            </div>

            {/* Ketua Tim */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/40 p-4 rounded-2xl border border-[#ECEEF2]">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-800">
                    Nama Ketua Tim Lapangan (leaderName) <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    Role: USER / Ketua Tim
                  </span>
                </div>
                <input
                  type="text"
                  value={leaderName}
                  onChange={(e) => setLeaderName(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 bg-white shadow-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  NIP Ketua Tim (leaderNip) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={leaderNip}
                  onChange={(e) => setLeaderNip(e.target.value)}
                  className="w-full text-xs font-mono font-medium border border-slate-200 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 bg-white shadow-sm"
                />
              </div>
            </div>

            {/* Dynamic Table: Anggota Tim Survei */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-800">
                    Anggota Tim Survei (SurveyTeamMember)
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Tambahkan anggota teknisi/analis pendamping survei (Nama &amp; NIP berdampingan).
                  </p>
                </div>

                {/* Inline Add Member Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Nama Anggota..."
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white w-44"
                  />
                  <input
                    type="text"
                    value={newMemberNip}
                    onChange={(e) => setNewMemberNip(e.target.value)}
                    placeholder="NIP 18 Digit..."
                    className="text-xs font-mono border border-slate-200 rounded-xl px-3 py-2 bg-white w-44"
                  />
                  <input
                    type="text"
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value)}
                    placeholder="Peran..."
                    className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white w-36"
                  />
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
                  >
                    <span>+ Tambah Anggota Tim</span>
                  </button>
                </div>
              </div>

              <div className="border border-[#ECEEF2] rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-[#ECEEF2] text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Nama Anggota (memberName)</th>
                      <th className="px-4 py-3">NIP (memberNip)</th>
                      <th className="px-4 py-3">Peran Penugasan (roleInTeam)</th>
                      <th className="px-4 py-3">Status Ketersediaan</th>
                      <th className="px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF2] bg-white">
                    {teamMembers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-4 text-center text-slate-400">
                          Belum ada anggota tim yang ditambahkan.
                        </td>
                      </tr>
                    ) : (
                      teamMembers.map((member) => (
                        <tr key={member.memberNip} className="hover:bg-slate-50/70 transition">
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {member.memberName}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600">
                            {member.memberNip}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700">
                            {member.roleInTeam}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Bebas Bentrok Jadwal
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(member.memberNip)}
                              className="text-slate-400 hover:text-red-600 p-1 transition"
                              title="Hapus Anggota"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="h-px bg-[#ECEEF2] w-full pt-2" />

          {/* BEGIN: BottomNavigationActions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              ← Kembali ke Dashboard
            </Link>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveStep1(false)}
                className="px-5 py-2.5 border border-[#ECEEF2] bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-full text-xs flex items-center gap-2 shadow-xs transition disabled:opacity-60"
              >
                Simpan Draf
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveStep1(true)}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full text-xs flex items-center gap-2 shadow-sm transition disabled:opacity-60"
              >
                <span>{saving ? 'Menyimpan...' : 'Lanjut ke Langkah 2 (Upload Surat)'}</span>
                <span>→</span>
              </button>
            </div>
          </div>
          {/* END: BottomNavigationActions */}
        </div>
        {/* END: FormContainer */}
      </main>
    </div>
  );
};

export default Step1LocationTeam;
