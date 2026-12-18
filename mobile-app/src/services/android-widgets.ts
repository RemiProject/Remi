import { connectivity } from './connectivity';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { getAuth } from './auth';
import { activeHouseholdKey } from './active-household-service';
import { BackendError } from './backend-core';
import { tiles } from './widget-bridge';
import { buildCards, localDay, type Kind,type Cards, type Data, type Options, type Row } from '../domain/widget-cards';

export type Operation=Row & {key:string; time:number; day:string; type?:Kind; widget?:number; generation?:string; owner?:string; home?:string; phase?:'executing'|'waiting'|'retryable'|'ambiguous'|'terminal'};
export type State={version:1;generation:string; rev:string; owner?:string; home?:string; zone?:string; day?:string; at?:number;
  access?:string; alternate?:Cards; options?:Options; locale?:string; cards?:Cards; undo?:string; checked?:string; bindings?:Partial<Record<Kind,string>>; pending?:Operation; failure?:Operation; result?:'confirmed'|'terminal'; offline?:boolean; noHome?:boolean; error?:boolean};
export function snapshot():State {return JSON.parse(tiles?.read()??'{"version":1,"rev":"empty","generation":"none"}');}
const query=`query WidgetData($day:String!,$home:String!,$nutrition:Boolean!){
  hydrationPreference{targetMl}
  hydrationRecords(from:$day,to:$day){id amountMl}
  shoppingLists{id name status items{id foodName quantity unit status revision}}
  kitchenAlerts(householdId:$home){itemId kind name estimated}
  mealPlans(from:$day,to:$day){meals{id recipeId recipeName mealDate mealType servings}}
  dailyNutrition(from:$day,to:$day) @include(if:$nutrition){date calories proteinG fiberG mealCount}
  myProfile @include(if:$nutrition){preferences{hideNutritionNumbers} goal{calorieTarget proteinTargetG fiberTargetG}}
}`;
type Identity={me:{id:string;timezone:string};myHouseholds:{household:{id:string}}[]};
async function context(){
  const auth=getAuth();
  const identity=await auth.getIdentityContext();
  const {me,myHouseholds}=await measure('identity_network',()=>auth.authenticatedGraphql<Identity>('{me{id timezone} myHouseholds{household{id}}}'));
  const saved=await AsyncStorage.getItem(activeHouseholdKey(identity.backendUrl,me.id));
  const home=saved??(myHouseholds.length===1?myHouseholds[0].household.id:null);
  if(!home || me.id!==identity.userId || !myHouseholds.some(h=>h.household.id===home)) return null;
  return {home,owner:identity.backendUrl+'|'+me.id,zone:me.timezone,revision:identity.revision};
}
function current(s:State,revision:number) {
  return getAuth().getIdentityRevision()===revision && snapshot().rev===s.rev;
}
function commit(s:State) {
  return tiles?.save(JSON.stringify(s),s.rev);
}
function reset(reason:'disabled'|'noHome'|'expired'|'unavailable'){
  if(tiles?.reset)tiles.reset(reason);
  else tiles?.clear();
}
export async function configure(options:Options,locale:string) {
  if(!tiles) return;
  const before=snapshot();
  const old=before.options;
  if(tiles.appearance && options.visible && old?.visible && old.amount===options.amount &&
    old.detail===options.detail && old.nutrition===options.nutrition && old.list===options.list &&
    options.appearance){
    tiles.appearance(options.appearance);
    return;
  }
  if(before.pending && options.visible && !(before.options?.detail && !options.detail || before.options?.nutrition && !options.nutrition)) throw Error('pending');
  // Consent withdrawal must also work offline, before any network read.
  if(!options.visible){ reset('disabled'); return; }
  if(before.options && (before.options.detail&&!options.detail || before.options.nutrition&&!options.nutrition)){
    if(!commit({...before,options,cards:undefined,alternate:undefined,at:undefined,pending:undefined,failure:undefined,generation:tiles.generation()})) tiles.clear();
  }
  const s=snapshot();
  const ctx=await context();
  if(!ctx && snapshot().rev===s.rev)reset('noHome');
  if(!ctx || !current(s,ctx.revision)) throw Error('scope');
  const unchanged=s.home===ctx.home && s.owner===ctx.owner;
  const reuse=unchanged && s.options?.list===options.list && s.options?.amount===options.amount;
  if(!commit({...(reuse?s:{}),version:1,generation:tiles.generation(),rev:s.rev,owner:ctx.owner,home:ctx.home,options,locale,
    undo:unchanged?s.undo:undefined,checked:unchanged?s.checked:undefined})) throw Error('stale');
  await refreshWidgets();
}
// Preflight reads only the protected source of the command. Keep the full
// authorized query after the mutation so recovery can publish a coherent snapshot.
type Prior = { hydrationRecords?:Data['hydrationRecords']; shoppingLists?:Data['shoppingLists'] };
function preflight(op:Operation,day:string,home:string) {
  if(op.cmd==='undo')return getAuth().authenticatedGraphql<Prior>(
    'query WidgetRecord($day:String!){hydrationRecords(from:$day,to:$day){id amountMl}}',{day},home);
  return getAuth().authenticatedGraphql<Prior>(
    'query WidgetList{shoppingLists{id status items{id status revision}}}',{},home);
}
async function perform(s:State,op:Operation,data:Prior|undefined,day:string) {
  const auth=getAuth();
  if(op.cmd==='drink' && op.amount===s.options?.amount && [150,250,500].includes(op.amount??0)){
    if(op.day!==day || localDay(s.zone!,new Date(op.time))!==day) return false;
    const result=await auth.authenticatedGraphql<{logHydration:{id:string}}>(
      'mutation WidgetDrink($input:LogHydrationInputType!){logHydration(input:$input){id}}',
      {input:{amountMl:op.amount,drankAt:new Date(op.time).toISOString(),idempotencyKey:op.key}});
    s.undo=result.logHydration.id;
  }else if(op.cmd==='undo' && data?.hydrationRecords && op.day===day && op.id && op.id===s.undo){
    const record=data.hydrationRecords.find(r=>r.id===op.id);
    if(record && record.amountMl!==op.amount) return false;
    if(record) await auth.authenticatedGraphql('mutation WidgetUndo($id:String!){removeHydration(id:$id)}',{id:op.id});
    delete s.undo;
  }else if(op.cmd==='check' && data?.shoppingLists && op.list && op.list===s.options?.list && op.revision && ['PURCHASED','NEEDED'].includes(op.status??'')){
    const row=data.shoppingLists.find(l=>l.id===op.list && l.status==='ACTIVE')?.items.find(i=>i.id===op.id);
    if(!row) return false;
    if(row.status!==op.status){
      if(row.revision!==op.revision || row.status==='SKIPPED') return false;
      await auth.authenticatedGraphql('mutation WidgetShop($input:UpdateShoppingItemInputType!){updateShoppingListItem(input:$input){id status}}',
        {input:{id:op.id,status:op.status,expectedListId:op.list,expectedRevision:op.revision}},s.home);
    }
    s.checked=op.status==='PURCHASED'?op.id:undefined;
  }else return false;
  return true;
}
async function measure<T>(stage:string,run:()=>Promise<T>){
  const start=Date.now();
  try{return await run();}
  finally{tiles?.duration?.(stage,Date.now()-start);}
}
function authorized(s:State,op:Operation){
  // Old v1 pending writes were scoped only by the encrypted snapshot.
  if(op.generation===undefined)return op.type===undefined;
  return op.generation===s.generation && op.owner===s.owner && op.home===s.home &&
    op.type===(op.cmd==='check'?'Shopping':'Water') && !!op.key && !!op.widget;
}
async function update(locale?:string){
  if(!tiles) return;
  const s=snapshot();
  if(!s.options?.visible)return;
  const op=s.pending;
  let sent=false;
  let acknowledged=false;
  try{
    const ctx=await measure('auth',context);
    if(snapshot().rev!==s.rev)return;
    if(!ctx){
      reset('noHome');
      return;
    }
    if(s.owner && (ctx.owner!==s.owner || ctx.home!==s.home) || op && !authorized(s,op)){
      reset('disabled');
      return;
    }
    if(!current(s,ctx.revision))return;
    delete s.noHome;
    s.locale=locale==='ar'||locale==='en'?locale:s.locale==='ar'?'ar':'en';
    s.owner=ctx.owner; s.home=ctx.home; s.zone=ctx.zone;
    if(!s.options?.visible){commit(s);return;}
    const day=localDay(ctx.zone,new Date());
    const variables={day,home:ctx.home,nutrition:s.options.nutrition};
    const load=()=>getAuth().authenticatedGraphql<Data>(query,variables,ctx.home);
    delete s.failure;
    if(op){
      // A drink needs only identity, day and dose. Undo and shopping must
      // revalidate the confirmed record/list locally before submitting.
      const prior=op.cmd==='drink'?undefined:await measure('preflight',()=>preflight(op,day,ctx.home));
      if(!current(s,ctx.revision))return;
      sent=true;
      acknowledged=await measure('mutation',()=>perform(s,op,prior,day));
      if(!current(s,ctx.revision))return;
      if(!acknowledged)s.failure={...op,phase:'terminal'};
      else DeviceEventEmitter.emit('remi-widget-change');
    }
    const data=await measure('refresh',load);
    if(!current(s,ctx.revision))return;
    const lists=data.shoppingLists.filter(l=>l.status==='ACTIVE');
    if(!s.options.list && lists.length===1)s.options.list=lists[0].id;
    const projectionStart=Date.now();
    s.cards=buildCards(data,s.options,day,s.locale,s.undo,s.checked);
    // Only localized, consent-filtered projections are cached, never the raw response.
    s.alternate=buildCards(data,s.options,day,s.locale==='ar'?'en':'ar',s.undo,s.checked);
    tiles.duration?.('projection',Date.now()-projectionStart);
    s.at=Date.now();s.day=day;
    delete s.pending;delete s.error;delete s.offline;
    if(op)s.result=acknowledged?'confirmed':'terminal';
    commit(s);
  }catch(e){
    if(snapshot().rev!==s.rev)return;
    const problem=e instanceof BackendError?e:undefined;
    const codes=problem?.codes??[];
    if((e as {code?:string})?.code==='NO_SESSION' || problem?.status===401 || problem?.status===403 ||
      codes.some(k=>/UNAUTH|FORBIDDEN|MEMBERSHIP|ACCESS_DENIED|SESSION|HOUSEHOLD_NOT_FOUND/.test(k))){
      reset(problem?.status===403 || codes.some(k=>/FORBIDDEN|MEMBERSHIP|ACCESS_DENIED|HOUSEHOLD_NOT_FOUND/.test(k))?'noHome':'expired');
      return;
    }
    const offline=connectivity.isOffline();
    if(op){
      const refused=!acknowledged && codes.length>0 && !codes.some(k=>/INTERNAL|UNAVAILABLE|TIMEOUT|THROTTLE/.test(k));
      if(refused || s.failure){
        s.failure={...op,phase:'terminal'};
        s.result='terminal';
        delete s.pending;
      }else{
        op.phase=sent?'ambiguous':offline?'waiting':'retryable';
      }
    }
    // Transient failures never advance the validity deadline or erase confirmed data.
    s.offline=offline;
    s.error=true;
    commit(s);
  }
}
let active:Promise<void>|undefined;
let requested=false;
let language:string|undefined;
export function widgetStarted(dispatched:number){
  tiles?.duration?.('js_start',Date.now()-dispatched);
}
export function refreshWidgets(locale?:string){
  if(locale==='ar'||locale==='en')language=locale;
  requested=true;
  if(!active)active=(async()=>{
    try{
      while(requested){
        requested=false;
        const selected=language;
        language=undefined;
        await update(selected);
      }
    }finally{active=undefined;}
  })().catch(()=>undefined);
  return active;
}
export async function openWidget(r:string,w:number,i:number){
  const kind=tiles?.kind(w);
  if(kind==='ActivityTile')return r==='activity' && i===-1?'/activity' as const:undefined;
  const s=snapshot();
  if(kind && r && s.bindings?.[kind]===r && i===-1 && (s.noHome || s.access==='noHome'))
    return {pathname:'/feature',params:{feature:'household'}} as const;
  if(!kind || !r || s.bindings?.[kind]!==r || !s.options?.visible || !s.cards || !s.at || Date.now()-s.at>3600000) return;
  const valid=(revision:number)=>{const now=snapshot();return now.generation===s.generation && now.bindings?.[kind]===r && getAuth().getIdentityRevision()===revision;};
  const ctx=await context();
  if(!ctx || s.owner!==ctx.owner || s.home!==ctx.home || !valid(ctx.revision)) return;
  const day=localDay(ctx.zone,new Date());
  if(day!==s.day) return;
  // The dashboard has no row identity to resolve. After the live membership
  // and binding checks it can load its own data, independently of the other cards.
  if(kind==='Nutrition' && i===-1) return s.options.nutrition?'/nutrition' as const:undefined;
  const fresh=await getAuth().authenticatedGraphql<Data>(query,{home:ctx.home,day,nutrition:s.options.nutrition},ctx.home);
  if(!valid(ctx.revision)) return;
  const row=s.cards[kind].rows[i];
  if(i!==-1 && (!row || row.cmd)) return;
  if(row?.route==='settings') return;
  if(kind==='Shopping'){
    const list=fresh.shoppingLists.find(l=>l.id===s.options?.list && l.status==='ACTIVE');
    if(!list && s.options.list) return;
    return {pathname:'/feature',params:{feature:'shopping',focusList:list?.id,add:row?.route==='addItem'?'1':undefined}} as const;
  }
  if(kind==='Water') return '/hydration' as const;
  if(kind==='Nutrition') return s.options.nutrition?'/nutrition' as const:undefined;
  if(kind==='Meals'){
    if(row?.id && !fresh.mealPlans.some(p=>p.meals.some(m=>m.id===row.id && m.mealDate===day))) return;
    return {pathname:'/plan',params:{date:day,focusMeal:row?.id}} as const;
  }
  if(row?.route==='add') return '/add' as const;
  if(row?.id && fresh.kitchenAlerts.some(a=>a.itemId===row.id)) return {pathname:'/food/[id]',params:{id:row.id}} as const;
  return '/kitchen' as const;
}
