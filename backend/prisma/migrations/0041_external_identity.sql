-- Store the provider subject independently of email and remove it with its owner.
-- No runtime grants until the exchange and owner-scoped management paths exist.
CREATE TABLE "ExternalIdentity" (
  "provider" text NOT NULL CHECK ("provider" ~ '^[a-z][a-z0-9_-]{0,31}$'),
  "subject" text NOT NULL CHECK (length("subject") BETWEEN 1 AND 255),
  "userId" uuid NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("provider", "subject"),
  UNIQUE ("userId", "provider")
);
ALTER TABLE "ExternalIdentity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ExternalIdentity" FORCE ROW LEVEL SECURITY;
