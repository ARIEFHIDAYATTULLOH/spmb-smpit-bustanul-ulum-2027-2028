#!/usr/bin/env node
const base = (process.env.SPMB_BASE_URL || '').replace(/\/$/, '');
if (!base) {
  console.error('HTTP_SMOKE_FAIL: set SPMB_BASE_URL, for example http://localhost:3000');
  process.exit(2);
}

const checks = [
  { path: '/api/health', accepted: [200, 503], label: 'health endpoint' },
  { path: '/api/registrations/options', accepted: [200, 503], label: 'registration options API' },
  { path: '/', accepted: [200], label: 'public homepage' },
  { path: '/persyaratan', accepted: [200], label: 'requirements page' },
  { path: '/jadwal', accepted: [200], label: 'schedule page' },
  { path: '/hasil-seleksi', accepted: [200], label: 'selection lookup page' },
];
let failed = 0;
for (const check of checks) {
  try {
    const response = await fetch(`${base}${check.path}`, { redirect: 'manual' });
    const ok = check.accepted.includes(response.status);
    console.log(`${ok ? 'PASS' : 'FAIL'} ${check.label}: HTTP ${response.status}`);
    if (!ok) failed++;
    await response.body?.cancel();
  } catch (error) {
    failed++;
    console.log(`FAIL ${check.label}: ${error.message}`);
  }
}
console.log(`\nHTTP_SMOKE_${failed ? 'FAIL' : 'PASS'}: ${checks.length - failed}/${checks.length} checks accepted.`);
if (failed) process.exit(1);
