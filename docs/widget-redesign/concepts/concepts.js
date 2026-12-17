/* REMI SIGNATURE — three concept families rendered from one sample dataset.
   Every element maps to a RemoteViews primitive: LinearLayout/FrameLayout, TextView,
   ImageView (vector drawable or a small Canvas bitmap), shape drawables. Nothing here
   depends on blur, backdrop filters or a full-widget bitmap. */
(function(){
const IMG='../../../mobile-app/assets/food/recipes/';
const DIG='٠١٢٣٤٥٦٧٨٩';
const loc=(s,L)=>L==='ar'?String(s).replace(/[0-9]/g,d=>DIG[d]).replace(/,/g,'٬').replace(/\./g,'٫').replace(/%/g,'٪'):String(s);
const N=(v,L)=>loc(Number(v).toLocaleString('en-US'),L);
const t=(en,ar,L)=>L==='ar'?ar:en;

/* ---- one sample day, identical in every concept ---- */
const D={
 water:{total:1250,goal:2000,add:250},
 shop:{left:5,rows:[
  {en:'Tomatoes',ar:'طماطم',q:['1 kg','١ كجم']},
  {en:'Whole milk',ar:'حليب كامل الدسم',q:['2 L','٢ لتر']},
  {en:'Eggs',ar:'بيض',q:['12 pcs','١٢ قطعة'],done:true},
  {en:'Pita bread',ar:'عيش بلدي',q:['6 pcs','٦ أرغفة']},
 ],more:2},
 kitchen:{exp:2,expItem:['Yogurt · Fri','زبادي · الجمعة'],expSrc:['Recorded date','تاريخ مسجّل'],
  low:3,lowItem:['Rice, olive oil','أرز، زيت زيتون'],lowMore:['+1 more','+١ آخر']},
 meals:[
  {p:['Breakfast','الفطور'],r:['Ful medames','فول مدمس'],s:['2 servings','حصتان'],img:'eg-ful-medames.webp'},
  {p:['Lunch','الغداء'],r:['Koshari','كشري'],s:['3 servings','٣ حصص'],img:'eg-koshari.webp',next:true},
  {p:['Dinner','العشاء'],r:['Egyptian kebab','كباب مصري'],s:['2 servings','حصتان'],img:'eg-kebab.webp'},
 ],
 nut:[
  {k:'energy',n:['Energy','الطاقة'],v:1240,g:2000,u:['kcal','سعرة']},
  {k:'protein',n:['Protein','البروتين'],v:45,g:60,u:['g','جم']},
  {k:'fibre',n:['Fibre','الألياف'],v:12,g:0,u:['g','جم']},
 ]
};
const pct=(v,g)=>g>0?v/g:-1;
const P=(v,g,L)=>loc(Math.round(v/g*100)+'%',L);

/* ---- original monoline icon set (shared 24-unit grid; same paths as the native resources) ---- */
const PATHS={
 water:'M12,2.5 C9,7 5,10.8 5,15 A7,7 0,0 0,19 15 C19,10.8 15,7 12,2.5 Z',
 basket:'M3,9.5 H21 L18.6,19 Q18.3,20 17.2,20 H6.8 Q5.7,20 5.4,19 Z M7,9.5 L10.5,4 M17,9.5 L13.5,4',
 fridge:'M6,21 V5 Q6,3 8,3 H16 Q18,3 18,5 V21 Z M6,10 H18 M9,6 V7.5 M9,13 V15.5',
 dish:'M3,16.5 H21 M4.5,16.5 A7.5,7.5 0,0 1,19.5 16.5 M12,9 V7 M4,19.5 H20',
 pulse:'M3,12 H7.5 L9.5,8 L13,16 L15,12 H21',
 plus:'M12,5.5 V18.5 M5.5,12 H18.5',
 undo:'M9,5 L4.5,9.5 L9,14 M5,9.5 H14 A5,5 0,0 1,14 19.5 H10',
 clock:'M20.5,12 A8.5,8.5 0,1 1,3.5 12 A8.5,8.5 0,1 1,20.5 12 M12,7.5 V12 L15,13.8',
 box:'M4,7.5 L12,3.5 L20,7.5 V16.5 L12,20.5 L4,16.5 Z M4,7.5 L12,11.5 L20,7.5 M12,11.5 V20.5',
 check:'M7,12.5 L10.5,16 L17,8.5',
 chev:'M9.5,6 L15.5,12 L9.5,18', chevr:'M14.5,6 L8.5,12 L14.5,18',
 leaf:'M5,19 C3,9 10,4 20,4 C20,14 14,20 5,19 Z M5,19 C9,14 12,11 16,8',
 bolt:'M13,3 L6,13.5 H11.5 L10.5,21 L18,10 H12.5 Z',
 egg:'M12,3 C8.5,3 5.5,9 5.5,13.5 A6.5,6.5 0,0 0,18.5 13.5 C18.5,9 15.5,3 12,3 Z',
 drop2:'M12,4 C10,7.5 7,10 7,13.5 A5,5 0,0 0,17 13.5 C17,10 14,7.5 12,4 Z',
 grain:'M12,21 V9 M12,9 C9,8 8,5 8,3 C10,3.5 12,5.5 12,9 Z M12,9 C15,8 16,5 16,3 C14,3.5 12,5.5 12,9 Z M12,14 C9,13 8,10.5 8,9 M12,14 C15,13 16,10.5 16,9',
 cloud:'M7,18 H17 A4,4 0,0 0,17 10 A5.5,5.5 0,0 0,6.5 11 A3.5,3.5 0,0 0,7 18 Z M4,4 L20,20',
 lock:'M7,11 V8 A5,5 0,0 1,17 8 V11 M5.5,11 H18.5 V20 H5.5 Z',
 user:'M12,12 A4,4 0,1 0,12 4 A4,4 0,1 0,12 12 Z M4.5,20.5 C5.5,16.5 8.5,15 12,15 C15.5,15 18.5,16.5 19.5,20.5',
 retry:'M19,12 A7,7 0,1 1,16.5 6.6 M19,4.5 V8.5 H15'
};
function I(name,color,size=16,sw=1.7,fill='none'){
 return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${PATHS[name]}" fill="${fill}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
/* Canvas-drawn on device (Ink.arc). Rings are never mirrored in RTL: a clock-sweep reads the same in both. */
function ring(size,sw,p,col,track,inner=''){
 const r=(size-sw)/2,c=2*Math.PI*r,h=size/2;
 return `<div style="position:relative;width:${size}px;height:${size}px;flex:none"><svg width="${size}" height="${size}" style="display:block">
 ${track?`<circle cx="${h}" cy="${h}" r="${r}" fill="none" stroke="${track}" stroke-width="${sw}"/>`:''}
 ${p>0?`<circle cx="${h}" cy="${h}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c*Math.min(p,1)} ${c}" transform="rotate(-90 ${h} ${h})"/>`:''}
 </svg>${inner?`<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">${inner}</div>`:''}</div>`;
}
/* Bars fill from the reading start, so Arabic fills right-to-left automatically. */
const bar=(p,col,track,h=4,extra='')=>`<div class="bar" style="height:${h}px;background:${track};${extra}"><i style="width:${Math.min(p,1)*100}%;background:${col}"></i></div>`;
const photo=(file,w,h,r)=>`<img class="img" src="${IMG+file}" alt="" style="width:${w}px;height:${h}px;border-radius:${r}px">`;
const chev=(L,col,s=14)=>I(L==='ar'?'chevr':'chev',col,s,1.8);
const W=(s,L,style,inner,extra='')=>`<div class="w ${s}" lang="${L}" dir="${L==='ar'?'rtl':'ltr'}" style="${style}" ${extra}>${inner}</div>`;

/* =====================================================================
   A — QUIET LUXURY: one warm-ivory family, hairlines, linear data, restraint.
   ===================================================================== */
const A_T={
 light:{ink:'#1C2135',sec:'#6A6F80',hair:'rgba(28,33,53,.10)',edge:'inset 0 0 0 1px rgba(28,33,53,.06)',lemon:'#F8E45C',lemonInk:'#1C2135',
  water:{bg:'#F2F5FB',acc:'#1734BE',soft:'#DCE3F5'},shop:{bg:'#F3F4EC',acc:'#2E5B43',soft:'#DFE6D9'},
  kitchen:{bg:'#FBF7EE',amber:'#A2611B',cobalt:'#1734BE'},meals:{bg:'#FFFDF4',soft:'#F2EEE2',acc:'#1734BE'},
  nut:{bg:'#F5F2F8',track:'#E2DDEA',energy:'#1734BE',protein:'#C81E74',fibre:'#218C50'}},
 dark:{ink:'#F1EDE2',sec:'#A0A4B5',hair:'rgba(241,237,226,.12)',edge:'inset 0 0 0 1px rgba(241,237,226,.06)',lemon:'#EFDB5A',lemonInk:'#14182C',
  water:{bg:'#0F1531',acc:'#9AB0FF',soft:'#26305A'},shop:{bg:'#101B18',acc:'#93D1AC',soft:'#1D2E28'},
  kitchen:{bg:'#1A1713',amber:'#E8B06A',cobalt:'#9AB0FF'},meals:{bg:'#13152A',soft:'#1E2140',acc:'#9AB0FF'},
  nut:{bg:'#15132A',track:'#2B2945',energy:'#8EA6FF',protein:'#FF7DB4',fibre:'#6BD49A'}}
};
const A={
 lab(T,L,txt,col){return `<span class="caps" style="font-size:${L==='ar'?12:10.5}px;letter-spacing:.13em;text-transform:uppercase;font-weight:500;color:${col||T.sec}">${txt}</span>`},
 head(T,L,icon,col,txt,right=''){return `<div class="fx gap6" style="height:18px">${I(icon,col,15,1.6)}${A.lab(T,L,txt)}<div class="sp"></div>${right}</div>`},
 add(T,col,s=26){return `<span class="btn-c tap" style="width:${s}px;height:${s}px;box-shadow:inset 0 0 0 1px ${T.hair}">${I('plus',col,14,1.7)}</span>`},
 water(s,L,th){const T=A_T[th],c=T.water,d=D.water,p=pct(d.total,d.goal),C=s==='c';
  const hero=`<div class="num" style="color:${T.ink};font-size:${C?34:40}px;font-weight:400;letter-spacing:-.03em;line-height:1">${N(d.total,L)}<span style="font-size:${C?13:15}px;font-weight:500;letter-spacing:0;color:${T.sec};margin-inline-start:4px">${t('ml','مل',L)}</span></div>`;
  const goal=`<div style="font-size:12px;color:${T.sec};margin-top:6px">${t('of','من',L)} ${loc('2',L)} ${t('L','لتر',L)} · <span style="color:${c.acc};font-weight:500">${P(d.total,d.goal,L)}</span></div>`;
  const actions=`<div class="fx gap8"><span class="pill tap" style="height:34px;padding:0 ${C?12:16}px;background:${T.lemon};color:${T.lemonInk};font-size:13.5px;${C?'flex:1':''}">${I('plus',T.lemonInk,13,2)}${N(d.add,L)} ${t('ml','مل',L)}</span><span class="btn-c tap" style="width:34px;height:34px;box-shadow:inset 0 0 0 1px ${T.hair}" title="Undo">${I('undo',T.ink,15,1.6)}</span></div>`;
  if(C) return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad">${A.head(T,L,'water',c.acc,t('Hydration','الماء',L))}<div class="sp"></div>${hero}${goal}<div style="margin:10px 0 12px">${bar(p,c.acc,c.soft,3)}</div>${actions}</div>`);
  const gauge=`<div style="position:relative;width:20px;height:104px;border-radius:10px;background:${c.soft};overflow:hidden;flex:none"><i style="position:absolute;left:0;right:0;bottom:0;height:${p*100}%;background:${c.acc};border-radius:10px"></i>${[.25,.5,.75].map(f=>`<i style="position:absolute;left:5px;right:5px;bottom:${f*100}%;height:1px;background:${th==='dark'?'rgba(255,255,255,.35)':'rgba(255,255,255,.7)'}"></i>`).join('')}</div>`;
  return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad">${A.head(T,L,'water',c.acc,t('Hydration','الماء',L))}<div class="fx gap12 fx1" style="align-items:center"><div class="col fx1">${hero}${goal}</div>${gauge}</div>${actions}</div>`);
 },
 shop(s,L,th){const T=A_T[th],c=T.shop,d=D.shop,C=s==='c',rows=d.rows.slice(0,C?3:4);
  const top=`<div class="fx gap10" style="margin-bottom:6px"><div class="num" style="font-size:${C?30:34}px;font-weight:400;letter-spacing:-.03em;line-height:1;color:${T.ink}">${N(d.left,L)}</div><div class="col fx1">${A.lab(T,L,t('Shopping','التسوق',L))}<span style="font-size:12px;color:${T.sec};margin-top:2px">${t('left to buy','متبقية للشراء',L)}</span></div>${A.add(T,c.acc)}</div>`;
  const list=rows.map((r,i)=>`<div class="fx gap8 tap" style="height:${C?27:24}px;${i?`border-top:1px solid ${T.hair}`:''}">${r.done?`<span class="btn-c" style="width:16px;height:16px;background:${c.acc}">${I('check',c.bg,12,2.4)}</span>`:`<span class="btn-c" style="width:16px;height:16px;box-shadow:inset 0 0 0 1.3px ${c.acc}"></span>`}<span class="fx1 ell" style="font-size:13px;color:${r.done?T.sec:T.ink};${r.done?'text-decoration:line-through;text-decoration-color:'+T.sec:''}">${r[L]}</span>${C?'':`<span class="num" style="font-size:11.5px;color:${T.sec}">${loc(r.q[L==='ar'?1:0],L)}</span>`}</div>`).join('');
  const more=`<div style="font-size:11.5px;color:${T.sec};margin-top:auto;padding-top:2px">+${N(C?d.more+1:d.more,L)} ${t('more','أخرى',L)}</div>`;
  return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad">${top}<div class="col">${list}</div>${more}</div>`);
 },
 kitchen(s,L,th){const T=A_T[th],c=T.kitchen,d=D.kitchen,C=s==='c';
  const cell=(icon,col,label,n,item,sub,subTone)=>`<div class="col fx1 tap" style="gap:2px"><div class="fx gap4">${I(icon,col,13,1.7)}${A.lab(T,L,label)}</div><div class="num" style="font-size:${C?26:36}px;font-weight:400;letter-spacing:-.03em;line-height:1.05;color:${T.ink};margin-top:4px">${N(n,L)}</div><div class="ell" style="font-size:12.5px;color:${T.ink};margin-top:2px">${item}</div><div class="ell" style="font-size:11px;color:${subTone||T.sec}">${sub}</div></div>`;
  const head=A.head(T,L,'fridge',c.cobalt,t('Kitchen','المطبخ',L),A.add(T,c.cobalt,24));
  if(C){
   const r=(icon,col,label,n,item)=>`<div class="fx gap10 tap" style="flex:1"><div class="num" style="font-size:28px;font-weight:400;letter-spacing:-.03em;color:${T.ink};width:24px">${N(n,L)}</div><div class="col fx1"><div class="fx gap4">${I(icon,col,12,1.7)}${A.lab(T,L,label)}</div><span class="ell" style="font-size:12px;color:${T.ink};margin-top:2px">${item}</span></div></div>`;
   return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad">${head}<div class="col fx1" style="margin-top:6px">${r('clock',c.amber,t('Expiring','تنتهي قريبًا',L),d.exp,d.expItem[L==='ar'?1:0])}<div class="hair" style="background:${T.hair}"></div>${r('box',c.cobalt,t('Low stock','مخزون قليل',L),d.low,d.lowItem[L==='ar'?1:0])}</div></div>`);
  }
  const i=L==='ar'?1:0;
  return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad">${head}<div class="fx gap12 fx1" style="align-items:stretch;margin-top:12px">${cell('clock',c.amber,t('Expiring','تنتهي قريبًا',L),d.exp,d.expItem[i],d.expSrc[i],c.amber)}<div class="vhair" style="background:${T.hair}"></div>${cell('box',c.cobalt,t('Low stock','مخزون قليل',L),d.low,d.lowItem[i],d.lowMore[i])}</div></div>`);
 },
 meals(s,L,th){const T=A_T[th],c=T.meals,i=L==='ar'?1:0,C=s==='c';
  if(C){const m=D.meals[1];
   return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad tap">${photo(m.img,140,74,14)}<div class="fx gap6" style="margin-top:9px">${A.lab(T,L,m.p[i])}<span style="width:3px;height:3px;border-radius:2px;background:${c.acc}"></span>${A.lab(T,L,t('Next','التالية',L),c.acc)}</div><div style="font-size:16px;font-weight:500;color:${T.ink};margin-top:3px;line-height:1.2">${m.r[i]}</div><div style="font-size:12px;color:${T.sec};margin-top:2px">${m.s[i]}</div></div>`);}
  const rows=D.meals.map(m=>`<div class="fx gap10 tap" style="height:42px;padding:0 6px;margin:0 -6px;border-radius:12px;${m.next?`background:${c.soft}`:''}">${photo(m.img,34,34,10)}<div class="col fx1"><span class="caps" style="font-size:${L==='ar'?11:9.5}px;letter-spacing:.13em;text-transform:uppercase;color:${m.next?c.acc:T.sec};font-weight:500">${m.p[i]}${m.next?' · '+t('Next','التالية',L):''}</span><span class="ell" style="font-size:13.5px;color:${T.ink};margin-top:1px">${m.r[i]}</span></div><span style="font-size:11.5px;color:${T.sec}">${m.s[i]}</span></div>`).join('');
  return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad">${A.head(T,L,'dish',c.acc,t('Today’s meals','وجبات اليوم',L))}<div class="col" style="gap:4px;margin-top:8px">${rows}</div></div>`);
 },
 nut(s,L,th){const T=A_T[th],c=T.nut,i=L==='ar'?1:0,C=s==='c';
  const rows=D.nut.map(m=>{const p=pct(m.v,m.g);
   const val=C?`<span class="num" style="font-size:15px;font-weight:500;color:${T.ink}">${N(m.v,L)}</span><span style="font-size:11px;color:${T.sec};margin-inline-start:3px">${m.u[i]}</span>`
     :`<span class="num" style="font-size:15px;font-weight:500;color:${T.ink}">${N(m.v,L)}</span><span class="num" style="font-size:11.5px;color:${T.sec};margin-inline-start:3px">${m.g?'/ '+N(m.g,L)+' ':''}${m.u[i]}</span>`;
   const under=p>=0?bar(p,c[m.k],c.track,4):`<div style="font-size:10.5px;color:${T.sec};height:4px;line-height:4px;display:flex;align-items:center">${t('No goal set','لا يوجد هدف',L)}</div>`;
   return `<div class="col" style="gap:5px"><div class="fx"><span style="width:6px;height:6px;border-radius:3px;background:${c[m.k]};margin-inline-end:7px"></span><span style="font-size:12.5px;color:${T.ink}">${m.n[i]}</span><div class="sp"></div>${val}</div>${under}</div>`}).join('');
  return W(s,L,`background:${c.bg};box-shadow:${T.edge}`,`<div class="pad tap">${A.head(T,L,'pulse',c.protein,t('Nutrition','التغذية',L))}<div class="col fx1" style="justify-content:space-evenly;margin-top:4px">${rows}</div></div>`);
 }
};

/* =====================================================================
   B — ORGANIC WELLNESS: tinted pastel surfaces, pebble tiles, liquid fill, botanical line.
   ===================================================================== */
const B_T={
 light:{ink:'#1D2434',sec:'#5E6577',lemon:'#F8E45C',lemonInk:'#1D2434',
  water:{bg:'#DCEAF8',ink:'#10234A',sec:'#45608A',fillA:'rgba(84,150,230,.22)',fillB:'rgba(64,132,222,.30)',crest:'rgba(255,255,255,.75)',ghost:'rgba(255,255,255,.62)'},
  shop:{bg:'#E2EBDA',panel:'#FBFAF3',acc:'#2F6B45',hair:'rgba(47,107,69,.12)',leaf:'rgba(47,107,69,.16)'},
  kitchen:{bg:'#F7EEE2',exp:'#F6DCC3',expInk:'#8E4C0F',low:'#E1EBDD',lowInk:'#2A6A43'},
  meals:{bg:'#FBF4EA',chip:'#FFFFFF',acc:'#B0541E'},
  nut:{bg:'#ECE6F5',chip:'rgba(255,255,255,.66)',track:'#DDD5EA',energy:'#1734BE',protein:'#D3247C',fibre:'#218C50',disc:'#E3DDEE'}},
 dark:{ink:'#EEF0F6',sec:'#A5ABBE',lemon:'#EFDB5A',lemonInk:'#14182C',
  water:{bg:'#0D1C35',ink:'#EAF2FF',sec:'#9DB4D8',fillA:'rgba(60,140,255,.16)',fillB:'rgba(60,140,255,.26)',crest:'rgba(150,200,255,.55)',ghost:'rgba(255,255,255,.12)'},
  shop:{bg:'#0F2620',panel:'#16322A',acc:'#8FD4A9',hair:'rgba(143,212,169,.14)',leaf:'rgba(143,212,169,.14)'},
  kitchen:{bg:'#1F1913',exp:'#3B2A19',expInk:'#F1B46E',low:'#1C2E22',lowInk:'#8FD4A9'},
  meals:{bg:'#1B1724',chip:'#2A2436',acc:'#F0A673'},
  nut:{bg:'#1D1830',chip:'rgba(255,255,255,.05)',track:'#332B4A',energy:'#86A2FF',protein:'#FF6FAE',fibre:'#5CD796',disc:'#2B2440'}}
};
const B={
 title(col,txt,size=14){return `<span style="font-size:${size}px;font-weight:500;color:${col}">${txt}</span>`},
 water(s,L,th){const T=B_T[th],c=T.water,d=D.water,p=pct(d.total,d.goal),C=s==='c',w=C?164:248,h=182,y=h*(1-p);
  const wave=`<svg width="${w}" height="${h}" style="position:absolute;inset:0" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
   <path d="M0,${y+6} C${w*.25},${y-6} ${w*.5},${y+14} ${w*.75},${y+2} S${w},${y-4} ${w},${y+4} V${h} H0 Z" fill="${c.fillA}"/>
   <path d="M0,${y+2} C${w*.3},${y+14} ${w*.55},${y-8} ${w*.8},${y+4} S${w},${y+8} ${w},${y+6} V${h} H0 Z" fill="${c.fillB}"/>
   <path d="M0,${y+2} C${w*.3},${y+14} ${w*.55},${y-8} ${w*.8},${y+4} S${w},${y+8} ${w},${y+6}" fill="none" stroke="${c.crest}" stroke-width="1.5"/></svg>`;
  const hero=`<div class="num" style="font-size:${C?34:42}px;font-weight:500;letter-spacing:-.03em;color:${c.ink};line-height:1;margin-top:${C?10:12}px">${N(d.total,L)}<span style="font-size:${C?13:15}px;margin-inline-start:4px;letter-spacing:0;color:${c.sec}">${t('ml','مل',L)}</span></div>
   <div style="font-size:12.5px;color:${c.sec};margin-top:6px">${t('of','من',L)} ${loc('2',L)} ${t('L','لتر',L)} · ${P(d.total,d.goal,L)}</div>`;
  const act=`<div class="fx gap8"><span class="pill tap" style="height:36px;padding:0 ${C?12:16}px;background:${T.lemon};color:${T.lemonInk};font-size:13.5px;${C?'flex:1':''}">${I('plus',T.lemonInk,13,2)}${N(d.add,L)} ${t('ml','مل',L)}</span><span class="btn-c tap" style="width:36px;height:36px;background:${c.ghost}">${I('undo',c.ink,15,1.6)}</span></div>`;
  return W(s,L,`background:${c.bg}`,`${wave}<div class="pad"><div class="fx gap6">${I('drop2',c.ink,15,1.6)}${B.title(c.ink,t('Hydration','الماء',L),13.5)}</div>${hero}<div class="sp"></div>${act}</div>`);
 },
 shop(s,L,th){const T=B_T[th],c=T.shop,d=D.shop,C=s==='c',rows=d.rows.slice(0,3);
  const leaf=`<svg width="70" height="70" viewBox="0 0 24 24" style="position:absolute;top:-6px;inset-inline-end:34px;${L==='ar'?'transform:scaleX(-1)':''}"><path d="${PATHS.leaf}" fill="none" stroke="${c.leaf}" stroke-width=".9" stroke-linecap="round"/></svg>`;
  const top=`<div class="fx gap8" style="position:relative">${B.title(T.ink,t('Shopping','التسوق',L),13.5)}<div class="sp"></div><span class="btn-c tap" style="width:28px;height:28px;background:${c.acc}">${I('plus',c.panel,14,2)}</span></div>
   <div class="fx gap6" style="align-items:baseline;margin:2px 0 8px"><span class="num" style="font-size:${C?28:30}px;font-weight:500;letter-spacing:-.03em;color:${T.ink};line-height:1">${N(d.left,L)}</span><span style="font-size:12px;color:${T.sec}">${t('left to buy','متبقية للشراء',L)}</span></div>`;
  const list=rows.map((r,i)=>`<div class="fx gap8 tap" style="height:24px;${i?`border-top:1px solid ${c.hair}`:''}">${r.done?`<span class="btn-c" style="width:16px;height:16px;background:${c.acc}">${I('check',c.panel,12,2.4)}</span>`:`<span class="btn-c" style="width:16px;height:16px;box-shadow:inset 0 0 0 1.4px ${c.acc}"></span>`}<span class="fx1 ell" style="font-size:13px;color:${r.done?T.sec:T.ink};${r.done?'text-decoration:line-through':''}">${r[L]}</span>${C?'':`<span style="font-size:11.5px;color:${T.sec}">${r.q[L==='ar'?1:0]}</span>`}</div>`).join('');
  return W(s,L,`background:${c.bg}`,`${leaf}<div class="pad">${top}<div class="col fx1" style="background:${c.panel};border-radius:16px;padding:4px 10px">${list}<div style="font-size:11px;color:${T.sec};margin-top:auto;padding-bottom:3px">+${N(d.more+1,L)} ${t('more','أخرى',L)}</div></div></div>`);
 },
 kitchen(s,L,th){const T=B_T[th],c=T.kitchen,d=D.kitchen,C=s==='c',i=L==='ar'?1:0;
  const top=`<div class="fx gap6">${I('fridge',T.ink,15,1.6)}${B.title(T.ink,t('Kitchen','المطبخ',L),13.5)}<div class="sp"></div><span class="pill tap" style="height:26px;padding:0 10px;background:${th==='dark'?'rgba(255,255,255,.08)':'rgba(255,255,255,.75)'};color:${T.ink};font-size:12px">${I('plus',T.ink,12,1.9)}${C?'':t('Add food','أضف طعامًا',L)}</span></div>`;
  if(C){const r=(bg,ink,icon,n,label,item)=>`<div class="fx gap8 tap" style="flex:1;background:${bg};border-radius:16px;padding:0 10px"><span class="num" style="font-size:26px;font-weight:500;color:${ink};letter-spacing:-.03em;min-width:18px">${N(n,L)}</span><div class="col fx1"><span style="font-size:12.5px;font-weight:500;color:${ink}">${label}</span><span class="ell" style="font-size:11px;color:${T.ink};opacity:.75">${item}</span></div></div>`;
   return W(s,L,`background:${c.bg}`,`<div class="pad">${top}<div class="col fx1 gap6" style="margin-top:8px">${r(c.exp,c.expInk,'clock',d.exp,t('Expiring','تنتهي قريبًا',L),d.expItem[i])}${r(c.low,c.lowInk,'box',d.low,t('Low stock','مخزون قليل',L),d.lowItem[i])}</div></div>`);}
  const tile=(bg,ink,icon,n,label,item,sub)=>`<div class="col fx1 tap" style="background:${bg};border-radius:18px;padding:11px 11px 10px">${I(icon,ink,16,1.7)}<span class="num" style="font-size:30px;font-weight:500;letter-spacing:-.03em;color:${ink};line-height:1;margin-top:8px">${N(n,L)}</span><span style="font-size:12.5px;font-weight:500;color:${ink};margin-top:4px">${label}</span><span class="ell" style="font-size:11px;color:${T.ink};opacity:.78;margin-top:1px">${item}</span><span class="ell" style="font-size:10.5px;color:${T.sec}">${sub}</span></div>`;
  return W(s,L,`background:${c.bg}`,`<div class="pad">${top}<div class="fx gap8 fx1" style="align-items:stretch;margin-top:9px">${tile(c.exp,c.expInk,'clock',d.exp,t('Expiring','تنتهي قريبًا',L),d.expItem[i],d.expSrc[i])}${tile(c.low,c.lowInk,'box',d.low,t('Low stock','مخزون قليل',L),d.lowItem[i],d.lowMore[i])}</div></div>`);
 },
 meals(s,L,th){const T=B_T[th],c=T.meals,i=L==='ar'?1:0,C=s==='c',m=D.meals[1];
  if(C) return W(s,L,`background:${c.bg}`,`<div class="pad tap"><div class="fx gap10">${photo(m.img,64,64,32)}<div class="col"><span style="font-size:12px;color:${T.sec}">${m.p[i]}</span><span class="pill" style="margin-top:4px;height:20px;padding:0 8px;background:${c.chip};color:${c.acc};font-size:11px">${t('Next','التالية',L)}</span></div></div><div class="sp"></div><div style="font-size:17px;font-weight:500;color:${T.ink};line-height:1.2">${m.r[i]}</div><div style="font-size:12px;color:${T.sec};margin-top:3px">${m.s[i]}</div></div>`);
  const other=[D.meals[0],D.meals[2]].map(o=>`<div class="fx gap8 tap">${photo(o.img,26,26,13)}<div class="col fx1"><span style="font-size:10.5px;color:${T.sec}">${o.p[i]}</span><span style="font-size:12px;color:${T.ink};line-height:1.2">${o.r[i]}</span></div></div>`).join('');
  return W(s,L,`background:${c.bg}`,`<div class="pad"><div class="fx gap12 fx1" style="align-items:stretch"><div class="tap" style="position:relative;flex:none">${photo(m.img,84,154,22)}<span class="pill" style="position:absolute;top:8px;inset-inline-start:8px;height:20px;padding:0 8px;background:${c.chip};color:${c.acc};font-size:11px">${t('Next','التالية',L)}</span></div><div class="col fx1"><span style="font-size:12px;color:${T.sec}">${m.p[i]}</span><span style="font-size:17px;font-weight:500;color:${T.ink};line-height:1.2;margin-top:2px">${m.r[i]}</span><span style="font-size:12px;color:${T.sec};margin-top:2px">${m.s[i]}</span><div class="sp"></div><div class="col gap8">${other}</div></div></div></div>`);
 },
 nut(s,L,th){const T=B_T[th],c=T.nut,i=L==='ar'?1:0,C=s==='c';
  const icon={energy:'bolt',protein:'egg',fibre:'grain'};
  if(C){const rows=D.nut.map(m=>{const p=pct(m.v,m.g);return `<div class="fx gap8">${p>=0?ring(26,4,p,c[m.k],c.track,I(icon[m.k],c[m.k],11,2)):`<span class="btn-c" style="width:26px;height:26px;background:${c.disc}">${I(icon[m.k],c[m.k],12,2)}</span>`}<div class="col fx1"><span style="font-size:11.5px;color:${T.sec}">${m.n[i]}</span><span class="num" style="font-size:14px;font-weight:500;color:${T.ink}">${N(m.v,L)} <span style="font-size:11px;font-weight:400;color:${T.sec}">${m.g?'/ '+N(m.g,L)+' ':''}${m.u[i]}</span></span></div></div>`}).join('');
   return W(s,L,`background:${c.bg}`,`<div class="pad tap">${B.title(T.ink,t('Nutrition','التغذية',L),13.5)}<div class="col fx1" style="justify-content:space-evenly">${rows}</div></div>`);}
  const chips=D.nut.map(m=>{const p=pct(m.v,m.g);return `<div class="col fx1" style="align-items:center;background:${c.chip};border-radius:18px;padding:10px 4px 9px">${p>=0?ring(46,6,p,c[m.k],c.track,I(icon[m.k],c[m.k],15,1.9)):`<span class="btn-c" style="width:46px;height:46px;background:${c.disc}">${I(icon[m.k],c[m.k],16,1.9)}</span>`}<span class="num" style="font-size:15px;font-weight:500;color:${T.ink};margin-top:7px">${N(m.v,L)}<span style="font-size:11px;font-weight:400;color:${T.sec};margin-inline-start:2px">${m.u[i]}</span></span><span style="font-size:10.5px;color:${T.sec};margin-top:1px">${m.g?t('of','من',L)+' '+N(m.g,L):t('No goal','بلا هدف',L)}</span><span style="font-size:11px;color:${T.ink};margin-top:3px">${m.n[i]}</span></div>`}).join('');
  return W(s,L,`background:${c.bg}`,`<div class="pad tap">${B.title(T.ink,t('Nutrition','التغذية',L),13.5)}<div class="fx gap6 fx1" style="align-items:stretch;margin-top:9px">${chips}</div></div>`);
 }
};

/* =====================================================================
   C — SIGNATURE MODERN: confident Remi colour blocks + precise data graphics.
   ===================================================================== */
const C_T={
 light:{ink:'#141A33',sec:'#5F6579',hair:'rgba(20,26,51,.09)',lemon:'#F8E45C',night:'#0B1030',ivory:'#FFFDF4',
  water:{bg:'linear-gradient(150deg,#2242D4 0%,#1734BE 55%,#132CA6 100%)',aqua:'#7FE3FF',track:'rgba(255,255,255,.20)',ink:'#FFFFFF',sec:'rgba(255,255,255,.72)',ghost:'rgba(255,255,255,.16)'},
  shop:{bg:'#FFFDF4',block:'#1D4B35',blockInk:'#FFFDF4',blockSec:'rgba(255,253,244,.66)',acc:'#1D4B35'},
  kitchen:{bg:'#FFFDF4',exp:'#F3A73E',expInk:'#2A1703',low:'#1734BE',lowInk:'#FFFFFF',note:'#A0580F'},
  meals:{bg:'#0B1030',ink:'#FFFDF4',sec:'rgba(255,253,244,.62)',hair:'rgba(255,253,244,.12)',tag:'#F8E45C',tagInk:'#0B1030'},
  nut:{bg:'#EFECFA',track:'#DCD6EF',energy:'#1734BE',protein:'#ED2B8C',fibre:'#218C50'}},
 dark:{ink:'#F2F3FA',sec:'#A3A9BF',hair:'rgba(242,243,250,.10)',lemon:'#F3DF5B',night:'#0B1030',ivory:'#FFFDF4',
  water:{bg:'linear-gradient(150deg,#14257E 0%,#0F1C66 60%,#0B154F 100%)',aqua:'#8AF0FF',track:'rgba(255,255,255,.14)',ink:'#FFFFFF',sec:'rgba(255,255,255,.66)',ghost:'rgba(255,255,255,.12)'},
  shop:{bg:'#111A1D',block:'#1F5A3E',blockInk:'#F2FBF5',blockSec:'rgba(242,251,245,.62)',acc:'#7ED8A2'},
  kitchen:{bg:'#161C33',exp:'#F0A640',expInk:'#241300',low:'#4A66FF',lowInk:'#FFFFFF',note:'#F0B46A'},
  meals:{bg:'#05081A',ink:'#F4F2EA',sec:'rgba(244,242,234,.58)',hair:'rgba(244,242,234,.10)',tag:'#F3DF5B',tagInk:'#0B1030'},
  nut:{bg:'#14112E',track:'#2C2852',energy:'#7C9BFF',protein:'#FF5AA6',fibre:'#44DA95'}}
};
const Cn={
 title(col,txt,icon,icol){return `<div class="fx gap6" style="height:18px">${icon?I(icon,icol||col,15,1.7):''}<span style="font-size:13px;font-weight:500;color:${col}">${txt}</span></div>`},
 water(s,L,th){const T=C_T[th],c=T.water,d=D.water,p=pct(d.total,d.goal),C=s==='c';
  const hero=`<div class="num" style="font-size:${C?36:42}px;font-weight:500;letter-spacing:-.035em;color:${c.ink};line-height:1">${N(d.total,L)}<span style="font-size:${C?13:15}px;margin-inline-start:4px;letter-spacing:0;color:${c.sec};font-weight:500">${t('ml','مل',L)}</span></div><div style="font-size:12.5px;color:${c.sec};margin-top:6px">${t('of','من',L)} ${loc('2',L)} ${t('L','لتر',L)} ${t('goal','هدف',L)}</div>`;
  const act=`<div class="fx gap8"><span class="pill tap" style="height:36px;padding:0 ${C?12:16}px;background:${T.lemon};color:${T.night};font-size:13.5px;${C?'flex:1':''}">${I('plus',T.night,13,2.1)}${N(d.add,L)} ${t('ml','مل',L)}</span><span class="btn-c tap" style="width:36px;height:36px;background:${c.ghost}">${I('undo',c.ink,15,1.7)}</span></div>`;
  const head=Cn.title(c.sec,t('Hydration','الماء',L),'water',c.aqua);
  if(C){const n=Math.round(d.goal/d.add),f=Math.floor(d.total/d.add);
   const seg=`<div class="fx" style="gap:3px;margin:12px 0">${Array.from({length:n},(_,k)=>`<i style="flex:1;height:6px;border-radius:3px;background:${k<f?c.aqua:c.track}"></i>`).join('')}</div>`;
   return W(s,L,`background:${c.bg}`,`<div class="pad">${head}<div class="sp"></div>${hero}${seg}${act}</div>`);}
  const r=ring(92,9,p,c.aqua,c.track,`<span class="num" style="font-size:19px;font-weight:500;color:${c.ink};letter-spacing:-.02em">${P(d.total,d.goal,L)}</span>`);
  return W(s,L,`background:${c.bg}`,`<div class="pad">${head}<div class="fx gap10 fx1"><div class="col fx1">${hero}</div>${r}</div>${act}</div>`);
 },
 shop(s,L,th){const T=C_T[th],c=T.shop,d=D.shop,C=s==='c',i=L==='ar'?1:0;
  const ink=th==='dark'?T.ink:T.ink;
  const row=(r,k,h,qty)=>`<div class="fx gap8 tap" style="height:${h}px;${k?`border-top:1px solid ${T.hair}`:''}">${r.done?`<span class="btn-c" style="width:18px;height:18px;background:${c.acc}">${I('check',c.bg,12,2.5)}</span>`:`<span class="btn-c" style="width:18px;height:18px;box-shadow:inset 0 0 0 1.5px ${c.acc}"></span>`}<span class="fx1 ell" style="font-size:13.5px;color:${r.done?T.sec:ink};${r.done?'text-decoration:line-through':''}">${r[L]}</span>${qty?`<span style="font-size:11.5px;color:${T.sec}">${r.q[i]}</span>`:''}</div>`;
  if(C){return W(s,L,`background:${c.bg}`,`<div style="background:${c.block};padding:10px 12px;display:flex;align-items:center;gap:8px"><span class="num" style="font-size:28px;font-weight:500;letter-spacing:-.03em;color:${c.blockInk};line-height:1">${N(d.left,L)}</span><div class="col fx1"><span style="font-size:11.5px;color:${c.blockSec}">${t('Shopping','التسوق',L)}</span><span style="font-size:12px;color:${c.blockInk}">${t('left to buy','متبقية',L)}</span></div><span class="btn-c tap" style="width:30px;height:30px;background:${T.lemon}">${I('plus',T.night,14,2.1)}</span></div><div class="col" style="padding:4px 12px 0">${d.rows.slice(0,3).map((r,k)=>row(r,k,30,false)).join('')}<div style="font-size:11px;color:${T.sec};margin-top:3px">+${N(d.more+1,L)} ${t('more','أخرى',L)}</div></div>`);}
  const block=`<div class="col" style="width:78px;flex:none;background:${c.block};padding:14px 12px 12px">${I('basket',c.blockSec,16,1.6)}<span style="font-size:11.5px;color:${c.blockSec};margin-top:6px">${t('Shopping','التسوق',L)}</span><span class="num" style="font-size:40px;font-weight:500;letter-spacing:-.04em;color:${c.blockInk};line-height:1;margin-top:4px">${N(d.left,L)}</span><span style="font-size:11.5px;color:${c.blockSec}">${t('left','متبقية',L)}</span><div class="sp"></div><span class="btn-c tap" style="width:34px;height:34px;background:${T.lemon}">${I('plus',T.night,15,2.1)}</span></div>`;
  return W(s,L,`background:${c.bg};display:flex`,`${block}<div class="col fx1" style="padding:8px 12px 10px">${d.rows.map((r,k)=>row(r,k,35,true)).join('')}<div style="font-size:11px;color:${T.sec};margin-top:auto">+${N(d.more,L)} ${t('more','أخرى',L)}</div></div>`);
 },
 kitchen(s,L,th){const T=C_T[th],c=T.kitchen,d=D.kitchen,C=s==='c',i=L==='ar'?1:0;
  const add=`<span class="btn-c tap" style="width:28px;height:28px;background:${c.low}">${I('plus',c.lowInk,14,2)}</span>`;
  const row=(bg,ink,n,label,item,note,k)=>`<div class="fx gap10 tap" style="flex:1;${k?`border-top:1px solid ${T.hair}`:''}"><span class="btn-c num" style="width:${C?38:44}px;height:${C?38:44}px;border-radius:${C?12:14}px;background:${bg};color:${ink};font-size:${C?19:22}px;font-weight:500">${N(n,L)}</span><div class="col fx1"><span style="font-size:13px;font-weight:500;color:${T.ink}">${label}</span><span class="ell" style="font-size:11.5px;color:${T.sec};margin-top:1px">${item}</span>${note&&!C?`<span style="font-size:10.5px;color:${c.note};margin-top:1px">${note}</span>`:''}</div>${C?'':chev(L,T.sec,14)}</div>`;
  return W(s,L,`background:${c.bg}`,`<div class="pad"><div class="fx">${Cn.title(T.ink,t('Kitchen','المطبخ',L),'fridge',c.low)}<div class="sp"></div>${add}</div><div class="col fx1" style="margin-top:6px">${row(c.exp,c.expInk,d.exp,t('Expiring soon','تنتهي قريبًا',L),d.expItem[i],d.expSrc[i],0)}${row(c.low,c.lowInk,d.low,t('Running low','على وشك النفاد',L),C?d.lowItem[i]:d.lowItem[i]+' '+d.lowMore[i],'',1)}</div></div>`);
 },
 meals(s,L,th){const T=C_T[th],c=T.meals,i=L==='ar'?1:0,C=s==='c',m=D.meals[1];
  const tag=`<span class="pill" style="height:20px;padding:0 8px;background:${c.tag};color:${c.tagInk};font-size:11px">${m.p[i]} · ${t('Next','التالية',L)}</span>`;
  if(C) return W(s,L,`background:${c.bg}`,`<div class="pad tap"><div style="position:relative">${photo(m.img,140,78,14)}<div style="position:absolute;top:7px;inset-inline-start:7px">${tag}</div></div><div style="font-size:16.5px;font-weight:500;color:${c.ink};margin-top:10px;line-height:1.2">${m.r[i]}</div><div style="font-size:12px;color:${c.sec};margin-top:3px">${m.s[i]}</div></div>`);
  const mini=[D.meals[0],D.meals[2]].map(o=>`<div class="fx gap8 tap" style="padding:6px 0 0;margin-top:6px;border-top:1px solid ${c.hair}">${photo(o.img,24,24,7)}<div class="col fx1"><span style="font-size:10.5px;color:${c.sec}">${o.p[i]}</span><span style="font-size:12px;color:${c.ink};line-height:1.2">${o.r[i]}</span></div></div>`).join('');
  return W(s,L,`background:${c.bg}`,`<div class="pad" style="flex-direction:row;gap:12px"><div class="tap" style="flex:none">${photo(m.img,86,154,16)}</div><div class="col fx1"><div>${tag}</div><span style="font-size:18px;font-weight:500;color:${c.ink};line-height:1.15;margin-top:8px">${m.r[i]}</span><span style="font-size:12px;color:${c.sec};margin-top:3px">${m.s[i]}</span><div class="sp"></div>${mini}</div></div>`);
 },
 nut(s,L,th){const T=C_T[th],c=T.nut,i=L==='ar'?1:0,C=s==='c';
  const rings=(size,sw,gap)=>{let html='';const ms=D.nut;ms.forEach((m,k)=>{const p=pct(m.v,m.g),sz=size-k*2*(sw+gap);if(p<0)return;html+=`<div style="position:absolute;inset:${k*(sw+gap)}px">${ring(sz,sw,p,c[m.k],c.track)}</div>`});return `<div style="position:relative;width:${size}px;height:${size}px;flex:none">${html}</div>`};
  const leg=(m,big)=>`<div class="col"><div class="fx gap6"><span style="width:7px;height:7px;border-radius:4px;background:${c[m.k]}"></span><span style="font-size:11.5px;color:${T.sec}">${m.n[i]} · ${m.u[i]}</span></div><span class="num ell" style="font-size:${big?15:14}px;font-weight:500;color:${T.ink};margin-inline-start:13px">${N(m.v,L)}<span style="font-size:11.5px;font-weight:400;color:${T.sec};margin-inline-start:3px">${m.g?'/ '+N(m.g,L):'· '+t('no goal','بلا هدف',L)}</span></span></div>`;
  if(C) return W(s,L,`background:${c.bg}`,`<div class="pad tap"><div class="fx">${Cn.title(T.ink,t('Nutrition','التغذية',L))}<div class="sp"></div></div><div class="fx gap10" style="margin-top:8px">${rings(54,6,2)}<div class="col fx1"><div class="fx gap6"><span style="width:7px;height:7px;border-radius:4px;background:${c.energy}"></span><span style="font-size:11.5px;color:${T.sec}">${D.nut[0].n[i]}</span></div><span class="num" style="font-size:20px;font-weight:500;letter-spacing:-.02em;color:${T.ink};line-height:1.1;margin-top:2px">${N(D.nut[0].v,L)}</span><span style="font-size:11px;color:${T.sec}">${t('of','من',L)} ${N(D.nut[0].g,L)} ${D.nut[0].u[i]}</span></div></div><div class="col gap6" style="margin-top:auto">${leg(D.nut[1])}${leg(D.nut[2])}</div></div>`);
  return W(s,L,`background:${c.bg}`,`<div class="pad tap">${Cn.title(T.ink,t('Nutrition','التغذية',L),'pulse',c.protein)}<div class="fx gap12 fx1">${rings(96,9,3)}<div class="col fx1 gap8">${D.nut.map(m=>leg(m,true)).join('')}</div></div></div>`);
 }
};

/* ---------- C state strip (recommended direction) ---------- */
function statesC(L,th){const T=C_T[th],i=L==='ar'?1:0,out=[];
 const w=T.water,d=D.water;
 const waterBase=(pill,chip,undoDim)=>W('m',L,`background:${w.bg}`,`<div class="pad">${Cn.title(w.sec,t('Hydration','الماء',L),'water',w.aqua)}<div class="fx gap10 fx1"><div class="col fx1"><div class="num" style="font-size:42px;font-weight:500;letter-spacing:-.035em;color:${w.ink};line-height:1">${N(d.total,L)}<span style="font-size:15px;margin-inline-start:4px;color:${w.sec}">${t('ml','مل',L)}</span></div><div style="font-size:12.5px;color:${w.sec};margin-top:6px">${t('of 2 L goal','من ٢ لتر هدف',L)}</div></div>${ring(92,9,pct(d.total,d.goal),w.aqua,w.track,`<span class="num" style="font-size:19px;font-weight:500;color:${w.ink}">${P(d.total,d.goal,L)}</span>`)}</div><div class="fx gap8">${pill}<span class="btn-c" style="width:36px;height:36px;background:${w.ghost};opacity:${undoDim?.45:1}">${I('undo',w.ink,15,1.7)}</span>${chip||''}</div></div>`);
 out.push([waterBase(`<span class="pill" style="height:36px;padding:0 14px;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(248,228,92,.55);color:#fff;font-size:13.5px"><i style="width:6px;height:6px;border-radius:3px;background:${T.lemon}"></i>${t('Saving…','جارٍ الحفظ…',L)}</span>`,'',true),'Pending: confirmed 1,250 ml stays; only the pill changes. No Retry yet.']);
 out.push([waterBase(`<span class="pill" style="height:36px;padding:0 14px;background:rgba(255,255,255,.16);color:#fff;font-size:13px">${I('retry','#fff',14,1.8)}${t('Offline · Retry','غير متصل · أعد المحاولة',L)}</span>`,'',true),'Offline/retryable: Retry appears only after the write needs recovery.']);
 const s=C_T[th].shop;
 out.push([W('m',L,`background:${s.bg};display:flex`,`<div class="col" style="width:78px;flex:none;background:${s.block};padding:14px 12px 12px">${I('basket',s.blockSec,16,1.6)}<span style="font-size:11.5px;color:${s.blockSec};margin-top:6px">${t('Shopping','التسوق',L)}</span><span class="num" style="font-size:40px;font-weight:500;color:${s.blockInk};line-height:1;margin-top:4px">${N(5,L)}</span><span style="font-size:11.5px;color:${s.blockSec}">${t('left','متبقية',L)}</span></div><div class="col fx1" style="padding:8px 12px 10px">${D.shop.rows.map((r,k)=>`<div class="fx gap8" style="height:35px;${k?`border-top:1px solid ${T.hair}`:''}"><span class="btn-c" style="width:18px;height:18px;${k===1?`background:${s.acc};opacity:.5`:r.done?`background:${s.acc}`:`box-shadow:inset 0 0 0 1.5px ${s.acc}`}">${k===1||r.done?I('check',s.bg,12,2.5):''}</span><div class="col fx1"><span class="ell" style="font-size:13.5px;color:${r.done?T.sec:T.ink}">${r[L]}</span>${k===1?`<span style="font-size:10.5px;color:${s.acc}">${t('Saving…','جارٍ الحفظ…',L)}</span>`:''}</div></div>`).join('')}</div>`),'Row-local pending: only “Whole milk” changes; count updates on confirmation.']);
 const k=C_T[th].kitchen;
 out.push([W('m',L,`background:${k.bg}`,`<div class="pad"><div class="fx">${Cn.title(T.ink,t('Kitchen','المطبخ',L),'fridge',k.low)}<div class="sp"></div><span class="btn-c" style="width:28px;height:28px;background:${k.low}">${I('plus',k.lowInk,14,2)}</span></div><div class="col fx1" style="justify-content:center;gap:6px"><span style="font-size:16px;font-weight:500;color:${T.ink}">${t('No recorded alerts','لا تنبيهات مسجّلة',L)}</span><span style="font-size:12px;color:${T.sec};line-height:1.4">${t('Nothing you dated is expiring and stock looks fine. Check food before use.','لا شيء مؤرخ ينتهي قريبًا والمخزون جيد. افحص الطعام قبل الاستخدام.',L)}</span></div></div>`),'Empty: calm, never implies food is safe.']);
 const n=C_T[th].nut;
 out.push([W('m',L,`background:${n.bg}`,`<div class="pad">${Cn.title(T.ink,t('Nutrition','التغذية',L),'pulse',n.protein)}<div class="fx gap12 fx1"><span class="btn-c" style="width:56px;height:56px;background:${n.track}">${I('lock',T.sec,22,1.6)}</span><div class="col fx1"><span style="font-size:14px;font-weight:500;color:${T.ink}">${t('Hidden for privacy','مخفية للخصوصية',L)}</span><span style="font-size:12px;color:${T.sec};margin-top:3px">${t('Show nutrition in Remi settings','أظهر التغذية من إعدادات ريمي',L)}</span></div></div></div>`),'Privacy hidden: no numbers, no rings.']);
 out.push([W('m',L,`background:${C_T[th].meals.bg}`,`<div class="pad"><div class="fx gap6">${I('dish',C_T[th].meals.sec,15,1.6)}<span style="font-size:13px;color:${C_T[th].meals.sec}">${t('Today’s meals','وجبات اليوم',L)}</span></div><div class="col fx1" style="justify-content:center;gap:4px"><span style="font-size:16px;font-weight:500;color:${C_T[th].meals.ink}">${t('Session expired','انتهت الجلسة',L)}</span><span style="font-size:12px;color:${C_T[th].meals.sec}">${t('Sign in to Remi to see your plan','سجّل الدخول إلى ريمي لعرض خطتك',L)}</span></div><span class="pill" style="height:32px;padding:0 14px;background:${C_T[th].meals.tag};color:#0B1030;font-size:13px;align-self:flex-start">${t('Sign in','تسجيل الدخول',L)}</span></div>`),'Signed out / expired: no prior account data shown.']);
 return out;
}

const SETS={A,B,C:Cn};
const KINDS=[['water','Hydration'],['shop','Shopping'],['kitchen','Kitchen'],['meals','Meals'],['nut','Nutrition']];
const MODES=[['en','light','English · Light'],['en','dark','English · Dark'],['ar','light','العربية · فاتح','Arabic · Light'],['ar','dark','العربية · داكن','Arabic · Dark']];

window.RemiConcepts={
 board(key,L,th,label,sub){const S=SETS[key];
  const row=s=>`<div class="row" dir="${L==='ar'?'rtl':'ltr'}">${KINDS.map(([k,n])=>`<div class="cell">${S[k](s,L,th)}<div class="cap">${n} · ${s==='c'?'compact 2×2 · 164×182 dp':'medium 3×2 · 248×182 dp'}</div></div>`).join('')}</div>`;
  return `<section class="board ${th}"><div class="board-head"><h3>${label}</h3><small>${sub||''}</small></div>${row('c')}${row('m')}</section>`;
 },
 page(key){let h='';MODES.forEach(([L,th,label,en])=>{h+=this.board(key,L,th,label,en||'')});return h;},
 states(L,th,label){return `<section class="board ${th} states"><div class="board-head"><h3>${label}</h3><small>Recommended direction · interaction states</small></div><div class="row" dir="${L==='ar'?'rtl':'ltr'}">${statesC(L,th).map(([w,cap])=>`<div class="cell">${w}<div class="state-cap">${cap}</div></div>`).join('')}</div></section>`},
 one(key,kind,s,L,th){return SETS[key][kind](s,L,th)},
 KINDS
};
})();
