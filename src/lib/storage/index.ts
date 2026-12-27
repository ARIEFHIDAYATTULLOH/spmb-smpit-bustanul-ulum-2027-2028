import { createStorageProviderRegistry } from './storage-provider';
import type {
  StorageProvider,
  StorageProviderMap,
  StorageProviderName,
} from './storage-provider';

import { createR2StorageProvider } from './r2-provider';
import {
  createGoogleDriveOAuthTokenProvider,
  createGoogleDriveStorageProvider,
} from './google-drive-provider';

const r2Provider = createR2StorageProvider();
let cachedGoogleDriveSignature = '';
let cachedGoogleDriveProvider: StorageProvider | undefined;

function getGoogleDriveConfig() {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();

  if (!clientId || !clientSecret || !refreshToken || !folderId) {
    return null;
  }

  return { clientId, clientSecret, refreshToken, folderId };
}

function hasGoogleDriveConfiguration(): boolean {
  return getGoogleDriveConfig() !== null;
}

function resolveGoogleDriveProvider(): StorageProvider | undefined {
  const config = getGoogleDriveConfig();
  if (!config) {
    cachedGoogleDriveSignature = '';
    cachedGoogleDriveProvider = undefined;
    return undefined;
  }

  const signature = `${config.clientId}|${config.clientSecret}|${config.refreshToken}|${config.folderId}`;
  if (!cachedGoogleDriveProvider || cachedGoogleDriveSignature !== signature) {
    const getAccessToken = createGoogleDriveOAuthTokenProvider({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      refreshToken: config.refreshToken,
    });

    cachedGoogleDriveProvider = createGoogleDriveStorageProvider({
      folderId: config.folderId,
      getAccessToken,
    });
    cachedGoogleDriveSignature = signature;
  }

  return cachedGoogleDriveProvider;
}

export function getStorageProvider(name: StorageProviderName) {
  const providers: StorageProviderMap = {
    R2: r2Provider,
  };

  if (name === 'GOOGLE_DRIVE') {
    const driveProvider = resolveGoogleDriveProvider();
    if (driveProvider) {
      providers.GOOGLE_DRIVE = driveProvider;
    }
  }

  return createStorageProviderRegistry(providers).get(name);
}

export function getConfiguredStorageProviderName(): StorageProviderName {
  const configured = process.env.SPMB_STORAGE_PROVIDER?.trim() || 'R2';

  if (configured !== 'R2' && configured !== 'GOOGLE_DRIVE') {
    throw new Error('SPMB_STORAGE_PROVIDER tidak valid.');
  }

  if (configured === 'GOOGLE_DRIVE' && !hasGoogleDriveConfiguration()) {
    throw new Error('Konfigurasi Google Drive belum lengkap.');
  }

  return configured;
}
