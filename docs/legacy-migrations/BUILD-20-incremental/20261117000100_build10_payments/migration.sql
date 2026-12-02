-- BUILD 10: Payment ledger and SPP period tracking
CREATE TYPE "PaymentComponent" AS ENUM ('SPP', 'BUILDING', 'PANGKAL');
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'QRIS', 'OTHER');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED');
ALTER TABLE "FeeAssessment" ADD COLUMN "issuedAt" TIMESTAMP(3);
CREATE TABLE "PaymentTransaction" (
  "id" TEXT NOT NULL, "registrationId" TEXT NOT NULL, "component" "PaymentComponent" NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL, "method" "PaymentMethod" NOT NULL, "reference" TEXT, "notes" TEXT,
  "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION', "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "verifiedAt" TIMESTAMP(3), "verifiedById" TEXT, "rejectionReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "PaymentSppPeriod" (
  "id" TEXT NOT NULL, "paymentId" TEXT NOT NULL, "registrationId" TEXT NOT NULL, "monthCode" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "PaymentSppPeriod_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PaymentTransaction_registrationId_component_status_idx" ON "PaymentTransaction"("registrationId", "component", "status");
CREATE INDEX "PaymentTransaction_status_createdAt_idx" ON "PaymentTransaction"("status", "createdAt");
CREATE UNIQUE INDEX "PaymentSppPeriod_registrationId_monthCode_key" ON "PaymentSppPeriod"("registrationId", "monthCode");
CREATE INDEX "PaymentSppPeriod_paymentId_idx" ON "PaymentSppPeriod"("paymentId");
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PaymentSppPeriod" ADD CONSTRAINT "PaymentSppPeriod_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "PaymentTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
