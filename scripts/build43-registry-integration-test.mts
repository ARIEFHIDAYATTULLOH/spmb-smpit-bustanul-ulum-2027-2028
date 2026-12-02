import { randomUUID } from 'node:crypto';
import { getConfiguredStorageProviderName, getStorageProvider } from '../src/lib/storage/index';

async function main() {
  const providerName = getConfiguredStorageProviderName();

  console.log('ACTIVE PROVIDER:', providerName);

  if (providerName !== 'GOOGLE_DRIVE') {
    throw new Error('Provider aktif bukan GOOGLE_DRIVE.');
  }

  const provider = getStorageProvider(providerName);

  const key = `registrations/build43-registry-test-${randomUUID()}.txt`;
  const original = new TextEncoder().encode(
    `SPMB REGISTRY INTEGRATION TEST ${randomUUID()}`
  );

  let fileId: string | null = null;
  let cleanupSucceeded = false;

  try {
    fileId = await provider.upload({
      key,
      body: original,
      contentType: 'text/plain',
    });

    if (!/^[A-Za-z0-9_-]+$/.test(fileId)) {
      throw new Error('File ID hasil upload tidak valid.');
    }

    console.log('UPLOAD: PASS');

    const downloaded = await provider.download(fileId);

    if (!downloaded) {
      throw new Error('File tidak ditemukan setelah upload.');
    }

    console.log('DOWNLOAD: PASS');

    if (!Buffer.from(downloaded.body).equals(Buffer.from(original))) {
      throw new Error('Binary integrity gagal.');
    }

    console.log('BINARY INTEGRITY: PASS');
  } finally {
    if (fileId) {
      await provider.delete(fileId);
      cleanupSucceeded = true;
      console.log('DELETE: PASS');
    }
  }

  if (!fileId || !cleanupSucceeded) {
    throw new Error('Upload atau cleanup belum berhasil.');
  }

  const afterDelete = await provider.download(fileId);

  if (afterDelete !== null) {
    throw new Error('File masih dapat diunduh setelah delete.');
  }

  console.log('POST-DELETE CHECK: PASS');
  console.log('\nBUILD-43.8.2 REGISTRY INTEGRATION: PASS');
}

main().catch((error) => {
  console.error('\nBUILD-43.8.2 FAILED:', error.message);
  process.exitCode = 1;
});
