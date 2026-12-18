import {AppState,NativeModules,Platform} from 'react-native';
import {createContext,useContext,useEffect,useRef,useState,type PropsWithChildren} from 'react';
import * as SecureStore from 'expo-secure-store';
import {useAuth} from '@/providers/auth-provider';
import {parseNumber,type Result} from '@/domain/activity';

const bridge=Platform.OS==='android'?NativeModules.RemiHealth:null;
type Preferences={linked:boolean;background?:boolean;visible:boolean;fields:string[]};
const defaults:Preferences={linked:false,visible:false,fields:['','','','']};
const context=createContext<ReturnType<typeof useReader>|null>(null);
export function useActivity(){
  const state=useContext(context);
  if(!state)throw Error('Missing Activity provider');
  return state;
}
function useReader(id:string){
  const [settings,set]=useState(defaults);
  const [data,show]=useState<Result>();
  const [busy,working]=useState(false);
  const [error,fail]=useState(false);
  const seq=useRef(0);
  const prefs=useRef(defaults);
  const key='remi.activity.'+id;
  const range=useRef(1);
  const alive=useRef(true);
  async function refresh(days=range.current){
    if(!id || !alive.current)return;
    const ticket=++seq.current;
    range.current=days;
    const s=prefs.current;
    working(true);fail(false);
    try{
      const result:Result=bridge?JSON.parse(await bridge.query(id,s.linked,s.visible,!!s.background,parseNumber(s.fields[3])??0,days)):
        {supported:false,nativeSteps:false,allowed:[]};
      if(alive.current && ticket===seq.current)show(result);
    }catch{if(ticket===seq.current){fail(true);show(undefined)}}
    finally{if(ticket===seq.current)working(false)}
  }
  async function change(patch:Partial<Preferences>){
    if(!bridge || !alive.current)return;
    const next={...prefs.current,...patch};
    if(!next.linked || !next.visible)next.background=false;
    if(!next.linked || !next.visible)bridge.clearHealth();
    if(!next.linked)show(undefined);
    try{
      SecureStore.setItem(key,JSON.stringify(next));
      prefs.current=next;set(next);
      await refresh();
    }catch{fail(true)}
  }
  useEffect(()=>{
    alive.current=true;
    if(!id || !bridge){if(id)void refresh();return}
    try{
      const saved=SecureStore.getItem(key);
      if(saved){prefs.current=JSON.parse(saved);set(prefs.current)}
    }catch{fail(true)}
    void refresh();
    const listener=AppState.addEventListener('change',state=>{
      if(state==='active')void refresh();
      else {seq.current++;show(undefined)}
    });
    return ()=>{
      alive.current=false;
      listener.remove();
      bridge.clearHealth();
      try{SecureStore.setItem(key,JSON.stringify({...prefs.current,visible:false,linked:false,background:false}))}catch{/* Native snapshot is already cleared. */}
    };
    // The provider is keyed by account. Reads always consult current settings.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[id]);
  useEffect(()=>{
    if(!data?.rows?.length)return;
    const now=new Date();
    const timer=setTimeout(()=>{show(undefined);if(AppState.currentState==='active')void refresh()},
      new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime()-now.getTime()+1000);
    return ()=>clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[data]);
  return {settings,data,busy,error,change,refresh,toggleBackground:async(enabled:boolean)=>{
    if(!enabled || await bridge?.request(true))await change({background:enabled});
  },manage:()=>bridge?.settings(),connect:async()=>{
    if(await bridge?.request(false) && alive.current)await change({linked:true});
    else fail(true);
  }};
}
function Bound({id,children}:PropsWithChildren<{id:string}>){
  const reader=useReader(id);
  return <context.Provider value={reader}>{children}</context.Provider>;
}
export function ActivityProvider({children}:PropsWithChildren){
  const id=useAuth().user?.id??'';
  return <Bound key={id} id={id}>{children}</Bound>;
}
