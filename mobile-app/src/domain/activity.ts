export type Metric = 'v0'|'v1'|'v2';
export type Day = {date:string;time:number;zone:string;sources0?:string[];sources1?:string[];sources2?:string[]} & Partial<Record<Metric,number>> & Partial<Record<'error0'|'error1'|'error2',boolean>>;
export type Result = {supported:boolean;backgroundSupported:boolean;background:boolean;nativeSteps:boolean;allowed:boolean[];rows?:Day[]};
export const metrics = ['v0','v1','v2'] as const;
export function parseNumber(input:string){
  const value=input.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[٫,]/,'.');
  const n=Number(value);
  return /^\d+(\.\d+)?$/.test(value) && n>0 && n<=1e7?n:undefined;
}
export function value(day:Day|undefined,key:Metric,stride?:number){
  const measured=day?.[key];
  if(measured!=null && Number.isFinite(measured) && measured>=0)return {n:measured,estimated:false};
  if(key==='v1' && !day?.error1 && stride && stride>0 && day?.v0!=null)
    return {n:day.v0*stride/100000,estimated:true};
  return undefined;
}
export function summary(days:Day[],key:Metric,stride?:number){
  const present=days.map(x=>value(x,key,stride)).filter(v=>v!==undefined);
  const total=present.reduce((s,v)=>s+v.n,0);
  return {count:present.length,estimated:present.some(v=>v.estimated),mean:present.length?total/present.length:undefined,max:Math.max(1,...present.map(v=>v.n))};
}
