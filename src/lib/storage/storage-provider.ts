export type StorageProviderName = 'R2' | 'GOOGLE_DRIVE';

export interface StorageUploadInput {
  key: string;
  body: Uint8Array;
  contentType: string;
  metadata?: Record<string, string>;
}

export interface StorageDownloadResult {
  body: Uint8Array;
  contentType?: string;
  contentLength?: number;
}

export interface StorageProvider {
  upload(input: StorageUploadInput): Promise<string>;
  download(key: string): Promise<StorageDownloadResult | null>;
  delete(key: string): Promise<void>;
}

export type StorageProviderMap = Partial<
  Record<StorageProviderName, StorageProvider>
>;

export function createStorageProviderRegistry(
  providers: StorageProviderMap,
) {
  return {
    get(name: StorageProviderName): StorageProvider {
      const provider = providers[name];

      if (!provider) {
        throw new Error(
          `Storage provider ${name} belum tersedia atau belum dikonfigurasi.`,
        );
      }

      return provider;
    },
  };
}
