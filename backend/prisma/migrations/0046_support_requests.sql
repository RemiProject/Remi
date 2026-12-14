-- Pending release. Older Remi backups already have the customer service tables,
-- including private staff notes. Never reinterpret those notes as customer messages.
CREATE TABLE IF NOT EXISTS "SupportRequest" (
  id uuid PRIMARY KEY,
  "userId" uuid NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  "householdId" uuid NOT NULL REFERENCES "Household"(id) ON DELETE CASCADE,
  reference text NOT NULL UNIQUE,
  kind text NOT NULL CHECK (kind IN ('SUPPORT','PROBLEM','IDEA')),
  subject text NOT NULL CHECK (length(btrim(subject)) BETWEEN 1 AND 120),
  message text NOT NULL CHECK (length(btrim(message)) BETWEEN 1 AND 5000),
  category text NOT NULL DEFAULT '' CHECK (length(category) <= 60),
  "reproductionSteps" text NOT NULL DEFAULT '' CHECK (length("reproductionSteps") <= 3000),
  diagnostics text NOT NULL DEFAULT '' CHECK (length(diagnostics) <= 256),
  "attachmentImageId" uuid REFERENCES "Image"(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'SUBMITTED'
    CHECK (status IN ('SUBMITTED','IN_REVIEW','AWAITING_USER','RESOLVED','CLOSED')),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "SupportMessage" (
  id uuid PRIMARY KEY,
  "requestId" uuid NOT NULL REFERENCES "SupportRequest"(id) ON DELETE CASCADE,
  "authorUserId" uuid NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT,
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 5000),
  internal boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_customer_inbox ON "SupportRequest" ("userId","householdId","createdAt" DESC,id DESC);
CREATE INDEX IF NOT EXISTS support_customer_thread ON "SupportMessage" ("requestId","createdAt",id) WHERE NOT internal;

ALTER TABLE "SupportRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportRequest" FORCE ROW LEVEL SECURITY;
ALTER TABLE "SupportMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportMessage" FORCE ROW LEVEL SECURITY;
REVOKE ALL ON "SupportRequest","SupportMessage" FROM PUBLIC,kitchen_runtime;
GRANT SELECT, INSERT (id,"userId","householdId",reference,kind,category,subject,message,"reproductionSteps",diagnostics,"attachmentImageId"),
  UPDATE (status), DELETE ON "SupportRequest" TO kitchen_runtime;
GRANT SELECT, INSERT (id,"requestId","authorUserId",body) ON "SupportMessage" TO kitchen_runtime;

-- Restrictive policies intersect with any grants/policies present on a restored backup.
CREATE POLICY ticket_runtime ON "SupportRequest" TO kitchen_runtime USING (true) WITH CHECK (true);
CREATE POLICY ticket_scope ON "SupportRequest" AS RESTRICTIVE TO kitchen_runtime USING (
  "userId"::text = current_setting('app.user_id',true) AND
  ("householdId"::text = current_setting('app.household_id',true)
    OR current_setting('app.account_erasure',true)='true')
) WITH CHECK (
  "userId"::text = current_setting('app.user_id',true)
  AND "householdId"::text = current_setting('app.household_id',true)
);
CREATE POLICY ticket_attachment ON "SupportRequest" AS RESTRICTIVE FOR INSERT TO kitchen_runtime
  WITH CHECK ("attachmentImageId" IS NULL OR EXISTS (
    SELECT 1 FROM "Image" i WHERE i.id="attachmentImageId" AND i.type::text='SUPPORT'
      AND i."uploadedByUserId"="SupportRequest"."userId" AND i."householdId"="SupportRequest"."householdId"
  ));
CREATE POLICY ticket_erase ON "SupportRequest" AS RESTRICTIVE FOR DELETE TO kitchen_runtime
  USING (current_setting('app.account_erasure',true)='true');
CREATE POLICY ticket_transition ON "SupportRequest" AS RESTRICTIVE FOR UPDATE TO kitchen_runtime
  USING (status='AWAITING_USER') WITH CHECK (status='IN_REVIEW');

CREATE POLICY message_runtime ON "SupportMessage" TO kitchen_runtime USING (true) WITH CHECK (true);
CREATE POLICY message_scope ON "SupportMessage" AS RESTRICTIVE TO kitchen_runtime USING (
  NOT internal AND EXISTS (SELECT 1 FROM "SupportRequest" t WHERE t.id="requestId")
) WITH CHECK (
  NOT internal AND "authorUserId"::text=current_setting('app.user_id',true) AND EXISTS (
    SELECT 1 FROM "SupportRequest" t WHERE t.id="requestId" AND t.status NOT IN ('RESOLVED','CLOSED')
  )
);

GRANT DELETE ON "CookbookFeedback" TO kitchen_runtime;
-- The existing erasure handler clears the household setting before deleting personal tables.
CREATE POLICY "feedback_erase_read" ON "CookbookFeedback" FOR SELECT USING (
  current_setting('app.account_erasure',true) = 'true' AND "userId"::text = current_setting('app.user_id',true)
);
CREATE POLICY "feedback_erase" ON "CookbookFeedback" FOR DELETE USING (
  current_setting('app.account_erasure',true) = 'true' AND "userId"::text = current_setting('app.user_id',true)
);
CREATE POLICY "feedback_delete_only_for_erasure" ON "CookbookFeedback" AS RESTRICTIVE FOR DELETE
  USING (current_setting('app.account_erasure',true) = 'true');

-- Never publish support screenshots in the shared photo archive, even before ticket submission.
ALTER TYPE "ImageType" ADD VALUE IF NOT EXISTS 'SUPPORT';
CREATE POLICY "support_image_owner" ON "Image" AS RESTRICTIVE
  USING ("type"::text <> 'SUPPORT' OR "uploadedByUserId"::text = current_setting('app.user_id',true))
  WITH CHECK ("type"::text <> 'SUPPORT' OR "uploadedByUserId"::text = current_setting('app.user_id',true));
