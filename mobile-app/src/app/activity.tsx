import {useEffect,useState} from 'react';
import {TextInput,View,Pressable} from 'react-native';
import {useLanguage} from '@/providers/language-provider';
import {useRemyTheme} from '@/theme/provider';
import {AppText} from '@/components/ui/core';
import {Icon} from '@/components/ui/icon';
import {SurfaceCard,SigButton,SectionLabel} from '@/components/ui/signature';
import {ConnectedScreen} from '@/screens/connected-ui';
import {useActivity} from '@/services/activity';
import {metrics,parseNumber,value,summary} from '@/domain/activity';

export default function Activity(){
  const {language}=useLanguage(),ar=language==='ar';
  const t=(en:string,arabic:string)=>ar?arabic:en;
  const locale=ar?'ar-EG':'en';
  const {mode,colors}=useRemyTheme();
  const inks=mode==='dark'?['#94B9FF','#5DE3B8','#FFB979']:['#2346C0','#006749','#993705'];
  const {settings,data,busy,error,refresh,manage,change,connect}=useActivity();
  const [range,select]=useState(1);
  useEffect(()=>{
    void refresh(1);
    // Refresh on entry, including navigation from a running app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const [draft,edit]=useState<string[]>();
  const fields=draft??settings.fields;
  const rows=data?.rows?.slice(0,range)??[];
  const today=rows[0];
  const stride=parseNumber(settings.fields[3]);
  const labels=[t('Steps','الخطوات'),t('Distance · km','المسافة · كم'),t('Active energy · kcal','الحرق النشط · سعرة')];
  const format=(n:number|undefined,i:number)=>n==null?'—':n.toLocaleString(locale,{maximumFractionDigits:i===1?2:0});
  const estimate=t('Estimated','تقديري');
  const linked=settings.linked && data?.allowed.some(Boolean);
  const valid=fields.every((v,i)=>!v.trim() || (!!parseNumber(v) && (i!==0 || Number.isInteger(parseNumber(v))) && (i!==3 || parseNumber(v)!<=300)));
  return <ConnectedScreen title={t('Remi Activity','نشاط ريمي')}>
    <SurfaceCard style={{gap:10}}>
      <AppText style={{fontSize:21,fontWeight:'700'}}>{t('Today’s movement','حركة اليوم')}</AppText>
      <AppText muted>{t('Active energy is separate from food intake. Your food target stays the same.','الحرق النشط منفصل عن طاقة الطعام ولا يغيّر هدفك الغذائي.')}</AppText>
      {today && <AppText muted>{t('Updated','آخر تحديث')} · {new Date(today.time).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'})}</AppText>}
      {busy && <AppText accessibilityLiveRegion="polite">{t('Updating…','جارٍ التحديث…')}</AppText>}
      {error && <AppText>{t('Could not read activity. Check permissions and retry.','تعذّر قراءة النشاط. تحقق من الأذونات وأعد المحاولة.')}</AppText>}
      {data?.supported===false && <AppText>{t('Requires Health Connect on Android 14 or later.','يتطلب Health Connect على أندرويد ١٤ أو أحدث.')}</AppText>}
      {(linked || error) && <SigButton icon="retry" kind="tonal" disabled={busy} label={t('Refresh','تحديث')} onPress={()=>void refresh(range)}/>}
    </SurfaceCard>
    {linked && <>
      <View style={{flexDirection:'row',gap:6}}>
        {[1,7,30].map(d=><Pressable key={d} accessibilityRole="button" accessibilityState={{selected:range===d}}
          onPress={()=>{select(d);void refresh(d)}} style={{flex:1,minHeight:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:d===range?inks[0]:colors.brandSoft}}>
          <AppText style={{color:d===range?(mode==='dark'?'#111A38':'white'):colors.text,fontWeight:'600'}}>{d===1?t('Today','اليوم'):format(d,0)+t(' days',' أيام')}</AppText>
        </Pressable>)}
      </View>
      {metrics.map((key,i)=>{
        const v=value(today,key,stride);
        const goal=parseNumber(settings.fields[i]);
        const stats=summary(rows,key,stride);
        const ink=inks[i];
        return <SurfaceCard key={key} style={{gap:8}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <Icon name={(['walking','distance','flame'] as const)[i]} color={ink} size={25}/>
            <AppText style={{fontWeight:'600'}}>{labels[i]}</AppText>
          </View>
          <AppText style={{color:ink,fontSize:34,lineHeight:44,fontWeight:'700'}}>{format(v?.n,i)}</AppText>
          <AppText muted>{v?.estimated?estimate:!data?.allowed[i]?t('Permission required','الإذن مطلوب'):today?.[(['error0','error1','error2'] as const)[i]]?t('Read failed','تعذرت القراءة'):!v?t('No records','لا توجد سجلات'):t('Today · Health Connect','اليوم · Health Connect')}</AppText>
          {!v?.estimated && today?.[(['sources0','sources1','sources2'] as const)[i]]?.map(origin=>
            <AppText muted key={origin}>{origin==='com.sec.android.app.shealth'?'Samsung Health':origin}</AppText>)}
          {goal && v && <>
            <View style={{height:9,borderRadius:5,backgroundColor:colors.brandSoft}}><View style={{height:9,borderRadius:5,width:`${Math.min(100,v.n/goal*100)}%`,backgroundColor:ink}}/></View>
            <AppText>{t('Daily goal','الهدف اليومي')} · {format(goal,i)}</AppText>
          </>}
          {range>1 && <>
            {rows.slice(1).some(row=>row[(['error0','error1','error2'] as const)[i]]) &&
              <AppText muted>{t('Some days could not be read. Refresh to try again.','تعذّرت قراءة بعض الأيام. حدّث للمحاولة مجددًا.')}</AppText>}
            <AppText>{t('Average','المتوسط')} · {format(stats.mean,i)} ({format(stats.count,0)}/{format(range,0)}) {stats.estimated?estimate:''}</AppText>
            <View style={{height:64,flexDirection:'row',alignItems:'flex-end',gap:3}}>
              {rows.slice().reverse().map(d=>{
                const point=value(d,key,stride);
                return <View key={d.date} style={{flex:1,borderRadius:4,height:point?Math.max(2,point.n/stats.max*64):1,backgroundColor:point?ink:colors.border}}/>;
              })}
            </View>
          </>}
        </SurfaceCard>;
      })}
      {range>1 && <SurfaceCard style={{gap:10}}>
        <AppText>{t('Date · steps · km · active kcal','التاريخ · الخطوات · كم · سعرات نشطة')}</AppText>
        <AppText muted>{t('— missing   ≈ estimated','— غير متاح   ≈ تقديري')}</AppText>
        {rows.map(d=><AppText key={d.date}>{new Date(d.date+'T12:00:00').toLocaleDateString(locale,{month:'short',day:'numeric'})} · {metrics.map((k,i)=>{const v=value(d,k,stride);return (v?.estimated?'≈':'')+format(v?.n,i)}).join(' · ')}</AppText>)}
      </SurfaceCard>}
    </>}
    <SectionLabel>Health Connect</SectionLabel>
    <SurfaceCard style={{gap:12}}>
      <AppText>{t('Connect only your own Android health profile. Remi reads steps, distance and active energy locally. No health readings go to your household or server. Choose what to allow.','اربط ملفك الصحي الشخصي فقط. يقرأ ريمي الخطوات والمسافة والحرق النشط محليًا ولا يشاركها مع الأسرة أو الخادم. اختر ما تسمح به.')}</AppText>
      <AppText muted>{data?.nativeSteps?t('This Android version supports on-device steps.','يدعم هذا الإصدار عدّ الخطوات على الهاتف.'):t('Enable a step source in Health Connect.','فعّل مصدر الخطوات في Health Connect.')}{t(' For Samsung Health, allow it to write the metrics you want to share.',' اسمح لتطبيق Samsung Health بكتابة القياسات المطلوبة.')}</AppText>
      {(data?.supported || error) && <>
        {!linked && <SigButton label={t('Connect Health Connect','ربط Health Connect')} onPress={()=>void connect()}/>}
        <SigButton kind="outline" label={t('Manage permissions','إدارة الأذونات')} onPress={manage}/>
        {settings.linked && <SigButton kind="text" label={t('Disconnect from Remi','فصل ريمي')} onPress={()=>void change({linked:false,visible:false})}/>}
      </>}
    </SurfaceCard>
    {linked && <SurfaceCard style={{gap:10}}>
      <SectionLabel>{t('Optional daily goals','أهداف يومية اختيارية')}</SectionLabel>
      <AppText muted>{t('Leave blank for no goal. Enter your measured length per step to estimate missing distance here and on the widget.','اترك الحقل فارغًا دون هدف. أدخل طول خطوتك المقاس لتقدير المسافة المفقودة هنا وعلى الأداة.')}</AppText>
      {[...labels,t('Length per step · cm','طول الخطوة · سم')].map((title,i)=><View key={title}>
        <AppText>{title}</AppText>
        <TextInput accessibilityLabel={title} keyboardType="decimal-pad" value={fields[i]} onChangeText={v=>edit(fields.map((a,j)=>i===j?v:a))}
          style={{minHeight:48,fontSize:18,color:colors.text,borderBottomColor:colors.border,borderBottomWidth:1}}/>
      </View>)}
      {!valid && <AppText>{t('Use positive values and whole steps. Maximum step length 300 cm.','أدخل قيماً موجبة وخطوات صحيحة. الحد الأقصى لطول الخطوة ٣٠٠ سم.')}</AppText>}
      <SigButton disabled={!valid || busy} label={t('Save goals','حفظ الأهداف')} onPress={()=>void change({fields})}/>
    </SurfaceCard>}
  </ConnectedScreen>;
}
