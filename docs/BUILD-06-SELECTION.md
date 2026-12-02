# BUILD 06 — Modul Seleksi dan Penilaian

## Tujuan
Menyediakan pengaturan enam komponen seleksi dan pencatatan nilai calon siswa yang telah lolos verifikasi dokumen.

## Komponen
1. Administrasi (`ADMINISTRATION`)
2. Baca Al-Qur'an (`QURAN_RECITATION`)
3. Wawancara umum (`GENERAL_INTERVIEW`)
4. Tes akademik (`ACADEMIC_TEST`)
5. Wawancara calon murid (`APPLICANT_INTERVIEW`)
6. Wawancara orang tua (`PARENT_INTERVIEW`)

## Fitur
- Enam kategori dibuat otomatis untuk tahun pelajaran aktif ketika modul seleksi dibuka.
- Administrator dapat mengubah nama, nilai maksimal, bobot, status wajib, dan status aktif.
- Jika bobot mulai diisi, seluruh enam bobot wajib diisi dan total harus tepat 100%.
- Verifikator dan administrator dapat memasukkan atau memperbarui nilai serta catatan evaluator.
- Nilai hanya dapat disimpan untuk pendaftar berstatus `VERIFIED` atau `IN_SELECTION`.
- Pendaftar berubah menjadi `IN_SELECTION` ketika nilai pertama disimpan.
- Penyimpanan nilai dicatat di `VerificationLog` dan `AuditLog`.
- Halaman seleksi menampilkan pendaftar maksimal 100 baris pertama.

## Keputusan yang belum ditetapkan sekolah
- Bobot resmi keenam kategori.
- Ambang kelulusan dan rentang nilai.
- Rumus nilai akhir, pembulatan, dan aturan nilai kosong.
- Rubrik/rincian indikator untuk setiap kategori.
- Aturan peringkat, kuota penerimaan, dan kebijakan nilai seri.
- Apakah penilaian perlu lebih dari satu evaluator.

**Penting:** BUILD 06 tidak menghitung nilai akhir, peringkat, atau keputusan diterima/cadangan/tidak diterima. Status `SelectionResult` tidak diubah. Jangan menetapkan keputusan penerimaan berdasarkan nilai mentah pada tahap ini.

## Hak akses
- `SUPER_ADMIN`, `ADMIN`: melihat, input nilai, dan mengubah konfigurasi.
- `VERIFIKATOR`: melihat dan input nilai.
- `PANITIA`: belum diberi akses modul seleksi.

## Endpoint
- `GET /api/admin/selection/components`
- `PUT /api/admin/selection/components` (administrator only)
- `POST /api/admin/selection/scores`

## Pengujian yang masih harus dijalankan
- Prisma format/validate/generate.
- TypeScript, ESLint, production build.
- Integrasi database untuk pembuatan enam komponen dan upsert nilai.
- Uji akses per role dan uji batas nilai.
- Uji browser desktop dan mobile.
