/* REMI SIGNATURE · Everyday Intelligence: app concept renderer.
   One dataset, one token set, every screen in EN/AR × light/dark. Only real features are shown:
   each control maps to an existing route, store or service (see docs/premium-ui/UI_AUDIT.md). */
(function(){
const IMG='../../../mobile-app/assets/food/ingredients/';
const DIG='٠١٢٣٤٥٦٧٨٩';
const loc=(s,L)=>L==='ar'?String(s).replace(/[0-9]/g,d=>DIG[d]).replace(/\./g,'٫').replace(/%/g,'٪'):String(s);
const t=(L,en,ar)=>L==='ar'?ar:en;

/* ---------- semantic tokens (shared with the native widgets' Signature Modern palette) ---------- */
const TOK={
 light:{bg:'#FAF8F1',surface:'#FFFFFF',surface2:'#F3F1E8',input:'#F2F1EA',line:'#E6E3D6',text:'#141A33',text2:'#4E5470',text3:'#6E7389',
  brand:'#1734BE',brandSoft:'#E8ECFB',onBrand:'#FFFFFF',primary:'#1734BE',onPrimary:'#FFFFFF',lemon:'#F8E45C',onLemon:'#0B1030',
  bloom:'#C2146C',bloomSoft:'#FCE7F1',green:'#1F7A47',greenSoft:'#E4F2E9',amber:'#9A5A07',amberSoft:'#FBEFD8',lemonSoft:'#FBF4C4',
  danger:'#B4233F',scrim:'rgba(11,16,48,.42)',nav:'#FFFFFF',navLine:'#E6E3D6',key:'#D9DBE3',keyFace:'#FFFFFF',sb:'#141A33',camera:'#0E1226'},
 dark:{bg:'#0B1030',surface:'#151B42',surface2:'#1B2250',input:'#1A2149',line:'#2A3268',text:'#F2F3FA',text2:'#B6BBD8',text3:'#8F95B8',
  brand:'#9DB0FF',brandSoft:'#232E6B',onBrand:'#0B1030',primary:'#F3DF5B',onPrimary:'#0B1030',lemon:'#F3DF5B',onLemon:'#0B1030',
  bloom:'#FF8CC4',bloomSoft:'#3A1838',green:'#6FD49A',greenSoft:'#163A2C',amber:'#F2B86A',amberSoft:'#3B2C17',lemonSoft:'#3A3517',
  danger:'#FF7A92',scrim:'rgba(0,0,0,.55)',nav:'#121838',navLine:'#262E60',key:'#20264D',keyFace:'#2C3466',sb:'#F2F3FA',camera:'#05070F'}
};
const TYPE={title:'font-size:24px;line-height:30px;font-weight:600;letter-spacing:-.01em',head:'font-size:19px;line-height:24px;font-weight:600',
 section:'font-size:15px;line-height:20px;font-weight:600',body:'font-size:16px;line-height:22px',bodyM:'font-size:16.5px;line-height:22px;font-weight:500',
 sub:'font-size:14px;line-height:20px',meta:'font-size:13px;line-height:18px',btn:'font-size:16px;line-height:20px;font-weight:600',metric:'font-size:30px;line-height:34px;font-weight:600;letter-spacing:-.02em'};

/* ---------- REMI SIGNATURE icons: original, 24-unit grid, 1.75 stroke, round caps/joins ---------- */
const SIG={
 home:['M3.6 10.4 12 3.7l8.4 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4.1v-5.8H9.2v5.8H5.1A1.5 1.5 0 0 1 3.6 19z'],
 kitchen:['M7.2 2.8h9.6a1.9 1.9 0 0 1 1.9 1.9v14.6a1.9 1.9 0 0 1-1.9 1.9H7.2a1.9 1.9 0 0 1-1.9-1.9V4.7a1.9 1.9 0 0 1 1.9-1.9z','M5.3 9.7h13.4','M8.8 5.9v1.6','M8.8 12.4v3.2'],
 shopping:['M4 9.4h16l-1.7 9.2a2 2 0 0 1-2 1.6H7.7a2 2 0 0 1-2-1.6z','M8.4 9.4 11 3.9','M15.6 9.4 13 3.9','M9.8 13.4v3.2','M14.2 13.4v3.2'],
 nutrition:['M12 7.4c-1.7-1.5-5.6-1.6-7.1 1.6-1.6 3.5.5 9.5 3.5 11 1.4.7 2.4.2 3.6.2s2.2.5 3.6-.2c3-1.5 5.1-7.5 3.5-11-1.5-3.2-5.4-3.1-7.1-1.6z','M12 7.4c.1-2 1.1-3.4 3-4.1'],
 recipes:['M3.2 5.6c3-1 5.9-.8 8.8 1 2.9-1.8 5.8-2 8.8-1v13c-3-1-5.9-.8-8.8 1-2.9-1.8-5.8-2-8.8-1z','M12 6.6v13'],
 meals:['M3.5 16.4h17','M5.2 16.4a6.8 6.8 0 0 1 13.6 0','M12 9.6V7.4','M10.4 7.4h3.2','M4.6 19.6h14.8'],
 more:['M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z','M15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z','M5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z','M17 14a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'],
 add:['M12 5v14','M5 12h14'],
 search:['M10.6 4.2a6.4 6.4 0 1 1 0 12.8 6.4 6.4 0 0 1 0-12.8z','M15.4 15.4 20 20'],
 settings:['M4 7h9','M17.5 7H20','M4 17h2.5','M11 17h9','M15.2 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z','M8.8 15a2 2 0 1 1 0 4 2 2 0 0 1 0-4z'],
 bell:['M6.2 16.2V11a5.8 5.8 0 0 1 11.6 0v5.2l1.5 2H4.7z','M10 20.6h4'],
 camera:['M4.6 7.4h3l1.6-2.4h5.6l1.6 2.4h3A1.5 1.5 0 0 1 20.9 8.9v9.2a1.5 1.5 0 0 1-1.5 1.5H4.6a1.5 1.5 0 0 1-1.5-1.5V8.9a1.5 1.5 0 0 1 1.5-1.5z','M12 9.6a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2z'],
 barcode:['M4 8V5.6A1.6 1.6 0 0 1 5.6 4H8','M16 4h2.4A1.6 1.6 0 0 1 20 5.6V8','M20 16v2.4a1.6 1.6 0 0 1-1.6 1.6H16','M8 20H5.6A1.6 1.6 0 0 1 4 18.4V16','M8 8.6v6.8','M11 8.6v6.8','M13.6 8.6v6.8','M16 8.6v6.8'],
 mic:['M12 3.2a3 3 0 0 1 3 3v5.6a3 3 0 0 1-6 0V6.2a3 3 0 0 1 3-3z','M5.6 11.2a6.4 6.4 0 0 0 12.8 0','M12 17.6v3.2','M9.2 20.8h5.6'],
 calendar:['M6 5h12a2.5 2.5 0 0 1 2.5 2.5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V7.5A2.5 2.5 0 0 1 6 5z','M3.5 10h17','M8 3v4','M16 3v4'],
 clock:['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z','M12 7.6V12l3 1.9'],
 water:['M12 3.3c-3 4.1-6 7.3-6 10.7a6 6 0 0 0 12 0c0-3.4-3-6.6-6-10.7z','M9.3 14.6c.2 1.3 1 2.1 2.3 2.4'],
 fridge:['M7.2 2.8h9.6a1.9 1.9 0 0 1 1.9 1.9v14.6a1.9 1.9 0 0 1-1.9 1.9H7.2a1.9 1.9 0 0 1-1.9-1.9V4.7a1.9 1.9 0 0 1 1.9-1.9z','M5.3 9.7h13.4','M8.8 5.9v1.6','M8.8 12.4v3.2'],
 freezer:['M12 3v18','M4.2 7.5l15.6 9','M4.2 16.5l15.6-9','M9.6 4.6 12 6.6l2.4-2','M9.6 19.4 12 17.4l2.4 2'],
 pantry:['M8.2 3.4h7.6v3.1H8.2z','M7 6.5h10a1.6 1.6 0 0 1 1.6 1.6v10.8A1.6 1.6 0 0 1 17 20.5H7a1.6 1.6 0 0 1-1.6-1.6V8.1A1.6 1.6 0 0 1 7 6.5z','M5.4 11h13.2'],
 counter:['M3.4 12.4h17.2a8.6 8.6 0 0 1-17.2 0z','M8.6 12.4a3.4 3.4 0 0 1 6.8 0','M12 9V6.7c.9-1.5 2.4-2.2 4-2.1'],
 inventory:['M3.6 8 12 3.6 20.4 8v8L12 20.4 3.6 16z','M3.6 8 12 12.4 20.4 8','M12 12.4v8'],
 edit:['M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17z','M14.4 6.6l3 3'],
 trash:['M4.6 7h14.8','M9.6 7V4.6h4.8V7','M6.6 7l.9 12.1a1.6 1.6 0 0 0 1.6 1.4h5.8a1.6 1.6 0 0 0 1.6-1.4L17.4 7','M10.2 11v5.4','M13.8 11v5.4'],
 check:['M5 12.6l4.4 4.4L19 7.6'],
 back:['M19 12H5.6','M11 6l-6 6 6 6'],
 chevron:['M9.6 6l6 6-6 6'], chevronDown:['M6 9.6l6 6 6-6'],
 close:['M6.5 6.5l11 11','M17.5 6.5l-11 11'],
 retry:['M19.8 12a7.8 7.8 0 1 1-2.3-5.5','M19.8 4.6v4.1h-4.1'],
 info:['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z','M12 11v5.4','M12 7.9v.1'],
 privacy:['M12 3.3l7.4 2.8v5.5c0 4.5-3.1 8.1-7.4 9.3-4.3-1.2-7.4-4.8-7.4-9.3V6.1z','M9.1 12.1l2 2 3.8-3.9'],
 lock:['M7.4 10.6V8a4.6 4.6 0 0 1 9.2 0v2.6','M6.6 10.6h10.8a1.4 1.4 0 0 1 1.4 1.4v7.2a1.4 1.4 0 0 1-1.4 1.4H6.6a1.4 1.4 0 0 1-1.4-1.4V12a1.4 1.4 0 0 1 1.4-1.4z'],
 receipt:['M6 3.2h12v17.6l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6L6 19.2z','M9.4 8h5.2','M9.4 11.4h5.2','M9.4 14.8h3'],
 list:['M9.2 6.6h10.4','M9.2 12h10.4','M9.2 17.4h10.4','M4.6 6.6h.01','M4.6 12h.01','M4.6 17.4h.01'],
 link:['M10.2 13.8a4.3 4.3 0 0 0 6.1 0l2.9-2.9a4.3 4.3 0 0 0-6.1-6.1l-.9.9','M13.8 10.2a4.3 4.3 0 0 0-6.1 0l-2.9 2.9a4.3 4.3 0 0 0 6.1 6.1l.9-.9'],
 keyboard:['M4.4 6h15.2a1.9 1.9 0 0 1 1.9 1.9v8.2a1.9 1.9 0 0 1-1.9 1.9H4.4a1.9 1.9 0 0 1-1.9-1.9V7.9A1.9 1.9 0 0 1 4.4 6z','M6.6 10h.01','M10 10h.01','M14 10h.01','M17.4 10h.01','M7.6 14h8.8'],
 household:['M9 4.2a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 0 1 0-6.8z','M2.9 20a6.1 6.1 0 0 1 12.2 0','M15.9 4.5a3.3 3.3 0 0 1 0 6.3','M18 14.3c1.9.9 3.1 2.9 3.1 5.7'],
 phone:['M8.6 2.6h6.8A1.9 1.9 0 0 1 17.3 4.5v15a1.9 1.9 0 0 1-1.9 1.9H8.6a1.9 1.9 0 0 1-1.9-1.9v-15a1.9 1.9 0 0 1 1.9-1.9z','M11 18.2h2'],
 gallery:['M6 4.6h12a2.4 2.4 0 0 1 2.4 2.4v10a2.4 2.4 0 0 1-2.4 2.4H6A2.4 2.4 0 0 1 3.6 17V7A2.4 2.4 0 0 1 6 4.6z','M9 8.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z','M20.4 15.4 15.6 11 6.8 19.4'],
 sun:['M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z','M12 2.8v1.8','M12 19.4v1.8','M2.8 12h1.8','M19.4 12h1.8','M5.5 5.5l1.3 1.3','M17.2 17.2l1.3 1.3','M5.5 18.5l1.3-1.3','M17.2 6.8l1.3-1.3'],
 moon:['M19.6 14.6A7.8 7.8 0 0 1 9.4 4.4a7.8 7.8 0 1 0 10.2 10.2z'],
 auto:['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z','M12 3.5v17'],
 widget:['M5 4h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z','M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z','M5 14h5a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z'],
 eye:['M2.6 12s3.4-6 9.4-6 9.4 6 9.4 6-3.4 6-9.4 6-9.4-6-9.4-6z','M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z'],
 clipboard:['M9 4.2h6v2.6H9z','M15 5.4h1.6a1.6 1.6 0 0 1 1.6 1.6v11.8a1.6 1.6 0 0 1-1.6 1.6H7.4a1.6 1.6 0 0 1-1.6-1.6V7a1.6 1.6 0 0 1 1.6-1.6H9'],
 dots:['M12 5.6v.1','M12 12v.1','M12 18.4v.1'],
 stop:['M8 7.2h8a.8.8 0 0 1 .8.8v8a.8.8 0 0 1-.8.8H8a.8.8 0 0 1-.8-.8V8a.8.8 0 0 1 .8-.8z'],
 light:['M9.4 18.4h5.2','M10.2 21h3.6','M12 3.2a6.1 6.1 0 0 0-3.6 11c.6.5 1 1.3 1 2.1v.5h5.2v-.5c0-.8.4-1.6 1-2.1A6.1 6.1 0 0 0 12 3.2z'],
 frame:['M4 8V5.6A1.6 1.6 0 0 1 5.6 4H8','M16 4h2.4A1.6 1.6 0 0 1 20 5.6V8','M20 16v2.4a1.6 1.6 0 0 1-1.6 1.6H16','M8 20H5.6A1.6 1.6 0 0 1 4 18.4V16'],
};
const DIR=new Set(['back','chevron','retry']); // mirrored in RTL
function I(n,c,s=22,sw=1.75,L){const p=SIG[n];if(!p)return '';const flip=L==='ar'&&DIR.has(n)?' style="transform:scaleX(-1)"':'';
 return `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24"${flip}>${p.map(d=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;}
function OLD(n,c,s=22){const g=(window.EXISTING_ICONS||{})[n];if(!g)return `<span style="width:${s}px;height:${s}px;display:inline-block"></span>`;
 return `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24">${g.map(x=>x.d?`<path d="${x.d}"/>`:x.c?`<circle cx="${x.c[0]}" cy="${x.c[1]}" r="${x.c[2]}"/>`:`<rect x="${x.r[0]}" y="${x.r[1]}" width="${x.r[2]}" height="${x.r[3]}" rx="${x.r[4]}"/>`).join('')}</svg>`.replace(/<(path|circle|rect) /g,`<$1 fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" `);}

const ITEMS=[['tomato','Tomatoes','طماطم','1 kg','١ كجم'],['cucumber','Cucumbers','خيار','4 pcs','٤ قطع'],['onion','Onions','بصل','1 kg','١ كجم'],['lemon','Lemons','ليمون','6 pcs','٦ قطع'],['whole-milk','Whole milk','حليب كامل الدسم','2 L','٢ لتر'],['yogurt','Yogurt','زبادي','500 g','٥٠٠ جم'],['pita-bread','Pita bread','عيش بلدي','6 pcs','٦ أرغفة'],['olive-oil','Olive oil','زيت زيتون','1 L','١ لتر']];
/* ---------- primitives ---------- */
const tile=(n,fg,bg,s=44,is=22)=>`<span class="fx" style="width:${s}px;height:${s}px;border-radius:${Math.round(s*.32)}px;background:${bg};justify-content:center;flex:none">${I(n,fg,is)}</span>`;
const sw=(on,T)=>`<span style="width:46px;height:28px;border-radius:14px;background:${on?T.brand:T.line};position:relative;flex:none;display:inline-block"><i style="position:absolute;top:3px;${on?'inset-inline-end:3px':'inset-inline-start:3px'};width:22px;height:22px;border-radius:11px;background:${on&&T===TOK.dark?'#0B1030':'#fff'};box-shadow:0 1px 2px rgba(0,0,0,.2)"></i></span>`;
const btn=(label,T,kind='primary',icon='',extra='')=>{const s=kind==='disabled'?`background:${T.surface2};color:${T.text3}`:kind==='primary'?`background:${T.primary};color:${T.onPrimary}`:kind==='tonal'?`background:${T.brandSoft};color:${T.brand}`:kind==='outline'?`box-shadow:inset 0 0 0 1.5px ${T.line};color:${T.text}`:`color:${T.brand}`;
 const ic=icon?I(icon,kind==='disabled'?T.text3:kind==='primary'?T.onPrimary:kind==='outline'?T.text:T.brand,20,1.9):'';
 return `<div class="fx tap" style="height:50px;border-radius:14px;justify-content:center;gap:8px;padding:0 16px;${TYPE.btn};${s};${extra}">${ic}<span>${label}</span></div>`;};
const field=(ph,T,L,icon='search',value='',focus=false,extra='')=>`<div class="fx" style="flex:none;height:50px;border-radius:14px;background:${T.input};padding:0 14px;gap:10px;${focus?`box-shadow:inset 0 0 0 2px ${T.brand};`:''}${extra}">${I(icon,T.text3,20)}<span class="f1 ell" style="${TYPE.body};color:${value?T.text:T.text3}">${value||ph}${focus?`<i style="display:inline-block;width:1.5px;height:19px;background:${T.brand};vertical-align:-3px;margin-inline-start:1px"></i>`:''}</span>${value?I('close',T.text3,18):''}</div>`;
const food=(f,s=40,r=10)=>`<img class="food" src="${IMG+f}.webp" style="width:${s}px;height:${s}px;border-radius:${r}px">`;
const hairline=T=>`<div style="height:1px;background:${T.line};margin-inline-start:72px"></div>`;

/* ---------- headers (shared component variants) ---------- */
const H={
 standard:(T,L,title,actions='')=>`<div class="fx" style="height:56px;padding:0 16px 0 20px;gap:4px"><div class="f1" style="${TYPE.title};color:${T.text}">${title}</div>${actions}</div>`,
 detail:(T,L,title,actions='')=>`<div class="fx" style="height:56px;padding:0 12px 0 6px;gap:2px"><span class="fx" style="width:44px;height:44px;justify-content:center">${I('back',T.text,24,1.9,L)}</span><div class="f1 ell" style="${TYPE.head};color:${T.text}">${title}</div>${actions}</div>`,
 modal:(T,L,title,actions='')=>`<div class="fx" style="height:56px;padding:0 8px 0 20px;gap:4px"><div class="f1 ell" style="${TYPE.title};color:${T.text}">${title}</div>${actions}<span class="fx" style="width:44px;height:44px;justify-content:center">${I('close',T.text,24,1.9)}</span></div>`,
};
const iconBtn=(n,T,s=22)=>`<span class="fx" style="width:44px;height:44px;justify-content:center">${I(n,T.text,s)}</span>`;

/* ---------- phone frame ---------- */
function phone(L,th,inner,nav){const T=TOK[th];
 return `<div class="phone" lang="${L}" dir="${L==='ar'?'rtl':'ltr'}" style="background:${T.bg};color:${T.text}">
  <div class="sb" style="color:${T.sb}"><span>${loc('9:41',L)}</span><span class="fx" style="gap:5px">${'<i style="width:15px;height:9px;border-radius:2px;background:currentColor;opacity:.85;display:inline-block"></i>'}</span></div>
  <div class="scroll">${inner}</div>${nav||''}<div class="gest" style="background:${T.text};opacity:.35"></div></div>`;}

/* ---------- bottom navigation: three concepts ---------- */
const TABS=[['home','Home','الرئيسية'],['kitchen','Kitchen','المطبخ'],['add','Add','إضافة'],['nutrition','Nutrition','التغذية'],['more','More','المزيد']];
function navA(T,L,active){ // A · refined floating glass
 const items=TABS.map(([k,en,ar])=>{if(k==='add')return `<div class="fx" style="flex:1;justify-content:center"><span class="fx" style="width:48px;height:48px;border-radius:24px;background:${T===TOK.dark?'#FF6FB5':'#ED2B8C'};justify-content:center;box-shadow:0 4px 12px rgba(237,43,140,.35)">${I('add','#fff',24,2.2)}</span></div>`;
  const on=k===active;return `<div class="col" style="flex:1;align-items:center;gap:2px;padding:6px 0;border-radius:18px;${on?`background:${T===TOK.dark?'rgba(248,228,92,.16)':'rgba(248,228,92,.7)'}`:''}">${I(k,on?(T===TOK.dark?T.lemon:T.brand):T.text2,22,on?2.1:1.75)}<span style="font-size:11px;font-weight:${on?600:500};color:${on?(T===TOK.dark?T.lemon:T.brand):T.text2}">${t(L,en,ar)}</span></div>`;}).join('');
 return `<div class="fx" style="position:absolute;left:12px;right:12px;bottom:22px;height:64px;padding:4px;border-radius:26px;background:${T===TOK.dark?'rgba(21,27,69,.78)':'rgba(255,255,255,.82)'};box-shadow:0 10px 26px rgba(23,52,190,.18),inset 0 0 0 1px ${T===TOK.dark?'rgba(210,218,255,.18)':'rgba(255,255,255,.95)'};backdrop-filter:blur(18px)">${items}</div>`;}
function navB(T,L,active){ // B · minimal integrated with selected pill
 const items=TABS.map(([k,en,ar])=>{const on=k===active;if(k==='add')return `<div class="col" style="flex:1;align-items:center;gap:4px"><span class="fx" style="width:56px;height:32px;border-radius:16px;background:${T.primary};justify-content:center">${I('add',T.onPrimary,22,2.2)}</span><span style="font-size:12px;font-weight:600;color:${T.text}">${t(L,en,ar)}</span></div>`;
  return `<div class="col" style="flex:1;align-items:center;gap:4px"><span class="fx" style="width:56px;height:32px;border-radius:16px;justify-content:center;${on?`background:${T.brandSoft}`:''}">${I(k,on?T.brand:T.text2,22,on?2.1:1.75)}</span><span style="font-size:12px;font-weight:${on?600:500};color:${on?T.text:T.text2}">${t(L,en,ar)}</span></div>`;}).join('');
 return `<div class="fx" style="position:absolute;left:0;right:0;bottom:0;height:86px;padding:8px 4px 22px;background:${T.nav};border-top:1px solid ${T.navLine}">${items}</div>`;}
function navC(T,L,active){ // C · Signature: integrated bar, sculptural lemon Add
 const items=TABS.map(([k,en,ar])=>{const on=k===active;
  if(k==='add')return `<div class="col" style="flex:1;align-items:center;gap:4px;margin-top:-34px"><span class="fx" style="width:60px;height:60px;border-radius:21px;background:${T.lemon};justify-content:center;box-shadow:0 0 0 5px ${T.nav},0 8px 18px ${T===TOK.dark?'rgba(0,0,0,.45)':'rgba(23,52,190,.22)'}">${I('add',T.onLemon,28,2.3)}</span><span style="font-size:12px;font-weight:600;color:${T.text}">${t(L,en,ar)}</span></div>`;
  return `<div class="col" style="flex:1;align-items:center;gap:4px;position:relative"><span style="position:relative;width:26px;height:26px">${on?`<i style="position:absolute;inset:-4px -10px;border-radius:12px;background:${T.brandSoft}"></i>`:''}<span style="position:relative">${I(k,on?T.brand:T.text2,26,on?2.1:1.75)}</span></span><span style="font-size:12px;font-weight:${on?600:500};color:${on?T.brand:T.text2}">${t(L,en,ar)}</span></div>`;}).join('');
 return `<div class="fx" style="position:absolute;left:0;right:0;bottom:0;height:88px;padding:10px 6px 24px;background:${T.nav};border-top:1px solid ${T.navLine};border-radius:22px 22px 0 0">${items}</div>`;}
const NAV={A:navA,B:navB,C:navC};

/* ---------- Home (navigation demo content) ---------- */
function home(L,th,concept='C'){const T=TOK[th];
 const row=(f,name,meta,badge,tone)=>`<div class="fx" style="gap:12px;padding:10px 0">${food(f,44,12)}<div class="col f1"><span style="${TYPE.bodyM};color:${T.text}">${name}</span><span style="${TYPE.sub};color:${T.text2}">${meta}</span></div><span style="${TYPE.meta};font-weight:600;padding:4px 10px;border-radius:99px;background:${tone[0]};color:${tone[1]}">${badge}</span></div>`;
 const inner=`${H.standard(T,L,t(L,'Good evening','مساء الخير'),iconBtn('search',T)+iconBtn('bell',T))}
 <div style="padding:4px 20px 0" class="col">
  <div class="fx" style="gap:10px">
   <div class="col f1" style="padding:14px;border-radius:18px;background:${th==='dark'?'#14257E':'#1734BE'};color:#fff;gap:6px">${I('water','#7FE3FF',22)}<span style="${TYPE.metric}">${loc('1.25',L)} <span style="font-size:15px;font-weight:500;opacity:.75">${t(L,'L','لتر')}</span></span><span style="${TYPE.sub};opacity:.8">${t(L,'of 2 L water','من ٢ لتر ماء')}</span></div>
   <div class="col f1" style="padding:14px;border-radius:18px;background:${T.surface};gap:6px;box-shadow:inset 0 0 0 1px ${T.line}">${I('nutrition',T.bloom,22)}<span style="${TYPE.metric}">${loc('1,240',L)}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,'of 2,000 kcal','من ٢٬٠٠٠ سعرة')}</span></div>
  </div>
  <div class="fx" style="margin:20px 0 4px"><span class="f1" style="${TYPE.section}">${t(L,'Use soon','استخدمه قريبًا')}</span><span style="${TYPE.sub};color:${T.brand};font-weight:600">${t(L,'See all','عرض الكل')}</span></div>
  ${row('yogurt',t(L,'Yogurt','زبادي'),t(L,'Fridge · 500 g','الثلاجة · ٥٠٠ جم'),t(L,'Fri','الجمعة'),[T.amberSoft,T.amber])}
  ${row('spinach',t(L,'Spinach','سبانخ'),t(L,'Fridge · 1 bunch','الثلاجة · حزمة'),t(L,'2 days','يومان'),[T.amberSoft,T.amber])}
  ${row('feta-cheese',t(L,'Feta cheese','جبنة فيتا'),t(L,'Fridge · 250 g','الثلاجة · ٢٥٠ جم'),t(L,'5 days','٥ أيام'),[T.surface2,T.text2])}
  <div class="fx" style="margin:16px 0 4px"><span class="f1" style="${TYPE.section}">${t(L,'Shopping','التسوق')}</span><span style="${TYPE.sub};color:${T.brand};font-weight:600">${t(L,'8 to buy','٨ للشراء')}</span></div>
  ${row('tomato',t(L,'Tomatoes','طماطم'),t(L,'1 kg','١ كجم'),t(L,'To buy','للشراء'),[T.brandSoft,T.brand])}
  ${row('whole-milk',t(L,'Whole milk','حليب كامل الدسم'),t(L,'2 L','٢ لتر'),t(L,'To buy','للشراء'),[T.brandSoft,T.brand])}
 </div>`;
 return phone(L,th,inner,NAV[concept](T,L,'home'));}

/* ---------- Add to Remi (Add Food Studio) ---------- */
function segmented(T,L,active){const tabs=[['kitchen','Kitchen','المطبخ'],['shopping','Shopping','التسوق'],['recipes','Recipe','وصفة']];
 return `<div class="fx" style="margin:4px 20px 0;padding:4px;border-radius:16px;background:${T.input};gap:4px">${tabs.map(([k,en,ar])=>{const on=k===active;return `<div class="fx f1" style="height:44px;border-radius:12px;justify-content:center;gap:7px;${on?`background:${T.surface};box-shadow:0 1px 3px rgba(11,16,48,.12)`:''}">${I(k,on?T.brand:T.text2,20,on?2:1.75)}<span style="font-size:15px;font-weight:${on?600:500};color:${on?T.text:T.text2}">${t(L,en,ar)}</span></div>`}).join('')}</div>`;}
function methodRow(T,L,icon,fg,bg,title,sub,last){return `<div class="fx" style="gap:14px;padding:14px 16px">${tile(icon,fg,bg)}<div class="col f1" style="gap:2px"><span style="${TYPE.bodyM};font-weight:600;color:${T.text}">${title}</span><span style="${TYPE.sub};color:${T.text2}">${sub}</span></div>${I('chevron',T.text3,20,1.9,L)}</div>${last?'':hairline(T)}`;}
function ateRow(T,L){return `<div class="fx" style="margin:16px 20px 0;gap:12px;padding:12px 16px;border-radius:16px;box-shadow:inset 0 0 0 1px ${T.line}">${I('nutrition',T.bloom,22)}<div class="col f1"><span style="${TYPE.sub};color:${T.text2}">${t(L,'Already ate something?','هل أكلت شيئًا بالفعل؟')}</span><span style="${TYPE.sub};font-weight:600;color:${T.text}">${t(L,'Log it in Nutrition','سجّله في التغذية')}</span></div>${I('chevron',T.text3,20,1.9,L)}</div>`;}
function addKitchen(L,th){const T=TOK[th];
 const inner=`${H.modal(T,L,t(L,'Add to Remi','أضف إلى ريمي'))}${segmented(T,L,'kitchen')}
 <div style="padding:14px 20px 8px;${TYPE.sub};color:${T.text2}">${t(L,'Everything you add is reviewed before it’s saved.','كل ما تضيفه تراجعه قبل الحفظ.')}</div>
 <div style="margin:0 20px;padding:16px;border-radius:20px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}" class="col">
  <div class="fx" style="gap:12px">${tile('kitchen',T.brand,T.brandSoft)}<div class="col f1"><span style="${TYPE.bodyM};font-weight:600">${t(L,'Type an ingredient','أضف مكوّنًا')}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,'Search, set the amount and where it’s kept','ابحث وحدد الكمية ومكان الحفظ')}</span></div></div>
  ${field(t(L,'Search ingredients','ابحث عن مكوّن'),T,L,'search','',false,'margin-top:14px')}
 </div>
 <div style="margin:12px 20px 0;border-radius:20px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">
  ${methodRow(T,L,'receipt',T.amber,T.amberSoft,t(L,'Read a receipt','اقرأ إيصالًا'),t(L,'Photo or gallery, then approve each item','صورة أو من المعرض، ثم وافق على كل عنصر'))}
  ${methodRow(T,L,'barcode',th==='dark'?T.lemon:'#6B5A00',T.lemonSoft,t(L,'Scan a barcode','امسح باركودًا'),t(L,'Look up a packaged product','ابحث عن منتج مغلّف'))}
  ${methodRow(T,L,'mic',T.bloom,T.bloomSoft,t(L,'Say or type a purchase','قل أو اكتب مشترياتك'),t(L,'Speak or type a list, then review it','تحدّث أو اكتب قائمة ثم راجعها'),true)}
 </div>${ateRow(T,L)}`;
 return phone(L,th,inner);}
function addShopping(L,th){const T=TOK[th];
 const scope=(icon,txt,fg,bg)=>`<span class="fx" style="gap:5px;align-self:flex-start;margin-top:6px;padding:3px 9px 3px 7px;border-radius:99px;background:${bg};${TYPE.meta};font-weight:600;color:${fg}">${I(icon,fg,15,2)}${txt}</span>`;
 const inner=`${H.modal(T,L,t(L,'Add to Remi','أضف إلى ريمي'))}${segmented(T,L,'shopping')}
 <div style="padding:14px 20px 8px;${TYPE.sub};color:${T.text2}">${t(L,'Shared lists sync with your household. Quick lists stay on this phone.','القوائم المشتركة تتزامن مع أسرتك. القوائم السريعة تبقى على هذا الهاتف.')}</div>
 <div style="margin:0 20px;border-radius:20px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">
  <div class="fx" style="gap:14px;padding:16px">${tile('shopping',T.brand,T.brandSoft)}<div class="col f1"><span style="${TYPE.bodyM};font-weight:600">${t(L,'Add a needed item','أضف عنصرًا مطلوبًا')}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,'Search food and add it to the list','ابحث عن طعام وأضفه إلى القائمة')}</span>${scope('household',t(L,'Household · Weekly shop','الأسرة · تسوق الأسبوع'),T.brand,T.brandSoft)}</div>${I('chevron',T.text3,20,1.9,L)}</div>${hairline(T)}
  <div class="fx" style="gap:14px;padding:16px">${tile('list',T.amber,T.amberSoft)}<div class="col f1"><span style="${TYPE.bodyM};font-weight:600">${t(L,'Write a quick list','اكتب قائمة سريعة')}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,'One line at a time, no account needed','سطرًا بسطر، دون مزامنة')}</span>${scope('lock',t(L,'Private · This phone only','خاصة · هذا الهاتف فقط'),T.text2,T.surface2)}</div>${I('chevron',T.text3,20,1.9,L)}</div>
 </div>
 <div style="margin:12px 20px 0;padding:14px 16px;border-radius:20px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}" class="col">
  <div class="fx" style="gap:10px">${I('household',T.text2,20)}<span class="f1" style="${TYPE.sub};font-weight:600;color:${T.text}">${t(L,'Weekly shop','تسوق الأسبوع')}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,'8 to buy','٨ للشراء')}</span></div>
  <div class="col" style="margin:6px 0 10px">${ITEMS.slice(0,3).map(([f,en,ar,qen,qar])=>`<div class="fx" style="gap:10px;padding:6px 0">${food(f,32,8)}<span class="f1" style="${TYPE.body};color:${T.text}">${t(L,en,ar)}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,qen,qar)}</span></div>`).join('')}<span style="${TYPE.sub};color:${T.text2};padding-top:4px">${t(L,'and 5 more','و٥ أخرى')}</span></div>
  ${btn(t(L,'Open household list','افتح قائمة الأسرة'),T,'tonal')}
 </div>`;
 return phone(L,th,inner);}
function addRecipe(L,th){const T=TOK[th];
 const step=(n,icon,title,sub)=>`<div class="fx" style="gap:12px;padding:8px 0"><span class="fx" style="width:32px;height:32px;border-radius:16px;background:${T.surface2};justify-content:center;flex:none">${I(icon,T.text2,18)}</span><div class="col f1"><span style="${TYPE.sub};font-weight:600;color:${T.text}">${title}</span><span style="${TYPE.sub};color:${T.text2}">${sub}</span></div></div>`;
 const inner=`${H.modal(T,L,t(L,'Add to Remi','أضف إلى ريمي'))}${segmented(T,L,'recipes')}
 <div style="padding:14px 20px 8px;${TYPE.sub};color:${T.text2}">${t(L,'Save recipes you actually want to cook.','احفظ الوصفات التي تريد طهيها فعلًا.')}</div>
 <div style="margin:0 20px;padding:16px;border-radius:20px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}" class="col">
  <div class="fx" style="gap:12px">${tile('link',T.bloom,T.bloomSoft)}<div class="col f1"><span style="${TYPE.bodyM};font-weight:600">${t(L,'Save a recipe from a link','احفظ وصفة من رابط')}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,'Works with supported recipe sites','يعمل مع مواقع الوصفات المدعومة')}</span></div></div>
  <div class="fx" style="gap:8px;margin-top:14px">${field(t(L,'Paste a recipe link','ألصق رابط الوصفة'),T,L,'link','',false,'flex:1')}<span class="fx" style="height:50px;padding:0 14px;border-radius:14px;box-shadow:inset 0 0 0 1.5px ${T.line};gap:6px;${TYPE.sub};font-weight:600;color:${T.text}">${I('clipboard',T.text,18)}${t(L,'Paste','لصق')}</span></div>
  <div style="margin-top:12px">${btn(t(L,'Import recipe','استورد الوصفة'),T,'disabled')}</div>
 </div>
 <div style="margin:12px 20px 0;padding:8px 16px;border-radius:20px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">
  ${step(1,'link',t(L,'Import','استيراد'),t(L,'Remi reads the ingredients and steps','يقرأ ريمي المكونات والخطوات'))}
  ${step(2,'eye',t(L,'Review','مراجعة'),t(L,'Check every line before anything is saved','راجع كل سطر قبل أي حفظ'))}
  ${step(3,'recipes',t(L,'Save','حفظ'),t(L,'It joins your recipes, ready to cook','تنضم إلى وصفاتك جاهزة للطهي'))}
 </div>
 <div class="fx" style="margin:12px 20px 0;gap:12px;padding:14px 16px;border-radius:16px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">${I('recipes',T.text2,22)}<span class="f1" style="${TYPE.bodyM};color:${T.text}">${t(L,'Your recipes','وصفاتك')}</span><span style="${TYPE.sub};color:${T.text2}">${loc('24',L)}</span>${I('chevron',T.text3,20,1.9,L)}</div>
 ${ateRow(T,L)}`;
 return phone(L,th,inner);}

/* ---------- Add ingredient ---------- */
function addIngredient(L,th){const T=TOK[th];
 const place=(icon,label,on)=>`<div class="col f1" style="height:76px;border-radius:16px;align-items:center;justify-content:center;gap:6px;background:${on?T.brandSoft:T.surface};box-shadow:inset 0 0 0 ${on?2:1}px ${on?T.brand:T.line};position:relative">${on?`<span style="position:absolute;top:6px;inset-inline-end:6px">${I('check',T.brand,16,2.4)}</span>`:''}${I(icon,on?T.brand:T.text2,24,on?2:1.75)}<span style="font-size:14px;font-weight:${on?600:500};color:${on?T.brand:T.text}">${label}</span></div>`;
 const opt=(icon,label,value,set)=>`<div class="fx" style="gap:12px;padding:13px 16px">${I(icon,T.text2,20)}<span class="f1" style="${TYPE.body};color:${T.text}">${label}</span><span style="${TYPE.body};color:${set?T.text:T.text3};font-weight:${set?500:400}">${value}</span>${I('chevron',T.text3,18,1.9,L)}</div>`;
 const inner=`${H.detail(T,L,t(L,'Add ingredient','أضف مكوّنًا'))}
 <div class="col" style="padding:4px 20px 0;gap:18px">
  <div class="fx" style="gap:12px;padding:12px;border-radius:18px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">${food('tomato',52,12)}<div class="col f1"><span style="font-size:18px;line-height:24px;font-weight:600">${t(L,'Tomatoes','طماطم')}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,'Vegetables','خضروات')}</span></div><span style="${TYPE.sub};font-weight:600;color:${T.brand};padding:8px">${t(L,'Change','تغيير')}</span></div>
  <div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${t(L,'Amount','الكمية')}</span>
   <div class="fx" style="gap:10px"><div class="fx" style="height:54px;border-radius:14px;background:${T.input};direction:ltr"><span class="fx" style="width:50px;height:54px;justify-content:center;font-size:24px;color:${T.brand}">−</span><span style="width:64px;text-align:center;font-size:20px;font-weight:600;color:${T.text}">${loc('1.5',L)}</span><span class="fx" style="width:50px;height:54px;justify-content:center;font-size:24px;color:${T.brand}">+</span></div>
   <div class="fx f1" style="height:54px;border-radius:14px;background:${T.input};padding:0 14px;gap:8px"><span class="f1" style="${TYPE.bodyM};color:${T.text}">${t(L,'Kilograms','كيلوجرام')}</span>${I('chevronDown',T.text2,20)}</div></div></div>
  <div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${t(L,'Keep in','مكان الحفظ')}</span>
   <div class="fx" style="gap:8px">${place('fridge',t(L,'Fridge','الثلاجة'),true)}${place('freezer',t(L,'Freezer','الفريزر'))}${place('pantry',t(L,'Pantry','المخزن'))}${place('counter',t(L,'Counter','الطاولة'))}</div>
   <div class="fx" style="gap:6px;${TYPE.meta};color:${T.text2}">${I('info',T.text3,16)}${t(L,'Suggested by Remi’s storage guide','مقترح من دليل التخزين في ريمي')}</div></div>
  <div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${t(L,'Optional details','تفاصيل اختيارية')}</span>
   <div style="border-radius:18px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">${opt('calendar',t(L,'Bought','تاريخ الشراء'),t(L,'Today','اليوم'),true)}<div style="height:1px;background:${T.line};margin-inline-start:48px"></div>${opt('clock',t(L,'Expires','تاريخ الانتهاء'),t(L,'Not set','غير محدد'))}</div>
   <span style="${TYPE.meta};color:${T.text3}">${t(L,'Leave it empty if you’re not sure. Remi never guesses a real expiry date.','اتركه فارغًا إن لم تكن متأكدًا. ريمي لا يخمّن تاريخ انتهاء حقيقيًا.')}</span></div>
 </div>
 <div style="position:absolute;left:0;right:0;bottom:0;padding:12px 20px 26px;background:${T.bg};border-top:1px solid ${T.line}">${btn(t(L,'Add to Kitchen','أضف إلى المطبخ'),T,'primary','check')}</div>`;
 return phone(L,th,inner);}

/* ---------- Shopping list ---------- */
function shopRow(T,L,[f,en,ar,qen,qar],done,aisle){return `<div class="fx" style="gap:12px;padding:9px 0">${done?`<span class="fx" style="width:28px;height:28px;border-radius:14px;background:${T.green};justify-content:center;flex:none">${I('check',T===TOK.dark?'#0B1030':'#fff',17,2.6)}</span>`:`<span style="width:28px;height:28px;border-radius:14px;box-shadow:inset 0 0 0 2px ${T.text3};flex:none"></span>`}
 ${food(f,40,10).replace('style="','style="'+(done?'opacity:.5;':''))}<div class="col f1"><span style="${TYPE.bodyM};color:${done?T.text3:T.text};${done?'text-decoration:line-through':''}">${t(L,en,ar)}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,qen,qar)}${aisle?' · '+aisle:''}</span></div>${I('dots',T.text3,20,2.4)}</div>`;}
function shopping(L,th,sheet=false){const T=TOK[th];
 const chip=(label,on)=>`<span class="fx" style="height:36px;padding:0 14px;border-radius:18px;flex:none;${TYPE.sub};font-weight:${on?600:500};${on?`background:${T.brand};color:${T===TOK.dark?'#0B1030':'#fff'}`:`box-shadow:inset 0 0 0 1px ${T.line};color:${T.text}`}">${label}</span>`;
 const inner=`${H.detail(T,L,t(L,'Shopping','التسوق'),iconBtn('dots',T))}
 <div class="col" style="padding:0 20px;gap:14px">
  <div class="fx" style="gap:14px;padding:14px 16px;border-radius:18px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">
   <div class="col f1" style="gap:8px"><div class="fx" style="gap:8px">${I('household',T.text2,18)}<span style="${TYPE.sub};font-weight:600;color:${T.text}">${t(L,'Weekly shop','تسوق الأسبوع')}</span>${I('chevronDown',T.text2,18)}</div>
    <div class="fx" style="gap:8px;align-items:baseline"><span style="${TYPE.metric}">${loc('8',L)}</span><span style="${TYPE.body};color:${T.text2}">${t(L,'to buy · 4 bought','للشراء · ٤ تم شراؤها')}</span></div>
    <div style="height:6px;border-radius:3px;background:${T.surface2};overflow:hidden"><i style="display:block;width:33%;height:100%;border-radius:3px;background:${T.green}"></i></div>
    <div class="fx" style="gap:8px;margin-top:4px">${[['meals',t(L,'From meal plan','من خطة الوجبات')],['list',t(L,'Quick list','قائمة سريعة')]].map(([ic,lb])=>`<span class="fx" style="height:38px;padding:0 12px;border-radius:12px;background:${T.brandSoft};gap:6px;${TYPE.sub};font-weight:600;color:${T.brand}">${I(ic,T.brand,18,2)}${lb}</span>`).join('')}</div></div></div>
  ${field(t(L,'Search your list','ابحث في قائمتك'),T,L)}
  <div class="fx" style="gap:8px;overflow:hidden">${chip(t(L,'To buy 8','للشراء ٨'),true)}${chip(t(L,'Bought 4','تم ٤'))}${chip(t(L,'All 12','الكل ١٢'))}${chip(t(L,'By aisle','حسب القسم'))}</div>
  <div class="col"><span style="${TYPE.section};color:${T.text2};margin-top:2px">${t(L,'Produce','خضار وفاكهة')}</span>
   ${ITEMS.slice(0,4).map(i=>shopRow(T,L,i)).join('')}
   <span style="${TYPE.section};color:${T.text2};margin-top:8px">${t(L,'Dairy & bakery','ألبان ومخبوزات')}</span>
   ${ITEMS.slice(4,6).map(i=>shopRow(T,L,i)).join('')}</div>
 </div>
 <div style="position:absolute;left:0;right:0;bottom:0;padding:12px 20px 26px;background:${T.bg};border-top:1px solid ${T.line}">${btn(t(L,'Add item','إضافة عنصر'),T,'primary','add')}</div>${sheet?addSheet(T,L):''}`;
 return phone(L,th,inner);}
function keyboard(T,L){const rows=L==='ar'?['ضصثقفغعهخحج','شسيبلاتنمك','ئءؤرىةوزظ']:['qwertyuiop','asdfghjkl','zxcvbnm'];
 return `<div style="position:absolute;left:0;right:0;bottom:0;height:250px;background:${T.key};padding:10px 4px 30px;direction:ltr" class="col">${rows.map((r,i)=>`<div class="fx" style="gap:5px;justify-content:center;margin-bottom:9px;padding:0 ${i*14}px">${[...r].map(k=>`<span class="fx" style="flex:1;max-width:32px;height:40px;border-radius:6px;background:${T.keyFace};justify-content:center;font-size:17px;color:${T.text}">${k}</span>`).join('')}</div>`).join('')}<div class="fx" style="gap:5px;padding:0 4px"><span style="width:64px;height:40px;border-radius:6px;background:${T.keyFace}"></span><span class="f1" style="height:40px;border-radius:6px;background:${T.keyFace}"></span><span style="width:64px;height:40px;border-radius:6px;background:${T.brand}"></span></div></div>`;}
function addSheet(T,L){
 const res=(f,en,ar,cat,on)=>`<div class="fx" style="gap:12px;padding:8px 10px;border-radius:14px;${on?`background:${T.brandSoft}`:''}">${food(f,38,10)}<div class="col f1"><span style="${TYPE.bodyM};color:${T.text}">${t(L,en,ar)}</span><span style="${TYPE.meta};color:${T.text2}">${cat}</span></div>${on?I('check',T.brand,20,2.4):''}</div>`;
 const unit=(u,on)=>`<span class="fx" style="height:40px;padding:0 14px;border-radius:12px;${TYPE.sub};font-weight:${on?600:500};${on?`background:${T.brand};color:${T===TOK.dark?'#0B1030':'#fff'}`:`box-shadow:inset 0 0 0 1px ${T.line};color:${T.text}`}">${u}</span>`;
 return `<div style="position:absolute;inset:0;background:${T.scrim}"></div>
 <div class="col" style="position:absolute;left:0;right:0;bottom:250px;top:120px;background:${T.surface};border-radius:24px 24px 0 0;padding:8px 20px 14px">
  <i style="align-self:center;width:40px;height:5px;border-radius:3px;background:${T.line};margin-bottom:6px"></i>
  <div class="fx"><span class="f1" style="${TYPE.head}">${t(L,'Add item','إضافة عنصر')}</span><span class="fx" style="width:40px;height:40px;justify-content:center;margin-inline-end:-8px">${I('close',T.text,22,1.9)}</span></div>
  <span class="fx" style="gap:6px;align-self:flex-start;margin:4px 0 12px;padding:5px 10px 5px 8px;border-radius:99px;background:${T.brandSoft};${TYPE.meta};font-weight:600;color:${T.brand}">${I('household',T.brand,15,2)}${t(L,'Weekly shop · Household','تسوق الأسبوع · الأسرة')}${I('chevronDown',T.brand,15,2)}</span>
  ${field(t(L,'Search food','ابحث عن طعام'),T,L,'search',t(L,'tom','طما'),true)}
  <div class="col" style="margin-top:8px">${res('tomato','Tomatoes','طماطم',t(L,'Vegetables','خضروات'),true)}${res('tomato','Cherry tomatoes','طماطم شيري',t(L,'Vegetables','خضروات'))}</div>
  <div class="fx" style="gap:8px;margin-top:10px"><div class="fx" style="height:40px;border-radius:12px;background:${T.input};direction:ltr"><span style="width:38px;text-align:center;font-size:20px;color:${T.brand}">−</span><span style="width:30px;text-align:center;font-weight:600">${loc('2',L)}</span><span style="width:38px;text-align:center;font-size:20px;color:${T.brand}">+</span></div>${unit(t(L,'kg','كجم'),true)}${unit(t(L,'g','جم'))}${unit(t(L,'pcs','قطعة'))}</div>
  <div style="margin-top:auto">${btn(t(L,'Add 2 kg tomatoes','أضف ٢ كجم طماطم'),T,'primary','add')}</div>
 </div>${keyboard(T,L)}`;}

/* ---------- Receipt ---------- */
function receipt(L,th){const T=TOK[th];
 const tip=(icon,txt)=>`<div class="fx" style="gap:10px;padding:7px 0">${I(icon,T.text2,20)}<span style="${TYPE.sub};color:${T.text}">${txt}</span></div>`;
 const lines=[70,52,64,44,58,38].map((w,i)=>`<i style="display:block;height:6px;width:${w}%;border-radius:3px;background:#C9CCD8;margin:${i===3?'12px':'7px'} 0"></i>`).join('');
 const inner=`${H.detail(T,L,t(L,'Scan a receipt','امسح إيصالًا'))}
 <div class="col" style="padding:4px 20px 0;gap:14px">
  <div style="height:286px;border-radius:22px;background:${T.camera};position:relative;overflow:hidden" class="fx">
   <div style="position:absolute;left:50%;top:22px;width:138px;height:192px;transform:translateX(-50%) rotate(-2deg);background:#FBFAF6;border-radius:4px;padding:14px 14px;top:30px;height:226px;width:160px;box-shadow:0 10px 24px rgba(0,0,0,.35)">${lines}<i style="display:block;height:8px;width:40%;margin-top:14px;margin-inline-start:auto;border-radius:3px;background:#8C91A6"></i></div>
   <div style="position:absolute;inset:16px 64px">${['top:0;left:0;border-top:3px solid;border-left:3px solid;border-top-left-radius:10px','top:0;right:0;border-top:3px solid;border-right:3px solid;border-top-right-radius:10px','bottom:0;left:0;border-bottom:3px solid;border-left:3px solid;border-bottom-left-radius:10px','bottom:0;right:0;border-bottom:3px solid;border-right:3px solid;border-bottom-right-radius:10px'].map(s=>`<i style="position:absolute;width:26px;height:26px;${s};border-color:#F8E45C"></i>`).join('')}</div>
  </div>
  <div class="fx" style="gap:8px">${btn(t(L,'Take photo','التقط صورة'),T,'primary','camera','flex:1')}${btn(t(L,'Gallery','المعرض'),T,'outline','gallery')}</div>
  <div style="padding:6px 16px;border-radius:18px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">${tip('frame',t(L,'Whole receipt flat and inside the frame','الإيصال كاملًا ومسطحًا داخل الإطار'))}${tip('light',t(L,'Bright, even light without shadows','إضاءة ساطعة متساوية بلا ظلال'))}${tip('receipt',t(L,'One receipt per photo','إيصال واحد في كل صورة'))}</div>
  <div class="fx" style="gap:12px;padding:14px 16px;border-radius:16px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">${I('keyboard',T.text2,22)}<span class="f1" style="${TYPE.bodyM};color:${T.text}">${t(L,'Type or paste the receipt','اكتب الإيصال أو ألصقه')}</span>${I('chevron',T.text3,20,1.9,L)}</div>
  <div class="fx" style="gap:8px;${TYPE.meta};color:${T.text2}">${I('lock',T.text3,16)}${t(L,'Receipt photos stay private to your account. You review every item before it’s added.','صور الإيصالات خاصة بحسابك، وتراجع كل عنصر قبل إضافته.')}</div>
 </div>`;
 return phone(L,th,inner);}

/* ---------- Voice and typed purchases ---------- */
function voice(L,th,state='ready'){const T=TOK[th];const rec=state==='listening';
 const ex=e=>`<span style="padding:7px 12px;border-radius:99px;background:${T.surface2};${TYPE.sub};color:${T.text}">${e}</span>`;
 const red=th==='dark'?'#FF7A92':'#D12A4A';
 const inner=`${H.detail(T,L,t(L,'Add purchases','أضف مشترياتك'))}
 <div class="col" style="padding:6px 20px 0;gap:16px">
  <div class="col" style="align-items:center;gap:12px;padding:22px 16px 18px;border-radius:22px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">
   <span class="fx" style="position:relative;width:96px;height:96px;justify-content:center">${rec?`<i style="position:absolute;inset:-10px;border-radius:50%;box-shadow:0 0 0 2px ${red}33"></i>`:''}<span class="fx" style="width:84px;height:84px;border-radius:42px;background:${rec?red:T.brand};justify-content:center;box-shadow:0 8px 18px ${rec?red+'55':'rgba(23,52,190,.3)'}">${I(rec?'stop':'mic',rec?'#fff':(th==='dark'?'#0B1030':'#fff'),34,2.1)}</span></span>
   <span style="${TYPE.head}">${rec?t(L,'Listening…','أستمع…'):t(L,'Tap to speak','اضغط للتحدث')}</span>
   <span class="fx" style="gap:6px;${TYPE.sub};color:${rec?red:T.text2}">${rec?`<i style="width:8px;height:8px;border-radius:4px;background:${red}"></i>${t(L,'Recording · tap to stop','يسجّل · اضغط للإيقاف')}`:t(L,'Say what you bought, in your own words','قل ما اشتريته بكلماتك')}</span>
  </div>
  ${rec?'':`<div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${t(L,'For example','مثال')}</span><div class="fx" style="gap:8px;flex-wrap:wrap">${ex(t(L,'2 kilos of tomatoes','٢ كيلو طماطم'))}${ex(t(L,'a litre of milk','لتر لبن'))}${ex(t(L,'6 eggs','٦ بيضات'))}</div></div>`}
  <div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${rec?t(L,'What Remi hears','ما يسمعه ريمي'):t(L,'Your list','قائمتك')}</span>
   <div style="min-height:${rec?250:178}px;border-radius:16px;background:${T.input};padding:14px;${TYPE.body};color:${rec?T.text:T.text3};${rec?`box-shadow:inset 0 0 0 2px ${T.brand}`:''}">${rec?t(L,'Two kilos of tomatoes, a litre of milk and a pack of pita bread','اتنين كيلو طماطم ولتر لبن وكيس عيش بلدي')+`<i style="display:inline-block;width:1.5px;height:19px;background:${T.brand};vertical-align:-3px;margin-inline-start:2px"></i>`:t(L,'Or type your purchases, one per line','أو اكتب مشترياتك، كل صنف في سطر')}</div>
   ${rec?`<span style="${TYPE.meta};color:${T.text2}">${t(L,'You can edit the text before reviewing.','يمكنك تعديل النص قبل المراجعة.')}</span>`:''}</div>
 </div>
 <div style="position:absolute;left:0;right:0;bottom:0;padding:12px 20px 26px;background:${T.bg};border-top:1px solid ${T.line}">${btn(t(L,'Review purchases','راجع المشتريات'),T,rec?'primary':'disabled','check')}</div>`;
 return phone(L,th,inner);}

/* ---------- Barcode scanner ---------- */
function barcode(L,th){const T=TOK[th];const ink='#F2F3FA';
 const inner=`<div style="position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 35%,#2A3150 0%,#0B0E1C 70%)"></div>
 <div style="position:relative">${H.detail({...T,text:ink},L,t(L,'Scan a barcode','امسح باركودًا'))}</div>
 <div style="position:absolute;top:150px;left:50%;width:260px;height:170px;transform:translateX(-50%)">
  ${['top:0;left:0;border-top:4px solid;border-left:4px solid;border-top-left-radius:16px','top:0;right:0;border-top:4px solid;border-right:4px solid;border-top-right-radius:16px','bottom:0;left:0;border-bottom:4px solid;border-left:4px solid;border-bottom-left-radius:16px','bottom:0;right:0;border-bottom:4px solid;border-right:4px solid;border-bottom-right-radius:16px'].map(s=>`<i style="position:absolute;width:40px;height:40px;${s};border-color:#F8E45C"></i>`).join('')}
  <div class="fx" style="position:absolute;inset:44px 40px;gap:4px;justify-content:center;opacity:.55">${[3,1,2,1,3,2,1,1,3,1,2,3,1,2].map(w=>`<i style="width:${w*2}px;height:80px;background:#E8EAF2"></i>`).join('')}</div>
 </div>
 <div style="position:absolute;top:340px;left:0;right:0;text-align:center;${TYPE.body};color:${ink}">${t(L,'Line up the barcode inside the frame','ضع الباركود داخل الإطار')}</div>
 <div class="col" style="position:absolute;left:0;right:0;bottom:0;padding:18px 20px 28px;gap:10px;background:${T.surface};border-radius:24px 24px 0 0">
  <span style="${TYPE.section};color:${T.text2}">${t(L,'Can’t scan it?','لا يمكن مسحه؟')}</span>
  <div class="fx" style="gap:12px;padding:12px 14px;border-radius:16px;background:${T.input}">${I('keyboard',T.text2,22)}<span class="f1" style="${TYPE.bodyM};color:${T.text}">${t(L,'Type the barcode number','اكتب رقم الباركود')}</span>${I('chevron',T.text3,20,1.9,L)}</div>
  <div class="fx" style="gap:12px;padding:12px 14px;border-radius:16px;background:${T.input}">${I('mic',T.text2,22)}<span class="f1" style="${TYPE.bodyM};color:${T.text}">${t(L,'Say or type the product','قل أو اكتب اسم المنتج')}</span>${I('chevron',T.text3,20,1.9,L)}</div>
 </div>`;
 return phone(L,th,inner).replace(`background:${T.bg}`,'background:#0B0E1C').replace(`<div class="sb" style="color:${T.sb}">`,`<div class="sb" style="color:${ink};position:relative">`);}

/* ---------- Widget settings and gallery ---------- */
function miniWidget(k,th,L='en'){const d=th==='dark';const w=96,h=72;const n=v=>loc(v,L),tx=(e,a)=>L==='ar'?a:e;
 const S={water:`<div style="width:${w}px;height:${h}px;border-radius:14px;background:linear-gradient(150deg,${d?'#14257E,#0B154F':'#2242D4,#132CA6'});padding:7px;position:relative;color:#fff"><div style="font-size:7px;opacity:.75">${tx('Hydration','الماء')}</div><div style="font-size:15px;font-weight:600;margin-top:6px">${n('1.25')}<span style="font-size:7px"> ${tx('L','لتر')}</span></div><svg width="30" height="30" style="position:absolute;inset-inline-end:7px;top:16px"><circle cx="15" cy="15" r="12" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="4"/><circle cx="15" cy="15" r="12" fill="none" stroke="#7FE3FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="47 75" transform="rotate(-90 15 15)"/></svg><div style="position:absolute;inset-inline-start:7px;bottom:7px;width:34px;height:11px;border-radius:6px;background:#F8E45C"></div></div>`,
 shopping:`<div style="width:${w}px;height:${h}px;border-radius:14px;background:${d?'#111A1D':'#FFFDF4'};display:flex;overflow:hidden"><div style="width:26px;background:${d?'#1F5A3E':'#1D4B35'};color:#fff;padding:6px 4px;font-size:14px;font-weight:600">${n('5')}</div><div style="flex:1;padding:6px">${[1,2,3,4].map(i=>`<div style="display:flex;align-items:center;gap:3px;height:13px;border-bottom:1px solid ${d?'#223':'#eee'}"><i style="width:6px;height:6px;border-radius:3px;box-shadow:inset 0 0 0 1px ${d?'#7ED8A2':'#1D4B35'}"></i><i style="height:3px;width:${30+i*5}px;background:${d?'#556':'#ccd'};border-radius:2px"></i></div>`).join('')}</div></div>`,
 kitchen:`<div style="width:${w}px;height:${h}px;border-radius:14px;background:${d?'#161C33':'#FFFDF4'};padding:7px"><div style="font-size:7px;color:${d?'#ddd':'#141A33'}">${tx('Kitchen','المطبخ')}</div>${[['#F3A73E','#2A1703','2'],[d?'#4A66FF':'#1734BE','#fff','3']].map(([b,c,n])=>`<div style="display:flex;align-items:center;gap:5px;margin-top:6px"><span style="width:20px;height:20px;border-radius:6px;background:${b};color:${c};font-size:10px;font-weight:600;display:flex;align-items:center;justify-content:center">${loc(n,L)}</span><i style="height:4px;width:40px;background:${d?'#445':'#d8d9e0'};border-radius:2px"></i></div>`).join('')}</div>`,
 meals:`<div style="width:${w}px;height:${h}px;border-radius:14px;background:${d?'#05081A':'#0B1030'};padding:6px;display:flex;gap:6px"><img src="../../../mobile-app/assets/food/recipes/eg-koshari.webp" style="width:32px;height:60px;border-radius:6px;object-fit:cover"><div><span style="display:inline-block;background:#F8E45C;color:#0B1030;font-size:6px;font-weight:600;padding:1px 4px;border-radius:4px">${tx('Lunch · Next','الغداء · التالية')}</span><div style="color:#fff;font-size:9px;font-weight:600;margin-top:4px">${tx('Koshari','كشري')}</div></div></div>`,
 nutrition:`<div style="width:${w}px;height:${h}px;border-radius:14px;background:${d?'#14112E':'#EFECFA'};padding:7px;display:flex;align-items:center;gap:6px"><svg width="40" height="40"><circle cx="20" cy="20" r="16" fill="none" stroke="${d?'#2C2852':'#DCD6EF'}" stroke-width="4"/><circle cx="20" cy="20" r="16" fill="none" stroke="${d?'#7C9BFF':'#1734BE'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="62 101" transform="rotate(-90 20 20)"/><circle cx="20" cy="20" r="10" fill="none" stroke="${d?'#2C2852':'#DCD6EF'}" stroke-width="4"/><circle cx="20" cy="20" r="10" fill="none" stroke="${d?'#FF5AA6':'#ED2B8C'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="47 63" transform="rotate(-90 20 20)"/></svg><div style="font-size:9px;font-weight:600;color:${d?'#eee':'#141A33'}">${n('1240')}<div style="font-size:6px;font-weight:400;opacity:.6">${tx('of 2000 kcal','من ٢٠٠٠ سعرة')}</div></div></div>`};
 return S[k];}
