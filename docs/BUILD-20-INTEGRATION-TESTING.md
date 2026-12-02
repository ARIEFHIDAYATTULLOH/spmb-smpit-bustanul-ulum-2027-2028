# BUILD 20 — PostgreSQL Integration & Workflow QA

## Tujuan

BUILD 20 menambahkan runner pemeriksaan kesiapan database dan smoke test HTTP yang aman untuk endpoint publik. Skrip tidak membuat data pendaftar, tidak mengubah konfigurasi, dan tidak menjalankan migration secara otomatis.

## Perintah

```bash
# Tes source/static yang sudah ada + regression authorization + kesiapan integrasi
npm run test:all

# Validasi schema Prisma dan baca status migration (tidak menerapkan migration)
npm run qa:db

# Smoke test server yang sudah berjalan
# PowerShell: $env:SPMB_BASE_URL="http://localhost:3000"
# CMD: set SPMB_BASE_URL=http://localhost:3000
npm run qa:http
```

`qa:db` memerlukan `DATABASE_URL`, `DIRECT_URL`, dan dependensi proyek sudah terpasang. `qa:http` memerlukan server yang sudah berjalan. Endpoint health dan opsi pendaftaran dapat merespons 503 jika database belum tersedia; smoke test menerima 503 sebagai respons layanan terdegradasi agar diagnosis dapat dilanjutkan, bukan sebagai bukti aplikasi sehat.

## Urutan pengujian integrasi yang disarankan

1. Buat database PostgreSQL khusus test/staging. Jangan gunakan database produksi.
2. Pastikan `DATABASE_URL` dan `DIRECT_URL` menunjuk ke database test yang sama dan benar.
3. Jalankan `npm ci`, `npm run db:validate`, `npm run qa:db`, `npm run typecheck`, `npm run lint`, dan `npm run build`.
4. Tinjau status migration sebelum menerapkan perubahan. Jangan menjalankan `migrate deploy` sampai baseline skema awal dan urutan migration diverifikasi.
5. Jalankan aplikasi terhadap database test, lalu `npm run qa:http`.
6. Lanjutkan pengujian manual/E2E menggunakan data dummy untuk pendaftaran, verifikasi dokumen, seleksi, publikasi hasil, penagihan, pembayaran, dan daftar ulang.
7. Uji upload dan download R2 menggunakan bucket test terpisah. Jangan unggah dokumen siswa sungguhan saat QA.

## Blocker migration yang harus diselesaikan sebelum migrasi database baru

Pada paket sumber BUILD 19, folder migration hanya berisi perubahan lanjutan BUILD 10–16. Belum ditemukan migration baseline awal yang membuat tabel inti seperti `User`, `AcademicYear`, `Applicant`, dan `Registration`. Karena itu, `prisma migrate status` dapat melaporkan drift atau migration belum diterapkan pada database kosong. BUILD 20 tidak mengarang SQL baseline. Buat dan tinjau baseline dari schema final terhadap database kosong/test terlebih dahulu sebelum menjalankan deployment migration.

BUILD 20 menambahkan `migration_lock.toml` untuk provider PostgreSQL. Ini tidak menggantikan baseline migration.

## Cakupan yang belum diklaim lulus

- Tidak ada koneksi PostgreSQL live pada proses penyusunan paket ini.
- Tidak ada migration yang diterapkan.
- Tidak ada akun admin, data siswa, transaksi, atau file R2 test yang dibuat.
- Belum dilakukan browser E2E atau penetration test.
- Smoke test HTTP hanya menguji respons endpoint publik, bukan seluruh alur bisnis.

## Acceptance checklist untuk tahap staging

- [ ] Prisma schema valid.
- [ ] Baseline migration ditinjau dan dapat diterapkan pada database kosong.
- [ ] Semua migration diterapkan pada database test.
- [ ] Typecheck, lint, dan production build lulus.
- [ ] Health endpoint menunjukkan database connected.
- [ ] Pendaftaran dummy dapat dibuat dan ditemukan.
- [ ] Verifikasi dan revisi dokumen berjalan.
- [ ] Semua enam komponen seleksi dapat diuji dengan bobot valid.
- [ ] Hasil hanya tampil setelah dipublikasikan.
- [ ] Diskon tidak mengurangi komponen pangkal.
- [ ] Pembayaran dan bukti pembayaran dapat diverifikasi.
- [ ] Daftar ulang berjalan sesuai status hasil.
- [ ] Akses setiap role diuji dengan akun berbeda.
- [ ] Upload/download R2 test berhasil.
