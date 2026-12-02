import test from 'node:test';
import assert from 'node:assert/strict';
import { detectMimeType, isAllowedMimeType } from '../../src/lib/storage/file-validation';

const pdf = Buffer.from('%PDF-1.7 sample');
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

test('PDF signature detected', () => {
  assert.equal(detectMimeType(pdf), 'application/pdf');
});

test('JPEG signature detected', () => {
  assert.equal(detectMimeType(jpeg), 'image/jpeg');
});

test('PNG signature detected', () => {
  assert.equal(detectMimeType(png), 'image/png');
});

test('Unknown signature rejected', () => {
  assert.equal(detectMimeType(Buffer.from('not a file')), null);
});

test('Empty file rejected', () => {
  assert.equal(detectMimeType(Buffer.alloc(0)), null);
});

test('Allowed MIME is returned', () => {
  assert.equal(
    isAllowedMimeType(pdf, ['application/pdf', 'image/jpeg']),
    'application/pdf',
  );
});

test('Disallowed MIME is rejected', () => {
  assert.equal(isAllowedMimeType(pdf, ['image/jpeg']), null);
});
