-- Existing feedback keeps its original owner and household. Legacy rows have no reference.
ALTER TABLE "CookbookFeedback"
  ADD COLUMN "reference" text UNIQUE,
  ADD COLUMN "kind" text CHECK ("kind" IN ('SUPPORT','PROBLEM','IDEA')),
  ADD COLUMN "category" text CHECK ("category" IN ('ACCOUNT','KITCHEN','FOOD','RECIPES','SHOPPING','PLANNING','SETTINGS','PERFORMANCE','OTHER')),
  ADD COLUMN "reproductionSteps" text CHECK (length("reproductionSteps") <= 3000),
  ADD COLUMN "diagnostics" text CHECK (length("diagnostics") <= 256),
  ADD COLUMN "attachmentImageId" uuid REFERENCES "Image"("id") ON DELETE SET NULL,
  ADD COLUMN "status" text NOT NULL DEFAULT 'SUBMITTED'
    CHECK ("status" IN ('SUBMITTED','IN_REVIEW','AWAITING_USER','RESOLVED','CLOSED')),
  ADD CONSTRAINT "feedback_ticket_fields" CHECK (
    ("reference" IS NULL AND "kind" IS NULL) OR
    ("reference" IS NOT NULL AND "kind" IS NOT NULL AND ("kind" = 'IDEA' OR "category" IS NOT NULL))
  );
CREATE INDEX "feedback_inbox" ON "CookbookFeedback" ("userId","householdId","createdAt" DESC,"id" DESC)
  WHERE "reference" IS NOT NULL;

CREATE TABLE "SupportMessage" (
  "id" uuid PRIMARY KEY,
  "requestId" uuid NOT NULL REFERENCES "CookbookFeedback"("id") ON DELETE CASCADE,
  "body" text NOT NULL CHECK (length(btrim("body")) BETWEEN 1 AND 5000),
  "fromSupport" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "support_thread" ON "SupportMessage" ("requestId","createdAt","id");
ALTER TABLE "SupportMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportMessage" FORCE ROW LEVEL SECURITY;
-- The parent policy already requires both the caller and household to match.
CREATE POLICY "support_thread_read" ON "SupportMessage" FOR SELECT USING (
  EXISTS (SELECT 1 FROM "CookbookFeedback" f WHERE f.id = "requestId" AND f."reference" IS NOT NULL)
);
CREATE POLICY "support_thread_write" ON "SupportMessage" FOR INSERT WITH CHECK (
  NOT "fromSupport" AND EXISTS (SELECT 1 FROM "CookbookFeedback" f
    WHERE f.id = "requestId" AND f."reference" IS NOT NULL AND f.status NOT IN ('RESOLVED','CLOSED'))
);
REVOKE ALL ON "SupportMessage" FROM kitchen_runtime;
GRANT SELECT, INSERT ("id","requestId","body") ON "SupportMessage" TO kitchen_runtime;
GRANT UPDATE ("status"), DELETE ON "CookbookFeedback" TO kitchen_runtime;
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
