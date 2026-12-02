# BUILD 09 — Master Tarif, Potongan Khusus, dan Diskon Pelunasan

**Tanggal:** 17 November 2026  
**Status:** SOURCE IMPLEMENTED — runtime validation pending

## Aturan bisnis yang dikunci

1. Tarif dasar ditentukan oleh satu dari 22 level pekerjaan orang tua.
2. Tarif per level berisi SPP bulanan, biaya bangunan, dan biaya pangkal.
3. Nominal tarif tidak diisi oleh pengembang. Administrator sekolah mengonfigurasinya per tahun pelajaran.
4. Potongan khusus hanya boleh satu jenis pada satu calon siswa/tagihan. Jika lebih dari satu kriteria dipilih, sistem memilih prioritas dengan angka terkecil.
5. Potongan khusus hanya mengurangi SPP 12 bulan dan bangunan. Pangkal tidak pernah dipotong.
6. Diskon pelunasan boleh diterapkan setelah potongan khusus, hanya pada sisa SPP dan bangunan.
7. Diskon pelunasan hanya berhak berlaku jika SPP 12 bulan, bangunan, dan pangkal seluruhnya lunas.
8. Potongan khusus dan diskon pelunasan masing-masing mendukung nominal tetap atau persentase. Nilai persentase dan nominal masih dikonfigurasi oleh sekolah.

## 22 level pekerjaan

- Anak Guru/Staff BU
- Pelaksana A, B, C
- Staff/Kasie A, B, C
- Kabag/Officer A, B, C
- Assistant Manager A, B, C
- Manager A, B, C
- Senior Manager A, B, C
- Umum A, B, C

## Implementasi

- `OccupationLevel`: master 22 level pekerjaan.
- `FeeTariff`: tarif per tahun pelajaran, unit `SMP_IT_BU`, dan level pekerjaan. Tarif awal dibuat belum dikonfigurasi (nol dan `isConfigured=false`).
- `SpecialDiscountPolicy`: jenis potongan khusus, prioritas, nilai SPP dan bangunan terpisah, tipe nominal/persentase, kebutuhan bukti, dan status aktif.
- `SettlementDiscountPolicy`: pengaturan diskon pelunasan SPP dan bangunan.
- `ApplicantFeeProfile`: hasil penetapan level dan potongan khusus saat wawancara orang tua.
- `FeeAssessment`: snapshot nominal tarif dan potongan untuk menjaga riwayat dari perubahan master berikutnya.
- API admin konfigurasi: `GET/PUT /api/admin/finance/config`.
- API penetapan dan simulasi: `POST /api/admin/finance/assessment`.
- Halaman pengaturan: `/admin/keuangan`.

## Cara kerja perhitungan

1. SPP kotor = tarif SPP bulanan × 12.
2. Sistem menghitung potongan khusus SPP dan bangunan dari tarif kotor masing-masing.
3. Jika beberapa potongan khusus dinyatakan memenuhi syarat, hanya potongan aktif dengan prioritas terkecil yang diterapkan.
4. Pangkal tetap sama dengan tarif awal.
5. Sistem menghitung simulasi diskon pelunasan pada sisa SPP dan bangunan setelah potongan khusus.
6. `amountDueAfterSpecial` adalah tagihan sebelum diskon pelunasan.
7. `amountDueIfSettled` adalah simulasi jumlah akhir jika syarat pelunasan dipenuhi.

**Penting:** pada BUILD 09 diskon pelunasan masih berupa simulasi, belum menjadi pengurang tagihan resmi. Modul pembayaran dan verifikasi lunas belum dibangun. Diskon baru boleh diterapkan ke tagihan final setelah modul pembayaran dapat memverifikasi SPP 12 bulan, bangunan, dan pangkal lunas.

## Batasan dan keputusan yang masih menunggu sekolah

- Nominal tarif untuk 22 level.
- Jenis potongan final, urutan prioritas resmi, nilai SPP/bangunan, serta persyaratan bukti tiap potongan.
- Nilai diskon pelunasan untuk SPP dan bangunan, termasuk apakah nominal/persentasenya berbeda per komponen.
- Validasi bukti kelayakan potongan oleh petugas. BUILD 09 menerima daftar kriteria yang dinyatakan memenuhi syarat oleh petugas dan memilih prioritas tertinggi; proses unggah/verifikasi bukti potongan belum dibuat.
- Konfigurasi unit saat ini `SMP_IT_BU`; perlu ditinjau jika aplikasi diperluas ke unit lain.

## Validasi

- Pemeriksaan struktur dan source assertions dilakukan saat pembuatan paket.
- `npm install`, `prisma format`, `prisma validate`, `prisma generate`, typecheck, lint, production build, migrasi PostgreSQL, dan uji integrasi belum dijalankan karena dependensi dan koneksi database belum disiapkan di lingkungan ini.
- Tidak ada klaim bahwa BUILD 09 sudah lolos runtime.

## Langkah setelah ekstraksi

1. Siapkan environment dan PostgreSQL sesuai `.env.example`.
2. Jalankan `npm ci`.
3. Jalankan `npm run db:format` dan `npm run db:validate`.
4. Jalankan `npm run db:generate`.
5. Buat migrasi database melalui `npm run db:migrate` pada database pengembangan.
6. Jalankan `npm run typecheck`, `npm run lint`, dan `npm run build`.
7. Uji konfigurasi 22 tarif, prioritas potongan, pembatasan komponen, dan simulasi diskon pelunasan di database uji.
