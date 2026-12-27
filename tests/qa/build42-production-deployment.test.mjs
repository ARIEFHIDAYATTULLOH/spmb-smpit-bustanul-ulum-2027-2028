import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const script = path.join(root, 'scripts/deploy/production-preflight.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'docs/BUILD-42-PRODUCTION-DEPLOYMENT-FOUNDATION.md'), 'utf8');

function validEnv(overrides = {}) {
  return {
    PATH: process.env.PATH,
    DATABASE_URL: 'postgresql://app:secret@ep-example-pooler.ap-southeast-1.aws.neon.tech/spmb_prod?sslmode=require',
    DIRECT_URL: 'postgresql://app:secret@ep-example.ap-southeast-1.aws.neon.tech/spmb_prod?sslmode=require',
    AUTH_SECRET: 'a'.repeat(48),
    PASSWORD_PEPPER: 'b'.repeat(48),
    NEXT_PUBLIC_APP_URL: 'https://smpitbustanululum.sch.id',
    SPMB_STORAGE_PROVIDER: 'GOOGLE_DRIVE',
    GOOGLE_DRIVE_CLIENT_ID: '123456789-example.apps.googleusercontent.com',
    GOOGLE_DRIVE_CLIENT_SECRET: 'GOCSPX-example-secret-value',
    GOOGLE_DRIVE_REFRESH_TOKEN: '1//example-refresh-token-value-long-enough',
    GOOGLE_DRIVE_FOLDER_ID: '1AbCdEfGhIjKlMnOpQrStUvWxYz',
    ...overrides,
  };
}
function run(env) { return spawnSync(process.execPath, [script], { cwd: root, env: { ...env, NODE_ENV: 'test' }, encoding: 'utf8' }); }

test('BUILD 42 registers production preflight command', () => {
  assert.equal(pkg.scripts['deploy:preflight'], 'node scripts/deploy/production-preflight.mjs');
  assert.ok(fs.existsSync(script));
});

test('production preflight passes well-formed Neon and Cloudflare R2 environment without Google Drive vars', () => {
  const env = validEnv({ SPMB_STORAGE_PROVIDER: 'R2' });
  delete env.GOOGLE_DRIVE_CLIENT_ID;
  delete env.GOOGLE_DRIVE_CLIENT_SECRET;
  delete env.GOOGLE_DRIVE_REFRESH_TOKEN;
  delete env.GOOGLE_DRIVE_FOLDER_ID;
  const result = run(env);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PREFLIGHT_PASS/);
});

test('production preflight passes well-formed Neon and Google Drive environment without connecting', () => {
  const result = run(validEnv());
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PREFLIGHT_PASS/);
  assert.match(result.stdout, /tidak menghubungi hosting, database/);
});

test('production preflight blocks missing Google Drive environment values', () => {
  const env = validEnv(); delete env.GOOGLE_DRIVE_REFRESH_TOKEN;
  const result = run(env);
  assert.equal(result.status, 2);
  assert.match(result.stdout, /GOOGLE_DRIVE_REFRESH_TOKEN belum diatur/);
});

test('production preflight blocks non-HTTPS public URL', () => {
  const result = run(validEnv({ NEXT_PUBLIC_APP_URL: 'http://example.test' }));
  assert.equal(result.status, 2);
  assert.match(result.stdout, /wajib menggunakan HTTPS/);
});

test('production preflight blocks weak, placeholder, or reused application secrets', () => {
  const weak = run(validEnv({ AUTH_SECRET: 'short' }));
  assert.equal(weak.status, 2);
  assert.match(weak.stdout, /AUTH_SECRET harus minimal 32 karakter/);
  const placeholder = run(validEnv({ AUTH_SECRET: 'REPLACE_WITH_A_UNIQUE_RANDOM_SECRET_AT_LEAST_32_CHARACTERS' }));
  assert.equal(placeholder.status, 2);
  assert.match(placeholder.stdout, /AUTH_SECRET masih berisi placeholder/);
  const reused = run(validEnv({ PASSWORD_PEPPER: 'a'.repeat(48) }));
  assert.equal(reused.status, 2);
  assert.match(reused.stdout, /harus berbeda/);
});

test('production preflight blocks local or mismatched PostgreSQL targets', () => {
  const local = run(validEnv({ DATABASE_URL: 'postgresql://u:p@localhost:5432/spmb_prod' }));
  assert.equal(local.status, 2);
  assert.match(local.stdout, /masih menunjuk localhost/);
  const mismatch = run(validEnv({ DIRECT_URL: 'postgresql://u:p@ep-direct.neon.tech/spmb_other?sslmode=require' }));
  assert.equal(mismatch.status, 2);
  assert.match(mismatch.stdout, /nama database yang sama/);
});

test('production preflight validates Google Drive OAuth and folder configuration', () => {
  const badClient = run(validEnv({ GOOGLE_DRIVE_CLIENT_ID: 'not-an-oauth-client-id' }));
  assert.equal(badClient.status, 2);
  assert.match(badClient.stdout, /bukan format OAuth Client ID Google/);
  const shortToken = run(validEnv({ GOOGLE_DRIVE_REFRESH_TOKEN: 'too-short' }));
  assert.equal(shortToken.status, 2);
  assert.match(shortToken.stdout, /GOOGLE_DRIVE_REFRESH_TOKEN terlihat terlalu pendek/);
});

test('canonical environment example and deployment guide document current private services and safe go-live', () => {
  for (const key of [
    'DATABASE_URL', 'DIRECT_URL', 'AUTH_SECRET', 'PASSWORD_PEPPER', 'NEXT_PUBLIC_APP_URL',
    'SPMB_STORAGE_PROVIDER',
  ]) assert.match(envExample, new RegExp(`^${key}=`, 'm'));
  assert.match(envExample, /^SPMB_STORAGE_PROVIDER="R2"/m);
  for (const optionalKey of [
    'GOOGLE_DRIVE_CLIENT_ID', 'GOOGLE_DRIVE_CLIENT_SECRET',
    'GOOGLE_DRIVE_REFRESH_TOKEN', 'GOOGLE_DRIVE_FOLDER_ID',
  ]) assert.match(envExample, new RegExp(`^(?:#\\s*)?${optionalKey}=`, 'm'));
  assert.match(docs, /Cloudflare Workers/);
  assert.match(docs, /Hyperdrive/);
  assert.match(docs, /Google Drive/);
  assert.match(docs, /database QA/i);
  assert.match(docs, /Kriteria sebelum go-live/);
});
