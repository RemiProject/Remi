-- Run only on a disposable, seeded QA database with psql -v ON_ERROR_STOP=1.
BEGIN;
SET LOCAL plpgsql.check_asserts = on;
DO $test$
DECLARE h2 uuid:=gen_random_uuid(); inv uuid:=gen_random_uuid();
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
 ASSERT timezone('America/New_York','2026-03-08 07:00Z'::timestamptz)::time='03:00';
 UPDATE "NotificationSchedule" SET settings=cfg||'{"water":false}' WHERE "userId"=a;
 ASSERT NOT EXISTS(SELECT FROM notification_candidates WHERE uid=a AND kind='HYDRATION_REMINDER');
 UPDATE "NotificationSchedule" SET settings=cfg||'{"waterStart":"01:00","waterEnd":"02:00"}' WHERE "userId"=a;
 ASSERT NOT EXISTS(SELECT FROM notification_candidates WHERE uid=a AND kind='HYDRATION_REMINDER');
 UPDATE "NotificationSchedule" SET settings=cfg||'{"zone":"Africa/Cairo"}' WHERE "userId"=a;
 ASSERT (SELECT local_now=timezone('Africa/Cairo',now()) FROM notification_audience WHERE uid=a);
 UPDATE "NotificationSchedule" SET settings=cfg WHERE "userId"=a;
 UPDATE "User" SET "passwordHash"='fixture-change' WHERE id=a;
 PERFORM notification_expiry_generate(500);
 ASSERT EXISTS (SELECT FROM "Notification" WHERE "userId"=a AND type='ACCOUNT_SECURITY' AND notification_visible(id));
 INSERT INTO "Household"(id,name,timezone) VALUES(h2,'Separate QA home',z);
 INSERT INTO "HouseholdMember"(id,"householdId","userId",role) VALUES(gen_random_uuid(),h2,b,'OWNER');
 INSERT INTO "Token"(id,purpose,"tokenHash","expiresAt") VALUES(inv,'HOUSEHOLD_INVITATION',inv::text,now()+interval '1 day');
 INSERT INTO "HouseholdInvitation"(id,"householdId","invitedByUserId",email,"tokenId",role)
 VALUES(gen_random_uuid(),h2,b,a||'@phase1.invalid',inv,'MEMBER');
 PERFORM notification_expiry_generate(500);
 SELECT id INTO STRICT first_id FROM "Notification" WHERE "userId"=a AND type='HOUSEHOLD_INVITE';
 ASSERT notification_visible(first_id);
 ASSERT NOT EXISTS(SELECT FROM "Notification" WHERE "userId"=b AND type='HOUSEHOLD_INVITE');
 UPDATE "HouseholdInvitation" SET "revokedAt"=now() WHERE "tokenId"=inv;
 ASSERT NOT notification_visible(first_id);
 RAISE NOTICE 'PASS missed and disabled schedules, zone change, DST, password update and invite revocation';
END $test$;
ROLLBACK;
