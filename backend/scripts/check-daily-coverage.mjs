// Generate isolated, transaction-local SQL fixtures against the actual read queries.
import fs from 'node:fs';
import assert from 'node:assert/strict';
function query(file) {
  const code=fs.readFileSync(new URL('../src/modules/'+file,import.meta.url),'utf8');
  const sql=code.match(/WITH coverage AS \([^\x60]+/)[0]
    .replaceAll('${userId}',"'00000000-0000-4000-8000-000000000001'")
    .replaceAll('${from}',"'2026-01-01'").replaceAll('${to}',"'2026-01-03'");
  assert(!sql.includes('${'));
  return sql;
}
console.log(`
BEGIN;
DO $$ BEGIN IF current_database()<>'remi_review' THEN RAISE EXCEPTION 'Expected isolated restore'; END IF; END $$;
SET LOCAL search_path=pg_temp,pg_catalog;
CREATE TEMP TABLE "User"(id uuid,timezone text);
CREATE TEMP TABLE "Meal"(id int,"userId" uuid,"eatenAt" timestamptz);
CREATE TEMP TABLE "MealItem"("mealId" int,"fiberG" numeric,"sugarG" numeric);
CREATE TEMP TABLE "UserDailyNutrition"("userId" uuid,date date,"mealCount" int,calories numeric,"fatG" numeric,"proteinG" numeric,"carbsG" numeric,"fiberG" numeric,"sugarG" numeric,"sodiumMg" numeric,"isFinal" boolean,"computedAt" timestamptz);
INSERT INTO "User" VALUES ('00000000-0000-4000-8000-000000000001','UTC');
INSERT INTO "Meal" SELECT 1,id,'2026-01-01' FROM "User";
INSERT INTO "MealItem" VALUES (1,0,1),(1,0,NULL);
INSERT INTO "UserDailyNutrition" SELECT id,'2026-01-01',1,100,3,2,8,0,1,10,false,now() FROM "User";
CREATE TEMP VIEW days AS ${query('meals/application/meal-plan.service.ts')};
CREATE TEMP VIEW overview AS ${query('profile/application/profile.service.ts')};
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM days WHERE "fiberG"='0' AND "sugarG" IS NULL)
 OR NOT EXISTS(SELECT 1 FROM overview WHERE "avgFiberG"::numeric=0 AND "avgSugarG" IS NULL)
 THEN RAISE EXCEPTION 'missing or zero misrepresented'; END IF;
END $$;
UPDATE "MealItem" SET "sugarG"=0 WHERE "sugarG" IS NULL;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM days WHERE "sugarG"='1') THEN RAISE EXCEPTION 'measured total lost'; END IF; END $$;
DELETE FROM "MealItem";
DO $$ BEGIN IF EXISTS(SELECT 1 FROM days WHERE "fiberG" IS NOT NULL OR "sugarG" IS NOT NULL) THEN RAISE EXCEPTION 'unverified history'; END IF; END $$;
ROLLBACK;`);