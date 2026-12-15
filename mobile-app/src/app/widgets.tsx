import { useState } from 'react';
import { View } from 'react-native';
import { AppText,Button,Card,Chip,uiStyles } from '@/components/ui/core';
import { ConnectedScreen,useKitchenData,useKitchenIdentity } from '@/screens/connected-ui';
import { useLanguage } from '@/providers/language-provider';
import { configure,refreshWidgets,snapshot } from '@/services/android-widgets';
import { tiles } from '@/services/widget-bridge';
import { defaults,type Options } from '@/domain/widget-cards';
import { loadShopping } from '@/services/kitchen-api';

export default function Widgets(){return <Panel key={useKitchenIdentity()}/>;}
function Panel(){
  const {language}=useLanguage(), ar=language==='ar';
  const t=(en:string,arabic:string)=>ar?arabic:en;
  const lists=useKitchenData(loadShopping);
  const [options,set]=useState(snapshot().options??defaults);
  const [busy,working]=useState(false);
  const [note,message]=useState('');
  async function save(change?:Partial<Options>){
    working(true);
    message('');
    try{
      if(change) await configure({...options,...change},language);
      else {await refreshWidgets(language);await lists.reload();}
      const state=snapshot();
      message(state.pending?t('Unconfirmed action. Reconnect and retry.','عملية غير مؤكدة. اتصل بالإنترنت وأعد المحاولة.'):state.error?t('Could not update. Check connection.','تعذر التحديث. تحقق من الاتصال.'):t('Updated','تم التحديث'));
    }catch {message(t('Check your connection and retry any pending action.','تحقق من الاتصال وأعد محاولة أي عملية معلقة.'));}
    finally{set(snapshot().options??defaults);working(false);}
  }
  const toggle=(key:'visible'|'detail'|'nutrition',name:string)=><Button variant={options[key]?'primary':'secondary'} disabled={busy} label={name+' · '+(options[key]?t('On','مفعّل'):t('Off','متوقف'))} onPress={()=>void save({[key]:!options[key]})}/>;
  return <ConnectedScreen title={t('Widgets','أدوات الشاشة الرئيسية')}>
    <Card>
      <AppText variant="heading">{t('On this phone','على هذا الهاتف')}</AppText>
      <AppText>{t('Anyone using your unlocked phone can see widgets. The launcher may cache them. Turning off visibility clears the widgets and cancels pending retries.','يمكن لمن يستخدم هاتفك المفتوح رؤية الأدوات. قد يحتفظ المشغّل بنسخة منها. إيقاف العرض يمسح الأدوات ويلغي إعادة المحاولة.')}</AppText>
      {toggle('visible',t('Show my data','عرض بياناتي'))}
      {options.visible && <>
        {toggle('detail',t('Food, list and meal details','تفاصيل الطعام والقوائم والوجبات'))}
        {toggle('nutrition',t('Nutrition totals','إجماليات التغذية'))}
      </>}
      {options.visible && <>
        <AppText variant="heading">{t('Appearance','المظهر')}</AppText>
        <View style={uiStyles.wrap}>{(['system','light','dark'] as const).map((appearance,i)=>
          <Chip key={appearance} selected={(options.appearance??'system')===appearance}
            label={t(['System','Light','Dark'][i],['النظام','فاتح','داكن'][i])}
            onPress={()=>{if(!busy)void save({appearance});}}/>)}</View>
      </>}
      {!!note && <AppText accessibilityLiveRegion="polite">{note}</AppText>}
      <Button variant="secondary" disabled={busy} label={t('Refresh or retry','تحديث أو إعادة المحاولة')} onPress={()=>void save()}/>
    </Card>
    {options.visible && <Card>
      <AppText variant="heading">{t('Water per tap','كمية الماء لكل ضغطة')}</AppText>
      <View style={uiStyles.wrap}>{[150,250,500].map(amount=><Chip key={amount} selected={options.amount===amount} label={amount.toLocaleString(ar?'ar-EG':'en')+t(' ml',' مل')} onPress={()=>{if(!busy)void save({amount});}}/>)}</View>
      <AppText variant="heading">{t('Shopping list','قائمة التسوق')}</AppText>
      <AppText>{t('Enable details to check items. Checking never adds stock.','فعّل التفاصيل لتحديد الأصناف. التحديد لا يضيف شيئًا للمخزون.')}</AppText>
      {lists.data?.filter(l=>l.status==='ACTIVE').map(l=><Chip key={l.id} selected={l.id===options.list} label={l.name} onPress={()=>{if(!busy)void save({list:l.id});}}/>)}
    </Card>}
    <Card>
      <AppText variant="heading">{t('Add to home screen','إضافة إلى الشاشة الرئيسية')}</AppText>
      <AppText>{t('Choose below or hold an empty space on Home, select Widgets, then Remi. Hold and resize to show more actions.','اختر أدناه أو اضغط مطولًا على مساحة فارغة ثم اختر الأدوات وريمي. كبّر الأداة لعرض إجراءات إضافية.')}</AppText>
      {['Water','Shopping','Kitchen','Meals','Nutrition'].map((name,i)=><Button key={name} label={'+ '+t(name,['الماء','التسوق','المطبخ','الوجبات','التغذية'][i])} variant="secondary" onPress={()=>{if(!tiles?.pin(name))message(t('Use your launcher’s widget picker.','استخدم قائمة أدوات الشاشة الرئيسية.'));}}/>)}
    </Card>
  </ConnectedScreen>;
}
