-- Security-state changes must not revive an old cookie when the account is enabled again.
CREATE FUNCTION public.remi_end_staff_sessions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE staff_id uuid;
BEGIN
  IF TG_TABLE_NAME = 'AdminStaff' THEN
    staff_id := NEW."userId";
  ELSE
    staff_id := NEW.id;
  END IF;
  UPDATE public."AdminSession" SET "revokedAt"=now()
    WHERE "staffUserId"=staff_id AND "revokedAt" IS NULL;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.remi_end_staff_sessions() FROM PUBLIC, kitchen_runtime, remi_support_api;

CREATE TRIGGER end_sessions_on_staff_change
  AFTER UPDATE OF status,"mfaRequired","suspendedAt" ON "AdminStaff" FOR EACH ROW
  WHEN (NEW.status <> 'ACTIVE' OR NEW."suspendedAt" IS NOT NULL OR NEW."mfaRequired")
  EXECUTE FUNCTION public.remi_end_staff_sessions();
CREATE TRIGGER end_sessions_on_account_change
  AFTER UPDATE OF "passwordHash","emailVerifiedAt","deletedAt",email ON "User" FOR EACH ROW
  WHEN (OLD."passwordHash" IS DISTINCT FROM NEW."passwordHash"
     OR OLD.email IS DISTINCT FROM NEW.email OR NEW."deletedAt" IS NOT NULL OR NEW."emailVerifiedAt" IS NULL)
  EXECUTE FUNCTION public.remi_end_staff_sessions();

-- Remove broad INSERT rights. This role may only open short sessions for eligible staff.
REVOKE INSERT ON "AdminSession" FROM remi_support_api;
CREATE FUNCTION public.remi_open_staff_session(
  sid uuid, staff_id uuid, token_digest text, csrf_digest text, ttl_min integer, agent text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF ttl_min NOT BETWEEN 5 AND 720 OR token_digest !~ '^[a-f0-9]{64}$'
    OR csrf_digest !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid session parameters' USING ERRCODE='22023';
  END IF;
  PERFORM 1 FROM public."User" u JOIN public."AdminStaff" s ON s."userId"=u.id
    WHERE u.id=staff_id AND u."deletedAt" IS NULL AND u."emailVerifiedAt" IS NOT NULL
      AND s.status='ACTIVE' AND s."suspendedAt" IS NULL AND NOT s."mfaRequired"
      AND EXISTS (SELECT FROM public."AdminStaffRole" sr WHERE sr."staffUserId"=staff_id AND sr."revokedAt" IS NULL)
    FOR UPDATE OF u,s;
  IF NOT FOUND THEN RAISE EXCEPTION 'Staff unavailable' USING ERRCODE='42501'; END IF;
  INSERT INTO public."AdminSession" (id,"staffUserId","tokenHash","csrfTokenHash","expiresAt","userAgent")
    VALUES (sid,staff_id,token_digest,csrf_digest,now()+make_interval(mins=>ttl_min),left(agent,512));
END $$;
REVOKE ALL ON FUNCTION public.remi_open_staff_session(uuid,uuid,text,text,integer,text) FROM PUBLIC,kitchen_runtime;
GRANT EXECUTE ON FUNCTION public.remi_open_staff_session(uuid,uuid,text,text,integer,text) TO remi_support_api;