function widgets(L,th,part='top'){const T=TOK[th];
 const srow=(title,sub,on,last)=>`<div class="fx" style="gap:12px;padding:14px 16px"><div class="col f1"><span style="${TYPE.bodyM};color:${T.text}">${title}</span><span style="${TYPE.sub};color:${T.text2}">${sub}</span></div>${sw(on,T)}</div>${last?'':`<div style="height:1px;background:${T.line};margin-inline-start:16px"></div>`}`;
 const seg=(opts,sel,icons)=>`<div class="fx" style="padding:4px;border-radius:14px;background:${T.input};gap:4px">${opts.map((o,i)=>`<div class="fx f1" style="height:40px;border-radius:10px;justify-content:center;gap:6px;${i===sel?`background:${T.surface};box-shadow:0 1px 3px rgba(11,16,48,.12)`:''};${TYPE.sub};font-weight:${i===sel?600:500};color:${i===sel?T.text:T.text2}">${icons?I(icons[i],i===sel?T.brand:T.text2,18):''}${o}</div>`).join('')}</div>`;
 const gallery=[['water','Hydration','الماء','Log water in one tap','سجّل الماء بضغطة'],['shopping','Shopping','التسوق','Check items off your list','حدّد العناصر في قائمتك'],['kitchen','Kitchen','المطبخ','What’s expiring or running low','ما سينتهي أو يقل'],['meals','Meals','الوجبات','Your next planned meal','وجبتك المخططة التالية'],['nutrition','Nutrition','التغذية','Today’s energy and protein','طاقة وبروتين اليوم']];
 const card=([k,en,ar,pen,par])=>`<div class="fx" style="gap:12px;padding:12px;border-radius:18px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">${miniWidget(k,th,L)}<div class="col f1" style="gap:2px"><span style="${TYPE.bodyM};font-weight:600;color:${T.text}">${t(L,en,ar)}</span><span style="${TYPE.sub};color:${T.text2}">${t(L,pen,par)}</span><span style="${TYPE.meta};color:${T.text3}">${loc('2×2 · 3×2 · 3×3',L)}</span></div><span class="fx" style="width:40px;height:40px;border-radius:20px;background:${T.brandSoft};justify-content:center">${I('add',T.brand,20,2.2)}</span></div>`;
 const top=`${H.detail(T,L,t(L,'Widgets','أدوات الشاشة الرئيسية'))}
 <div class="col" style="padding:2px 20px 0;gap:14px">
  <div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${t(L,'Privacy on this phone','الخصوصية على هذا الهاتف')}</span>
   <div style="border-radius:18px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line}">${srow(t(L,'Show my data','عرض بياناتي'),t(L,'Turning off clears widgets and cancels pending retries','الإيقاف يمسح الأدوات ويلغي إعادة المحاولة'),true)}${srow(t(L,'Food, list and meal details','تفاصيل الطعام والقوائم والوجبات'),t(L,'Names of foods, items and recipes','أسماء الأطعمة والعناصر والوصفات'),true)}${srow(t(L,'Nutrition totals','إجماليات التغذية'),t(L,'Calories and protein for today','سعرات وبروتين اليوم'),false,true)}</div>
   <div class="fx" style="gap:8px;${TYPE.meta};color:${T.text2}">${I('privacy',T.text3,16)}${t(L,'Anyone using your unlocked phone can see widgets.','يمكن لأي شخص يستخدم هاتفك المفتوح رؤية الأدوات.')}</div></div>
  <div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${t(L,'Appearance','المظهر')}</span>${seg([t(L,'System','النظام'),t(L,'Light','فاتح'),t(L,'Dark','داكن')],0,['auto','sun','moon'])}</div>
  <div class="col" style="gap:8px"><span style="${TYPE.section};color:${T.text2}">${t(L,'Preferences','التفضيلات')}</span>
   <div style="border-radius:18px;background:${T.surface};box-shadow:inset 0 0 0 1px ${T.line};padding:12px 16px" class="col">
    <div class="fx" style="gap:10px;margin-bottom:10px">${I('water',T.text2,20)}<span class="f1" style="${TYPE.bodyM}">${t(L,'Water per tap','الماء لكل ضغطة')}</span></div>${seg([loc('150',L)+t(L,' ml',' مل'),loc('250',L)+t(L,' ml',' مل'),loc('500',L)+t(L,' ml',' مل')],1)}
    <div style="height:1px;background:${T.line};margin:12px -16px"></div>
    <div class="fx" style="gap:10px">${I('shopping',T.text2,20)}<span class="f1" style="${TYPE.bodyM}">${t(L,'Shopping list','قائمة التسوق')}</span><span style="${TYPE.body};color:${T.text2}">${t(L,'Weekly shop','تسوق الأسبوع')}</span>${I('chevron',T.text3,18,1.9,L)}</div>
    <div style="height:1px;background:${T.line};margin:12px -16px"></div>
    <div class="fx" style="gap:10px">${I('retry',T.text2,20,1.75,L)}<span class="f1" style="${TYPE.sub};color:${T.text2}">${t(L,'Updated 2 min ago','حُدّثت قبل دقيقتين')}</span><span style="${TYPE.sub};font-weight:600;color:${T.brand}">${t(L,'Refresh','تحديث')}</span></div>
   </div></div>
 </div>`;
 const bottom=`${H.detail(T,L,t(L,'Widgets','أدوات الشاشة الرئيسية'))}
 <div class="col" style="padding:2px 20px 0;gap:10px"><div class="fx"><span class="f1" style="${TYPE.section};color:${T.text2}">${t(L,'Add to Home Screen','أضف إلى الشاشة الرئيسية')}</span></div>
  ${gallery.map(card).join('')}
  <span style="${TYPE.meta};color:${T.text3}">${t(L,'Android asks you to confirm. Remi shows “Added” only after the launcher confirms.','يطلب أندرويد التأكيد، ولا يعرض ريمي «أُضيفت» إلا بعد تأكيد المشغّل.')}</span></div>`;
 return phone(L,th,part==='top'?top:bottom);}

