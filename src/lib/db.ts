import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cache } from 'react';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const requestScopedClients = new WeakMap<object, PrismaClient>();

const globalForDevPrisma = globalThis as unknown as {
  __spmbDevPrisma?: PrismaClient;
};

/**
 * Resolve the database URL from the request-scoped Cloudflare binding.
 *
 * Cloudflare runtime: HYPERDRIVE.connectionString is authoritative, and the
 * PrismaClient is memoized per Worker ExecutionContext (`ctx`) via a WeakMap so
 * multiple queries in the same API Route Handler reuse one client without ever
 * sharing connections across requests.
 * Local Next.js development: DATABASE_URL is allowed as a fallback when the
 * OpenNext Cloudflare context is not available.
 */
export const getDb = cache(async (): Promise<PrismaClient> => {
  let connectionString: string | undefined;
  let requestKey: object | undefined;

  try {
    const { env, ctx } = await getCloudflareContext({ async: true });
    requestKey = ctx;
    const cached = requestScopedClients.get(ctx);
    if (cached) {
      return cached;
    }
    connectionString = env.HYPERDRIVE.connectionString;
  } catch (error) {
    if (process.env.NODE_ENV === 'production' || !process.env.DATABASE_URL) {
      throw new Error(
        'Binding Cloudflare HYPERDRIVE tidak tersedia. Pastikan Worker memiliki binding HYPERDRIVE.',
        { cause: error },
      );
    }
    if (globalForDevPrisma.__spmbDevPrisma) {
      return globalForDevPrisma.__spmbDevPrisma;
    }
    connectionString = process.env.DATABASE_URL;
  }

  if (!connectionString) {
    throw new Error('Koneksi database belum dikonfigurasi.');
  }

  // Cloudflare Workers enforces at most 6 simultaneous outgoing connections per invocation.
  // Cap the request-scoped pool at 4 so parallel Promise.all queries queue safely without hitting socket limits.
  const adapter = new PrismaPg({
    connectionString,
    max: 4,
    idleTimeoutMillis: 1000,
  });
  const client = new PrismaClient({ adapter });

  if (requestKey) {
    requestScopedClients.set(requestKey, client);
  } else if (process.env.NODE_ENV !== 'production') {
    globalForDevPrisma.__spmbDevPrisma = client;
  }

  return client;
});
