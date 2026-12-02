
import fs from 'node:fs';

const envFile = '.env.local';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} belum tersedia.`);
  return value;
}

async function main() {
  const clientId = required('GOOGLE_DRIVE_CLIENT_ID');
  const clientSecret = required('GOOGLE_DRIVE_CLIENT_SECRET');
  const refreshToken = required('GOOGLE_DRIVE_REFRESH_TOKEN');

  // Memperbarui access token menggunakan refresh token.
  const tokenResponse = await fetch(
    'https://oauth2.googleapis.com/token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    },
  );

  if (!tokenResponse.ok) {
    throw new Error(
      `OAuth gagal. HTTP ${tokenResponse.status}. Periksa konfigurasi OAuth.`,
    );
  }

  const tokenData = await tokenResponse.json();

  if (!tokenData.access_token) {
    throw new Error('Access token tidak diterima.');
  }

  const headers = {
    Authorization: `Bearer ${tokenData.access_token}`,
    'Content-Type': 'application/json',
  };

  // Cari folder yang sebelumnya dibuat aplikasi.
  const query = new URLSearchParams({
    q: "name='SPMB_STORAGE' and mimeType='application/vnd.google-apps.folder' and trashed=false",
    fields: 'files(id,name)',
    pageSize: '100',
  });

  const searchResponse = await fetch(
    `https://www.googleapis.com/drive/v3/files?${query}`,
    { headers },
  );

  if (!searchResponse.ok) {
  const errorText = await searchResponse.text();

  let errorInfo;

  try {
    errorInfo = JSON.parse(errorText);
  } catch {
    errorInfo = null;
  }

  const message =
    errorInfo?.error?.message ?? 'Pesan error tidak tersedia';

  const reasons =
    errorInfo?.error?.errors
      ?.map((item) => item.reason)
      .filter(Boolean)
      .join(', ') ?? 'Tidak diketahui';

  throw new Error(
    `Pencarian folder gagal. HTTP ${searchResponse.status}. Pesan: ${message}. Reason: ${reasons}`,
  );
}

  const searchData = await searchResponse.json();

  let folder = searchData.files?.[0];

  // Buat folder jika belum ditemukan.
  if (!folder) {
    const createResponse = await fetch(
      'https://www.googleapis.com/drive/v3/files?fields=id,name',
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: 'SPMB_STORAGE',
          mimeType: 'application/vnd.google-apps.folder',
        }),
      },
    );

    if (!createResponse.ok) {
      throw new Error(
        `Pembuatan folder gagal. HTTP ${createResponse.status}.`,
      );
    }

    folder = await createResponse.json();
  }

  if (!folder.id) {
    throw new Error('Google Drive tidak mengembalikan Folder ID.');
  }

  // Simpan Folder ID ke .env.local tanpa menampilkan kredensial.
  let content = fs.readFileSync(envFile, 'utf8');

  const line = `GOOGLE_DRIVE_FOLDER_ID="${folder.id}"`;
  const pattern = /^GOOGLE_DRIVE_FOLDER_ID=.*$/m;

  if (pattern.test(content)) {
    content = content.replace(pattern, line);
  } else {
    content = content.trimEnd() + '\n' + line + '\n';
  }

  fs.writeFileSync(envFile, content, 'utf8');

  console.log('Google Drive folder berhasil disiapkan.');
  console.log('Folder name : SPMB_STORAGE');
  console.log('Folder ID   : TERSIMPAN DI .env.local');
  console.log('OAuth       : BERHASIL');
}

main().catch((error) => {
  console.error('BUILD-43.3B.2 GAGAL:', error.message);
  process.exitCode = 1;
});
