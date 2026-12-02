CREATE TYPE "StaffModule" AS ENUM ('DASHBOARD','REGISTRATION','VERIFICATION','SELECTION','RESULTS','REREGISTRATION','FINANCE','REPORTS','USERS','TASKS','AUDIT_LOG');
CREATE TYPE "StaffPermissionLevel" AS ENUM ('NONE','VIEW','EDIT','APPROVE','MANAGE');
CREATE TYPE "StaffTaskType" AS ENUM ('VERIFY_DOCUMENTS','REVIEW_REGISTRATION','ENTER_SELECTION_SCORE','REVIEW_PAYMENT','PROCESS_REREGISTRATION','OTHER');
CREATE TYPE "StaffTaskStatus" AS ENUM ('OPEN','IN_PROGRESS','BLOCKED','COMPLETED','CANCELLED');

CREATE TABLE "StaffModulePermission" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "module" "StaffModule" NOT NULL,
  "level" "StaffPermissionLevel" NOT NULL DEFAULT 'NONE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StaffModulePermission_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StaffModulePermission_userId_module_key" ON "StaffModulePermission"("userId","module");
CREATE INDEX "StaffModulePermission_module_level_idx" ON "StaffModulePermission"("module","level");
ALTER TABLE "StaffModulePermission" ADD CONSTRAINT "StaffModulePermission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "StaffTask" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "type" "StaffTaskType" NOT NULL DEFAULT 'OTHER',
  "status" "StaffTaskStatus" NOT NULL DEFAULT 'OPEN',
  "priority" INTEGER NOT NULL DEFAULT 2,
  "dueAt" TIMESTAMP(3),
  "registrationNumber" TEXT,
  "assignedToId" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StaffTask_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "StaffTask_assignedToId_status_dueAt_idx" ON "StaffTask"("assignedToId","status","dueAt");
CREATE INDEX "StaffTask_createdById_createdAt_idx" ON "StaffTask"("createdById","createdAt");
CREATE INDEX "StaffTask_registrationNumber_idx" ON "StaffTask"("registrationNumber");
ALTER TABLE "StaffTask" ADD CONSTRAINT "StaffTask_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StaffTask" ADD CONSTRAINT "StaffTask_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
