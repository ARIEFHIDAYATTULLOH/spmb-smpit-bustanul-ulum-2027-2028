/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL tidak tersedia.');
}

const adapter = new PrismaPg({
  connectionString,
  maxUses: 1,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const documents = await prisma.applicantDocument.groupBy({
    by: ['storageProvider'],
    _count: { _all: true },
  });

  const proofs = await prisma.paymentTransaction.groupBy({
    by: ['proofStorageProvider'],
    _count: { _all: true },
    where: {
      proofStorageKey: { not: null },
    },
  });

  console.log('\n=== STORAGE DOKUMEN PENDAFTAR ===');
  console.table(documents);

  console.log('\n=== STORAGE BUKTI PEMBAYARAN ===');
  console.table(proofs);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
