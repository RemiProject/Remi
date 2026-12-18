import { useActivity } from '@/services/activity';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable,View } from 'react-native';
import { Image } from 'expo-image';
import { previews } from '@/data/widget-previews';
import { Icon } from '@/components/ui/icon';
import { useRemyTheme } from '@/theme/provider';
import { SurfaceCard,SwitchRow,SectionLabel,SegmentedControl,SigText,SigButton,NoteLine,FilterChip } from '@/components/ui/signature';
import { AppText,uiStyles } from '@/components/ui/core';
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
      if(change?.visible===false)await activity.change({visible:false});
      if(change) await configure({...options,...change},language);
      else {await refreshWidgets(language);await lists.reload();}
      const state=snapshot();
      message(state.pending?t('Unconfirmed action. Reconnect and retry.','عملية غير مؤكدة. اتصل بالإنترنت وأعد المحاولة.'):state.error || state.offline || state.noHome?t('Could not update. Check connection.','تعذر التحديث. تحقق من الاتصال.'):t('Updated','تم التحديث'));
    }catch {message(t('Check your connection and retry any pending action.','تحقق من الاتصال وأعد محاولة أي عملية معلقة.'));}
    finally{set(snapshot().options??defaults);working(false);}
  }
  const {colors,mode}=useRemyTheme();
  const format=(value:number)=>value.toLocaleString(ar?'ar-EG':'en');
  const activity=useActivity();
  const labels={
    ActivityTile:[t('Activity','النشاط'),t('Steps · km · active kcal · 2×2 to 4×3+','خطوات · كم · حرق نشط · ٢×٢ إلى ٤×٣+')],
    Water:[t('Hydration','الماء'),t('Log water and undo the last glass.','سجّل الماء وتراجع عن آخر كوب.')],
    Shopping:[t('Shopping','التسوق'),t('Check items on the shared list.','حدّد مشترياتك في القائمة المشتركة.')],
    Kitchen:[t('Kitchen','المطبخ'),t('See expiry and low-stock alerts.','تابع الصلاحية ونقص المخزون.')],
    Meals:[t('Meals','الوجبات'),t('Open today’s meal plan.','افتح خطة وجبات اليوم.')],
    Nutrition:[t('Nutrition','التغذية'),t('Track energy, protein and fibre.','تابع الطاقة والبروتين والألياف.')],
  };
  const appearance=options.appearance??'system';
  const theme=appearance==='system'?mode:appearance;
  const [request,setRequest]=useState<{kind:keyof typeof labels;shown:boolean}>();
  const pin=(kind:keyof typeof labels)=>{
    let shown=false;
    try { shown=tiles?.pin(kind)??false; } catch { /* Launcher unavailable. Keep the picker instructions. */ }
    setRequest({kind,shown});
  };
  const active=lists.data?.filter(list=>list.status==='ACTIVE');
  const status=note || (snapshot().pending?t('Unconfirmed action. Reconnect and retry.','عملية غير مؤكدة. اتصل وأعد المحاولة.'):'');
  return <ConnectedScreen title={t('Widgets','أدوات الشاشة الرئيسية')}>
    <SectionLabel>{t('Privacy on this phone','الخصوصية على هذا الهاتف')}</SectionLabel>
    <SurfaceCard padded={false}>
      <SwitchRow title={t('Show my data','عرض بياناتي')} description={t('Off clears widgets and cancels pending retries.','الإيقاف يمسح الأدوات ويلغي إعادة المحاولة.')}
        value={options.visible} disabled={busy} onValueChange={visible=>void save({visible})} />
      {options.visible && <>
        <SwitchRow divider title={t('Food, list and meal details','تفاصيل الطعام والقوائم والوجبات')} description={t('Names, quantities and recipes','الأسماء والكميات والوصفات')} value={options.detail} disabled={busy} onValueChange={detail=>void save({detail})} />
        <SwitchRow divider title={t('Activity readings','قراءات النشاط')} description={activity.settings.linked && activity.data?.allowed.some(Boolean)?t('Health Connect · tap the widget to update','Health Connect · اضغط للتحديث'):t('Connect in Nutrition first','اربط النشاط في التغذية أولاً')} value={activity.settings.visible} disabled={!activity.settings.linked || busy} onValueChange={visible=>void activity.change({visible})}/>
        {activity.settings.visible && activity.data?.backgroundSupported && <SwitchRow divider title={t('Background activity refresh','تحديث النشاط في الخلفية')} description={t('Optional Health Connect read on launcher updates while Remi is running.','قراءة اختيارية عند تحديث الأداة أثناء عمل ريمي.')} value={activity.data.background} onValueChange={v=>void activity.toggleBackground(v)}/>}
        <SigButton label={t('Activity settings','إعدادات النشاط')} kind="text" onPress={()=>router.push('/activity')}/>
        <SwitchRow divider title={t('Nutrition totals','إجماليات التغذية')} description={t('Energy and nutrients today','الطاقة والعناصر الغذائية اليوم')} value={options.nutrition} disabled={busy} onValueChange={nutrition=>void save({nutrition})} />
      </>}
    </SurfaceCard>
    <NoteLine icon="lock">{t('Anyone using your unlocked phone can see widgets. The launcher may cache them.','يمكن لمن يستخدم هاتفك المفتوح رؤية الأدوات. قد يحتفظ المشغّل بنسخة منها.')}</NoteLine>
    {options.visible && <>
      <SectionLabel>{t('Appearance','المظهر')}</SectionLabel>
      <SegmentedControl label={t('Appearance','المظهر')} value={appearance} disabled={busy} options={[
        {key:'system',label:t('System','النظام'),icon:'auto'},
        {key:'light',label:t('Light','فاتح'),icon:'sun'},
        {key:'dark',label:t('Dark','داكن'),icon:'moon'},
      ] as const} onChange={appearance=>void save({appearance})}/>
      <SurfaceCard style={{gap:12}}>
        <SigText role="bodyStrong">{t('Water per tap','كمية الماء لكل ضغطة')}</SigText>
        <SegmentedControl label={t('Water per tap','كمية الماء لكل ضغطة')} disabled={busy} value={String(options.amount)}
          options={[150,250,500].map(n=>({key:String(n),label:format(n)+t(' ml',' مل')}))} onChange={n=>void save({amount:Number(n)})}/>
        <SigText role="bodyStrong">{t('Shopping list','قائمة التسوق')}</SigText>
        <View style={uiStyles.wrap}>{active?.map(l=><FilterChip key={l.id} selected={l.id===options.list} disabled={busy} label={l.name} onPress={()=>void save({list:l.id})}/>)}</View>
        {active?.length===0 && <SigText role="supporting">{t('No active shopping lists','لا توجد قوائم تسوق نشطة')}</SigText>}
        <SigText role="supporting" color={colors.textSecondary}>{t('Enable details to check items. Checking never adds stock.','فعّل التفاصيل لتحديد الأصناف. التحديد لا يضيف شيئًا للمخزون.')}</SigText>
      </SurfaceCard>
    </>}
    <View style={{gap:4}}>
      {!!status && <AppText accessibilityLiveRegion="polite" muted>{status}</AppText>}
      <SigButton kind="text" icon="retry" disabled={busy} label={busy?t('Updating…','جارٍ التحديث…'):t('Refresh or retry','تحديث أو إعادة المحاولة')} onPress={()=>void save()}/>
    </View>
    <SectionLabel>{t('Add to home screen','إضافة إلى الشاشة الرئيسية')}</SectionLabel>
    <SigText role="supporting" color={colors.textSecondary}>{t('Examples · Resize on Home for compact, wide or tall layouts.','أمثلة · غيّر الحجم على الشاشة الرئيسية لعرض مختصر أو عريض أو طويل.')}</SigText>
    {(Object.keys(labels) as (keyof typeof labels)[]).map(kind=>
      <WidgetPreviewCard key={kind} title={labels[kind][0]} purpose={labels[kind][1]} source={kind==="ActivityTile"?0:previews[theme][language][kind]}
        action={t('Add to home screen','إضافة إلى الشاشة الرئيسية')} onPin={()=>pin(kind)}
        result={request?.kind!==kind?'':request.shown?t('Request sent. Confirm in the launcher.','أُرسل الطلب. أكّد في المشغّل.'):t('Use your launcher’s widget picker.','استخدم قائمة أدوات الشاشة الرئيسية.')} />)}
    <NoteLine>{t('Or hold an empty space on Home, select Widgets, then Remi.','أو اضغط مطولًا على مساحة فارغة ثم اختر الأدوات وريمي.')}</NoteLine>
  </ConnectedScreen>;
}

