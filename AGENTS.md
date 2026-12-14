# BMKG Pre-Survey Telemetry System — Agent Master Instructions

## 1. Identitas & Batas Sistem
Aplikasi web mandiri (**BMKG Pre-Survey Telemetry System**) menggunakan database MySQL `db_survei`.
- **Tugas Utama:** Mengelola persiapan keberangkatan survei (pilih lokasi di peta Leaflet OSM, isi jadwal rencana & tim, unggah 2 surat izin dengan fitur otomatis terceklis, pilih katalog alat bergambar & uji kesiapan alat, verifikasi keberangkatan oleh Admin) hingga **ceklis pengembalian alat** setelah barang tiba kembali di kantor (`returnedAt`).
- **Batas Tegas (DILARANG DIKERJAKAN DI SINI):**
  1. TIDAK menggunakan Python dan TIDAK mengolah file CSV telemetri/statistik.
  2. TIDAK men-generate Surat Jalan dari sistem dan TIDAK menggunakan PIN TTE BSrE (surat di-upload oleh `USER`, lalu diverifikasi oleh `ADMIN`).
  3. TIDAK membuat SK Kelaikan atau Laporan Hasil Survei PDF.

## 2. Tech Stack
- **Backend:** Node.js, Express.js, Prisma ORM (`prisma/schema.prisma`), MySQL (`db_survei`), Multer (upload PDF/JPG/PNG maks 10 MB), Express-Session + Bcrypt.
- **Frontend:** React 18, TypeScript, Tailwind CSS, `react-leaflet` + `leaflet` (OpenStreetMap gratis, DILARANG memakai Google Maps API berbayar).

## 3. Sembilan Aturan Emas (Wajib Dipatuhi Agen)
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


## 4. Arsitektur Database Tunggal
- `PRA-SURVEIMKG` (port 3001) dan `POST-SURVEIMKG` (port 3002) berbagi satu database `db_survei`. Repo ini adalah **Migration Owner**; `prisma/schema.prisma` memuat domain Pra-Survei dan Pasca-Survei (`post_*`).
- TIDAK ada Push Sync / webhook / endpoint antar-layanan. Tabel `User` & enum `Role` dipakai bersama.
- Autentikasi: token Bearer per-tab (`sessionStorage`) + header `X-Portal`; `/portal/login` hanya USER, `/portal/admin/login` hanya ADMIN.
