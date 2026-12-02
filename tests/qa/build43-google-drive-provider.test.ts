
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createGoogleDriveOAuthTokenProvider,
  createGoogleDriveStorageProvider,
} from '../../src/lib/storage/google-drive-provider';

function createProvider(fetchImpl: typeof fetch) {
  return createGoogleDriveStorageProvider({
    folderId: 'folder_test_123',
    getAccessToken: async () => 'test-access-token',
    fetchImpl,
  });
}

test('Google Drive upload returns file ID', async () => {
  let requestUrl = '';
  let requestInit: RequestInit | undefined;

  const fetchImpl = (async (input, init) => {
    requestUrl = String(input);
    requestInit = init;

    return new Response(
      JSON.stringify({
        id: 'drive_file_123',
        mimeType: 'application/pdf',
        size: '3',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }) as typeof fetch;

  const provider = createProvider(fetchImpl);

  const result = await provider.upload({
    key: 'registrations/test/file.pdf',
    body: new Uint8Array([1, 2, 3]),
    contentType: 'application/pdf',
  });

  assert.equal(result, 'drive_file_123');
  assert.match(requestUrl, /uploadType=multipart/);
  assert.equal(requestInit?.method, 'POST');

  const headers = new Headers(requestInit?.headers);
  assert.equal(headers.get('Authorization'), 'Bearer test-access-token');
  assert.match(headers.get('Content-Type') ?? '', /multipart\/related/);

  const bodyText = await new Response(requestInit?.body).text();
  assert.match(bodyText, /registrations\/test\/file\.pdf/);
  assert.match(bodyText, /folder_test_123/);
});

test('Google Drive rejects empty upload', async () => {
  const fetchImpl = (async () => {
    throw new Error('Fetch should not be called');
  }) as typeof fetch;

  const provider = createProvider(fetchImpl);

  await assert.rejects(
    provider.upload({
      key: 'registrations/test/empty.pdf',
      body: new Uint8Array(),
      contentType: 'application/pdf',
    }),
    /tidak boleh kosong/,
  );
});

test('Google Drive download returns binary content', async () => {
  const fetchImpl = (async (input, init) => {
    assert.match(String(input), /drive\/v3\/files\/drive_file_123\?alt=media/);
    assert.equal(
      new Headers(init?.headers).get('Authorization'),
      'Bearer test-access-token',
    );

    return new Response(new Uint8Array([1, 2, 3]), {
      status: 200,
      headers: { 'Content-Type': 'application/pdf' },
    });
  }) as typeof fetch;

  const provider = createProvider(fetchImpl);
  const result = await provider.download('drive_file_123');

  assert.ok(result);
  assert.deepEqual(Array.from(result.body), [1, 2, 3]);
  assert.equal(result.contentType, 'application/pdf');
  assert.equal(result.contentLength, 3);
});

test('Google Drive download returns null when file is missing', async () => {
  const fetchImpl = (async () =>
    new Response('Not found', { status: 404 })
  ) as typeof fetch;

  const provider = createProvider(fetchImpl);
  const result = await provider.download('missing_file_123');

  assert.equal(result, null);
});

test('Google Drive rejects invalid file ID', async () => {
  const fetchImpl = (async () => {
    throw new Error('Fetch should not be called');
  }) as typeof fetch;

  const provider = createProvider(fetchImpl);

  await assert.rejects(
    provider.download('invalid/file/id'),
    /file ID tidak valid/,
  );
});

test('Google Drive delete accepts successful response', async () => {
  let called = false;

  const fetchImpl = (async (input, init) => {
    called = true;
    assert.match(String(input), /drive\/v3\/files\/drive_file_123/);
    assert.equal(init?.method, 'DELETE');

    return new Response(null, { status: 204 });
  }) as typeof fetch;

  const provider = createProvider(fetchImpl);

  await provider.delete('drive_file_123');
  assert.equal(called, true);
});

test('Google Drive delete accepts already missing file', async () => {
  const fetchImpl = (async () =>
    new Response(null, { status: 404 })
  ) as typeof fetch;

  const provider = createProvider(fetchImpl);

  await assert.doesNotReject(
    provider.delete('missing_file_123'),
  );
});

test('Google OAuth token provider caches access token', async () => {
  let tokenRequests = 0;

  const fetchImpl = (async () => {
    tokenRequests++;

    return new Response(
      JSON.stringify({
        access_token: 'cached-access-token',
        expires_in: 3600,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }) as typeof fetch;

  const getAccessToken = createGoogleDriveOAuthTokenProvider(
    {
      clientId: 'test-client-id',
      clientSecret: 'test-client-secret',
      refreshToken: 'test-refresh-token',
      fetchImpl,
    },
  );

  const first = await getAccessToken();
  const second = await getAccessToken();

  assert.equal(first, 'cached-access-token');
  assert.equal(second, 'cached-access-token');
  assert.equal(tokenRequests, 1);
});
