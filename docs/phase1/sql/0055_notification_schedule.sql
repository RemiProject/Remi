-- Keep the durable inbox and delivery queue. Settings are private and default to opt-in for new reminders.
CREATE TABLE "NotificationSchedule" (
 "userId" uuid PRIMARY KEY REFERENCES "User"(id) ON DELETE CASCADE,
 settings jsonb NOT NULL CHECK (jsonb_typeof(settings)='object'),
 "updatedAt" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE "NotificationSchedule" ENABLE ROW LEVEL SECURITY;
CREATE POLICY schedule_owner ON "NotificationSchedule" USING ("userId"::text=current_setting('app.user_id',true));
REVOKE ALL ON "NotificationSchedule" FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE,DELETE ON "NotificationSchedule" TO kitchen_runtime;
ALTER TABLE "Notification" ADD COLUMN "sourceId" uuid, ADD COLUMN "estimated" boolean,
 ADD COLUMN "validUntil" timestamptz, ADD COLUMN "cancelledAt" timestamptz;
CREATE INDEX notification_live_ix ON "Notification" ("userId","validUntil") WHERE "cancelledAt" IS NULL;
CREATE TABLE notification_security_event (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), recipient uuid REFERENCES "User" ON DELETE CASCADE, happened timestamptz DEFAULT now()
);
REVOKE ALL ON notification_security_event FROM PUBLIC,kitchen_runtime;
CREATE FUNCTION notification_password_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF NEW."deletedAt" IS NULL AND OLD."passwordHash" IS DISTINCT FROM NEW."passwordHash" THEN
   INSERT INTO notification_security_event(recipient) VALUES(NEW.id);
 END IF;
 IF NEW."deletedAt" IS NOT NULL THEN
   DELETE FROM "NotificationSchedule" WHERE "userId"=NEW.id;
   DELETE FROM notification_security_event WHERE recipient=NEW.id;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER notification_password_event AFTER UPDATE OF "passwordHash","deletedAt" ON "User" FOR EACH ROW EXECUTE FUNCTION notification_password_event();

CREATE FUNCTION notification_quiet(t time, a time,b time) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT coalesce(CASE WHEN a<b THEN t>=a AND t<b WHEN a>b THEN t>=a OR t<b ELSE false END,false)
$$;

-- A threshold applies per PIECE batch. A cycle changes only on replenishment above the threshold.
CREATE TABLE notification_stock_cycle (
 item uuid REFERENCES "InventoryItem" ON DELETE CASCADE, recipient uuid REFERENCES "User" ON DELETE CASCADE,
 cycle uuid DEFAULT gen_random_uuid(), PRIMARY KEY(item,recipient)
);
REVOKE ALL ON notification_stock_cycle FROM PUBLIC,kitchen_runtime;
CREATE FUNCTION notification_restock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF NEW.unit='PIECE' AND NEW.quantity>OLD.quantity THEN
   INSERT INTO notification_stock_cycle(item,recipient)
    SELECT NEW.id,m."userId" FROM "HouseholdMember" m JOIN "NotificationSchedule" s USING ("userId")
    WHERE m."householdId"=NEW."householdId" AND m."leftAt" IS NULL
      AND (s.settings->>'lowPieces')::int >= OLD.quantity AND (s.settings->>'lowPieces')::int < NEW.quantity
    ON CONFLICT(item,recipient) DO UPDATE SET cycle=gen_random_uuid();
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER notification_restock AFTER UPDATE OF quantity ON "InventoryItem" FOR EACH ROW EXECUTE FUNCTION notification_restock();

CREATE VIEW notification_audience AS
 SELECT m."userId" uid,m."householdId" hid,m."joinedAt" joined,u.email,u."emailVerifiedAt" verified,
 row_number() OVER(PARTITION BY u.id ORDER BY m."joinedAt",m.id) home,
 coalesce(s.settings,'{}') cfg, coalesce(s.settings->>'zone',u.timezone) zone,
 timezone(coalesce(s.settings->>'zone',u.timezone),now()) local_now
 FROM "HouseholdMember" m JOIN "Household" h ON h.id=m."householdId"
 JOIN "User" u ON u.id=m."userId" LEFT JOIN "NotificationSchedule" s ON s."userId"=u.id
 WHERE m."leftAt" IS NULL AND u."deletedAt" IS NULL AND h."deletedAt" IS NULL;
