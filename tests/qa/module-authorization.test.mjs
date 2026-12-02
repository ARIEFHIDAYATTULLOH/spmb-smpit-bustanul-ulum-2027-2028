import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const apiRoot = path.join(root, 'src/app/api/admin');
const expected = new Map([
  ['backups/route.ts', ['USERS','MANAGE']],
  ['dashboard/route.ts', ['DASHBOARD','VIEW']],
  ['dashboard/export/pdf/route.ts', ['REPORTS','VIEW']],
  ['dashboard/export/xlsx/route.ts', ['REPORTS','VIEW']],
  ['documents/[documentId]/archive/route.ts', ['VERIFICATION','EDIT']],
  ['documents/[documentId]/file/route.ts', ['VERIFICATION','VIEW']],
  ['documents/archive/route.ts', ['VERIFICATION','VIEW']],
  ['finance/assessment/[registrationNumber]/invoice/route.ts', ['FINANCE','VIEW']],
  ['finance/assessment/issue/route.ts', ['FINANCE','EDIT']],
  ['finance/assessment/route.ts', ['FINANCE','EDIT']],
  ['finance/config/route.ts', ['FINANCE','MANAGE']],
  ['finance/cashflow/route.ts', ['REPORTS','VIEW']],
  ['finance/payments/[paymentId]/proof/route.ts', ['FINANCE','EDIT']],
  ['finance/payments/[paymentId]/receipt/route.ts', ['FINANCE','VIEW']],
  ['finance/payments/[paymentId]/route.ts', ['FINANCE','APPROVE']],
  ['finance/payments/route.ts', ['FINANCE','EDIT']],
  ['finance/reports/route.ts', ['REPORTS','VIEW']],
  ['finance/reports/export/route.ts', ['REPORTS','VIEW']],
  ['notifications/route.ts', ['TASKS','EDIT']],
  ['re-registrations/route.ts', ['REREGISTRATION','APPROVE']],
  ['registrations/[registrationNumber]/documents/[documentId]/review/route.ts', ['VERIFICATION','APPROVE']],
  ['registrations/[registrationNumber]/route.ts', ['REGISTRATION','VIEW']],
  ['registrations/route.ts', ['REGISTRATION','VIEW']],
  ['security/sessions/route.ts', ['USERS','MANAGE']],
  ['selection/components/route.ts', ['SELECTION','MANAGE']],
  ['selection/publish/route.ts', ['RESULTS','APPROVE']],
  ['selection/results/route.ts', ['RESULTS','APPROVE']],
  ['selection/scores/route.ts', ['SELECTION','EDIT']],
  ['staff/[userId]/route.ts', ['USERS','MANAGE']],
  ['staff/activity/route.ts', ['AUDIT_LOG','VIEW']],
  ['staff/route.ts', ['USERS','MANAGE']],
  ['staff/tasks/[taskId]/route.ts', ['TASKS','EDIT']],
  ['staff/tasks/route.ts', ['TASKS','EDIT']],
  ['system-config/route.ts', ['USERS','MANAGE']],
  ['workflow/overview/route.ts', ['DASHBOARD','VIEW']],
]);

test('Every expected admin API route is protected by a module guard', () => {
  for (const [relative, [module, level]] of expected) {
    const source = fs.readFileSync(path.join(apiRoot, relative), 'utf8');
    const guardPattern = new RegExp(`(?:authorizeApiModule|requireModulePermission)\\(['"]${module}['"], ['"]${level}['"]\\)`);
    assert.match(source, guardPattern, `${relative} must require ${module}/${level}`);
  }
});

test('No admin route is missing the module authorization helper', () => {
  const missing = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'route.ts' && !/(?:authorizeApiModule|requireModulePermission)\s*\(/.test(fs.readFileSync(full, 'utf8'))) missing.push(path.relative(apiRoot, full));
    }
  }
  walk(apiRoot);
  assert.deepEqual(missing, []);
});

test('Every exported admin HTTP handler invokes a module guard', () => {
  let handlerCount = 0;
  let guardCount = 0;
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'route.ts') {
        const source = fs.readFileSync(full, 'utf8');
        const handlers = [...source.matchAll(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\s*\(/g)];
        handlerCount += handlers.length;
        guardCount += [...source.matchAll(/(?:const permissionDenied = await authorizeApiModule|const access = await requireModulePermission)\(/g)].length;
      }
    }
  }
  walk(apiRoot);
  assert.equal(handlerCount, 48, 'Expected all 48 admin HTTP handlers to be included in the security map');
  assert.equal(guardCount, handlerCount, 'Every handler must have exactly one module guard');
});

test('Only Super Admin has an implicit module permission bypass', () => {
  const source = fs.readFileSync(path.join(root, 'src/lib/auth/module-permissions.ts'), 'utf8');
  assert.match(source, /if \(role === 'SUPER_ADMIN'\) return true/);
  assert.doesNotMatch(source, /role === 'ADMIN'\) return true/);
  assert.match(source, /rank\[permission\?\.level \?\? 'NONE'\] >= rank\[minimum\]/);
});
