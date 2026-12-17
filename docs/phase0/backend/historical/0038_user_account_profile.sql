-- Personal profile fields are nullable for backward compatibility. Legacy display names
-- remain intact; clients ask the user to add missing structured names instead of guessing.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "firstName" text;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastName" text;

CREATE TABLE IF NOT EXISTS "UserAvatar" (
  "userId" uuid PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "storageKey" text NOT NULL UNIQUE,
  "mimeType" varchar(64) NOT NULL,
  "sizeBytes" bigint NOT NULL CHECK ("sizeBytes" > 0),
  "createdAt" timestamptz(6) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(6) NOT NULL DEFAULT now()
);
