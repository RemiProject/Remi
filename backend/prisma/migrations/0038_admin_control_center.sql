-- Phase 1: Remy Control Center foundation.
-- Additive only: creates new administrative tables and seeds default roles/permissions.
-- No existing table is altered, and no existing row is read, rewritten or deleted.

-- Permission vocabulary. Keys are resource:action; the seed below is the single default catalogue.
CREATE TABLE "AdminPermission" (
  "key"         text PRIMARY KEY,
  "description" text NOT NULL,
  CONSTRAINT "AdminPermission_key_ck" CHECK ("key" ~ '^[a-z_]+:[a-z_]+$')
);

CREATE TABLE "AdminRole" (
  "id"        uuid PRIMARY KEY,
  "key"       text NOT NULL UNIQUE,
  "name"      text NOT NULL,
  "isSystem"  boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "AdminRole_key_ck" CHECK ("key" ~ '^[a-z][a-z0-9_]{1,47}$')
);

CREATE TABLE "AdminRolePermission" (
  "roleId"     uuid NOT NULL REFERENCES "AdminRole"("id") ON DELETE CASCADE,
  "permission" text NOT NULL REFERENCES "AdminPermission"("key") ON DELETE RESTRICT,
  PRIMARY KEY ("roleId", "permission")
);

-- A staff member is a platform User that has been explicitly provisioned. Customer accounts never gain a row here.
CREATE TABLE "AdminStaff" (
  "userId"        uuid PRIMARY KEY REFERENCES "User"("id") ON DELETE RESTRICT,
  "status"        text NOT NULL DEFAULT 'ACTIVE',
  "mfaRequired"   boolean NOT NULL DEFAULT true,
  "mfaEnrolledAt" timestamptz,
  "suspendedAt"   timestamptz,
  "createdAt"     timestamptz NOT NULL DEFAULT now(),
  "updatedAt"     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "AdminStaff_status_ck" CHECK ("status" IN ('ACTIVE', 'SUSPENDED')),
  CONSTRAINT "AdminStaff_suspended_ck" CHECK (("status" = 'SUSPENDED') = ("suspendedAt" IS NOT NULL))
);

-- Multiple roles per staff member. Revocation keeps history; a role can be granted again later.
CREATE TABLE "AdminStaffRole" (
  "id"              uuid PRIMARY KEY,
  "staffUserId"     uuid NOT NULL REFERENCES "AdminStaff"("userId") ON DELETE RESTRICT,
  "roleId"          uuid NOT NULL REFERENCES "AdminRole"("id") ON DELETE RESTRICT,
  "grantedByUserId" uuid REFERENCES "User"("id") ON DELETE RESTRICT,
  "grantedAt"       timestamptz NOT NULL DEFAULT now(),
  "revokedAt"       timestamptz,
  CONSTRAINT "AdminStaffRole_revoke_after_grant_ck" CHECK ("revokedAt" IS NULL OR "revokedAt" >= "grantedAt")
);
CREATE UNIQUE INDEX "AdminStaffRole_active_uq" ON "AdminStaffRole" ("staffUserId", "roleId") WHERE "revokedAt" IS NULL;
CREATE INDEX "AdminStaffRole_staff_active_ix" ON "AdminStaffRole" ("staffUserId") WHERE "revokedAt" IS NULL;

-- Separate from the customer "Session" table: administrative sessions are never accepted by mobile endpoints.
-- Only SHA-256 hashes of the session and CSRF tokens are stored.
CREATE TABLE "AdminSession" (
  "id"            uuid PRIMARY KEY,
  "staffUserId"   uuid NOT NULL REFERENCES "AdminStaff"("userId") ON DELETE CASCADE,
  "tokenHash"     text NOT NULL UNIQUE,
  "csrfTokenHash" text NOT NULL,
  "createdAt"     timestamptz NOT NULL DEFAULT now(),
  "expiresAt"     timestamptz NOT NULL,
  "lastSeenAt"    timestamptz NOT NULL DEFAULT now(),
  "revokedAt"     timestamptz,
  "userAgent"     text,
  CONSTRAINT "AdminSession_expires_after_created_ck" CHECK ("expiresAt" > "createdAt")
);
CREATE INDEX "AdminSession_staff_active_ix" ON "AdminSession" ("staffUserId") WHERE "revokedAt" IS NULL;
CREATE INDEX "AdminSession_expiresAt_ix" ON "AdminSession" ("expiresAt");

