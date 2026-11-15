# MASTER BLUEPRINT & PLAYBOOK ALL-IN-ONE — BMKG Pre-Survey Telemetry System (v2.0 Final)

Dokumen tunggal ini berisi **seluruh kebutuhan dari hulu ke hilir** untuk membangun aplikasi web mandiri **Modul Pra-Survei BMKG (`db_presurvei`)**:
1. **Bagian 0:** Prompt Auto-Bootstrap (agar Agent Vibe Coding otomatis mengekstrak semua file, menginstal paket, membuat database, menjalankan migrasi, dan menjalankan *seeder* tanpa *copy-paste* manual).
2. **Bagian 1:** Product Requirements Document (PRD) Pra-Survei v2.0 Revisi Final (Keputusan Pak Najib).
3. **Bagian 2:** Kode Utuh `package.json`, `.env`, `.gitignore`, `prisma/schema.prisma`, dan `prisma/seed.ts`.
4. **Bagian 3:** Kode Utuh `AGENTS.md`, `.agent/rules/*`, dan `.agent/workflows/*`.
5. **Bagian 4:** Playbook Vibe Coding Bertahap (Fase F0 s/d F6).

---

## BAGIAN 0 — CARA EKSEKUSI KILAT (TANPA COPY-PASTE MANUAL)

Anda **tidak perlu** menyalin kode `schema.prisma`, `seed.ts`, atau file aturan satu per satu. Cukup lakukan **3 langkah** ini:

1. Buat satu folder kosong bernama `bmkg-presurvei-app` di komputer Anda, lalu buka folder tersebut di **Google Antigravity** (atau Cursor / Windsurf).
2. Simpan/unduh dokumen ini ke dalam folder tersebut dengan nama **`MASTER_PRESURVEI.md`**.
3. Pastikan MySQL (Laragon/XAMPP) sudah menyala, lalu salin dan tempelkan **Prompt Auto-Bootstrap** di bawah ini ke chat Agen:

```text
Baca file `@MASTER_PRESURVEI.md` secara menyeluruh.
Tugas pertamamu adalah melakukan AUTO-BOOTSTRAP proyek dari dokumen tunggal tersebut tanpa mengubah satu pun nama field, enum, atau aturan bisnis:
1. Ekstrak dan buat seluruh file yang ada di BAGIAN 2 dan BAGIAN 3 sesuai path masing-masing:
   - `package.json`
   - `.env` dan `.env.example`
   - `.gitignore`
   - `prisma/schema.prisma`
   - `prisma/seed.ts`
   - `AGENTS.md`
   - `.agent/rules/domain-presurvei.md` (dan salin juga ke `.agents/rules/` jika diperlukan)
   - `.agent/rules/ui-canto.md`
   - `.agent/workflows/cek-aturan.md`
   - `.agent/workflows/fase-selesai.md`
2. Jalankan perintah pembuatan database MySQL `db_presurvei` jika belum ada (`CREATE DATABASE IF NOT EXISTS db_presurvei CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`).
3. Jalankan `npm install`, `npx prisma validate`, `npx prisma migrate dev --name init_db_presurvei`, dan `npx prisma db seed`.
4. Setelah database berhasil ter-seed dengan 4 tiket survei dan katalog alat, laporkan hasilnya dan tunggu perintah saya untuk masuk ke Fase F0.
```

---

## BAGIAN 1 — PRODUCT REQUIREMENTS DOCUMENT (PRD) PRA-SURVEI v2.0 (REVISI FINAL)

### 1.1 Tujuan dan Batas Sistem
* **Nama Sistem:** BMKG Pre-Survey Telemetry System (Sistem Informasi Administrasi, Logistik & Siklus Peralatan Survei BMKG).
* **Database Mandiri:** MySQL (`db_presurvei`) — terpisah dari database sistem Pasca-Survei.
* **Tujuan Utama:** Mengelola seluruh siklus persiapan keberangkatan tim survei hingga pertanggungjawaban pengembalian fisik peralatan di kantor, meliputi:
  1. Penentuan lokasi survei pada peta interaktif (Leaflet.js & OpenStreetMap) beserta jadwal rencana dan susunan personel tim ber-NIP.
  2. Pengunggahan 2 dokumen surat administrasi (**Surat Persetujuan Unit** dan **Surat Izin Keluar Barang BMN / Surat Jalan**) oleh `USER` yang otomatis mencentang status kelengkapan berkas (`isUploaded = true`), untuk kemudian diverifikasi oleh `ADMIN`.
  3. Pemilihan peralatan dari katalog bergambar yang memisahkan **Alat Utama** (sensor/elektronik/laptop: 1 alat = 1 kode unik `equipmentCode`, nomor BMN `bmnNumber` bersifat opsional) dan **Alat Pendukung** (obeng, kunci-kunci, gunting, kabel: tanpa kode unik, dicatat per jumlah unit `qtyBrought`).
  4. Pencatatan hasil uji kesiapan alat pra-keberangkatan dengan aturan penguncian: **apabila terdapat minimal 1 alat yang terkendala, keberangkatan wajib ditunda (`POSTPONED`)** hingga seluruh alat siap.
  5. Pencatatan tanggal barang tiba kembali di kantor (`returnedAt`, jadwal fleksibel mengikuti selesainya kegiatan di lapangan) dan pengisian **Ceklis Pengembalian Alat** oleh `USER` yang dikonfirmasi oleh `ADMIN` (`COMPLETED`).
* **Batas Tegas (Di Luar Lingkup Pra-Survei):**
  1. **Tidak Membuat Surat Jalan Otomatis & Tidak Memakai TTE BSrE:** Surat diterbitkan oleh unit/petugas BMN terkait, lalu file-nya diunggah ke web Pra-Survei.
  2. **Tidak Menggunakan Layanan Python & Tidak Mengolah Data Telemetri:** Pengolahan CSV hasil survei dan pembuatan Laporan PDF hasil survei berada di website Pasca-Survei.

### 1.2 Kontrak Pertukaran Data ke Website Pasca-Survei (`[USULAN v2]`)
Meskipun menggunakan database terpisah, website Pra-Survei menyediakan **1 endpoint antar-layanan (read-only)** yang diamankan dengan token layanan (`Header: X-Service-Token`) pada path `GET /api/public/surveys/:surveyCode/basic` `[USULAN v2]`. Endpoint ini hanya mengirimkan **7 atribut dasar** untuk tiket yang sudah mencapai status minimal `ON_SURVEY`:
1. `surveyCode` (contoh: `SRV-2026-001`)
2. `locationName` (contoh: `"Stasiun Meteorologi Kelas I Kemayoran"`)
3. `latitude` (contoh: `-6.1558`)
4. `longitude` (contoh: `106.8414`)
5. `stationCode` (opsional, contoh: `"ST-MET-KMY-01"`)
6. `plannedDeparture` (ISO-8601 DateTime)
7. `plannedReturn` (ISO-8601 DateTime)

> **Pemisahan Makna Tanggal Kepulangan:** Di database `db_presurvei`, waktu ketika peralatan fisik tiba kembali di kantor dinamai **`returnedAt`** agar tidak rancu dengan atribut `actualReturn` (tanggal selesai pengambilan data lapangan) di sistem Pasca-Survei.

### 1.3 Peran Pengguna (`Role`)
Sesuai keputusan konsultasi pembimbing lapangan (Pak Najib), sistem hanya memiliki **2 peran**:
1. **`USER` (Penguji / Tim Survei):** Membuat tiket survei, memilih titik lokasi peta & tim, mengunggah 2 file surat izin, memilih alat dari katalog bergambar, mengisi hasil uji kesiapan alat, mencetak lembar ceklis A4, serta mengisi tanggal `returnedAt` dan ceklis pengembalian alat setelah kembali ke kantor.
2. **`ADMIN` (Verifikator & Pengelola Katalog):** Mengelola master katalog bergambar (**Alat Utama** & **Alat Pendukung**) dan master stasiun, memverifikasi file surat yang diunggah `USER`, menyetujui atau meminta revisi keberangkatan, serta mengonfirmasi ceklis pengembalian alat.

### 1.4 Tabel Transisi Status Survei (`SurveyStatus`)

