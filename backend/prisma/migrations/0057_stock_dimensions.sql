-- Thresholds in base units are normalized by UnitConverter at the settings boundary.
CREATE FUNCTION notification_stock_limit(cfg jsonb, u "Unit") RETURNS numeric
LANGUAGE sql IMMUTABLE STRICT SET search_path=pg_catalog AS $$
 SELECT CASE u WHEN 'PIECE' THEN (cfg->>'lowPieces')::numeric
 WHEN 'GRAM' THEN (cfg->>'lowGrams')::numeric
 WHEN 'KILOGRAM' THEN (cfg->>'lowKg')::numeric
 WHEN 'MILLILITER' THEN (cfg->>'lowMl')::numeric
 WHEN 'LITER' THEN (cfg->>'lowLitres')::numeric END
$$;
CREATE OR REPLACE FUNCTION notification_restock() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF NEW.quantity>OLD.quantity THEN
   INSERT INTO notification_stock_cycle(item,recipient)
    SELECT NEW.id,m."userId" FROM "HouseholdMember" m JOIN "NotificationSchedule" s USING ("userId")
    WHERE m."householdId"=NEW."householdId" AND m."leftAt" IS NULL
      AND notification_stock_limit(s.settings,NEW.unit) >= OLD.quantity AND notification_stock_limit(s.settings,NEW.unit) < NEW.quantity
    ON CONFLICT(item,recipient) DO UPDATE SET cycle=gen_random_uuid();
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE VIEW notification_candidates AS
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
SELECT uid,hid,'LOW_STOCK',id,food,NULL,'low:'||id||':'||coalesce(c.cycle::text,'initial')||':'||CASE WHEN unit='PIECE' THEN '' ELSE unit::text||':' END||notification_stock_limit(cfg,unit),'infinity'
 FROM items LEFT JOIN notification_stock_cycle c ON c.item=id AND c.recipient=uid
 WHERE quantity<=notification_stock_limit(cfg,unit)
UNION ALL
SELECT uid,hid,'MEAL_REMINDER',p.id,NULL,NULL,
 'meal:'||coalesce(p."reminderRevision",p.id)||':'||p."mealDate"||':'||p."mealType"||':'||p."recipeId"||':'||p.servings||':'||slot,
 (slot+interval '2 hours') AT TIME ZONE zone
 FROM audience JOIN "PlannedMeal" p ON p."householdId"=hid
 JOIN "Recipe" r ON r.id=p."recipeId" AND r."archivedAt" IS NULL AND (r."householdId" IS NULL OR r."householdId"=hid)
 CROSS JOIN LATERAL (SELECT p."mealDate"+(cfg->>lower(p."mealType"::text))::time slot) x
 WHERE (cfg->>'meals')::boolean AND local_now>=slot AND local_now<slot+interval '2 hours'
 AND NOT EXISTS (SELECT 1 FROM "Meal" m WHERE m."userId"=uid AND m."householdId"=hid AND m."mealType"=p."mealType"
 AND m.origin='HOME' AND m."confirmedPlanRevision"=coalesce(p."reminderRevision",p.id))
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
