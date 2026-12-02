import { SelectionCategory } from '@prisma/client';

export const selectionCategories: { category: SelectionCategory; name: string; description: string }[] = [
  { category: 'ADMINISTRATION', name: 'Administrasi', description: 'Pemeriksaan kelengkapan dan kesesuaian administrasi.' },
  { category: 'QURAN_RECITATION', name: "Baca Al-Qur'an", description: 'Penilaian kemampuan membaca Al-Qur’an.' },
  { category: 'GENERAL_INTERVIEW', name: 'Wawancara umum', description: 'Wawancara umum sesuai rubrik yang ditetapkan sekolah.' },
  { category: 'ACADEMIC_TEST', name: 'Tes akademik', description: 'Penilaian hasil tes akademik calon siswa.' },
  { category: 'APPLICANT_INTERVIEW', name: 'Wawancara calon murid', description: 'Wawancara khusus calon murid.' },
  { category: 'PARENT_INTERVIEW', name: 'Wawancara orang tua', description: 'Wawancara khusus orang tua atau wali.' },
];
export const categoryLabel: Record<SelectionCategory, string> = Object.fromEntries(selectionCategories.map((item) => [item.category, item.name])) as Record<SelectionCategory, string>;