function WidgetPreviewCard({title,purpose,source,action,onPin,result}:{title:string;purpose:string;source:number;action:string;onPin:()=>void;result:string}){
  const {colors}=useRemyTheme();
  const {language}=useLanguage();
  return <SurfaceCard style={{padding:12,gap:8}}>
    <View style={{direction:language==='ar'?'rtl':'ltr',flexDirection:'row',alignItems:'center',gap:10}}>
      {source===0?<View style={{width:'33%',borderRadius:18,backgroundColor:colors.brandSoft,padding:10,alignItems:'center'}}>
        <Icon name="walking" color={colors.brand}/><AppText style={{fontWeight:'700'}}>{language==='ar'?'٤٬٢٣٠ خطوة':'4,230 steps'}</AppText>
        <AppText>{language==='ar'?'٣ كم':'3 km'}</AppText><AppText>{language==='ar'?'١٦٠ سعرة':'160 kcal'}</AppText>
      </View>:<Image source={source} contentFit="contain" accessible={false} style={{width:'33%',aspectRatio:396/340}} />}
      <View style={{flex:1,gap:3}}>
        <SigText role="bodyStrong">{title}</SigText>
        <SigText role="supporting" color={colors.textSecondary}>{purpose}</SigText>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={action+' · '+title} onPress={onPin}
        style={({pressed})=>({width:48,height:48,alignItems:'center',justifyContent:'center',borderRadius:24,backgroundColor:pressed?colors.pressedSurface:colors.brandSoft})}>
        <Icon name="add" color={colors.brand} size={24}/>
      </Pressable>
    </View>
    {!!result && <AppText accessibilityLiveRegion="polite" muted>{result}</AppText>}
  </SurfaceCard>;
}
