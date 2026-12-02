-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR', 'PANITIA');

-- CreateEnum
CREATE TYPE "StaffModule" AS ENUM ('DASHBOARD', 'REGISTRATION', 'VERIFICATION', 'SELECTION', 'RESULTS', 'REREGISTRATION', 'FINANCE', 'REPORTS', 'USERS', 'TASKS', 'AUDIT_LOG');

-- CreateEnum
CREATE TYPE "StaffPermissionLevel" AS ENUM ('NONE', 'VIEW', 'EDIT', 'APPROVE', 'MANAGE');

-- CreateEnum
CREATE TYPE "StaffTaskType" AS ENUM ('VERIFY_DOCUMENTS', 'REVIEW_REGISTRATION', 'ENTER_SELECTION_SCORE', 'REVIEW_PAYMENT', 'PROCESS_REREGISTRATION', 'OTHER');

-- CreateEnum
CREATE TYPE "StaffTaskStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('WHATSAPP', 'EMAIL');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PREPARED', 'SENT', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_REVISION', 'VERIFIED', 'IN_SELECTION', 'ACCEPTED', 'WAITLISTED', 'REJECTED', 'RE_REGISTERED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "WaveStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'OPEN', 'CLOSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "ParentType" AS ENUM ('FATHER', 'MOTHER', 'GUARDIAN');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('FAMILY_CARD', 'BIRTH_CERTIFICATE', 'PHOTO', 'GRADUATION_CERTIFICATE', 'SCHOOL_REPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('PENDING', 'APPROVED', 'NEEDS_REVISION', 'REJECTED', 'VOIDED');

-- CreateEnum
CREATE TYPE "SelectionCategory" AS ENUM ('ADMINISTRATION', 'QURAN_RECITATION', 'GENERAL_INTERVIEW', 'ACADEMIC_TEST', 'APPLICANT_INTERVIEW', 'PARENT_INTERVIEW');

-- CreateEnum
CREATE TYPE "SelectionResultStatus" AS ENUM ('UNDECIDED', 'ACCEPTED', 'WAITLISTED', 'NOT_ACCEPTED');

-- CreateEnum
CREATE TYPE "ReRegistrationStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReRegistrationPaymentStatus" AS ENUM ('NOT_REQUIRED', 'UNPAID', 'PENDING_VERIFICATION', 'PAID', 'REJECTED');

-- CreateEnum
CREATE TYPE "FeeDiscountValueType" AS ENUM ('FIXED_AMOUNT', 'PERCENTAGE');

-- CreateEnum
CREATE TYPE "FeeAssessmentStatus" AS ENUM ('DRAFT', 'ISSUED', 'VOID');

-- CreateEnum
CREATE TYPE "PaymentComponent" AS ENUM ('SPP', 'BUILDING', 'PANGKAL');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'QRIS', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'VOIDED');