| Status Asal | Status Tujuan | Pemicu (Trigger) | Aktor | Syarat Validasi Server |
| :--- | :--- | :--- | :--- | :--- |
| *(Baru)* | `DRAFT` | Klik simpan langkah 1 (Lokasi, Jadwal, Tim) | `USER` | `locationName`, `latitude`, `longitude`, `leaderName`, `leaderNip`, dan `plannedReturn > plannedDeparture` terisi. |
| `DRAFT` / `REVISION_REQUIRED` | `POSTPONED` | Simpan hasil uji kesiapan alat di Layar 5 | `USER` | Terdapat $\ge 1$ baris `SurveyMainItem` berstatus `TERKENDALA` atau `SurveySupportItem` berstatus `TERKENDALA`. |
| `POSTPONED` | `DRAFT` | Perbarui uji alat atau ganti unit yang terkendala | `USER` | Seluruh alat yang sebelumnya `TERKENDALA` telah diganti atau diubah menjadi `LOLOS` / `SIAP`. |
| `DRAFT` / `POSTPONED` / `REVISION_REQUIRED` | `WAITING_ADMIN_VERIFY` | Klik tombol **"Ajukan Verifikasi ke Admin"** di Layar 6 / Layar 7 | `USER` | 1. Minimal 1 alat terdaftar.<br>2. Tidak ada alat berstatus `BELUM_DIUJI` maupun `TERKENDALA` (100% `LOLOS` / `SIAP`).<br>3. Kedua dokumen (`APPROVAL_LETTER` & `BMN_EXIT_PERMIT`) telah terunggah (`isUploaded == true`). |
| `WAITING_ADMIN_VERIFY` | `REVISION_REQUIRED` | Klik tombol **"Kembalikan untuk Revisi"** di Layar 8 | `ADMIN` | Wajib mengisi `revisionNotes` (alasan penolakan dokumen/daftar alat). |
| `WAITING_ADMIN_VERIFY` | `ON_SURVEY` | Klik tombol **"Setujui Keberangkatan Survei"** di Layar 8 | `ADMIN` | Dalam 1 `prisma.$transaction`:<br>1. Kedua dokumen `isVerified == true`.<br>2. Cek ulang semua `MainEquipmentUnit` berstatus `TERSEDIA` & `BAIK` dan **tidak bentrok tanggal** dengan survei lain yang berstatus `ON_SURVEY`.<br>3. Cek ulang `availableQty >= qtyBrought` pada semua `SupportEquipmentCatalog`.<br>4. Set Alat Utama menjadi `DIPINJAM` dan kurangi `availableQty` Alat Pendukung. |
| `ON_SURVEY` | `RETURN_CHECKED` | Klik tombol **"Simpan & Kirim Ceklis Pengembalian"** di Layar 10 | `USER` | 1. `actualDeparture` dan `returnedAt` terisi (`returnedAt >= actualDeparture`).<br>2. Semua `SurveyMainItem` memiliki `returnCondition` (`BAIK` / `RUSAK`; jika `RUSAK` wajib isi `returnNotes`).<br>3. Semua `SurveySupportItem` memenuhi rumus $\text{qtyReturnedGood} + \text{qtyDamagedOrLost} = \text{qtyBrought}$ (jika $\text{qtyDamagedOrLost} > 0$, wajib isi `returnNotes`). |
| `RETURN_CHECKED` | `COMPLETED` | Klik tombol **"Konfirmasi Pengembalian & Tutup Siklus"** di Layar 11 | `ADMIN` | Dalam 1 `prisma.$transaction`:<br>1. Alat Utama kembali `BAIK` $\rightarrow$ `condition = BAIK, availability = TERSEDIA`.<br>2. Alat Utama kembali `RUSAK` $\rightarrow$ `condition = RUSAK, availability = DALAM_PERBAIKAN`.<br>3. Alat Pendukung $\rightarrow$ `availableQty += qtyReturnedGood` dan `totalStock -= qtyDamagedOrLost`. |

### 1.5 Spesifikasi Fungsional 11 Layar Aplikasi

1. **Layar 1 — Login Sistem (`Auth/Login.tsx`):**
   * Input `email` atau `nip` dan `password`. Menyediakan opsi tombol *Quick Demo Switcher* (di lingkungan pengembangan) untuk berganti cepat antara akun `USER` (*Budi Santoso, S.Tr.*) dan `ADMIN` (*Ahmad Rizky Ramadhan*).
2. **Layar 2 — Dashboard Pra-Survei (`Dashboard/Index.tsx`):**
   * 4 Kartu KPI (*Draf & Ditunda*, *Menunggu Verifikasi Admin*, *Sedang Survei di Lapangan*, *Ceklis Kembali & Selesai*).
   * Daftar kartu survei bergaya *Canto Clean White* (tanpa aksen `border-l-4`) dengan tombol aksi kontekstual.
3. **Layar 3 — Langkah 1: Lokasi Peta Interaktif, Jadwal Rencana & Tim (`Survey/Step1LocationTeam.tsx`):**
   * `surveyCode` otomatis (`SRV-YYYY-NNN`), `title`, pemilih opsional `stationCode` dari tabel `Station`, input wajib `locationName`, `latitude`, `longitude` yang terhubung ke peta interaktif **Leaflet.js + OpenStreetMap**.
   * Input wajib `plannedDeparture` dan `plannedReturn` ($\text{plannedReturn} > \text{plannedDeparture}$).
   * Input `leaderName`, `leaderNip`, serta daftar dinamis `SurveyTeamMember` (`memberName` dan `memberNip` wajib berdampingan).
4. **Layar 4 — Langkah 2: Upload 2 Dokumen Surat Auto-Ceklis (`Survey/Step2UploadLetters.tsx`):**
   * Slot 1: `Surat Persetujuan dari Unit (APPROVAL_LETTER)`.
   * Slot 2: `Surat Izin Keluar Barang BMN / Surat Jalan (BMN_EXIT_PERMIT)`.
   * Begitu file PDF/JPG/PNG (maks. 10 MB) berhasil diunggah, otomatis menampilkan centang hijau `"✓ Terunggah (Otomatis Terceklis - isUploaded: true)"`.
5. **Layar 5 — Langkah 3: Katalog Alat Bergambar & Uji Kesiapan (`Survey/Step3EquipmentTest.tsx`):**
   * Setiap item yang baru ditambahkan memiliki status awal **`BELUM_DIUJI`** (`preTestStatus = BELUM_DIUJI` untuk Alat Utama, `preCheckStatus = BELUM_DIUJI` untuk Alat Pendukung). Semua item wajib diuji sebelum bisa diajukan.
   * **Tabel A — Alat Utama (Sensor/Elektronik/Laptop):** Menampilkan foto (`photoUrl`), `name`, `category`, `equipmentCode` (1 alat = 1 kode unik), `bmnNumber` (opsional), pilihan `BELUM_DIUJI | LOLOS | TERKENDALA`, dan `preTestNotes`.
   * **Tabel B — Alat Pendukung (Obeng, Kunci-kunci, Gunting, Kabel):** Menampilkan foto (`photoUrl`), `name`, `availableQty`, input `qtyBrought`, dan pilihan `BELUM_DIUJI | SIAP | TERKENDALA`.
   * Jika ada $\ge 1$ item berstatus `TERKENDALA`, tampilkan banner peringatan dan simpan status survei sebagai **`POSTPONED`**.
6. **Layar 6 — Langkah 4: Tinjau & Ajukan Verifikasi ke Admin (`Survey/Step4ReviewSubmit.tsx`):**
   * Menampilkan rangkuman lengkap langkah 1–3. Tombol **"Ajukan Verifikasi ke Admin"** aktif apabila kedua surat sudah `isUploaded == true` dan 100% alat berstatus `LOLOS` / `SIAP`.
7. **Layar 7 — Detail Revisi Pengajuan (`Survey/RevisionDetail.tsx` — Aktor: `USER`):**
   * Ditampilkan saat tiket berstatus `REVISION_REQUIRED`. Menampilkan `revisionNotes` dari `ADMIN` beserta catatan per dokumen (`adminNotes`), tombol pintasan untuk mengunggah ulang surat di Langkah 2 atau memperbaiki daftar alat di Langkah 3, serta tombol **"Ajukan Ulang ke Admin"**.
8. **Layar 8 — Panel Verifikasi Keberangkatan (`Admin/VerifyDeparture.tsx` — Aktor: `ADMIN`):**
   * Menampilkan berkas surat yang diunggah `USER` dengan tombol toggle `"✓ Tandai Terverifikasi (isVerified: true)"`.
   * Menampilkan kotak **Pemeriksaan Otomatis Ketersediaan & Bentrok Jadwal** sebelum Admin menekan tombol **"Setujui Keberangkatan Survei (`ON_SURVEY`)"** atau **"Kembalikan untuk Revisi (`REVISION_REQUIRED`)"**.
