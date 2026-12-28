// The same service and transaction runner as the API, with a disposable SQL adapter.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {pg_trgm} from '@electric-sql/pglite/contrib/pg_trgm';
import {parse} from 'csv-parse/sync';
import {ReceiptService} from '../backend/dist/modules/receipts/application/receipt.service.js';
import {TransactionRunner} from '../backend/dist/platform/db/transaction-runner.js';
import {parseReceipt} from '../mobile-app/src/domain/receipt-parser.ts';
const db=new PGlite({extensions:{pg_trgm}});
const read=p=>fs.readFileSync('../backend/'+p,'utf8');
const receipt=['FULL CREAM MILK 1L  38.00','BAG  2.00','TOTAL  40.00'];
const parsed=parseReceipt(receipt);
const names=parsed.items.map(x=>x.name);
assert.deepEqual(names,['full cream milk']);
const id=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
const csv=f=>parse(read('data/'+f+'.csv'),{bom:true,columns:true,comment:'#',skip_empty_lines:true});
const foods=csv('foods').filter(r=>['whole milk','skim milk','ice cream','heavy cream','light cream','milk powder','sour cream','cream cheese'].includes(r.name));
const products=csv('products').filter(p=>foods.some(f=>f.name===p.food));
const norm=read('prisma/migrations/0005_catalog.sql').match(/CREATE FUNCTION normalize_food_alias[^;]+;/)[0];
await db.exec(`CREATE EXTENSION pg_trgm; ${norm}
CREATE TABLE "FoodCategory"(id int primary key, code text,name text);
CREATE TABLE "Food"(id uuid primary key, name text,"categoryId" int references "FoodCategory", "defaultUnit" text,"gramsPerPiece" numeric,"archivedAt" timestamp);
CREATE TABLE "Language"(id int primary key,code text);
CREATE TABLE "FoodAlias"("foodId" uuid references "Food","languageId" int,alias text,"isPrimary" bool,"aliasNormalized" text generated always as (normalize_food_alias(alias)) stored);
CREATE TABLE "Product"("foodId" uuid references "Food",name text,brand text,"archivedAt" timestamp);
CREATE TABLE "FoodShelfLife"("foodId" uuid,"roomMinDays" int,"roomMaxDays" int,"ripensAtRoomTemp" bool,"fridgeMinDays" int,"fridgeMaxDays" int,"freezerMinDays" int,"freezerMaxDays" int,"freezeNotRecommended" bool);
CREATE TABLE "InventoryItem"("householdId" uuid,"foodId" uuid,quantity numeric,unit text,"archivedAt" timestamp);
INSERT INTO "FoodCategory" VALUES(1,'DAIRY','Dairy');
INSERT INTO "Language" VALUES (1,'en'),(2,'ar');`);
for(const [i,f] of foods.entries()){
 assert.equal(f.category_code,'DAIRY');
 await db.query('insert into "Food" values($1,$2,1,$3,null,null)',[id(i),f.name,f.default_unit]);
 for(const [lang,list] of [[1,f.aliases_en],[2,f.name_ar+'|'+f.aliases_ar]])for(const a of list.split('|').filter(Boolean))
 await db.query('insert into "FoodAlias" values($1,$2,$3,$4)',[id(i),lang,a,a===f.name_ar]);
 for(const p of products.filter(p=>p.food===f.name))await db.query('insert into "Product" values($1,$2,$3,null)',[id(i),p.name,p.brand||null]);
 if(f.name==='whole milk')for(const [h,q] of [[90,200],[90,300],[91,900]])await db.query('insert into "InventoryItem" values($1,$2,$3,$4,null)',[id(h),id(i),q,'MILLILITER']);
}
const reads=[];
const runner=new TransactionRunner({$transaction:async(fn,opt)=>db.transaction(async tx=>{
 assert.equal(opt.isolationLevel,'RepeatableRead');
 await tx.exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
 const sql=async(parts,...args)=>(await tx.query(parts.reduce((a,s,i)=>a+(i?'$'+i:'')+s,''),args)).rows;
 return fn({$executeRaw:sql,$queryRaw:async(...a)=>{let rows=await sql(...a);reads.push(rows);return rows}});
})});
const result=await new ReceiptService(runner,null).match(id(90),id(92),names);
const trigrams=(await db.query('select show_trgm($1) as grams',[names[0]])).rows[0].grams;
assert.equal(result[0].inKitchen[0].quantity,'500');
assert.equal(result[0].food.name,'whole milk');
assert.equal(result[0].confidence,'HIGH');
fs.writeFileSync('public/trace.json',JSON.stringify({receipt,parsed,names,foods:foods.map(f=>f.name),products:products.length,trigrams,reads,result},null,2));
console.log(trigrams,reads[0],JSON.stringify(result));await db.close();


