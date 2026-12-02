import { requireStaff } from '@/lib/auth/authorization';
import SecuritySessions from './security-sessions';

export const dynamic = 'force-dynamic';
export default async function SecurityPage() {
  await requireStaff(['SUPER_ADMIN']);
  return <SecuritySessions />;
}
