import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import SurveyWizardHeader from '../../components/SurveyWizardHeader';
import LeafletMapPicker from '../../components/LeafletMapPicker';
import { INDONESIA_PROVINCES } from '../../constants/indonesiaProvinces';
import {
  MATRAS_BY_DIVISION,
  parseSurveyMatras,
  Survey,
  SurveyDivision,
  SurveyMatra,
  SurveyTeamMember,
} from '../../types/domain';

const DIVISIONS: Array<{ value: SurveyDivision; label: string; desc: string }> = [
  {
    value: 'METEOROLOGI',
    label: 'Meteorologi',
    desc: 'Pengamatan cuaca permukaan, maritim, dan udara atas (Darat, Laut, Udara)',
  },
  {
    value: 'KLIMATOLOGI',
    label: 'Klimatologi',
    desc: 'Pengamatan iklim, kualitas udara, radiasi, dan curah hujan (Darat, Laut, Udara)',
  },
  {
    value: 'GEOFISIKA',
    label: 'Geofisika',
    desc: 'Seismologi, geomagnet, dan pemetaan udara geofisika (Hanya Darat & Udara)',
  },
];

const MATRA_LABELS: Record<SurveyMatra, string> = {
  DARAT: 'Matra Darat',
  LAUT: 'Matra Laut / Maritim',
  UDARA: 'Matra Udara / Drone / Aerologi',
};

