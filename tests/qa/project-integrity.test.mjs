import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(root, p));

test('Prisma schema contains the core SPMB entities', () => {
  const schema = read('prisma/schema.prisma');
  for (const model of ['User', 'AcademicYear', 'RegistrationWave', 'Applicant', 'ApplicantParent', 'Registration', 'ApplicantDocument', 'SelectionComponent', 'SelectionScore', 'SelectionResult', 'ReRegistration', 'FeeTariff', 'FeeAssessment', 'PaymentTransaction', 'NotificationLog', 'StaffModulePermission', 'StaffTask', 'UserSession', 'AuditLog']) {
    assert.match(schema, new RegExp(`model\\s+${model}\\s*\\{`), `Missing Prisma model ${model}`);
  }
});

test('Prisma migration folders are present, incremental, non-empty, and uniquely named', () => {
  const dir = path.join(root, 'prisma/migrations');
  const folders = fs.readdirSync(dir).filter((name) => fs.statSync(path.join(dir, name)).isDirectory()).sort();
  const expected = [
    '20261117000000_initial_baseline',
    '20261118092756_build43_2b_storage_metadata',
    '20261118150000_google_drive_storage_defaults',
    '20261227000000_r2_storage_defaults',
  ];
  assert.deepEqual(folders, expected, 'Preserve the reviewed migration history');
  assert.match(read('prisma/migrations/migration_lock.toml'), /provider\s*=\s*"postgresql"/);
  assert.equal(new Set(folders).size, folders.length, 'Migration folder names must be unique');
  for (const folder of folders) {
    const sqlPath = path.join(dir, folder, 'migration.sql');
    assert.ok(fs.existsSync(sqlPath), `Missing migration.sql in ${folder}`);
    assert.ok(fs.statSync(sqlPath).size > 20, `Empty migration ${folder}`);
  }
});

test('Public registration and lookup API routes exist', () => {
  for (const route of [
    'src/app/api/registrations/route.ts',
    'src/app/api/registrations/options/route.ts',
    'src/app/api/registrations/[registrationNumber]/documents/route.ts',
    'src/app/api/public/selection-result/route.ts',
    'src/app/api/public/re-registration/route.ts',
  ]) assert.ok(exists(route), `Missing route ${route}`);
});

test('Admin workflow API routes exist', () => {
  for (const route of [
    'src/app/api/admin/registrations/route.ts',
    'src/app/api/admin/selection/scores/route.ts',
    'src/app/api/admin/selection/publish/route.ts',
    'src/app/api/admin/finance/assessment/route.ts',
    'src/app/api/admin/finance/payments/route.ts',
    'src/app/api/admin/re-registrations/route.ts',
    'src/app/api/admin/notifications/route.ts',
    'src/app/api/admin/backups/route.ts',
    'src/app/api/admin/security/sessions/route.ts',
  ]) assert.ok(exists(route), `Missing route ${route}`);
});

test('Registration schema enforces consent, identity formats, and parent uniqueness', () => {
  const source = read('src/lib/registration/schemas.ts');
  assert.match(source, /consentAccepted:\s*z\.literal\(true\)/);
  assert.match(source, /optionalDigits\(16\)/);
  assert.match(source, /optionalDigits\(10\)/);
  assert.match(source, /new Set\(types\)\.size !== types\.length/);
});

test('Financial rules keep discounts limited to SPP and building', () => {
  const assessment = read('src/app/api/admin/finance/assessment/route.ts');
  const invoice = read('src/app/api/admin/finance/assessment/[registrationNumber]/invoice/route.ts');
  assert.match(assessment, /specialDiscountSpp/);
  assert.match(assessment, /specialDiscountBuilding/);
  assert.match(assessment, /pangkalGross/);
  assert.match(assessment, /amountDueAfterSpecial\s*=\s*roundMoney\(sppAfterSpecial\s*\+\s*buildingAfterSpecial\s*\+\s*pangkalGross\)/);
  assert.match(invoice, /Pangkal tidak mendapat potongan/);
});

test('Settlement discount remains an eligibility calculation, not an automatic payment', () => {
  const payments = read('src/app/api/admin/finance/payments/route.ts');
  assert.match(payments, /settlementEligible/);
  assert.match(payments, /verifiedSppPeriods\.length === 12/);
  assert.match(payments, /paid\.PANGKAL >= due\.PANGKAL/);
});

test('Session security includes absolute and idle expiration plus revocation', () => {
  const session = read('src/lib/auth/session.ts');
  assert.match(session, /STAFF_SESSION_TTL_SECONDS\s*=\s*60\s*\*\s*60\s*\*\s*8/);
  assert.match(session, /STAFF_SESSION_IDLE_SECONDS\s*=\s*60\s*\*\s*30/);
  assert.match(session, /revokedAt/);
  assert.match(session, /revokeStaffSession/);
});

test('Cross-site mutation guard is scoped to API routes', () => {
  const middleware = read('middleware.ts');
  assert.match(middleware, /POST.*PUT.*PATCH.*DELETE/);
  assert.match(middleware, /sec-fetch-site/);
  assert.match(middleware, /request\.nextUrl\.origin/);
  assert.match(middleware, /matcher:\s*\['\/api\/:path\*'\]/);
});

test('Role and module permission helper is present', () => {
  const permissions = read('src/lib/auth/module-permissions.ts');
  assert.match(permissions, /role === 'SUPER_ADMIN'/);
  assert.doesNotMatch(permissions, /role === 'SUPER_ADMIN' \|\| role === 'ADMIN'/);
  assert.match(permissions, /rank\[permission\?\.level \?\? 'NONE'\]/);
  assert.match(permissions, /requireModulePermission/);
});

test('Environment example documents required server configuration for Neon and Google Drive', () => {
  const env = read('.env.example');
  for (const key of [
    'DATABASE_URL', 'DIRECT_URL', 'SPMB_STORAGE_PROVIDER', 'GOOGLE_DRIVE_CLIENT_ID',
    'GOOGLE_DRIVE_CLIENT_SECRET', 'GOOGLE_DRIVE_REFRESH_TOKEN', 'GOOGLE_DRIVE_FOLDER_ID',
    'AUTH_SECRET', 'PASSWORD_PEPPER'
  ]) assert.ok(env.includes(key), `Expected ${key} in .env.example`);
});
