export type Role = 'USER' | 'ADMIN';

export type SurveyDivision = 'METEOROLOGI' | 'KLIMATOLOGI' | 'GEOFISIKA';
export type SurveyMatra = 'DARAT' | 'LAUT' | 'UDARA';

export const MATRAS_BY_DIVISION: Record<SurveyDivision, SurveyMatra[]> = {
  METEOROLOGI: ['DARAT', 'LAUT', 'UDARA'],
  KLIMATOLOGI: ['DARAT', 'LAUT', 'UDARA'],
  GEOFISIKA: ['DARAT', 'UDARA'],
};

export function parseSurveyMatras(raw?: string | string[] | null): SurveyMatra[] {
  if (Array.isArray(raw)) {
    return raw.filter((m): m is SurveyMatra => m === 'DARAT' || m === 'LAUT' || m === 'UDARA');
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (m): m is SurveyMatra => m === 'DARAT' || m === 'LAUT' || m === 'UDARA'
        );
      }
    } catch {
      return raw
        .split(',')
        .map((m) => m.trim().toUpperCase())
        .filter((m): m is SurveyMatra => m === 'DARAT' || m === 'LAUT' || m === 'UDARA');
    }
  }
  return ['DARAT'];
}

export type SurveyStatus =
  | 'DRAFT'
  | 'POSTPONED'
  | 'WAITING_ADMIN_VERIFY'
  | 'REVISION_REQUIRED'
  | 'NEEDS_REVISION'
  | 'ON_SURVEY'
  | 'RETURN_CHECKED'
  | 'COMPLETED';

export type DocumentType =
  | 'APPROVAL_LETTER'
  | 'BMN_EXIT_PERMIT'
  | 'REQUEST_LETTER'
  | 'PKS_DOCUMENT';

export type PreTestStatus = 'BELUM_DIUJI' | 'LOLOS' | 'TERKENDALA';

export type SupportPreCheckStatus = 'BELUM_DIUJI' | 'SIAP' | 'TERKENDALA';

export type UnitCondition = 'BAIK' | 'RUSAK' | 'HILANG';

export type ReturnCondition = 'BAIK' | 'RUSAK' | 'HILANG';

export type UnitAvailability = 'TERSEDIA' | 'DIPINJAM' | 'DALAM_PERBAIKAN' | 'HILANG';

export interface User {
  id: number;
  nip: string;
  name: string;
  email: string;
  role: Role;
}

export interface Station {
  id: number;
  stationCode: string;
  wmoId?: string | null;
  locationName: string;
  latitude: number;
  longitude: number;
}

export interface MainEquipmentUnit {
  id: number;
  equipmentCode: string;
  bmnNumber?: string | null;
  name: string;
  category: string;
  division: string;
  matra: string;
  photoUrl: string;
  condition: UnitCondition;
  availability: UnitAvailability;
  lastNotes?: string | null;
}

export interface SupportEquipmentCatalog {
  id: number;
  name: string;
  photoUrl: string;
  unit: string;
  totalStock: number;
  availableQty: number;
}

export interface SurveyTeamMember {
  id?: number;
  surveyId?: number;
  memberName: string;
  memberNip?: string | null;
  institution?: string | null;
  roleInTeam: string;
}

export interface SurveyDocument {
  id: number;
  surveyId: number;
  docType: DocumentType;
  documentNumber?: string | null;
  fileUrl?: string | null;
  fileSizeByte?: number | null;
  mimeType?: string | null;
  isUploaded: boolean;
  isVerified: boolean;
  verifiedById?: number | null;
  verifiedAt?: string | null;
  adminNotes?: string | null;
  uploadedAt: string;
}

export interface SurveyMainItem {
  id: number;
  surveyId: number;
  mainUnitId: number;
  preTestStatus: PreTestStatus;
  preTestNotes?: string | null;
  testedById?: number | null;
  testedAt?: string | null;
  testVoltage?: string | null;
  isReturned: boolean;
  returnCondition?: ReturnCondition | null;
  returnNotes?: string | null;
  returnedAt?: string | null;
  mainUnit: MainEquipmentUnit;
  testedBy?: User | null;
}