9. **Layar 8a — Cetak Lembar Ceklis Keberangkatan A4 (`Survey/PrintChecklistA4.tsx`):**
   * Halaman siap cetak ukuran ISO A4 yang memuat tabel Alat Utama (per kode unik) dan Alat Pendukung (per jumlah unit) beserta kolom kotak centang fisik `[ ] Cek Keluar` dan `[ ] Cek Kembali`.
10. **Layar 9 — Status Keberangkatan Disetujui (`Survey/DepartureApproved.tsx` — Aktor: `USER`):**
    * Ringkasan tiket berstatus `ON_SURVEY`, tautan unduh surat yang telah diverifikasi Admin, dan tombol **"Barang Tiba di Kantor -> Isi Ceklis Pengembalian Alat"**.
11. **Layar 10 — Form Ceklis Pengembalian Alat (`Return/UserReturnChecklist.tsx` — Aktor: `USER`):**
    * Input `actualDeparture`, `returnedAt` (tanggal barang tiba di kantor), dan `scheduleNotes`.
    * Tabel Ceklis Kembali Alat Utama per kode unik (`returnCondition`: `BAIK` atau `RUSAK`, wajib `returnNotes` jika `RUSAK`).
    * Tabel Ceklis Kembali Alat Pendukung per jumlah unit dengan validasi $\text{qtyReturnedGood} + \text{qtyDamagedOrLost} = \text{qtyBrought}$.
12. **Layar 11 — Konfirmasi Pengembalian Alat & Manajemen Katalog Master (`Admin/ConfirmReturnAndCatalog.tsx` — Aktor: `ADMIN`):**
    * **Panel Atas (Konfirmasi Ceklis Kembali):** Menampilkan hasil pengisian `USER` pada tiket `RETURN_CHECKED`, pratinjau perubahan status kode Alat Utama (`BAIK` $\rightarrow$ `TERSEDIA`, `RUSAK` $\rightarrow$ `RUSAK & DALAM_PERBAIKAN`) dan stok Alat Pendukung (`availableQty += qtyReturnedGood`, `totalStock -= qtyDamagedOrLost`), serta tombol **"Konfirmasi Pengembalian & Tutup Siklus (`COMPLETED`)"**.
    * **Panel Bawah (CRUD Master Katalog Bergambar & Riwayat Audit):** Tabel untuk menambah/mengedit katalog **Alat Utama** dan **Alat Pendukung** beserta unggah foto (`photoUrl`) dan tab pemantauan `AuditLog`.

### 1.6 Kebutuhan Non-Fungsional & Daftar `[PERLU KONFIRMASI]`
* **Kebutuhan Non-Fungsional:**
  1. **Batas Unggah Berkas:** Maksimal `10 MB` per file. Dokumen surat hanya menerima `.pdf`, `.jpg`, `.jpeg`, `.png`; foto katalog menerima `.jpg`, `.jpeg`, `.png`, `.webp`.
  2. **Jejak Audit (`AuditLog`):** Seluruh aksi transisi status survei, pemotongan/pengembalian stok, dan perubahan kondisi kode Alat Utama wajib dicatat ke tabel `AuditLog` beserta `actorId`, `beforeJson`, `afterJson`, dan `createdAt`.
  3. **Keamanan & Backup:** Kata sandi disimpan dengan *hash* `bcrypt`, endpoint mutasi dilindungi middleware sesi & pemeriksaan `Role`, dan database `db_presurvei` mendukung *scheduled dump* harian (`mysqldump`).
* **Daftar Hal yang Perlu Dikonfirmasi Lebih Lanjut (`[PERLU KONFIRMASI]`):**
  1. **`[PERLU KONFIRMASI — BARANG HABIS PAKAI MURNI]`:** Apabila tim membawa item yang murni habis terpakai di lapangan (seperti *Cable Ties* atau *Grease* yang tidak kembali utuh), apakah item tersebut dimasukkan ke kategori **Alat Pendukung** dengan `qtyDamagedOrLost` sebagai jumlah yang terpakai (sehingga mengurangi `totalStock` otomatis), atau tidak perlu dimasukkan ke ceklis pengembalian? *(Saat ini sistem mengakomodasinya melalui pengurangan `totalStock` sebesar `qtyDamagedOrLost` dengan catatan alasan).*
  2. **`[PERLU KONFIRMASI — ALAT UTAMA HILANG DI LAPANGAN]`:** Saat ini pilihan kondisi kepulangan Alat Utama adalah `BAIK` atau `RUSAK` sesuai rekaman diskusi Pak Najib. Jika di kemudian hari terjadi kasus 1 unit Alat Utama **hilang** di lapangan, apakah cukup ditandai `RUSAK` dengan catatan `"HILANG"` pada `returnNotes`, atau perlu nilai enum ketiga `HILANG`?

---

## BAGIAN 2 — KODE UTUH KONFIGURASI, SKEMA PRISMA & SEEDER (`db_presurvei`)

### FILE: `package.json`
```json
{
  "name": "bmkg-presurvei-app",
  "version": "2.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/server/app.ts",
    "build": "tsc --noEmit && vite build",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "db:validate": "prisma validate",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev --name init_db_presurvei",
    "db:seed": "prisma db seed",
    "db:studio": "prisma studio"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  },
  "dependencies": {
    "@prisma/client": "^5.20.0",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "express-session": "^1.18.0",
    "leaflet": "^1.9.4",
    "lucide-react": "^0.446.0",
    "multer": "^1.4.5-lts.1",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-leaflet": "^4.2.1",
    "react-router-dom": "^6.26.2"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/express-session": "^1.18.0",
    "@types/leaflet": "^1.9.12",
    "@types/multer": "^1.4.12",
    "@types/node": "^20.14.0",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.47",
    "prisma": "^5.20.0",
    "supertest": "^7.0.0",
    "@types/supertest": "^6.0.2",
    "tailwindcss": "^3.4.13",
    "tsx": "^4.19.0",
    "typescript": "^5.5.4",
    "vite": "^5.4.8",
    "vitest": "^2.1.1"
  }
}
```

### FILE: `.env` (dan salin juga sebagai `.env.example`)
```dotenv
# Database Mandiri Modul Pra-Survei BMKG (MySQL)
DATABASE_URL="mysql://root:@localhost:3306/db_presurvei"

# Konfigurasi Server & Sesi
PORT=3001
APP_URL="http://localhost:3001"
SESSION_SECRET="bmkg-presurvei-session-secret-key-2026"

# Token Layanan untuk Endpoint Sinkronisasi Dasar ke Website Pasca-Survei [USULAN v2]
INTER_SERVICE_TOKEN="bmkg-sync-presurvei-to-postsurvei-token-2026"

# Batas Maksimal Upload File (10 MB)
MAX_UPLOAD_SIZE_MB=10
```

### FILE: `.gitignore`
```gitignore
node_modules/
dist/
build/
.vite/
.env
.env.local
public/uploads/documents/*
!public/uploads/documents/.gitkeep
npm-debug.log*
.DS_Store
Thumbs.db
```

