import { Prisma } from '@prisma/client';
import { getDb } from '@/lib/db';

/**
 * Execute a short finance write under PostgreSQL SERIALIZABLE isolation.
 * Prisma P2034 is retried because PostgreSQL may abort one concurrent writer
 * to preserve serializable ordering. The callback must be safe to retry and
 * must not perform external side effects (email, WhatsApp, object storage).
 */
export async function runSerializableFinanceTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
  maxAttempts = 3,
): Promise<T> {
  const prisma = await getDb();
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 10_000,
      });
    } catch (error) {
      lastError = error;
      const code = typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
      if (code !== 'P2034' || attempt === maxAttempts) throw error;
    }
  }
  throw lastError;
}
