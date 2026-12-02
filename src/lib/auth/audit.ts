import { getDb } from '@/lib/db';
import { sanitizeAuditPayload } from './audit-redaction';

export async function writeAuditLog(input: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  ipAddress?: string;
  userAgent?: string;
  beforeData?: Record<string, unknown>;
  afterData?: Record<string, unknown>;
}) {
  const prisma = await getDb();
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      ipAddress: input.ipAddress?.slice(0, 64),
      userAgent: input.userAgent?.slice(0, 255),
      beforeData: input.beforeData ? JSON.parse(JSON.stringify(sanitizeAuditPayload(input.beforeData))) : undefined,
      afterData: input.afterData ? JSON.parse(JSON.stringify(sanitizeAuditPayload(input.afterData))) : undefined,
    },
  });
}
