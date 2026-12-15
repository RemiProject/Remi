import { NativeModules, Platform } from 'react-native';
import type { Kind } from '../domain/widget-cards';

type Bridge = {duration?(stage:string,ms:number):void;pin(kind:string):boolean;read():string; save(state:string,expected:string):boolean; clear():boolean; generation():string; kind(id:number):Kind|null};
export const tiles:Bridge|undefined=Platform.OS==='android'?NativeModules.RemiTiles:undefined;
export function invalidateTiles(){ tiles?.clear(); }
let timeout:ReturnType<typeof setTimeout>|undefined;
export function notifyTiles(){
  if(!tiles) return;
  clearTimeout(timeout);
  timeout=setTimeout(()=>{void import('./android-widgets').then(m=>m.refreshWidgets()).catch(()=>undefined);},800);
}
