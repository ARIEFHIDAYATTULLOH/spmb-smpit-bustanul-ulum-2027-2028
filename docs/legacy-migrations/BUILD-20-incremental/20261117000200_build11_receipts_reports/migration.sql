-- BUILD 11: payment evidence, receipt numbering and audited voiding
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'VOIDED';

ALTER TABLE "PaymentTransaction"
  ADD COLUMN "proofStorageKey" TEXT,
  ADD COLUMN "proofOriginalName" TEXT,
  ADD COLUMN "proofMimeType" TEXT,
  ADD COLUMN "proofSizeBytes" INTEGER,
  ADD COLUMN "receiptNumber" TEXT,
  ADD COLUMN "voidReason" TEXT,
  ADD COLUMN "voidedAt" TIMESTAMP(3),
  ADD COLUMN "voidedById" TEXT;

CREATE UNIQUE INDEX "PaymentTransaction_receiptNumber_key"
  ON "PaymentTransaction"("receiptNumber");

ALTER TABLE "PaymentTransaction"
  ADD CONSTRAINT "PaymentTransaction_voidedById_fkey"
  FOREIGN KEY ("voidedById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "PaymentTransaction_voidedById_idx"
  ON "PaymentTransaction"("voidedById");
