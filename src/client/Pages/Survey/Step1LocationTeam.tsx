import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '../../portal/portalRouter';
import { Mountain, Ship, Wind, Check } from 'lucide-react';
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

interface WilayahItem {
  id: string;
  name: string;
}

const EMSIFA_BASE = 'https://www.emsifa.com/api-wilayah-indonesia/api';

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
    desc: 'Seismologi, geomagnet, dan pemetaan udara geofisika (Darat & Udara)',
  },
];

const MATRA_CARDS: Array<{
  value: SurveyMatra;
  title: string;
  desc: string;
}> = [
  {
    value: 'DARAT',
    title: 'Darat',
    desc: 'Stasiun pengamatan permukaan darat, pos hujan, dan sensor seismik daratan.',
  },
  {
    value: 'LAUT',
    title: 'Laut',
    desc: 'Stasiun maritim, pelabuhan, buoy gelombang, dan pengamatan pesisir laut.',
  },
  {
    value: 'UDARA',
    title: 'Udara',
    desc: 'Pengamatan aerologi udara atas, radiosonde, dan pemetaan wahana drone.',
  },
];

function formatTitleCase(str: string): string {
  return str
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bDki\b/g, 'DKI')
    .replace(/\bDi\b/g, 'DI');
}

function parseDistrictAndVillage(rawDistrict?: string | null): {
  districtName: string;
  villageName: string;
} {
  if (!rawDistrict) return { districtName: '', villageName: '' };
  const match = rawDistrict.match(/^Kec\.\s*([^,]+),\s*Desa\/Kel\.\s*(.+)$/i);
  if (match) {
    return { districtName: match[1].trim(), villageName: match[2].trim() };
  }
  return { districtName: rawDistrict.trim(), villageName: '' };
}

function composeDistrictPayload(districtName: string, villageName: string): string {
  const d = districtName.trim();
  const v = villageName.trim();
  if (d && v) return `Kec. ${d}, Desa/Kel. ${v}`;
  return d || v;
}

type GeocodeLevel = 'province' | 'city' | 'district' | 'village';

const ZOOM_BY_LEVEL: Record<GeocodeLevel, number> = {
  province: 9,
  city: 11,
  district: 13,
  village: 15,
};

function cleanRegionPrefix(raw: string): string {
  return raw
    .trim()
    .replace(/^(kabupaten|kota|kab\.|kec\.|kecamatan|desa\/kel\.|desa|kelurahan)\s+/i, '')
    .trim();
}

