-- The API sets this transaction-local context only after Google verification.
CREATE POLICY "ExternalIdentity_verified_google_subject" ON "ExternalIdentity"
  FOR SELECT TO kitchen_runtime
  USING ("provider" = 'google' AND "subject" = NULLIF(current_setting('app.google_subject', true), ''));
GRANT SELECT ON "ExternalIdentity" TO kitchen_runtime;

CREATE TABLE "GoogleTokenExchange" (
  "digest" text PRIMARY KEY CHECK ("digest" ~ '^[a-f0-9]{64}$'),
  "subject" text NOT NULL CHECK (length("subject") BETWEEN 1 AND 255),
  "expiresAt" timestamptz NOT NULL
);
ALTER TABLE "GoogleTokenExchange" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GoogleTokenExchange" FORCE ROW LEVEL SECURITY;
CREATE POLICY "GoogleTokenExchange_verified_subject" ON "GoogleTokenExchange"
  FOR INSERT TO kitchen_runtime
  WITH CHECK ("subject" = NULLIF(current_setting('app.google_subject', true), ''));
GRANT INSERT ON "GoogleTokenExchange" TO kitchen_runtime;
