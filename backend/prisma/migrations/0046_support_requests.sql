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
CREATE POLICY "support_image_owner" ON "Image" AS RESTRICTIVE TO kitchen_runtime
  USING ("type"::text <> 'SUPPORT' OR "uploadedByUserId"::text = current_setting('app.user_id',true))
  WITH CHECK ("type"::text <> 'SUPPORT' OR "uploadedByUserId"::text = current_setting('app.user_id',true));

-- Separate, non-owner Control Center connection. Never grant this group to kitchen_runtime.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='remi_support_api') THEN
    CREATE ROLE remi_support_api NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname='remi_support_api'
      AND (rolsuper OR rolbypassrls OR rolcanlogin OR rolcreaterole OR rolcreatedb OR rolreplication))
     OR pg_has_role('kitchen_runtime','remi_support_api','MEMBER')
     OR pg_has_role('remi_support_api','kitchen_runtime','MEMBER') THEN
    RAISE EXCEPTION 'Unsafe support role configuration';
  END IF;
  IF to_regclass('public."SupportAuditLog"') IS NOT NULL THEN
    REVOKE ALL ON "SupportAuditLog" FROM PUBLIC, kitchen_runtime;
  END IF;
END $$;

-- The default privileges from 0024 must not let a customer mint an admin session or role.
REVOKE ALL ON "AdminRole","AdminPermission","AdminRolePermission","AdminStaff","AdminStaffRole",
  "AdminSession","AdminAuditLog" FROM PUBLIC,kitchen_runtime;
GRANT USAGE ON SCHEMA public TO remi_support_api;
GRANT SELECT (id,name,email,"systemRole","passwordHash","emailVerifiedAt","deletedAt") ON "User" TO remi_support_api;
GRANT SELECT ("deletedAt") ON "Household" TO remi_support_api;
GRANT SELECT ON "AdminRole","AdminRolePermission","AdminStaff","AdminStaffRole" TO remi_support_api;
GRANT SELECT,INSERT,UPDATE ("lastSeenAt","revokedAt") ON "AdminSession" TO remi_support_api;
GRANT SELECT,INSERT ON "AdminAuditLog" TO remi_support_api;

-- The old schema had no assignment column. Keep existing ticket rows byte-for-byte intact.
CREATE TABLE "SupportAssignment" (
  "requestId" uuid PRIMARY KEY REFERENCES "SupportRequest"(id) ON DELETE CASCADE,
  "staffUserId" uuid NOT NULL REFERENCES "AdminStaff"("userId") ON DELETE RESTRICT
);
REVOKE ALL ON "SupportAssignment" FROM PUBLIC,kitchen_runtime;
GRANT SELECT,INSERT,UPDATE ("staffUserId"),DELETE ON "SupportAssignment" TO remi_support_api;
ALTER TABLE "SupportAssignment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SupportAssignment" FORCE ROW LEVEL SECURITY;

-- Transaction-local values are opaque proofs, never an asserted principal or role.
-- Validate the original Control Center cookie and CSRF formats on every statement.
CREATE FUNCTION public.remi_support_actor(capability text, writing boolean DEFAULT false)
RETURNS uuid LANGUAGE sql STABLE SECURITY INVOKER SET search_path=pg_catalog,public AS $$
  SELECT s."staffUserId" FROM public."AdminSession" s
  JOIN public."AdminStaff" a ON a."userId"=s."staffUserId"
  JOIN public."User" u ON u.id=a."userId"
  WHERE s."tokenHash"=encode(sha256(convert_to(nullif(current_setting('remi.admin_token',true),''),'UTF8')),'hex')
    AND (NOT writing OR s."csrfTokenHash"=encode(sha256(convert_to(nullif(current_setting('remi.admin_csrf',true),''),'UTF8')),'hex'))
    AND s."revokedAt" IS NULL AND s."expiresAt">statement_timestamp()
    AND s."lastSeenAt">statement_timestamp()-interval '30 minutes'
    AND u."emailVerifiedAt" IS NOT NULL AND u."deletedAt" IS NULL
    AND a.status='ACTIVE' AND a."suspendedAt" IS NULL AND NOT a."mfaRequired"
    AND EXISTS (SELECT FROM public."AdminStaffRole" sr
      JOIN public."AdminRolePermission" rp ON rp."roleId"=sr."roleId"
      WHERE sr."staffUserId"=a."userId" AND sr."revokedAt" IS NULL AND rp.permission=capability)
