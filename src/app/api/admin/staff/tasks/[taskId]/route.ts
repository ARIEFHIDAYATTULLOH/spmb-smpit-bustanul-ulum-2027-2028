import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
const Schema = z.object({ status: z.enum(['OPEN','IN_PROGRESS','BLOCKED','COMPLETED','CANCELLED']) });
export async function PATCH(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('TASKS', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session) return NextResponse.json({ error: 'Sesi tidak valid.' }, { status: 401 });
  const { taskId } = await context.params;
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Status tugas tidak valid.' }, { status: 400 });
  const task = await prisma.staffTask.findUnique({ where: { id: taskId } });
  if (!task) return NextResponse.json({ error: 'Tugas tidak ditemukan.' }, { status: 404 });
  if (task.assignedToId !== session.user.id && !['SUPER_ADMIN','ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Anda tidak berwenang mengubah tugas ini.' }, { status: 403 });
  const updated = await prisma.staffTask.update({ where: { id: taskId }, data: { status: parsed.data.status, completedAt: parsed.data.status === 'COMPLETED' ? new Date() : null } });
  await writeAuditLog({ actorId: session.user.id, action: 'STAFF_TASK_STATUS_CHANGED', entityType: 'StaffTask', entityId: taskId, beforeData: { status: task.status }, afterData: { status: updated.status } });
  return NextResponse.json({ task: updated });
}
