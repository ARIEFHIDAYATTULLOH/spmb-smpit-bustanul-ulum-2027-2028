import { requireStaff } from '@/lib/auth/authorization';
import NotificationManager from './notification-manager';
export const dynamic = 'force-dynamic';
export default async function NotificationsPage() { await requireStaff(['SUPER_ADMIN','ADMIN','PANITIA','VERIFIKATOR']); return <NotificationManager />; }