### FILE: `prisma/schema.prisma`
```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  USER   // Penguji alat & Tim Survei
  ADMIN  // Verifikator surat, persetujuan, & pengelola katalog
}

enum SurveyStatus {
  DRAFT                 // Baru dibuat, alat/surat belum lengkap
  POSTPONED             // Ditunda karena ada >= 1 alat berstatus TERKENDALA
  WAITING_ADMIN_VERIFY  // 100% alat LOLOS/SIAP & 2 surat terunggah, diajukan ke Admin
  REVISION_REQUIRED     // Dikembalikan oleh Admin karena surat/data perlu diperbaiki
  ON_SURVEY             // Disetujui Admin, stok dipotong, tim sedang di lapangan
  RETURN_CHECKED        // Barang tiba di kantor (returnedAt), ceklis kembali diisi USER
  COMPLETED             // Pengembalian dikonfirmasi Admin, stok & status alat diperbarui
}

enum DocumentType {
  APPROVAL_LETTER  // Surat Persetujuan dari Unit
  BMN_EXIT_PERMIT  // Surat Izin Keluar Barang BMN / Surat Jalan
}

enum PreTestStatus {
  BELUM_DIUJI // Default awal: wajib diubah sebelum pengajuan
  LOLOS       // Alat Utama siap berangkat
  TERKENDALA  // Alat Utama bermasalah -> memicu status POSTPONED
}

enum SupportPreCheckStatus {
  BELUM_DIUJI // Default awal: wajib diubah sebelum pengajuan
  SIAP        // Alat Pendukung siap sesuai jumlah
  TERKENDALA  // Alat Pendukung kurang/bermasalah -> memicu status POSTPONED
}

enum UnitCondition {
  BAIK
  RUSAK
}

enum UnitAvailability {
  TERSEDIA
  DIPINJAM
  DALAM_PERBAIKAN
}

model User {
  id                     Int                @id @default(autoincrement())
  nip                    String             @unique
  name                   String
  email                  String             @unique
  passwordHash           String
  role                   Role               @default(USER)
  isActive               Boolean            @default(true)
  createdAt              DateTime           @default(now())
  updatedAt              DateTime           @updatedAt

  createdSurveys         Survey[]           @relation("SurveyCreator")
  verifiedDepartureList  Survey[]           @relation("DepartureAdminVerifier")
  verifiedReturnList     Survey[]           @relation("ReturnAdminVerifier")
  verifiedDocuments      SurveyDocument[]
  testedMainItems        SurveyMainItem[]
  auditLogs              AuditLog[]
}

model Station {
  id           Int      @id @default(autoincrement())
  stationCode  String   @unique
  wmoId        String?  @unique
  locationName String
  latitude     Float
  longitude    Float
  createdAt    DateTime @default(now())

  surveys      Survey[]
}

model MainEquipmentUnit {
  id            Int              @id @default(autoincrement())
  equipmentCode String           @unique // Wajib: 1 alat = 1 kode unik
  bmnNumber     String?                  // Opsional (tidak wajib)
  name          String
  category      String
  photoUrl      String
  condition     UnitCondition    @default(BAIK)
  availability  UnitAvailability @default(TERSEDIA)
  lastNotes     String?          @db.Text
  createdAt     DateTime         @default(now())
  updatedAt     DateTime         @updatedAt

  surveyUsages  SurveyMainItem[]
}

model SupportEquipmentCatalog {
  id           Int                 @id @default(autoincrement())
  name         String              @unique
  photoUrl     String
  unit         String              @default("Unit")
  totalStock   Int
  availableQty Int
  createdAt    DateTime            @default(now())
  updatedAt    DateTime            @updatedAt

  surveyUsages SurveySupportItem[]
}

model Survey {
  id                  Int                 @id @default(autoincrement())
  surveyCode          String              @unique
  title               String
  status              SurveyStatus        @default(DRAFT)

  stationId           Int?
  station             Station?            @relation(fields: [stationId], references: [id])
  stationCode         String?
  locationName        String
  latitude            Float
  longitude           Float

  plannedDeparture    DateTime
  plannedReturn       DateTime

  actualDeparture     DateTime?
  returnedAt          DateTime?
  scheduleNotes       String?             @db.Text

  leaderName          String
  leaderNip           String
  createdById         Int
  createdBy           User                @relation("SurveyCreator", fields: [createdById], references: [id])

  revisionNotes       String?             @db.Text

  verifiedByAdminId   Int?
  verifiedByAdmin     User?               @relation("DepartureAdminVerifier", fields: [verifiedByAdminId], references: [id])
  verifiedAt          DateTime?

  returnVerifiedById  Int?
  returnVerifiedBy    User?               @relation("ReturnAdminVerifier", fields: [returnVerifiedById], references: [id])
  returnCompletedAt   DateTime?

  teamMembers         SurveyTeamMember[]
  documents           SurveyDocument[]
  mainItems           SurveyMainItem[]
  supportItems        SurveySupportItem[]

  createdAt           DateTime            @default(now())
  updatedAt           DateTime            @updatedAt

  @@index([status])
  @@index([plannedDeparture, plannedReturn])
}

model SurveyTeamMember {
  id         Int    @id @default(autoincrement())
  surveyId   Int
  memberName String
  memberNip  String
  roleInTeam String @default("Anggota Tim")

  survey     Survey @relation(fields: [surveyId], references: [id], onDelete: Cascade)

  @@unique([surveyId, memberNip])
}

model SurveyDocument {
  id             Int          @id @default(autoincrement())
  surveyId       Int
  docType        DocumentType
  documentNumber String?
  fileUrl        String
  fileSizeByte   Int?
  mimeType       String?
  isUploaded     Boolean      @default(true)
  isVerified     Boolean      @default(false)
  verifiedById   Int?
  verifiedAt     DateTime?
  adminNotes     String?      @db.Text
  uploadedAt     DateTime     @default(now())

  survey         Survey       @relation(fields: [surveyId], references: [id], onDelete: Cascade)
  verifiedBy     User?        @relation(fields: [verifiedById], references: [id])

  @@unique([surveyId, docType])
}

model SurveyMainItem {
  id              Int               @id @default(autoincrement())
  surveyId        Int
  mainUnitId      Int

  preTestStatus   PreTestStatus     @default(BELUM_DIUJI)
  preTestNotes    String?           @db.Text
  testedById      Int?
  testedAt        DateTime?

  isReturned      Boolean           @default(false)
  returnCondition UnitCondition?
  returnNotes     String?           @db.Text
  returnedAt      DateTime?

  survey          Survey            @relation(fields: [surveyId], references: [id], onDelete: Cascade)
  mainUnit        MainEquipmentUnit @relation(fields: [mainUnitId], references: [id])
  testedBy        User?             @relation(fields: [testedById], references: [id])

  @@unique([surveyId, mainUnitId])
}

model SurveySupportItem {
  id               Int                     @id @default(autoincrement())
  surveyId         Int
  supportCatalogId Int

  qtyBrought       Int
  preCheckStatus   SupportPreCheckStatus   @default(BELUM_DIUJI)
  preCheckNotes    String?                 @db.Text

  qtyReturnedGood  Int?
  qtyDamagedOrLost Int?                    @default(0)
  returnNotes      String?                 @db.Text
  returnedAt       DateTime?

  survey           Survey                  @relation(fields: [surveyId], references: [id], onDelete: Cascade)
  supportCatalog   SupportEquipmentCatalog @relation(fields: [supportCatalogId], references: [id])

  @@unique([surveyId, supportCatalogId])
}

model AuditLog {
  id         Int      @id @default(autoincrement())
  actorId    Int
  action     String
  entity     String
  entityId   String
  beforeJson Json?
  afterJson  Json?
  ipAddress  String?
  createdAt  DateTime @default(now())

  actor      User     @relation(fields: [actorId], references: [id])

  @@index([entity, entityId])
}
```

