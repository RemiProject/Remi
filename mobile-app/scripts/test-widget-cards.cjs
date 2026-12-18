const test=require('node:test'),assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs');
const load=(name)=>{
  const exports={};
  const code=ts.transpileModule(fs.readFileSync('src/domain/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  new Function('exports','require',code)(exports,x=>load(x.startsWith('./')?x.slice(2):x));
  return exports;
};
const {buildCards,localDay,defaults}=load('widget-cards');
const date='2026-12-15';
const data={
 hydrationRecords:[{id:'mine',amountMl:250},{id:'other',amountMl:150}],hydrationPreference:{targetMl:null},
 shoppingLists:[{id:'basket',name:'Trip',status:'ACTIVE',items:[{id:'line',status:'NEEDED',foodName:'Lime',revision:'r',quantity:'3',unit:'PIECE'}]}],
 kitchenAlerts:[{kind:'EXPIRY_REVIEW',itemId:'food',name:'Lime',estimated:true},{kind:'LOW_STOCK',itemId:'food',name:'Lime'}],
 mealPlans:[{meals:[{id:'m',mealType:'LUNCH',recipeName:'Soup',mealDate:date,servings:'2'}]}],
 dailyNutrition:[{date,mealCount:1,calories:120,proteinG:16,fiberG:4}],myProfile:{goal:{calorieTarget:100}}
};
const cards=(o={},d=data)=>buildCards(d,{...defaults,visible:true,...o},date,'en','mine');
test('widget date follows saved zone across midnight',()=>{
  const instant=new Date('2026-12-15T23:15:00Z');
  assert.equal(localDay('Africa/Cairo',instant),'2026-12-16');
  assert.equal(localDay('America/New_York',instant),date);
});
test('hidden detail fields and nutrition opt in',()=>{
  assert.doesNotMatch(JSON.stringify(cards()),/Trip|Lime|Soup|120|proteinG/);
  assert.equal(defaults.visible,false);
  assert.equal(defaults.nutrition,false);
});
test('undo matches the confirmed operation and quantity, goal optional',()=>{
 const water=cards().Water;
 assert.equal(water.total,400);
 assert.equal(water.rings,undefined);
 assert.equal(water.rows[1].id,'mine');
 assert.equal(water.rows[1].amount,250);
 assert.equal(cards({amount:500}).Water.rows[0].amount,500);
});
test('selected item includes expected revision and desired state, deleted list cannot silently switch',()=>{
 const o={detail:true,list:'basket'};
 const row=cards(o).Shopping.rows[0];
 assert.deepEqual([row.id,row.list,row.revision,row.status],['line','basket','r','PURCHASED']);
 assert.equal(cards({...o,list:'gone'}).Shopping.rows.some(r=>r.cmd),false);
});
test('same batch can contribute to each warning without inflating the distinct batch count',()=>{
 const k=cards({detail:true}).Kitchen;
 assert.equal(k.value,'1 to review');
 assert.match(k.rows[0].summary,/Review · Estimated/);
 assert.equal(k.rows[1].count,1);
});
test('meal destination scoped to day, real values, no forced targets',()=>{
 const c=cards({nutrition:true,detail:true});
 assert.equal(c.Meals.rows[0].id,'m');
 assert.equal(c.Meals.rows[0].summary,'Soup × 2');
 assert.deepEqual(c.Nutrition.rings,[1.2,-1,-1]);
 assert.equal(cards({nutrition:true},{...data,myProfile:{preferences:{hideNutritionNumbers:true}}}).Nutrition.metrics,undefined);
 assert.equal(buildCards(data,defaults,'2026-12-16','ar').Meals.value,'لا وجبات مخططة');
});
test('native prebuild produces all layout variants with explicit actions and app-private storage',()=>{
 const files={};require('../plugins/widget-layouts')((k,v)=>files[k]=v);
 for(const k of ['water','compact','meals','shopping','nutrition','kitchen']) assert.match(files['res/layout/bento_'+k+'.xml'],/widget_root/);
 const native=fs.readFileSync('native-widgets/Tiles.kt','utf8');
 assert.match(native,/FLAG_IMMUTABLE/);
 assert.match(native,/AES\/GCM\/NoPadding/);
 assert.match(native,/getQueryParameter\("r"\)!=token/);
 assert.doesNotMatch(native,/refreshToken|accessToken|pushToken/);
});

test('Arabic meal text keeps the catalog key and dose labels separate',()=>{
 const meal={...data.mealPlans[0].meals[0],recipeName:'Adana Kebab'};
 const result=buildCards({...data,mealPlans:[{meals:[meal]}]},{...defaults,detail:true,list:'basket'},date,'ar');
 assert.match(result.Meals.rows[0].title,/[\u0600-\u06ff]/);
 assert.equal(result.Meals.rows[0].recipe,meal.recipeName);
 assert.ok(result.Shopping.rows[0].food);
 assert.match(result.Shopping.rows[0].qty,/قطع/);
 assert.equal(result.Shopping.total,1);
});
test('real zero and missing nutrition goals have distinct representations',()=>{
 const day={...data.dailyNutrition[0],calories:0,proteinG:0};
 const result=cards({nutrition:true},{...data,dailyNutrition:[day]}).Nutrition;
 assert.deepEqual(result.rings,[0,-1,-1]);
 assert.deepEqual(result.metrics,['0/100','0','4']);
});
test('Signature renderer covers both themes, compact, privacy, live and picker resources',()=>{
 const files={};require('../plugins/widget-layouts')((k,v)=>files[k]=v);
 for(const k of ['water','shopping','kitchen','meals','nutrition']){
   const small=k==='water'?'compact':k+'_small';
   const preview=files['res/layout/preview_'+k+'.xml'];
   assert.match(preview,/android:text="@string\/sig_/);
   for(const suffix of ['','_dark'])for(const type of ['bento_'+k,'bento_'+small,'idle_'+k]){
     const xml=files['res/layout/'+type+suffix+'.xml'];
     assert.match(xml,/widget_root/);
     assert.doesNotMatch(xml,/textStyle="bold"|sig_example_/);
     if(type.startsWith('bento_kitchen')) assert.ok(xml.indexOf('widget_line0')<xml.indexOf('widget_divider') && xml.indexOf('widget_divider')<xml.indexOf('widget_line1'));
   }
 }
 for(const name of Object.keys(files)) assert.match(name,/^[a-z0-9/_.-]+$/);
});

test('system theme qualifiers select matching layouts and both Water sizes reserve Undo first',()=>{
 const files={};require('../plugins/widget-layouts')((name,xml)=>files[name]=xml);
 for(const type of ['water','compact','kitchen','shopping','nutrition','meals']){
   const name='bento_'+type;
   assert.equal(files['res/layout/'+name+'_system.xml'],files['res/layout/'+name+'.xml']);
   assert.equal(files['res/layout-night/'+name+'_system.xml'],files['res/layout/'+name+'_dark.xml']);
   if(type==='water'||type==='compact'){
     const xml=files['res/layout/'+name+'.xml'];
     assert.match(xml,/widget_drink"[^>]*layout_width="0dp"[^>]*layout_weight="1"/);
     assert.match(xml,/widget_undo"[^>]*layout_width="48dp"/);
     assert.ok(xml.indexOf('widget_drink')<xml.indexOf('widget_undo'));
   }
 }
});
test('localized widget projections keep identical command ordering and exclude private data in both languages',()=>{
 for(const detail of [true,false]){
   const options={...defaults,visible:true,detail,list:'basket'};
   const project=language=>buildCards(data,options,date,language);
   const en=project('en'),ar=project('ar');
   for(const type of Object.keys(en)){
     const actions=card=>card.rows.map(({cmd,id,revision,route,status})=>({cmd,id,revision,route,status}));
     assert.deepEqual(actions(en[type]),actions(ar[type]));
     if(!detail)for(const card of [en[type],ar[type]])for(const row of card.rows){
       assert.ok(!row.food && !row.recipe && !row.title);
     }
   }
   assert.notEqual(en.Water.rows[0].label,ar.Water.rows[0].label);
 }
});

test('Shopping rows inherit the current launcher palette after a system theme switch',()=>{
 const files={};require('../plugins/widget-layouts')((name,xml)=>files[name]=xml);
 const native=fs.readFileSync('native-widgets/Bento.kt','utf8');
 assert.match(native,/if\(!system\) v\.setTextColor\(label,/);
 assert.doesNotMatch(native,/setImageViewResource\(id\("mark"/);
 for(const size of ['','_small'])for(const night of [false,true]){
   const xml=files['res/layout'+(night?'-night':'')+'/bento_shopping'+size+'_system.xml'];
   const suffix=night?'_dark':'';
   // Signature Modern: compact keeps three rows, medium up to five.
   for(let i=0;i<(size?3:5);i++){
     for(const [id,icon] of [['mark','blank'],['tick','tick']]){
       const view=xml.split('widget_'+id+i+'"')[1].split('/>')[0];
       assert.ok(view.includes('@drawable/sig_'+icon+'_icon'+suffix+'"'));
       assert.equal(view.includes('android:visibility="gone"'),id==='tick');
     }
     assert.ok(xml.split('widget_label'+i+'"')[1].split('/>')[0].includes('@color/sig_text'+suffix+'"'));
   }
 }
});

test('Signature Modern layouts inflate only RemoteViews-allowed classes and never repeat an attribute',()=>{
 const files={};require('../plugins/widget-layouts')((name,xml)=>files[name]=xml);
 const layouts=Object.entries(files).filter(([name])=>/^res\/layout/.test(name));
 assert.ok(layouts.length>=100);
 for(const [name,xml] of layouts){
   for(const [,tag] of xml.matchAll(/<([A-Za-z.]+)[\s>]/g)) assert.match(tag,/^(LinearLayout|FrameLayout|TextView|ImageView)$/,name+' uses '+tag);
   for(const [,attrs] of xml.matchAll(/<\w+ ([^>]*?)\/?>/g)){
     const keys=[...attrs.matchAll(/([\w:]+)="/g)].map(m=>m[1]);
     assert.equal(new Set(keys).size,keys.length,name+' repeats an attribute');
   }
   assert.doesNotMatch(xml,/@font\//,name+' relies on a font a launcher cannot load');
 }
 // Arabic is generated, mirrored and free of Latin-only typographic settings.
 const ar=files['res/layout/bento_water_ar.xml'];
 assert.match(ar,/layoutDirection="rtl"/);
 assert.doesNotMatch(ar,/letterSpacing|fontFeatureSettings/);
});
test('missing goals never draw a ring and JSON nulls never become text',()=>{
 const view=fs.readFileSync('native-widgets/Bento.kt','utf8'), ink=fs.readFileSync('native-widgets/Ink.kt','utf8');
 assert.match(ink,/if\(value<0\)continue/);
 assert.match(view,/isNull\(key\)/);
 assert.doesNotMatch(view,/optString\("(food|title|summary)"\)/);
});
test('3 × 3 hosts get purpose-built layouts for all five cards in every theme and language',()=>{
 const files={};require('../plugins/widget-layouts')((name,xml)=>files[name]=xml);
 for(const k of ['water','shopping','kitchen','meals','nutrition'])for(const ls of ['','_ar'])for(const sfx of ['','_dark']){
   const xml=files['res/layout/bento_'+k+'_tall'+ls+sfx+'.xml'];
   assert.match(xml,/widget_root/);
   assert.equal(files['res/layout/bento_'+k+'_tall'+ls+'_system.xml']!==undefined,true);
 }
 assert.match(files['res/layout/bento_kitchen_tall.xml'],/widget_line0[\s\S]*widget_line1/);
 const view=fs.readFileSync('native-widgets/Bento.kt','utf8');
 assert.match(view,/tall=!compact && height>=250/);
 for(const lang of ['', '_ar'])for(const theme of ['', '_dark', '_system']){
   const xml=k=>files['res/layout/bento_'+k+lang+theme+'.xml'];
   for(const mode of ['water_tall','water_split'])assert.match(xml(mode),/widget_undo_text/);
   assert.match(xml('shopping_tall'),/widget_total[\s\S]*widget_line4/);
   assert.match(xml('kitchen_tall'),/expiry_icon[\s\S]*stock_icon/);
 }
 assert.match(view,/"bento_"\+key\+"_tall"/);
});

test('null, blank and invalid nutrition readings are never drawn as zero',()=>{
 for(const fiberG of [null,undefined,'',-1,'bad']){
  const day={...data.dailyNutrition[0],fiberG};
  const result=cards({nutrition:true},{...data,dailyNutrition:[day],myProfile:{goal:{calorieTarget:100,fiberTargetG:25}}}).Nutrition;
  assert.equal(result.metrics[2],'—');
  assert.equal(result.rings[2],-1);
 }
});
