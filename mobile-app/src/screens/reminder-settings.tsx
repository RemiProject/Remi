import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRemyTheme } from '@/theme/provider';
import { AppText, Button, Card, Chip } from '@/components/ui/core';
import { kitchenRequest } from '@/services/kitchen-api';
import { Feedback, useAction, useCopy } from './connected-ui';

const defaults={"zone":"UTC","expiry":true,"household":true,"lowPieces":0,"lowGrams":0,"lowMl":0,"meals":false,"breakfast":"08:00","lunch":"13:00","dinner":"18:00","snack":"16:00","other":"12:00","water":false,"waterStart":"09:00","waterEnd":"20:00","intervalMinutes":120,"shopping":false,"shoppingTime":"17:00","quietStart":"","quietEnd":""};
export type Settings=typeof defaults;
export const settingsFields=Object.keys(defaults).join(' ');
export function ScheduleEditor({initial,reload}:{initial:Settings;reload:()=>Promise<void>}){
 const [form,set]=useState(initial);
 const c=useCopy(),action=useAction(reload),{colors}=useRemyTheme();
 const flag=(k:keyof Settings,en:string,ar:string)=><Chip label={c(en,ar)+' · '+(form[k]?c('On','مفعّل'):c('Off','متوقف'))} selected={!!form[k]} onPress={()=>set({...form,[k]:!form[k]})}/>;
 const field=(k:keyof Settings,en:string,ar:string)=><View key={k}>
  <AppText variant="label">{c(en,ar)}</AppText>
  <TextInput style={{color:colors.text,borderColor:colors.divider,borderWidth:1,borderRadius:12,paddingHorizontal:12,minHeight:48}} accessibilityLabel={c(en,ar)} autoCapitalize="none" autoCorrect={false}
   value={String(form[k])} onChangeText={v=>set({...form,[k]:v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))})}/>
 </View>;
 return <Card>
  <AppText variant="heading">{c('Reminder schedule','مواعيد التذكيرات')}</AppText>
  <AppText muted>{c('Use 24-hour times like 09:30. Leave both quiet times blank to disable. Quiet hours pause external delivery, including account alerts.','استخدم نظام ٢٤ ساعة مثل 09:30. اترك وقتي الهدوء فارغين للتعطيل. يتوقف الإرسال الخارجي وقت الهدوء بما فيه تنبيهات الحساب.')}</AppText>
  {field('zone','Time zone · Africa/Cairo','المنطقة الزمنية · Africa/Cairo')}
  <Button variant="text" label={c('Use phone time zone','استخدام توقيت الهاتف')} onPress={()=>set({...form,zone:Intl.DateTimeFormat().resolvedOptions().timeZone})}/>
  {field('quietStart','Quiet from','بداية الهدوء')}{field('quietEnd','Quiet until','نهاية الهدوء')}
  {flag('expiry','Recorded dates','التواريخ المسجلة')}
  {field('lowPieces','Low stock per batch · pieces (0 = off)','حد المخزون لكل دفعة بالقطعة (صفر للتعطيل)')}
  {field('lowGrams','Mass per batch · g (1000 g = 1 kg, 0 = off)','وزن الدفعة بالجرام (١٠٠٠ جرام = كيلو، صفر للتعطيل)')}
  {field('lowMl','Volume per batch · ml (1000 ml = 1 L, 0 = off)','حجم الدفعة بالمللي (١٠٠٠ مللي = لتر، صفر للتعطيل)')}
  {flag('household','Household and purchases','الأسرة والمشتريات')}
  {flag('meals','Planned meals','الوجبات المخططة')}
  {form.meals && <>{field('breakfast','Breakfast','الفطار')}{field('lunch','Lunch','الغداء')}{field('dinner','Dinner','العشاء')}{field('snack','Snack','وجبة خفيفة')}{field('other','Other','أخرى')}</>}
  {flag('water','Water','المياه')}
  {form.water && <>{field('waterStart','Start','البداية')}{field('waterEnd','End (same day)','النهاية في نفس اليوم')}{field('intervalMinutes','Interval · 30–720 minutes','الفاصل بالدقائق من ٣٠ إلى ٧٢٠')}</>}
  {flag('shopping','Active shopping lists','قوائم التسوق النشطة')}
  {form.shopping && field('shoppingTime','Daily at','يوميًا الساعة')}
  <Feedback message={action.message}/>
  <Button disabled={action.busy} label={c('Save schedule','حفظ المواعيد')} onPress={()=>void action.run(()=>kitchenRequest('mutation Schedule($input:ReminderSettingsInput!){ saveReminderSettings(input:$input){zone} }',{input:{...form,zone:form.zone.trim(),lowGrams:Number(form.lowGrams),lowMl:Number(form.lowMl),lowPieces:Number(form.lowPieces),intervalMinutes:Number(form.intervalMinutes)}},false),c('Schedule saved','تم حفظ المواعيد'))}/>
 </Card>;
}
