CREATE TYPE "NotificationChannel" AS ENUM ('WHATSAPP', 'EMAIL');
CREATE TYPE "NotificationStatus" AS ENUM ('PREPARED', 'SENT', 'FAILED', 'CANCELLED');
CREATE TABLE "NotificationLog" (
  "id" TEXT NOT NULL,
  "registrationId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "channel" "NotificationChannel" NOT NULL DEFAULT 'WHATSAPP',
  "templateKey" TEXT NOT NULL,
  "recipientName" TEXT NOT NULL,
  "recipientAddress" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" "NotificationStatus" NOT NULL DEFAULT 'PREPARED',
  "providerReference" TEXT,
  "sentAt" TIMESTAMP(3),
  "failureReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "NotificationLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "NotificationLog_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "NotificationLog_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "NotificationLog_registrationId_createdAt_idx" ON "NotificationLog"("registrationId", "createdAt");
CREATE INDEX "NotificationLog_status_createdAt_idx" ON "NotificationLog"("status", "createdAt");
CREATE INDEX "NotificationLog_createdById_createdAt_idx" ON "NotificationLog"("createdById", "createdAt");
