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
