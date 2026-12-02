ALTER TABLE "ApplicantDocument"
  ALTER COLUMN "storageProvider" SET DEFAULT 'GOOGLE_DRIVE';

ALTER TABLE "PaymentTransaction"
  ALTER COLUMN "proofStorageProvider" SET DEFAULT 'GOOGLE_DRIVE';