### FILE: `prisma/seed.ts`
```typescript
import {
  PrismaClient,
  Role,
  SurveyStatus,
  DocumentType,
  PreTestStatus,
  SupportPreCheckStatus,
  UnitCondition,
  UnitAvailability,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai proses seeding database mandiri db_presurvei...');

  const dummyHash = '$2b$10$EpRnTzVlqHNP0.fUbXUwSOyuiXe/QLSUG6xNekdHgTGmrpHEfIoxm';

  const userBudi = await prisma.user.upsert({
    where: { nip: '199104102015031004' },
    update: {},
    create: {
      nip: '199104102015031004',
      name: 'Budi Santoso, S.Tr.',
      email: 'budi.santoso@bmkg.go.id',
      passwordHash: dummyHash,
      role: Role.USER,
    },
  });

  const userKevin = await prisma.user.upsert({
    where: { nip: '199408142019021002' },
    update: {},
    create: {
      nip: '199408142019021002',
      name: 'Johanes Kevin, S.Tr.Inst',
      email: 'johanes.kevin@bmkg.go.id',
      passwordHash: dummyHash,
      role: Role.USER,
    },
  });

  const adminAhmad = await prisma.user.upsert({
    where: { nip: '199905222026031001' },
    update: {},
    create: {
      nip: '199905222026031001',
      name: 'Ahmad Rizky Ramadhan',
      email: 'ahmad.rizky@bmkg.go.id',
      passwordHash: dummyHash,
      role: Role.ADMIN,
    },
  });

  const stKemayoran = await prisma.station.upsert({
    where: { stationCode: 'ST-MET-KMY-01' },
    update: {},
    create: {
      stationCode: 'ST-MET-KMY-01',
      wmoId: 'WMO-96745',
      locationName: 'Stasiun Meteorologi Kelas I Kemayoran',
      latitude: -6.1558,
      longitude: 106.8414,
    },
  });

  const stKepSeribu = await prisma.station.upsert({
    where: { stationCode: 'ST-GEO-KPS-02' },
    update: {},
    create: {
      stationCode: 'ST-GEO-KPS-02',
      wmoId: 'WMO-96743',
      locationName: 'Stasiun Geofisika Kepulauan Seribu',
      latitude: -5.7447,
      longitude: 106.6133,
    },
  });

  const stPriok = await prisma.station.upsert({
    where: { stationCode: 'ST-MAR-PRK-03' },
    update: {},
    create: {
      stationCode: 'ST-MAR-PRK-03',
      wmoId: 'WMO-96741',
      locationName: 'Stasiun Meteorologi Maritim Tanjung Priok',
      latitude: -6.1075,
      longitude: 106.8805,
    },
  });

  const stBogor = await prisma.station.upsert({
    where: { stationCode: 'ST-KLI-BGR-04' },
    update: {},
    create: {
      stationCode: 'ST-KLI-BGR-04',
      wmoId: 'WMO-96753',
      locationName: 'Stasiun Klimatologi Jawa Barat (Bogor)',
      latitude: -6.5519,
      longitude: 106.7561,
    },
  });

  const mainEquipmentSeed = [
    {
      equipmentCode: 'CAL-TH-01',
      bmnNumber: '3.08.01.04.001',
      name: 'Vaisala HMP155 Thermo-Hygrometer',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/vaisala-hmp155.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'BAR-02-DIG',
      bmnNumber: null,
      name: 'Barometer Digital Vaisala PTB330',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/vaisala-ptb330.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'LPT-FLD-04',
      bmnNumber: '3.10.01.02.004',
      name: 'Laptop Akuisisi Data Lapangan Rugged',
      category: 'Laptop & Komputer',
      photoUrl: '/images/catalog/laptop-rugged.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'ANM-ULTR-05',
      bmnNumber: '3.08.01.04.005',
      name: 'Ultrasonic Anemometer Gill WindSonic',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/gill-windsonic.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'AWS-DATALOG-12',
      bmnNumber: null,
      name: 'Data Logger Campbell Scientific CR1000X',
      category: 'Elektronik Akuisisi',
      photoUrl: '/images/catalog/cr1000x-logger.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'PYR-SOL-01',
      bmnNumber: null,
      name: 'Pyranometer Sensor Radiasi Surya CMP11',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/pyranometer-cmp11.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
      lastNotes: 'Kubah kaca berembun saat pengecekan terakhir.',
    },
  ];

  const mainUnits: Record<string, number> = {};
  for (const item of mainEquipmentSeed) {
    const record = await prisma.mainEquipmentUnit.upsert({
      where: { equipmentCode: item.equipmentCode },
      update: { availability: item.availability, condition: item.condition },
      create: item,
    });
    mainUnits[item.equipmentCode] = record.id;
  }

  const supportSeed = [
    {
      name: 'Obeng Presisi Set',
      photoUrl: '/images/catalog/obeng-set.svg',
      unit: 'Unit',
      totalStock: 30,
      availableQty: 20,
    },
    {
      name: 'Kunci Pas & Tang Kombinasi',
      photoUrl: '/images/catalog/kunci-pas-set.svg',
      unit: 'Set',
      totalStock: 16,
      availableQty: 12,
    },
    {
      name: 'Gunting & Kabel Ekstensi Lapangan',
      photoUrl: '/images/catalog/kabel-gunting.svg',
      unit: 'Roll',
      totalStock: 20,
      availableQty: 15,
    },
  ];

  const supportCatalog: Record<string, number> = {};
  for (const item of supportSeed) {
    const record = await prisma.supportEquipmentCatalog.upsert({
      where: { name: item.name },
      update: { totalStock: item.totalStock, availableQty: item.availableQty },
      create: item,
    });
    supportCatalog[item.name] = record.id;
  }

  // Tiket 1: SRV-2026-001 (ON_SURVEY)
  const survey1 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-001' },
    update: {},
    create: {
      surveyCode: 'SRV-2026-001',
      title: 'Kalibrasi & Interkomparasi Sensor AWS Stasiun Kemayoran',
      status: SurveyStatus.ON_SURVEY,
      stationId: stKemayoran.id,
      stationCode: stKemayoran.stationCode,
      locationName: stKemayoran.locationName,
      latitude: stKemayoran.latitude,
      longitude: stKemayoran.longitude,
      plannedDeparture: new Date('2026-03-01T07:30:00+07:00'),
      plannedReturn: new Date('2026-03-05T17:00:00+07:00'),
      actualDeparture: new Date('2026-03-01T07:30:00+07:00'),
      leaderName: userBudi.name,
      leaderNip: userBudi.nip,
      createdById: userBudi.id,
      verifiedByAdminId: adminAhmad.id,
      verifiedAt: new Date('2026-02-28T15:30:00+07:00'),
    },
  });

  const teamMembers1 = [
    { memberName: 'Johanes Kevin, S.Tr.Inst', memberNip: '199408142019021002', roleInTeam: 'Teknisi Uji Alat' },
    { memberName: 'Rizwan Pratama, A.Md.Inst', memberNip: '199601112020121003', roleInTeam: 'Anggota Tim' },
    { memberName: 'Nadia Putri, S.Tr.Met', memberNip: '199707212021032005', roleInTeam: 'Anggota Tim' },
  ];
  for (const m of teamMembers1) {
    await prisma.surveyTeamMember.upsert({
      where: { surveyId_memberNip: { surveyId: survey1.id, memberNip: m.memberNip } },
      update: {},
      create: { surveyId: survey1.id, ...m },
    });
  }

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey1.id, docType: DocumentType.APPROVAL_LETTER } },
    update: {},
    create: {
      surveyId: survey1.id,
      docType: DocumentType.APPROVAL_LETTER,
      documentNumber: 'SP-UNIT/BMKG/II/2026/014',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      fileSizeByte: 1258291,
      mimeType: 'application/pdf',
      isUploaded: true,
      isVerified: true,
      verifiedById: adminAhmad.id,
      verifiedAt: new Date('2026-02-28T15:30:00+07:00'),
    },
  });

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey1.id, docType: DocumentType.BMN_EXIT_PERMIT } },
    update: {},
    create: {
      surveyId: survey1.id,
      docType: DocumentType.BMN_EXIT_PERMIT,
      documentNumber: 'SIK-BMN/BMKG/2026/091',
      fileUrl: '/uploads/documents/Surat_Izin_Keluar_BMN_091.pdf',
      fileSizeByte: 1887436,
      mimeType: 'application/pdf',
      isUploaded: true,
      isVerified: true,
      verifiedById: adminAhmad.id,
      verifiedAt: new Date('2026-02-28T15:30:00+07:00'),
    },
  });

  for (const code of ['CAL-TH-01', 'BAR-02-DIG', 'LPT-FLD-04']) {
    await prisma.surveyMainItem.upsert({
      where: { surveyId_mainUnitId: { surveyId: survey1.id, mainUnitId: mainUnits[code] } },
      update: {},
      create: {
        surveyId: survey1.id,
        mainUnitId: mainUnits[code],
        preTestStatus: PreTestStatus.LOLOS,
        preTestNotes: 'Lolos pengecekan fungsi laboratorium sebelum keberangkatan.',
        testedById: userBudi.id,
        testedAt: new Date('2026-02-28T10:00:00+07:00'),
      },
    });
  }

  const supportUsage1 = [
    { name: 'Obeng Presisi Set', qty: 10 },
    { name: 'Kunci Pas & Tang Kombinasi', qty: 4 },
    { name: 'Gunting & Kabel Ekstensi Lapangan', qty: 5 },
  ];
  for (const s of supportUsage1) {
    await prisma.surveySupportItem.upsert({
      where: { surveyId_supportCatalogId: { surveyId: survey1.id, supportCatalogId: supportCatalog[s.name] } },
      update: {},
      create: {
        surveyId: survey1.id,
        supportCatalogId: supportCatalog[s.name],
        qtyBrought: s.qty,
        preCheckStatus: SupportPreCheckStatus.SIAP,
        preCheckNotes: 'Jumlah fisik perkakas lengkap.',
      },
    });
  }

  // Tiket 2: SRV-2026-002 (WAITING_ADMIN_VERIFY)
  const survey2 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-002' },
    update: {},
    create: {
      surveyCode: 'SRV-2026-002',
      title: 'Pemeliharaan & Kalibrasi Sensor Cuaca Kepulauan Seribu',
      status: SurveyStatus.WAITING_ADMIN_VERIFY,
      stationId: stKepSeribu.id,
      stationCode: stKepSeribu.stationCode,
      locationName: stKepSeribu.locationName,
      latitude: stKepSeribu.latitude,
      longitude: stKepSeribu.longitude,
      plannedDeparture: new Date('2026-03-10T08:00:00+07:00'),
      plannedReturn: new Date('2026-03-14T17:00:00+07:00'),
      leaderName: userKevin.name,
      leaderNip: userKevin.nip,
      createdById: userKevin.id,
    },
  });

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey2.id, docType: DocumentType.APPROVAL_LETTER } },
    update: {},
    create: {
      surveyId: survey2.id,
      docType: DocumentType.APPROVAL_LETTER,
      documentNumber: 'SP-UNIT/BMKG/III/2026/021',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      isUploaded: true,
      isVerified: false,
    },
  });

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey2.id, docType: DocumentType.BMN_EXIT_PERMIT } },
    update: {},
    create: {
      surveyId: survey2.id,
      docType: DocumentType.BMN_EXIT_PERMIT,
      documentNumber: 'SIK-BMN/BMKG/2026/104',
      fileUrl: '/uploads/documents/Surat_Izin_Keluar_BMN_091.pdf',
      isUploaded: true,
      isVerified: false,
    },
  });

  await prisma.surveyMainItem.upsert({
    where: { surveyId_mainUnitId: { surveyId: survey2.id, mainUnitId: mainUnits['ANM-ULTR-05'] } },
    update: {},
    create: {
      surveyId: survey2.id,
      mainUnitId: mainUnits['ANM-ULTR-05'],
      preTestStatus: PreTestStatus.LOLOS,
      preTestNotes: 'Transduser ultrasonik normal.',
      testedById: userKevin.id,
      testedAt: new Date(),
    },
  });

  // Tiket 3: SRV-2026-003 (POSTPONED)
  const survey3 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-003' },
    update: {},
    create: {
      surveyCode: 'SRV-2026-003',
      title: 'Inspeksi Sensor Radiasi & AWS Maritim Tanjung Priok',
      status: SurveyStatus.POSTPONED,
      stationId: stPriok.id,
      stationCode: stPriok.stationCode,
      locationName: stPriok.locationName,
      latitude: stPriok.latitude,
      longitude: stPriok.longitude,
      plannedDeparture: new Date('2026-03-18T08:00:00+07:00'),
      plannedReturn: new Date('2026-03-20T17:00:00+07:00'),
      leaderName: userBudi.name,
      leaderNip: userBudi.nip,
      createdById: userBudi.id,
    },
  });

  await prisma.surveyMainItem.upsert({
    where: { surveyId_mainUnitId: { surveyId: survey3.id, mainUnitId: mainUnits['PYR-SOL-01'] } },
    update: {},
    create: {
      surveyId: survey3.id,
      mainUnitId: mainUnits['PYR-SOL-01'],
      preTestStatus: PreTestStatus.TERKENDALA,
      preTestNotes: 'Kubah kaca berembun dan respon tegangan tidak stabil. Menunggu penggantian silica gel & uji ulang.',
      testedById: userBudi.id,
      testedAt: new Date(),
    },
  });

  // Tiket 4: SRV-2026-004 (REVISION_REQUIRED)
  await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-004' },
    update: {},
    create: {
      surveyCode: 'SRV-2026-004',
      title: 'Pengecekan Akuisisi Data Klimatologi Bogor',
      status: SurveyStatus.REVISION_REQUIRED,
      stationId: stBogor.id,
      stationCode: stBogor.stationCode,
      locationName: stBogor.locationName,
      latitude: stBogor.latitude,
      longitude: stBogor.longitude,
      plannedDeparture: new Date('2026-03-22T08:00:00+07:00'),
      plannedReturn: new Date('2026-03-25T17:00:00+07:00'),
      leaderName: userBudi.name,
      leaderNip: userBudi.nip,
      createdById: userBudi.id,
      revisionNotes:
        'File Surat Izin Keluar BMN buram dan halaman kedua terpotong. Mohon unggah ulang scan PDF yang jelas.',
    },
  });

  console.log('✅ Seeding db_presurvei selesai! 4 Tiket Survei, Katalog Alat Utama & Pendukung siap digunakan.');
}

main()
  .catch((e) => {
    console.error('❌ Gagal menjalankan seeder db_presurvei:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

---

## BAGIAN 3 — FILE FONDASI AGEN ANTIGRAVITY (`AGENTS.md`, `rules`, `workflows`)

### FILE: `AGENTS.md`
```markdown
# BMKG Pre-Survey Telemetry System — Agent Master Instructions

