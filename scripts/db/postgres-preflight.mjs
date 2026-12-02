#!/usr/bin/env node
/** Read-only validation of PostgreSQL QA connection target. Never connects or changes data. */
function fail(message, code = 2) {
  console.error(`POSTGRES_PREFLIGHT_FAIL: ${message}`);
  process.exit(code);
}
function parse(name) {
  const raw = process.env[name];
  if (!raw) fail(`${name} belum diatur.`);
  let url;
  try { url = new URL(raw); } catch { fail(`${name} bukan URL yang valid.`); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) fail(`${name} harus menggunakan PostgreSQL.`);
  const db = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (!db) fail(`${name} tidak mencantumkan nama database.`);
  if (!/(^|[_-])(test|qa)([_-]|$)/i.test(db)) fail(`${name} harus menunjuk database bernama *_test atau *_qa.`);
  if (/(prod|production|live|utama)/i.test(db)) fail(`${name} terlihat seperti database produksi; pemeriksaan dibatalkan.`);
  if (!url.hostname) fail(`${name} tidak memiliki hostname.`);
  return { db, host: url.hostname, port: url.port || '5432' };
}
if (process.argv.includes('--help')) {
  console.log('Read-only PostgreSQL QA preflight. Requires DATABASE_URL and DIRECT_URL pointing to *_test or *_qa databases.');
  console.log('Does not connect, create databases, deploy migrations, or modify data.');
  process.exit(0);
}
const pooled = parse('DATABASE_URL');
const direct = parse('DIRECT_URL');
if (pooled.db !== direct.db) fail('DATABASE_URL dan DIRECT_URL harus menunjuk nama database QA yang sama.');
console.log('POSTGRES_PREFLIGHT_PASS');
console.log(`Database target: ${pooled.db}`);
console.log(`DATABASE_URL host: ${pooled.host}:${pooled.port}`);
console.log(`DIRECT_URL host: ${direct.host}:${direct.port}`);
console.log('Credentials: [REDACTED]');
console.log('Mode: read-only configuration check; no network connection was opened.');
