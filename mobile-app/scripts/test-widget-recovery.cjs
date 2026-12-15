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
 const imports={'./connectivity':{isOffline:()=>true},'react-native':{DeviceEventEmitter:{emit(){}}},'./auth':{getAuth:()=>auth},'./widget-bridge':{tiles},'./backend-core':{BackendError:class extends Error{}},'./active-household-service':{activeHouseholdKey:()=>''},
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
 auth.authenticatedGraphql=async(q,v)=>{if(q.includes('WidgetData'))tiles.clear();return run(q,v);};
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
