-- Preserve existing registrations. On first revocation, fail closed for legacy rows without a binding.
ALTER TABLE "UserDevice" ADD COLUMN "sessionFamilyId" uuid;
CREATE FUNCTION public.remi_revoke_session_devices() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  UPDATE public."UserDevice" SET "revokedAt" = now()
    WHERE "userId" = OLD."userId" AND "revokedAt" IS NULL
      AND ("sessionFamilyId" = OLD."familyId" OR "sessionFamilyId" IS NULL);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.remi_revoke_session_devices() FROM PUBLIC, kitchen_runtime, remi_support_api;
CREATE TRIGGER remi_session_device_revocation AFTER UPDATE OF "revokedAt" ON "Session"
  FOR EACH ROW WHEN (OLD."revokedAt" IS NULL AND NEW."revokedAt" IS NOT NULL)
  EXECUTE FUNCTION public.remi_revoke_session_devices();
