-- BUILD 25: append-only financial ledger. Existing verified payments are not backfilled automatically.
CREATE TYPE "FinanceLedgerEventType" AS ENUM ('PAYMENT_VERIFIED', 'PAYMENT_VOIDED');

CREATE TABLE "FinanceLedgerEntry" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "actorId" TEXT,
    "eventType" "FinanceLedgerEventType" NOT NULL,
    "component" "PaymentComponent" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FinanceLedgerEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FinanceLedgerEntry_paymentId_eventType_key" ON "FinanceLedgerEntry"("paymentId", "eventType");
CREATE INDEX "FinanceLedgerEntry_registrationId_component_createdAt_idx" ON "FinanceLedgerEntry"("registrationId", "component", "createdAt");
CREATE INDEX "FinanceLedgerEntry_eventType_createdAt_idx" ON "FinanceLedgerEntry"("eventType", "createdAt");

ALTER TABLE "FinanceLedgerEntry" ADD CONSTRAINT "FinanceLedgerEntry_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "PaymentTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinanceLedgerEntry" ADD CONSTRAINT "FinanceLedgerEntry_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinanceLedgerEntry" ADD CONSTRAINT "FinanceLedgerEntry_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
