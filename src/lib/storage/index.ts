
import { createStorageProviderRegistry } from './storage-provider';
import type {
  StorageProviderMap,
  StorageProviderName,
} from './storage-provider';

import { createR2StorageProvider } from './r2-provider';
import {
  createGoogleDriveOAuthTokenProvider,
  createGoogleDriveStorageProvider,
} from './google-drive-provider';

const providers: StorageProviderMap = {
  R2: createR2StorageProvider(),
};

function hasGoogleDriveConfiguration(): boolean {
  return Boolean(
    process.env.GOOGLE_DRIVE_CLIENT_ID &&
    process.env.GOOGLE_DRIVE_CLIENT_SECRET &&
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN &&
    process.env.GOOGLE_DRIVE_FOLDER_ID,
  );
}

if (hasGoogleDriveConfiguration()) {
  const getAccessToken = createGoogleDriveOAuthTokenProvider({
    clientId: process.env.GOOGLE_DRIVE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_DRIVE_CLIENT_SECRET!,
    refreshToken: process.env.GOOGLE_DRIVE_REFRESH_TOKEN!,
  });

  providers.GOOGLE_DRIVE = createGoogleDriveStorageProvider({
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID!,
    getAccessToken,
  });
}

const storageRegistry = createStorageProviderRegistry(providers);

export function getStorageProvider(name: StorageProviderName) {
  return storageRegistry.get(name);
}

export function getConfiguredStorageProviderName(): StorageProviderName {
  const configured = process.env.SPMB_STORAGE_PROVIDER?.trim() || 'GOOGLE_DRIVE';

  if (configured !== 'R2' && configured !== 'GOOGLE_DRIVE') {
    throw new Error('SPMB_STORAGE_PROVIDER tidak valid.');
  }

  if (configured === 'GOOGLE_DRIVE' && !hasGoogleDriveConfiguration()) {
    throw new Error('Konfigurasi Google Drive belum lengkap.');
  }

  return configured;
}