REVOKE ALL ON notification_audience FROM PUBLIC,kitchen_runtime;

CREATE VIEW notification_candidates AS
WITH audience AS MATERIALIZED (SELECT * FROM notification_audience),
items AS (
 SELECT a.*,i.id,i."foodId" food,i."estimatedExpiryAt" deadline,i."expiryEstimated" estimate,i.quantity,i.unit
 FROM audience a JOIN "InventoryItem" i ON i."householdId"=hid JOIN "Food" f ON f.id=i."foodId"
 WHERE i."archivedAt" IS NULL AND i.quantity>0 AND f."archivedAt" IS NULL
)
SELECT uid,hid,'EXPIRY_SOON' kind,id src,food,estimate,
 'expiry:'||id||':'||extract(epoch FROM deadline)::bigint k,deadline until_at
 FROM items WHERE deadline>now() AND deadline<=now()+interval '3 days' AND coalesce((cfg->>'expiry')::boolean,true)
UNION ALL
SELECT uid,hid,'EXPIRY_REVIEW',id,NULL,estimate,'review:'||id||':'||extract(epoch FROM deadline)::bigint,deadline+interval '1 day'
 FROM items WHERE deadline<=now() AND deadline>now()-interval '1 day' AND coalesce((cfg->>'expiry')::boolean,true)
UNION ALL
SELECT uid,hid,'LOW_STOCK',id,food,NULL,'low:'||id||':'||coalesce(c.cycle::text,'initial')||':'||(cfg->>'lowPieces'),'infinity'
 FROM items LEFT JOIN notification_stock_cycle c ON c.item=id AND c.recipient=uid
 WHERE unit='PIECE' AND quantity<=(cfg->>'lowPieces')::int
UNION ALL
SELECT uid,hid,'MEAL_REMINDER',p.id,NULL,NULL,
 'meal:'||p.id||':'||p."mealDate"||':'||p."mealType"||':'||p."recipeId"||':'||p.servings||':'||slot,
 (slot+interval '2 hours') AT TIME ZONE zone
 FROM audience JOIN "PlannedMeal" p ON p."householdId"=hid
 JOIN "Recipe" r ON r.id=p."recipeId" AND r."archivedAt" IS NULL AND (r."householdId" IS NULL OR r."householdId"=hid)
 CROSS JOIN LATERAL (SELECT p."mealDate"+(cfg->>lower(p."mealType"::text))::time slot) x
 WHERE (cfg->>'meals')::boolean AND local_now>=slot AND local_now<slot+interval '2 hours'
 AND NOT EXISTS (SELECT 1 FROM "Meal" m WHERE m."userId"=uid AND m."householdId"=hid AND m."mealType"=p."mealType"
 AND m.origin='HOME' AND timezone(zone,m."eatenAt")::date=p."mealDate")
UNION ALL
SELECT uid,hid,'HYDRATION_REMINDER',uid,NULL,NULL,'water:'||slot,
 least(slot+step_size,stop_at) AT TIME ZONE zone
 FROM audience LEFT JOIN "HydrationPreference" hp ON hp."userId"=uid
 CROSS JOIN LATERAL (SELECT local_now::date+(cfg->>'waterStart')::time start_at,
 local_now::date+(cfg->>'waterEnd')::time stop_at,(cfg->>'intervalMinutes')::int*interval '1 minute' step_size) w
 CROSS JOIN LATERAL (SELECT date_bin(step_size,local_now,start_at) slot) x
 WHERE home=1 AND (cfg->>'water')::boolean AND local_now>=start_at AND local_now<stop_at
 AND (hp."targetMl" IS NULL OR hp."targetMl">(SELECT coalesce(sum("amountMl"),0) FROM "HydrationRecord"
 WHERE "userId"=uid AND timezone(zone,"drankAt")::date=local_now::date))
