
import type {
  StorageDownloadResult,
  StorageProvider,
  StorageUploadInput,
} from './storage-provider';

type FetchFunction = typeof fetch;

interface GoogleDriveProviderOptions {
  folderId: string;
  getAccessToken: () => Promise<string>;
  fetchImpl?: FetchFunction;
}

interface GoogleDriveOAuthOptions {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  fetchImpl?: FetchFunction;
}

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
}

interface GoogleDriveFileResponse {
  id?: string;
  mimeType?: string;
  size?: string;
}

function assertDriveFileId(id: string): void {
  if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) {
    throw new Error('Google Drive file ID tidak valid.');
  }
}

function joinBytes(...parts: Uint8Array[]): Uint8Array {
  const totalLength = parts.reduce(
    (total, part) => total + part.byteLength,
    0,
  );

  const result = new Uint8Array(totalLength);
  let offset = 0;

  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }

  return result;
}

async function readError(response: Response): Promise<string> {
  const body = await response.text().catch(() => '');
  return body.slice(0, 300);
}

export function createGoogleDriveOAuthTokenProvider(
  options: GoogleDriveOAuthOptions,
  fetchImpl: FetchFunction = options.fetchImpl ?? fetch,
): () => Promise<string> {
  let cachedToken: string | null = null;
  let expiresAt = 0;
  let refreshPromise: Promise<string> | null = null;

  return async function getAccessToken(): Promise<string> {
    if (cachedToken && Date.now() < expiresAt - 60_000) {
      return cachedToken;
    }

    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      const body = new URLSearchParams({
        client_id: options.clientId,
        client_secret: options.clientSecret,
        refresh_token: options.refreshToken,
        grant_type: 'refresh_token',
      });

      const response = await fetchImpl(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        },
      );

      if (!response.ok) {
        throw new Error(
          `Google OAuth gagal memperbarui token. HTTP ${response.status}.`,
        );
      }

      const result =
        (await response.json()) as GoogleTokenResponse;

      if (!result.access_token) {
        throw new Error('Google OAuth tidak mengembalikan access token.');
      }

      cachedToken = result.access_token;
      expiresAt =
        Date.now() + (result.expires_in ?? 3600) * 1000;

      return cachedToken;
    })();

    try {
      return await refreshPromise;
    } finally {
      refreshPromise = null;
    }
  };
}

export function createGoogleDriveStorageProvider(
  options: GoogleDriveProviderOptions,
): StorageProvider {
  const fetchImpl = options.fetchImpl ?? fetch;
  const encoder = new TextEncoder();

  async function authorizedFetch(
    url: string,
    init: RequestInit = {},
  ): Promise<Response> {
    const accessToken = await options.getAccessToken();

    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${accessToken}`);

    return fetchImpl(url, {
      ...init,
      headers,
    });
  }

  return {
    async upload(input: StorageUploadInput): Promise<string> {
      if (!input.body.byteLength) {
        throw new Error('File Google Drive tidak boleh kosong.');
      }

      const boundary = `spmb_${crypto.randomUUID()}`;

      const metadata = {
        name: input.key.split('/').pop() || 'spmb-document',
        mimeType: input.contentType,
        parents: [options.folderId],
        appProperties: {
          logicalKey: input.key,
        },
      };

      const prefix = encoder.encode(
        `--${boundary}\r\n` +
          'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
          `${JSON.stringify(metadata)}\r\n` +
          `--${boundary}\r\n` +
          `Content-Type: ${input.contentType}\r\n\r\n`,
      );

      const suffix = encoder.encode(`\r\n--${boundary}--`);

      const body = joinBytes(prefix, input.body, suffix);

      const response = await authorizedFetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,mimeType,size',
        {
          method: 'POST',
          headers: {
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: body as BodyInit,
        },
      );

      if (!response.ok) {
        throw new Error(
          `Google Drive upload gagal. HTTP ${response.status}: ${await readError(response)}`,
        );
      }

      const result =
        (await response.json()) as GoogleDriveFileResponse;

      if (!result.id) {
        throw new Error('Google Drive tidak mengembalikan file ID.');
      }

      return result.id;
    },

    async download(fileId: string): Promise<StorageDownloadResult | null> {
      assertDriveFileId(fileId);

      const response = await authorizedFetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      );

      if (response.status === 404) return null;

      if (!response.ok) {
        throw new Error(
          `Google Drive download gagal. HTTP ${response.status}.`,
        );
      }

      const body = new Uint8Array(await response.arrayBuffer());

      return {
        body,
        contentType:
          response.headers.get('content-type') ?? undefined,
        contentLength: body.byteLength,
      };
    },

    async delete(fileId: string): Promise<void> {
      assertDriveFileId(fileId);

      const response = await authorizedFetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
        { method: 'DELETE' },
      );

      if (response.status === 404) return;

      if (!response.ok) {
        throw new Error(
          `Google Drive delete gagal. HTTP ${response.status}.`,
        );
      }
    },
  };
}
