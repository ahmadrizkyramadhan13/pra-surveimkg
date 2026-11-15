# Panduan Visual & Struktur 11 Layar — Canto Light Enterprise BMKG

1. **Standar Desain Canto Light (`@docs/stitch/`):**
   - Background halaman `#F4F5F7` / `#F8FAFC`, permukaan kartu `#FFFFFF` polos, border `1px solid #ECEEF2` merata di semua sisi, radius `rounded-2xl`, aksen utama Indigo `#4F46E5`.
   - **DILARANG KERAS** memakai garis warna tebal di samping kartu (`border-l-4`).
   - Seluruh halaman dikonversi 1:1 dari struktur HTML & class Tailwind di `@docs/stitch/`.
   - **Navigasi Utama (Left Sidebar Navigation + Slim Top Utility Header):**
     * **Left Sidebar (`w-64`):** Fixed di sisi kiri (`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#ECEEF2]`) pada layar desktop (`lg+`), dan berfungsi sebagai drawer/collapsible pada layar mobile. Item aktif menggunakan teks/ikon `#4F46E5` dengan background `#EEF0FF` (`rounded-xl font-semibold`).
     * **Slim Top Utility Header (`h-16`):** Sticky di atas area konten (`sticky top-0 z-30 bg-[#F4F5F7]/80 backdrop-blur border-b border-[#ECEEF2]`) berisi tombol hamburger mobile, judul halaman aktif/breadcrumb singkat, Quick Demo Switcher, dan badge `Online Sync`.
     * **Offset Konten:** Kontainer utama halaman yang menggunakan `NavbarCanto` wajib memiliki offset kiri `lg:pl-64` (serta `print:pl-0` saat mode cetak) agar konten tidak tertutup sidebar.
2. **Label Badge `SurveyStatus`:**
   - `DRAFT` -> `"Draf Persiapan (DRAFT)"`
   - `POSTPONED` -> `"Ditunda / Alat Terkendala (POSTPONED)"`
   - `WAITING_ADMIN_VERIFY` -> `"Menunggu Verifikasi Admin (WAITING_ADMIN_VERIFY)"`
   - `REVISION_REQUIRED` / `NEEDS_REVISION` -> `"Perlu Revisi (NEEDS_REVISION)"` / `"Perlu Revisi (REVISION_REQUIRED)"`
   - `ON_SURVEY` -> `"Sedang Survei / Berangkat (ON_SURVEY)"`
   - `RETURN_CHECKED` -> `"Ceklis Kembali Diisi (RETURN_CHECKED)"`
   - `COMPLETED` -> `"Selesai / Alat Kembali (COMPLETED)"`
