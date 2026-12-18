const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function sandbox(){
 let state={rev:'0',version:1,owner:'url|a',home:'home',options:{visible:true,detail:true,amount:250},pending:{key:'one',cmd:'drink',time:1720000000000,day:'today',amount:250}};
 const payloads=[];
 const tiles={read:()=>JSON.stringify(state),clear:()=>{state={rev:'cleared'};},save:(json,r)=>{if(r!==state.rev)return false; state={...JSON.parse(json),rev:String(Number(r)+1)};return true;},kind:()=>null};
 const auth={getIdentityRevision:()=>1,getIdentityContext:async()=>({userId:'a',backendUrl:'url',revision:1}),authenticatedGraphql:async(q,v)=>{
  if(q.includes('myHouseholds'))return {me:{id:'a',timezone:'UTC'},myHouseholds:[{household:{id:'home'}}]};
  if(q.includes('WidgetDrink')){payloads.push(v.input);if(payloads.length===1)throw Error('lost reply');return {logHydration:{id:'confirmed'}};}
  return {shoppingLists:[]};
 }};
 const imports={'./connectivity':{connectivity:{isOffline:()=>true}},'react-native':{DeviceEventEmitter:{emit(){}}},'./auth':{getAuth:()=>auth},'./widget-bridge':{tiles},'./backend-core':{BackendError:class extends Error{}},'./active-household-service':{activeHouseholdKey:()=>''},
 '@react-native-async-storage/async-storage':{__esModule:true,default:{getItem:async()=>'home'}},'../domain/widget-cards':{localDay:()=>'today',buildCards:()=>({})}};
 const exports={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync('src/services/android-widgets.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(exports,x=>imports[x]);
 return {api:exports,tiles,auth,payloads,state:()=>state};
}
test('ambiguous drink reply retains original operation across refresh',async()=>{
 const {api,state,payloads}=sandbox();
 await api.refreshWidgets();
 assert.equal(state().pending.key,'one');
 await api.refreshWidgets();
 assert.deepEqual(payloads[0],payloads[1]);
 assert.equal(state().undo,'confirmed');
 assert.equal(state().pending,undefined);
 await api.refreshWidgets();
 assert.equal(payloads.length,2);
});
test('stale, changed and cross-account operations cannot write',async()=>{
 for(const change of [{owner:'url|b'},{home:'other'},{pending:{cmd:'drink',amount:300,day:'today'}},{pending:{cmd:'drink',amount:250,day:'yesterday'}}]){
   const {api,state,payloads}=sandbox();
   Object.assign(state(),change);
   await api.refreshWidgets();
   assert.equal(payloads.length,0);
   assert.equal(state().pending,undefined);
 }
});
test('late result cannot publish after local exit',async()=>{
 const {api,state,tiles,auth,payloads}=sandbox();
 const run=auth.authenticatedGraphql;
 auth.authenticatedGraphql=async(q,v)=>{if(q.includes('myHouseholds'))tiles.clear();return run(q,v);};
 await api.refreshWidgets();
 assert.deepEqual(state(),{rev:'cleared'});
 assert.equal(payloads.length,0);
});
test('unknown widget identity cannot route',async()=>{
 const {api}=sandbox();
 assert.equal(await api.openWidget('0',222,0),undefined);
});

test('headless job extras cannot reset an Arabic widget to English',async()=>{
 const {api,state}=sandbox();
 state().locale='ar';
 delete state().pending;
 await api.refreshWidgets({});
 assert.equal(state().locale,'ar');
 const entry=fs.readFileSync('index.js','utf8').replace(/^import .*$/gm,'');
 let task,argumentsReceived;
 new Function('AppRegistry','refreshWidgets',entry)({registerHeadlessTask:(_,factory)=>{task=factory();}},(...args)=>{argumentsReceived=args;});
 await task({});
 assert.deepEqual(argumentsReceived,[]);
});

test('an in-flight mutation and a lost reply preserve all confirmed rows and the original key',async()=>{
 const {api,state,payloads,auth}=sandbox();
 const cards={Water:{total:5250},Shopping:{rows:[{food:'Pear'}]},Kitchen:{value:'2'}};
 Object.assign(state(),{cards,at:123});
 const send=auth.authenticatedGraphql;
 let ready,release;
 const gate=new Promise(done=>{release=done;});
 const entered=new Promise(done=>{ready=done;});
 auth.authenticatedGraphql=async(q,v)=>{
   if(q.includes('WidgetDrink')){ready();await gate;}
   return send(q,v);
 };
 const run=api.refreshWidgets();
 await entered;
 assert.deepEqual(state().cards,cards);
 release();
 await run;
 assert.equal(state().pending.phase,'ambiguous');
 assert.equal(state().at,123);
 assert.deepEqual(state().cards,cards);
 await api.refreshWidgets();
 assert.deepEqual(payloads[0],payloads[1]);
 assert.equal(state().result,'confirmed');
});
test('refresh while offline keeps authorized content and deadline but auth denial clears both',async()=>{
 const {api,state,auth}=sandbox();
 Object.assign(state(),{cards:{Water:{total:5250}},at:123});
 auth.authenticatedGraphql=async()=>{throw Error('offline');};
 await api.refreshWidgets();
 assert.equal(state().pending.phase,'waiting');
 assert.equal(state().cards.Water.total,5250);
 assert.equal(state().at,123);
 auth.authenticatedGraphql=async()=>{throw {code:'NO_SESSION'};};
 await api.refreshWidgets();
 assert.equal(state().cards,undefined);
 assert.equal(state().pending,undefined);
});
test('generation or household mismatch rejects a queued command before mutation',async()=>{
 for(const patch of [{generation:'old'},{owner:'url|b'},{home:'other'},{type:'Shopping'}]){
   const {api,state,payloads}=sandbox();
   state().generation='new';
   Object.assign(state().pending,{generation:'new',owner:'url|a',home:'home',widget:1,type:'Water'},patch);
   await api.refreshWidgets();
   assert.equal(payloads.length,0);
   assert.equal(state().rev,'cleared');
 }
});
test('a lost post-commit refresh reconciles the same payload without changing the displayed value',async()=>{
 const {api,state,auth}=sandbox();
 const seen=new Set();
 state().cards={Water:{total:250}};
 const send=auth.authenticatedGraphql;
 let drop=true;
 auth.authenticatedGraphql=async(q,v)=>{
   if(q.includes('WidgetDrink')){seen.add(JSON.stringify(v.input));return {logHydration:{id:'one'}};}
   if(q.includes('WidgetData') && drop){drop=false;throw Error('timeout');}
   return send(q,v);
 };
 await api.refreshWidgets();
 assert.equal(state().pending.phase,'ambiguous');
 assert.equal(state().cards.Water.total,250);
 await api.refreshWidgets();
 assert.equal(seen.size,1);
 assert.equal(state().pending,undefined);
});
test('native renderer uses scoped operations and only updates changed bindings',()=>{
 const native=fs.readFileSync('native-widgets/Tiles.kt','utf8');
 const view=fs.readFileSync('native-widgets/Bento.kt','utf8');
 assert.match(native,/operation\(s,type.simpleName\)/);
 assert.match(native,/signature\(c,old,type\)!=signature\(c,state,type\)/);
 assert.match(native,/if\(changed.isNotEmpty\(\)\) render\(c,state,changed\)/);
 assert.match(native,/type.simpleName !in changed\)continue/);
 assert.match(native,/getQueryParameter\("r"\)!=token/);
 assert.match(view,/if\(card==null \|\| empty && kind!=2\)/);
 assert.doesNotMatch(view,/card==null \|\| retry/);
 assert.match(view,/if\(op!=null\)annotate\(op,rows\)/);
 assert.match(view,/optString\("id"\)==op.optString\("id"\)/);
 assert.match(native,/scheduler.getPendingJob\(JOB\)!=null/);
});

test('undo preflight reads only hydration and refuses to act in another account day',async()=>{
 for(const day of ['today','yesterday']){
   const {auth,api,state}=sandbox();
   Object.assign(state(),{undo:'confirmed',pending:{cmd:'undo',id:'confirmed',day,time:1720000000000,amount:250,key:'undo'}});
   const send=auth.authenticatedGraphql;
   let removes=0;
   auth.authenticatedGraphql=async(q,v)=>{
     if(q.includes('WidgetRecord')){
       assert.doesNotMatch(q,/mealPlans|kitchenAlerts|shoppingLists/);
       return {hydrationRecords:[{id:'confirmed',amountMl:250}]};
     }
     if(q.includes('WidgetUndo')){removes++;return {removeHydration:true};}
     return send(q,v);
   };
   await api.refreshWidgets();
   assert.equal(removes,day==='today'?1:0);
   assert.equal(state().result,day==='today'?'confirmed':'terminal');
 }
});
test('shopping preflight rejects a conflicting foreground change and reconciles an already applied status',async()=>{
 for(const status of ['NEEDED','PURCHASED']){
   const {auth,api,state}=sandbox();
   state().options.list='list';
   Object.assign(state(),{pending:{cmd:'check',status:'PURCHASED',revision:'old',id:'item',list:'list',day:'today',key:'check'}});
   const send=auth.authenticatedGraphql;
   let writes=0;
   auth.authenticatedGraphql=async(q,v)=>{
     if(q.includes('WidgetList')){
       assert.doesNotMatch(q,/hydrationRecords|mealPlans|nutrition/i);
       return {shoppingLists:[{id:'list',status:'ACTIVE',items:[{id:'item',revision:'changed',status}]}]};
     }
     if(q.includes('WidgetShop'))writes++;
     return send(q,v);
   };
   await api.refreshWidgets();
   assert.equal(writes,0);
   assert.equal(state().result,status==='NEEDED'?'terminal':'confirmed');
 }
});
test('deliberate retry at day rollover cannot create yesterday’s pending drink',async()=>{
 const {api,state,payloads}=sandbox();
 state().pending.day='yesterday';
 state().pending.phase='ambiguous';
 await api.refreshWidgets();
 assert.deepEqual(payloads,[]);
 assert.equal(state().failure.key,'one');
 assert.equal(state().pending,undefined);
 assert.equal(state().result,'terminal');
});
test('privacy withdrawal invalidates pending writes before an offline identity read',async()=>{
 const {api,state,auth}=sandbox();
 state().cards={Water:{total:1000}};
 auth.getIdentityContext=async()=>{throw Error('offline');};
 await api.configure({...state().options,visible:false},'en');
 assert.deepEqual(state(),{rev:'cleared'});
});
test('isolated action receiver keeps one operation and requests expedited execution only for a tap',()=>{
 const native=fs.readFileSync('native-widgets/Tiles.kt','utf8');
 assert.match(native,/direct && android.os.Build.VERSION.SDK_INT>=31 && submit\(true\)/);
 assert.match(native,/if\(!submit\(false\)\)interrupted\(c\)/);
 assert.match(native,/busy\(c,state\)/);
 assert.match(native,/params.extras.getLong\("scheduled"\)/);
 const probe=fs.readFileSync('native-widgets/androidTest/WidgetReplay.kt','utf8');
 assert.match(probe,/FLAG_NO_CREATE/);
 assert.match(probe,/existing.send\(\)[\s\S]*existing.send\(\)/);
 assert.match(probe,/FLAG_DEBUGGABLE/);
 assert.doesNotMatch(native,/qa-widget-replay|WidgetReplay/);
});

test('local widget appearance does not authenticate, consume an intent or cancel an ambiguous operation',async()=>{
 const {api,state,auth,tiles,payloads}=sandbox();
 state().pending.phase='ambiguous';
 const before=JSON.stringify(state()),styles=[];
 tiles.appearance=theme=>styles.push(theme);
 auth.getIdentityContext=async()=>assert.fail('unexpected identity request');
 for (const appearance of ['dark','light','system']) await api.configure({...state().options,appearance},'ar');
 assert.deepEqual(styles,['dark','light','system']);
 assert.equal(JSON.stringify(state()),before);
 assert.equal(payloads.length,0);
});
test('a failed detail downgrade clears both localized snapshots before network access',async()=>{
 const {api,state,auth,tiles}=sandbox();
 Object.assign(state(),{cards:{Shopping:{value:'private'}},alternate:{Shopping:{value:'private'}},at:234});
 tiles.generation=()=>'new';
 auth.getIdentityContext=async()=>{throw Error('offline')};
 await assert.rejects(api.configure({...state().options,detail:false},'ar'));
 for(const key of ['cards','alternate','at','pending'])assert.equal(state()[key],undefined);
});
test('hidden, expired and missing household have separate recovery states',async()=>{
 for(const reason of ['disabled','expired','noHome']){
   const {api,state,auth,tiles}=sandbox();
   let actual;
   tiles.reset=value=>{actual=value;tiles.clear()};
   if(reason==='disabled')await api.configure({...state().options,visible:false},'en');
   else {
     auth.authenticatedGraphql=async()=>{if(reason==='expired')throw {code:'NO_SESSION'};return {me:{id:'a'},myHouseholds:[]}};
     await api.refreshWidgets();
   }
   assert.equal(actual,reason);assert.equal(state().pending,undefined);
 }
});
test('household recovery is accessible only from the matching launcher instance binding',async()=>{
 const {api,state,tiles}=sandbox();tiles.kind=()=> 'Water';
 Object.assign(state(),{access:'noHome',bindings:{Water:'present'},options:undefined});
 assert.equal(await api.openWidget('stale',1,-1),undefined);
 assert.equal((await api.openWidget('present',1,-1)).params.feature,'household');
});
test('the same confirmed dataset yields both projections from a single network read',async()=>{
 const {api,state,auth}=sandbox();delete state().pending;
 const run=auth.authenticatedGraphql;let reads=0;
 auth.authenticatedGraphql=async(q,v)=>{if(q.includes('WidgetData'))reads++;return run(q,v)};
 await api.refreshWidgets('ar');
 assert.equal(reads,1);assert.ok(state().cards);assert.ok(state().alternate);
});
test('process startup and interrupted jobs retain a retry path even before React starts',()=>{
 const native=fs.readFileSync('native-widgets/Tiles.kt','utf8');
 const job=fs.readFileSync('native-widgets/WidgetJob.kt','utf8');
 assert.match(native,/fun recover[\s\S]*?interrupted\(c\)/);
 assert.match(native,/if\(deferred\)"ambiguous"/);
 assert.match(job,/postDelayed\(startTimeout/);
 assert.match(job,/removeCallbacks\(startTimeout/);
 assert.match(job,/removeReactInstanceEventListener/);
});

function nutritionWidget() {
 const env=sandbox();
 env.tiles.kind=id=>id===42?'Nutrition':null;
 Object.assign(env.state(),{
   day:'today',at:Date.now(),generation:'visible-session',bindings:{Nutrition:'signed-link'},
   pending:undefined,options:{visible:true,nutrition:true},
   cards:{Nutrition:{rows:[{route:'nutrition',label:'Nutrition'}]}}
 });
 return env;
}
test('Nutrition root verifies household membership without fetching unrelated widget data',async()=>{
 const {auth,api}=nutritionWidget();
 const identity=auth.authenticatedGraphql;
 let checks=0;
 auth.authenticatedGraphql=async q=>{
   if(!q.includes('myHouseholds')) throw Error('WidgetData refresh unavailable');
   checks++;
   return identity(q);
 };
 assert.equal(await api.openWidget('signed-link',42,-1),'/nutrition');
 assert.equal(checks,1);
});
test('Nutrition rejects hidden, stale, wrong household and non-root intents',async()=>{
 for(const change of [{options:{visible:true,nutrition:false}},{options:{visible:false,nutrition:true}},
   {day:'yesterday'},{owner:'url|b'},{home:'other'},{at:Date.now()-3600001}]){
   const {api,state}=nutritionWidget();
   Object.assign(state(),change);
   assert.equal(await api.openWidget('signed-link',42,-1),undefined);
 }
 const {api}=nutritionWidget();
 assert.equal(await api.openWidget('old',42,-1),undefined);
 assert.equal(await api.openWidget('signed-link',43,-1),undefined);
 assert.equal(await api.openWidget('signed-link',42,-2),undefined);
});
test('Nutrition rejects a privacy or account transition while identity is loading',async()=>{
 for(const race of ['privacy','account','binding','membership']){
   const {auth,tiles,api}=nutritionWidget(), get=auth.authenticatedGraphql;
   auth.authenticatedGraphql=async q=>{
     const data=await get(q);
     if(race==='privacy') tiles.clear();
     if(race==='account') auth.getIdentityRevision=()=>2;
     if(race==='binding') tiles.read=()=>JSON.stringify({generation:'visible-session',bindings:{Nutrition:'new'}});
     if(race==='membership') data.myHouseholds=[];
     return data;
   };
   assert.equal(await api.openWidget('signed-link',42,-1),undefined);
 }
});

test('delayed launcher dispatch retains the durable job and only resumes the matching executing key',()=>{
 const tiles=fs.readFileSync('native-widgets/Tiles.kt','utf8');
 const job=fs.readFileSync('native-widgets/WidgetJob.kt','utf8').split('internal class DispatchGuard')[1];
 assert.match(tiles,/if\(!running\) accepted/);
 assert.ok(tiles.includes('op.optString("key")==key && op.optString("phase")=="executing"'));
 assert.equal(job.split('Tiles.awaitingDispatch(app,key)').length,3);
 assert.ok(job.includes('result.finish()'));
 assert.ok(job.includes('HeadlessJsTaskConfig("RemiWidget"'));
 assert.doesNotMatch(job,/cancel\(|Tiles.save|Tiles.action/);
});

test('Activity opens locally only for a bound Activity instance and the view slot',async()=>{
 const {api,tiles,auth}=sandbox();
 tiles.kind=id=>id===123?'ActivityTile':null;
 auth.authenticatedGraphql=async()=>{throw Error('No network for local activity')};
 assert.equal(await api.openWidget('activity',123,-1),'/activity');
 assert.equal(await api.openWidget('wrong',123,-1),undefined);
 assert.equal(await api.openWidget('activity',123,0),undefined);
 assert.equal(await api.openWidget('activity',124,-1),undefined);
});
