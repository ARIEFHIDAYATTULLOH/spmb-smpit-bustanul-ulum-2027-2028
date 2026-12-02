# BUILD 07 — Hasil Seleksi dan Pengumuman

## Scope
1. Administrator menetapkan hasil individual: Diterima, Cadangan, atau Tidak Diterima.
2. Sistem memeriksa bahwa seluruh komponen seleksi aktif yang wajib telah memiliki nilai.
3. Nilai akhir berbobot dihitung hanya jika seluruh komponen aktif memiliki bobot dan total bobot tepat 100%.
4. Keputusan mengubah status pendaftaran menjadi `ACCEPTED`, `WAITLISTED`, atau `REJECTED`.
5. Administrator menerbitkan pengumuman resmi.
6. Calon siswa mengecek hasil pada `/hasil-seleksi` menggunakan nomor pendaftaran dan NISN.
7. Halaman `/pengumuman` menampilkan pengumuman yang sudah diterbitkan.

## Routes
- `GET /admin/hasil-seleksi`: dashboard penetapan hasil.
- `POST /api/admin/selection/results`: menetapkan/memperbarui keputusan.
- `POST /api/admin/selection/publish`: menerbitkan pengumuman dan membuka hasil yang telah diputuskan.
- `POST /api/public/selection-result`: lookup hasil publik dengan nomor pendaftaran dan NISN.
- `GET /pengumuman`: daftar pengumuman publik.
- `GET /hasil-seleksi`: halaman cek hasil.

## Security and policy
- Penetapan hasil dan publikasi hanya untuk `SUPER_ADMIN` dan `ADMIN`.
- Hasil tidak bisa dilihat publik sebelum `publishedAt` diisi oleh proses publikasi.
- Endpoint publik tidak mengungkap apakah nomor pendaftaran atau NISN yang salah; respons generik digunakan.
- NISN digunakan sebagai verifikasi tambahan dan tidak ditampilkan di hasil publik.
- Tidak ada keputusan kelulusan otomatis, ranking otomatis, atau penentuan kuota otomatis.
- Keputusan sekolah tentang bobot, nilai minimum, kuota, jadwal pengumuman, dan daftar ulang tetap menjadi prasyarat operasional.

## Calculation
For each active component: `(score / maxScore) * weight`. The final score is the sum across active components, rounded to two decimals. This is only calculated if all active components have a non-null weight totaling 100%. Required active components must have scores before the administrator can decide. Optional components without scores contribute zero.

## Validation status
Source and archive structure review only. No dependency installation, Prisma validation, TypeScript check, lint, production build, PostgreSQL integration, or browser E2E has been performed in this build environment.
