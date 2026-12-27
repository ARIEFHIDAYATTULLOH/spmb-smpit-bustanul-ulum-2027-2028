import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('public registration flow supports PDF proof download, copy credentials, and inline revision upload', () => {
  const proofApi = read('src/app/api/public/registration-proof/route.ts');
  const statusApi = read('src/app/api/public/registration-status/route.ts');
  const lookupUi = read('src/app/cek-status/lookup.tsx');
  const regUi = read('src/app/pendaftaran/page.tsx');

  assert.match(proofApi, /SimplePdfBuilder/);
  assert.match(proofApi, /usedAt:\s*null/);
  assert.match(proofApi, /application\/pdf/);
  assert.match(statusApi, /usedAt:\s*null/);
  assert.match(statusApi, /canUploadDocuments/);
  assert.match(lookupUi, /\/api\/registrations\/.*\/documents/);
  assert.match(lookupUi, /\/api\/public\/registration-proof/);
  assert.doesNotMatch(lookupUi, /SPMB2728/);
  assert.match(regUi, /Salin nomor & kode akses/);
  assert.match(regUi, /Unduh bukti pendaftaran \(PDF\)/);
});

test('public navigation exposes all applicant flows on mobile and supports dynamic profile settings', () => {
  const publicSite = read('src/components/public-site.tsx');
  const profil = read('src/app/profil/page.tsx');

  for (const href of ['/cek-status', '/hasil-seleksi', '/daftar-ulang']) {
    assert.ok(publicSite.includes(href), `Public navigation should include ${href}`);
  }
  assert.match(publicSite, /schoolWhatsapp/);
  assert.match(publicSite, /schoolLogoUrl/);
  assert.match(profil, /getPublicSchoolSettings/);
  assert.doesNotMatch(profil, /dapat ditambahkan melalui pengaturan konten/);
});

test('admin portal uses unified sidebar layout and removes internal BUILD dev labels', () => {
  const layout = read('src/app/admin/layout.tsx');
  const shell = read('src/components/admin-shell.tsx');
  const dashboard = read('src/app/admin/dashboard/page.tsx');
  const arsip = read('src/app/admin/arsip/manager.tsx');

  assert.match(layout, /AdminShell/);
  assert.match(shell, /Ganti kata sandi/);
  assert.match(shell, /\/api\/auth\/change-password/);
  assert.doesNotMatch(dashboard, /BUILD \d+/);
  assert.doesNotMatch(dashboard, /Dalam pembangunan/);
  assert.doesNotMatch(arsip, /BUILD 16/);
  assert.doesNotMatch(arsip, /Google Drive/);
});

test('staff self-service password change and applicant access code regeneration are secured', () => {
  const changePw = read('src/app/api/auth/change-password/route.ts');
  const regDetailApi = read('src/app/api/admin/registrations/[registrationNumber]/route.ts');
  const resetUi = read('src/app/admin/pendaftar/[registrationNumber]/reset-access-code.tsx');

  assert.match(changePw, /verifyPassword/);
  assert.match(changePw, /hashPassword/);
  assert.match(changePw, /STAFF_PASSWORD_CHANGED/);
  assert.match(regDetailApi, /export async function POST/);
  assert.match(regDetailApi, /ACCESS_CODE_REGENERATED/);
  assert.match(regDetailApi, /usedAt:\s*now/);
  assert.match(resetUi, /Terbitkan ulang kode/);
});

test('cross-module academic year filters and R2 backup preview are wired', () => {
  const seleksi = read('src/app/admin/seleksi/page.tsx');
  const hasil = read('src/app/admin/hasil-seleksi/page.tsx');
  const financeApi = read('src/app/api/admin/finance/reports/route.ts');
  const financeUi = read('src/app/admin/laporan-keuangan/report-client.tsx');
  const backupApi = read('src/app/api/admin/backups/route.ts');
  const backupUi = read('src/app/admin/backup/manager.tsx');

  assert.match(seleksi, /yearId/);
  assert.match(hasil, /yearId/);
  assert.match(financeApi, /academicYearId/);
  assert.match(financeUi, /academicYearId/);
  assert.match(backupApi, /previewKey/);
  assert.match(backupApi, /DATA_BACKUP_PREVIEWED/);
  assert.match(backupUi, /Pratinjau/);
});
