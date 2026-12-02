-- BUILD 16: document archive metadata. Files remain in private R2 storage.
ALTER TABLE "ApplicantDocument"
  ADD COLUMN "archivedAt" TIMESTAMP(3),
  ADD COLUMN "archivedById" TEXT,
  ADD COLUMN "archiveReason" TEXT;

CREATE INDEX "ApplicantDocument_archivedAt_uploadedAt_idx"
  ON "ApplicantDocument"("archivedAt", "uploadedAt");

ALTER TABLE "ApplicantDocument"
  ADD CONSTRAINT "ApplicantDocument_archivedById_fkey"
  FOREIGN KEY ("archivedById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
