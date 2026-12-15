import { useEffect, useState } from 'react';
import { AppState, Pressable } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '@/providers/language-provider';
import { useAuth } from '@/providers/auth-provider';
import { AppText } from '@/components/ui/core';
import { Icon } from '@/components/ui/icon';
import { getAuth } from '@/services/auth';
import { kitchenRequest } from '@/services/kitchen-api';
import { resolveActiveHousehold, getActiveHouseholdRevision } from '@/services/active-household-service';
import { connectivity } from '@/services/connectivity';
import { createChannels, enablePush, notificationsModule, rotatedToken } from '@/services/push-registration';
import { inbox, noticeFields, notificationId, target, type Notice } from '@/services/notification-target';

const changes=new Set<()=>void>();
export function subscribeInbox(fn:()=>void){ changes.add(fn); return ()=>{changes.delete(fn);}; }
let update=()=>{};
export function refreshBadge(){ update(); }
const counts=new Set<(value:number)=>void>();
let last:{revision:number;count:number}|undefined;
export async function markOne(id:string) {
  await kitchenRequest('mutation Seen($id:String!){markNotificationRead(id:$id){id readAt}}',{id},false);
  refreshBadge();
}
export async function openNotice(id:string) {
  const auth=getAuth(), revision=auth.getIdentityRevision();
  const {notificationById:n}=await kitchenRequest<{notificationById:Notice|null}>(
    `query OpenNotice($id:String!){notificationById(id:$id){${noticeFields}}}`,{id},false);
  if(!n) throw new Error('Notification unavailable');
  const home=await resolveActiveHousehold(auth,AsyncStorage);
  const selection=getActiveHouseholdRevision(auth);
  if(revision!==auth.getIdentityRevision() || home.id!==n.householdId) throw new Error('Check your active kitchen');
  await markOne(id);
  if(revision===auth.getIdentityRevision() && selection===getActiveHouseholdRevision(auth)) router.push(target(n));
}

export function useNotifications() {
  const {user,ready}=useAuth(), {language,ready:languageReady}=useLanguage();
  const owner=user?.id;
  useEffect(()=>{
    if(!ready || !languageReady || !owner) return;
    const revision=getAuth().getIdentityRevision();
    let alive=true, languageSent=false, serial=0, seen='', previous=-1;
    const current=()=>alive && getAuth().getIdentityRevision()===revision;
    const cleanups:(()=>void)[]=[];
    const sync=async(force=false)=>{
      if(!current() || AppState.currentState==='background') return;
      const ticket=++serial;
      try{
        if(!languageSent) {
          try {
            await kitchenRequest('mutation NotifyLanguage($language:String!){setNotificationLanguage(language:$language)}',{language},false);
            languageSent=true;
          } catch { /* Retry on the next successful connection. */ }
          if(!current() || serial!==ticket) return;
        }
        const {notificationBadge:{unreadCount:count}}=await kitchenRequest<{notificationBadge:{unreadCount:number}}>('{ notificationBadge { unreadCount } }',{},false);
        if(!current() || serial!==ticket) return;
        last={revision,count};
        counts.forEach(fn=>fn(count));
        if(force || previous!==count) changes.forEach(fn=>fn());
        previous=count;
        const api=await notificationsModule();
        if(current() && serial===ticket) await api?.setBadgeCountAsync(count);
      }catch { /* Preserve the last confirmed value until reconnect. */ }
    };
    update=()=>{void sync(true);};
    void sync();
    const timer=setInterval(()=>void sync(true),30000);
    const foreground=AppState.addEventListener('change',state=>{
      if(state==='active' && current()){void sync(true); void enablePush(false);}
    });
    const reconnect=connectivity.subscribe(()=>{if(!connectivity.isOffline() && current()){void sync(true); void enablePush(false);}});
    void notificationsModule().then(api=>{
      if(!api || !current()) return;
      void createChannels(api,language).catch(()=>{});
      const handle=(event:import('expo-notifications').NotificationResponse)=>{
        if(!current() || event.actionIdentifier!==api.DEFAULT_ACTION_IDENTIFIER) return;
        const request=event.notification.request;
        const trigger=request.trigger as {remoteMessage?:{data?:unknown}}|null;
        const id=notificationId(request.content.data)??notificationId(trigger?.remoteMessage?.data);
        api.clearLastNotificationResponse();
        if(!id || seen===request.identifier) return;
        seen=request.identifier;
        void openNotice(id).catch(()=>{if(current()) router.push(inbox);});
      };
      const taps=api.addNotificationResponseReceivedListener(handle);
      const received=api.addNotificationReceivedListener(()=>void sync(true));
      const tokens=api.addPushTokenListener(token=>{if(current()) void rotatedToken(token.data).catch(()=>{});});
      cleanups.push(()=>taps.remove(),()=>received.remove(),()=>tokens.remove());
      const cold=api.getLastNotificationResponse();
      if(cold) handle(cold);
    }).catch(()=>{});
    return ()=>{alive=false;last=undefined;update=()=>{};clearInterval(timer);foreground.remove();reconnect();cleanups.forEach(stop=>stop());};
  },[owner,ready,language,languageReady]);
}
export function NotificationBell({color}:{color:string}){
  const {language}=useLanguage(), {user}=useAuth();
  const revision=getAuth().getIdentityRevision();
  const [snapshot,set]=useState(last);
  useEffect(()=>{
    const receive=(count:number)=>set({revision,count});
    counts.add(receive);
    return ()=>{counts.delete(receive);};
  },[revision]);
  const count=snapshot?.revision===revision?snapshot.count:undefined;
  if(!user) return null;
  const label=language==='ar'?'الإشعارات، غير المقروءة':'Notifications, unread';
  return <Pressable accessibilityRole="button" accessibilityLabel={label+' '+(count?.toLocaleString(language)??'')}
    style={{minHeight:48,minWidth:48,alignItems:'center',justifyContent:'center'}} onPress={()=>router.push(inbox)}>
    <Icon name="bell" color={color} size={24}/>
    {!!count && <AppText variant="caption" style={{color}}>{count.toLocaleString(language)}</AppText>}
  </Pressable>;
}
