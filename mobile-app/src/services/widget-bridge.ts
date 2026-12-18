import { NativeModules, Platform } from 'react-native';
import type { Kind } from '../domain/widget-cards';

export type WidgetAccess='signedOut'|'disabled'|'expired'|'noHome'|'unavailable';
type Bridge = {
  present?(language:string,appTheme:string,signedIn:boolean):void;
  appearance?(value:string):void;
  reset?(reason:WidgetAccess):boolean;
  duration?(stage:string,ms:number):void;pin(kind:string):boolean;read():string; save(state:string,expected:string):boolean; clear():boolean; generation():string; kind(id:number):Kind|'ActivityTile'|null};
export const tiles:Bridge|undefined=Platform.OS==='android'?NativeModules.RemiTiles:undefined;
export function invalidateTiles(reason:WidgetAccess='signedOut'){
  if(tiles?.reset) tiles.reset(reason);
  else tiles?.clear();
}
let timeout:ReturnType<typeof setTimeout>|undefined;
export function notifyTiles(){
  if(!tiles) return;
  clearTimeout(timeout);
  timeout=setTimeout(()=>{void import('./android-widgets').then(m=>m.refreshWidgets()).catch(()=>undefined);},800);
}