## 1. Identitas & Batas Sistem
Aplikasi web mandiri (**BMKG Pre-Survey Telemetry System**) menggunakan database MySQL `db_presurvei`.
- **Tugas Utama:** Mengelola persiapan keberangkatan survei (pilih lokasi di peta Leaflet OSM, isi jadwal rencana & tim, unggah 2 surat izin dengan fitur otomatis terceklis, pilih katalog alat bergambar & uji kesiapan alat, verifikasi keberangkatan oleh Admin) hingga **ceklis pengembalian alat** setelah barang tiba kembali di kantor (`returnedAt`).
- **Batas Tegas (DILARANG DIKERJAKAN DI SINI):**
  1. TIDAK menggunakan Python dan TIDAK mengolah file CSV telemetri/statistik.
  2. TIDAK men-generate Surat Jalan dari sistem dan TIDAK menggunakan PIN TTE BSrE (surat di-upload oleh `USER`, lalu diverifikasi oleh `ADMIN`).
  3. TIDAK membuat SK Kelaikan atau Laporan Hasil Survei PDF.

## 2. Tech Stack
- **Backend:** Node.js, Express.js, Prisma ORM (`prisma/schema.prisma`), MySQL (`db_presurvei`), Multer (upload PDF/JPG/PNG maks 10 MB), Express-Session + Bcrypt.
- **Frontend:** React 18, TypeScript, Tailwind CSS, `react-leaflet` + `leaflet` (OpenStreetMap gratis, DILARANG memakai Google Maps API berbayar).

## 3. Sepuluh Aturan Emas (Wajib Dipatuhi Agen)
1. **Jangan Ubah Nama Field Skema:** Patuhi 100% nama tabel, kolom, dan enum di `prisma/schema.prisma`.
2. **Hanya 2 Peran (`Role`):** `USER` (Penguji / Tim Survei) dan `ADMIN` (Verifikator & Pengelola Katalog).
3. **Alat Utama vs Alat Pendukung:**
   - `MainEquipmentUnit` (Sensor/Elektronik/Laptop): 1 unit = 1 kode unik (`equipmentCode`), kolom `bmnNumber` bersifat **OPSIONAL (nullable)**, wajib memiliki `photoUrl`.
   - `SupportEquipmentCatalog` (Obeng/Kunci/Gunting/Kabel): Tanpa kode unik per barang, dicatat berdasarkan jumlah unit (`qtyBrought`), wajib memiliki `photoUrl`.
4. **Status Awal Uji Alat & Aturan Tunda (`POSTPONED`):**
   - Saat alat ditambahkan ke survei, default status adalah `BELUM_DIUJI`.
   - Semua alat wajib sudah diuji sebelum diajukan ke Admin.
   - Jika terdapat minimal 1 Alat Utama berstatus `TERKENDALA` atau Alat Pendukung berstatus `TERKENDALA`, keberangkatan **wajib ditunda** (`Survey.status = POSTPONED`) dan tombol pengajuan ke Admin dikunci.
5. **Upload 2 Surat = Otomatis Terceklis:**
   - Hanya ada 2 dokumen surat: `APPROVAL_LETTER` dan `BMN_EXIT_PERMIT`.
   - Saat `USER` berhasil mengunggah file, sistem otomatis menetapkan `isUploaded = true` (tercentang hijau), namun tetap butuh verifikasi `ADMIN` (`isVerified = true`) sebelum berangkat.