/* ---------- icon comparison ---------- */
const ICON_MAP=[['home','home','Home'],['kitchen','kitchen','Kitchen'],['shopping','shopping','Shopping'],['nutrition','nutrition','Nutrition'],['recipes','bookOpen','Recipes'],['meals','mealPlan','Meals'],['more','more','More'],['add','add','Add'],['search','search','Search'],['settings','settings','Settings'],['bell','bell','Notifications'],['camera','camera','Camera'],['barcode','barcode','Barcode'],['mic','mic','Microphone'],['calendar','calendar','Calendar'],['water','','Water'],['fridge','kitchen','Fridge'],['freezer','freezer','Freezer'],['pantry','pantry','Pantry'],['counter','','Counter'],['inventory','packageAdd','Inventory'],['edit','edit','Edit'],['trash','trash','Delete'],['check','check','Check'],['back','back','Back'],['close','close','Close'],['retry','','Retry'],['info','info','Information'],['privacy','shield','Privacy'],['receipt','receipt','Receipt'],['link','link','Link'],['keyboard','manual','Type'],['household','users','Household'],['lock','lock','Private'],['gallery','photo','Gallery'],['list','list','Quick list']];
function iconBoard(th){const T=TOK[th];
 return `<div style="background:${T.bg};border-radius:20px;padding:20px;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;max-width:1200px">${ICON_MAP.map(([n,o,label])=>`<div class="col" style="background:${T.surface};border-radius:14px;padding:12px;gap:8px;box-shadow:inset 0 0 0 1px ${T.line}"><span style="font-size:12px;font-weight:600;color:${T.text}">${label}</span><div class="fx" style="gap:12px"><div class="col" style="align-items:center;gap:4px">${OLD(o,T.text3,26)}<span style="font-size:10px;color:${T.text3}">${o?'now':'none'}</span></div>${I('chevron',T.line,14)}<div class="col" style="align-items:center;gap:4px">${I(n,T.text,26)}<span style="font-size:10px;color:${T.brand};font-weight:600">new</span></div></div></div>`).join('')}</div>`;}

const SCREENS={home:(L,th)=>home(L,th,'C'),addKitchen,addShopping,addRecipe,addIngredient,shopping:(L,th)=>shopping(L,th),addItemSheet:(L,th)=>shopping(L,th,true),receipt,voice:(L,th)=>voice(L,th,'ready'),voiceListening:(L,th)=>voice(L,th,'listening'),barcode,widgets:(L,th)=>widgets(L,th,'top'),widgetGallery:(L,th)=>widgets(L,th,'bottom')};
window.RemiUI={SCREENS,home,iconBoard,TOK,I,MODES:[['en','light'],['en','dark'],['ar','light'],['ar','dark']]};
})();
