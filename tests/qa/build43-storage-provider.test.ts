import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createStorageProviderRegistry,
} from '../../src/lib/storage/storage-provider';

import type {
  StorageProvider,
} from '../../src/lib/storage/storage-provider';

function createFakeProvider(): StorageProvider {
  return {
    async upload(input) { return input.key; },
    async download() {
      return {
        body: new Uint8Array([1, 2, 3]),
        contentType: 'application/pdf',
        contentLength: 3,
      };
    },
    async delete() {},
  };
}

test('R2 provider can be resolved', () => {
  const provider = createFakeProvider();

  const registry = createStorageProviderRegistry({
    R2: provider,
  });

  assert.equal(registry.get('R2'), provider);
});

test('Unconfigured Google Drive provider is rejected', () => {
  const registry = createStorageProviderRegistry({
    R2: createFakeProvider(),
  });

  assert.throws(
    () => registry.get('GOOGLE_DRIVE'),
    /belum tersedia atau belum dikonfigurasi/,
  );
});

test('Download returns binary content', async () => {
  const provider = createFakeProvider();

  const result = await provider.download(
    'registrations/test/file.pdf',
  );

  assert.ok(result);
  assert.deepEqual(Array.from(result.body), [1, 2, 3]);
  assert.equal(result.contentType, 'application/pdf');
  assert.equal(result.contentLength, 3);
});

test('Upload returns the storage key', async () => {
  const provider = createFakeProvider();
  const key = 'registrations/test/file.pdf';

  const result = await provider.upload({
    key,
    body: new Uint8Array([1, 2, 3]),
    contentType: 'application/pdf',
  });

  assert.equal(result, key);
});
