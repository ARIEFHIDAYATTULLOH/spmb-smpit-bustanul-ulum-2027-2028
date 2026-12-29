import { getCurrentStaff } from '@/lib/auth/session';
import { getActiveAcademicYearCode } from '@/lib/academic-year';
import AdminShell from '@/components/admin-shell';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentStaff();
  if (!session) {
    return <>{children}</>;
  }
  const academicYearCode = await getActiveAcademicYearCode();
  return (
    <AdminShell user={session.user} academicYearCode={academicYearCode}>
      {children}
    </AdminShell>
  );
}
