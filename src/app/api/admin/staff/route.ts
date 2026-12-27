import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/crypto';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const PermissionSchema = z.array(z.object({ module: z.enum(['DASHBOARD','REGISTRATION','VERIFICATION','SELECTION','RESULTS','REREGISTRATION','FINANCE','REPORTS','USERS','TASKS','AUDIT_LOG']), level: z.enum(['NONE','VIEW','EDIT','APPROVE','MANAGE']) })).max(11).refine((items) => new Set(items.map((item) => item.module)).size === items.length, 'Modul izin tidak boleh duplikat.').optional();
const CreateSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254), password: z.string().min(12).max(200), role: z.enum(['ADMIN','VERIFIKATOR','PANITIA']), permissions: PermissionSchema });

export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('USERS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || session.user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Hanya Super Administrator yang dapat mengelola akun.' }, { status: 403 });
  const users = await prisma.user.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }], select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true, updatedAt: true, modulePermissions: { select: { module: true, level: true } }, sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true, createdAt: true, expiresAt: true, lastSeenAt: true, ipAddress: true, userAgent: true }, orderBy: { createdAt: 'desc' } } } });
  return NextResponse.json({ users }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('USERS', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || session.user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Hanya Super Administrator yang dapat membuat akun.' }, { status: 403 });
  const parsed = CreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data akun tidak valid. Kata sandi minimal 12 karakter.' }, { status: 400 });
  const email = parsed.data.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return NextResponse.json({ error: 'Email sudah digunakan.' }, { status: 409 });
  const user = await prisma.user.create({ data: { name: parsed.data.name, email, passwordHash: await hashPassword(parsed.data.password), role: parsed.data.role, modulePermissions: { create: (parsed.data.permissions ?? []).map((p) => ({ module: p.module, level: p.level })) } }, select: { id: true, name: true, email: true, role: true, isActive: true } });
  await writeAuditLog({ actorId: session.user.id, action: 'STAFF_CREATED', entityType: 'User', entityId: user.id, afterData: { name: user.name, email: user.email, role: user.role } });
  return NextResponse.json({ user }, { status: 201 });
}
