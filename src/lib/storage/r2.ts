import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function getR2Bucket(): Promise<R2Bucket> {
  const { env } = await getCloudflareContext({ async: true });

  const bucket = env.SPMB_STORAGE;

  if (!bucket) {
    throw new Error('Binding Cloudflare R2 SPMB_STORAGE tidak tersedia.');
  }

  return bucket;
}

export async function deleteR2Object(key: string): Promise<void> {
  if (
    !key ||
    key.includes('..') ||
    !(key.startsWith('registrations/') || key.startsWith('payment-proofs/'))
  ) {
    throw new Error('Kunci objek R2 tidak valid.');
  }

  const bucket = await getR2Bucket();
  await bucket.delete(key);
}