$$;
REVOKE ALL ON FUNCTION public.remi_support_actor(text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remi_support_actor(text,boolean) TO remi_support_api;

-- View grants the unassigned queue. Only dispatchers or the named assignee see assigned work.
CREATE POLICY assignment_read ON "SupportAssignment" FOR SELECT TO remi_support_api
  USING (public.remi_support_actor('support:view') IS NOT NULL);
CREATE POLICY assignment_dispatch ON "SupportAssignment" TO remi_support_api
  USING (public.remi_support_actor('support:assign',true) IS NOT NULL)
  WITH CHECK (public.remi_support_actor('support:assign',true) IS NOT NULL AND EXISTS (
    SELECT FROM "AdminStaff" a JOIN "AdminStaffRole" sr ON sr."staffUserId"=a."userId"
    JOIN "AdminRolePermission" rp ON rp."roleId"=sr."roleId"
    WHERE a."userId"="SupportAssignment"."staffUserId" AND a.status='ACTIVE'
      AND sr."revokedAt" IS NULL AND rp.permission='support:view'
  ));

GRANT SELECT, UPDATE(status,"updatedAt") ON "SupportRequest" TO remi_support_api;
GRANT SELECT, INSERT(id,"requestId","authorUserId",body,internal) ON "SupportMessage" TO remi_support_api;

-- Restrictive predicates also intersect the legacy PUBLIC customer-or-admin policies.
CREATE POLICY staff_ticket ON "SupportRequest" TO remi_support_api USING (true) WITH CHECK (true);
CREATE POLICY staff_ticket_scope ON "SupportRequest" AS RESTRICTIVE TO remi_support_api USING (
  public.remi_support_actor('support:view') IS NOT NULL AND (
    public.remi_support_actor('support:assign') IS NOT NULL OR NOT EXISTS (
      SELECT FROM "SupportAssignment" a WHERE a."requestId"="SupportRequest".id
        AND a."staffUserId"<>public.remi_support_actor('support:view')
    )
  )
);
CREATE POLICY staff_ticket_update ON "SupportRequest" AS RESTRICTIVE FOR UPDATE TO remi_support_api
  USING (public.remi_support_actor('support:resolve',true) IS NOT NULL)
  WITH CHECK (public.remi_support_actor('support:resolve',true) IS NOT NULL
    AND status IN ('IN_REVIEW','AWAITING_USER','RESOLVED','CLOSED'));

CREATE POLICY staff_thread ON "SupportMessage" TO remi_support_api USING (true) WITH CHECK (true);
CREATE POLICY staff_thread_scope ON "SupportMessage" AS RESTRICTIVE TO remi_support_api
  USING (EXISTS (SELECT FROM "SupportRequest" t WHERE t.id="requestId"))
  WITH CHECK ("authorUserId"=public.remi_support_actor('support:reply',true) AND EXISTS (
    SELECT FROM "SupportRequest" t WHERE t.id="requestId" AND (internal OR t.status NOT IN ('CLOSED','RESOLVED'))
  ));

GRANT SELECT (id,type,"householdId","uploadedByUserId","storageKey","mimeType","sizeBytes") ON "Image" TO remi_support_api;
CREATE POLICY staff_attachment_read ON "Image" FOR SELECT TO remi_support_api USING (true);
CREATE POLICY staff_attachment_scope ON "Image" AS RESTRICTIVE FOR SELECT TO remi_support_api
  USING (type::text='SUPPORT' AND EXISTS (SELECT FROM "SupportRequest" t
    WHERE t."attachmentImageId"="Image".id AND t."userId"="Image"."uploadedByUserId"
      AND t."householdId"="Image"."householdId"));

-- Erasure can also remove the owner's private uploads after leaving the household.
CREATE POLICY support_attachment_erase_read ON "Image" FOR SELECT TO kitchen_runtime USING (
  type::text='SUPPORT' AND current_setting('app.account_erasure',true)='true'
    AND "uploadedByUserId"::text=current_setting('app.user_id',true)
);
CREATE POLICY support_attachment_erase ON "Image" FOR DELETE TO kitchen_runtime USING (
  type::text='SUPPORT' AND current_setting('app.account_erasure',true)='true'
    AND "uploadedByUserId"::text=current_setting('app.user_id',true)
);
