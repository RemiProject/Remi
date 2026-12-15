import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, RefreshControl, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { enablePush, type PushState } from '@/services/push-registration';
import { useLanguage } from '@/providers/language-provider';
import { markOne, openNotice, refreshBadge, subscribeInbox } from '@/providers/notification-sync';
import { AppText, Button, Card, Chip, EmptyState, SectionHeader, uiStyles } from '@/components/ui/core';
import { Icon, type IconName } from '@/components/ui/icon';
import { kitchenRequest, type Preference } from '@/services/kitchen-api';
import { noticeFields, type Notice } from '@/services/notification-target';
import { ConnectedScreen, DataNotice, Feedback, useAction, useCopy, useKitchenData, useKitchenIdentity } from './connected-ui';
import { ScheduleEditor, settingsFields, type Settings } from './reminder-settings';

const labels:Record<string,[IconName,string,string]>={
 EXPIRY_SOON:['clock','Review an upcoming date','راجع تاريخًا قريبًا'],
 EXPIRY_REVIEW:['clock','Review a date that passed','راجع تاريخًا مضى'],
 LOW_STOCK:['kitchen','Stock at or below your limit','المخزون عند الحد الذي حددته أو أقل'],
 PURCHASE_RECEIVED:['shopping','Purchases added to the kitchen','أُضيفت مشتريات للمطبخ'],
 MEMBER_CHANGED:['kitchen','Kitchen membership changed','تغيّر أعضاء المطبخ'],
 HOUSEHOLD_INVITE:['kitchen','Kitchen invitation · check your email','دعوة لمطبخ · راجع بريدك'],
 ACCOUNT_SECURITY:['lock','Your password changed','تم تغيير كلمة المرور'],
 RECOMMENDATION_READY:['recipe','Kitchen suggestion','اقتراح للمطبخ'],
 SAFETY_REVIEW:['shield','Review a kitchen item','راجع صنفًا في المطبخ'],
 MEAL_REMINDER:['calendar','A meal is planned','لديك وجبة مخططة'],
 HYDRATION_REMINDER:['clock','Water reminder','تذكير بالمياه'],
 SHOPPING_REMINDER:['shopping','Items on your shopping list','أصناف في قائمة التسوق'],
};
export function ConnectedNotificationsScreen(){
  return <Inbox key={useKitchenIdentity()}/>;
}
type Page={nodes:Notice[];pageInfo:{hasNextPage:boolean;endCursor:string|null}};
function Inbox(){
 const copy=useCopy(), {language}=useLanguage();
 const [settings,show]=useState(false), pages=useRef(1);
 const [push,setPush]=useState<PushState|null>(null);
 const [routeError,failed]=useState(false);
 const state=useKitchenData(async()=>{
   const base=await kitchenRequest<{detailedNotificationPreviews:boolean;notificationBadge:{unreadCount:number};notificationPreferences:Preference[];reminderSettings:Settings}>(
    `{detailedNotificationPreviews notificationBadge{unreadCount} notificationPreferences{type channel isEnabled quietHoursStart quietHoursEnd} reminderSettings{${settingsFields}}}`,{},false);
   const nodes:Notice[]=[];
   let after:string|null=null, more=false;
   for(let i=0;i<pages.current;i++){
    const result:{notifications:Page}=await kitchenRequest(`query Updates($after:String){notifications(first:15,after:$after){nodes{${noticeFields}} pageInfo{endCursor hasNextPage}}}`,{after},false);
    const page:Page=result.notifications;
    nodes.push(...page.nodes);
    more=page.pageInfo.hasNextPage;
    if(!more) break;
    const next=page.pageInfo.endCursor;
    if(!next || after===next) throw new Error('Invalid notification page');
    after=next;
   }
   return {...base,nodes,more};
 });
 const {reload,data}=state,action=useAction(reload);
 useFocusEffect(useCallback(()=>subscribeInbox(()=>{void reload();}),[reload]));
 useEffect(()=>{
   let live=true;
   const check=()=>void enablePush(false).then(value=>{if(live)setPush(value);});
   check();
   const sub=AppState.addEventListener('change',status=>{if(status==='active')check();});
   return ()=>{live=false;sub.remove();};
 },[]);
 const label=(type:string)=>labels[type]?.[language==='ar'?2:1]??copy('Update','تحديث');
 const toggle=(p:Preference)=>action.run(()=>kitchenRequest(
  'mutation Preference($type:NotificationType!,$channel:NotificationChannel!,$isEnabled:Boolean!,$start:String,$end:String){updateNotificationPreference(type:$type,channel:$channel,isEnabled:$isEnabled,quietHoursStart:$start,quietHoursEnd:$end){type isEnabled}}',
  {type:p.type,channel:p.channel,isEnabled:!p.isEnabled,start:p.quietHoursStart?.slice(0,5),end:p.quietHoursEnd?.slice(0,5)},false));
 return <ConnectedScreen title={copy('Notifications','الإشعارات')} refreshControl={<RefreshControl refreshing={state.loading && !data} onRefresh={()=>{refreshBadge();void reload();}}/>}>
  <Button variant="secondary" label={settings?copy('Back to inbox','العودة للإشعارات'):copy('Notification settings','إعدادات الإشعارات')} onPress={()=>show(!settings)}/>
  <DataNotice {...state}/><Feedback message={action.message}/>
  {routeError && <AppText accessibilityRole="alert">{copy('Check your connection and active kitchen. This update may have expired.','تحقق من الاتصال والمطبخ الحالي. قد يكون التحديث انتهى.')}</AppText>}
  {!!data && !settings && <>
   <SectionHeader title={copy('Unread','غير مقروءة')+' · '+data.notificationBadge.unreadCount.toLocaleString(language)}/>
   {!!data.notificationBadge.unreadCount && <Button variant="text" disabled={action.busy} label={copy('Mark all as read','تحديد الكل كمقروء')} onPress={()=>void action.run(async()=>{await kitchenRequest('mutation {markAllNotificationsRead}',{},false);refreshBadge();})}/>}
   {!data.nodes.length && <EmptyState title={copy('All caught up','لا توجد إشعارات جديدة')} description={copy('Updates will appear here.','ستظهر التحديثات هنا.')}/>}
   {data.nodes.map(n=><Card key={n.id}>
    <View style={uiStyles.row}><Icon name={labels[n.type]?.[0]??'bell'}/><AppText variant="heading" style={{flex:1}}>{n.title}</AppText></View>
    <AppText>{n.body}</AppText>
    <AppText muted variant="caption">{n.readAt?copy('Read','مقروء'):copy('● Unread','● غير مقروء')} · {new Date(n.createdAt).toLocaleString(language,{timeZone:data.reminderSettings.zone})}</AppText>
    <View style={uiStyles.wrap}>
    <Button label={n.type==='MEAL_REMINDER'?copy('Review planned meal','مراجعة الوجبة المخططة'):copy('Review','مراجعة')} variant="secondary" disabled={action.busy} onPress={()=>void action.run(async()=>{failed(false);try{await openNotice(n.id);}catch(e){failed(true);throw e;}})}/>
    {!n.readAt && <Button variant="text" label={copy('Mark read','تحديد كمقروء')} disabled={action.busy} onPress={()=>void action.run(()=>markOne(n.id))}/>}</View>
   </Card>)}
   {data.more && <Button variant="secondary" disabled={state.loading} label={copy('Show more','عرض المزيد')} onPress={()=>{pages.current++;void reload();}}/>}
  </>}
  {settings && <>
   <Card><AppText variant="heading">{copy('On this phone','على هذا الهاتف')}</AppText>
   <AppText>{push==='on'?copy('Device registered','تم تسجيل الجهاز'):push==='blocked'?copy('Permission blocked','الإذن محظور'):push==='unavailable'?copy('Push unavailable. Check system settings or provider setup.','الإرسال غير متاح. راجع إعدادات النظام أو مزود الإشعارات.'):copy('Allow system notifications to see updates outside Remi.','اسمح بإشعارات النظام لتصلك التحديثات خارج ريمي.')}</AppText>
   {push==='off' && <Button label={copy('Allow notifications','السماح بالإشعارات')} onPress={()=>void enablePush(true).then(setPush)}/>}
   <Button variant="secondary" label={copy('Open Settings','فتح الإعدادات')} onPress={()=>void Linking.openSettings()}/></Card>
   {data && <Card>
    <AppText variant="heading">{copy('Notification previews','معاينات الإشعارات')}</AppText>
    <AppText>{data.detailedNotificationPreviews
      ?copy('Detailed previews · Includes available food names, amounts and meal details.','معاينات مفصّلة · قد تظهر أسماء الأطعمة والكميات وتفاصيل الوجبات.')
      :copy('Private previews · Shows the reason for each alert without item or meal details.','معاينات خاصة · يظهر سبب الإشعار دون تفاصيل الأصناف أو الوجبات.')}</AppText>
    <AppText muted>{copy('Applies to all your devices. The push provider processes alert text. Details may appear in notifications and on the lock screen. Changes apply to future alerts.',
      'يسري الاختيار على جميع أجهزتك. يعالج مزوّد الإشعارات نص الرسالة، وقد تظهر التفاصيل في لوحة الإشعارات وعلى شاشة القفل. ينطبق التغيير على الإشعارات القادمة.')}</AppText>
    <Button variant="secondary" disabled={action.busy || state.loading}
      label={data.detailedNotificationPreviews?copy('Use private previews','استخدام المعاينات الخاصة'):copy('Enable detailed previews','تفعيل المعاينات المفصّلة')}
      onPress={()=>void action.run(()=>kitchenRequest('mutation Previews($enabled:Boolean!){setDetailedNotificationPreviews(enabled:$enabled)}',{enabled:!data.detailedNotificationPreviews},false))}/>
   </Card>}
   {data && <ScheduleEditor initial={data.reminderSettings} reload={reload}/>}
   <SectionHeader title={copy('Delivery by category','التوصيل حسب الفئة')}/>
   <AppText muted>{copy('Push needs device permission. Email needs a verified address and a configured sender.','إشعارات الهاتف تحتاج إذنًا. البريد يحتاج عنوانًا موثّقًا وإعداد خدمة الإرسال.')}</AppText>
   {data && Object.keys(labels).map(type=><Card key={type}><AppText variant="label">{label(type)}</AppText>
    <View style={uiStyles.wrap}>{data.notificationPreferences.filter(p=>p.type===type).map(p=><Chip key={p.channel} label={(p.channel==='PUSH'?copy('Push','الهاتف'):copy('Email','البريد'))+' · '+(p.isEnabled?copy('On','مفعّل'):copy('Off','متوقف'))} selected={p.isEnabled} disabled={action.busy} onPress={()=>void toggle(p)}/>)}</View>
   </Card>)}
  </>}
 </ConnectedScreen>;
}