export interface SurveySupportItem {
  id: number;
  surveyId: number;
  supportCatalogId: number;
  qtyBrought: number;
  preCheckStatus: SupportPreCheckStatus;
  preCheckNotes?: string | null;
  qtyReturnedGood?: number | null;
  qtyDamagedOrLost?: number | null;
  returnNotes?: string | null;
  returnedAt?: string | null;
  supportCatalog: SupportEquipmentCatalog;
}

export interface Survey {
  id: number;
  surveyCode: string;
  title: string;
  division: string;
  matras: string;
  status: SurveyStatus;
  stationId?: number | null;
  station?: Station | null;
  stationCode?: string | null;
  province?: string | null;
  city?: string | null;
  district?: string | null;
  locationDetail?: string | null;
  locationName: string;
  latitude: number;
  longitude: number;
  plannedDeparture: string;
  plannedReturn: string;
  actualDeparture?: string | null;
  returnedAt?: string | null;
  scheduleNotes?: string | null;
  leaderName: string;
  leaderNip?: string | null;
  createdById: number;
  createdBy?: User | null;
  revisionNotes?: string | null;
  verifiedByAdminId?: number | null;
  verifiedByAdmin?: User | null;
  verifiedAt?: string | null;
  returnVerifiedById?: number | null;
  returnVerifiedBy?: User | null;
  returnCompletedAt?: string | null;
  teamMembers?: SurveyTeamMember[];
  documents?: SurveyDocument[];
  mainItems?: SurveyMainItem[];
  supportItems?: SurveySupportItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface DashboardKPI {
  draftAndPostponed: number;
  waitingAdminVerify: number;
  onSurvey: number;
  returnedAndCompleted: number;
  revisionRequired: number;
  total: number;
}

/**
 * Helper penyelarasan status revisi antara skema PRD (`REVISION_REQUIRED`)
 * dan layar prototipe @docs/stitch/ (`NEEDS_REVISION`).
 */
export function isRevisionStatus(status: SurveyStatus | string): boolean {
  return status === 'REVISION_REQUIRED' || status === 'NEEDS_REVISION';
}

export const SURVEY_STATUS_LABELS: Record<SurveyStatus, string> = {
  DRAFT: 'Draf Persiapan',
  POSTPONED: 'Ditunda / Alat Terkendala',
  WAITING_ADMIN_VERIFY: 'Menunggu Verifikasi Admin',
  REVISION_REQUIRED: 'Perlu Revisi',
  NEEDS_REVISION: 'Perlu Revisi',
  ON_SURVEY: 'Sedang Survei',
  RETURN_CHECKED: 'Menunggu Verifikasi Pengembalian',
  COMPLETED: 'Selesai',
};

/** Konfigurasi 4 dokumen persyaratan izin (2 wajib + 2 opsional) - sumber tunggal label di seluruh UI. */
export const DOCUMENT_CONFIG: Array<{
  docType: DocumentType;
  number: number;
  label: string;
  required: boolean;
}> = [
  { docType: 'APPROVAL_LETTER', number: 1, label: 'Surat Persetujuan Unit Kerja', required: true },
  { docType: 'BMN_EXIT_PERMIT', number: 2, label: 'Surat Izin Keluar BMN', required: true },
  { docType: 'REQUEST_LETTER', number: 3, label: 'Surat Permintaan Eksternal', required: false },
  { docType: 'PKS_DOCUMENT', number: 4, label: 'Perjanjian Kerja Sama (PKS)', required: false },
];

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  APPROVAL_LETTER: 'Surat Persetujuan Unit Kerja',
  BMN_EXIT_PERMIT: 'Surat Izin Keluar BMN',
  REQUEST_LETTER: 'Surat Permintaan Eksternal',
  PKS_DOCUMENT: 'Perjanjian Kerja Sama (PKS)',
};

/**
 * Status tampilan siklus survei. Setelah Admin menyetujui (DB: ON_SURVEY), tiket tampil
 * "Disetujui" sampai tanggal rencana berangkat (plannedDeparture) tiba, lalu otomatis
 * tampil "Sedang Survei" hingga pengembalian diselesaikan.
 */
export function isApprovedAwaitingDeparture(
  status: SurveyStatus | string,
  plannedDeparture?: string | null,
  now: number = Date.now()
): boolean {
  if (status !== 'ON_SURVEY' || !plannedDeparture) return false;
  const dep = new Date(plannedDeparture).getTime();
  return !Number.isNaN(dep) && now < dep;
}
