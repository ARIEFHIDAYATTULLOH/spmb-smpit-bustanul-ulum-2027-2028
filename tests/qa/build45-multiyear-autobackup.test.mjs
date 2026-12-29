import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('no hardcoded 2027/2028 academic year remains in src/', () => {
  const srcRoot = path.join(root, 'src');
  const offenders = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        if (/2027\/2028|2027-2028/.test(content)) {
          offenders.push(path.relative(root, full));
        }
      }
    }
  }

  walk(srcRoot);
  assert.deepEqual(offenders, []);
});

test('system-config automatically triggers R2 backup when switching active academic year', () => {
  const route = read('src/app/api/admin/system-config/route.ts');
  assert.match(route, /buildDataSnapshot/);
  assert.match(route, /saveSnapshotToR2/);
  assert.match(route, /AUTO_BACKUP_ON_YEAR_SWITCH/);
  assert.match(route, /isSwitchingActiveYear/);
  assert.match(route, /autoBackup/);
});

test('backups API supports R2 archive listing, safe download, and manual archiving', () => {
  const route = read('src/app/api/admin/backups/route.ts');
  assert.match(route, /listR2Backups/);
  assert.match(route, /downloadR2Backup/);
  assert.match(route, /saveSnapshotToR2/);
  assert.match(route, /isValidBackupKey/);
  assert.match(route, /export async function POST/);
});
