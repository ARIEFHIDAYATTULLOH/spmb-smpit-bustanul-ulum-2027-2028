# BUILD 36 — Prisma Schema Validation & Database Baseline Readiness

BUILD 36 memperkuat jalur persiapan baseline untuk PostgreSQL tanpa mengklaim validasi Prisma runtime ketika dependensi belum terpasang.

## Pemeriksaan baru

- `npm run qa:baseline:readiness`: audit read-only inventaris model/enum, provider PostgreSQL, direktori migrasi aktif, status baseline, keberadaan Prisma CLI lokal, dan package-lock.
- `npm run qa:baseline:readiness -- --strict`: mengembalikan exit code non-zero jika ada blocker atau warning.
- Generator baseline hanya menggunakan Prisma CLI lokal (`node_modules/prisma/build/index.js`). Generator tidak memanggil `npx`, tidak mengunduh paket, dan tidak menghubungi registry.
- SQL hasil generate harus lolos pemeriksaan cakupan setiap model dan enum sebelum dapat dipreview atau dipasang ke folder migrasi.
- Mode `--apply` memerlukan konfirmasi eksplisit melalui environment variable `SPMB_BASELINE_APPLY_CONFIRM=I_HAVE_REVIEWED_AND_APPROVE_BASELINE`.

## Urutan setelah dependency siap

1. Siapkan `package-lock.json` yang dihasilkan npm pada mesin dengan akses registry, lalu tinjau perubahan manifest.
2. Jalankan `npm ci`.
3. Jalankan `npm run db:validate` untuk validasi Prisma CLI yang sesungguhnya.
4. Jalankan `npm run qa:baseline:readiness -- --strict`.
5. Jalankan `npm run db:baseline:preview`, lalu tinjau SQL secara manual.
6. Jalankan `npm run qa:baseline:validate -- <path-sql>` jika ingin validasi ulang file SQL yang disimpan.
7. Hanya jika proyek belum pernah dideploy dan SQL telah disetujui, jalankan perintah apply dari PowerShell:

```powershell
$env:SPMB_BASELINE_APPLY_CONFIRM = "I_HAVE_REVIEWED_AND_APPROVE_BASELINE"
npm run db:baseline:apply
Remove-Item Env:SPMB_BASELINE_APPLY_CONFIRM
```

## Batas keselamatan

- Jangan gunakan `--apply` jika database atau environment mana pun sudah pernah menerima migrasi proyek ini. Rebase histori migrasi memerlukan rencana DBA tersendiri.
- `--apply` hanya mengubah direktori migrasi lokal dan mengarsipkan migrasi incremental; tidak mengubah database PostgreSQL.
- Jangan jalankan `db:deploy` terhadap database produksi sebagai bagian dari instalasi awal. Uji terlebih dahulu pada database QA kosong yang dapat dibuang.
- Pemeriksaan readiness adalah audit statis, bukan pengganti `prisma validate`, `prisma migrate deploy`, atau uji integrasi PostgreSQL.

## Status pada lingkungan build

Pada saat BUILD 36 dibuat, `node_modules/prisma/build/index.js` dan `package-lock.json` belum tersedia. Karena itu Prisma CLI tidak dapat dijalankan, baseline SQL tidak dihasilkan, dan PostgreSQL tidak disentuh. Status ini dilaporkan sebagai blocker, bukan dianggap lulus.
