-- Run only on a disposable, seeded QA database with psql -v ON_ERROR_STOP=1.
BEGIN;
SET LOCAL plpgsql.check_asserts = on;
DO $test$
DECLARE measure text; limit_value numeric; stock uuid;
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); h uuid:=gen_random_uuid();
 food uuid:=(SELECT id FROM "Food" WHERE "archivedAt" IS NULL LIMIT 1);
 item uuid:=gen_random_uuid(); plan uuid:=gen_random_uuid(); meal uuid:=gen_random_uuid();
 list uuid:=gen_random_uuid(); dev uuid:=gen_random_uuid(); job uuid; first_id uuid;
 z text:=(SELECT name FROM pg_timezone_names WHERE name LIKE 'Etc/GMT%' AND extract(hour FROM timezone(name,now())) BETWEEN 9 AND 15 LIMIT 1);
 t timestamp:=timezone(z,now()); cfg jsonb; old_count int;
BEGIN
 ASSERT z IS NOT NULL;
 ASSERT notification_quiet('00:00','22:00','07:00') AND notification_quiet('22:00','22:00','07:00');
 ASSERT NOT notification_quiet('07:00','22:00','07:00') AND NOT notification_quiet('21:59','22:00','07:00');
 ASSERT notification_quiet('12:00','11:00','12:01');
 ASSERT timezone('Africa/Cairo','2026-07-01 21:30Z'::timestamptz)::date='2026-07-02';
 ASSERT timezone('America/New_York','2026-11-01 05:30Z'::timestamptz)=timezone('America/New_York','2026-11-01 06:30Z'::timestamptz);
 INSERT INTO "User"(id,email,name,"countryId","localeId","preferredLanguageId",timezone,"emailVerifiedAt")
 SELECT i,i||'@phase1.invalid','QA',(SELECT id FROM "Country" LIMIT 1),(SELECT id FROM "Locale" LIMIT 1),(SELECT id FROM "Language" LIMIT 1),z,now()
 FROM unnest(ARRAY[a,b]) i;
 INSERT INTO "Household"(id,name,timezone) VALUES(h,'Disposable',z);
 INSERT INTO "HouseholdMember"(id,"householdId","userId",role,"joinedAt") VALUES(gen_random_uuid(),h,a,'OWNER',now()-interval '3 days');
 PERFORM set_config('app.user_id',a::text,true);
 INSERT INTO "UserDevice"(id,"userId",platform,"pushToken") VALUES(dev,a,'ANDROID','qa-'||dev);
 INSERT INTO "InventoryItem"(id,"householdId","foodId",quantity,unit,"estimatedExpiryAt") VALUES(item,h,food,4,'PIECE',now()+interval '1 day');
 PERFORM notification_expiry_generate(500);
 PERFORM notification_expiry_generate(500);
 SELECT id INTO STRICT first_id FROM "Notification" WHERE "userId"=a AND type='EXPIRY_SOON';
 ASSERT notification_visible(first_id);
 PERFORM set_config('app.user_id',b::text,true);
 ASSERT NOT notification_visible(first_id);
 PERFORM set_config('app.user_id',a::text,true);
 UPDATE "InventoryItem" SET "estimatedExpiryAt"=now()-interval '2 hours' WHERE id=item;
 ASSERT NOT notification_visible(first_id);
 PERFORM notification_expiry_generate(500);
 ASSERT EXISTS(SELECT FROM "Notification" WHERE "userId"=a AND type='EXPIRY_REVIEW' AND notification_visible(id));
 UPDATE "InventoryItem" SET "estimatedExpiryAt"=NULL WHERE id=item;
 cfg:=jsonb_build_object('zone',z,'lowPieces',2,'meals',true,'breakfast',to_char(t,'HH24:MI'),
 'shopping',true,'shoppingTime',to_char(t,'HH24:MI'),'water',true,'waterStart','08:00','waterEnd','19:00','intervalMinutes',60);
 INSERT INTO "NotificationSchedule" VALUES(a,cfg,now());
 -- Simulate the ledger's transaction-local write context on disposable rows.
 PERFORM set_config('app.inventory_ledger_write','true',true);
 UPDATE "InventoryItem" SET quantity=2 WHERE id=item;
 PERFORM notification_expiry_generate(500);
 UPDATE "InventoryItem" SET quantity=1 WHERE id=item;
 PERFORM notification_expiry_generate(500);
 ASSERT (SELECT count(*) FROM "Notification" WHERE "userId"=a AND type='LOW_STOCK')=1;
 UPDATE "InventoryItem" SET quantity=6 WHERE id=item;
 ASSERT NOT EXISTS(SELECT FROM "Notification" WHERE "userId"=a AND type='LOW_STOCK' AND notification_visible(id));
 UPDATE "InventoryItem" SET quantity=1 WHERE id=item;
 PERFORM notification_expiry_generate(500);
 ASSERT (SELECT count(*) FROM "Notification" WHERE "userId"=a AND type='LOW_STOCK')=2;
 UPDATE "InventoryItem" SET quantity=0 WHERE id=item;
 ASSERT NOT EXISTS(SELECT FROM "Notification" WHERE "userId"=a AND "sourceId"=item AND notification_visible(id));
 ASSERT EXISTS(SELECT FROM "Notification" WHERE "userId"=a AND type='HYDRATION_REMINDER' AND notification_visible(id));
 ASSERT NOT EXISTS(SELECT FROM "HydrationRecord" WHERE "userId"=a);
 INSERT INTO "HydrationPreference"("userId","targetMl") VALUES(a,1000);
 INSERT INTO "HydrationRecord"(id,"userId","amountMl") VALUES(gen_random_uuid(),a,1000);
 ASSERT NOT EXISTS(SELECT FROM notification_candidates WHERE uid=a AND kind='HYDRATION_REMINDER');
 -- Canonical thresholds with their exact compatible-unit equivalents.
 UPDATE "NotificationSchedule" SET settings=cfg||'{"lowGrams":250,"lowKg":"0.25","lowMl":500,"lowLitres":"0.5"}' WHERE "userId"=a;
 ASSERT notification_stock_limit('{"lowGrams":250}','LITER') IS NULL;
 ASSERT notification_stock_limit('{"lowMl":500}','KILOGRAM') IS NULL;
 ASSERT notification_stock_limit('{"lowPieces":1}','GRAM') IS NULL;
 FOR measure,limit_value IN SELECT * FROM (VALUES ('GRAM',250),('KILOGRAM',0.25),('MILLILITER',500),('LITER',0.5)) v LOOP
   stock:=gen_random_uuid();
   INSERT INTO "InventoryItem"(id,"householdId","foodId",quantity,unit) VALUES(stock,h,food,limit_value*2,measure::"Unit");
   ASSERT NOT EXISTS(SELECT FROM notification_candidates WHERE src=stock);
   UPDATE "InventoryItem" SET quantity=limit_value WHERE id=stock;
   PERFORM notification_expiry_generate(500);
   PERFORM notification_expiry_generate(500);
   ASSERT (SELECT count(*) FROM "Notification" WHERE "sourceId"=stock AND notification_visible(id))=1;
   UPDATE "InventoryItem" SET quantity=limit_value*2 WHERE id=stock;
   ASSERT NOT EXISTS(SELECT FROM "Notification" WHERE "sourceId"=stock AND notification_visible(id));
   UPDATE "InventoryItem" SET quantity=limit_value/2 WHERE id=stock;
   PERFORM notification_expiry_generate(500);
   ASSERT (SELECT count(*) FROM "Notification" WHERE "sourceId"=stock)=2;
 END LOOP;
 UPDATE "NotificationSchedule" SET settings=cfg WHERE "userId"=a;
 INSERT INTO "MealPlan"(id,"householdId",name,"startDate","endDate") VALUES(plan,h,'QA',t::date,t::date+2);
 INSERT INTO "PlannedMeal"(id,"mealPlanId","householdId","recipeId","mealDate","mealType",servings)
 VALUES(meal,plan,h,(SELECT id FROM "Recipe" WHERE "householdId" IS NULL AND "archivedAt" IS NULL LIMIT 1),t::date,'BREAKFAST',1);
 PERFORM notification_expiry_generate(500);
 SELECT id INTO STRICT first_id FROM "Notification" WHERE "userId"=a AND type='MEAL_REMINDER';
 ASSERT notification_visible(first_id);
 UPDATE "PlannedMeal" SET servings=2 WHERE id=meal;
 ASSERT NOT notification_visible(first_id);
 PERFORM notification_expiry_generate(500);
 ASSERT (SELECT count(*) FROM "Notification" WHERE "userId"=a AND type='MEAL_REMINDER' AND notification_visible(id))=1;
 INSERT INTO "Meal"(id,"householdId","userId","mealType","eatenAt",origin,name,"idempotencyKey","requestHash")
 VALUES(gen_random_uuid(),h,a,'BREAKFAST',now(),'HOME','Unrelated',gen_random_uuid()::text,repeat('c',64));
 ASSERT EXISTS(SELECT FROM notification_candidates WHERE src=meal);
 UPDATE "PlannedMeal" SET "recipeId"=(SELECT id FROM "Recipe" WHERE id<>p."recipeId" AND "householdId" IS NULL AND "archivedAt" IS NULL LIMIT 1) FROM "PlannedMeal" p WHERE "PlannedMeal".id=meal AND p.id=meal;
 PERFORM notification_expiry_generate(500);
 SELECT id INTO STRICT first_id FROM "Notification" WHERE "sourceId"=meal AND notification_visible(id);
 ASSERT EXISTS(SELECT FROM notification_plan(first_id) WHERE period='BREAKFAST');
 UPDATE "PlannedMeal" SET "mealDate"=t::date+1 WHERE id=meal;
 ASSERT NOT notification_visible(first_id);
 UPDATE "PlannedMeal" SET "mealDate"=t::date WHERE id=meal;
 PERFORM notification_expiry_generate(500);
 SELECT id INTO STRICT first_id FROM "Notification" WHERE "sourceId"=meal AND notification_visible(id);
 INSERT INTO "Meal"(id,"householdId","userId","mealType","eatenAt",origin,name,"idempotencyKey","requestHash","confirmedPlanRevision")
 SELECT gen_random_uuid(),h,a,'BREAKFAST',now(),'HOME','Confirmed',gen_random_uuid()::text,repeat('d',64),"reminderRevision" FROM "PlannedMeal" WHERE id=meal;
 ASSERT NOT notification_visible(first_id);
 DELETE FROM "PlannedMeal" WHERE id=meal;
 ASSERT NOT EXISTS(SELECT FROM notification_candidates WHERE uid=a AND kind='MEAL_REMINDER');
 INSERT INTO "ShoppingList"(id,"householdId",name,"requestHash","idempotencyKey") VALUES(list,h,'QA',repeat('a',64),list::text);
 INSERT INTO "ShoppingListItem"(id,"shoppingListId","householdId","foodId",quantity,unit,"requestHash","idempotencyKey")
 VALUES(gen_random_uuid(),list,h,food,1,'PIECE',repeat('b',64),list::text);
 PERFORM notification_expiry_generate(500);
 SELECT id INTO STRICT first_id FROM "Notification" WHERE "userId"=a AND type='SHOPPING_REMINDER';
 ASSERT notification_visible(first_id);
 UPDATE "ShoppingList" SET status='COMPLETED' WHERE id=list;
 ASSERT NOT notification_visible(first_id);
 INSERT INTO "HouseholdMember"(id,"householdId","userId",role) VALUES(gen_random_uuid(),h,b,'MEMBER');
 INSERT INTO "FoodEvent"(id,"householdId","actorUserId","foodId",type,quantity,unit,origin,"idempotencyKey")
 VALUES(gen_random_uuid(),h,b,food,'PURCHASED',1,'PIECE','HOME',list::text);
 PERFORM notification_expiry_generate(500);
 ASSERT EXISTS(SELECT FROM "Notification" WHERE "userId"=a AND type='PURCHASE_RECEIVED' AND notification_visible(id));
 ASSERT NOT EXISTS(SELECT FROM "Notification" WHERE "userId"=b AND type='PURCHASE_RECEIVED');
 SELECT id INTO STRICT first_id FROM "Notification" WHERE "userId"=a AND type='MEMBER_CHANGED';
 UPDATE "NotificationSchedule" SET settings=cfg||'{"quietStart":"08:00","quietEnd":"18:00"}' WHERE "userId"=a;
 ASSERT NOT EXISTS(SELECT FROM notification_delivery_claim(100) WHERE "userId"=a);
 UPDATE "NotificationSchedule" SET settings=cfg WHERE "userId"=a;
 SELECT id INTO STRICT job FROM notification_delivery_claim(100) WHERE "notificationId"=first_id;
 ASSERT notification_allowed(job,1,'');
 UPDATE "NotificationDelivery" SET "claimedAt"=now()-interval '6 minutes' WHERE id=job;
 PERFORM notification_delivery_claim(100);
 UPDATE "NotificationDelivery" SET "nextAttemptAt"=now() WHERE id=job;
 PERFORM notification_delivery_claim(100);
 PERFORM notification_finish(job,1,'accepted',true);
 ASSERT (SELECT status='PROCESSING' AND attempts=2 FROM "NotificationDelivery" WHERE id=job);
 PERFORM notification_finish(job,2,'provider_error',false);
 ASSERT (SELECT status='PENDING' AND "nextAttemptAt">now() FROM "NotificationDelivery" WHERE id=job);
 UPDATE "NotificationDelivery" SET "nextAttemptAt"=now(),attempts=7 WHERE id=job;
 PERFORM notification_delivery_claim(100);
 PERFORM notification_finish(job,8,'provider_error',false);
 ASSERT (SELECT status='FAILED' FROM "NotificationDelivery" WHERE id=job);
 UPDATE "HouseholdMember" SET "leftAt"=now() WHERE "userId"=a;
 ASSERT NOT notification_visible(first_id);
 RAISE NOTICE 'PASS quiet zones, dates, low stock, hydration, meal, shopping, peer events, membership, lease fencing, retry exhaustion';
END $test$;
ROLLBACK;
