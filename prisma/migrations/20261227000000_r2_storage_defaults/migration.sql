ALTER TABLE "ApplicantDocument"
  ALTER COLUMN "storageProvider" SET DEFAULT 'R2';

ALTER TABLE "PaymentTransaction"
  ALTER COLUMN "proofStorageProvider" SET DEFAULT 'R2';
