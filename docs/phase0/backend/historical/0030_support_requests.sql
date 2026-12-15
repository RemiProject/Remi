CREATE TABLE "SupportRequest" (
  "id" uuid PRIMARY KEY,
  "reference" text NOT NULL UNIQUE,
  "householdId" uuid NOT NULL REFERENCES "Household"("id") ON DELETE CASCADE,
  "userId" uuid NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "kind" text NOT NULL CHECK ("kind" IN ('SUPPORT', 'PROBLEM', 'IDEA')),
  "category" text NOT NULL DEFAULT '' CHECK (length("category") <= 60),
  "subject" text NOT NULL CHECK (length(btrim("subject")) BETWEEN 1 AND 120),
  "message" text NOT NULL CHECK (length(btrim("message")) BETWEEN 1 AND 5000),
  "reproductionSteps" text NOT NULL DEFAULT '' CHECK (length("reproductionSteps") <= 3000),
  "diagnostics" text NOT NULL DEFAULT '' CHECK (length("diagnostics") <= 1000),
  "attachmentImageId" uuid REFERENCES "Image"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'OPEN' CHECK ("status" IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "SupportRequest_user_created_ix" ON "SupportRequest" ("userId", "createdAt" DESC);
ALTER TABLE "SupportRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportRequest" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SupportRequest_owner_only" ON "SupportRequest"
  USING ("userId"::text = current_setting('app.user_id', true) AND "householdId"::text = current_setting('app.household_id', true))
  WITH CHECK ("userId"::text = current_setting('app.user_id', true) AND "householdId"::text = current_setting('app.household_id', true));
GRANT SELECT, INSERT, UPDATE ON "SupportRequest" TO kitchen_runtime;