-- CreateEnum
CREATE TYPE "FinanceLedgerEventType" AS ENUM ('PAYMENT_VERIFIED', 'PAYMENT_VOIDED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'PANITIA',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffModulePermission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "module" "StaffModule" NOT NULL,
    "level" "StaffPermissionLevel" NOT NULL DEFAULT 'NONE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffModulePermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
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

-- CreateTable
CREATE TABLE "AcademicYear" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Tahun Pelajaran 2027/2028',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "quotaTotal" INTEGER,
    "registrationFeeAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "registrationFeeFree" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistrationWave" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "quota" INTEGER,
    "status" "WaveStatus" NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegistrationWave_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Applicant" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "nickname" TEXT,
    "nik" TEXT,
    "nisn" TEXT,
    "gender" "Gender",
    "birthPlace" TEXT,
    "birthDate" TIMESTAMP(3),
    "religion" TEXT,
    "address" TEXT,
    "village" TEXT,
    "district" TEXT,
    "regency" TEXT,
    "province" TEXT,
    "postalCode" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Applicant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicantParent" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "type" "ParentType" NOT NULL,
    "fullName" TEXT NOT NULL,
    "nik" TEXT,
    "occupation" TEXT,
    "education" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicantParent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreviousSchool" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "npsn" TEXT,
    "address" TEXT,
    "graduationYear" INTEGER,
    "examNumber" TEXT,

    CONSTRAINT "PreviousSchool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Registration" (
    "id" TEXT NOT NULL,
    "registrationNumber" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "waveId" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "status" "RegistrationStatus" NOT NULL DEFAULT 'SUBMITTED',
    "adminNotes" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Registration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicantDocument" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "type" "DocumentType" NOT NULL,
    "originalName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "reviewerId" TEXT,
    "reviewNotes" TEXT,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),
    "archivedById" TEXT,
    "archiveReason" TEXT,
    "requirementId" TEXT,

    CONSTRAINT "ApplicantDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationLog" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SelectionComponent" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "category" "SelectionCategory" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "maxScore" DECIMAL(7,2) NOT NULL DEFAULT 100,
    "weight" DECIMAL(7,2),
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SelectionComponent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SelectionScore" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "componentId" TEXT NOT NULL,
    "evaluatorId" TEXT,
    "score" DECIMAL(7,2),
    "notes" TEXT,
    "evaluatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SelectionScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SelectionResult" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "status" "SelectionResultStatus" NOT NULL DEFAULT 'UNDECIDED',
    "finalScore" DECIMAL(9,2),
    "decisionNotes" TEXT,
    "decidedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SelectionResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReRegistration" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "status" "ReRegistrationStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "paymentRequired" BOOLEAN NOT NULL DEFAULT false,
    "feeAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "paymentStatus" "ReRegistrationPaymentStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "paymentReference" TEXT,
    "paymentNotes" TEXT,
    "notes" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "reviewerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentRequirement" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "type" "DocumentType" NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "maxSizeBytes" INTEGER NOT NULL DEFAULT 5242880,
    "allowedMimeTypes" TEXT[] DEFAULT ARRAY['image/jpeg', 'image/png', 'application/pdf']::TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastSeenAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistrationAccessToken" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistrationAccessToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSetting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "beforeData" JSONB,
    "afterData" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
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

    CONSTRAINT "NotificationLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentTransaction" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "component" "PaymentComponent" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "reference" TEXT,
    "notes" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedAt" TIMESTAMP(3),
    "verifiedById" TEXT,
    "rejectionReason" TEXT,
    "proofStorageKey" TEXT,
    "proofOriginalName" TEXT,
    "proofMimeType" TEXT,
    "proofSizeBytes" INTEGER,
    "receiptNumber" TEXT,
    "voidReason" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentSppPeriod" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "monthCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentSppPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoginAttempt" (
    "id" TEXT NOT NULL,
    "identifierHash" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "succeeded" BOOLEAN NOT NULL DEFAULT false,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OccupationLevel" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "groupName" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OccupationLevel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeeTariff" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "occupationLevelId" TEXT NOT NULL,
    "unitCode" TEXT NOT NULL DEFAULT 'SMP_IT_BU',
    "sppMonthly" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "buildingFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "pangkalFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "isConfigured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeeTariff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpecialDiscountPolicy" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "sppValueType" "FeeDiscountValueType" NOT NULL DEFAULT 'FIXED_AMOUNT',
    "sppValue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "buildingValueType" "FeeDiscountValueType" NOT NULL DEFAULT 'FIXED_AMOUNT',
    "buildingValue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "requiresEvidence" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpecialDiscountPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SettlementDiscountPolicy" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "valueType" "FeeDiscountValueType" NOT NULL DEFAULT 'PERCENTAGE',
    "sppValue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "buildingValue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SettlementDiscountPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicantFeeProfile" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "occupationLevelId" TEXT NOT NULL,
    "parentOccupation" TEXT,
    "specialDiscountPolicyId" TEXT,
    "assignedById" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicantFeeProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeeAssessment" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "status" "FeeAssessmentStatus" NOT NULL DEFAULT 'DRAFT',
    "academicYearCode" TEXT NOT NULL,
    "unitCode" TEXT NOT NULL,
    "occupationLevelCode" TEXT NOT NULL,
    "occupationLevelName" TEXT NOT NULL,
    "parentOccupationSnapshot" TEXT,
    "sppMonthly" DECIMAL(14,2) NOT NULL,
    "sppMonths" INTEGER NOT NULL DEFAULT 12,
    "sppGross" DECIMAL(14,2) NOT NULL,
    "buildingGross" DECIMAL(14,2) NOT NULL,
    "pangkalGross" DECIMAL(14,2) NOT NULL,
    "specialDiscountCode" TEXT,
    "specialDiscountName" TEXT,
    "specialDiscountPriority" INTEGER,
    "specialDiscountSppValueType" "FeeDiscountValueType",
    "specialDiscountSppValue" DECIMAL(14,2),
    "specialDiscountBuildingValueType" "FeeDiscountValueType",
    "specialDiscountBuildingValue" DECIMAL(14,2),
    "specialDiscountSpp" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "specialDiscountBuilding" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "sppAfterSpecial" DECIMAL(14,2) NOT NULL,
    "buildingAfterSpecial" DECIMAL(14,2) NOT NULL,
    "settlementDiscountType" "FeeDiscountValueType",
    "settlementDiscountSppValue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "settlementDiscountBuildingValue" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "settlementDiscountSpp" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "settlementDiscountBuilding" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "amountDueAfterSpecial" DECIMAL(14,2) NOT NULL,
    "amountDueIfSettled" DECIMAL(14,2) NOT NULL,
    "issuedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeeAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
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

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");

-- CreateIndex
CREATE INDEX "StaffModulePermission_module_level_idx" ON "StaffModulePermission"("module", "level");

-- CreateIndex
CREATE UNIQUE INDEX "StaffModulePermission_userId_module_key" ON "StaffModulePermission"("userId", "module");

-- CreateIndex
CREATE INDEX "StaffTask_assignedToId_status_dueAt_idx" ON "StaffTask"("assignedToId", "status", "dueAt");

-- CreateIndex
CREATE INDEX "StaffTask_createdById_createdAt_idx" ON "StaffTask"("createdById", "createdAt");

-- CreateIndex
CREATE INDEX "StaffTask_registrationNumber_idx" ON "StaffTask"("registrationNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYear_code_key" ON "AcademicYear"("code");

-- CreateIndex
CREATE INDEX "AcademicYear_isActive_idx" ON "AcademicYear"("isActive");

-- CreateIndex
CREATE INDEX "RegistrationWave_academicYearId_status_sortOrder_idx" ON "RegistrationWave"("academicYearId", "status", "sortOrder");

-- CreateIndex
CREATE INDEX "RegistrationWave_startsAt_endsAt_idx" ON "RegistrationWave"("startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "RegistrationWave_academicYearId_code_key" ON "RegistrationWave"("academicYearId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Applicant_nik_key" ON "Applicant"("nik");

-- CreateIndex
CREATE UNIQUE INDEX "Applicant_nisn_key" ON "Applicant"("nisn");

-- CreateIndex
CREATE INDEX "Applicant_fullName_idx" ON "Applicant"("fullName");

-- CreateIndex
CREATE INDEX "ApplicantParent_phone_idx" ON "ApplicantParent"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicantParent_applicantId_type_key" ON "ApplicantParent"("applicantId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "PreviousSchool_applicantId_key" ON "PreviousSchool"("applicantId");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_registrationNumber_key" ON "Registration"("registrationNumber");

-- CreateIndex
CREATE INDEX "Registration_academicYearId_status_submittedAt_idx" ON "Registration"("academicYearId", "status", "submittedAt");

-- CreateIndex
CREATE INDEX "Registration_waveId_status_idx" ON "Registration"("waveId", "status");

-- CreateIndex
CREATE INDEX "Registration_applicantId_idx" ON "Registration"("applicantId");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_academicYearId_applicantId_key" ON "Registration"("academicYearId", "applicantId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicantDocument_storageKey_key" ON "ApplicantDocument"("storageKey");

-- CreateIndex
CREATE INDEX "ApplicantDocument_registrationId_type_idx" ON "ApplicantDocument"("registrationId", "type");

-- CreateIndex
CREATE INDEX "ApplicantDocument_status_uploadedAt_idx" ON "ApplicantDocument"("status", "uploadedAt");

-- CreateIndex
CREATE INDEX "ApplicantDocument_archivedAt_uploadedAt_idx" ON "ApplicantDocument"("archivedAt", "uploadedAt");

-- CreateIndex
CREATE INDEX "VerificationLog_registrationId_createdAt_idx" ON "VerificationLog"("registrationId", "createdAt");

-- CreateIndex
CREATE INDEX "SelectionComponent_academicYearId_isActive_sortOrder_idx" ON "SelectionComponent"("academicYearId", "isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "SelectionComponent_academicYearId_category_key" ON "SelectionComponent"("academicYearId", "category");

-- CreateIndex
CREATE INDEX "SelectionScore_componentId_evaluatorId_idx" ON "SelectionScore"("componentId", "evaluatorId");

-- CreateIndex
CREATE UNIQUE INDEX "SelectionScore_registrationId_componentId_key" ON "SelectionScore"("registrationId", "componentId");

-- CreateIndex
CREATE UNIQUE INDEX "SelectionResult_registrationId_key" ON "SelectionResult"("registrationId");

-- CreateIndex
CREATE INDEX "Announcement_academicYearId_isPublished_publishedAt_idx" ON "Announcement"("academicYearId", "isPublished", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReRegistration_registrationId_key" ON "ReRegistration"("registrationId");

-- CreateIndex
CREATE INDEX "ReRegistration_status_updatedAt_idx" ON "ReRegistration"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "ReRegistration_paymentStatus_updatedAt_idx" ON "ReRegistration"("paymentStatus", "updatedAt");

-- CreateIndex
CREATE INDEX "DocumentRequirement_academicYearId_isActive_sortOrder_idx" ON "DocumentRequirement"("academicYearId", "isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentRequirement_academicYearId_type_key" ON "DocumentRequirement"("academicYearId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "UserSession_tokenHash_key" ON "UserSession"("tokenHash");

-- CreateIndex
CREATE INDEX "UserSession_userId_expiresAt_idx" ON "UserSession"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "UserSession_expiresAt_revokedAt_idx" ON "UserSession"("expiresAt", "revokedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_userId_expiresAt_idx" ON "PasswordResetToken"("userId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "RegistrationAccessToken_tokenHash_key" ON "RegistrationAccessToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RegistrationAccessToken_registrationId_expiresAt_idx" ON "RegistrationAccessToken"("registrationId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "SiteSetting_key_key" ON "SiteSetting"("key");

-- CreateIndex
CREATE INDEX "SiteSetting_updatedById_updatedAt_idx" ON "SiteSetting"("updatedById", "updatedAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "NotificationLog_registrationId_createdAt_idx" ON "NotificationLog"("registrationId", "createdAt");

-- CreateIndex
CREATE INDEX "NotificationLog_status_createdAt_idx" ON "NotificationLog"("status", "createdAt");

-- CreateIndex
CREATE INDEX "NotificationLog_createdById_createdAt_idx" ON "NotificationLog"("createdById", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_receiptNumber_key" ON "PaymentTransaction"("receiptNumber");

-- CreateIndex
CREATE INDEX "PaymentTransaction_registrationId_component_status_idx" ON "PaymentTransaction"("registrationId", "component", "status");

-- CreateIndex
CREATE INDEX "PaymentTransaction_status_createdAt_idx" ON "PaymentTransaction"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PaymentSppPeriod_paymentId_idx" ON "PaymentSppPeriod"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentSppPeriod_registrationId_monthCode_key" ON "PaymentSppPeriod"("registrationId", "monthCode");

-- CreateIndex
CREATE INDEX "LoginAttempt_identifierHash_succeeded_attemptedAt_idx" ON "LoginAttempt"("identifierHash", "succeeded", "attemptedAt");

-- CreateIndex
CREATE INDEX "LoginAttempt_ipHash_succeeded_attemptedAt_idx" ON "LoginAttempt"("ipHash", "succeeded", "attemptedAt");

-- CreateIndex
CREATE INDEX "LoginAttempt_attemptedAt_idx" ON "LoginAttempt"("attemptedAt");

-- CreateIndex
CREATE UNIQUE INDEX "OccupationLevel_code_key" ON "OccupationLevel"("code");

-- CreateIndex
CREATE UNIQUE INDEX "OccupationLevel_sortOrder_key" ON "OccupationLevel"("sortOrder");

-- CreateIndex
CREATE INDEX "OccupationLevel_isActive_sortOrder_idx" ON "OccupationLevel"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "FeeTariff_academicYearId_unitCode_idx" ON "FeeTariff"("academicYearId", "unitCode");

-- CreateIndex
CREATE UNIQUE INDEX "FeeTariff_academicYearId_occupationLevelId_unitCode_key" ON "FeeTariff"("academicYearId", "occupationLevelId", "unitCode");

-- CreateIndex
CREATE INDEX "SpecialDiscountPolicy_academicYearId_isActive_priority_idx" ON "SpecialDiscountPolicy"("academicYearId", "isActive", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "SpecialDiscountPolicy_academicYearId_code_key" ON "SpecialDiscountPolicy"("academicYearId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "SpecialDiscountPolicy_academicYearId_priority_key" ON "SpecialDiscountPolicy"("academicYearId", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "SettlementDiscountPolicy_academicYearId_key" ON "SettlementDiscountPolicy"("academicYearId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicantFeeProfile_registrationId_key" ON "ApplicantFeeProfile"("registrationId");

-- CreateIndex
CREATE INDEX "ApplicantFeeProfile_occupationLevelId_idx" ON "ApplicantFeeProfile"("occupationLevelId");

-- CreateIndex
CREATE INDEX "ApplicantFeeProfile_specialDiscountPolicyId_idx" ON "ApplicantFeeProfile"("specialDiscountPolicyId");

-- CreateIndex
CREATE UNIQUE INDEX "FeeAssessment_registrationId_key" ON "FeeAssessment"("registrationId");

-- CreateIndex
CREATE INDEX "FeeAssessment_status_createdAt_idx" ON "FeeAssessment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "FinanceLedgerEntry_registrationId_component_createdAt_idx" ON "FinanceLedgerEntry"("registrationId", "component", "createdAt");

-- CreateIndex
CREATE INDEX "FinanceLedgerEntry_eventType_createdAt_idx" ON "FinanceLedgerEntry"("eventType", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "FinanceLedgerEntry_paymentId_eventType_key" ON "FinanceLedgerEntry"("paymentId", "eventType");

-- AddForeignKey
ALTER TABLE "StaffModulePermission" ADD CONSTRAINT "StaffModulePermission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffTask" ADD CONSTRAINT "StaffTask_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffTask" ADD CONSTRAINT "StaffTask_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrationWave" ADD CONSTRAINT "RegistrationWave_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantParent" ADD CONSTRAINT "ApplicantParent_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreviousSchool" ADD CONSTRAINT "PreviousSchool_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_waveId_fkey" FOREIGN KEY ("waveId") REFERENCES "RegistrationWave"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantDocument" ADD CONSTRAINT "ApplicantDocument_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantDocument" ADD CONSTRAINT "ApplicantDocument_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantDocument" ADD CONSTRAINT "ApplicantDocument_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantDocument" ADD CONSTRAINT "ApplicantDocument_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "DocumentRequirement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationLog" ADD CONSTRAINT "VerificationLog_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationLog" ADD CONSTRAINT "VerificationLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelectionComponent" ADD CONSTRAINT "SelectionComponent_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelectionScore" ADD CONSTRAINT "SelectionScore_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelectionScore" ADD CONSTRAINT "SelectionScore_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "SelectionComponent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelectionScore" ADD CONSTRAINT "SelectionScore_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelectionResult" ADD CONSTRAINT "SelectionResult_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReRegistration" ADD CONSTRAINT "ReRegistration_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReRegistration" ADD CONSTRAINT "ReRegistration_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRequirement" ADD CONSTRAINT "DocumentRequirement_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistrationAccessToken" ADD CONSTRAINT "RegistrationAccessToken_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteSetting" ADD CONSTRAINT "SiteSetting_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationLog" ADD CONSTRAINT "NotificationLog_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationLog" ADD CONSTRAINT "NotificationLog_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentSppPeriod" ADD CONSTRAINT "PaymentSppPeriod_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "PaymentTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeeTariff" ADD CONSTRAINT "FeeTariff_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeeTariff" ADD CONSTRAINT "FeeTariff_occupationLevelId_fkey" FOREIGN KEY ("occupationLevelId") REFERENCES "OccupationLevel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpecialDiscountPolicy" ADD CONSTRAINT "SpecialDiscountPolicy_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementDiscountPolicy" ADD CONSTRAINT "SettlementDiscountPolicy_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantFeeProfile" ADD CONSTRAINT "ApplicantFeeProfile_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantFeeProfile" ADD CONSTRAINT "ApplicantFeeProfile_occupationLevelId_fkey" FOREIGN KEY ("occupationLevelId") REFERENCES "OccupationLevel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantFeeProfile" ADD CONSTRAINT "ApplicantFeeProfile_specialDiscountPolicyId_fkey" FOREIGN KEY ("specialDiscountPolicyId") REFERENCES "SpecialDiscountPolicy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicantFeeProfile" ADD CONSTRAINT "ApplicantFeeProfile_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeeAssessment" ADD CONSTRAINT "FeeAssessment_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceLedgerEntry" ADD CONSTRAINT "FinanceLedgerEntry_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "PaymentTransaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceLedgerEntry" ADD CONSTRAINT "FinanceLedgerEntry_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceLedgerEntry" ADD CONSTRAINT "FinanceLedgerEntry_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
