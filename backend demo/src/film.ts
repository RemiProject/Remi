// Shared Remotion / Skia scene. Geometry is in world units, clock in seconds.
import {interpolate} from 'remotion'
type C=CanvasRenderingContext2D
type Ink=string|CanvasGradient
export const sprites=['capture','step0','step1','typed','review','wordmark',...Array.from({length:15},(_,i)=>'entry'+i)]
export const fonts={Heavy:'DMSans-Display',Medium:'DMSans-SemiBold',Body:'DMSans'}
export const stills=[4,16.8,32.5,54,74.5,98]
const cut=[0,8,23,43,63,88,105,120]
const {sin,cos,PI,abs,min,max,pow}=Math, tau=2*PI
const sat=(x:number)=>min(1,max(0,x)),mix=(a:number,b:number,p:number)=>a+(b-a)*p
const smooth=(x:number)=>sat(x)**2*(3-2*sat(x))
const step=(t:number,a:number,b:number)=>smooth((t-a)/(b-a))
const span=(t:number,a:number,b:number,d=.65)=>step(t,a,a+d)*step(t,b,b-d)
const lemon='#ffe773',ice='#97e8ff',white='#f8fbff',pale='#c4d6e5',ink='#081124',pink='#ff94ab'
const track=(t:number,keys:number[][],i=1)=>{
 let k=keys.findIndex(r=>r[0]>t)
 if(k===0)return keys[0][i]
 if(k<0)return keys.at(-1)![i]
 let a=keys[k-1],b=keys[k],u=(t-a[0])/(b[0]-a[0])
 return interpolate(smooth(u),[0,1],[a[i],b[i]])
}
// time, lens position, height, optical zoom, roll
const dolly=[
[0,-680,-70,1.34,-.16],[3.5,-448,-10,.94,-.07],[6,-425,0,.89,-.04],
[9,463,0,.93,.048],[12,417,25,.91,.024],[16,439,37,.968,-.02],[19,478,42,.96,-.055],
[22,935,18,1.05,-.08],[25,1770,-22,.97,.08],[29,2180,0,.82,.042],[33,2490,-10,.92,-.03],
[37,2940,-20,.93,-.06],[41,3300,-28,.96,.04],[43,3840,0,1.25,.13],
[46,5250,-30,.82,.014],[50,5410,-50,.858,-.039],[55,5500,0,.865,-.022],[59,5550,28,.87,.034],
[62,6110,34,1.04,.078],[65,7780,0,.87,-.069],[68,7780,0,.88,-.054],
[72,7910,0,.87,.028],[76,7960,0,.89,.012],[79.8,8130,0,.9,-.04],
[82,9590,0,.89,.045],[86.85,9860,0,.96,-.02],[88.25,10360,0,1.12,-.08],
[91,11470,0,1.13,.038],[94,11900,0,.98,.02],[97,12070,0,.97,-.035],
[101,12115,0,1.02,-.032],[104,12160,0,.96,.022],[107,12224,0,.76,.027],[112,12270,0,.73,-.022],
[114,12350,0,.69,-.04],[117,12400,0,.92,0],[120,12430,0,1,0]]
export function scene(main:C,art:Record<string,any>,factory:(w:number,h:number)=>any,trace:any){
 let c=main,t=0,cx=0,cy=0,z=1,roll=0
 const cache:Record<string,any>={}
 function texture(key:string,w:number,h:number,draw:()=>void){
  if(!cache[key]){let old=c,s=factory(w,h);c=s.getContext('2d');draw();c=old;cache[key]=s}
  return cache[key]
 }
 function group(x:number,y:number,rotation:number,s:number,fn:()=>void,alpha=1,ys=s){
  if(alpha<.002||s<.001)return
  c.save();c.globalAlpha*=sat(alpha);c.translate(x,y);c.rotate(rotation);c.scale(s,ys);fn();c.restore()
 }
 function stops(g:CanvasGradient,colors:string[]){colors.forEach((co,i)=>g.addColorStop(i/(colors.length-1),co));return g}
 const lin=(x:number,y:number,X:number,Y:number,...colors:string[])=>stops(c.createLinearGradient(x,y,X,Y),colors)
 const rad=(x:number,y:number,r:number,...colors:string[])=>stops(c.createRadialGradient(x,y,0,x,y,r),colors)
 function box(x:number,y:number,w:number,h:number,col:Ink,r=0,edge?:Ink,lw=1){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}
 }
 function disk(x:number,y:number,r:number,col:Ink){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 function arc(r:number,w:number,col:Ink,a=0,b=tau){
  c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 function line(x:number,y:number,X:number,Y:number,col:Ink,w=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function txt(text:string,x:number,y:number,size:number,col:Ink=white,font='Medium',align:CanvasTextAlign='center',width=1800){
  c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;c.font=size+'px '+font;c.fillText(text,x,y,width)
 }
 const mono=(text:string,x:number,y:number,size=26,col:Ink=ice,align:CanvasTextAlign='center',width=1650)=>txt(text,x,y,size,col,'Consolas, monospace',align,width)
 function logo(x:number,y:number,w:number){let h=w*art.wordmark.height/art.wordmark.width;c.drawImage(art.wordmark,x-w/2,y-h/2,w,h)}
 function halo(x:number,y:number,r:number,col='#578fff',o=1,h=r){
  group(x,y,0,r,()=>{let map=texture('glow'+col,300,300,()=>{
   let g=c.createRadialGradient(150,150,0,150,150,150)
   ;['ff','97','50','26','14','08','00'].forEach((a,i)=>g.addColorStop(i/6,col+a));c.fillStyle=g;c.fillRect(0,0,300,300)
  });c.globalCompositeOperation='lighter';c.drawImage(map,-1,-1,2,2)},o,h)
 }
 function burst(x:number,y:number,s=1,co='#ffbb35'){
  group(x,y,0,s,()=>{
   halo(0,0,260,co,.34);halo(0,0,100,co,.91);halo(0,0,400,co,.45,12)
   halo(0,0,140,'#fff6cb',1,4);disk(0,0,9,'#fffce6');arc(16,1.2,'#ffffed9c')
  })
 }
 function steel(r:number,v=false){
  return lin(v?0:-r,v?-r:0,v?0:r,v?r:0,'#050c16','#7792aa','#fafcff','#6a8aa6','#20334a','#0c1426','#526580','#15253c','#8eb0c8','#e6f8ff','#152745','#080f19')
 }
 function background(){
  let bg=texture('set',2380,1410,()=>{
   c.fillStyle=lin(0,0,0,1410,'#030716','#0b1d38','#02070f','#080d19');c.fillRect(0,0,2380,1410)
   halo(1620,540,1000,'#275cbd',.52);halo(530,1000,840,'#0b686b',.38)
   halo(770,240,680,'#4d418f',.35);halo(1340,940,880,'#214ad5',.33,260)
   // Curved light baffles in the far field
   for(let i=-80;i<80;i++){
    let x=1410+23*i
    c.beginPath();c.moveTo(x-290,-120);c.bezierCurveTo(x-10,230,x-100,640,x+570,980)
    c.strokeStyle=lin(x,0,x,920,'#8acaff09','#83bafe02','#59b4e00c','#a9d5ff00');c.lineWidth=11;c.stroke()
   }
   for(let i=0;i<124;i++){
    let b=i/124
    c.beginPath();c.moveTo(-40,640+b*790);c.bezierCurveTo(750,1380-b*200,1430,640+b*540,2450,850+b*530)
    c.lineWidth=1.7;c.strokeStyle=lin(0,0,2340,0,'#4470ae00','#9fcfff1f','#2889ff04','#3c8bff33','#4977cc00');c.stroke()
   }
   const pixels=c.getImageData(0,0,2380,1410);let seed=45
   for(let i=0;i<pixels.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let n=(seed>>>29)-3;for(let j=0;j<3;j++)pixels.data[i+j]+=n}
   c.putImageData(pixels,0,0)
  })
  c.drawImage(bg,-220-180*sin(cx*.0006),-170+80*sin(.15*t),2380,1410)
  halo(960+760*sin(.16*t),360+180*cos(.2*t),800,'#225ceb',.32)
  // Defocused reflections of the optical rail, translating at a fraction of camera speed.
  let rail=texture('rail',2600,1320,()=>{
   for(let i=0;i<68;i++){
    let l=i*3
    c.beginPath();c.moveTo(0,90+l*2);c.bezierCurveTo(700,1230-l,1790,-300+l*2,2600,870-l*2)
    c.strokeStyle=lin(0,0,2600,0,'#84cbff36','#69c0ff00','#56b6e509','#2074ef03','#699cfa24')
    c.lineWidth=i%7===0?3:1;c.stroke()
   }
   for(let i=0;i<38;i++){
    c.beginPath();c.moveTo(-30,1030+i*5);c.bezierCurveTo(950,330+i*8,2010,1540-i*6,2700,650-i*6)
    c.strokeStyle=lin(0,0,2600,0,'#7ee3ff4e','#57d9ff08','#9579ff0f','#00acff0a','#92e8ff52')
    c.lineWidth=i%4?1:5;c.stroke()
   }
  })
  c.drawImage(rail,-346-300*sin(cx*.00071),-103+68*sin(t*.14))
  if(t<8.3)group(1380,520,.17,.68,()=>{halo(0,0,1060,'#205ae7',.86);dial(869,.55,t*.08)},step(t,8.3,6),1.04)
 }
 // The light guide sits behind the assemblies. Pulse position follows the request.
 function guide(x:number,y:number,w:number,p:number,col=lemon){
  group(x,y,0,1,()=>{
   for(let i=-7;i<=7;i++){
    let k=i*4
    c.beginPath();c.moveTo(-w,k*5);c.bezierCurveTo(-w*.35,-k*6,w*.31,k*6,w,-k*5)
    c.lineWidth=i===0?3:1.2;c.strokeStyle=i===0?col:'#90cffe46';c.stroke()
   }
   box(p-320,-5,320,10,lin(p-320,0,p,0,'#ffc53500','#ffbf3f57','#ffffee'),4)
   burst(p,0,1.17)
  })
 }
 function dial(r:number,light:number,spin:number){
  const face=texture('dial',1000,1000,()=>group(500,500,0,1,()=>{
   for(let [a,b] of [[447,44],[399,26],[335,68],[274,32],[225,34],[185,16]]){
    arc(a,b,steel(a,true));arc(a,b-5,steel(a));arc(a,b-12,lin(-a,-a,a,a,'#040a11','#253446','#060c18','#364b6b','#050914'))
    arc(a+b/2,1.5,'#aac8dfbd');arc(a-b/2,3,'#080d1d')
   }
   for(let i=0;i<240;i++){
    c.rotate(tau/240);let l=i%10===0?24:i%2?8:14
    line(0,431,0,431+l,i%10?'#b4d6ff91':white,i%10?1.8:4)
    line(0,310,0,357,lin(0,310,0,357,'#08142e','#66869d','#081120'),4)
    if(i%10===0){disk(0,395,7,steel(5));disk(0,395,4,ink);line(-3,395,3,395,pale,1)}
   }
   arc(381,4,'#8de3ff');arc(289,6,'#1a51c6');arc(245,2,'#80c7ff')
   for(let i=0;i<12;i++){c.rotate(tau/12);arc(275,9,'#9cdcff',0,.27);arc(480,1.6,'#86bbffac',0,.46)}
  }))
  group(0,0,spin,r/500,()=>{
   c.drawImage(face,-500,-500)
   for(let i=0;i<3;i++){
    c.rotate(tau/3);arc(461,6,ice,0,.58);arc(390,2,white,.1,1.3);halo(459,0,90,'#42bdff',.62)
    if(light>.01)group(0,0,0,1,()=>{arc(302,14,lemon,0,1.46);arc(375,6,lemon,0,1.95);halo(302,0,167,'#ffaa31',.68)},light)
   }
  })
 }

 function phone(screen:string,yaw:number,explode=0){
  halo(0,0,700,'#3974ff',.48)
  group(0,0,0,1,()=>{
   c.transform(cos(yaw),sin(yaw)*.26,0,1,0,0)
   let dx=sin(yaw)*43
   for(let i=2;i>0;i--)group(i*explode*170,0,0,1,()=>{
    box(-234,-470,468,940,lin(-200,-380,220,460,'#6486a1ac','#102441e7','#123b62b8','#335a7dcc'),64,steel(460,true),5)
    for(let j=-4;j<=4;j++){line(-200,90*j,200,90*j,'#97e8ff36',1)}
    group(0,0,0,1,()=>dial(205,.66,t*.24),.95)
   },explode)
   box(-229+min(0,dx),-459,458+abs(dx),918,steel(459,true),57,ice,1.8)
   box(-228,-459,456,918,lin(0,-459,0,459,'#ffffff','#506077','#030817','#9ba8b7','#172434'),59)
   box(-224,-455,448,910,'#020409',55,'#000714',3)
   c.save();box(-207,-435,414,870,'#fff',40);c.clip();c.drawImage(art[screen],-207,-435,414,870)
   if(screen==='typed'){
    let tap=span(t,14,16, .5)
    group(0,302,0,1,()=>{arc(26+(t-14)*28,3,'#1638c9');disk(0,0,17,'#2949d183')},tap)
   }
   c.restore()
   halo(40,-457,150,'#75dfff',.8,9);halo(-158,456,70,'#87cfff',.96,6)
  })
 }
 function receipt(){
  let a=step(t,13.8,17.8),b=step(t,18,20)
  group(897,22+85*(1-a)-227*b,.035-.11*a,1-.19*b,()=>{
   c.transform(1,-.018,0,1,0,0)
   let w=790
   halo(0,0,730,'#4595ff',.28)
   c.beginPath()
   for(let j=0;j<=80;j++)c.lineTo(-395+j*w/80,-204+j%2*10)
   for(let j=80;j>=0;j--)c.lineTo(-395+j*w/80,204-j%2*10)
   c.closePath();c.fillStyle=lin(-380,-200,390,170,'#bbbdbd','#f5f5ee','#fffef5','#e1e1d9','#fffffa');c.fill()
   mono('RECEIPT',-344,-133,26,ink,'left');mono('03   /   LINES',344,-133,24,ink,'right')
   c.setLineDash([8,6]);line(-344,-95,344,-95,'#576270',2);c.setLineDash([])
   let q=step(t,14.4,16.2)
   group(0,0,0,1,()=>box(-358,-72,692*q,59,lemon,4),q)
   ;['FULL CREAM MILK  1L','BAG','TOTAL'].forEach((v,i)=>group(0,-42+i*75,0,1,()=>{
    mono(v,-342,0,36,ink,'left');mono(['38.00','2.00','40.00'][i],340,0,36,ink,'right')
    if(i>0)line(-344,0,-344+688*a,0,'#be355d',3)
   },step(t,10.1+i*.92,10.52+i*.92)*(i>0?1-.66*a:1)))
  },span(t,9.45,21.6))
 }
 function client(){
  let op=step(t,6,9),ex=1-op
  group(-80+80*op,0,-.08*ex, .94+.055*sin(t*.56),()=>{
   phone(t<9.5?'capture':t<12.26?'entry'+min(14,Math.floor((t-9.5)/.184)):'typed',.65*ex-.13*op,.95*ex)
  })
  receipt()
  group(885,-260,0,1,()=>{txt('Three lines. One food.',0,0,65,white,'Heavy')},span(t,8,14.8))
  group(895,358,0,1,()=>txt('Only the milk goes to matching.',0,0,40,pale),span(t,14.6,18.6))
  group(918,233,0,1,()=>{
   txt('full cream milk',0,0,84,lemon,'Heavy')
   txt('1 L and the price stay on the device.',0,89,38,white)
  },span(t,18.9,22.3))
 }
 function gate(x:number,r:number,w:number,on:number,i:number){
  group(x,0,0,1,()=>{
   let shift=8
   halo(0,0,290,'#187bf7',.28,480)
   for(let k=-1;k<=1;k+=2)halo(0,k*r*.89,200,'#689aff',.33,40)
   group(-49,shift,0,w,()=>{dial(r,0,-.17*t+i)},.75,1)
   group(-23,shift*.5,0,w,()=>{arc(r*.82,26,steel(r,true));arc(r*.88,6,ice)},.76,1)
   group(0,0,0,w,()=>{
    disk(0,0,r*.89,rad(0,0,r,'#04091638','#0a1738ac','#27569e64'))
    dial(r,on,.21*t+i*1.77)
   },1,1)
   if(on>.01)halo(0,0,r*.8,'#ffb842',.34*on,r*1.45)
  })
 }
 const packetPath=[[19,0],[21,750],[24.7,1680],[28.4,2040],[32.6,2490],[36.9,2940],[41,3390],[43.2,3980],[46,4800]]
 function api(){
  let p=track(t,packetPath),opening=step(t,23,28)
  guide(2520,0,2300,p-2520)
  for(let i=3;i>=0;i--){
   let x=2040+i*450-(1-opening)*i*350
   let on=sat(1-abs(x-p)/420)
   group(x,0,0,1,()=>{
    let w=.382+.105*sin(t*.42+i*.55),r=304+on*43
    gate(0,r,w,on,i)
    let y=-(r+62)
    group(0,y,-roll,1,()=>{
     txt(['GqlAuthGuard','HouseholdGuard','ReceiptResolver','ReceiptService'][i],0,0,39,on>.5?lemon:pale,'Medium','center',395)
    },step(t,26.55,27.8)*step(abs((x-cx)*z),949,739))
   },.5+.5*max(opening,on))
  }
  burst(p,0,1.24)
  group(1480,-173,-roll,1,()=>{
   mono('POST   /graphql',0,-96,36,lemon)
   txt('matchReceiptItems',0,0,74,white,'Heavy')
  },span(t,22,26.45))
  group(1480,207,-roll,1,()=>mono('names = ["full cream milk"]',0,0,39,white),span(t,22,26.6))
 }
 // A milled glass table with an individually extractable record.
 function glass(w:number,h:number,active:number){
  let a=-w/2,b=-h/2
  box(a+11,b+16,w,h,steel(w/2),25,'#a1c3de',1)
  box(a+6,b+9,w,h,'#08132c',25,steel(h/2,true),3)
  box(a,b,w,h,lin(a,b,-a,-b,'#426186','#182e52','#0c1a32','#081325','#193459'),25,steel(w/2),4)
  box(a+5,b+6,w-10,h-12,lin(a,0,-a,0,'#8cb3ea28','#07132600','#a7dafe10'),22,'#cfedff54')
  line(a+24,b+1,-a-24,b+1,lin(a,0,-a,0,'#afe2ff00',ice,'#ffffff','#86bcff00'),2)
  group(0,0,0,1,()=>{line(a+30,-b,-a-26,-b,lemon,4);halo(-a-98,-b,176,'#ffae30',.8,10)},active)
 }
 function table(x:number,y:number,idx:number,name:string,field:string,value:string,extra:string,on:number){
  let sign=idx===0?1:idx===2?-1:0
  group(x,y,0,1+on*.04,()=>{
   c.transform(1-sign*sign*.085,sign*.116+.035*sin(.49*t),0,1,0,0)
   for(let j=3;j>=1;j--) group(j*(21+sign*6),j*(27+on*11),0,1,()=>glass(540,268,0),.46/j)
   glass(540,268,on)
   txt(name,-231,-81,46,white,'Heavy','left')
   mono(idx===1?'PK':'FK',225,-81,28,ice,'right')
   line(-232,-40,232,-40,'#99c9f78a')
   mono(field,-230,1,28,ice,'left');mono(extra,230,1,28,ice,'right')
   group(-on*15,-on*8,0,1,()=>{
    box(-242,37,484,77,on>.1?lin(-242,0,242,0,'#304059','#212b3e','#263447'):'#0b1832',12,on>.5?lemon:'#6796c8',1.7)
    txt(value,-216,77,36,on>.5?lemon:white,'Medium','left',427)
    if(on>.01)halo(-207,110,107,'#fabb25',on*.68,8)
   })
  })
 }
 function link(x:number,y:number,X:number,Y:number,p:number){
  for(let j=-2;j<=2;j++){
   c.beginPath();c.moveTo(x,y+j*6);c.bezierCurveTo(X-25,y+j*6,x+25,Y+j*6,X,Y+j*6)
   c.strokeStyle=j===0?lemon:'#badaff78';c.lineWidth=j===0?3:1;c.stroke()
  }
  for(let i=0;i<2;i++)disk(i?X:x,i?Y:y,6,lemon)
  let k=1-p
  burst(x*k**3+3*(X-25)*k*k*p+3*(x+25)*k*p*p+X*p**3,mix(y,Y,smooth(p)),.88)
 }
 function database(){
  let a=step(t,43,46.8),b=step(t,49,53),d=step(t,54,58.3)
  let middle=5500,left=middle-695*a,right=middle+695*a,dy=210*a
  group(5500,0,0,1,()=>{
   halo(0,0,950,'#0568c5',.38)
   group(0,0,0,1.98,()=>dial(484,.04,t*.027),.22,.77)
  })
  if(a>.81){
   link(left+258,-dy+34,middle-274,0,b)
   link(middle+277,0,right-260,dy+20,d)
  }
  table(right,dy,2,'InventoryItem','foodId','quantity  /  unit','…0000',d)
  table(middle,0,1,'Food','id','whole milk','…0000',b*(1-d*.65))
  table(left,-dy,0,'FoodAlias','foodId','full cream milk','…0000',1-b*.8)
  group(5500,-315,0,1,()=>{mono('aliasNormalized',0,0,33,lemon)},span(t,46.8,51.4))
  group(5890,-305,0,1,()=>{
   txt('One shared food ID',0,0,61,white,'Heavy')
   txt('The alias and stock both point to whole milk.',0,72,34,pale)
  },span(t,52,61.5))
 }

 function matching(){
  const spin=.13*(t-63),shift=step(t,68,73)
  group(7390,-36,0,.849,()=>{
   halo(0,0,820,'#357cff',.64)
   group(0,0,0,.86+.13*sin(t*.38),()=>{
    dial(528,.72,-spin*.36)
    disk(0,0,350,rad(0,0,350,'#2162a4','#101f3c','#01081d'))
    for(let i=0;i<16;i++){
     const a=i*tau/16+spin
     let r=414+sin(2*a+t)*16+47*step(t,62,65)*(1-step(t,65,68))
     let v=trace.trigrams[i].replaceAll(' ','·')
     group(r*cos(a),r*sin(a),-roll,1,()=>{
      box(-59,-35,124,80,steel(63,true),14)
      box(-62,-40,124,78,lin(0,-37,0,40,'#345581','#132744','#0b162a'),14,ice,2)
      mono(v,0,0,39,white)
     })
    }
    let amp=step(t,64,68)
    for(let i=0;i<72;i++){
     let a=i*tau/72
     const d=174+45*sin(3*a+t*1.64)*cos(2*a-t)
     let r=292+20*sin(4*a+t*1.36)
     c.beginPath();c.moveTo(r*cos(a),r*sin(a));c.quadraticCurveTo(d*cos(a+.7),d*sin(a+.7),122*cos(a+.49),122*sin(a+.49))
     c.strokeStyle=i%5===0?'#ffda6dba':'#65d5ff77';c.lineWidth=2.5;c.stroke()
    }
    arc(108,3,lemon);group(0,0,0,1,()=>{arc(315,7,lemon,-PI/2,-PI/2+tau*step(t,75.4,78.4));halo(0,0,385,'#ffb02b',.47)},step(t,75.4,78.4));halo(0,0,212,'#fdad27',.44*amp)
    txt('16',0,-20,85,white,'Heavy');mono('TRIGRAMS',0,40,23,lemon)
   },1,1)
  })
  group(8330,0,0,1,()=>{
   txt('full cream milk',0,-89,78,white,'Heavy')
   mono('mil     ilk     lk·',0,20,44,lemon)
   txt('Three characters at a time',0,115,39,pale)
  },span(t,64.1,70.5))
  group(8400,-57,0,.98,()=>{
   let pick=step(t,75.6,78.6)
   txt('Which food fits?',-405,-336,66,white,'Heavy','left')
   mono('FOOD',-398,-225,29,ice,'left');mono('WORD',136,-225,29,ice);mono('WHOLE',350,-225,29,ice)
   trace.reads[0].forEach((r:any,i:number)=>{
    let f=trace.reads[1].find((v:any)=>v.id===r.foodId)
    let a=step(t,70.2+i*.45,72.1+i*.45)
    group(75*(1-a)-pick*(i?0:38),-116+128*i,0,1,()=>{
     c.transform(1,-.013,0,1,0,0)
     glass(870,104,i?0:pick)
     let col=i===0?lemon:white
     txt(f.name,-396,-4,42,col,'Medium','left')
     for(let j=0;j<2;j++){
      let v=j?r.wholeScore:r.wordScore,x=j?350:136
      mono(v.toFixed(2),x,-7,40,col)
      box(x-62,28,124,6,'#080f25',3);box(x-62,28,124*a*v,6,i?ice:lemon,3)
     }
    },a*(1-(i?.36:0)*pick))
   })
   group(0,391,0,1,()=>{mono('word ≥ 0.80    whole ≥ 0.40',0,-4,42,lemon)},pick)
  },span(t,70.3,80.9))
 }
 function stock(){
  group(9780,0,0,1,()=>{
   let a=step(t,81.25,82.82),b=step(t,82.82,84.12)
   group(-442,-56,0,.956,()=>{
    dial(432,.58,t*.115);disk(0,0,304,rad(0,0,304,'#192e56','#051631','#010614'))
    arc(274,29,'#263855')
    arc(274,29,ice,-PI/2,-PI/2+a*tau*.396)
    arc(274,29,lemon,-PI/2+tau*.4,-PI/2+tau*(.4+b*.596))
    txt(a<1?'…':b<1?'200 ml':'500 ml',0,-23,89,white,'Heavy')
    txt(b>=1?'already in stock':'summing stock',0,61,34,pale)
   })
   group(443,0,0,1,()=>{
    txt('InventoryItem',-316,-254,64,white,'Heavy','left')
    mono('householdId',-310,-156,29,ice,'left');mono('quantity',290,-156,29,ice,'right')
    for(let i=0;i<3;i++){
     group(i===2?90*b:0,-48+i*127,0,1,()=>{
      glass(690,97,i===2?0:i?b:a)
      txt(i===2?'Other household':'This household',-303,0,36,i===2?pink:white,'Medium','left')
      mono(['200 ml','300 ml','900 ml'][i],300,0,36,[ice,lemon,pink][i],'right')
      if(i===2)line(-310,0,-310+620*b,0,pink,3)
     },i===2?1-b*.56:1)
    }
   })
  })
 }
 function result(){
  let send=step(t,87.4,95),end=step(t,104,106.9)
  if(t<96)group(11500,0,0,1,()=>guide(0,0,1380,-1100+2200*send),span(t,87,95.8))
  group(11475,-22,0,1,()=>{
   txt('GraphQL response',0,-320,64,white,'Heavy')
   group(0,-17,0,1,()=>{
    c.transform(.97,.059,0,1,0,0);glass(735,400,1)
    ;[['food.name','whole milk'],['confidence','HIGH'],['inKitchen','500 ml'],['storageLocation','FRIDGE']].forEach(([k,v],i)=>{
     let y=-130+i*87
     mono(k,-317,y,31,ice,'left');txt(v,314,y,37,i===1?lemon:white,'Medium','right')
    })
   })
  },span(t,88.9,95.55))
  let x=12550-1225*end
  group(x,-12*end,0,1-.235*end,()=>phone('review',-.42+.33*send-.26*end),step(t,90,94))
  group(11660,0,-roll,1,()=>{
   txt('Whole milk',-349,-180,99,white,'Heavy','left')
   txt('1 L',-350,-20,78,lemon,'Heavy','left')
   txt('to add',-160,-20,46,pale,'Medium','left')
   txt('500 ml',-350,83,62,ice,'Heavy','left')
   txt('in the kitchen',-103,83,42,pale,'Medium','left')
   line(-350,174,258,174,'#6582a9',1.5)
   txt('Adding it takes your confirmation.',-350,239,37,white,'Medium','left')
  },span(t,95.45,104.65))
 }
 function reveal(){
  group(12320,0,0,1,()=>{
   let p=track(t,[[106,-970],[110.6,950],[113.2,-925]])
   guide(0,0,925,p)
   group(-466,0,0,.71,()=>{for(let i=-1;i<=1;i++)gate(i*172,357,.225,.85,i)})
   group(144,0,0,.73,()=>{for(let i=2;i>=0;i--)group(i*30,i*175-178,0,.91,()=>{glass(560,164,i===0?1:0);mono(['FoodAlias','Food','InventoryItem'][i],0,0,40,white)})})
   group(795,0,0,.64,()=>{dial(480,.77,t*.2);burst(0,0,1.8)})
   burst(p,0,1.2)
   ;[['Expo','React Native'],['NestJS','GraphQL'],['Prisma','PostgreSQL'],['pg_trgm','Matching']].forEach(([a,b],i)=>{
    let x=[-1010,-465,160,800][i]
    txt(a,x,440,54,white,'Heavy');mono(b,x,511,34,ice)
   })
  },span(t,106.65,115,1.4))
 }
 const cues:[number,number,string,string][]=[
 [22.2,26.35,'GRAPHQL','Only the cleaned name goes into the query.'],
 [26.35,30.75,'NESTJS   /   ACCESS','Verify the token and check the session.'],
 [30.75,34.8,'NESTJS   /   ACCESS','Is this user a member of the selected household?'],
 [34.8,39,'NESTJS   /   ROUTING','The resolver passes the user, household and names to the service.'],
 [39,43.1,'RECEIPT SERVICE','Trim each name and reject lists with more than 80 items.'],
 [43.15,47.6,'PRISMA   /   POSTGRESQL','Read the catalogue and stock from one consistent snapshot.'],
 [47.6,52.2,'FOOD ALIASES','“Full cream milk” is another name for whole milk.'],
 [52.2,58.2,'FOREIGN KEYS','FoodAlias.foodId and InventoryItem.foodId both reference Food.id.'],
 [58.2,63,'CATALOGUE','Compare food names, aliases and product names.'],
 [63,67.7,'POSTGRESQL   /   pg_trgm','Compare overlapping groups of three characters.'],
 [67.7,71.9,'WORD SIMILARITY','Keep labels with a word score of at least 0.45.'],
 [71.9,76,'RANKING','Rank up to four foods by word score, then whole-string score.'],
 [76,80.95,'HIGH CONFIDENCE','Whole milk clears both thresholds.'],
 [81.1,87.9,'HOUSEHOLD STOCK','Add the two local quantities. Exclude the other household.'],
 [88,92.6,'MATCH RESULT','The service returns a suggestion and the current balance.'],
 [92.6,96,'EXPO   /   REVIEW','The app restores the pack size from the receipt.'],
 [100,103.9,'USER REVIEW','Confirm to add the milk with receiveReceipt.']
 ]
 function titles(){
  group(433,473,0,1,()=>{
   logo(0,-63,541)
   txt('From receipt to kitchen',0,130,56,white,'Heavy')
   mono('INSIDE THE MATCHER',0,223,27,lemon)
  },span(t,-.2,7.45,1.35))
  let ui=span(t,7.85,105.24)*(1-span(t,18.65,22.95,.62))
  group(0,0,0,1,()=>{
   box(0,0,1920,201,lin(0,0,0,201,'#010713de','#02091700'))
   logo(147,83,126)
   let i=cut.findIndex(k=>k>t)
   mono(['','','01    RECEIPT   /   LOCAL DEMO','02    API   /   CODE WALKTHROUGH','03    DATA MODEL','04    MATCHING','05    REVIEW   /   LOCAL DEMO'][i]||'',i===2?1295:i===6?266:1823,84,26,white,i===2?'right':i===6?'left':'right')
  },ui)
  for(let [start,finish,k,v] of cues){
   let a=span(t,start,finish,.38)
   group(960,0,0,1,()=>{
    box(-960,783,1920,300,lin(0,783,0,1080,'#01061300','#020819db','#020712'))
    mono(k,0,925,25,lemon)
    txt(v,0,987+12*(1-a),41,white,'Medium','center',1680)
   },a)
  }
  group(960,139,0,1,()=>txt('One request, from screen to stock and back.',0,0,61,white,'Heavy'),span(t,106.6,114.44))
  group(960,516,0,.92+step(t,114,120)*.1,()=>{
   halo(0,-35,930,'#134de7',.45,402)
   logo(0,-52,620)
   txt('A match you can check before you add.',0,169,54,white,'Medium')
   burst(294,-136,.46)
  },span(t,114.05,120.6,1.14))
 }
 return (frame:number,proof=false)=>{
  t=proof?65.2+14.25*frame/450:frame/30
  cx=track(t,dolly);cy=track(t,dolly,2);z=track(t,dolly,3);roll=track(t,dolly,4)
  c.save();c.scale(c.canvas.width/1920,c.canvas.height/1080)
  background()
  group(960,540,roll,z,()=>{
   c.translate(-cx,-cy)
   if(t<24.8)client()
   if(t>19&&t<46)group(0,0,0,1,api,span(t,19,45.8,1.5))
   if(t>42&&t<65)group(0,0,0,1,database,span(t,43.15,65,1.55))
   if(t>61&&t<82)group(0,0,0,1,matching,span(t,61,82,1.2))
   if(t>79.5&&t<90)group(0,0,0,1,stock,span(t,79.5,90,1.42))
   if(t>86)group(0,0,0,1,result,step(t,115,113.6))
   if(t>105)reveal()
  })
  let vg=c.createRadialGradient(960,540,540,960,540,1195)
  vg.addColorStop(0,'#00000c00');vg.addColorStop(1,'#01030d83')
  box(0,0,1920,1080,vg)
  titles()
  if(t<1)box(0,0,1920,1080,'rgba(1,4,11,'+(1-step(t,-.16,.87))+')')
  c.restore()
 }
}

