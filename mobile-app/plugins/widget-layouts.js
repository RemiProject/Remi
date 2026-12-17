// REMI SIGNATURE · Signature Modern. RemoteViews resources generated at prebuild.
// One template per widget and size produces light, dark, system (theme-following), Arabic
// and picker-preview variants, so the launcher picker and the live widget always match.
// Approved reference: docs/widget-redesign/concepts/concept-c-signature-modern.html
const brand = {
  cobalt:'1734BE', lemon:'F8E45C', ivory:'FFFDF4', night:'0B1030', bloom:'ED2B8C', fresh:'218C50'
};
// [light, dark]. Dark is art-directed, not inverted: deeper surfaces, brighter accents.
const colors = {
  text:['141A33','F2F3FA'], subtle:['5F6579','A3A9BF'], rule:['17141A33','1AF2F3FA'],
  lemon:['lemon','F3DF5B'], night:['night','night'], white:['FFFFFF','FFFFFF'],
  // Hydration: cobalt block
  water_ink:['FFFFFF','FFFFFF'], water_sub:['B8FFFFFF','A8FFFFFF'], aqua:['7FE3FF','8AF0FF'],
  water_track:['33FFFFFF','24FFFFFF'], ghost:['29FFFFFF','1FFFFFFF'],
  water_a:['2242D4','14257E'], water_b:['cobalt','0F1C66'], water_c:['132CA6','0B154F'],
  // Shopping: ivory list, forest count column
  shopping:['ivory','111A1D'], block:['1D4B35','1F5A3E'], block_ink:['ivory','F2FBF5'], block_sub:['A8FFFDF4','9EF2FBF5'],
  market:['1D4B35','7ED8A2'],
  // Kitchen: ivory, amber and cobalt count tiles
  kitchen:['ivory','161C33'], amber:['F3A73E','F0A640'], amber_ink:['2A1703','241300'], accent:['cobalt','4A66FF'],
  note:['A0580F','F0B46A'], amber_sub:['B32A1703','B3241300'], accent_sub:['C7FFFFFF','C7FFFFFF'],
  // Meals: Night editorial card in both collections
  meals:['night','05081A'], meals_ink:['ivory','F4F2EA'], meals_sub:['9EFFFDF4','94F4F2EA'], meals_rule:['1FFFFDF4','1AF4F2EA'],
  meals_fallback:['1A2150','141A36'],
  // Nutrition: lavender with cobalt, bloom and green
  nutrition:['EFECFA','14112E'], track:['DCD6EF','2C2852'],
  energy:['cobalt','7C9BFF'], protein:['bloom','FF5AA6'], fibre:['fresh','44DA95'],
};
// Typography roles (sp). Code rescales the hero roles to the measured host size.
const type = { hero:[42,1], heroC:[36,1], value:[15,1], title:[13,1], primary:[13.5,0], secondary:[12,0], meta:[11,0], tag:[11,1] };
// System families only: launchers inflate RemoteViews in a restricted context in which TextView
// ignores @font resources, so bundled DM Sans / Plex would silently fall back anyway.
// sans-serif resolves to Roboto / SamsungOne and their Arabic companions.
const fonts = { en:['sans-serif','sans-serif-medium'], ar:['sans-serif','sans-serif-medium'] };

const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
const dp=v=>v+'dp';
const id=k=>k?'android:id="@+id/widget_'+k+'"':'';
const dim=(w,h)=>'android:layout_width="'+w+'" android:layout_height="'+h+'"';
const fill='match_parent',auto='wrap_content';
const weight='android:layout_weight="1"';
const mid='android:gravity="center_vertical"';
const start=v=>'android:layout_marginStart="'+dp(v)+'"', top=v=>'android:layout_marginTop="'+dp(v)+'"';
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
// Later attributes override earlier ones, so a role default can be refined per view.
function attrs(a){
 const seen=new Map();
 for(const m of a.matchAll(/([\w:]+)="([^"]*)"/g))seen.set(m[1],m[2]);
 return [...seen].map(([k,v])=>k+'="'+v+'"').join(' ');
}
const tag=(t,k,a,body)=>{const all=attrs(id(k)+' '+a);return body===undefined?'<'+t+' '+all+'/>':'<'+t+' '+all+'>'+body+'</'+t+'>'};
const row=(k,body,a='',w=fill,h=auto)=>tag('LinearLayout',k,dim(w,h)+' android:orientation="horizontal" '+a,body);
const col=(k,body,a='',w=fill,h=auto)=>tag('LinearLayout',k,dim(w,h)+' android:orientation="vertical" '+a,body);
const frame=(k,body,a='',w=fill,h=fill)=>tag('FrameLayout',k,dim(w,h)+' '+a,body);
// RemoteViews only inflates allow-listed classes; a plain View is refused, so spacers are FrameLayouts.
const space=(w,h,a='')=>tag('FrameLayout','',dim(w,h)+' '+a);
const grow=(h=true)=>space(h?'0dp':fill,h?fill:'0dp',weight);

