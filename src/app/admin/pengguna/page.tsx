import { requireStaff } from '@/lib/auth/authorization';
import StaffManagement from './staff-management';
export const dynamic = 'force-dynamic';
export default async function StaffManagementPage() {
  await requireStaff(['SUPER_ADMIN']);
  return <StaffManagement />;
}
