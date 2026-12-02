
import { loadEnvConfig } from '@next/env';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../src/lib/auth/crypto';

// Memuat .env, .env.local, dan variabel lingkungan Next.js.
loadEnvConfig(process.cwd());

async function main() {
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      'Isi BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL, dan BOOTSTRAP_ADMIN_PASSWORD.',
    );
  }

  if (password.length < 14) {
    throw new Error('Kata sandi Super Admin minimal 14 karakter.');
  }

  if (
    !process.env.AUTH_SECRET ||
    process.env.AUTH_SECRET.length < 32 ||
    !process.env.PASSWORD_PEPPER ||
    process.env.PASSWORD_PEPPER.length < 32
  ) {
    throw new Error(
      'AUTH_SECRET dan PASSWORD_PEPPER masing-masing minimal 32 karakter wajib dikonfigurasi.',
    );
  }

  const connectionString =
    process.env.DIRECT_URL || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      'DIRECT_URL atau DATABASE_URL wajib dikonfigurasi untuk bootstrap.',
    );
  }

  const adapter = new PrismaPg({
    connectionString,
    maxUses: 1,
  });

  const prisma = new PrismaClient({ adapter });

  try {
    const existingSuperAdmin = await prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' },
    });

    if (existingSuperAdmin) {
      throw new Error(
        'Super Admin sudah ada. Bootstrap awal ditolak untuk mencegah pengambilalihan akun.',
      );
    }

    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });

    if (existingEmail) {
      throw new Error(
        'Email sudah digunakan. Gunakan email lain yang dikelola sekolah.',
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'SUPER_ADMIN',
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log(
      `Super Admin berhasil dibuat: ${user.email} (${user.role}).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : 'Bootstrap gagal.',
  );
  process.exitCode = 1;
});
