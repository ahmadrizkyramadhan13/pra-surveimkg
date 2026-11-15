# Panduan Visual & Struktur 11 Layar — Canto Light Enterprise BMKG

1. **Standar Desain Canto Light (`@docs/stitch/`):**
   - Background halaman `#F4F5F7` / `#F8FAFC`, permukaan kartu `#FFFFFF` polos, border `1px solid #ECEEF2` merata di semua sisi, radius `rounded-2xl`, aksen utama Indigo `#4F46E5`.
   - **DILARANG KERAS** memakai garis warna tebal di samping kartu (`border-l-4`).
   - Seluruh halaman dikonversi 1:1 dari struktur HTML & class Tailwind di `@docs/stitch/`.
2. **Label Badge `SurveyStatus`:**
   - `DRAFT` -> `"Draf Persiapan (DRAFT)"`
   - `POSTPONED` -> `"Ditunda / Alat Terkendala (POSTPONED)"`
   - `WAITING_ADMIN_VERIFY` -> `"Menunggu Verifikasi Admin (WAITING_ADMIN_VERIFY)"`
   - `REVISION_REQUIRED` / `NEEDS_REVISION` -> `"Perlu Revisi (NEEDS_REVISION)"` / `"Perlu Revisi (REVISION_REQUIRED)"`
   - `ON_SURVEY` -> `"Sedang Survei / Berangkat (ON_SURVEY)"`
   - `RETURN_CHECKED` -> `"Ceklis Kembali Diisi (RETURN_CHECKED)"`
   - `COMPLETED` -> `"Selesai / Alat Kembali (COMPLETED)"`
