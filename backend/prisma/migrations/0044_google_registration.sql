ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;
ALTER TABLE "ExternalIdentity" ADD COLUMN "consentAt" timestamptz;
CREATE POLICY "ExternalIdentity_register_google" ON "ExternalIdentity"
  FOR INSERT TO kitchen_runtime
  WITH CHECK (
    "provider" = 'google'
    AND "subject" = NULLIF(current_setting('app.google_subject', true), '')
    AND "userId"::text = NULLIF(current_setting('app.user_id', true), '')
  );
GRANT INSERT ON "ExternalIdentity" TO kitchen_runtime;
CREATE POLICY "ExternalIdentity_owner_read" ON "ExternalIdentity" FOR SELECT TO kitchen_runtime
  USING ("userId"::text = NULLIF(current_setting('app.user_id', true), ''));
CREATE POLICY "ExternalIdentity_owner_delete" ON "ExternalIdentity" FOR DELETE TO kitchen_runtime
  USING ("userId"::text = NULLIF(current_setting('app.user_id', true), ''));
GRANT DELETE ON "ExternalIdentity" TO kitchen_runtime;
