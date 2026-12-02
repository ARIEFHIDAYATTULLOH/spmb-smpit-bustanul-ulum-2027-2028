# BUILD 23 — PostgreSQL Transaction Integrity Testing

## Tujuan

Menambahkan harness integrasi PostgreSQL untuk memeriksa perilaku transaksi nyata: rollback seluruh transaksi, commit data terkait, penolakan unique constraint, dan penolakan foreign-key/orphan row. Pengujian ini terpisah dari tes statis dan tidak dijalankan otomatis oleh `npm run test:all`.

## Perintah

```bash
npm run qa:db:transactions
```

Wajib mengatur dua hal secara eksplisit:

- `DATABASE_URL` harus menunjuk database disposable dengan nama mengandung penanda `_test` atau `_qa`, misalnya `sikeu_spmb_test`.
- `SPMB_QA_ALLOW_DATABASE_TESTS=1` sebagai persetujuan eksplisit untuk menjalankan tes yang membuat dan menghapus tabel QA.

Contoh PowerShell:

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST/sikeu_spmb_test?sslmode=require"
$env:SPMB_QA_ALLOW_DATABASE_TESTS = "1"
npm run qa:db:transactions
```

Gunakan database PostgreSQL terpisah yang memang dibuat khusus untuk QA. Jangan pernah memakai database produksi, staging berisi data nyata, atau database operasional sekolah. Harness juga menolak nama database yang tampak seperti `prod`, `production`, `live`, atau `utama`.

## Skenario

1. **Rollback DDL dan data:** membuat tabel unik di dalam transaksi, menulis satu baris, memicu error sentinel, lalu memastikan tabel tidak ada setelah rollback.
2. **Commit dan relasi:** membuat tabel parent-child dengan foreign key dan memastikan baris committed dapat dibaca.
3. **Unique constraint:** mencoba memasukkan nilai unik duplikat dan memastikan operasi ditolak tanpa mengubah data committed.
4. **Foreign-key constraint:** mencoba memasukkan child tanpa parent dan memastikan operasi ditolak serta jumlah data committed tetap sama.

Nama tabel menggunakan suffix acak dan dihapus pada blok cleanup. Bila proses dihentikan paksa, tabel dengan prefix `spmb_qa_` mungkin tertinggal; periksa database QA dan hapus hanya tabel yang dibuat oleh harness ini.

## Batasan

- Tes ini memvalidasi perilaku dasar PostgreSQL dan adapter Prisma pada database QA. Ini bukan pengujian beban, race-condition multi-client, deadlock, atau keseluruhan alur bisnis aplikasi.
- Harness memerlukan dependensi terpasang dan Prisma Client yang telah di-generate.
- Tes integrasi belum dijalankan saat paket ini dibuat karena tidak tersedia kredensial database dan dependensi runtime.
- Review kode BUILD 23 menemukan bahwa pencatatan pembayaran memeriksa agregat nominal dan periode SPP sebelum operasi create. Unique constraint `PaymentSppPeriod(registrationId, monthCode)` melindungi duplikasi periode, tetapi pemeriksaan batas nominal antarpembayaran dapat mengalami race pada permintaan bersamaan. Ini dicatat sebagai risiko yang perlu ditangani dengan transaksi/locking pada build khusus workflow keuangan; harness ini sendiri tidak mengklaim menutup race tersebut.

## Urutan validasi

1. Buat database QA PostgreSQL kosong dan terpisah.
2. Pasang dependensi dan jalankan `npx prisma generate` setelah baseline/migrasi sudah direkonsiliasi.
3. Jalankan `npm run db:validate` dan `npm run qa:schema`.
4. Jalankan `npm run qa:db:transactions` dengan env QA di atas.
5. Jalankan `npm run qa:db` untuk memeriksa status migrasi (read-only).
6. Lanjutkan dengan typecheck, lint, production build, API integration, dan browser E2E.

Jangan menjalankan `prisma migrate deploy` ke database yang berisi data sebelum baseline dan seluruh migrasi ditinjau serta diuji pada salinan disposable.