6. **Transaksi Atomik Persetujuan Keberangkatan (`ADMIN`):**
   - Saat `ADMIN` menyetujui keberangkatan (`WAITING_ADMIN_VERIFY` -> `ON_SURVEY`), jalankan `prisma.$transaction` yang memeriksa ulang: (a) kedua surat `isVerified == true`, (b) tidak ada Alat Utama yang `availability != TERSEDIA`, `condition != BAIK`, atau bentrok tanggal (`plannedDeparture` s/d `plannedReturn`) dengan survei lain yang berstatus `ON_SURVEY`, dan (c) `availableQty >= qtyBrought` untuk seluruh Alat Pendukung. Jika valid, ubah Alat Utama menjadi `DIPINJAM` dan potong `availableQty` Alat Pendukung.
7. **Jadwal Kepulangan Fleksibel (`returnedAt`):**
   - Gunakan atribut `returnedAt` untuk mencatat tanggal barang tiba kembali di kantor.
8. **Rumus Ceklis Kembali Alat Pendukung & Alat Utama:**
   - Pada Alat Utama: dicek per `equipmentCode` (`returnCondition`: `BAIK` atau `RUSAK`). Jika `RUSAK`, `returnNotes` wajib diisi.
   - Pada Alat Pendukung: server wajib memvalidasi `qtyReturnedGood + qtyDamagedOrLost === qtyBrought`. Jika `qtyDamagedOrLost > 0`, `returnNotes` wajib diisi.
9. **Transaksi Atomik Konfirmasi Pengembalian (`ADMIN` -> `COMPLETED`):**
   - Saat `ADMIN` mengonfirmasi ceklis kembali (`RETURN_CHECKED` -> `COMPLETED`), jalankan `prisma.$transaction`:
     * Alat Utama yang `returnCondition == BAIK` diubah menjadi `condition = BAIK, availability = TERSEDIA`.
     * Alat Utama yang `returnCondition == RUSAK` diubah di tabel master `MainEquipmentUnit` menjadi `condition = RUSAK, availability = DALAM_PERBAIKAN`.
     * Alat Pendukung: `availableQty` ditambah sebesar `qtyReturnedGood`, dan jika `qtyDamagedOrLost > 0` maka `totalStock` dikurangi sebesar `qtyDamagedOrLost`.
10. **Endpoint Antar-Layanan Berpengaman Token:**
    - Endpoint `GET /api/public/surveys/:surveyCode/basic` wajib memeriksa header `X-Service-Token` (`process.env.INTER_SERVICE_TOKEN`) dan hanya mengembalikan 7 atribut: `surveyCode`, `locationName`, `latitude`, `longitude`, `stationCode`, `plannedDeparture`, `plannedReturn`.
```

### FILE: `.agent/rules/domain-presurvei.md`
```markdown
# Aturan Domain & State Machine — Modul Pra-Survei BMKG (`db_presurvei`)

1. `DRAFT` -> `POSTPONED`: Otomatis saat `USER` menyimpan hasil uji alat di Layar 5 dan terdapat >= 1 alat `TERKENDALA`.
2. `POSTPONED` -> `DRAFT` / `WAITING_ADMIN_VERIFY`: Saat alat yang terkendala diganti atau diuji ulang menjadi `LOLOS` / `SIAP`.
3. `DRAFT` / `POSTPONED` / `REVISION_REQUIRED` -> `WAITING_ADMIN_VERIFY`: Klik "Ajukan Verifikasi ke Admin" oleh `USER`. Syarat: 0 alat `BELUM_DIUJI`, 0 alat `TERKENDALA`, dan 2 dokumen (`APPROVAL_LETTER` & `BMN_EXIT_PERMIT`) `isUploaded == true`.
4. `WAITING_ADMIN_VERIFY` -> `REVISION_REQUIRED`: Klik "Kembalikan untuk Revisi" oleh `ADMIN` (wajib mengisi `revisionNotes`).
5. `WAITING_ADMIN_VERIFY` -> `ON_SURVEY`: Klik "Setujui Keberangkatan Survei" oleh `ADMIN` dalam `prisma.$transaction` (cek ulang ketersediaan, bebas bentrok tanggal, potong stok Alat Pendukung, dan ubah Alat Utama ke `DIPINJAM`).
6. `ON_SURVEY` -> `RETURN_CHECKED`: Klik "Simpan & Kirim Ceklis Pengembalian" oleh `USER` (isi `actualDeparture`, `returnedAt`, kondisi kembali Alat Utama `BAIK`/`RUSAK`, dan validasi `qtyReturnedGood + qtyDamagedOrLost == qtyBrought`).
7. `RETURN_CHECKED` -> `COMPLETED`: Klik "Konfirmasi Pengembalian & Tutup Siklus" oleh `ADMIN` dalam `prisma.$transaction` (perbarui kondisi Alat Utama di master, tambah `availableQty` sejumlah `qtyReturnedGood`, dan kurangi `totalStock` sejumlah `qtyDamagedOrLost`).
```

### FILE: `.agent/rules/ui-canto.md`
```markdown
# Panduan Visual & Struktur 11 Layar — Canto Light Enterprise BMKG

1. **Standar Desain Canto Light:**
   - Background halaman `#F4F5F7`, permukaan kartu `#FFFFFF` polos, border `1px solid #ECEEF2` merata di semua sisi, radius `rounded-2xl`, aksen utama Indigo `#4F46E5`.
   - **DILARANG KERAS** memakai garis warna tebal di samping kartu (`border-l-4`).
   - Gunakan **Top Navigation Bar** tinggi `64px` full-width tanpa sidebar kiri.
2. **Label Badge `SurveyStatus`:**
   - `DRAFT` -> `"Draf Persiapan (DRAFT)"`
   - `POSTPONED` -> `"Ditunda / Alat Terkendala (POSTPONED)"`
   - `WAITING_ADMIN_VERIFY` -> `"Menunggu Verifikasi Admin (WAITING_ADMIN_VERIFY)"`
   - `REVISION_REQUIRED` -> `"Perlu Revisi (REVISION_REQUIRED)"`
   - `ON_SURVEY` -> `"Sedang Survei / Berangkat (ON_SURVEY)"`
   - `RETURN_CHECKED` -> `"Ceklis Kembali Diisi (RETURN_CHECKED)"`
   - `COMPLETED` -> `"Selesai / Alat Kembali (COMPLETED)"`
