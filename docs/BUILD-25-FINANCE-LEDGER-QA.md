# BUILD 25 QA Checklist

- [ ] Prisma validate dan generate
- [ ] Apply migration pada database QA kosong yang sudah punya baseline valid
- [ ] Verify satu pembayaran: satu ledger positif
- [ ] Ulangi request verify: tidak ada duplikasi ledger
- [ ] Void pembayaran verified: satu reversal negatif
- [ ] Ulangi request void: tidak ada reversal kedua
- [ ] Pastikan payment/registration tidak dapat dihapus jika ledger terkait ada
- [ ] Rekonsiliasi seimbang setelah verify dan void
- [ ] Pastikan pembayaran lama terdeteksi sebagai legacy dan tidak auto-backfill
- [ ] Uji role dan module permission pada endpoint reconciliation
