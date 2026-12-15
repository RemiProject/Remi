-- Forward convergence only. Do not replay legacy support or account migrations.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "firstName" text,
                   ADD COLUMN IF NOT EXISTS "lastName" text;
CREATE TABLE IF NOT EXISTS "UserAvatar" (
  "userId" uuid PRIMARY KEY REFERENCES "User"(id) ON DELETE CASCADE,
  "storageKey" text NOT NULL UNIQUE,
  "mimeType" varchar(64) NOT NULL,
  "sizeBytes" bigint NOT NULL CHECK ("sizeBytes" > 0),
  "createdAt" timestamptz(6) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(6) NOT NULL DEFAULT now()
);
ALTER TABLE "UserAvatar" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserAvatar" FORCE ROW LEVEL SECURITY;
REVOKE ALL ON "UserAvatar" FROM PUBLIC, kitchen_runtime;
GRANT SELECT, DELETE ON "UserAvatar" TO kitchen_runtime;
CREATE POLICY avatar_erasure ON "UserAvatar" FOR ALL TO kitchen_runtime
  USING (current_setting('app.account_erasure',true)='true'
    AND "userId"::text = current_setting('app.user_id',true)) WITH CHECK (false);

-- Staff login only needs a single enabled staff credential. Never expose customer hashes.
REVOKE SELECT ("passwordHash") ON "User" FROM remi_support_api;
CREATE FUNCTION public.remi_staff_credential(normalized_email text)
RETURNS TABLE ("userId" uuid, name text, "passwordHash" text, "emailVerifiedAt" timestamptz,
               "staffStatus" text, "mfaRequired" boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT u.id, u.name::text, u."passwordHash"::text, u."emailVerifiedAt", s.status::text, s."mfaRequired"
  FROM public."User" u JOIN public."AdminStaff" s ON s."userId" = u.id
  WHERE lower(u.email) = normalized_email AND u."deletedAt" IS NULL
    AND u."emailVerifiedAt" IS NOT NULL AND s.status='ACTIVE'
    AND s."suspendedAt" IS NULL AND NOT s."mfaRequired"
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.remi_staff_credential(text) FROM PUBLIC, kitchen_runtime;
GRANT EXECUTE ON FUNCTION public.remi_staff_credential(text) TO remi_support_api;
