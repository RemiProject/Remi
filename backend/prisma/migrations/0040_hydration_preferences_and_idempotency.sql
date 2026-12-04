-- Bloom hydration preferences and retry-safe write keys. Both are owner-scoped.
CREATE TABLE "HydrationPreference" (
  "userId" uuid PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "targetMl" integer CHECK ("targetMl" IS NULL OR "targetMl" BETWEEN 100 AND 10000),
  "defaultAmountMl" integer CHECK ("defaultAmountMl" IS NULL OR "defaultAmountMl" BETWEEN 1 AND 5000),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE "HydrationWriteKey" (
  "userId" uuid NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "key" text NOT NULL CHECK (length("key") BETWEEN 1 AND 200),
  "payloadHash" text NOT NULL CHECK ("payloadHash" ~ '^[a-f0-9]{64}$'),
  -- Keep the key after a user deletes/undoes the entry. A transport retry must
  -- never turn an already-completed undo into a brand-new glass of water.
  "recordId" uuid REFERENCES "HydrationRecord"("id") ON DELETE SET NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("userId", "key")
);
ALTER TABLE "HydrationPreference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HydrationPreference" FORCE ROW LEVEL SECURITY;
CREATE POLICY "HydrationPreference_owner" ON "HydrationPreference" USING ("userId"::text = NULLIF(current_setting('app.user_id',true),'')) WITH CHECK ("userId"::text = NULLIF(current_setting('app.user_id',true),''));
ALTER TABLE "HydrationWriteKey" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HydrationWriteKey" FORCE ROW LEVEL SECURITY;
CREATE POLICY "HydrationWriteKey_owner" ON "HydrationWriteKey" USING ("userId"::text = NULLIF(current_setting('app.user_id',true),'')) WITH CHECK ("userId"::text = NULLIF(current_setting('app.user_id',true),''));
GRANT SELECT, INSERT, UPDATE, DELETE ON "HydrationPreference", "HydrationWriteKey" TO kitchen_runtime;
