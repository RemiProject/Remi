import { foodName } from '../i18n/catalog-food-names';
import { recipeName } from '../i18n/recipe-names';
import { ringsFor } from './nutrition-rings';
import type { DayTotals, Goal } from './nutrition-dashboard';

export type Options = { appearance?:'system'|'light'|'dark'; visible:boolean; detail:boolean; nutrition:boolean; amount:number; list?:string };
export type Entry = { id:string; status:string; revision:string; foodName:string; unit:string; quantity:string };
export type List = {id:string; name:string; status:string; items:Entry[]};
export type Data = {
  hydrationRecords:{id:string;amountMl:number}[];
  hydrationPreference:{targetMl:number|null};
  shoppingLists: List[];
  kitchenAlerts:{itemId:string;kind:string;estimated:boolean|null;name:string}[];
  mealPlans:{meals:{id:string;recipeId:string;recipeName:string;servings:string;mealType:string;mealDate:string}[]}[];
  dailyNutrition?:DayTotals[];
  myProfile?:{goal:Goal|null;preferences?:{hideNutritionNumbers:boolean}|null};
};
export type Row = {label:string; food?:string; qty?:string; period?:string; recipe?:string; title?:string; summary?:string; group?:string; count?:number; cmd?:'drink'|'check'|'undo'; route?:string; id?:string; revision?:string; status?:string; amount?:number; list?:string};
export type Card = {value:string; total?:number; goal?:number|null; metrics?:string[]; detail?:string; rings?:number[]; rows:Row[]};
export type Kind = 'Water'|'Shopping'|'Kitchen'|'Meals'|'Nutrition';
export type Cards = Record<Kind,Card>;
export const defaults:Options={visible:false,detail:false,nutrition:false,amount:250};
export function localDay(zone:string,date:Date) {
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value).join('-');
}
export function buildCards(d:Data,o:Options,day:string,locale:string,undo?:string,checked?:string):Cards {
  const ar=locale==='ar', t=(en:string,arabic:string)=>ar?arabic:en;
  const n=(x:number)=>x.toLocaleString(ar?'ar-EG':'en',{maximumFractionDigits:3});
  const food=(name:string)=>foodName(name,ar?'ar':'en');
  const ml=t('ml','مل');
  const total=d.hydrationRecords.reduce((v,r)=>v+r.amountMl,0);
  const goal=d.hydrationPreference.targetMl;
  const water:Card={total,goal,
    value:n(total)+(goal?' / '+n(goal):'')+' '+ml,
    detail:goal?(total>=goal?t('Goal reached','اكتمل الهدف'):n(goal-total)+' '+ml+t(' left',' متبقية')):t('Tap to set a goal','اضغط لتحديد هدف'),
    rings:goal?[total/goal]:undefined,
    rows:[{cmd:'drink',label:'+'+n(o.amount)+' '+ml,amount:o.amount}]
  };
  const last=d.hydrationRecords.find(r=>r.id===undo);
  if(last) water.rows.push({cmd:'undo',label:t('Undo ','تراجع ')+n(last.amountMl)+' '+ml,id:last.id,amount:last.amountMl});
  const lists=d.shoppingLists.filter(l=>l.status==='ACTIVE');
  const list=o.list?lists.find(l=>l.id===o.list):undefined;
  const needed=list?.items.filter(i=>i.status==='NEEDED')??[];
  const shopping:Card=list?{total:needed.length,value:n(needed.length)+t(' left to buy',' متبقٍ'),detail:o.detail?list.name:undefined,rows:[]}:
    {value:lists.length?t('Choose a list','اختر قائمة'):t('No active list','لا توجد قائمة'),rows:[]};
  if(list && o.detail) {
    const done=list.items.find(i=>i.id===checked && i.status==='PURCHASED')??list.items.find(i=>i.status==='PURCHASED');
    const units:Record<string,string>={GRAM:t('g','جم'),KILOGRAM:t('kg','كجم'),MILLILITER:ml,LITER:t('L','لتر'),PIECE:t('pcs','قطعة')};
    const rows=[...needed];
    if(done) rows.splice(checked===done.id?0:1,0,done);
    for(const i of rows.slice(0,5)) {
      const check=i.status==='NEEDED';
      const amount=i.quantity && units[i.unit]?' · '+n(Number(i.quantity))+' '+(i.unit==='PIECE' && ar && Number(i.quantity)>=3 && Number(i.quantity)<=10?'قطع':i.unit==='PIECE' && !ar && Number(i.quantity)===1?'pc':units[i.unit]):'';
      shopping.rows.push({food:food(i.foodName),qty:amount.slice(3),label:(check?'☐ ':t('Undo · ','تراجع · '))+food(i.foodName)+amount,cmd:'check',id:i.id,list:list.id,revision:i.revision,status:check?'PURCHASED':'NEEDED'});
    }
  }
  if(list) shopping.rows.splice(1,0,{label:t('+ Add item','+ إضافة صنف'),route:'addItem',list:list.id});
  else shopping.rows.push({label:lists.length?t('Choose list','اختيار القائمة'):t('Open shopping','التسوق'),route:lists.length?'settings':'shopping'});
  const batches=new Set(d.kitchenAlerts.map(a=>a.itemId));
  const kitchen:Card={value:batches.size?n(batches.size)+t(' to review',' للمراجعة'):t('No current alerts','لا تنبيهات حالية'),rows:[]};
  for(const low of [false,true]) {
    const group=d.kitchenAlerts.filter(a=>(a.kind==='LOW_STOCK')===low);
    const first=group[0];
    const count=new Set(group.map(a=>a.itemId)).size;
    const label=low?t('low stock','مخزون منخفض'):t('expiry alerts','تنبيهات صلاحية');
    const status=first?.kind==='EXPIRY_REVIEW'?t('Review','راجع'):t('Due soon','قريبًا');
    const source=first?.estimated?t('Estimated','تقديري'):t('Recorded','مسجّل');
    const summary=first?[low?'':status+' · '+source,o.detail?food(first.name):''].filter(Boolean).join(' · '):'';
    const wording=!low && count===1?t('expiry alert','تنبيه صلاحية'):label;
    kitchen.rows.push({id:first?.itemId,route:first?'food':'kitchen',count,food:o.detail && first?food(first.name):undefined,label:n(count)+' '+wording,summary});
  }
  kitchen.rows.push({route:'add',label:t('+ Add food','+ إضافة طعام')});
  const periods:Record<string,string>={BREAKFAST:t('Breakfast','الفطور'),LUNCH:t('Lunch','الغداء'),DINNER:t('Dinner','العشاء'),SNACK:t('Snack','وجبة خفيفة'),OTHER:t('Other','أخرى')};
  const meals=d.mealPlans.flatMap(p=>p.meals).filter(m=>m.mealDate===day).sort((a,b)=>Object.keys(periods).indexOf(a.mealType)-Object.keys(periods).indexOf(b.mealType));
  const planner:Card={value:meals.length?n(meals.length)+t(' planned today',' مخططة اليوم'):t('No meals planned','لا وجبات مخططة'),rows:meals.slice(0,5).map(m=>({
    route:'meal',id:m.id,period:m.mealType,title:o.detail?recipeName(m.recipeName,ar?'ar':'en'):undefined,recipe:o.detail?m.recipeName:undefined,summary:o.detail?m.recipeName+' × '+n(Number(m.servings)):undefined,label:periods[m.mealType]+(o.detail?' · '+recipeName(m.recipeName,ar?'ar':'en')+' × '+n(Number(m.servings)):'')
  }))};
  if(!meals.length) planner.rows.push({route:'plan',label:t('Plan today','خطة اليوم')});
  const nutrition:Card={value:t('No meals logged','لم تُسجّل وجبات'),rows:[{label:t('Nutrition','التغذية'),route:'nutrition'}]};
  const entry=d.dailyNutrition?.find(v=>v.date===day);
  if(d.myProfile?.preferences?.hideNutritionNumbers) nutrition.value=t('Numbers hidden','الأرقام مخفية');
  else if(o.nutrition && entry?.mealCount) {
    const target=d.myProfile?.goal??{calorieTarget:null,proteinTargetG:null};
    const amounts=[entry.calories,entry.proteinG,entry.fiberG].map(value=>
      value==null || String(value).trim()==='' || Number(value)<0 ? NaN : Number(value));
    const goals=[target.calorieTarget,target.proteinTargetG,target.fiberTargetG];
    const rings=ringsFor({...entry,calories:amounts[0],proteinG:amounts[1],fiberG:amounts[2]},target);
    const metric=(i:number)=>Number.isFinite(amounts[i])?n(Math.round(amounts[i]*10)/10)+(goals[i]?'/'+n(goals[i]!):''):'—';
    nutrition.metrics=[metric(0),metric(1),metric(2)];
    nutrition.rings=rings.map((r,i)=>goals[i] && goals[i]!>0 && Number.isFinite(amounts[i])?r.progress:-1);
    if(nutrition.rings.every(x=>x<0)) delete nutrition.rings;
    nutrition.value=metric(0)+t(' kcal',' سعرة');
    nutrition.detail=t('Protein ','بروتين ')+metric(1)+t('g · Fibre ','جم · ألياف ')+metric(2)+t('g','جم');
    nutrition.rows[0].label=t('Logged totals','الإجمالي المسجل');
  }
  return {Water:water,Shopping:shopping,Kitchen:kitchen,Meals:planner,Nutrition:nutrition};
}
