-- Add café ownership tracking safely.
-- Existing cafés remain with created_by_user_id = NULL.

BEGIN;

ALTER TABLE cafes
ADD COLUMN IF NOT EXISTS created_by_user_id INT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_cafes_created_by'
          AND conrelid = 'cafes'::regclass
    ) THEN
        ALTER TABLE cafes
        ADD CONSTRAINT fk_cafes_created_by
            FOREIGN KEY (created_by_user_id)
            REFERENCES users(user_id)
            ON DELETE SET NULL;
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_cafes_created_by_user_id
    ON cafes(created_by_user_id);

COMMIT;