export const Step1LocationTeam: React.FC = () => {
  const { surveyCode: paramSurveyCode } = useParams<{ surveyCode?: string }>();
  const { user } = useAuth();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const isEditMode = Boolean(paramSurveyCode);

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [surveyCode, setSurveyCode] = useState<string>(paramSurveyCode || 'SRV-2026-005');
  const [title, setTitle] = useState<string>('Kalibrasi & Interkomparasi Sensor AWS Kemayoran');

  // Divisi & Matra
  const [division, setDivision] = useState<SurveyDivision>('METEOROLOGI');
  const [matras, setMatras] = useState<SurveyMatra[]>(['DARAT']);

  // Wilayah Administratif (pengganti Kode Stasiun)
  const [province, setProvince] = useState<string>('DKI Jakarta');
  const [city, setCity] = useState<string>('Kota Jakarta Pusat');
  const [district, setDistrict] = useState<string>('Kemayoran');
  const [locationDetail, setLocationDetail] = useState<string>(
    'Taman Alat Stasiun Meteorologi Kelas I Kemayoran, Jl. Angkasa I No. 2'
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
      institution: 'BMKG',
      roleInTeam: 'Teknisi Uji Alat',
    },
    {
      memberName: 'Rizwan Pratama, A.Md.Inst',
      memberNip: '199601112020121003',
      institution: 'BMKG',
      roleInTeam: 'Anggota Tim',
    },
  ]);

  const [newMemberName, setNewMemberName] = useState<string>('');
  const [newMemberNip, setNewMemberNip] = useState<string>('');
  const [newMemberInstitution, setNewMemberInstitution] = useState<string>('BMKG');
  const [newMemberRole, setNewMemberRole] = useState<string>('Anggota Tim');
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isEditMode && paramSurveyCode) {
      fetch(`/api/surveys/${paramSurveyCode}`, { credentials: 'include' })
        .then((res) => res.json())
        .then((data: { survey?: Survey }) => {
          if (data.survey) {
            const s = data.survey;
            setSurvey(s);
            setSurveyCode(s.surveyCode);
            setTitle(s.title);
            const loadedDiv = (['METEOROLOGI', 'KLIMATOLOGI', 'GEOFISIKA'].includes(s.division)
              ? s.division
              : 'METEOROLOGI') as SurveyDivision;
            setDivision(loadedDiv);
            const allowed = MATRAS_BY_DIVISION[loadedDiv];
            const loadedMatras = parseSurveyMatras(s.matras).filter((m) => allowed.includes(m));
            setMatras(loadedMatras.length > 0 ? loadedMatras : ['DARAT']);
            setProvince(s.province || 'DKI Jakarta');
            setCity(s.city || '');
            setDistrict(s.district || '');
            setLocationDetail(s.locationDetail || s.locationName || '');
            setLatitude(s.latitude);
            setLongitude(s.longitude);
            setPlannedDeparture(s.plannedDeparture.slice(0, 10));
            setPlannedReturn(s.plannedReturn.slice(0, 10));
            setLeaderName(s.leaderName);
            setLeaderNip(s.leaderNip);
            if (s.teamMembers) {
              setTeamMembers(
                s.teamMembers.map((m) => ({
                  ...m,
                  institution: m.institution || 'BMKG',
                }))
              );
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

  const handleDivisionChange = (nextDiv: SurveyDivision) => {
    setDivision(nextDiv);
    const allowed = MATRAS_BY_DIVISION[nextDiv];
    setMatras((prev) => {
      const filtered = prev.filter((m) => allowed.includes(m));
      return filtered.length > 0 ? filtered : ['DARAT'];
    });
  };

  const handleToggleMatra = (matra: SurveyMatra) => {
    setMatras((prev) => {
      if (prev.includes(matra)) {
        if (prev.length === 1) return prev; // Minimal 1 matra aktif
        return prev.filter((m) => m !== matra);
      }
      return [...prev, matra];
    });
  };

  const handleCoordinatesChange = (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
  };

  const handleAddMember = () => {
    if (!newMemberName.trim()) {
      setErrorMsg('Nama anggota tim wajib diisi.');
      return;
    }
    const trimmedNip = newMemberNip.trim();
    if (
      trimmedNip &&
      teamMembers.some((m) => m.memberNip && m.memberNip.trim() === trimmedNip)
    ) {
      setErrorMsg('NIP anggota tersebut sudah ada di dalam daftar tim.');
      return;
    }
    setErrorMsg(null);
    setTeamMembers((prev) => [
      ...prev,
      {
        memberName: newMemberName.trim(),
        memberNip: trimmedNip || null,
        institution: newMemberInstitution.trim() || 'BMKG',
        roleInTeam: newMemberRole.trim() || 'Anggota Tim',
      },
    ]);
    setNewMemberName('');
    setNewMemberNip('');
    setNewMemberInstitution('BMKG');
    setNewMemberRole('Anggota Tim');
  };

  const handleRemoveMember = (index: number) => {
    setTeamMembers((prev) => prev.filter((_, idx) => idx !== index));
  };

  const durationDays = (() => {
    const d1 = new Date(plannedDeparture);
    const d2 = new Date(plannedReturn);
    const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff + 1 : 0;
  })();

  const composedLocationName =
    [locationDetail.trim(), district.trim(), city.trim(), province.trim()]
      .filter(Boolean)
      .join(', ') || locationDetail.trim();

  const saveStep1 = async (proceedToStep2: boolean) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!title.trim()) {
      setErrorMsg('Nama kegiatan survei wajib diisi.');
      return;
    }

    if (!province.trim() || !city.trim() || !district.trim() || !locationDetail.trim()) {
      setErrorMsg(
        'Provinsi, Kota/Kabupaten, Kecamatan, dan Keterangan Rinci Lokasi wajib diisi.'
      );
      return;
    }

    if (matras.length === 0) {
      setErrorMsg('Pilih minimal 1 Matra (DARAT / LAUT / UDARA).');
      return;
    }

    if (new Date(plannedReturn) <= new Date(plannedDeparture)) {
      setErrorMsg(
        'Tanggal rencana kembali (plannedReturn) wajib lebih besar dari tanggal rencana berangkat (plannedDeparture).'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        division,
        matras,
        province: province.trim(),
        city: city.trim(),
        district: district.trim(),
        locationDetail: locationDetail.trim(),
        locationName: composedLocationName,
        latitude: Number(latitude),
        longitude: Number(longitude),
        plannedDeparture: new Date(`${plannedDeparture}T07:30:00+07:00`).toISOString(),
        plannedReturn: new Date(`${plannedReturn}T17:00:00+07:00`).toISOString(),
        leaderName,
        leaderNip,
        teamMembers: teamMembers.map((m) => ({
          memberName: m.memberName,
          memberNip: m.memberNip?.trim() || null,
          institution: m.institution?.trim() || 'BMKG',
          roleInTeam: m.roleInTeam || 'Anggota Tim',
        })),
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
      if (data.survey) {
        setSurvey(data.survey);
      }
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

  const availableMatras = MATRAS_BY_DIVISION[division];

  return (
    <div
      className={`bg-[#F4F5F7] text-slate-700 min-h-screen flex flex-col text-sm antialiased transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 p-6 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <SurveyWizardHeader
          currentStep={1}
          survey={survey}
          surveyCode={surveyCode}
          isEditMode={isEditMode}
        />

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

        <div
          className="bg-white rounded-2xl border border-[#ECEEF2] p-6 sm:p-8 shadow-sm space-y-8"
          data-purpose="survey-step-1-form"
        >
          {/* SECTION 1: Identitas Survei, Divisi & Kombinasi Matra */}
          <div className="space-y-5">
            <div className="border-b border-[#ECEEF2] pb-3">
              <h2 className="text-sm font-bold text-slate-800">
                1. Identitas Tiket, Divisi &amp; Matra Survei
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Penomoran otomatis, nama kegiatan, serta pemilihan bidang divisi &amp; kombinasi matra
                operasional untuk memfilter katalog peralatan di Langkah 3.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-800">
                    Kode Tiket (surveyCode)
                  </label>
                  <span className="inline-flex items-center text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    Otomatis Sistem
                  </span>
                </div>
                <input
                  type="text"
                  readOnly
                  value={surveyCode}
                  className="w-full text-xs font-semibold font-mono border border-[#ECEEF2] rounded-xl px-4 py-2.5 bg-slate-100 text-slate-700 cursor-not-allowed select-none"
                />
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

            {/* Divisi & Multi-Select Matra */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 bg-slate-50/60 border border-[#ECEEF2] rounded-2xl p-5">
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-800">
                  Pilih Divisi Survei (division) <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {DIVISIONS.map((d) => {
                    const active = division === d.value;
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => handleDivisionChange(d.value)}
                        className={`p-3 rounded-xl border text-left transition ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{d.label}</div>
                        <div
                          className={`text-[10px] mt-0.5 leading-snug ${
                            active ? 'text-indigo-100' : 'text-slate-400'
                          }`}
                        >
                          {d.value === 'GEOFISIKA' ? 'Darat & Udara' : 'Darat, Laut, Udara'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Pilih Kombinasi Matra (matras) <span className="text-red-500">*</span>
                  </label>
                  {division === 'GEOFISIKA' && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                      Geofisika: Hanya Darat &amp; Udara
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {availableMatras.map((m) => {
                    const checked = matras.includes(m);
                    return (
                      <label
                        key={m}
                        className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition select-none ${
                          checked
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-400 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleMatra(m)}
                          className="rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                        />
                        <span>{MATRA_LABELS[m]}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400">
                  Dapat memilih lebih dari 1 matra. Daftar alat di Langkah 3 otomatis dikelompokkan
                  sesuai divisi &amp; matra terpilih.
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 2: Wilayah Administratif & Peta Interaktif Leaflet */}
          <div
            className="border border-[#ECEEF2] rounded-2xl p-6 space-y-5 bg-slate-50/50"
            data-purpose="georeference-card"
          >
            <div className="border-b border-slate-200/80 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  2. Lokasi Wilayah Administratif &amp; Georeferensi (Peta Leaflet OpenStreetMap)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Isi wilayah administratif (Provinsi, Kota/Kabupaten, Kecamatan, Keterangan Lokasi)
                  serta tentukan titik koordinat WGS-84 di peta.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-600 bg-white px-2.5 py-1 rounded-full border border-slate-200 shadow-xs">
                EPSG: 4326 (WGS-84)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Provinsi (38 Provinsi Indonesia) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Provinsi (province) <span className="text-red-500">*</span>
                </label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 shadow-sm"
                >
                  <option value="">-- Pilih Provinsi (38 Provinsi) --</option>
                  {INDONESIA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kota / Kabupaten */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Kota / Kabupaten (city) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Contoh: Kota Bogor / Kab. Sleman"
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 bg-white"
                />
              </div>

              {/* Kecamatan */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Kecamatan (district) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Contoh: Kemayoran / Tanah Sareal"
                  className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 bg-white"
                />
              </div>
            </div>

            {/* Keterangan Rinci Lokasi */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800">
                Keterangan Rinci Lokasi (locationDetail) <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
                placeholder="Contoh: Desa Sukamaju, Area Pos Hujan Otomatis dekat Balai Desa / Patokan spesifik lapangan..."
                className="w-full text-xs font-medium border border-slate-200 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-800 bg-white"
              />
              <p className="text-[11px] text-slate-400">
                Ringkasan alamat lokasi: <strong className="text-slate-600">{composedLocationName || '-'}</strong>
              </p>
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
              locationName={composedLocationName}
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
                  Jadwal kepulangan fisik bersifat fleksibel dan dicatat pada kolom{' '}
                  <code className="bg-white/80 px-1 py-0.5 rounded border border-indigo-200 text-indigo-800 font-mono">
                    returnedAt
                  </code>{' '}
                  saat barang tiba kembali di kantor.
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 4: Personel Tim Lapangan (Tanpa batas jumlah, NIP opsional, ada Instansi) */}
          <div className="space-y-5" data-purpose="survey-team-section">
            <div className="border-b border-[#ECEEF2] pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-800">4. Personel Tim Lapangan</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Data ketua dan seluruh anggota tim survei (tanpa batas jumlah anggota). NIP anggota
                  bersifat opsional untuk personel non-PNS / mitra kampus / instansi eksternal.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                Total: {teamMembers.length + 1} Personel (Tanpa Batas Maksimal)
              </span>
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
              <div className="space-y-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-800">
                    Tambah Anggota Tim Survei (SurveyTeamMember)
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Nama anggota wajib diisi; NIP opsional (boleh dikosongkan untuk non-pegawai);
                    Instansi default &ldquo;BMKG&rdquo; (bisa diubah ke nama kampus/instansi luar).
                  </p>
                </div>

                {/* Inline Add Member Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 bg-slate-50/70 p-3.5 rounded-2xl border border-[#ECEEF2]">
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Nama Anggota *"
                    className="lg:col-span-3 text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    type="text"
                    value={newMemberNip}
                    onChange={(e) => setNewMemberNip(e.target.value)}
                    placeholder="NIP (Opsional)"
                    className="lg:col-span-3 text-xs font-mono border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    type="text"
                    value={newMemberInstitution}
                    onChange={(e) => setNewMemberInstitution(e.target.value)}
                    placeholder="Instansi (Default: BMKG)"
                    className="lg:col-span-2 text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <input
                    type="text"
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value)}
                    placeholder="Peran Penugasan"
                    className="lg:col-span-2 text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="lg:col-span-2 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-xs"
                  >
                    <span>+ Tambah Anggota</span>
                  </button>
                </div>
              </div>

              <div className="border border-[#ECEEF2] rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-[#ECEEF2] text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-3 w-12 text-center">No</th>
                      <th className="px-4 py-3">Nama Anggota (memberName)</th>
                      <th className="px-4 py-3">NIP (Opsional)</th>
                      <th className="px-4 py-3">Instansi</th>
                      <th className="px-4 py-3">Peran Penugasan (roleInTeam)</th>
                      <th className="px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF2] bg-white">
                    {teamMembers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-4 text-center text-slate-400">
                          Belum ada anggota tim yang ditambahkan.
                        </td>
                      </tr>
                    ) : (
                      teamMembers.map((member, index) => (
                        <tr
                          key={`${member.memberName}-${index}`}
                          className="hover:bg-slate-50/70 transition"
                        >
                          <td className="px-4 py-3 text-center font-mono text-slate-400">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800">
                            {member.memberName}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600">
                            {member.memberNip || (
                              <span className="text-slate-400 italic">- (Non-NIP)</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {member.institution || 'BMKG'}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700">
                            {member.roleInTeam}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(index)}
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
        </div>
      </main>
    </div>
  );
};

export default Step1LocationTeam;
