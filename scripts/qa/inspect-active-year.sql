SELECT
    id,
    code,
    name,
    "isActive",
    "registrationFeeFree",
    "registrationFeeAmount",
    "quotaTotal"
FROM "AcademicYear"
WHERE "isActive" = true;