-- Append-only audit trail. No foreign keys, so an audit row survives later account changes.
-- Summaries must never contain passwords, tokens, secrets or unnecessary personal data (enforced in application code).
CREATE TABLE "AdminAuditLog" (
  "id"          uuid PRIMARY KEY,
  "occurredAt"  timestamptz NOT NULL DEFAULT now(),
  "actorUserId" uuid,
  "action"      text NOT NULL,
  "targetType"  text,
  "targetId"    text,
  "outcome"     text NOT NULL,
  "requestId"   text,
  "summary"     jsonb NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT "AdminAuditLog_outcome_ck" CHECK ("outcome" IN ('SUCCESS', 'DENIED', 'FAILURE'))
);
CREATE INDEX "AdminAuditLog_occurredAt_ix" ON "AdminAuditLog" ("occurredAt" DESC);
CREATE INDEX "AdminAuditLog_actor_ix" ON "AdminAuditLog" ("actorUserId", "occurredAt" DESC);

CREATE FUNCTION "AdminAuditLog_reject_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'AdminAuditLog is append-only' USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER "AdminAuditLog_no_update_delete"
  BEFORE UPDATE OR DELETE ON "AdminAuditLog"
  FOR EACH ROW EXECUTE FUNCTION "AdminAuditLog_reject_mutation"();

CREATE TRIGGER "AdminAuditLog_no_truncate"
  BEFORE TRUNCATE ON "AdminAuditLog"
  FOR EACH STATEMENT EXECUTE FUNCTION "AdminAuditLog_reject_mutation"();

-- Defence in depth: the runtime group role (created in 0024) may insert and read audit rows only.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kitchen_runtime') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON "AdminAuditLog" FROM kitchen_runtime;
  END IF;
END;
$$;

-- Default permission catalogue (Phase 1). Only overview, health and audit are wired to features in this phase;
-- the rest are reserved so later modules reuse the same vocabulary instead of inventing new keys.
INSERT INTO "AdminPermission" ("key", "description") VALUES
  ('overview:view', 'See the administrative overview summary'),
  ('health:view', 'See system health and technical diagnostics'),
  ('customers:view', 'Look up customer accounts (limited fields)'),
  ('customers:update', 'Update customer account details'),
  ('customers:suspend', 'Suspend a customer account'),
  ('customers:restore', 'Restore a suspended customer account'),
  ('customers:export', 'Export customer data'),
  ('support:view', 'View support requests'),
  ('support:reply', 'Reply to support requests'),
  ('support:assign', 'Assign support requests to staff'),
  ('support:resolve', 'Resolve or close support requests'),
  ('issues:view', 'View reported issues'),
  ('issues:resolve', 'Resolve reported issues'),
  ('suggestions:view', 'View user suggestions'),
  ('suggestions:resolve', 'Resolve user suggestions'),
  ('data:view', 'View data management tools'),
  ('data:export', 'Export operational data'),
  ('content:view', 'View recipes and ingredients'),
  ('content:create', 'Create recipes and ingredients'),
  ('content:update', 'Update recipes and ingredients'),
  ('content:delete', 'Delete recipes and ingredients'),
  ('devices:view', 'View devices and AI status'),
  ('devices:update', 'Update device and AI configuration'),
  ('analytics:view', 'View aggregate analytics'),
  ('analytics:export', 'Export aggregate analytics'),
  ('team:view', 'View staff members and roles'),
  ('team:assign', 'Assign and revoke staff roles'),
  ('team:manage_permissions', 'Change role permission sets'),
  ('roles:manage', 'Create and retire custom roles'),
  ('audit:view', 'Read administrative audit logs'),
  ('settings:view', 'View administrative settings'),
  ('settings:update', 'Change administrative settings');