UNION ALL
SELECT uid,hid,'SHOPPING_REMINDER',l.id,NULL,NULL,'shop:'||l.id||':'||slot,(slot+interval '3 hours') AT TIME ZONE zone
 FROM audience JOIN "ShoppingList" l ON l."householdId"=hid
 CROSS JOIN LATERAL (SELECT local_now::date+(cfg->>'shoppingTime')::time slot) x
 WHERE (cfg->>'shopping')::boolean AND l.status='ACTIVE' AND local_now>=slot AND local_now<slot+interval '3 hours'
 AND EXISTS(SELECT 1 FROM "ShoppingListItem" si WHERE si."shoppingListId"=l.id AND si.status='NEEDED')
UNION ALL
SELECT uid,hid,'PURCHASE_RECEIVED',e.id,NULL,NULL,'purchase:'||coalesce(e."batchInputHash",e.id::text),e."createdAt"+interval '1 day'
 FROM audience JOIN "FoodEvent" e ON e."householdId"=hid WHERE e.type='PURCHASED' AND e."actorUserId"<>uid
 AND e."createdAt">=joined AND e."createdAt">now()-interval '1 day' AND coalesce((cfg->>'household')::boolean,true)
UNION ALL
SELECT uid,hid,'MEMBER_CHANGED',m.id,NULL,NULL,'member:'||m.id||':'||coalesce(m."leftAt",m."joinedAt")::text,
 coalesce(m."leftAt",m."joinedAt")+interval '1 day'
 FROM audience JOIN "HouseholdMember" m ON m."householdId"=hid AND m."userId"<>uid
 WHERE coalesce(m."leftAt",m."joinedAt")>joined AND coalesce(m."leftAt",m."joinedAt")>now()-interval '1 day'
 AND coalesce((cfg->>'household')::boolean,true)
UNION ALL
SELECT uid,hid,'HOUSEHOLD_INVITE',i.id,NULL,NULL,'invite:'||i.id,t."expiresAt"
 FROM audience a JOIN "HouseholdInvitation" i ON lower(i.email)=lower(a.email) JOIN "Token" t ON t.id=i."tokenId"
 JOIN "Household" h ON h.id=i."householdId" AND h."deletedAt" IS NULL
 WHERE home=1 AND verified IS NOT NULL AND i."invitedByUserId"<>uid AND i."acceptedAt" IS NULL AND i."revokedAt" IS NULL
 AND t."usedAt" IS NULL AND t."expiresAt">now() AND coalesce((cfg->>'household')::boolean,true)
 AND EXISTS(SELECT 1 FROM "HouseholdMember" m WHERE m."householdId"=i."householdId" AND m."userId"=i."invitedByUserId" AND m."leftAt" IS NULL)
UNION ALL
SELECT uid,hid,'ACCOUNT_SECURITY',id,NULL,NULL,'password:'||id,happened+interval '7 days'
 FROM audience JOIN notification_security_event ON recipient=uid WHERE home=1 AND happened>now()-interval '7 days';
REVOKE ALL ON notification_candidates FROM PUBLIC,kitchen_runtime;

