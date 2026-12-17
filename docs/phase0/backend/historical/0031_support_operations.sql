ALTER TABLE "SupportRequest" DROP CONSTRAINT "SupportRequest_status_check";
ALTER TABLE "SupportRequest" ADD CONSTRAINT "SupportRequest_status_check" CHECK ("status" IN ('SUBMITTED', 'IN_REVIEW', 'AWAITING_USER', 'RESOLVED', 'CLOSED'));
ALTER TABLE "SupportRequest" ALTER COLUMN "status" SET DEFAULT 'SUBMITTED';
UPDATE "SupportRequest" SET "status" = 'SUBMITTED' WHERE "status" = 'OPEN';
UPDATE "SupportRequest" SET "status" = 'IN_REVIEW' WHERE "status" = 'IN_PROGRESS';

CREATE TABLE "SupportMessage" (
  "id" uuid PRIMARY KEY,
  "requestId" uuid NOT NULL REFERENCES "SupportRequest"("id") ON DELETE CASCADE,
  "authorUserId" uuid NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
  "body" text NOT NULL CHECK (length(btrim("body")) BETWEEN 1 AND 5000),
  "internal" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "SupportMessage_request_created_ix" ON "SupportMessage" ("requestId", "createdAt");
CREATE TABLE "SupportAuditLog" (
  "id" uuid PRIMARY KEY,
  "requestId" uuid NOT NULL REFERENCES "SupportRequest"("id") ON DELETE CASCADE,
  "actorUserId" uuid NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
  "action" text NOT NULL,
  "detail" text NOT NULL DEFAULT '',
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "SupportAuditLog_request_created_ix" ON "SupportAuditLog" ("requestId", "createdAt");

DROP POLICY "SupportRequest_owner_only" ON "SupportRequest";
CREATE POLICY "SupportRequest_customer_or_admin" ON "SupportRequest"
  USING ("userId"::text = current_setting('app.user_id', true) OR EXISTS (SELECT 1 FROM "User" u WHERE u."id"::text = current_setting('app.user_id', true) AND u."systemRole" = 'ADMIN'))
  WITH CHECK ("userId"::text = current_setting('app.user_id', true));
ALTER TABLE "SupportMessage" ENABLE ROW LEVEL SECURITY; ALTER TABLE "SupportMessage" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SupportMessage_customer_or_admin" ON "SupportMessage"
  USING (EXISTS (SELECT 1 FROM "SupportRequest" r WHERE r."id" = "requestId" AND (r."userId"::text = current_setting('app.user_id', true) OR EXISTS (SELECT 1 FROM "User" u WHERE u."id"::text = current_setting('app.user_id', true) AND u."systemRole" = 'ADMIN'))))
  WITH CHECK ("authorUserId"::text = current_setting('app.user_id', true));
ALTER TABLE "SupportAuditLog" ENABLE ROW LEVEL SECURITY; ALTER TABLE "SupportAuditLog" FORCE ROW LEVEL SECURITY;
CREATE POLICY "SupportAuditLog_admin_only" ON "SupportAuditLog" USING (EXISTS (SELECT 1 FROM "User" u WHERE u."id"::text = current_setting('app.user_id', true) AND u."systemRole" = 'ADMIN'));
GRANT SELECT, INSERT, UPDATE ON "SupportRequest", "SupportMessage", "SupportAuditLog" TO kitchen_runtime;
