#!/usr/bin/env node
import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;

// Load the project's local environment files without printing secret values.
loadEnvConfig(process.cwd());
/** BUILD 44.2: offline production environment preflight. Never connects to services. */
const errors = [];
const warnings = [];

const required = (name) => {
  const value = process.env[name]?.trim();
  if (!value) errors.push(`${name} belum diatur.`);
  else if (/replace[-_]me|replace[-_]with|USER:PASSWORD|YOUR[-_]|your-google-/i.test(value)) {
    errors.push(`${name} masih berisi placeholder.`);
  }
  return value || '';
};

const parseUrl = (name, value) => {
  try {
    return new URL(value);
  } catch {
    errors.push(`${name} bukan URL yang valid.`);
    return null;
  }
};

const databaseUrl = required('DATABASE_URL');
const directUrl = required('DIRECT_URL');
const authSecret = required('AUTH_SECRET');
const passwordPepper = required('PASSWORD_PEPPER');
const appUrl = required('NEXT_PUBLIC_APP_URL');
const storageProvider = required('SPMB_STORAGE_PROVIDER');

if (storageProvider && !['R2', 'GOOGLE_DRIVE'].includes(storageProvider)) {
  errors.push('SPMB_STORAGE_PROVIDER harus bernilai R2 atau GOOGLE_DRIVE.');
}

const isGoogleDrive = storageProvider === 'GOOGLE_DRIVE';

const driveClientId = isGoogleDrive ? required('GOOGLE_DRIVE_CLIENT_ID') : '';
const driveClientSecret = isGoogleDrive ? required('GOOGLE_DRIVE_CLIENT_SECRET') : '';
const driveRefreshToken = isGoogleDrive ? required('GOOGLE_DRIVE_REFRESH_TOKEN') : '';
const driveFolderId = isGoogleDrive ? required('GOOGLE_DRIVE_FOLDER_ID') : '';
for (const [name, value] of [
  ['AUTH_SECRET', authSecret],
  ['PASSWORD_PEPPER', passwordPepper]
]) {
  if (value && value.length < 32) {
    errors.push(`${name} harus minimal 32 karakter.`);
  }
}

if (authSecret && passwordPepper && authSecret === passwordPepper) {
  errors.push('AUTH_SECRET dan PASSWORD_PEPPER harus berbeda.');
}

const app = appUrl ? parseUrl('NEXT_PUBLIC_APP_URL', appUrl) : null;

if (app && app.protocol !== 'https:') {
  errors.push('NEXT_PUBLIC_APP_URL produksi wajib menggunakan HTTPS.');
}
if (app && (app.username || app.password)) {
  errors.push('NEXT_PUBLIC_APP_URL tidak boleh berisi kredensial.');
}

const db = databaseUrl ? parseUrl('DATABASE_URL', databaseUrl) : null;
const direct = directUrl ? parseUrl('DIRECT_URL', directUrl) : null;

for (const [name, url] of [
  ['DATABASE_URL', db],
  ['DIRECT_URL', direct]
]) {
  if (!url) continue;

  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    errors.push(`${name} harus menggunakan protokol PostgreSQL.`);
  }

  if (['localhost', '127.0.0.1', '::1'].includes(url.hostname)) {
    errors.push(`${name} masih menunjuk localhost, bukan database produksi terkelola.`);
  }

  if (!url.pathname || url.pathname === '/') {
    errors.push(`${name} belum menyebut nama database.`);
  }
}

if (db && direct && db.pathname !== direct.pathname) {
  errors.push('DATABASE_URL dan DIRECT_URL harus menunjuk nama database yang sama.');
}

if (db && !db.searchParams.has('sslmode')) {
  warnings.push('DATABASE_URL tidak memiliki parameter sslmode. Pastikan provider mewajibkan TLS.');
}

if (driveClientId && !driveClientId.endsWith('.apps.googleusercontent.com')) {
  errors.push('GOOGLE_DRIVE_CLIENT_ID bukan format OAuth Client ID Google yang umum.');
}
if (driveClientSecret && driveClientSecret.length < 10) {
  errors.push('GOOGLE_DRIVE_CLIENT_SECRET terlihat terlalu pendek.');
}
if (driveRefreshToken && driveRefreshToken.length < 20) {
  errors.push('GOOGLE_DRIVE_REFRESH_TOKEN terlihat terlalu pendek.');
}
if (driveFolderId && driveFolderId.length < 10) {
  errors.push('GOOGLE_DRIVE_FOLDER_ID terlihat terlalu pendek.');
}

console.log('SPMB BUILD 44.2 | PRODUCTION ENVIRONMENT PREFLIGHT');
console.log('Mode read-only: tidak menghubungi hosting, database, domain, atau Google Drive.');

for (const warning of warnings) console.log(`[WARN] ${warning}`);
for (const error of errors) console.log(`[FAIL] ${error}`);

if (errors.length) {
  console.log(`\nPREFLIGHT_BLOCKED: ${errors.length} masalah, ${warnings.length} peringatan.`);
  process.exit(2);
}

console.log('\nPREFLIGHT_PASS: seluruh 10 kelompok konfigurasi wajib terisi dan lolos pemeriksaan format.');
console.log('Catatan: pemeriksaan ini tidak membuktikan bahwa kredensial valid, layanan aktif, atau database dapat diakses.');
