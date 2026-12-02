import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
export const dynamic = 'force-dynamic';
const CreateSchema = z.object({ title: z.string().trim().min(3).max(160), description: z.string().trim().max(2000).optional(), type: z.enum(['VERIFY_DOCUMENTS','REVIEW_REGISTRATION','ENTER_SELECTION_SCORE','REVIEW_PAYMENT','PROCESS_REREGISTRATION','OTHER']), priority: z.number().int().min(1).max(3).default(2), dueAt: z.string().datetime().optional(), registrationNumber: z.string().trim().max(40).optional(), assignedToId: z.string().min(1) });
export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('TASKS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session) return NextResponse.json({ error: 'Sesi tidak valid.' }, { status: 401 });
  const elevated = ['SUPER_ADMIN','ADMIN'].includes(session.user.role);
  const tasks = await prisma.staffTask.findMany({ where: elevated ? {} : { OR: [{ assignedToId: session.user.id }, { createdById: session.user.id }] }, orderBy: [{ status: 'asc' }, { priority: 'asc' }, { dueAt: 'asc' }], take: 200, include: { assignee: { select: { id: true, name: true } }, creator: { select: { id: true, name: true } } } });
  const staff = await prisma.user.findMany({ where: { isActive: true }, select: { id: true, name: true, role: true }, orderBy: { name: 'asc' } });
  return NextResponse.json({ tasks, staff });
}
export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('TASKS', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN','ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat menugaskan pekerjaan.' }, { status: 403 });
  const parsed = CreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data penugasan tidak valid.' }, { status: 400 });
  const data = parsed.data;
  const assignee = await prisma.user.findFirst({ where: { id: data.assignedToId, isActive: true }, select: { id: true } });
  if (!assignee) return NextResponse.json({ error: 'Petugas tidak ditemukan atau tidak aktif.' }, { status: 404 });
  if (data.registrationNumber && !await prisma.registration.findUnique({ where: { registrationNumber: data.registrationNumber }, select: { id: true } })) return NextResponse.json({ error: 'Nomor pendaftaran tidak ditemukan.' }, { status: 404 });
  const task = await prisma.staffTask.create({ data: { ...data, dueAt: data.dueAt ? new Date(data.dueAt) : null, description: data.description || null, registrationNumber: data.registrationNumber || null, createdById: session.user.id }, include: { assignee: { select: { name: true } } } });
  await writeAuditLog({ actorId: session.user.id, action: 'STAFF_TASK_CREATED', entityType: 'StaffTask', entityId: task.id, afterData: { title: task.title, assignedToId: task.assignedToId, type: task.type } });
  return NextResponse.json({ task }, { status: 201 });
}
