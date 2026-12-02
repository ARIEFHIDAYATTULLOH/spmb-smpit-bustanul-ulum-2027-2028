import { redirect } from 'next/navigation';
import type { UserRole } from '@prisma/client';
import { getCurrentStaff } from './session';

export async function requireStaff(allowedRoles?: UserRole[]) {
  const session = await getCurrentStaff();
  if (!session) redirect('/admin');

  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    redirect('/admin/forbidden');
  }

  return session.user;
}