INSERT INTO "AdminRole" ("id", "key", "name", "isSystem") VALUES
  ('5b1f0c10-0000-4000-8000-000000000001', 'super_admin', 'Super Admin', true),
  ('5b1f0c10-0000-4000-8000-000000000002', 'operations_admin', 'Operations Admin', true),
  ('5b1f0c10-0000-4000-8000-000000000003', 'customer_support', 'Customer Support', true),
  ('5b1f0c10-0000-4000-8000-000000000004', 'developer', 'Developer', true),
  ('5b1f0c10-0000-4000-8000-000000000005', 'data_analyst', 'Data Analyst', true),
  ('5b1f0c10-0000-4000-8000-000000000006', 'content_manager', 'Content Manager', true),
  ('5b1f0c10-0000-4000-8000-000000000007', 'ai_hardware_manager', 'AI & Hardware Manager', true),
  ('5b1f0c10-0000-4000-8000-000000000008', 'cloud_infra_manager', 'Cloud & Infrastructure Manager', true),
  ('5b1f0c10-0000-4000-8000-000000000009', 'viewer', 'Viewer', true);

-- Super Admin receives every catalogued permission.
INSERT INTO "AdminRolePermission" ("roleId", "permission")
SELECT '5b1f0c10-0000-4000-8000-000000000001'::uuid, "key" FROM "AdminPermission";

INSERT INTO "AdminRolePermission" ("roleId", "permission")
SELECT r.id, p.permission FROM "AdminRole" r
JOIN (VALUES
  ('operations_admin', 'overview:view'), ('operations_admin', 'health:view'),
  ('operations_admin', 'customers:view'), ('operations_admin', 'customers:update'),
  ('operations_admin', 'customers:suspend'), ('operations_admin', 'customers:restore'),
  ('operations_admin', 'support:view'), ('operations_admin', 'support:reply'),
  ('operations_admin', 'support:assign'), ('operations_admin', 'support:resolve'),
  ('operations_admin', 'issues:view'), ('operations_admin', 'issues:resolve'),
  ('operations_admin', 'suggestions:view'), ('operations_admin', 'suggestions:resolve'),
  ('operations_admin', 'data:view'), ('operations_admin', 'data:export'),
  ('operations_admin', 'devices:view'), ('operations_admin', 'analytics:view'),
  ('customer_support', 'overview:view'), ('customer_support', 'customers:view'),
  ('customer_support', 'support:view'), ('customer_support', 'support:reply'),
  ('customer_support', 'support:resolve'), ('customer_support', 'issues:view'),
  ('customer_support', 'suggestions:view'),
  ('developer', 'overview:view'), ('developer', 'health:view'), ('developer', 'devices:view'),
  ('data_analyst', 'overview:view'), ('data_analyst', 'analytics:view'), ('data_analyst', 'analytics:export'),
  ('content_manager', 'overview:view'), ('content_manager', 'content:view'),
  ('content_manager', 'content:create'), ('content_manager', 'content:update'),
  ('ai_hardware_manager', 'overview:view'), ('ai_hardware_manager', 'devices:view'),
  ('ai_hardware_manager', 'devices:update'), ('ai_hardware_manager', 'analytics:view'),
  ('cloud_infra_manager', 'overview:view'), ('cloud_infra_manager', 'health:view'),
  ('cloud_infra_manager', 'devices:view'),
  ('viewer', 'overview:view')
) AS p(role_key, permission) ON p.role_key = r."key";