function buildGeocodeQueries(
  level: GeocodeLevel,
  region: { province: string; city: string; district: string; village: string }
): string[] {
  const prov = region.province.trim();
  const cityClean = cleanRegionPrefix(region.city);
  const distClean = cleanRegionPrefix(region.district);
  const villClean = cleanRegionPrefix(region.village);

  const queries: string[] = [];
  const pushUnique = (parts: string[]) => {
    const valid = parts.map((p) => p.trim()).filter(Boolean);
    if (valid.length === 0) return;
    const q = `${valid.join(', ')}, Indonesia`;
    if (!queries.includes(q)) queries.push(q);
  };

  if (level === 'village' && villClean) {
    pushUnique([villClean, distClean, cityClean, prov]);
    pushUnique([distClean, cityClean, prov]);
    pushUnique([cityClean, prov]);
    pushUnique([prov]);
  } else if (level === 'district' && distClean) {
    pushUnique([distClean, cityClean, prov]);
    pushUnique([cityClean, prov]);
    pushUnique([prov]);
  } else if (level === 'city' && cityClean) {
    pushUnique([cityClean, prov]);
    pushUnique([prov]);
  } else if (prov) {
    pushUnique([prov]);
  }

  return queries;
}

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

  // Wilayah Administratif 4 Tingkat (Kosong pada mode create agar tidak ada hardcode Kemayoran)
  const [province, setProvince] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [district, setDistrict] = useState<string>('');
  const [village, setVillage] = useState<string>('');
  const [locationDetail, setLocationDetail] = useState<string>('');

  // Emsifa API Cascading State
  const [apiOffline, setApiOffline] = useState<boolean>(false);
  const [provincesList, setProvincesList] = useState<WilayahItem[]>([]);
  const [citiesList, setCitiesList] = useState<WilayahItem[]>([]);
  const [districtsList, setDistrictsList] = useState<WilayahItem[]>([]);
  const [villagesList, setVillagesList] = useState<WilayahItem[]>([]);

  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('');
  const [selectedCityId, setSelectedCityId] = useState<string>('');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');

  const [latitude, setLatitude] = useState<number>(-6.1558);
  const [longitude, setLongitude] = useState<number>(106.8414);
  const [mapTargetZoom, setMapTargetZoom] = useState<number>(14);
  const [mapFlyToSeq, setMapFlyToSeq] = useState<number>(0);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [geocodeTrigger, setGeocodeTrigger] = useState<{
    level: GeocodeLevel;
    province: string;
    city: string;
    district: string;
    village: string;
    seq: number;
  } | null>(null);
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

  // Auto-Geocoding Nominatim OSM (hanya dipicu saat user aktif mengubah 4 dropdown wilayah)
  useEffect(() => {
    if (!geocodeTrigger) return;
    const queries = buildGeocodeQueries(geocodeTrigger.level, geocodeTrigger);
    if (queries.length === 0) return;

    let cancelled = false;
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setIsGeocoding(true);
      try {
        for (const q of queries) {
          if (cancelled) return;
          const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=id&limit=1&q=${encodeURIComponent(
            q
          )}`;
          const res = await fetch(url, {
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
            },
          });
          if (!res.ok) continue;
          const results = (await res.json()) as Array<{ lat?: string; lon?: string }>;
          if (Array.isArray(results) && results.length > 0) {
            const parsedLat = Number(results[0].lat);
            const parsedLon = Number(results[0].lon);
            if (!Number.isNaN(parsedLat) && !Number.isNaN(parsedLon) && !cancelled) {
              setLatitude(Number(parsedLat.toFixed(6)));
              setLongitude(Number(parsedLon.toFixed(6)));
              setMapTargetZoom(ZOOM_BY_LEVEL[geocodeTrigger.level]);
              setMapFlyToSeq((prev) => prev + 1);
              return;
            }
          }
        }
      } catch {
        // Tangani secara graceful saat offline / rate-limit / aborted
      } finally {
        if (!cancelled) {
          setIsGeocoding(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
      setIsGeocoding(false);
    };
  }, [geocodeTrigger]);

  const triggerAutoGeocode = (
    level: GeocodeLevel,
    nextRegion: { province: string; city: string; district: string; village: string }
  ) => {
    setGeocodeTrigger((prev) => ({
      level,
      ...nextRegion,
      seq: (prev?.seq ?? 0) + 1,
    }));
  };

  // Load Provinsi dari API Publik Emsifa (dengan fallback otomatis bila offline)
  useEffect(() => {
    let active = true;
    fetch(`${EMSIFA_BASE}/provinces.json`)
      .then((res) => {
        if (!res.ok) throw new Error('API wilayah tidak tersedia');
        return res.json();
      })
      .then((data: WilayahItem[]) => {
        if (!active || !Array.isArray(data)) return;
        setProvincesList(
          data.map((p) => ({ id: p.id, name: formatTitleCase(p.name) }))
        );
        setApiOffline(false);
      })
      .catch(() => {
        if (active) setApiOffline(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sinkronkan ID Provinsi saat provincesList atau province berubah
  useEffect(() => {
    if (!province || provincesList.length === 0) return;
    const matched = provincesList.find(
      (p) => p.name.toLowerCase() === province.trim().toLowerCase()
    );
    if (matched && matched.id !== selectedProvinceId) {
      setSelectedProvinceId(matched.id);
    }
  }, [province, provincesList]);

  // Load Kota/Kabupaten saat Provinsi terpilih
  useEffect(() => {
    if (!selectedProvinceId || apiOffline) {
      setCitiesList([]);
      return;
    }
    let active = true;
    fetch(`${EMSIFA_BASE}/regencies/${selectedProvinceId}.json`)
      .then((res) => res.json())
      .then((data: WilayahItem[]) => {
        if (!active || !Array.isArray(data)) return;
        const formatted = data.map((c) => ({ id: c.id, name: formatTitleCase(c.name) }));
        setCitiesList(formatted);
        const matched = formatted.find(
          (c) => c.name.toLowerCase() === city.trim().toLowerCase()
        );
        if (matched) setSelectedCityId(matched.id);
      })
      .catch(() => {
        if (active) setApiOffline(true);
      });
    return () => {
      active = false;
    };
  }, [selectedProvinceId, apiOffline]);

  // Load Kecamatan saat Kota/Kabupaten terpilih
  useEffect(() => {
    if (!selectedCityId || apiOffline) {
      setDistrictsList([]);
      return;
    }
    let active = true;
    fetch(`${EMSIFA_BASE}/districts/${selectedCityId}.json`)
      .then((res) => res.json())
      .then((data: WilayahItem[]) => {
        if (!active || !Array.isArray(data)) return;
        const formatted = data.map((d) => ({ id: d.id, name: formatTitleCase(d.name) }));
        setDistrictsList(formatted);
        const matched = formatted.find(
          (d) => d.name.toLowerCase() === district.trim().toLowerCase()
        );
        if (matched) setSelectedDistrictId(matched.id);
      })
      .catch(() => {
        if (active) setApiOffline(true);
      });
    return () => {
      active = false;
    };
  }, [selectedCityId, apiOffline]);

  // Load Desa/Kelurahan saat Kecamatan terpilih
  useEffect(() => {
    if (!selectedDistrictId || apiOffline) {
      setVillagesList([]);
      return;
    }
    let active = true;
    fetch(`${EMSIFA_BASE}/villages/${selectedDistrictId}.json`)
      .then((res) => res.json())
      .then((data: WilayahItem[]) => {
        if (!active || !Array.isArray(data)) return;
        setVillagesList(data.map((v) => ({ id: v.id, name: formatTitleCase(v.name) })));
      })
      .catch(() => {
        if (active) setApiOffline(true);
      });
    return () => {
      active = false;
    };
  }, [selectedDistrictId, apiOffline]);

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
            const parsedDist = parseDistrictAndVillage(s.district);
            setDistrict(parsedDist.districtName);
            setVillage(parsedDist.villageName);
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
    if (!MATRAS_BY_DIVISION[division].includes(matra)) return;
    setMatras((prev) => {
      if (prev.includes(matra)) {
        if (prev.length === 1) return prev;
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

  const combinedDistrict = composeDistrictPayload(district, village);
  const composedLocationName = [
    locationDetail.trim(),
    combinedDistrict,
    city.trim(),
    province.trim(),
  ]
    .filter(Boolean)
    .join(', ');

  const dropdownRegionLabel = [
    village.trim(),
    district.trim(),
    city.trim(),
    province.trim(),
  ]
    .filter(Boolean)
    .join(', ');

  const mapOverlayLabel =
    locationDetail.trim() || dropdownRegionLabel || 'Titik Lokasi Survei';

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
      setErrorMsg('Pilih minimal 1 Matra (Darat / Laut / Udara).');
      return;
    }

    if (new Date(plannedReturn) <= new Date(plannedDeparture)) {
      setErrorMsg(
        'Tanggal rencana kembali wajib lebih besar dari tanggal rencana berangkat.'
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
        district: combinedDistrict,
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
      setSuccessMsg('Langkah 1 berhasil disimpan sebagai draf.');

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

  const renderMatraIcon = (val: SurveyMatra) => {
    if (val === 'DARAT') return <Mountain className="w-6 h-6" />;
    if (val === 'LAUT') return <Ship className="w-6 h-6" />;
    return <Wind className="w-6 h-6" />;
  };

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 min-h-screen flex flex-col text-sm antialiased transition-all duration-300 ease-in-out ${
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
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {successMsg}
          </div>
        )}

        <div
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-8"
          data-purpose="survey-step-1-form"
        >
          {/* SECTION 1: Identitas Survei, Divisi & 3 Kartu Matra */}
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                1. Identitas Tiket, Divisi &amp; Matra Survei
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Penomoran otomatis, nama kegiatan, serta pemilihan bidang divisi &amp; kombinasi matra
                operasional untuk memfilter katalog peralatan di Langkah 3.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Kode Tiket
                  </label>
                  <span className="inline-flex items-center text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                    Otomatis Sistem
                  </span>
                </div>
                <input
                  type="text"
                  readOnly
                  value={surveyCode}
                  className="w-full text-xs font-semibold font-mono border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 cursor-not-allowed select-none"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Nama Kegiatan Survei <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Judul kegiatan resmi sesuai surat tugas kedinasan BMKG
                </p>
              </div>
            </div>

            {/* Pilih Divisi Survei (3 Kolom Sejajar Tanpa Ikon) */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Pilih Divisi Survei <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {DIVISIONS.map((d) => {
                  const active = division === d.value;
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => handleDivisionChange(d.value)}
                      className={`p-4 rounded-2xl border text-left transition ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:bg-slate-50/50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="text-sm font-bold">{d.label}</div>
                      <div
                        className={`text-[11px] mt-1 leading-relaxed ${
                          active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {d.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pilih Kombinasi Matra */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  Pilih Kombinasi Matra <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Dapat memilih lebih dari satu matra sesuai kebutuhan lapangan
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {MATRA_CARDS.map((card) => {
                  const isDisabled =
                    division === 'GEOFISIKA' && card.value === 'LAUT';
                  const isSelected = !isDisabled && matras.includes(card.value);

                  return (
                    <button
                      key={card.value}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleToggleMatra(card.value)}
                      className={`relative p-5 rounded-2xl text-center transition flex flex-col items-center justify-start gap-2.5 ${
                        isDisabled
                          ? 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 opacity-50 cursor-not-allowed'
                          : isSelected
                          ? 'border-2 border-indigo-600 dark:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/15 shadow-xs'
                          : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:bg-slate-50/40 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}

                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition ${
                          isDisabled
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600'
                            : isSelected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {renderMatraIcon(card.value)}
                      </div>

                      <div className="space-y-1">
                        <div
                          className={`text-sm font-bold ${
                            isDisabled
                              ? 'text-slate-400 dark:text-slate-500'
                              : isSelected
                              ? 'text-indigo-900 dark:text-indigo-200'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {card.title}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {isDisabled
                            ? 'Tidak tersedia untuk Geofisika'
                            : card.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECTION 2: Wilayah Administratif 4 Tingkat & Peta Interaktif */}
          <div
            className="border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 bg-slate-50/50 dark:bg-slate-800/40"
            data-purpose="georeference-card"
          >
            <div className="border-b border-slate-200/80 dark:border-slate-700/80 pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  2. Lokasi Wilayah Administratif &amp; Georeferensi Peta
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pilih wilayah administratif 4 tingkat secara berurutan dan tentukan titik koordinat
                  lokasi di peta.
                </p>
              </div>
              {apiOffline && (
                <button
                  type="button"
                  onClick={() => setApiOffline(false)}
                  className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-500/30"
                >
                  Mode Input Manual (Offline)
                </button>
              )}
            </div>

            {/* Grid 2x2 Cascading Dropdown 4 Tingkat */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Provinsi */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Provinsi <span className="text-red-500">*</span>
                </label>
                {!apiOffline && provincesList.length > 0 ? (
                  <select
                    value={province}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProvince(val);
                      const found = provincesList.find((p) => p.name === val);
                      setSelectedProvinceId(found?.id || '');
                      setSelectedCityId('');
                      setSelectedDistrictId('');
                      setCity('');
                      setDistrict('');
                      setVillage('');
                      setCitiesList([]);
                      setDistrictsList([]);
                      setVillagesList([]);
                      if (val) {
                        triggerAutoGeocode('province', {
                          province: val,
                          city: '',
                          district: '',
                          village: '',
                        });
                      }
                    }}
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800/90 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 shadow-sm"
                  >
                    <option value="">-- Pilih Provinsi --</option>
                    {provincesList.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={province}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProvince(val);
                      if (val) {
                        triggerAutoGeocode('province', {
                          province: val,
                          city: '',
                          district: '',
                          village: '',
                        });
                      }
                    }}
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800/90 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 shadow-sm"
                  >
                    <option value="">-- Pilih Provinsi --</option>
                    {INDONESIA_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* 2. Kota / Kabupaten */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Kota / Kabupaten <span className="text-red-500">*</span>
                </label>
                {!apiOffline && citiesList.length > 0 ? (
                  <select
                    value={city}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCity(val);
                      const found = citiesList.find((c) => c.name === val);
                      setSelectedCityId(found?.id || '');
                      setSelectedDistrictId('');
                      setDistrict('');
                      setVillage('');
                      setDistrictsList([]);
                      setVillagesList([]);
                      if (val) {
                        triggerAutoGeocode('city', {
                          province,
                          city: val,
                          district: '',
                          village: '',
                        });
                      }
                    }}
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800/90 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 shadow-sm"
                  >
                    <option value="">-- Pilih Kota / Kabupaten --</option>
                    {city && !citiesList.some((c) => c.name === city) && (
                      <option value={city}>{city}</option>
                    )}
                    {citiesList.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Contoh: Kota Bogor / Kab. Sleman"
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                )}
              </div>

              {/* 3. Kecamatan */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Kecamatan <span className="text-red-500">*</span>
                </label>
                {!apiOffline && districtsList.length > 0 ? (
                  <select
                    value={district}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDistrict(val);
                      const found = districtsList.find((d) => d.name === val);
                      setSelectedDistrictId(found?.id || '');
                      setVillage('');
                      setVillagesList([]);
                      if (val) {
                        triggerAutoGeocode('district', {
                          province,
                          city,
                          district: val,
                          village: '',
                        });
                      }
                    }}
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800/90 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 shadow-sm"
                  >
                    <option value="">-- Pilih Kecamatan --</option>
                    {district && !districtsList.some((d) => d.name === district) && (
                      <option value={district}>{district}</option>
                    )}
                    {districtsList.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Contoh: Kemayoran / Tanah Sareal"
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                )}
              </div>

              {/* 4. Desa / Kelurahan */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Desa / Kelurahan
                </label>
                {!apiOffline && villagesList.length > 0 ? (
                  <select
                    value={village}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVillage(val);
                      if (val) {
                        triggerAutoGeocode('village', {
                          province,
                          city,
                          district,
                          village: val,
                        });
                      }
                    }}
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800/90 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 shadow-sm"
                  >
                    <option value="">-- Pilih Desa / Kelurahan --</option>
                    {village && !villagesList.some((v) => v.name === village) && (
                      <option value={village}>{village}</option>
                    )}
                    {villagesList.map((v) => (
                      <option key={v.id} value={v.name}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="Contoh: Gunung Sahari Selatan / Sukamaju"
                    className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                )}
              </div>
            </div>

            {/* Keterangan Rinci Lokasi */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                Keterangan Rinci Lokasi <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                value={locationDetail}
                onChange={(e) => setLocationDetail(e.target.value)}
                placeholder="Contoh: Taman Alat Stasiun Meteorologi, Jl. Raya Sanur No. 12, atau patokan lokasi sekitar"
                className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Ringkasan alamat lokasi:{' '}
                <strong className="text-slate-600 dark:text-slate-300">
                  {composedLocationName || '-'}
                </strong>
              </p>
            </div>

            {/* Dua Koordinat Input */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Latitude (Lintang) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.000001"
                    value={latitude}
                    onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono font-medium border border-slate-200 dark:border-slate-700 rounded-xl pl-4 pr-12 py-2.5 bg-white dark:bg-slate-800/90 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 shadow-sm"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs text-slate-400 dark:text-slate-500 font-semibold font-mono">
                    °
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Longitude (Bujur) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.000001"
                    value={longitude}
                    onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs font-mono font-medium border border-slate-200 dark:border-slate-700 rounded-xl pl-4 pr-12 py-2.5 bg-white dark:bg-slate-800/90 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 shadow-sm"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs text-slate-400 dark:text-slate-500 font-semibold font-mono">
                    °
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Map Picker */}
            <LeafletMapPicker
              latitude={latitude}
              longitude={longitude}
              locationName={mapOverlayLabel}
              targetZoom={mapTargetZoom}
              flyToSeq={mapFlyToSeq}
              isGeocoding={isGeocoding}
              onChangeCoordinates={handleCoordinatesChange}
            />
          </div>

          {/* SECTION 3: Jadwal Rencana Keberangkatan & Kepulangan */}
          <div
            className="border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 bg-slate-50/50 dark:bg-slate-800/40"
            data-purpose="operational-schedule-section"
          >
            <div className="border-b border-slate-200/80 dark:border-slate-700/80 pb-3 flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  3. Jadwal Rencana Keberangkatan &amp; Kepulangan
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Estimasi rentang waktu operasional pelaksanaan kegiatan di lokasi survei.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 whitespace-nowrap">
                Durasi Terencana: {durationDays} Hari
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Tanggal Rencana Berangkat <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={plannedDeparture}
                  onChange={(e) => setPlannedDeparture(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Tanggal Rencana Kembali <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={plannedReturn}
                  onChange={(e) => setPlannedReturn(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-sm"
                />
              </div>
            </div>

            <div className="p-3.5 bg-indigo-50/80 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/25 rounded-2xl flex items-start gap-3">
              <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm text-xs font-bold">
                i
              </div>
              <div className="text-xs">
                <span className="font-bold text-slate-900 dark:text-slate-100 block mb-0.5">
                  Durasi Rencana: {durationDays} Hari Kerja
                </span>
                <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                  Jadwal kepulangan fisik bersifat fleksibel dan dicatat saat peralatan tiba kembali
                  di kantor.
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 4: Personel Tim Lapangan */}
          <div className="space-y-5" data-purpose="survey-team-section">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  4. Personel Tim Lapangan
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Data ketua dan seluruh anggota tim survei. NIP anggota bersifat opsional untuk
                  personel non-pegawai atau mitra instansi luar.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-bold whitespace-nowrap">
                Total: {teamMembers.length + 1} Personel
              </span>
            </div>

            {/* Ketua Tim */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/40 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Nama Ketua Tim Lapangan <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                    Ketua Tim
                  </span>
                </div>
                <input
                  type="text"
                  value={leaderName}
                  onChange={(e) => setLeaderName(e.target.value)}
                  className="w-full text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 shadow-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  NIP Ketua Tim <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={leaderNip}
                  onChange={(e) => setLeaderNip(e.target.value)}
                  className="w-full text-xs font-mono font-medium border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 shadow-sm"
                />
              </div>
            </div>

            {/* Dynamic Table: Anggota Tim Survei */}
            <div className="space-y-3">
              <div className="space-y-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Tambah Anggota Tim Survei
                  </label>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Nama anggota wajib diisi; NIP opsional; Instansi default &ldquo;BMKG&rdquo;.
                  </p>
                </div>

                {/* Inline Add Member Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Nama Anggota *"
                    className="lg:col-span-3 text-xs border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <input
                    type="text"
                    value={newMemberNip}
                    onChange={(e) => setNewMemberNip(e.target.value)}
                    placeholder="NIP (Opsional)"
                    className="lg:col-span-3 text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <input
                    type="text"
                    value={newMemberInstitution}
                    onChange={(e) => setNewMemberInstitution(e.target.value)}
                    placeholder="Instansi (Default: BMKG)"
                    className="lg:col-span-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <input
                    type="text"
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value)}
                    placeholder="Peran Penugasan"
                    className="lg:col-span-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="lg:col-span-2 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-xs whitespace-nowrap"
                  >
                    <span>+ Tambah Anggota</span>
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-4 py-3 w-12 text-center">No</th>
                      <th className="px-4 py-3">Nama Anggota</th>
                      <th className="px-4 py-3">NIP (Opsional)</th>
                      <th className="px-4 py-3">Instansi</th>
                      <th className="px-4 py-3">Peran Penugasan</th>
                      <th className="px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {teamMembers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-4 text-center text-slate-400 dark:text-slate-500"
                        >
                          Belum ada anggota tim yang ditambahkan.
                        </td>
                      </tr>
                    ) : (
                      teamMembers.map((member, index) => (
                        <tr
                          key={`${member.memberName}-${index}`}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition"
                        >
                          <td className="px-4 py-3 text-center font-mono text-slate-400 dark:text-slate-500">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">
                            {member.memberName}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                            {member.memberNip || (
                              <span className="text-slate-400 dark:text-slate-500 italic">
                                - (Non-NIP)
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 whitespace-nowrap">
                              {member.institution || 'BMKG'}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                            {member.roleInTeam}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(index)}
                              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 transition"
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

          <div className="h-px bg-slate-200 dark:bg-slate-800 w-full pt-2" />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
            >
              ← Kembali ke Dashboard
            </Link>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveStep1(false)}
                className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-full text-xs flex items-center gap-2 shadow-xs transition disabled:opacity-60 whitespace-nowrap"
              >
                Simpan Draf
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveStep1(true)}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-full text-xs flex items-center gap-2 shadow-sm transition disabled:opacity-60 whitespace-nowrap"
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