// Original monoline paths on a shared 24-unit grid (see docs/widget-redesign/DESIGN_SYSTEM.md).
const paths={
 water:'M12,2.5 C9,7 5,10.8 5,15 A7,7 0,0 0,19 15 C19,10.8 15,7 12,2.5 Z',
 shopping:'M3,9.5 H21 L18.6,19 Q18.3,20 17.2,20 H6.8 Q5.7,20 5.4,19 Z M7,9.5 L10.5,4 M17,9.5 L13.5,4',
 expiry:'M12,2 A10,10 0,1 1,11.99,2 M12,6 V12 L16,14',
 stock:'M3,7 L12,2 L21,7 V17 L12,22 L3,17 Z M3,7 L12,12 L21,7 M12,12 V22',
 kitchen:'M6,21 V5 Q6,3 8,3 H16 Q18,3 18,5 V21 Z M6,10 H18 M9,6 V7.5 M9,13 V15.5',
 meals:'M3,16.5 H21 M4.5,16.5 A7.5,7.5 0,0 1,19.5 16.5 M12,9 V7 M4,19.5 H20',
 nutrition:'M3,12 H7.5 L9.5,8 L13,16 L15,12 H21',
 plus:'M12,5.5 V18.5 M5.5,12 H18.5',
 undo:'M9,5 L4.5,9.5 L9,14 M5,9.5 H14 A5,5 0,0 1,14 19.5 H10',
 retry:'M19,12 A7,7 0,1 1,16.5 6.6 M19,4.5 V8.5 H15',
 arrow:'M9.5,6 L15.5,12 L9.5,18', back:'M14.5,6 L8.5,12 L14.5,18',
 blank:'M12,3.8 A8.2,8.2 0,1 1,11.99,3.8 Z',
};
// name -> [path, stroke colour]
const icons={
 water:['water','aqua'], shopping:['shopping','block_sub'], kitchen:['kitchen','accent'], meals:['meals','meals_sub'], nutrition:['nutrition','protein'],
 plus_night:['plus','night'], plus_pill:['plus','night'], plus_white:['plus','white'], undo:['undo','water_ink'], retry:['retry','water_ink'],
 expiry:['expiry','amber_ink'], stock:['stock','white'],
 arrow:['arrow','subtle'], back:['back','subtle'], blank:['blank','market'], meals_mark:['meals','meals_sub'],
};
const vector=(paint,mirror=false)=>'<vector '+ns+' android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24" android:autoMirrored="'+mirror+'">'+paint+'</vector>';
const stroke=(d,c,w=1.8)=>'<path android:pathData="'+d+'" android:fillColor="#00000000" android:strokeColor="'+c+'" android:strokeWidth="'+w+'" android:strokeLineCap="round" android:strokeLineJoin="round"/>';

const headings={
 water:['Hydration','الماء'],shopping:['Shopping','التسوق'],kitchen:['Kitchen','المطبخ'],
 meals:['Today’s meals','وجبات اليوم'],nutrition:['Nutrition','التغذية']
};
// Picker sample text only. No account data is ever read for previews.
const sample={
 water:{metric:'1250',unit:['ml','مل'],goal:['of 2 L goal','من ٢ لتر هدف'],ratio:'63%',amount:['250 ml','٢٥٠ مل']},
 shopping:{metric:'5',left:['left','متبقية'],label0:['Tomatoes','طماطم'],label1:['Whole milk','حليب كامل الدسم'],label2:['Eggs','بيض'],label3:['Pita bread','عيش بلدي'],sub0:['1 kg','١ كجم'],sub1:['2 L','٢ لتر'],sub2:['12 pcs','١٢ قطعة'],sub3:['6 pcs','٦ أرغفة'],more:['+2 more','+٢ أخرى']},
 kitchen:{count0:'2',count1:'3',label0:['Expiring soon','تنتهي قريبًا'],label1:['Running low','على وشك النفاد'],sub0:['Yogurt · Review','زبادي · راجع'],sub1:['Rice','أرز'],note0:['Recorded date','تاريخ مسجّل']},
 meals:{period0:['Lunch · Next','الغداء · التالية'],recipe0:['Koshari','كشري'],serv0:['3 servings','٣ حصص'],period1:['Breakfast','الفطور'],recipe1:['Ful medames','فول مدمس'],period2:['Dinner','العشاء'],recipe2:['Egyptian kebab','كباب مصري']},
 nutrition:{metric0:['Energy · kcal','الطاقة · سعرة'],metric1:['Protein · g','البروتين · جم'],metric2:['Fibre · g','الألياف · جم'],pct0:'1240',pct1:'45',pct2:'12',sub0:['/ 2000','/ ٢٠٠٠'],sub1:['/ 60','/ ٦٠'],sub2:['· no goal','· بلا هدف']}
};
const digits=v=>v.replace(/[0-9]/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]).replace('%','٪');

