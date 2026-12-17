// RemoteViews resources. The same templates generate the picker and live views.
const brand = {
  cobalt:'1734BE', lemon:'F8E45C', ivory:'FFFDF4', night:'0B1030', bloom:'ED2B8C', fresh:'218C50',
  paper:'F7F5EF', mint:'E5F0E6', ice:'E4EDFF', lavender:'F0ECFA', peach:'FCE8D9',
  ink:'17213A', secondary:'667085', midnight:'10162D', elevated:'1B2440', forest:'112F27',
  plum:'30233E', white:'F5F6FC', faint:'AEB8D0'
};
const colors = {
  water:['cobalt','182E98'], shopping:['mint','forest'], kitchen:['ivory','elevated'],
  meals:['paper','midnight'], nutrition:['lavender','midnight'],
  text:['ink','white'], subtle:['535F75','faint'], rule:['2317213A','30F5F6FC'],
  accent:['cobalt','90B5FF'], market:['18633D','85E6AB'], amber:['A25810','FFC079'],
  pink:['B31665','FF86BC'], blue_disk:['ice','2B3E66'], green_disk:['CBE5D2','204D39'],
  sky:['CDE4FF','CDE4FF'], ghost:['26FFFFFF','26FFFFFF'], lemon:['lemon','lemon'],
  night:['night','night'], white:['FFFFFF','FFFFFF'], track:['CCD4EB','354266'],
  energy:['cobalt','719AFF'], protein:['bloom','FF5AA6'], fibre:['fresh','44DA95']
};
const type = { display:[36,'medium'], title:[16,'medium'], primary:[14,''], secondary:[12,''], meta:[11,''] };
const space={inset:16, compact:12, gap:8, control:48, outer:24, inner:12};
const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
const id=k=>k?'android:id="@+id/widget_'+k+'"':'';
const dim=(w,h)=>'android:layout_width="'+w+'" android:layout_height="'+h+'"';
const fill='match_parent',auto='wrap_content',weight='android:layout_weight="1"',center='android:gravity="center"',mid='android:gravity="center_vertical"';
const dp=v=>v+'dp', gap=v=>'android:layout_marginStart="'+dp(v)+'"';
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function box(k,b,a='',w=fill,h=auto,tag='LinearLayout'){
 return '<'+tag+' '+id(k)+' '+dim(w,h)+' '+a+'>'+b+'</'+tag+'>';
}
const col=(k,b,a='',w=fill,h=auto)=>box(k,b,'android:orientation="vertical" '+a,w,h);
const frame=(k,b,a='',w=fill,h=fill)=>box(k,b,a,w,h,'FrameLayout');
const flex=(k,b,a='')=>col(k,b,weight+' '+a,'0dp',fill);
const spacer=(h,k='')=>box(k,'','',fill,dp(h));
const grow=(k,b,a='')=>col(k,b,weight+' '+a,fill,'0dp');

