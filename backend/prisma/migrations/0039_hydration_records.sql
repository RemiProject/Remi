-- Remy Bloom: owner-scoped, append-only hydration records.
CREATE TABLE "HydrationRecord" (
  "id" uuid PRIMARY KEY,
  "userId" uuid NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "amountMl" integer NOT NULL CHECK ("amountMl" BETWEEN 1 AND 5000),
  "drankAt" timestamptz NOT NULL DEFAULT now(),
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "HydrationRecord_user_drank_ix" ON "HydrationRecord" ("userId", "drankAt" DESC, "id" DESC);
ALTER TABLE "HydrationRecord" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HydrationRecord" FORCE ROW LEVEL SECURITY;
CREATE POLICY "HydrationRecord_owner_only" ON "HydrationRecord"
  USING ("userId"::text = NULLIF(current_setting('app.user_id', true), ''))
  WITH CHECK ("userId"::text = NULLIF(current_setting('app.user_id', true), ''));
GRANT SELECT, INSERT, DELETE ON "HydrationRecord" TO kitchen_runtime;