module.exports=function generate(put){
 require('./widget-previews')(put);
 const strings=[[],[]];
 for(const [kind,title] of Object.entries(headings)){
   for(const [key,value] of Object.entries({...sample[kind],name:title})){
     strings.forEach((list,i)=>list.push('<string formatted="false" name="sig_'+kind+'_'+key+'">'+(Array.isArray(value)?value[i]:i?digits(value):value)+'</string>'));
   }
 }
 strings.forEach((list,i)=>put('res/values'+(i?'-ar':'')+'/signature.xml','<resources>'+list.join('\n')+'</resources>'));
 // Launcher-matched corners on Android 12+.
 put('res/values/signature_dimens.xml','<resources><dimen name="sig_radius">24dp</dimen></resources>');
 put('res/values-v31/signature_dimens.xml','<resources><dimen name="sig_radius">@android:dimen/system_app_widget_background_radius</dimen></resources>');

 for(const dark of [false,true]){
  const suffix=dark?'_dark':'';
  const color=k=>'@color/sig_'+k+suffix;
  const draw=(k,xml)=>put('res/drawable/sig_'+k+suffix+'.xml',xml);
  put('res/values/tones'+suffix+'.xml','<resources>'+Object.entries(colors).map(([k,tones])=>{
    const tone=tones[Number(dark)];
    return '<color name="sig_'+k+suffix+'">#'+(brand[tone]||tone)+'</color>';
  }).join('\n')+'</resources>');
  const shape=(inner,corners='<corners android:radius="@dimen/sig_radius"/>')=>'<shape '+ns+'>'+corners+inner+'</shape>';
  const solid=k=>'<solid android:color="'+color(k)+'"/>';
  for(const k of ['shopping','kitchen','meals','nutrition'])draw('bg_'+k,shape(solid(k)));
  draw('bg_water',shape('<gradient android:angle="315" android:startColor="'+color('water_a')+'" android:centerColor="'+color('water_b')+'" android:endColor="'+color('water_c')+'"/>'));
  // Shopping count column: only its outer corners round, per reading direction.
  draw('block_l',shape(solid('block'),'<corners android:topLeftRadius="@dimen/sig_radius" android:bottomLeftRadius="@dimen/sig_radius" android:topRightRadius="0dp" android:bottomRightRadius="0dp"/>'));
  draw('block_r',shape(solid('block'),'<corners android:topRightRadius="@dimen/sig_radius" android:bottomRightRadius="@dimen/sig_radius" android:topLeftRadius="0dp" android:bottomLeftRadius="0dp"/>'));
  draw('block_t',shape(solid('block'),'<corners android:topLeftRadius="@dimen/sig_radius" android:topRightRadius="@dimen/sig_radius" android:bottomLeftRadius="0dp" android:bottomRightRadius="0dp"/>'));
  draw('pill_lemon',shape(solid('lemon'),'<corners android:radius="18dp"/>'));
  draw('pill_wait',shape('<solid android:color="'+color('ghost')+'"/><stroke android:width="1dp" android:color="#8CF8E45C"/>','<corners android:radius="18dp"/>'));
  draw('pill_ghost',shape(solid('ghost'),'<corners android:radius="18dp"/>'));
  draw('tag',shape(solid('lemon'),'<corners android:radius="10dp"/>'));
  draw('disc_ghost','<shape '+ns+' android:shape="oval">'+solid('ghost')+'</shape>');
  draw('disc_lemon','<shape '+ns+' android:shape="oval">'+solid('lemon')+'</shape>');
  draw('disc_accent','<shape '+ns+' android:shape="oval">'+solid('accent')+'</shape>');
  draw('chip_amber',shape(solid('amber'),'<corners android:radius="14dp"/>'));
  draw('chip_accent',shape(solid('accent'),'<corners android:radius="14dp"/>'));
  draw('tile_amber',shape(solid('amber'),'<corners android:radius="18dp"/>'));
  draw('tile_accent',shape(solid('accent'),'<corners android:radius="18dp"/>'));
  draw('rule','<shape '+ns+'>'+solid('rule')+'<size android:height="1dp"/></shape>');
  draw('meals_rule','<shape '+ns+'>'+solid('meals_rule')+'<size android:height="1dp"/></shape>');
  for(const k of ['energy','protein','fibre'])draw('dot_'+k,'<shape '+ns+' android:shape="oval">'+solid(k)+'<size android:width="7dp" android:height="7dp"/></shape>');
  for(const [k,[p,tone]] of Object.entries(icons)){
    let xml=vector(stroke(paths[p],color(tone),p==='blank'?1.6:k==='plus_pill'?2.2:1.8),k==='undo'||k==='retry'||k==='arrow'||k==='back');
    if(k==='plus_pill'||k==='retry')xml=xml.replace('android:width="24dp" android:height="24dp"','android:width="16dp" android:height="16dp"');
    put('res/drawable/sig_'+k+'_icon'+suffix+'.xml',xml);
  }
  put('res/drawable/sig_tick_icon'+suffix+'.xml',vector('<path android:pathData="M12,3 A9,9 0,1 1,11.99,3 Z" android:fillColor="'+color('market')+'"/>'+stroke('M7.5,12.4 L10.6,15.4 L16.5,9',color('shopping'),2.4)));
  // Neutral fallback when a planned recipe has no authorized photo.
  draw('dish_fallback_small','<layer-list '+ns+'><item><shape><corners android:radius="7dp"/>'+solid('meals_fallback')+'</shape></item><item android:gravity="center" android:width="14dp" android:height="14dp" android:drawable="@drawable/sig_meals_mark_icon'+suffix+'"/></layer-list>');
  draw('dish_fallback','<layer-list '+ns+'><item><shape><corners android:radius="16dp"/>'+solid('meals_fallback')+'</shape></item><item android:gravity="center" android:width="28dp" android:height="28dp" android:drawable="@drawable/sig_meals_mark_icon'+suffix+'"/></layer-list>');

  for(const lang of ['en','ar']){
   const ar=lang==='ar', ls=ar?'_ar':'';
   const [regular,medium]=fonts[lang];
   for(const kind of Object.keys(headings))for(const variant of ['wide','small','tall','split','idle','preview']){
    if(variant==='preview' && dark)continue;
    // Tall (3 × 3 and up) gets its own composition where a stretched 3 × 2 layout would leave dead space.
    if(variant==='split' && kind!=='water')continue;
    const split=variant==='split';
    const tall=variant==='tall'||split;
    const small=variant==='small', preview=variant==='preview', idle=variant==='idle';
    const water=kind==='water', shop=kind==='shopping', kitchen=kind==='kitchen', meals=kind==='meals';
    function txt(k,role,tone,a='',w=fill,h=auto,lines=1){
     const [baseSize,strong]=type[role];
     const tallSize={title:19,primary:18,secondary:15,meta:14,tag:14};
     const normalSize={title:15,primary:15,secondary:13,meta:12,tag:12};
     const sp=(small?undefined:(tall?tallSize:normalSize)[role])??baseSize;
     const example=idle?'android:text="@string/'+(k==='name'?'sig_'+kind+'_name':'widget_start')+'"':
       preview && (k==='name'||k in sample[kind])?'android:text="@string/sig_'+kind+'_'+k+'"':'';
     const align=/android:gravity="center"/.test(a)?'center':'viewStart';
     return tag('TextView',k,dim(w,h)+' android:textAlignment="'+align+'" android:ellipsize="end" android:maxLines="'+lines+'" android:includeFontPadding="false" android:fontFamily="'+(strong?medium:regular)+'" android:textSize="'+sp+'sp" '+(ar?'':'android:fontFeatureSettings="tnum" ')+'android:textColor="'+color(tone)+'" '+example+' '+(ar?a.replace(/android:letterSpacing="[^"]*"/g,''):a));
    }
    function img(k,src,w,h=w,a=''){
     const example=preview && /^(ring|bar|rings|photo[0-2])$/.test(k);
     const s=example?'android:src="@drawable/sig_example_'+k+'"':src?'android:src="@drawable/sig_'+src+'"':'';
     // Picker photos are full recipe images, so they crop; live photos arrive pre-cropped.
     return tag('ImageView',k,dim(w,h)+' '+s+' '+(example && /^photo/.test(k)?a.replace('fitXY','centerCrop'):a));
    }
    const icon=(k,src,size,a='')=>img(k,src+'_icon'+suffix,dp(size),dp(size),a);
    const bg=k=>'android:background="@drawable/sig_'+k+suffix+'"';
    const pad=small?10:tall?12:kind==='nutrition' && ar?9:13;
    const root=(body,a='',padded=true)=>col('root',body,ns+' android:contentDescription="@string/sig_'+kind+'_name" '+bg('bg_'+kind)+' android:clipToOutline="true" android:layoutDirection="'+(ar?'rtl':'ltr')+'" '+(padded?'android:padding="'+dp(pad)+'" ':'')+a,fill,fill);
    const header=(tone,iconKey,right='',h=0)=>row('top',icon('icon',iconKey,tall?21:16)+txt('name','title',tone,start(6)+' '+weight,'0dp')+right,mid,fill,h?dp(h):auto);
    let body;
    if(tall && kind==='water'){
     // One large ring holds the reading; the remaining amount sits under it.
     const amount=txt('amount','value','night','android:gravity="center" android:paddingHorizontal="12dp" android:drawableStart="@drawable/sig_plus_pill_icon'+suffix+'" android:drawablePadding="5dp" '+bg('pill_lemon')+' android:layout_gravity="start|center_vertical"',fill,'46dp');
     const undo=row('undo',img('undo_icon','undo_icon'+suffix,'23dp','23dp')+
       txt('undo_text','secondary','water_ink',start(4),auto),mid+' android:gravity="center" '+bg('pill_ghost')+' '+start(8),'88dp','46dp');
     const actions=row('actions',frame('drink',amount,weight,'0dp','48dp')+undo,mid,fill,'48dp');
     const inner=col('',row('',txt('metric','hero','water_ink',(ar?'':'android:letterSpacing="-0.03" '),auto)+txt('unit','value','water_sub',start(4)+' android:paddingBottom="4dp"',auto),'android:gravity="bottom|center_horizontal"',auto,auto)+txt('goal','secondary','water_sub',top(4)+' android:gravity="center"',auto),'android:gravity="center" android:layout_gravity="center"',auto,auto);
     const ring=frame('ringbox',img('ring','','140dp','140dp','android:layout_gravity="center" android:scaleType="fitCenter"')+inner,'android:layout_gravity="center"','140dp','140dp');
     const remaining=txt('left','secondary','water_sub','android:gravity="center" '+top(6)+' android:layout_marginBottom="4dp"');
     if(split){
      const controls=col('',remaining+frame('drink',amount,top(10),fill,'52dp')+
       undo.replace('android:layout_marginStart="8dp"','android:layout_marginTop="12dp" android:layout_gravity="center_horizontal"'),
       mid+' '+weight,'0dp',fill);
      body=root(header('water_sub','water')+row('',ring+controls,mid+' '+weight,fill,'0dp'));
     }else body=root(header('water_sub','water')+frame('',ring,weight,fill,'0dp').replace('<FrameLayout  ','<FrameLayout android:foregroundGravity="center" ')+txt('left','secondary','water_sub','android:gravity="center" '+top(6)+' android:layout_marginBottom="4dp"')+actions);
    }else if(tall && kind==='kitchen'){
     // Two colour tiles carry the counts, so the height becomes the composition.
     const add=frame('add',img('','plus_white_icon'+suffix,'28dp','28dp',bg('disc_accent')+' android:padding="7dp" android:layout_gravity="end|center_vertical"'),'','40dp','40dp');
     // Two horizontal alert strips keep each count adjacent to its category and detail.
     const tile=i=>{
      const ink=i?'white':'amber_ink', sub=i?'accent_sub':'amber_sub';
      const totals=col('',icon('',i?'stock':'expiry',22,'android:layout_gravity="center_horizontal"')+
       txt('count'+i,'hero',ink,'android:gravity="center"'),'android:gravity="center"','66dp',fill);
      const copy=col('',txt('label'+i,'title',ink,'',fill,auto,2)+
       txt('sub'+i,'secondary',sub,top(3),fill,auto,2)+txt('note'+i,'meta',sub,top(2)),
       mid+' '+start(8)+' '+weight,'0dp',fill);
      return row('line'+i,totals+copy,bg(i?'tile_accent':'tile_amber')+' android:paddingHorizontal="9dp" '+weight+(i?' '+top(10):''),fill,'0dp');
     };
     const empty=col('empty',txt('emptytitle','value','text','android:textSize="16sp"')+txt('emptybody','secondary','subtle',top(5)+' android:lineSpacingExtra="2dp"',fill,auto,4),'android:visibility="gone" android:gravity="center_vertical" '+weight,fill,'0dp');
     body=root(header('text','kitchen',add,40)+col('rows',tile(0)+tile(1),top(8)+' '+weight,fill,'0dp')+empty);
    }else if(tall && kind==='meals'){
     // The photo takes the spare height; the day's other meals follow underneath.
     const photo=frame('feature',img('photo0','dish_fallback'+suffix,fill,fill,'android:scaleType="fitXY"')+txt('period0','tag','night','android:layout_gravity="start|top" android:layout_margin="8dp" android:paddingHorizontal="8dp" android:gravity="center" '+bg('tag')+' android:minHeight="26dp"',auto,auto),weight,fill,'0dp');
     const mini=i=>col('tile'+i,img('','meals_rule'+suffix,fill,'1dp')+row('',img('photo'+i,'dish_fallback_small'+suffix,'38dp','38dp','android:scaleType="fitXY"')+txt('period'+i,'meta','meals_sub',start(8),auto)+txt('recipe'+i,'primary','meals_ink',start(8)+' '+weight,'0dp',auto,2),mid+' '+top(6),fill,auto),top(6),fill,auto);
     body=root(col('tile0',photo+txt('recipe0','value','meals_ink',top(6)+' android:textSize="22sp"',fill,auto,2)+txt('serv0','secondary','meals_sub',top(3)),weight,fill,'0dp')+mini(1)+mini(2));
    }else if(tall && kind==='nutrition'){
     // Rings become the hero; the three readings sit in one row beneath them.
     const cell=i=>col('tile'+i,row('',img('dot'+i,'dot_'+['energy','protein','fibre'][i]+suffix,'7dp','7dp')+txt('metric'+i,'meta','subtle',start(4),auto),'android:gravity="center"',auto,auto)+
       txt('pct'+i,'value','text','android:gravity="center" android:textSize="18sp" '+top(3),fill)+txt('sub'+i,'meta','subtle','android:gravity="center" '+top(1),fill,auto,2),'android:gravity="center_horizontal" '+weight,'0dp',auto);
     body=root(header('text','nutrition')+frame('',img('rings','','140dp',fill,'android:layout_gravity="center" android:scaleType="fitCenter"'),weight,fill,'0dp')+row('rows',cell(0)+cell(1)+cell(2),top(10),fill,auto));
    }else if(idle){
     const ink=water?'water_ink':meals?'meals_ink':'text', sub=water?'water_sub':meals?'meals_sub':'subtle';
     body=root(col('top',icon('',kind,26)+space(fill,'10dp')+txt('name','value',ink)+space(fill,'6dp')+txt('value','secondary',sub,'android:lineSpacingExtra="2dp"',fill,auto,4),mid,fill,fill));
    }else if(water){
     const amount=txt('amount','value','night','android:gravity="center" android:paddingHorizontal="'+(small?10:16)+'dp" android:drawableStart="@drawable/sig_plus_pill_icon'+suffix+'" android:drawablePadding="5dp" '+bg('pill_lemon')+' android:layout_gravity="'+(small?'center':'start|center_vertical')+'"',small?fill:auto,'36dp');
     const drink=frame('drink',amount,weight,'0dp','48dp');
     const undo=frame('undo',img('undo_icon','undo_icon'+suffix,'36dp','36dp',bg('disc_ghost')+' android:padding="9dp" android:layout_gravity="center"'),start(4),'48dp','48dp');
     const intake=row('',txt('metric',small?'heroC':'hero','water_ink','android:letterSpacing="-0.03"',auto)+txt('unit','value','water_sub',start(4)+' android:paddingBottom="4dp"',auto),'android:gravity="bottom"',fill,auto);
     const goal=txt('goal','secondary','water_sub',top(1));
     const actions=row('actions',drink+undo,mid,fill,'48dp');
     if(small){
      body=root(header('water_sub','water')+grow(false)+intake+goal+img('bar','',fill,'6dp',top(ar?7:10)+' android:layout_marginBottom="'+(ar?4:6)+'dp" android:scaleType="fitXY"')+actions);
     }else{
      const ring=frame('ringbox',img('ring','','88dp','88dp')+txt('ratio','value','water_ink','android:gravity="center" android:textSize="19sp"',fill,fill),start(10),'88dp','88dp');
      body=root(header('water_sub','water')+row('reading',col('',intake+goal,weight,'0dp',auto)+ring,mid+' '+weight,fill,'0dp')+actions);
     }
    }else if(shop){
     const lines=preview?3:small?3:5;
     const line=i=>row('line'+i,icon('mark'+i,'blank',tall?26:preview?21:19)+icon('tick'+i,'tick',tall?26:19,'android:visibility="gone"')+
       txt('label'+i,'primary','text',start(9)+' '+weight,'0dp')+txt('sub'+i,'secondary','subtle',start(6),auto),mid+' '+weight,fill,'0dp');
     const list=rep(lines,i=>(i?img('rule'+i,'rule'+suffix,fill,'1dp'):'')+line(i));
     const empty=txt('empty','secondary','subtle','android:visibility="gone" android:gravity="center_vertical" android:lineSpacingExtra="2dp"',fill,'0dp',3).replace('android:layout_height="0dp"','android:layout_height="0dp" '+weight);
     const add=(size,box)=>frame('add',img('','plus_night_icon'+suffix,dp(size),dp(size),bg('disc_lemon')+' android:padding="'+dp(size/4)+'" android:layout_gravity="'+(small?'center':'start|bottom')+'"'),'',dp(box),dp(box));
     if(small||tall||preview){
      const band=row('total',txt('metric','heroC','block_ink','android:textSize="30sp"',auto)+col('',txt('name','title','block_sub',small?'android:textSize="12sp"':'')+txt('left','secondary','block_ink'),start(8)+' '+weight,'0dp')+add(tall?40:30,tall?50:40),mid+' '+bg('block_t')+' android:paddingStart="12dp" android:paddingEnd="6dp" android:paddingVertical="4dp"',fill,auto);
      body=root(band+col('rows',list+empty,weight+' android:paddingHorizontal="12dp" android:paddingTop="2dp"',fill,'0dp')+txt('more','meta','subtle','android:paddingHorizontal="12dp" android:paddingBottom="9dp" android:paddingTop="2dp"'),'',false);
     }else{
      const block=col('total',icon('icon','shopping',16)+txt('name','meta','block_sub',top(6)+' android:textSize="11.5sp"')+txt('metric','hero','block_ink','android:textSize="40sp" android:letterSpacing="-0.04" '+top(4),fill)+txt('left','meta','block_sub','android:textSize="11.5sp"')+grow(false)+add(34,42),bg(ar?'block_r':'block_l')+' android:paddingStart="12dp" android:paddingEnd="8dp" android:paddingTop="'+(ar?10:14)+'dp" android:paddingBottom="6dp"','78dp',fill);
      body=root(row('',block+col('rows',list+empty+txt('more','meta','subtle',top(2)),weight+' android:paddingStart="12dp" android:paddingEnd="12dp" android:paddingTop="6dp" android:paddingBottom="10dp"','0dp',fill),'',fill,fill),'',false);
     }
    }else if(kitchen){
     const chip=small?38:44;
     const add=frame('add',img('','plus_white_icon'+suffix,'28dp','28dp',bg('disc_accent')+' android:padding="7dp" android:layout_gravity="end|center_vertical"'),'','40dp','40dp');
     const line=i=>row('line'+i,txt('count'+i,'value',i?'white':'amber_ink','android:gravity="center" android:textAlignment="center" android:textSize="'+(small?19:22)+'sp" '+bg(i?'chip_accent':'chip_amber'),dp(chip),dp(chip))+
       col('',txt('label'+i,'title','text')+txt('sub'+i,'secondary','subtle',top(2)+' android:textSize="11.5sp"')+(small?'':txt('note'+i,'meta','note',top(1)+' android:textSize="10.5sp"')),start(10)+' '+weight,'0dp')+
       (small?'':icon('arrow'+i,'arrow',14,start(4))),mid+' '+weight,fill,'0dp');
     const empty=col('empty',txt('emptytitle','value','text','android:textSize="16sp"')+txt('emptybody','secondary','subtle',top(5)+' android:lineSpacingExtra="2dp"',fill,auto,3),'android:visibility="gone" android:gravity="center_vertical" '+weight,fill,'0dp');
     body=root(header('text','kitchen',add,40)+col('rows',line(0)+img('divider','rule'+suffix,fill,'1dp')+line(1),weight,fill,'0dp')+empty);
    }else if(meals){
     if(small){
      const photo=frame('',img('photo0','dish_fallback'+suffix,fill,fill,'android:scaleType="fitXY"')+txt('period0','tag','night','android:layout_gravity="start|top" android:layout_margin="7dp" android:paddingHorizontal="8dp" android:gravity="center" '+bg('tag')+' android:minHeight="20dp"',auto,auto),weight,fill,'0dp');
      body=root(col('tile0',photo+txt('recipe0','value','meals_ink',top(9)+' android:textSize="16.5sp"',fill,auto,2)+txt('serv0','secondary','meals_sub',top(3)),'',fill,fill));
     }else{
      const mini=i=>col('tile'+i,img('','meals_rule'+suffix,fill,'1dp')+row('',img('photo'+i,'dish_fallback_small'+suffix,'24dp','24dp','android:scaleType="fitXY"')+col('',txt('period'+i,'meta','meals_sub','android:textSize="10.5sp"')+txt('recipe'+i,'secondary','meals_ink',top(1),fill,auto,1),start(8)+' '+weight,'0dp'),mid+' '+top(6),fill,auto),top(6),fill,auto);
      const head=col('tile0',txt('period0','tag','night','android:paddingHorizontal="8dp" android:gravity="center" '+bg('tag')+' android:minHeight="20dp"',auto,auto)+txt('recipe0','value','meals_ink',top(8)+' android:textSize="18sp" android:lineSpacingExtra="1dp"',fill,auto,2)+txt('serv0','secondary','meals_sub',top(3)),'',fill,auto);
      body=root(row('',frame('feature',img('photo0','dish_fallback'+suffix,fill,fill,'android:scaleType="fitXY"'),'','86dp',fill)+col('',head+grow(false)+rep(4,i=>mini(i+1).replace('android:id="@+id/widget_tile'+(i+1)+'"','android:id="@+id/widget_tile'+(i+1)+'"'+(preview&&i>1?' android:visibility="gone"':''))),start(12)+' '+weight,'0dp',fill),'',fill,fill));
     }
    }else{
     const legend=i=>col('tile'+i,row('',img('dot'+i,'dot_'+['energy','protein','fibre'][i]+suffix,'7dp','7dp')+txt('metric'+i,'meta','subtle',start(6)+' android:textSize="11.5sp" '+weight,'0dp'),mid)+
       row('',txt('pct'+i,'value','text','',auto)+txt('sub'+i,'meta','subtle',start(3)+' android:textSize="11.5sp" '+weight,'0dp'),'android:gravity="bottom" android:layout_marginStart="13dp"'),'',fill,auto);
     if(small){
      const lead=col('tile0',row('',img('dot0','dot_energy'+suffix,'7dp','7dp')+txt('metric0','meta','subtle',start(6)+' android:textSize="11.5sp"'),mid)+txt('pct0','hero','text','android:textSize="20sp" '+top(2))+txt('sub0','meta','subtle',top(1)),start(10)+' '+weight,'0dp',auto);
      const line=i=>row('tile'+i,img('dot'+i,'dot_'+['energy','protein','fibre'][i]+suffix,'7dp','7dp')+txt('metric'+i,'meta','subtle',start(6)+' android:textSize="11.5sp" '+weight,'0dp')+txt('pct'+i,'value','text','android:textSize="14sp"',auto)+txt('sub'+i,'meta','subtle',start(3)+' android:textSize="11sp"',auto),mid,fill,auto);
      body=root(header('text','nutrition')+row('',img('rings','','54dp','54dp')+lead,mid+' '+top(8),fill,auto)+grow(false)+col('',line(1)+space(fill,'7dp')+line(2),'',fill,auto));
     }else{
      const gap=ar?'0dp':'6dp';
      body=root(header('text','nutrition')+row('rows',img('rings','','96dp','96dp')+col('',legend(0)+space(fill,gap)+legend(1)+space(fill,gap)+legend(2),start(12)+' '+weight,'0dp',auto),mid+' '+weight,fill,'0dp'));
     }
    }
    const name=preview?'preview_'+kind:idle?'idle_'+kind:split?'bento_water_split':tall?'bento_'+kind+'_tall':small?'bento_'+(water?'compact':kind+'_small'):'bento_'+kind;
    if(preview){
     put('res/'+(ar?'layout-ar':'layout')+'/'+name+'.xml',body);
     continue;
    }
    put('res/layout/'+name+ls+suffix+'.xml',body);
    // Let the launcher re-inflate the right colours on a system theme change, even if the app process has died.
    put('res/'+(dark?'layout-night':'layout')+'/'+name+ls+'_system.xml',body);
   }
  }
 }
};