// Original monoline paths, drawn in a shared 24-unit square.
const paths={
 water:'M12,2 C9,7 4.8,11 4.8,15 A7.2,7.2 0,0 0,19.2 15 C19.2,11 15,7 12,2 Z M8.5,15 Q8.7,18 11.5,18.5',
 shopping:'M2,9 H22 L19,20 H5 Z M6,9 L10,3 M18,9 L14,3 M9,13 L9.5,16 M15,13 L14.5,16',
 kitchen:'M5,20 V5 Q5,2 8,2 H16 Q19,2 19,5 V20 H5 M5,10 H19 M8.5,6 V7 M8.5,13 V15 M7,21 V22 M17,21 V22',
 meals:'M2,17 H22 M4,17 A8,8 0,0 1,20 17 M12,9 V6 M10,6 H14 M4,20 H20',
 nutrition:'M3,10 C2,4 8,1 12,6 C17,1 23,5 21,11 L20,13 M5,15 L12,21 L17,16 M2,12 H8 L10,9 L13,15 L15,12 H22',
 plus:'M12,5 V19 M5,12 H19',undo:'M9,4 L4,9 L9,14 M5,9 H14 A5,5 0,0 1,14 19 H10',
 clock:'M21,12 A9,9 0,1 1,3 12 A9,9 0,1 1,21 12 M12,7 V12 L15,14',
 stock:'M3,7 L12,2.5 L21,7 V17 L12,21.5 L3,17 Z M3,7 L12,11.5 L21,7 M12,12 V21',
 blank:'M22,12 A10,10 0,1 1,2 12 A10,10 0,1 1,22 12 Z',
 tick:'M22,12 A10,10 0,1 1,2 12 A10,10 0,1 1,22 12 Z M7,12 L10.5,15.5 L17,8.5',
 leaf:'M4,17 Q0,6 21,3 Q22,22 7,19 M3,22 Q8,14 15,10',
 back:'M15,6 L9,12 L15,18',arrow:'M9,6 L15,12 L9,18'
};
const iconTones={water:'sky',shopping:'market',kitchen:'accent',meals:'accent',nutrition:'pink',undo:'white',clock:'amber',stock:'accent',blank:'market',tick:'market',leaf:'market',back:'subtle',arrow:'subtle',plus:'accent',basketplus:'market'};
const headings={
 water:['Hydration','شرب الماء'],shopping:['Shopping','التسوق'],kitchen:['Kitchen','المطبخ'],
 meals:['Today’s meals','وجبات اليوم'],nutrition:['Nutrition','التغذية']
};
const sample={
 water:{metric:'750',unit:['ml','مل'],goal:['of 2 L','من ٢ لتر'],amount:['+250 ml','+٢٥٠ مل']},
 shopping:{metric:'3',left:['left to buy','متبقية'],label0:['Apples','تفاح'],label1:['Milk','حليب'],label2:['Eggs','بيض'],sub0:['3 pcs','٣ قطع'],sub1:['1 L','١ لتر'],sub2:['6 pcs','٦ قطع']},
 kitchen:{count0:'2',count1:'1',label0:['Expiry','الصلاحية'],label1:['Low stock','مخزون قليل'],sub0:['Recorded','مسجّل'],sub1:['Milk','حليب']},
 meals:{period0:['Breakfast','الفطور'],period1:['Lunch','الغداء'],period2:['Dinner','العشاء'],recipe0:['Eggs with Tomatoes','بيض بالطماطم'],recipe1:['Rice with Peas','أرز بالبازلاء'],recipe2:['Adana Kebab','كباب أضنة']},
 nutrition:{metric0:['Energy','الطاقة'],metric1:['Protein','البروتين'],metric2:['Fibre','الألياف'],pct0:'62%',pct1:'75%',pct2:'50%',sub0:['1240 kcal','١٢٤٠ سعرة'],sub1:['60 g','٦٠ جم'],sub2:['12 g','١٢ جم']}
};

