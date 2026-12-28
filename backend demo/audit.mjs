import {spawnSync} from 'node:child_process'
import ff from '@ffmpeg-installer/ffmpeg'
import fp from '@ffprobe-installer/ffprobe'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const run=(bin,args)=>{
 const p=spawnSync(bin,args,{windowsHide:true,encoding:'utf8'})
 if(p.status!==0||p.stderr.includes('Error'))throw Error(p.stderr||p.error)
 return p.stdout
}
const modes=process.argv.slice(2)
for(let mode of modes){
 const path='output/'+mode+'.mp4'
 const input=['-v','error','-i',path]
 const result=JSON.parse(run(fp.path,[...input,'-show_entries','format=duration,size:stream=index,codec_name,codec_type,width,height,pix_fmt,avg_frame_rate,nb_frames,duration,sample_rate,channels','-of','json']))
 const [video,audio]=result.streams
 let proof=mode==='proof',preview=mode==='preview'
 const duration=proof?15:120
 assert.deepEqual([video.width,video.height,video.avg_frame_rate,video.pix_fmt,video.codec_name,Number(video.nb_frames),Number(video.duration),Number(result.format.duration)],[preview?960:1920,preview?540:1080,'30/1','yuv420p','h264',30*duration,duration,duration])
 if(mode==='technical-demo-final')assert.equal(audio.codec_name,'aac')
 else assert.equal(audio,undefined)
 const schedule=proof?[.2,2,3.8,5,6.6,8.1,9.6,11.4,12.5,13.5,14,14.95]:[3,7.75,12,15.3,18.6,21,23.7,26.5,29,32,35.6,39.8,42.5,45.5,49.8,53.4,57.2,61.5,64,67,70,73,76.6,79.6,81.8,84.5,87.5,90.5,93,96,99,102,105,108.5,112,117.5]
 const expr=schedule.map(t=>'eq(n\\,'+Math.round(t*30)+')').join('+')
 run(ff.path,['-y','-v','error','-xerror','-i',path,'-vf','select='+expr+',scale=448:252,tile=3x'+schedule.length/3,'-q:v','2','-frames:v','1','work/'+mode+'-check.jpg'])
 if(mode.startsWith('technical-')){
  run(ff.path,['-v','error','-xerror','-i',path,'-f','null','-'])
  result.decode='full decode passed'
 }
 fs.writeFileSync('docs/'+mode+'.json',JSON.stringify(result,null,2))
 console.log(mode,result)
}
