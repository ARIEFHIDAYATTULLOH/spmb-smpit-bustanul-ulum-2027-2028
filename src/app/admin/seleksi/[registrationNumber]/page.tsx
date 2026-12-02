import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireStaff } from '@/lib/auth/authorization';
import { getDb } from '@/lib/db';
import ScoreEntry from './score-entry';

export const dynamic = 'force-dynamic';
export default async function SelectionDetailPage({ params }: { params: Promise<{ registrationNumber: string }> }) {
  const prisma = await getDb();
  await requireStaff(['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR']);
  const { registrationNumber } = await params;
  const registration = await prisma.registration.findUnique({ where: { registrationNumber }, include: { academicYear: { select: { id: true, code: true } }, applicant: { select: { fullName: true, nisn: true, nik: true } }, wave: { select: { name: true } }, selectionScores: { include: { component: true, evaluator: { select: { name: true } } } } } });
  if (!registration) notFound();
  if (!['VERIFIED', 'IN_SELECTION'].includes(registration.status)) notFound();
  const components = await prisma.selectionComponent.findMany({ where: { academicYearId: registration.academicYearId, isActive: true }, orderBy: { sortOrder: 'asc' } });
  const scoreMap = new Map(registration.selectionScores.map((item) => [item.componentId, item]));
  const requiredCount = components.filter((item) => item.isRequired).length;
  const completedCount = components.filter((item) => item.isRequired && scoreMap.get(item.id)?.score !== null && scoreMap.has(item.id)).length;
  return <main className="min-h-screen bg-[#f3f6f1]"><header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {registration.academicYear.code}</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Input nilai seleksi</h1></div><Link href="/admin/seleksi" className="text-sm font-semibold text-[#0b5946]">← Daftar seleksi</Link></div></header>
  <div className="mx-auto max-w-5xl px-5 py-8"><section className="rounded-3xl bg-[#073d32] p-6 text-white"><p className="text-xs font-semibold uppercase tracking-wider text-white/65">{registration.registrationNumber}</p><h2 className="mt-2 text-2xl font-semibold">{registration.applicant.fullName}</h2><p className="mt-2 text-sm text-white/75">NISN: {registration.applicant.nisn || 'Belum diisi'} · NIK: {registration.applicant.nik || 'Belum diisi'}</p><div className="mt-5 grid gap-3 border-t border-white/15 pt-4 sm:grid-cols-3"><div><p className="text-xs text-white/60">Gelombang</p><p className="mt-1 text-sm font-medium">{registration.wave.name}</p></div><div><p className="text-xs text-white/60">Progres komponen wajib</p><p className="mt-1 text-sm font-medium">{completedCount}/{requiredCount} dinilai</p></div><div><p className="text-xs text-white/60">Status</p><p className="mt-1 text-sm font-medium">{registration.status === 'VERIFIED' ? 'Terverifikasi' : 'Dalam seleksi'}</p></div></div></section>
  <div className="my-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Catatan penting:</strong> Input nilai belum menetapkan kelulusan. Bobot dan ambang kelulusan masih menunggu keputusan sekolah. Jangan gunakan nilai ini sebagai keputusan penerimaan final.</div>
  <div className="mb-4"><h2 className="text-lg font-semibold text-[#17382f]">Enam kategori penilaian</h2><p className="mt-1 text-sm text-[#68756f]">Nilai dapat diperbarui. Setiap penyimpanan tercatat pada audit aktivitas.</p></div>
  <ScoreEntry registrationId={registration.id} components={components.map((item) => { const existing = scoreMap.get(item.id); return { id: item.id, name: item.name, description: item.description, maxScore: Number(item.maxScore), weight: item.weight === null ? null : Number(item.weight), isRequired: item.isRequired, isActive: item.isActive, score: existing?.score === null || !existing ? null : Number(existing.score), notes: existing?.notes || '' }; })} />
  {components.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#68756f]">Komponen seleksi belum dikonfigurasi.</div>}
  </div></main>;
}
