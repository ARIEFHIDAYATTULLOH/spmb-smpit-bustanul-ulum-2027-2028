import { requireStaff } from '@/lib/auth/authorization';
import DocumentArchiveManager from './manager';
export const dynamic = 'force-dynamic';
export default async function DocumentArchivePage() { await requireStaff(['SUPER_ADMIN','ADMIN','VERIFIKATOR']); return <DocumentArchiveManager />; }
