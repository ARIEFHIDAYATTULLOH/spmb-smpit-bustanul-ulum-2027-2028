# BUILD-42 - Git Workflow SOP

## 1. Tujuan
Menetapkan prosedur version control dan backup project SPMB 2027/2028 menggunakan Git dan GitHub.

## 2. Repository
- Local: E:\SPMB\BUILD-42
- Remote: https://github.com/ARIEFHIDAYATTULLOH/spmb-smpit-bustanul-ulum-2027-2028.git
- Branch utama: master
- Visibility: Private

## 3. Pemeriksaan sebelum commit
Jalankan:

- git status
- git diff --check
- git diff

Periksa perubahan dan pastikan tidak ada password, token, API key, file .env, database lokal, atau data sensitif.

## 4. Prosedur commit
Setelah perubahan dinyatakan aman:

- git add -A
- git status
- git diff --cached --check
- git diff --cached

Periksa kembali file yang akan disimpan.

Jika sudah benar:

- git commit -m "build: deskripsi perubahan"

Gunakan pesan commit yang menjelaskan perubahan sebenarnya.

## 5. Upload ke GitHub
Jalankan:

- git push

Pastikan upload berhasil.

## 6. Verifikasi akhir
Jalankan:

- git status
- git log -1 --oneline

Target:
- Working tree clean.
- Branch sinkron dengan origin/master.
- Commit terbaru tercatat.

## 7. Git Tag
Buat tag untuk milestone penting:

- git tag -a BUILD-XX-description -m "Deskripsi milestone"
- git push origin BUILD-XX-description

Jangan menggunakan nama tag yang sudah ada.

## 8. Pemulihan versi
Lihat riwayat:

- git log --oneline
- git tag

Periksa tag:

- git show BUILD-42-initial-backup

Jangan menjalankan reset, force push, atau operasi destruktif tanpa persetujuan dan pemeriksaan backup.

## 9. Aturan keamanan
- Jangan commit file .env atau kredensial.
- Jangan menyimpan password dalam source code.
- Pertahankan repository dalam mode Private.
- Jangan menggunakan git push --force.
- Jangan menghapus tag milestone.
- Jangan melakukan perubahan database production melalui workflow Git.
- Jangan melakukan deployment production hanya karena commit berhasil.

## 10. Milestone awal
- Initial commit: 3d450a5
- Initial tag: BUILD-42-initial-backup
- Remote branch: origin/master
- Initial GitHub backup: berhasil diverifikasi.

---
Dokumen: BUILD-42-GIT-WORKFLOW
Project: SPMB SMP IT Bustanul Ulum 2027/2028