CREATE OR REPLACE FUNCTION notification_expiry_generate(p_limit integer DEFAULT 100) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE created_count integer;
BEGIN
 IF NOT pg_try_advisory_xact_lock(71655101) THEN RETURN 0; END IF;
 WITH candidates AS MATERIALIZED (SELECT * FROM notification_candidates),
 stale AS (
 UPDATE "Notification" n SET "cancelledAt"=now()
 WHERE "sourceId" IS NOT NULL AND "cancelledAt" IS NULL AND ("validUntil">now() OR "validUntil" IS NULL)
 AND NOT EXISTS(SELECT FROM candidates WHERE uid=n."userId" AND hid=n."householdId" AND k=n."dedupeKey")
 ), inserted AS (
 INSERT INTO "Notification" ("userId","householdId",type,"sourceId","foodId","inventoryItemId",estimated,"dedupeKey","validUntil","createdAt")
 SELECT uid,hid,kind::"NotificationType",src,food,CASE WHEN food IS NOT NULL THEN src END,estimate,k,nullif(until_at,'infinity'),date_trunc('milliseconds',now())
 FROM candidates c WHERE NOT EXISTS(SELECT FROM "Notification" n WHERE n."userId"=c.uid AND n."dedupeKey"=c.k)
 ORDER BY until_at,k LIMIT greatest(1,least(p_limit,500))
 ON CONFLICT ("userId","dedupeKey") DO NOTHING RETURNING id,"userId","householdId",type
 ), grouped AS (
 SELECT DISTINCT ON ("userId","householdId",type) * FROM inserted ORDER BY "userId","householdId",type,id
 ), push_rows AS (
 INSERT INTO "NotificationDelivery" ("notificationId","userId","deviceId",channel)
 SELECT n.id,n."userId",d.id,'PUSH' FROM grouped n JOIN "UserDevice" d ON d."userId"=n."userId" AND d."revokedAt" IS NULL
 LEFT JOIN "NotificationPreference" p ON p."userId"=n."userId" AND p.type=n.type AND p.channel='PUSH'
 WHERE coalesce(p."isEnabled",true) ON CONFLICT DO NOTHING
 ), email_rows AS (
 INSERT INTO "NotificationDelivery" ("notificationId","userId",channel)
 SELECT n.id,n."userId",'EMAIL' FROM grouped n JOIN "NotificationPreference" p ON p."userId"=n."userId" AND p.type=n.type
 AND p.channel='EMAIL' AND p."isEnabled" ON CONFLICT DO NOTHING
 ) SELECT count(*) INTO created_count FROM inserted;
 RETURN created_count;
END $$;

CREATE FUNCTION notification_current(n "Notification") RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
 SELECT n."cancelledAt" IS NULL AND n."scheduledFor"<=now() AND coalesce(n."validUntil">now(),true)
 AND EXISTS(SELECT FROM "HouseholdMember" m JOIN "Household" h ON h.id=m."householdId"
 WHERE m."userId"=n."userId" AND h.id=n."householdId" AND m."leftAt" IS NULL AND h."deletedAt" IS NULL AND m."joinedAt"<=n."createdAt"+interval '1 millisecond')
 AND CASE WHEN n."sourceId" IS NOT NULL THEN EXISTS(SELECT FROM notification_candidates
 WHERE uid=n."userId" AND hid=n."householdId" AND k=n."dedupeKey" AND src=n."sourceId")
 WHEN n.type='RECOMMENDATION_READY' THEN EXISTS(SELECT FROM "AIRecommendation" r WHERE r."userId"=n."userId"
 AND r."householdId"=n."householdId" AND 'recommendation:'||r.id=n."dedupeKey" AND r.status='ACTIVE' AND r."safetyStatus"='PASSED' AND r."expiresAt">now())
 WHEN n.type='EXPIRY_SOON' THEN EXISTS(SELECT FROM notification_candidates WHERE uid=n."userId" AND hid=n."householdId" AND k=n."dedupeKey")
 ELSE n.type IN ('MEMBER_CHANGED','PURCHASE_RECEIVED') END
