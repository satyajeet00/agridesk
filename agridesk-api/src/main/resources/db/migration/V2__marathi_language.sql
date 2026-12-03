-- Marathi joins Hindi and English as a UI/invoice language.
ALTER TABLE dealers DROP CONSTRAINT ck_dealers_language;
ALTER TABLE dealers ADD CONSTRAINT ck_dealers_language CHECK (language IN ('hi', 'en', 'mr'));