module.exports=function generate(put){
 require('./widget-previews')(put);
 const strings=[[],[]];
 for(const [kind,title] of Object.entries(headings)){
   for(const [key,value] of Object.entries({...sample[kind],name:title})){
     strings.forEach((list,i)=>list.push('<string formatted="false" name="sig_'+kind+'_'+key+'">'+(Array.isArray(value)?value[i]:i?value.replace(/[0-9]/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]).replace('%','٪'):value)+'</string>'));
   }
 }
 strings.forEach((list,i)=>put('res/values'+(i?'-ar':'')+'/signature.xml','<resources>'+list.join('\n')+'</resources>'));
 for(const dark of [false,true]){
  const suffix=dark?'_dark':'';
  const color=k=>'@color/sig_'+k+suffix;
  const bg=k=>'android:background="@drawable/sig_'+k+suffix+'"';
  const shape=(k,tone,r,last)=>put('res/drawable/sig_'+k+suffix+'.xml','<shape '+ns+'><corners android:radius="'+dp(r)+'"/>'+(last?
    '<gradient android:angle="315" android:startColor="'+last+'" android:centerColor="'+color(tone)+'" android:endColor="'+color(tone)+'"/>':'<solid android:color="'+color(tone)+'"/>')+'</shape>');
  put('res/values/tones'+suffix+'.xml','<resources>'+Object.entries(colors).map(([k,tones])=>{
    const tone=tones[Number(dark)];
    return '<color name="sig_'+k+suffix+'">#'+(brand[tone]||tone)+'</color>';
  }).join('\n')+'</resources>');
  for(const k of Object.keys(headings))shape(k,k,space.outer,k==='water'?(dark?'#116AC6':'#1286E5'):null);
  for(const k of ['lemon','ghost','blue_disk','green_disk'])shape(k,k,28);
  for(const [k,tone] of Object.entries(iconTones)){
    put('res/drawable/sig_'+k+'_icon'+suffix+'.xml','<vector '+ns+' '+ 'android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24" android:autoMirrored="'+(k==='undo')+'"><path android:strokeLineCap="round" android:strokeLineJoin="round" android:strokeWidth="1.85" android:strokeColor="'+color(tone)+'" android:pathData="'+(paths[k]||paths.plus)+'"/></vector>');
  }
  for(const kind of Object.keys(headings))for(const variant of ['wide','small','idle','preview']){
   if(dark && variant==='preview')continue;
   const small=variant==='small', preview=variant==='preview', idle=variant==='idle';
   const water=kind==='water', shop=kind==='shopping', kitchen=kind==='kitchen';
   const control=dp(space.control);
   function txt(k,role='primary',tone='text',a='',w=fill,h=auto,lines=1){
    const [sp,font]=type[role];
    const example=idle?'android:text="@string/'+(k==='name'?'sig_'+kind+'_name':'widget_start')+'"':preview && (k==='name'||k in sample[kind])?'android:text="@string/sig_'+kind+'_'+k+'"':'';
    return '<TextView '+id(k)+' '+dim(w,h)+' android:textAlignment="gravity" android:ellipsize="end" android:maxLines="'+lines+'" android:includeFontPadding="false" android:fontFamily="sans-serif'+(font?'-'+font:'')+'" android:textSize="'+sp+'sp" android:fontFeatureSettings="tnum" android:textColor="'+color(tone)+'" '+example+' '+a+'/>';
   }
   function img(k,icon,w,h=w,a=''){
    const example=preview && /^(glass|bar|ring[0-2]|photo[0-2])$/.test(k);
    const src=example?'android:src="@drawable/sig_example_'+k+'"':icon?'android:src="@drawable/sig_'+icon+'_icon'+suffix+'"':'';
    return '<ImageView '+id(k)+' '+dim(w,h)+' '+src+' '+a+'/>';
   }
   const arrow=k=>img(k,'arrow','16dp');
   const root=(body,attrs='')=>col('root',body,ns+' '+bg(kind)+' android:paddingHorizontal="'+dp(small?space.compact:space.inset)+'" android:paddingVertical="10dp" '+attrs,fill,fill);
   const icon=img('icon',kind,'21dp');
   const name=txt('name','title',water?'white':shop?'market':'text',gap(7)+' '+weight,'0dp');
   const add=frame('add',img('',shop?'basketplus':'plus','32dp','32dp',bg(shop?'green_disk':'blue_disk')+' android:padding="5dp" android:layout_gravity="center"'),'',control,control);
   const heading=box('top',icon+name+(!idle && (shop||kitchen)?add:!idle && !water?arrow('arrow'):''),mid,fill,!idle && (shop||kitchen)?control:'30dp');
   let body;
   if(idle){
    body=root(col('top',img('',kind,'28dp')+spacer(10)+txt('name','title',water?'white':'text')+spacer(6)+txt('value','primary',water?'sky':'subtle','',fill,auto,4),mid,fill,fill));
   }else if(water){
    const amount=txt('amount','primary','night',center+' '+bg('lemon'),fill,'40dp',2);
    const drink=frame('drink',amount.replace('android:gravity','android:layout_gravity="center" android:gravity'),weight,'0dp',control);
    const undo=frame('undo',img('','undo','38dp','38dp',bg('ghost')+' android:padding="8dp" android:layout_gravity="center"'),gap(4),control,control);
    const intake=box('',txt('metric','display','white','',auto)+txt('unit','title','sky',gap(5),auto),'android:gravity="bottom"');
    const goal=txt('goal','secondary','sky');
    const bar=box('progress',img('bar','','0dp','7dp',weight+' android:scaleType="fitXY"')+txt('ratio','secondary','white',gap(8),auto),mid,fill,'24dp');
    const left=flex('dial',heading+grow('reading',intake+goal+spacer(4,'gap')+bar,mid)+box('actions',drink+undo,mid),mid);
    body=root(box('',left+(small?'':img('glass','', '0dp',fill,'android:layout_weight="0.53" android:scaleType="fitCenter"')),'',fill,fill));
   }else if(shop){
    const metric=box('total',txt('metric','display','market','',auto)+txt('left','secondary','market',gap(8),auto),'android:gravity="bottom"',fill,auto);
    const rows=rep(preview?3:4,i=>box('line'+i,img('mark'+i,'blank','21dp')+img('tick'+i,'tick','21dp','21dp','android:visibility="gone"')+txt('label'+i,'primary','text','android:gravity="start|center_vertical" '+gap(8)+' '+weight,'0dp',auto,2)+txt('sub'+i,'secondary','subtle',gap(4),auto),mid+' '+weight,fill,'0dp'));
    body=root(heading+metric+grow('rows',rows)+(!preview?txt('more','meta','market'):''));
   }else if(kitchen){
    const blocks=Array.from({length:2},(_,i)=>{
     const tone=i?'accent':'amber';
     const glyph=img('mark'+i,i?'stock':'clock','18dp');
     const count=txt('count'+i,'display',tone,'',auto);
     const label=txt('label'+i,'primary','text','',fill,auto,2);
     const sub=txt('sub'+i,'secondary','subtle',small?'':'android:minLines="2"',fill,auto,2);
     if(small)return box('line'+i,count+flex('',label+sub,mid+' '+gap(8)),weight+' '+mid,fill,'0dp');
     return flex('line'+i,glyph+spacer(6,'gap'+i)+count+spacer(4)+label+spacer(4)+sub,mid+(i?' '+gap(14):''));
    });
    const divider=box('divider','','android:background="'+color('rule')+'"',small?fill:'1dp',small?'1dp':fill);
    body=root(heading+box('rows',blocks.join(divider),'android:orientation="'+(small?'vertical':'horizontal')+'" '+weight+' android:layout_marginVertical="8dp"',fill,'0dp'));
   }else if(kind==='meals'){
    const rows=rep(preview?3:small?1:5,i=>{
      const photo=img('photo'+i,preview?'meals':'',small?fill:'44dp',small?'0dp':'40dp',small?weight:'');
      const label=txt('period'+i,'meta','subtle');
      const title=txt('recipe'+i,'primary','text','',fill,auto,2);
      if(small)return grow('tile'+i,photo+spacer(6)+label+spacer(3)+title);
      return box('tile'+i,photo+flex('',label+title,mid+' '+gap(10))+arrow('chev'+i),mid+' '+weight,fill,'0dp');
    });
    body=root(heading+grow('rows',rows));
   }else{
    const metrics=rep(3,i=>{
      const tone=['accent','pink','market'][i];
      const title=txt('metric'+i,'primary','text',small?'':center);
      const sub=txt('sub'+i,'meta','subtle',small?'':center);
      const pct=txt('pct'+i,'title',tone,center,small?auto:fill,small?auto:fill);
      if(small)return box('tile'+i,flex('',title+sub,mid)+pct,mid+' '+weight,fill,'0dp');
      const dial=frame('',img('ring'+i,'',fill,fill)+pct,weight,fill,'0dp');
      return flex('tile'+i,dial+spacer(8)+title+spacer(3)+sub,center+' android:paddingHorizontal="3dp"');
    });
    body=root(heading+box('rows',metrics,weight+' android:orientation="'+(small?'vertical':'horizontal')+'" android:layout_marginVertical="6dp"',fill,'0dp'));
   }
   const nameKey=preview?'preview_'+kind:idle?'idle_'+kind:small?'bento_'+(water?'compact':kind+'_small'):'bento_'+kind;
   put('res/layout/'+nameKey+suffix+'.xml',body);
   // Let the launcher re-inflate the right colors even if the app process has died.
   if(!preview)put('res/'+(dark?'layout-night':'layout')+'/'+nameKey+'_system.xml',body);
  }
 }
};