$$;
REVOKE ALL ON FUNCTION notification_current("Notification") FROM PUBLIC;
CREATE FUNCTION notification_visible(p_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
 SELECT EXISTS(SELECT FROM "Notification" n WHERE n.id=p_id AND n."userId"::text=current_setting('app.user_id',true) AND notification_current(n))
$$;
REVOKE ALL ON FUNCTION notification_visible(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION notification_visible(uuid) TO kitchen_runtime;

CREATE FUNCTION notification_allowed(p_id uuid,p_attempt int,p_email text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE reason text;
BEGIN
 SELECT CASE WHEN n."validUntil"<=now() OR n."createdAt"<now()-interval '7 days' THEN 'expired'
 WHEN n."readAt" IS NOT NULL OR NOT notification_current(n) OR u."deletedAt" IS NOT NULL THEN 'cancelled'
 WHEN d.channel='EMAIL' AND (u.email<>p_email OR u."emailVerifiedAt" IS NULL) THEN 'recipient_changed'
 WHEN NOT coalesce(p."isEnabled",d.channel='PUSH') THEN 'preference_disabled'
 WHEN notification_quiet(a.local_now::time,p."quietHoursStart",p."quietHoursEnd")
 OR notification_quiet(a.local_now::time,nullif(cfg->>'quietStart','')::time,nullif(cfg->>'quietEnd','')::time) THEN 'quiet' END
 INTO reason FROM "NotificationDelivery" d JOIN "Notification" n ON n.id=d."notificationId"
 JOIN "User" u ON u.id=d."userId" LEFT JOIN notification_audience a ON a.uid=u.id AND a.hid=n."householdId"
 LEFT JOIN "NotificationPreference" p ON p."userId"=u.id AND p.type=n.type AND p.channel=d.channel
 WHERE d.id=p_id AND d.attempts=p_attempt AND d.status='PROCESSING' AND d."claimedAt">now()-interval '5 minutes' FOR UPDATE OF d;
 IF NOT FOUND THEN RETURN false; END IF;
 IF reason IS NULL THEN RETURN true; END IF;
 IF reason='quiet' THEN
 UPDATE "NotificationDelivery" SET status='PENDING',"claimedAt"=NULL,attempts=attempts-1,"nextAttemptAt"=now()+interval '1 minute' WHERE id=p_id;
 ELSE PERFORM notification_delivery_failed(p_id,reason,true); END IF;
 RETURN false;
END $$;

CREATE FUNCTION notification_finish(p_id uuid,p_attempt int,code text,permanent boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE device uuid;
BEGIN
 SELECT "deviceId" INTO device FROM "NotificationDelivery" WHERE id=p_id AND status='PROCESSING' AND attempts=p_attempt
 AND "claimedAt">now()-interval '5 minutes' FOR UPDATE;
 IF NOT FOUND THEN RETURN; END IF;
 IF code='accepted' THEN PERFORM notification_delivery_sent(p_id);
 ELSIF code='token_unregistered' AND device IS NOT NULL THEN PERFORM notification_device_unregistered(p_id,device);
 ELSE
 PERFORM notification_delivery_failed(p_id,code,permanent);
 UPDATE "NotificationDelivery" SET "nextAttemptAt"="nextAttemptAt"+random()*interval '5 seconds' WHERE id=p_id AND status='PENDING';
 END IF;
END $$;
REVOKE ALL ON FUNCTION notification_allowed(uuid,int,text),notification_finish(uuid,int,text,boolean),notification_password_event(),notification_restock() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION notification_allowed(uuid,int,text),notification_finish(uuid,int,text,boolean) TO kitchen_runtime;

-- Qualify PL/pgSQL columns that share names with RETURNS TABLE output variables.
CREATE OR REPLACE FUNCTION notification_delivery_claim(p_limit integer DEFAULT 20)
RETURNS TABLE("id" uuid, "notificationId" uuid, "userId" uuid, "deviceId" uuid, "channel" text,
  "pushToken" text, "email" text, "language" text, "notificationType" text, "foodId" uuid, "inventoryItemId" uuid, "householdId" uuid, "attempts" integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  UPDATE public."NotificationDelivery" AS delivery SET status = 'FAILED', "failureCode" = 'token_unregistered'
    WHERE delivery.status = 'PENDING' AND delivery.channel = 'PUSH' AND EXISTS (
      SELECT 1 FROM public."UserDevice" d WHERE d.id = delivery."deviceId" AND d."revokedAt" IS NOT NULL
    );
  UPDATE public."NotificationDelivery" AS delivery SET
    status = CASE WHEN delivery.attempts >= 8 THEN 'FAILED'::public."NotificationDeliveryStatus" ELSE 'PENDING'::public."NotificationDeliveryStatus" END,
    "claimedAt" = NULL,
    "failureCode" = CASE WHEN delivery.attempts >= 8 THEN 'worker_lease_expired' ELSE delivery."failureCode" END,
    "nextAttemptAt" = CASE WHEN delivery.attempts >= 8 THEN delivery."nextAttemptAt" ELSE now() + interval '5 seconds' END
    WHERE delivery.status = 'PROCESSING' AND delivery."claimedAt" < now() - interval '5 minutes';
  UPDATE public."NotificationDelivery" AS delivery SET status = 'FAILED', "failureCode" = 'preference_disabled', "claimedAt" = NULL
  WHERE delivery.status = 'PENDING' AND EXISTS (
    SELECT 1 FROM public."NotificationPreference" p
    WHERE p."userId" = delivery."userId"
      AND p.type = (SELECT n.type FROM public."Notification" n WHERE n.id = delivery."notificationId")
      AND p.channel = delivery.channel AND NOT p."isEnabled"
  );
  UPDATE public."NotificationDelivery" AS delivery SET status='FAILED',"failureCode"='expired'
    FROM public."Notification" n WHERE delivery."notificationId"=n.id AND delivery.status='PENDING'
    AND (n."validUntil"<=now() OR n."cancelledAt" IS NOT NULL OR n."createdAt"<now()-interval '7 days');
  RETURN QUERY
  WITH picked AS (
    SELECT d.id FROM public."NotificationDelivery" d
    JOIN public."Notification" n ON n.id = d."notificationId"
    JOIN public."User" u ON u.id = d."userId"
    LEFT JOIN public."NotificationSchedule" sched ON sched."userId"=d."userId"
    LEFT JOIN public."UserDevice" dev ON dev.id = d."deviceId" AND dev."userId" = d."userId"
    LEFT JOIN public."NotificationPreference" pref ON pref."userId" = d."userId" AND pref.type = n.type AND pref.channel = d.channel
    WHERE d.status = 'PENDING' AND d."nextAttemptAt" <= now()
      AND (d.channel <> 'PUSH' OR dev."revokedAt" IS NULL)
      AND NOT notification_quiet(timezone(coalesce(sched.settings->>'zone',u.timezone),now())::time,nullif(sched.settings->>'quietStart','')::time,nullif(sched.settings->>'quietEnd','')::time)
      AND NOT (pref."quietHoursStart" IS NOT NULL AND
        CASE WHEN pref."quietHoursStart" < pref."quietHoursEnd"
          THEN timezone(coalesce(sched.settings->>'zone',u.timezone), now())::time >= pref."quietHoursStart" AND timezone(coalesce(sched.settings->>'zone',u.timezone), now())::time < pref."quietHoursEnd"
          ELSE timezone(coalesce(sched.settings->>'zone',u.timezone), now())::time >= pref."quietHoursStart" OR timezone(coalesce(sched.settings->>'zone',u.timezone), now())::time < pref."quietHoursEnd" END)
    ORDER BY d."nextAttemptAt", d."createdAt", d.id LIMIT GREATEST(1, LEAST(p_limit, 100))
    FOR UPDATE OF d SKIP LOCKED
  ), claimed AS (
    UPDATE public."NotificationDelivery" d SET status = 'PROCESSING', "claimedAt" = now(), attempts = d.attempts + 1
    FROM picked WHERE d.id = picked.id
    RETURNING d.id, d."notificationId", d."userId", d."deviceId", d.channel::text, d.attempts
  )
  SELECT c.id, c."notificationId", c."userId", c."deviceId", c.channel,
    dev."pushToken", u.email, COALESCE(l.code, 'en'), n.type::text, n."foodId", n."inventoryItemId", n."householdId", c.attempts::integer
  FROM claimed c JOIN public."Notification" n ON n.id = c."notificationId"
  JOIN public."User" u ON u.id = c."userId"
  LEFT JOIN public."UserDevice" dev ON dev.id = c."deviceId"
  LEFT JOIN public."Language" l ON l.id = u."preferredLanguageId";
END;
$$;
