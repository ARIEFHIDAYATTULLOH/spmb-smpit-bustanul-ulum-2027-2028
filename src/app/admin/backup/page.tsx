import { requireStaff } from '@/lib/auth/authorization';
import BackupManager from './manager';
export const dynamic = 'force-dynamic';
export default async function BackupPage() { await requireStaff(['SUPER_ADMIN']); return <BackupManager />; }
