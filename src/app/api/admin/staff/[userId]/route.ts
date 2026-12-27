import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/crypto';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
const Schema = z.object({ name: z.string().trim().min(2).max(100).optional(), role: z.enum(['ADMIN','VERIFIKATOR','PANITIA']).optional(), isActive: z.boolean().optional(), password: z.string().min(12).max(200).optional(), permissions: z.array(z.object({ module: z.enum(['DASHBOARD','REGISTRATION','VERIFICATION','SELECTION','RESULTS','REREGISTRATION','FINANCE','REPORTS','USERS','TASKS','AUDIT_LOG']), level: z.enum(['NONE','VIEW','EDIT','APPROVE','MANAGE']) })).max(11).refine((items) => new Set(items.map((item) => item.module)).size === items.length, 'Modul izin tidak boleh duplikat.').optional() }).refine((v) => Object.keys(v).length > 0);
export async function PATCH(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('USERS', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || session.user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  const { userId } = await context.params;
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Perubahan akun tidak valid.' }, { status: 400 });
  if (userId === session.user.id && parsed.data.isActive === false) return NextResponse.json({ error: 'Anda tidak dapat menonaktifkan akun sendiri.' }, { status: 400 });
  const existing = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true, isActive: true } });
  if (!existing) return NextResponse.json({ error: 'Akun tidak ditemukan.' }, { status: 404 });
  if (existing.role === 'SUPER_ADMIN' && (parsed.data.isActive === false || parsed.data.role)) {
    const activeAdmins = await prisma.user.count({ where: { role: 'SUPER_ADMIN', isActive: true } });
    if (activeAdmins <= 1) return NextResponse.json({ error: 'Tidak dapat mengubah satu-satunya Super Administrator aktif.' }, { status: 409 });
  }
  const { permissions, password, ...fields } = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.user.update({ where: { id: userId }, data: { ...fields, ...(password ? { passwordHash: await hashPassword(password) } : {}) }, select: { id: true, name: true, email: true, role: true, isActive: true } });
    if (permissions) {
      await tx.staffModulePermission.deleteMany({ where: { userId } });
      if (permissions.length) await tx.staffModulePermission.createMany({ data: permissions.map((p) => ({ userId, module: p.module, level: p.level })) });
    }
    if (parsed.data.isActive === false || password) await tx.userSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return result;
  });
  await writeAuditLog({ actorId: session.user.id, action: 'STAFF_UPDATED', entityType: 'User', entityId: userId, beforeData: existing, afterData: { ...updated, passwordChanged: Boolean(password), permissionsChanged: Boolean(permissions) } });
  return NextResponse.json({ user: updated, sessionsRevoked: parsed.data.isActive === false || Boolean(password) });
}
