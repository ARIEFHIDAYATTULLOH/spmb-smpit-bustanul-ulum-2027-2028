-- CreateEnum
CREATE TYPE "StorageProvider" AS ENUM ('R2', 'GOOGLE_DRIVE');

-- AlterTable
ALTER TABLE "ApplicantDocument" ADD COLUMN     "storageProvider" "StorageProvider" NOT NULL DEFAULT 'R2';

-- AlterTable
ALTER TABLE "PaymentTransaction" ADD COLUMN     "proofStorageProvider" "StorageProvider" NOT NULL DEFAULT 'R2',
ADD COLUMN     "proofUploadedAt" TIMESTAMP(3);
