import { getR2Bucket } from './r2';
import type { StorageProvider } from './storage-provider';

function assertAllowedKey(key: string): void {
  if (
    !key ||
    key.includes('..') ||
    !(
      key.startsWith('registrations/') ||
      key.startsWith('payment-proofs/') ||
      key.startsWith('backups/')
    )
  ) {
    throw new Error('Kunci objek storage tidak valid.');
  }
}

export function createR2StorageProvider(): StorageProvider {
  return {
    async upload(input) {
      assertAllowedKey(input.key);

      const bucket = await getR2Bucket();

      await bucket.put(input.key, input.body, {
        httpMetadata: {
          contentType: input.contentType,
        },
        customMetadata: input.metadata,
      });

      return input.key;
    },

    async download(key) {
      assertAllowedKey(key);

      const bucket = await getR2Bucket();
      const result = await bucket.get(key);

      if (!result) return null;

      const body = new Uint8Array(await result.arrayBuffer());

      return {
        body,
        contentType: result.httpMetadata?.contentType,
        contentLength: result.size,
      };
    },

    async delete(key) {
      assertAllowedKey(key);

      const bucket = await getR2Bucket();
      await bucket.delete(key);
    },
  };
}
