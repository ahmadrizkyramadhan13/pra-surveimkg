# Aturan Domain & State Machine — Modul Pra-Survei BMKG (`db_presurvei`)

1. `DRAFT` -> `POSTPONED`: Otomatis saat `USER` menyimpan hasil uji alat di Layar 5 dan terdapat >= 1 alat `TERKENDALA`.
2. `POSTPONED` -> `DRAFT` / `WAITING_ADMIN_VERIFY`: Saat alat yang terkendala diganti atau diuji ulang menjadi `LOLOS` / `SIAP`.
3. `DRAFT` / `POSTPONED` / `REVISION_REQUIRED` / `NEEDS_REVISION` -> `WAITING_ADMIN_VERIFY`: Klik "Ajukan Verifikasi ke Admin" oleh `USER`. Syarat: 0 alat `BELUM_DIUJI`, 0 alat `TERKENDALA`, dan 2 dokumen (`APPROVAL_LETTER` & `BMN_EXIT_PERMIT`) `isUploaded == true`.
4. `WAITING_ADMIN_VERIFY` -> `REVISION_REQUIRED` / `NEEDS_REVISION`: Klik "Kembalikan untuk Revisi" oleh `ADMIN` (wajib mengisi `revisionNotes`).
5. `WAITING_ADMIN_VERIFY` -> `ON_SURVEY`: Klik "Setujui Keberangkatan Survei" oleh `ADMIN` dalam `prisma.$transaction` (cek ulang ketersediaan, bebas bentrok tanggal, potong stok Alat Pendukung, dan ubah Alat Utama ke `DIPINJAM`).
6. `ON_SURVEY` -> `RETURN_CHECKED`: Klik "Simpan & Kirim Ceklis Pengembalian" oleh `USER` (isi `actualDeparture`, `returnedAt`, kondisi kembali Alat Utama `BAIK`/`RUSAK`, dan validasi `qtyReturnedGood + qtyDamagedOrLost == qtyBrought`).
7. `RETURN_CHECKED` -> `COMPLETED`: Klik "Konfirmasi Pengembalian & Tutup Siklus" oleh `ADMIN` dalam `prisma.$transaction` (perbarui kondisi Alat Utama di master, tambah `availableQty` sejumlah `qtyReturnedGood`, dan kurangi `totalStock` sejumlah `qtyDamagedOrLost`).
