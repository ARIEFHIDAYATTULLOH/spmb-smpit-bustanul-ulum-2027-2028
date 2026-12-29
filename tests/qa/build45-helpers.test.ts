import test from 'node:test';
import assert from 'node:assert/strict';
import { getFallbackAcademicYearCode, suggestNextAcademicYearCode } from '../../src/lib/academic-year';
import { isValidBackupKey } from '../../src/lib/backup/snapshot';

test('suggestNextAcademicYearCode advances academic year indefinitely', () => {
  assert.equal(suggestNextAcademicYearCode('2027/2028'), '2028/2029');
  assert.equal(suggestNextAcademicYearCode('2028/2029'), '2029/2030');
  assert.equal(suggestNextAcademicYearCode('2039/2040'), '2040/2041');
  assert.match(getFallbackAcademicYearCode(new Date('2028-02-01T00:00:00Z')), /^2028\/2029$/);
});

test('isValidBackupKey accepts only safe R2 backup paths and rejects traversal', () => {
  assert.equal(isValidBackupKey('backups/auto-rollover/2027-2028-2027-06-01T00-00-00Z.json'), true);
  assert.equal(isValidBackupKey('backups/manual/full-2027-06-01T00-00-00Z.json'), true);
  assert.equal(isValidBackupKey('backups/auto-rollover/../secret.json'), false);
  assert.equal(isValidBackupKey('registrations/123/file.pdf'), false);
  assert.equal(isValidBackupKey('backups/other/test.json'), false);
  assert.equal(isValidBackupKey('backups/manual/file.txt'), false);
});
