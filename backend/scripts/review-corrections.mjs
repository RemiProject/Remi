// Emit reviewable UTF-8 SQL only. No database or credential handling.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=new URL('../../docs/recipe-audit/',import.meta.url);
function rows(name){
  const bytes=fs.readFileSync(new URL(name+'.csv',root),'utf8').replaceAll('\r\n','\n');
  const data=bytes.trimEnd().split('\n').map(line=>{
    const cells=[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)];
    assert.equal(cells.map(x=>x[0]).join(''),line);
    return cells.map(x=>x[1].replaceAll('""','"'));
  });
  const keys=data.shift();
  return data.map(row=>{assert.equal(row.length,keys.length);return Object.fromEntries(keys.map((k,i)=>[k,row[i]]))});
}
const names=new Map(rows('RECIPE_REGISTER').map(r=>[r.id,r.name]));
const profiles=rows('PROFILE_PATCH'), steps=rows('PROPOSED_CORRECTIONS').filter(r=>r.field.startsWith('step '));
const hash=createHash('sha256').update(JSON.stringify([profiles,steps.map(r=>[names.get(r.id),r])])).digest('hex');
assert.equal(profiles.length,25);
assert.equal(steps.length,5);
const quote=x=>"'"+x.replaceAll("'","''")+"'";
const fields=profiles.map(p=>{
  assert(p.previous==='0'&&p.proposed==='NULL'&&['sugar_g','fiber_g'].includes(p.field));
  return '('+quote(p.food)+','+quote(p.field)+')';
});
const instructions=steps.map(s=>{
  assert(/^step [1-9]$/.test(s.field));
  return '('+[names.get(s.id),s.field.slice(5),s.old,s.proposed].map(quote).join(',')+')';
});
const db=process.argv[2], action=process.argv[3];
assert(['apply','reverse'].includes(action));
assert(db==='remi_review'||(db==='ai_kitchen'&&process.argv[4]===hash));
const reverse=action==='reverse';
const val=reverse?'0':'NULL';
const before=reverse?'IS NULL':'=0';
const after=reverse?'=0':'IS NULL';
const target=reverse?'prior':'revised';
console.log(`-- Reviewed data SHA256 ${hash}
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
SET LOCAL standard_conforming_strings=on;
SET LOCAL search_path=pg_catalog,public;
DO $$ BEGIN IF current_database() <> '${db}' THEN RAISE EXCEPTION 'Database mismatch'; END IF; END $$;
LOCK TABLE public."Food", public."NutritionProfile", public."Recipe", public."RecipeStep" IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE changes(food text,field text,primary key(food,field)) ON COMMIT DROP;
INSERT INTO pg_temp.changes VALUES ${fields.join(',\n')};
CREATE TEMP TABLE edits(title text,seq int,prior text,revised text,primary key(title,seq)) ON COMMIT DROP;
INSERT INTO pg_temp.edits VALUES ${instructions.join(',\n')};
CREATE TEMP VIEW nutrients AS
 SELECT c.*, n."foodId", CASE c.field WHEN 'sugar_g' THEN n."sugarG" ELSE n."fiberG" END AS amount
 FROM pg_temp.changes c JOIN public."Food" f ON f.name=c.food AND f."archivedAt" IS NULL
 JOIN public."NutritionProfile" n ON n."foodId"=f.id;
CREATE TEMP VIEW directions AS
 SELECT e.*,s.id,s.instruction FROM pg_temp.edits e JOIN public."Recipe" r ON r.name=e.title
 AND r."householdId" IS NULL AND r."archivedAt" IS NULL AND r."createdByUserId" IS NULL
 JOIN public."RecipeStep" s ON s."recipeId"=r.id AND s."stepNumber"=e.seq;
DO $$ BEGIN
 IF (SELECT count(*) FROM pg_temp.nutrients)<>25 OR (SELECT count(DISTINCT (food,field)) FROM pg_temp.nutrients)<>25
 OR (SELECT count(*) FROM pg_temp.directions)<>5 OR (SELECT count(DISTINCT (title,seq)) FROM pg_temp.directions)<>5
 THEN RAISE EXCEPTION 'Missing or ambiguous target'; END IF;
 IF NOT (((SELECT count(*) FROM pg_temp.nutrients WHERE amount=0)=25 AND (SELECT count(*) FROM pg_temp.directions WHERE instruction=prior)=5)
 OR ((SELECT count(*) FROM pg_temp.nutrients WHERE amount IS NULL)=25 AND (SELECT count(*) FROM pg_temp.directions WHERE instruction=revised)=5))
 THEN RAISE EXCEPTION 'Conflicting or partially applied baseline'; END IF;
END $$;
UPDATE public."NutritionProfile" n SET
 "sugarG"=CASE WHEN p.sugar THEN ${val} ELSE n."sugarG" END,
 "fiberG"=CASE WHEN p.fiber THEN ${val} ELSE n."fiberG" END
 FROM (SELECT "foodId",bool_or(field='sugar_g') sugar,bool_or(field='fiber_g') fiber
 FROM pg_temp.nutrients WHERE amount ${before} GROUP BY "foodId") p WHERE p."foodId"=n."foodId";
UPDATE public."RecipeStep" s SET instruction=d.${target} FROM pg_temp.directions d
 WHERE s.id=d.id AND s.instruction<>d.${target};
DO $$ BEGIN
 IF (SELECT count(*) FROM pg_temp.nutrients WHERE amount ${after})<>25 OR
 (SELECT count(*) FROM pg_temp.directions WHERE instruction=${target})<>5 OR
 EXISTS(SELECT 1 FROM pg_constraint WHERE contype='f' AND NOT convalidated)
 THEN RAISE EXCEPTION 'Postcondition failed'; END IF;
END $$;
DROP VIEW pg_temp.nutrients,pg_temp.directions;
COMMIT;`);