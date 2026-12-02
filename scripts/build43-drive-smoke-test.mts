
import {
  createGoogleDriveOAuthTokenProvider,
  createGoogleDriveStorageProvider,
} from '../src/lib/storage/google-drive-provider';

import { randomUUID } from 'node:crypto';

async function main() {
  const required = (name: string) => {
    const value = process.env[name];
    if (!value) throw new Error(`${name} belum dikonfigurasi.`);
    return value;
  };

  const getAccessToken = createGoogleDriveOAuthTokenProvider({
    clientId: required('GOOGLE_DRIVE_CLIENT_ID'),
    clientSecret: required('GOOGLE_DRIVE_CLIENT_SECRET'),
    refreshToken: required('GOOGLE_DRIVE_REFRESH_TOKEN'),
  });

  const provider = createGoogleDriveStorageProvider({
    folderId: required('GOOGLE_DRIVE_FOLDER_ID'),
    getAccessToken,
  });

  const key = `spmb-smoke-test-${randomUUID()}.txt`;
  const original = new TextEncoder().encode(
    'SPMB GOOGLE DRIVE INTEGRATION TEST - BUILD 43',
  );

  let fileId: string | null = null;

  try {
    console.log('1. Mengunggah file uji...');

    fileId = await provider.upload({
      key,
      body: original,
      contentType: 'text/plain',
      metadata: {
        purpose: 'BUILD-43-INTEGRATION-TEST',
      },
    });

    console.log('UPLOAD: PASS');

    console.log('2. Mengunduh file uji...');

    const downloaded = await provider.download(fileId);

    if (!downloaded) {
      throw new Error('File hasil upload tidak ditemukan.');
    }

    const identical =
      Buffer.from(downloaded.body).equals(Buffer.from(original));

    if (!identical) {
      throw new Error('Isi file hasil download tidak sama.');
    }

    console.log('DOWNLOAD: PASS');
    console.log('BINARY INTEGRITY: PASS');

  } finally {
    if (fileId) {
      console.log('3. Menghapus file uji...');
      await provider.delete(fileId);
      console.log('CLEANUP: PASS');
    }
  }

  console.log('\nBUILD-43.3C GOOGLE DRIVE: PASS');
}

main().catch((error) => {
  console.error('\nBUILD-43.3C FAILED:', error.message);
  process.exitCode = 1;
});
