-- Log in with a mobile number. Email becomes optional (still accepted for older accounts).

ALTER TABLE users ALTER COLUMN email DROP NOT NULL;

-- Each mobile number can belong to one login. Older data may repeat a number (e.g. owner and
-- staff typed the same shop phone): keep it on the earliest user and clear it on the rest,
-- who can still sign in with their email.
UPDATE users SET phone = NULL
WHERE phone IS NOT NULL
  AND EXISTS (
      SELECT 1 FROM users o
      WHERE o.phone = users.phone
        AND (o.created_at < users.created_at OR (o.created_at = users.created_at AND o.id < users.id))
  );

CREATE UNIQUE INDEX uq_users_phone ON users (phone);
