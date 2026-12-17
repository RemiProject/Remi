-- Keep the original device and delivery foreign keys. Retire only the provider handle.
CREATE FUNCTION public.retire_push_handle() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  IF NEW."revokedAt" IS NOT NULL THEN
    NEW."pushToken" := 'retired:' || gen_random_uuid()::text;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.retire_push_handle() FROM PUBLIC;
CREATE TRIGGER retire_push_handle BEFORE INSERT OR UPDATE OF "revokedAt" ON public."UserDevice"
FOR EACH ROW EXECUTE FUNCTION public.retire_push_handle();
UPDATE public."UserDevice" SET "revokedAt" = "revokedAt" WHERE "revokedAt" IS NOT NULL;

CREATE FUNCTION public.push_claim_current(p_delivery uuid, p_device uuid, p_owner uuid, p_token text, p_attempt integer)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
 SELECT EXISTS (
  SELECT 1 FROM public."NotificationDelivery" d
  JOIN public."UserDevice" u ON u.id=d."deviceId" AND u."userId"=d."userId"
  JOIN public."Session" s ON s."familyId"=u."sessionFamilyId" AND s."userId"=u."userId"
  WHERE d.id=p_delivery AND d.status='PROCESSING' AND d.attempts=p_attempt AND d.channel='PUSH'
    AND u.id=p_device AND u."userId"=p_owner AND u."pushToken"=p_token AND u."revokedAt" IS NULL
    AND s."revokedAt" IS NULL AND s."expiresAt">now()
 );
$$;
REVOKE ALL ON FUNCTION public.push_claim_current(uuid,uuid,uuid,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.push_claim_current(uuid,uuid,uuid,text,integer) TO kitchen_runtime;
