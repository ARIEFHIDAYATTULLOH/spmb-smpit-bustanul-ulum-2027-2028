import { getDb } from '@/lib/db';

export function getFallbackAcademicYearCode(now = new Date()): string {
  const year = now.getFullYear();
  return `${year}/${year + 1}`;
}

export function suggestNextAcademicYearCode(currentCode?: string | null, now = new Date()): string {
  const match = currentCode?.trim().match(/^(\d{4})\/(\d{4})$/);
  if (match) {
    const nextStart = Number(match[1]) + 1;
    const nextEnd = Number(match[2]) + 1;
    return `${nextStart}/${nextEnd}`;
  }
  const year = now.getFullYear() + 1;
  return `${year}/${year + 1}`;
}

export async function getActiveAcademicYear(): Promise<{ id: string; code: string; name: string } | null> {
  try {
    const prisma = await getDb();
    return await prisma.academicYear.findFirst({
      where: { isActive: true },
      select: { id: true, code: true, name: true },
    });
  } catch {
    return null;
  }
}

export async function getActiveAcademicYearCode(): Promise<string> {
  const active = await getActiveAcademicYear();
  return active?.code ?? getFallbackAcademicYearCode();
}
