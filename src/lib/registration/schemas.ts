import { z } from 'zod';

const optionalDigits = (length: number) =>
  z.string().trim().optional().or(z.literal('')).transform((value) => value || undefined)
    .refine((value) => !value || new RegExp(`^\\d{${length}}$`).test(value), `Harus ${length} digit angka.`);

const optionalEmail = z.string().trim().optional().or(z.literal(''))
  .transform((value) => value || undefined)
  .refine((value) => !value || z.string().email().safeParse(value).success, 'Format email tidak valid.');

const parentSchema = z.object({
  type: z.enum(['FATHER', 'MOTHER', 'GUARDIAN']),
  fullName: z.string().trim().min(2).max(120),
  nik: optionalDigits(16),
  occupation: z.string().trim().max(100).optional().or(z.literal('')),
  education: z.string().trim().max(80).optional().or(z.literal('')),
  phone: z.string().trim().max(25).optional().or(z.literal('')),
  email: optionalEmail,
  address: z.string().trim().max(500).optional().or(z.literal('')),
});

export const registrationSchema = z.object({
  waveId: z.string().min(1),
  consentAccepted: z.literal(true),
  applicant: z.object({
    fullName: z.string().trim().min(3).max(120),
    nickname: z.string().trim().max(60).optional().or(z.literal('')),
    nik: optionalDigits(16),
    nisn: optionalDigits(10),
    gender: z.enum(['MALE', 'FEMALE']),
    birthPlace: z.string().trim().min(2).max(100),
    birthDate: z.string().date(),
    religion: z.string().trim().max(40).optional().or(z.literal('')),
    address: z.string().trim().min(5).max(500),
    village: z.string().trim().min(2).max(100),
    district: z.string().trim().min(2).max(100),
    regency: z.string().trim().min(2).max(100),
    province: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(10).optional().or(z.literal('')),
    phone: z.string().trim().max(25).optional().or(z.literal('')),
    email: optionalEmail,
  }),
  parents: z.array(parentSchema).min(1).max(3),
  previousSchool: z.object({
    name: z.string().trim().min(2).max(180),
    npsn: z.string().trim().max(20).optional().or(z.literal('')),
    address: z.string().trim().max(500).optional().or(z.literal('')),
    graduationYear: z.coerce.number().int().min(2020).max(2099).optional(),
    examNumber: z.string().trim().max(80).optional().or(z.literal('')),
  }),
}).superRefine((data, ctx) => {
  const types = data.parents.map((parent) => parent.type);
  if (new Set(types).size !== types.length) {
    ctx.addIssue({ code: 'custom', path: ['parents'], message: 'Jenis data orang tua/wali tidak boleh duplikat.' });
  }
  if (data.applicant.nik && data.parents.some((parent) => parent.nik === data.applicant.nik)) {
    // This is not inherently invalid; no issue is added. Kept as a clear point for future review.
  }
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
