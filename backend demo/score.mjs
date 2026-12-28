// Original score. Stereo 48 kHz offline synthesis, seed locked.
import fs from 'node:fs';
const sr=48000,N=118*sr,L=new Float32Array(N),R=new Float32Array(N);
let seed=1833;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const tau=2*Math.PI,s=Math.sin,exp=Math.exp,hz=n=>440*2**((n-69)/12);
function voice(t,d,v,pan,sample){
 const a=Math.round(t*sr),l=v*Math.sqrt(1-pan),r=v*Math.sqrt(1+pan);
 for(let i=0;i<d*sr&&i+a<N;i++){let y=sample(i/sr,i/(d*sr));L[a+i]+=l*y;R[a+i]+=r*y}
}
function pad(t,d,n,g){
 for(const det of [-1,1]){
  const w=hz(n)*tau*(1+det*.0019),ph=rnd()*6;
  voice(t,d,g,det*.57,(u,x)=>s(Math.PI*x)**1.5*(s(w*u+ph+.45*s(u*2))+.18*s(w*u*2+.3*s(u))+.09*s(w*u*3)));
 }
}
function bell(t,n,v,p=0,d=2.8){
 const w=tau*hz(n);voice(t,d,v,p,(u,x)=>(1-exp(-100*u))*exp(-5*x)*(1-x)*(s(w*u+1.3*exp(-12*u)*s(2*w*u))+.22*s(3.006*w*u)*exp(-6*u)));
}
function hit(t,v){
 voice(t,3.3,v,0,(u,x)=>s(tau*(46.25*u-5.3*exp(-26*u)))*exp(-2.4*u)*(1-exp(-130*u))*(1-x));
}
function air(t,d,g,pan=0){
 let a=0,b=0;voice(t,d,g,pan,(u,x)=>{const k=.017+.19*x*x;a+=k*(rnd()-.5-a);b+=.012*(a-b);return (a-b)*s(Math.PI*x)**3});
}
const chords=[[30,37,49,56,61,68],[26,38,45,52,57,61],[33,40,47,52,56,61],[28,35,47,54,56,64],[30,37,45,52,56,61],[26,33,45,49,56,64],[28,40,47,54,59,66],[25,37,44,52,56,63]];
const order=[0,1,2,3,4,1,6,7,0,2,1,3,4,5,6,7,1,3,0,5,2,6,0,1,2,2];
for(let m=0;m<order.length;m++){
 let t=m*5-2.5,c=chords[order[m]],power=m<4?.45:m<14?.72:m<20?1:.55;
 c.forEach((n,i)=>pad(Math.max(0,t),8,n,[.074,.038,.027,.023,.018,.012][i]*(power+.25)));
 if(m>1&&m<23)for(let j=0;j<8;j++){
  const tt=m*5+j*.625;
  if(j%2===0||power===1)bell(tt,c[[3,5,4,2,4,5,2,3][j]]+12,power*(j%3?.026:.046),.52*s(j*9+m));
  if(j%4===0||m>10&&j===6||power===1&&j%2===0)hit(tt,power*.11);
  if(m>4&&m<20)bell(tt,c[0]+12,power*.061,0,.56);
  if(m>9&&m<20)air(tt+.27,.105,.066,.42*s(j*2));
 }
}
for(let t of [1.3,7,12.3,16.4,20,25,30,35,40,45,50,55,61,67,71,75,80,85,90,95,100,108,114]){
 let major=[1.3,7,20,35,55,75,95,108,114].includes(t);
 hit(t,major?.29:.15);air(t-(major?1.45:.5),major?2.4:.95,major?.34:.18,-.4);air(t-.64,1.7,.15,.6);
 if(major)bell(t, t===114?73:61,.072,-.23,4);
}
for(let t of [12.3,16.4,35,40,45,50,55,61,67,71,90,100]){bell(t,85,.052,.3,.56);bell(t+.09,80,.035,-.2,.44)}
for(let i=0;i<16;i++)bell(75+i*.285, [73,76,80,83,85,88,92][i%7],.042,s(i)*.65,.88);
for(let i=0;i<5;i++)bell(113.9+i*.17,[45,52,59,64,73][i],.088,.1*i-.2,4);
for(let k of [17351,24101,32009])for(let i=k;i<N;i++){L[i]+=.142*R[i-k];R[i]+=.142*L[i-k+219]}
const out=Buffer.alloc(N*4);let peak=0,sum=0;
for(let i=0;i<N;i++)for(let j=0;j<2;j++){
 let y=.87*Math.tanh(1.65*(j?R:L)[i])*Math.min(1,(N-i)/86000,i/36000);peak=Math.max(Math.abs(y),peak);sum+=y*y;
 out.writeInt16LE(Math.round(y*32767),i*4+j*2);
}
fs.writeFileSync('work/score.pcm',out);console.log({peak,rms:Math.sqrt(sum/(2*N))});
