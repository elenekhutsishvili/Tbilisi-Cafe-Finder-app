
-- TCF: Support anonymous cafe reviews.
-- Existing reviews remain non-anonymous by default.
-- Inactive users will be anonymized when reviews are displayed.

BEGIN;

ALTER TABLE reviews
ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN NOT NULL DEFAULT FALSE;

COMMIT;
