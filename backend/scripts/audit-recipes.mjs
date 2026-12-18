// Dry-run only. Reads tracked data and the official archived SR Legacy ZIP. No credentials or DB connection.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../../',import.meta.url));
const read=p=>fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,'');
const hash=b=>createHash('sha256').update(b).digest('hex');
const archive=process.argv[2];
assert.equal(hash(fs.readFileSync(archive)),'b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0');
const dir=root+'docs/recipe-audit/';
fs.mkdirSync(dir,{recursive:true});
function parse(s){
  const rows=[]; let row=[],v='',quote=false;
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(c==='"'){if(quote && s[i+1]==='"'){v+='"';i++}else quote=!quote}
    else if(c===','&&!quote){row.push(v);v=''}
    else if(c==='\n'&&!quote){row.push(v); if(row[0]&&!row[0].startsWith('#'))rows.push(row);row=[];v=''}
    else if(c!=='\r')v+=c;
  }
  if(v || row.length)rows.push([...row,v]);
  assert(!quote);
  const keys=rows.shift();
  return rows.map(row=>{assert.equal(row.length,keys.length);return Object.fromEntries(keys.map((k,i)=>[k,row[i]]))});
}
const csv=name=>parse(read('backend/data/'+name+'.csv'));
function save(name,rows){
  const keys=Object.keys(rows[0]);
  const cell=x=>'"'+String(x??'').replaceAll('"','""')+'"';
  const content=[keys,...rows.map(r=>keys.map(k=>r[k]))].map(row=>row.map(cell).join(',')).join('\n')+'\n';
  if(process.argv.includes('--check'))assert.equal(read('docs/recipe-audit/'+name+'.csv'),content);
  else fs.writeFileSync(dir+name+'.csv',content);
}
const usda=name=>parse(execFileSync('tar',['-xOf',archive,'FoodData_Central_sr_legacy_food_csv_2018-04/'+name+'.csv'],{encoding:'utf8',maxBuffer:128*1024**2}));
const names=new Map(usda('food').map(f=>[f.fdc_id,f.description]));
const keys=['calories_per_100g','protein_g','carbs_g','fat_g','fiber_g','sugar_g','sodium_mg','saturated_g'];
const ids=['1008','1003','1005','1004','1079','2000','1093','1258'];
const source={};
for(const {fdc_id,nutrient_id,amount} of usda('food_nutrient')){
  const key=keys[ids.indexOf(nutrient_id)];
  if(key && amount!=='')(source[fdc_id]??={})[key]=+amount;
}
const foods=new Map(csv('foods').map(f=>[f.name,f]));
for(const f of JSON.parse(read('backend/data/cookbook-foods.json')))if(!foods.has(f.name))foods.set(f.name,f);
const nutrition=new Map(csv('nutrition').map(n=>[n.food,n]));
const mappings=[];
for(const [food,f] of foods){
  const n=nutrition.get(food);
  const id=n?.source.match(/FDC (?:ID )?(\d+)/)?.[1];
  const official=source[id];
  const mismatch=keys.slice(0,7).filter(k=>n && (n[k]===''?null:+n[k])!==(official?.[k]??null));
  const flags=[];
  if(!official)flags.push('NO_PROFILE');
  if(mismatch.length)flags.push('PROFILE_DIFF');
  if(official && Math.abs(official.calories_per_100g-4*(official.protein_g+official.carbs_g)-9*official.fat_g)>Math.max(25,official.calories_per_100g*.2))flags.push('ENERGY_REVIEW');
  f.profile=official;f.flags=flags;f.id=id;
  mappings.push({food,arabic:f.name_ar,aliases:f.aliases_en,aliases_ar:f.aliases_ar,category:f.category_code,piece_g:f.grams_per_piece,density:f.density_g_per_ml,fdc:id,description:names.get(id),differences:mismatch.join('|'),flags:flags.join('|'),review:'Check form, edible portion, variety, fat and brand',...Object.fromEntries(keys.map(k=>[k,official?.[k]]))});
}
const recipes=csv('recipes'),lines=csv('recipe-ingredients'),steps=csv('recipe-steps');
const book=JSON.parse(read('backend/data/cookbook-recipes.json'));
for(const b of book){
  recipes.push({...b,recipe_key:b.slug,prep_time_min:b.prepTimeMin,cook_time_min:b.cookTimeMin});
  lines.push(...b.ingredients.map(l=>({...l,recipe_key:b.slug})));
  steps.push(...b.steps.map((s,i)=>({...s,step_number:i+1,recipe_key:b.slug})));
}
assert.equal(new Set(recipes.map(r=>r.recipe_key)).size,recipes.length);
for(const l of [...lines,...steps])assert(recipes.some(r=>r.recipe_key===l.recipe_key));
const manifest=JSON.parse(read('docs/recipe-image-manifest.json'));
const imageMap=new Map([...read('mobile-app/src/data/food-images.ts').matchAll(/"([^"]+)": require\('.*?food\/recipes\/([a-z0-9-]+\.webp)'\)/g)].map(m=>[m[1],'mobile-app/assets/food/recipes/'+m[2]]));
const arabic=read('mobile-app/src/i18n/recipe-names.ts');
const content=read('mobile-app/src/i18n/recipe-content.ts');
const vegan=read('mobile-app/src/domain/vegan-recipes.ts');
function grams(q,u,f){
  const mult={GRAM:1,KILOGRAM:1000,PIECE:+f?.grams_per_piece}[u]??({CUP:240,TABLESPOON:15,TEASPOON:5,LITER:1000,MILLILITER:1}[u]*Number(f?.density_g_per_ml));
  return q>0 && mult>0 && Number.isFinite(q*mult)?q*mult:null;
}
assert.equal(grams(2,'TABLESPOON',{density_g_per_ml:0.913}),27.39);
assert.equal(grams(1,'PIECE',{}),null);
assert.equal(grams(1,'CUP',{}),null);
assert.equal(grams(-1,'GRAM',{}),null);
assert.equal(grams(0.5,'KILOGRAM',{}),500);
const register=[],comparison=[],changes=[],sets=[];
const temperature='https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures';
const wash='https://ask.fsis.usda.gov/article/Should-I-wash-chicken-or-other-poultry-before-cooking';
const review=[
 ['eg_chicken_soup',1,'Put the chicken directly into the pot with water. Bring to a boil and skim the foam. Do not wash raw chicken.',wash],
 ['eg_chicken_soup',3,'Simmer until a thermometer reads at least 74 °C inside the thickest parts of the breast and thigh, away from bone.',temperature],
 ['eg_hawawshi',5,'Bake at 220 °C, turning once, or cook in a covered pan. Check that the ground beef reaches 71 °C internally before serving.',temperature],
 ['as_korean_fried_chicken',2,'Fry at 160 °C for 10 minutes, rest, then fry again at 190 °C until crisp. Check that chicken reaches 74 °C internally, away from bone.',temperature],
 ['uk_fish_and_chips',3,'Dip the fish in batter and fry at 180 °C. Check that the centre of the fish reaches 63 °C before serving.',temperature]
];
const round=n=>n==null?'':+n.toFixed(6);
for(const r of recipes){
  const id=r.recipe_key;
  const all=lines.filter(l=>l.recipe_key===id);
  const required=all.filter(l=>l.optional!=='true');
  const instructions=steps.filter(l=>l.recipe_key===id);
  for(const [recipe,number,proposed,source] of review){
    if(recipe!==id)continue;
    const old=instructions.find(x=>+x.step_number===number).instruction;
    changes.push({id,field:'step '+number,old,proposed,reason:'Food safety review',source,method:'Editorial proposal',confidence:'Reference supported',approval:'Bilingual review required'});
  }
  const text=instructions.map(x=>x.instruction).join(' ').toLowerCase();
  const names=all.map(l=>l.food);
  const issues=new Set(['HUMAN_METHOD_REVIEW','IMAGE_RIGHTS_AND_MATCH','NO_YIELD','INGREDIENT_IDENTITY','ALLERGEN_CROSS_CONTACT_UNKNOWN']);
  const servings=+r.servings;
  if(!Number.isInteger(servings)||servings<=0)issues.add('SERVINGS');
  if(!all.length || !instructions.length || instructions.some((s,i)=>+s.step_number!==i+1 || !s.instruction))issues.add('CONTENT');
  if(review.some(x=>x[0]===id))issues.add('SAFETY_EDIT_PROPOSED');
  if(/(rabbit|chicken).*(rinse)|wash the chicken/.test(instructions[0]?.instruction.toLowerCase()??''))issues.add('RAW_WASH_REVIEW');
  if(!r.sourceUrl)issues.add('NO_RECIPE_SOURCE');
  if(!(r.nameAr || arabic.includes(JSON.stringify(r.name.toLowerCase()))))issues.add('NAME_AR');
  if(instructions.some(s=>!content.includes(JSON.stringify(s.instruction))))issues.add('STEPS_AR');
  if(+r.prep_time_min<0 || +r.cook_time_min<0 || +r.cook_time_min>480 || /[4-9]\d\d\s*°C/i.test(text))issues.add('TIME_TEMP');
  const unused=names.filter(n=>!n.split(/[\s-]/).some(word=>word.length>=3&&text.includes(word)));
  const absent=['oil','salt','water','butter','ghee','milk','eggs','flour','sugar'].filter(n=>new RegExp('\\b'+n+'\\b').test(text)&&!names.some(f=>f.includes(n.replace(/s$/,''))));
  if(unused.length || absent.length)issues.add('METHOD_MATCH');
  const allergens=names.filter(n=>/wheat|flour|bread|pasta|milk|yog|cheese|eggs?\b|fish|shrimp|sesame|tahini|nuts?|almond|soy|butter|ghee|cream|mish/i.test(n));
  if(names.some(n=>/^(chicken|beef) stock cube$/.test(n)))issues.add('ANIMAL_STOCK');
  if(/fry|fried|deep-fry/.test(text)&&names.some(n=>/oil/.test(n)))issues.add('OIL_RETENTION_UNKNOWN');
  if(names.some(n=>foods.get(n)?.category_code==='POULTRY') && !/74\s*°|165\s*°/.test(text))issues.add('CHECK_POULTRY_ENDPOINT');
  const diet=vegan.includes(JSON.stringify(r.name)) || r.tags?.includes('Vegan')?'vegan candidate':r.tags?.includes('Vegetarian')?'vegetarian candidate':'unclassified';
  if(diet.startsWith('vegan') && names.some(n=>/stock|broth|mish|cream|milk|honey|eggs?\b|butter|ghee|chicken|meat|beef|fish|cheese|yog/i.test(n)))issues.add('DIET_REVIEW');
  const info=manifest.find(m=>m.slug===id);
  const path=info?.bundledPath??imageMap.get(r.name.toLowerCase());
  const image=path && fs.existsSync(root+path)?hash(fs.readFileSync(root+path)):'';
  if(!image || info && image!==info.sha256)issues.add('IMAGE');
  const items=required.map(l=>{
    const f=foods.get(l.food);
    const g=grams(+l.quantity,l.unit,f);
    if(!f)issues.add('BROKEN_FOOD');
    if(!g || g/servings>1500)issues.add('QUANTITY');
    if(!['GRAM','KILOGRAM'].includes(l.unit))issues.add('MEASURE_ESTIMATE');
    for(const flag of f?.flags??[])issues.add(flag);
    const old=nutrition.get(l.food);
    return {f,g,old,name:l.food};
  });
  const row={id,servings};
  if(['eg_mahshi_mix','eg_mahshi_kousa','mx_mexican_rice'].includes(id)){
    assert(names.includes('chicken stock cube') && !diet.startsWith('vegan'));
    changes.push({id,field:'vegan filter',old:'included',proposed:'excluded',reason:'Chicken stock cube',source:'recipe-ingredients.csv',method:'ingredient exclusion',confidence:'High',approval:'PR review'});
  }
  const missing=[];
  for(const k of keys){
    const total=items.reduce((a,x)=>a+(x.f?.profile?.[k]??0)*x.g/100,0);
    const complete=items.length && items.every(x=>x.g && x.f?.profile?.[k]!=null) && servings>0;
    const prior=items.length && items.every(x=>x.g && x.old?.[k]!=null && x.old[k]!=='') && servings>0?
      items.reduce((a,x)=>a+x.old[k]*x.g/100,0)/servings:null;
    if(!complete)missing.push(k);
    row['prior_'+k]=round(prior);
    row['total_'+k]=complete?round(total):'';
    row['serving_'+k]=complete?round(total/servings):'';
    if(k!=='saturated_g' && row['prior_'+k]!==row['serving_'+k])changes.push({id,field:k,old:round(prior),proposed:row['serving_'+k],reason:complete?'Profile mismatch':'Suppress unsupported total',source:items.map(x=>x.f?.id??'?').join('|'),method:'SR18 per 100g × grams / 100 / servings',confidence:'Conditional on mapping',approval:'Human review required'});
  }
  if(missing.length)issues.add('INCOMPLETE');
  if(row.serving_calories_per_100g>1800)issues.add('ENERGY_OUTLIER');
  sets.push(new Set(names));
  register.push({id,name:r.name,collection:r.slug?'cookbook':'catalogue',cuisine:r.cuisine,diet,servings,ingredients:all.length,required:items.length,grams:items.every(x=>x.g)?round(items.reduce((a,x)=>a+x.g,0)):'',steps:instructions.length,minutes:+r.cook_time_min + +r.prep_time_min,methodUnmatched:unused.join('|'),possiblyUnlisted:absent.join('|'),possibleAllergens:allergens.join('|'),unmapped:items.filter(x=>!x.f?.profile||!x.g).map(x=>x.name).join('|'),missing:missing.join('|'),source:r.sourceUrl??'',path,image,methodHash:hash(text),issues:[...issues].join('|'),status:(missing.length?'INCOMPLETE SOURCE DATA':'CALCULATED ESTIMATE')+'|NEEDS HUMAN REVIEW|LICENSING REVIEW REQUIRED'});
  comparison.push(row);
}
const exact=({name,servings,recipe_key})=>hash(JSON.stringify([name.toLowerCase(),+servings,lines.filter(l=>l.recipe_key===recipe_key).map(l=>[l.food,+l.quantity,l.unit,l.optional==='true']).sort(),steps.filter(s=>s.recipe_key===recipe_key).map(s=>s.instruction)]));
const hashes=recipes.map(exact);
const translations=Object.fromEntries([...arabic.matchAll(/^\s*"([^"]+)": "([^"]+)"/gm)].map(x=>[x[1],x[2]]));
const titles=recipes.map(r=>r.nameAr??translations[r.name.toLowerCase()]);
const signatures=comparison.map(x=>keys.map(k=>x['serving_'+k]).join('|'));
for(const [i,r] of register.entries()){
  r.exactDuplicate=hashes.some((h,j)=>i!==j && hashes[i]===h);
  r.translationDuplicate=!!titles[i] && titles.some((h,j)=>i!==j && titles[i]===h);
  r.repeatedNutrition=!r.missing && signatures.some((h,j)=>i!==j && signatures[i]===h);
  const near=[];
  for(const [j,s] of register.entries()){
    if(i===j)continue;
    if((s.image&&r.image===s.image)||s.methodHash===r.methodHash||r.name.toLowerCase()===s.name.toLowerCase()||
      [...sets[i]].filter(x=>sets[j].has(x)).length/new Set([...sets[i],...sets[j]]).size>=.85)near.push(s.id);
  }
  r.similar=near.join('|');
}
save('RECIPE_REGISTER',register);
save('INGREDIENT_MAPPING',mappings);
save('NUTRITION_COMPARISON',comparison);
if(changes.length)save('PROPOSED_CORRECTIONS',changes);
const tally=k=>register.reduce((a,x)=>({...a,[x[k]]:(a[x[k]]??0)+1}),{});
if(!process.argv.includes('--qa-sql'))console.log({recipes:register.length,unique:new Set(register.map(r=>r.name.toLowerCase())).size,cuisine:tally('cuisine'),diet:tally('diet'),complete:register.filter(r=>!r.missing).length,profiles:mappings.filter(x=>x.description).length,changes:changes.length,near:register.filter(r=>r.similar).length,flags:Object.fromEntries([...new Set(register.flatMap(r=>r.issues.split('|')))].map(flag=>[flag,register.filter(r=>r.issues.split('|').includes(flag)).length]))});
// Dry-run by default. Emit only rollback-enclosed TEMP table verification for the isolated QA database.
const patch=[];
for(const m of mappings){
  if(!m.differences)continue;
  for(const k of m.differences.split('|')){
    const before=nutrition.get(m.food)[k];
    assert(['sugar_g','fiber_g'].includes(k) && before==='0' && m[k]==null);
    patch.push({version:'sr18-1',food:m.food,field:k,previous:before,proposed:'NULL',fdc:m.fdc,reason:'Not reported in SR Legacy',approval:'Owner required'});
  }
}
save('PROFILE_PATCH',patch);
if(process.argv.includes('--qa-sql')){
  const sql=x=>"'"+String(x).replaceAll("'","''")+"'";
  const values=patch.map(x=>'('+[x.food,x.field,x.previous].map(sql).join(',')+')').join(',\n');
  const update=`UPDATE pg_temp.stage s SET amount=NULL FROM pg_temp.patch p WHERE s.food=p.food AND s.field=p.field AND s.amount=p.previous;`;
  console.log(`BEGIN;
DO $$ BEGIN IF current_database() <> 'r2test' THEN RAISE EXCEPTION 'QA database only'; END IF; END $$;
CREATE TEMP TABLE patch(food text,field text,previous numeric,primary key(food,field)) ON COMMIT DROP;
INSERT INTO pg_temp.patch VALUES ${values};
CREATE TEMP TABLE stage ON COMMIT DROP AS
 SELECT f.name AS food, v.field,v.amount FROM "NutritionProfile" n JOIN "Food" f ON f.id=n."foodId"
 CROSS JOIN LATERAL (VALUES ('fiber_g',n."fiberG"),('sugar_g',n."sugarG")) v(field,amount)
 JOIN pg_temp.patch p ON p.food=f.name AND p.field=v.field;
DO $$ BEGIN IF (SELECT count(*) FROM pg_temp.stage)<>${patch.length} THEN RAISE EXCEPTION 'Snapshot mismatch'; END IF; END $$;
${update}
${update}
DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_temp.stage WHERE amount IS NOT NULL) THEN RAISE EXCEPTION 'Conflicting source values'; END IF; END $$;
ROLLBACK;`);
}

// Independent reference cross-check. A matching weight alone cannot establish portion identity.
const portions=usda('food_portion');
const reference=[];
for(const item of mappings){
  const used=lines.filter(l=>l.food===item.food);
  if(!used.length)continue;
  for(const unit of new Set(used.map(l=>l.unit))){
    const candidates=portions.filter(p=>p.fdc_id===item.fdc && +p.amount>0);
    const target=grams(1,unit,foods.get(item.food));
    const label={CUP:/^cup\b/i,TABLESPOON:/^tbsp\b/i,TEASPOON:/^tsp\b/i,MILLILITER:/^ml\b/i,LITER:/^lit(er|re)\b/i}[unit];
    const mass=unit==='GRAM'||unit==='KILOGRAM';
    const possible=candidates.filter(p=>unit==='PIECE'?!/^(?:cup|tbsp|tsp|oz|g|ml|lb|fl oz|serving)\b/i.test(p.modifier):label?.test(p.modifier));
    const matches=possible.filter(p=>Math.abs(+p.gram_weight/+p.amount-target)<0.001);
    const status=mass?'mass':!target?'unknown':matches.length?'numeric match only':'review';
    reference.push({food:item.food,unit,fdc:item.fdc,gramsPerUnit:round(target),status,lines:used.filter(l=>l.unit===unit).length,
      portionEvidence:matches.map(p=>[p.id,p.modifier,p.amount,p.gram_weight].join(':')).join('|'),
      related:possible.slice(0,4).map(p=>[p.id,p.modifier,p.amount,p.gram_weight].join(':')).join('|')});
  }
}
save('MEASURE_EVIDENCE',reference);
const photos=JSON.parse(read('mobile-app/assets/food/sources.json'));
save('IMAGE_REGISTER',register.map(r=>{
  const original=photos[r.path?.replace('mobile-app/assets/food/','')];
  const payload=r.path && fs.existsSync(root+r.path)?fs.readFileSync(root+r.path):Buffer.alloc(0);
  const header=payload.subarray(8,12).toString()==='WEBP'?'WEBP':payload.length>=2 && payload.readUInt16BE(0)===0xffd8?'JPEG':'unknown';
  return {id:r.id,path:r.path,header,bytes:payload.length,sourceHash:original??'',assetHash:r.image,review:'Confirm dish and distribution rights'};
}));

// Reproducible release views, restricted to public catalogue definitions.
if(process.argv.includes('--release')){
  fs.mkdirSync(root+'docs/final-release',{recursive:true});
  const output=(name,rows)=>save('../final-release/'+name,rows);
  const detail=register.map((row,i)=>{
    const required=lines.filter(l=>l.recipe_key===row.id&&String(l.optional)!=='true');
    const gaps=[];
    for(const l of required){
      const f=foods.get(l.food);
      const g=grams(+l.quantity,l.unit,f);
      const missing=keys.filter(k=>f?.profile?.[k]==null);
      if(!g||missing.length)gaps.push([l.food,l.quantity,l.unit,g?round(g)+'g':'conversion unknown',f?.id?'FDC '+f.id:'no verified mapping',...missing].join(' / '));
    }
    assert.equal(gaps.length>0,Boolean(row.missing));
    const method=steps.filter(s=>s.recipe_key===row.id).map(s=>s.instruction).join(' ');
    const ingredients=required.map(l=>l.food).join('|');
    const safety=[];
    for(const [kind,re] of Object.entries({poultry:/chicken|turkey|duck|poultry/i,meat:/beef|lamb|veal|meat|rabbit/i,seafood:/fish|shrimp|salmon|tilapia|tuna|squid/i,egg:/\beggs?\b/i})){
      if(re.test(ingredients))safety.push(kind);
    }
    if(/thaw|defrost|reheat|room temperature|overnight|raw |wash|rinse/i.test(method))safety.push('handling');
    return {...row,nameAr:titles[i],missingDependencies:gaps.join(' ; '),safetyReview:safety.join('|'),
      authenticity:row.cuisine==='egyptian'?'Egyptian tag only, regional expert review pending':'origin unverified',
      per100gCooked:'unknown yield',changes:changes.filter(x=>x.id===row.id).map(x=>x.field).join('|')};
  });
  assert.equal(detail.length,408);
  output('FINAL_RECIPE_REGISTER',detail);
  output('NUTRITION_SOURCE_REGISTER',mappings.map(m=>({...m,source:m.fdc?'USDA SR Legacy April 2018':'unknown',
    basis:m.fdc?'100 g edible reference, see description for state':'unknown',confidence:m.fdc?'reference checked, mapping conditional':'unverified',
    limitations:'Form, trim, cooking yield and brand not independently established',
    conversions:reference.filter(r=>r.food===m.food).map(r=>[r.unit,r.gramsPerUnit,r.status].join('/')).join('|'),
    affected:detail.filter(r=>r.missingDependencies.split(' ; ').some(v=>v.startsWith(m.food+' / '))).map(r=>r.id).join('|')})));
}
