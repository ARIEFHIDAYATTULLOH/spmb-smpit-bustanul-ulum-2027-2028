import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cache } from 'react';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

/**
 * Resolve the database URL from the request-scoped Cloudflare binding.
 *
 * Cloudflare runtime: HYPERDRIVE.connectionString is authoritative.
 * Local Next.js development: DATABASE_URL is allowed as a fallback when
 * the OpenNext Cloudflare context is not available.
 *
 * A new PrismaClient is created for each invocation. Do not move this client
 * to module/global scope: Workers invocations must not share live connections.
 */
export const getDb = cache(async (): Promise<PrismaClient> => {
  let connectionString: string | undefined;

  try {
    const { env } = await getCloudflareContext({ async: true });
    connectionString = env.HYPERDRIVE.connectionString;
  } catch (error) {
    if (process.env.NODE_ENV === 'production' || !process.env.DATABASE_URL) {
      throw new Error(
        'Binding Cloudflare HYPERDRIVE tidak tersedia. Pastikan Worker memiliki binding HYPERDRIVE.',
        { cause: error },
      );
    }
    connectionString = process.env.DATABASE_URL;
  }

  if (!connectionString) {
    throw new Error('Koneksi database belum dikonfigurasi.');
  }

  const adapter = new PrismaPg({ connectionString, maxUses: 1 });
  return new PrismaClient({ adapter });
});