```

### FILE: `.agent/workflows/cek-aturan.md`
```markdown
---
description: Audit kepatuhan kode Pra-Survei terhadap PRD v2.0 dan Keputusan Pak Najib
---
Periksa seluruh kode proyek dan laporkan dalam bentuk tabel:
1. Hanya ada 2 Role (`USER` dan `ADMIN`).
2. Tidak ada fitur generate Surat Jalan otomatis maupun input PIN TTE BSrE.
3. `MainEquipmentUnit.bmnNumber` bersifat opsional (nullable), sedangkan `equipmentCode` dan `photoUrl` wajib.
4. Aturan `POSTPONED` aktif bila ada >= 1 alat `TERKENDALA` dan menolak pengajuan bila masih ada `BELUM_DIUJI`.
5. Rumus ceklis kembali memeriksa `qtyReturnedGood + qtyDamagedOrLost === qtyBrought` dan transaksi Admin (`COMPLETED`) memperbarui kode Alat Utama yang `RUSAK` serta mengurangi `totalStock` Alat Pendukung yang rusak/hilang.
6. Tidak ada class `border-l-4` pada komponen kartu UI.
```

### FILE: `.agent/workflows/fase-selesai.md`
```markdown
---
description: Validasi akhir fase, jalankan typecheck & test, lalu siapkan pesan commit Git
---
1. Jalankan `npm run db:validate` dan `npm run typecheck`.
2. Jalankan `npm run test` dan pastikan 100% lulus.
3. Jalankan `/cek-aturan` pada file yang baru dibuat/diubah.
4. Berikan ringkasan perubahan dan saran perintah `git commit`.
```

---

## BAGIAN 4 — PLAYBOOK VIBE CODING BERTAHAP (FASE F0 s/d F6)

Setelah Anda menjalankan **Prompt Auto-Bootstrap** pada **Bagian 0**, lanjutkan membangun aplikasi sampai tuntas dengan menempelkan prompt per fase di bawah ini ke Antigravity (gunakan **Planning Mode**):

### FASE F0 — Server Express, Vite React, Aset Katalog Placeholder, & Upload Middleware
```text
Jalankan Fase F0 sesuai `@MASTER_PRESURVEI.md`:
1. Buat server Express TypeScript di `src/server/app.ts` + singleton Prisma di `src/server/prisma.ts` + pencatat `AuditLog` di `src/server/services/auditService.ts` + middleware upload Multer (`PDF/JPG/PNG` maks 10 MB) di `src/server/middleware/upload.ts`.
2. Buat konfigurasi frontend Vite + React + Tailwind CSS di `src/client/`.
3. Buat 9 file gambar SVG/ilustrasi alat di `public/images/catalog/` dan 2 file PDF contoh surat di `public/uploads/documents/` sesuai path yang ada di `prisma/seed.ts` agar seluruh foto katalog dan link surat langsung tampil tanpa broken link.
4. Buat endpoint `GET /api/health` beserta 1 pengujian Vitest untuk memastikan server dan koneksi Prisma ke `db_presurvei` berjalan normal.
```

### FASE F1 — Autentikasi 2 Peran (`USER` & `ADMIN`), Shell Canto Light, Dashboard (Layar 1 & 2), & Cetak Ceklis A4 (Layar 8a)
```text
Jalankan Fase F1 sesuai `@MASTER_PRESURVEI.md`:
1. Buat autentikasi session (`USER` dan `ADMIN`) beserta tombol Quick Demo Switcher di navbar untuk berpindah cepat antara `USER` (Budi Santoso - NIP `199104102015031004`) dan `ADMIN` (Ahmad Rizky Ramadhan - NIP `199905222026031001`).
2. Buat `NavbarCanto.tsx` (Top Navigation Bar 64px tanpa sidebar kiri) dan `StatusBadge.tsx` (kartu putih bersih tanpa `border-l-4`).
3. Buat Layar 1 (`Login.tsx`), Layar 2 (`Dashboard/Index.tsx` dengan 4 KPI + daftar 4 tiket hasil seeder + panduan 4 langkah), dan Layar 8a (`PrintChecklistA4.tsx` ukuran ISO A4 dengan Tabel Alat Utama per kode & Tabel Alat Pendukung per jumlah + kolom centang fisik `[ ] Cek Keluar` dan `[ ] Cek Kembali`).
```

### FASE F2 — Form Wizard `USER` Langkah 1 & 2: Lokasi Peta Leaflet OSM, Jadwal, Tim (Layar 3) & Upload 2 Surat Auto-Ceklis (Layar 4)
```text
Jalankan Fase F2 sesuai `@MASTER_PRESURVEI.md`:
1. Buat Layar 3 (`Step1LocationTeam.tsx` + `LeafletMapPicker.tsx`): peta interaktif OpenStreetMap dengan marker yang bisa diklik/digeser, dropdown opsional `stationCode` dari tabel `Station`, input wajib `locationName`, `latitude`, `longitude`, `plannedDeparture`, `plannedReturn` (`plannedReturn > plannedDeparture`), serta input `leaderName`, `leaderNip`, dan daftar dinamis `SurveyTeamMember` (`memberName` & `memberNip` berdampingan).
2. Buat Layar 4 (`Step2UploadLetters.tsx`): tepat 2 kartu upload (`APPROVAL_LETTER` dan `BMN_EXIT_PERMIT`) yang begitu file PDF/JPG/PNG diunggah langsung mencentang `isUploaded = true` ("✓ Terunggah - Otomatis Terceklis").
```

### FASE F3 — Form Wizard `USER` Langkah 3 & 4: Katalog Bergambar, Uji Alat, Aturan Tunda `POSTPONED` (Layar 5), Tinjau (Layar 6), & Layar Revisi (Layar 7)
```text
Jalankan Fase F3 sesuai `@MASTER_PRESURVEI.md`:
1. Buat Layar 5 (`Step3EquipmentTest.tsx`): pemilih katalog bergambar (`photoUrl` 48x48px) yang terbagi atas Tabel A (`Alat Utama` per `equipmentCode` unik, `bmnNumber` opsional, `preTestStatus`: `BELUM_DIUJI | LOLOS | TERKENDALA`) dan Tabel B (`Alat Pendukung` per `qtyBrought`, `preCheckStatus`: `BELUM_DIUJI | SIAP | TERKENDALA`). Jika ada >= 1 alat `TERKENDALA`, ubah status survei ke `POSTPONED` dan kunci pengajuan ke Admin.
2. Buat Layar 6 (`Step4ReviewSubmit.tsx`) dengan tombol "Ajukan Verifikasi ke Admin" (`WAITING_ADMIN_VERIFY`).
3. Buat Layar 7 (`RevisionDetail.tsx`) untuk menampilkan `revisionNotes` dari Admin saat tiket berstatus `REVISION_REQUIRED` beserta tombol perbaikan surat/alat dan "Ajukan Ulang ke Admin".
```

### FASE F4 — Panel Verifikasi Keberangkatan `ADMIN` (Layar 8 — Transaksi Atomik & Anti-Bentrok) & Layar Status Berangkat `USER` (Layar 9)
```text
Jalankan Fase F4 sesuai `@MASTER_PRESURVEI.md`:
1. Buat Layar 8 (`Admin/VerifyDeparture.tsx` khusus `ADMIN`): verifikasi 2 file surat (`isVerified = true`), panel pemeriksaan otomatis ketersediaan & bebas bentrok tanggal Alat Utama serta kecukupan stok Alat Pendukung, tombol "Kembalikan untuk Revisi (`REVISION_REQUIRED`)", dan tombol "Setujui Keberangkatan Survei (`ON_SURVEY`)" yang berjalan di dalam `prisma.$transaction` (tanpa PIN TTE BSrE).
2. Buat Layar 9 (`Survey/DepartureApproved.tsx`) untuk menampilkan status keberangkatan aktif (`ON_SURVEY`), unduh surat terverifikasi, cetak ceklis A4, dan tombol menuju Form Ceklis Pengembalian Alat.
```

### FASE F5 — Ceklis Pengembalian Alat `USER` (Layar 10) & Konfirmasi Pengembalian + CRUD Katalog Bergambar `ADMIN` (Layar 11)
```text
Jalankan Fase F5 sesuai `@MASTER_PRESURVEI.md`:
1. Buat Layar 10 (`Return/UserReturnChecklist.tsx` untuk `USER`): input `actualDeparture`, `returnedAt` (tanggal barang tiba di kantor), `scheduleNotes`, tabel ceklis kembali Alat Utama per kode unik (`BAIK` / `RUSAK`, wajib catatan jika `RUSAK`), dan tabel ceklis kembali Alat Pendukung dengan validasi `qtyReturnedGood + qtyDamagedOrLost === qtyBrought` (`RETURN_CHECKED`).
2. Buat Layar 11 (`Admin/ConfirmReturnAndCatalog.tsx` untuk `ADMIN`):
   - Panel Atas: konfirmasi pengembalian alat (`COMPLETED`) dalam `prisma.$transaction` yang memperbarui kode Alat Utama (`BAIK` -> `TERSEDIA`, `RUSAK` -> `RUSAK & DALAM_PERBAIKAN`), menambah `availableQty` sejumlah `qtyReturnedGood`, dan mengurangi `totalStock` sejumlah `qtyDamagedOrLost`.
   - Panel Bawah: CRUD Master Katalog Bergambar (`MainEquipmentUnit` & `SupportEquipmentCatalog`) beserta upload foto alat.
```

### FASE F6 — Endpoint Sinkronisasi ke Pasca-Survei (`X-Service-Token`), Viewer `AuditLog`, & Pengujian End-to-End
```text
Jalankan Fase F6 (Penutup) sesuai `@MASTER_PRESURVEI.md`:
1. Buat endpoint `GET /api/public/surveys/:surveyCode/basic` yang diamankan dengan header `X-Service-Token` (`process.env.INTER_SERVICE_TOKEN`) dan mengembalikan 7 atribut kontrak bersama (`surveyCode`, `locationName`, `latitude`, `longitude`, `stationCode`, `plannedDeparture`, `plannedReturn`).
2. Tambahkan tab pemantauan `AuditLog` di halaman Admin.
3. Buat pengujian otomatis (Vitest + Supertest) yang menguji siklus penuh dari `DRAFT` -> `POSTPONED` -> `WAITING_ADMIN_VERIFY` -> `REVISION_REQUIRED` -> `ON_SURVEY` -> `RETURN_CHECKED` -> `COMPLETED`, lalu jalankan `/cek-aturan` dan `/fase-selesai`.
```