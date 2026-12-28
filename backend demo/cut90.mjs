import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import ff from '@ffmpeg-installer/ffmpeg'
import probe from '@ffprobe-installer/ffprobe'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('work',{recursive:true})
const hd=process.argv.includes('--hd')
const src=hd?'technical-demo-no-narration':'preview'
const name=hd?'Remi-90s':'Remi-90s-preview'
const out='output/'+name+'.mp4'
const chapters=['Receipt','Access','Catalogue','Match & stock','Review']
const cues=[
 [18,1,'Send only the food name','The phone keeps the 1 L pack size and the price.'],
 [21,1,'Check the session','The server checks the token and active session.'],
 [24,1,'Check the household','Can this user access the selected kitchen?'],
 [27,1,'Start the search','The receipt service gets the food name and household ID.'],
 [32,2,'Read the catalogue and stock','One database snapshot keeps both lists consistent.'],
 [35,2,'Look up the receipt name','The catalogue lists “full cream milk” as another name for whole milk.'],
 [39,2,'Follow the food ID','The same ID connects the receipt name to the milk in this kitchen.'],
 [43,2,'Find possible matches','Remi checks food names, alternate names and product labels.'],
 [46,3,'Compare three letters at a time','The word “milk” contains two overlapping groups, “mil” and “ilk”.'],
 [51,3,'Rank the closest matches','Remi compares word scores first and uses the full name to break ties.'],
 [56,3,'Whole milk wins','Both scores reach 1.00, above the 0.80 and 0.40 cutoffs.'],
 [61,4,'Count only this household’s milk','Remi excludes the other household’s 900 ml.'],
 [65,4,'Add the two amounts','200 ml  +  300 ml  =  500 ml already in this kitchen.'],
 [70,5,'Return the match to the phone','Whole milk matches. There’s 500 ml in stock. Store it in the fridge.'],
 [75,5,'Restore the pack size','The phone pairs the match with the 1 L printed on the receipt.'],
 [78,5,'Check the quantity','Adding 1 L to the 500 ml already in stock would give you 1.5 L.'],
 [83,5,'Review before adding','You can change the match. Stock stays at 500 ml until you confirm.']
]
for(const [k,f] of [['Medium','SemiBold'],['Heavy','Display']])GlobalFonts.registerFromPath('public/DMSans-'+f+'.ttf',k)
const w=hd?1920:960,h=hd?196:98
const cv=createCanvas(w,h),c=cv.getContext('2d')
c.scale(w/1920,w/1920)
function band(t){
 c.clearRect(0,0,1920,196)
 if(t<18||t>=87)return cv.toBuffer('image/png')
 const [,stage,title,detail]=cues.findLast(([s])=>s<=t)
 const i=stage>=4?stage-1:stage
 c.fillStyle='#040d21';c.fillRect(0,0,1920,196)
 function label(str,x,y,size,font,color,align='left'){
  c.font=size+'px '+font;c.textAlign=align;c.fillStyle=color
  assert(c.measureText(str).width<(align==='center'?310:1770),str)
  c.fillText(str,x,y)
 }
 chapters.forEach((s,j)=>{
  c.fillStyle=j===i?'#ffe773':j<i?'#7ccfe4':'#253657'
  c.fillRect(j*384+3,0,378,6)
  label('0'+(j+1)+'   '+s.toUpperCase(),j*384+192,43,25,'Medium',j===i?'#ffe773':'#acbdd6','center')
 })
 label(title,72,106,52,'Heavy','#fff')
 label(detail,74,161,40,'Medium','#c7e4fb')
 return cv.toBuffer('image/png')
}
// Source time to presentation time. Cut directly from review to the closing logo.
const segments=[[0,8,0,5],[8,22,5,18],[22,43,18,32],[43,63,32,46],[63,81,46,61],[81,88,61,70],[88,96,70,78],[96,104,78,87],[115,120,87,90]]
let pts=segments.reduceRight((tail,[a,b,s,e])=>'if(lt(N,'+b*30+'),'+s*30+'+(N-'+a*30+')*'+(e-s)+'/'+(b-a)+','+tail+')','2700')
const filter="[0:v]settb=1/30,setpts='"+pts+"',select='lt(n,3120)+gte(n,3450)',fps=30,trim=end_frame=2700[v];[v][1:v]overlay=0:H-h,format=yuv420p[out]"
const args=['-v','error','-y','-i','output/'+src+'.mp4','-f','image2pipe','-framerate','1','-vcodec','png','-i','pipe:0','-f','s16le','-ar','48000','-ac','2','-i','public/score.pcm','-filter_complex',filter,'-map','[out]','-map','2:a','-af','volume=0.56,afade=t=out:st=86.5:d=3.5','-t','90','-c:v','libx264','-threads','4','-preset','veryfast','-crf',hd?'15':'17','-c:a','aac','-b:a','192k','-movflags','+faststart',out]
if(!process.argv.includes('--audit')){
const frames=Array.from({length:91},(_,i)=>band(i))
const p=spawn(ff.path,args,{windowsHide:true,stdio:['pipe','inherit','inherit']})
const done=once(p,'exit')
for(const frame of frames)if(!p.stdin.write(frame))await once(p.stdin,'drain')
p.stdin.end()
assert.equal((await done)[0],0)
}
const info=JSON.parse(execFileSync(probe.path,['-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,nb_frames,duration,avg_frame_rate','-of','json',out]))
console.log(info)
const [video,audio]=info.streams
assert.equal(+audio.duration,90)
assert.deepEqual([video.width,video.height,+video.nb_frames,+video.duration,+info.format.duration,audio.codec_name],[w,w*9/16,2700,90,90,'aac'])
const times=[3,10,15,19,22,25,29,33,37,41,44,48,53,58,62,67,72,76,80,85,88]
execFileSync(ff.path,['-v','error','-xerror','-y','-i',out,'-vf','select='+times.map(t=>'eq(n\\,'+30*t+')').join('+')+',scale=400:225,tile=3x7','-frames:v','1','-vsync','0','-q:v','2','work/'+name+'.jpg','-f','null','-'])
fs.writeFileSync('docs/'+name+'.json',JSON.stringify(info,null,2))
