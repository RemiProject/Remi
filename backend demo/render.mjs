import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas'
import {fonts,sprites,scene,stills} from './src/film.ts'
import fs from 'node:fs'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import ff from '@ffmpeg-installer/ffmpeg'
import probe from '@ffprobe-installer/ffprobe'
const [mode='frames',...params]=process.argv.slice(2)
for(let [alias,file] of Object.entries(fonts))GlobalFonts.registerFromPath('public/'+file+'.ttf',alias)
const assets={}
for(let key of sprites)assets[key]=await loadImage('public/'+key+'.png')
const W=mode==='preview'?960:1920,H=W*9/16
const cv=createCanvas(W,H),frame=scene(cv.getContext('2d'),assets,createCanvas,JSON.parse(fs.readFileSync('public/trace.json')))
const start=Date.now(),elapsed=()=>Math.round((Date.now()-start)/100)/10
fs.mkdirSync('work',{recursive:true})
const silent='output/technical-demo-no-narration.mp4'
const path=mode==='final'?silent:'output/'+mode+'.mp4'
const make=(cmd)=>{let r=spawnSync(ff.path,['-v','error','-y',...cmd.split(' ')],{windowsHide:true,stdio:'inherit'});if(r.status!==0)throw Error(cmd)}
if(mode==='frames'||mode==='boards'){
 const times=mode==='boards'?stills:params.length?params.map(Number):[3,9,13,16,19,21.5,24,27,29,32.5,36,40,43,46,49,52,55,59,62,65,69,72,75,79,82,86,89,92,95,98,102,106,109,112,116,119]
 const sheet=createCanvas(1440,Math.ceil(times.length/3)*285),ctx=sheet.getContext('2d')
 for(let [i,t] of times.entries()){
  frame(Math.round(t*30));ctx.drawImage(cv,i%3*480,Math.floor(i/3)*285,480,270)
  ctx.fillStyle='#ffffff';ctx.font='13px Medium';ctx.fillText('T + '+t,i%3*480+20,Math.floor(i/3)*285+283)
  if(mode==='boards')fs.writeFileSync('output/storyboard/0'+(i+1)+'.png',cv.toBuffer('image/png'))
 }
 fs.writeFileSync('work/'+mode+'.jpg',sheet.toBuffer('image/jpeg',93))
 console.log(elapsed())
}else if(mode==='publish-preview'){
 make('-i '+silent+' -vf scale=960:540:flags=lanczos -an -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -movflags +faststart output/preview.mp4')
}else if(mode==='mix'){
 make('-i '+silent+' -f s16le -ar 48000 -ac 2 -i public/score.pcm -af volume=0.56,apad=pad_len=96000 -t 120 -c:v copy -c:a aac -b:a 192k -movflags +faststart output/technical-demo-final.mp4')
}else{
 const count=mode==='proof'?450:3600
 const opts='-v error -y -f rawvideo -pix_fmt rgba -s '+W+'x'+H+' -r 30 -i pipe:0 -pix_fmt yuv420p -c:v libx264 -threads 3 -g 60 -preset '+(mode==='preview'?'ultrafast -crf 20':'veryfast -crf 16')+' -movflags +faststart '+path
 const enc=spawn(ff.path,opts.split(' '),{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(enc,'exit')
 for(let n=0;n<count;n++){
  frame(n,mode==='proof')
  if(!enc.stdin.write(cv.data()))await once(enc.stdin,'drain')
  if(n%150===0||n===29){const msg=[n,elapsed(),Math.round(process.memoryUsage().rss/1e6)].join(' ');fs.appendFileSync('work/'+mode+'.log',msg+'\n');console.log(msg)}
 }
 enc.stdin.end();const [code]=await done
 if(code!==0)throw Error('encode '+code)
 console.log('OK',elapsed())
}
