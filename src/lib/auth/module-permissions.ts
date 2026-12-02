import type { StaffModule, StaffPermissionLevel } from '@prisma/client';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from './session';

const rank: Record<StaffPermissionLevel, number> = { NONE: 0, VIEW: 1, EDIT: 2, APPROVE: 3, MANAGE: 4 };

/** Super Admin is the sole implicit bypass. Every other staff account, including ADMIN,
 * must receive an explicit module permission from the Super Admin. */
export async function hasModulePermission(userId: string, role: string, module: StaffModule, minimum: StaffPermissionLevel = 'VIEW') {
  const prisma = await getDb();
  if (role === 'SUPER_ADMIN') return true;
  const permission = await prisma.staffModulePermission.findUnique({ where: { userId_module: { userId, module } }, select: { level: true } });
  return rank[permission?.level ?? 'NONE'] >= rank[minimum];
}

export async function requireModulePermission(module: StaffModule, minimum: StaffPermissionLevel = 'VIEW') {
  const session = await getCurrentStaff();
  if (!session) return { ok: false as const, status: 401, user: null };
  const allowed = await hasModulePermission(session.user.id, session.user.role, module, minimum);
  return allowed ? { ok: true as const, user: session.user } : { ok: false as const, status: 403, user: session.user };
}

/** API-friendly guard. Returns a JSON 401/403 response when access is denied, otherwise null. */
export async function authorizeApiModule(module: StaffModule, minimum: StaffPermissionLevel = 'VIEW') {
  const access = await requireModulePermission(module, minimum);
  if (access.ok) return null;
  return NextResponse.json(
    { error: access.status === 401 ? 'Sesi login tidak valid atau telah berakhir.' : 'Anda tidak memiliki izin untuk tindakan ini.' },
    { status: access.status, headers: { 'Cache-Control': 'no-store' } },
  );
}
