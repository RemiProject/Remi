// Build the distribution preview and verify that the scored file preserves every video packet.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import ff from '@ffmpeg-installer/ffmpeg'
import fp from '@ffprobe-installer/ffprobe'
const run=(file,args)=>execFileSync(file,args,{encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024})
const master='output/technical-demo-final.mp4',silent='output/technical-demo-no-narration.mp4'
const getVideo=p=>run(ff.path,['-v','error','-i',p,'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-']).trim()
const video=getVideo(master)
assert.equal(video,getVideo(silent))
const audio=run(fp.path,['-v','error','-select_streams','a','-show_entries','stream=duration,codec_name,sample_rate,channels','-of','json',master])
const [stream]=JSON.parse(audio).streams
assert.equal(stream.codec_name,'aac')
assert.equal(stream.channels,2)
assert.equal(stream.sample_rate,'48000')
assert.ok(Math.abs(Number(stream.duration)-120)<.03)
const frames=fs.readdirSync('output/storyboard').filter(f=>f.endsWith('.png'))
assert.equal(frames.length,6)
for(let f of ['output/thumbnail.png',...frames.map(f=>'output/storyboard/'+f)]){
 const png=fs.readFileSync(f)
 assert.equal(png.readUInt32BE(16),1920)
 assert.equal(png.readUInt32BE(20),1080)
}
for(let p of [master,silent]){
 let head=Buffer.alloc(4096),fd=fs.openSync(p,'r')
 fs.readSync(fd,head);fs.closeSync(fd)
 assert.ok(head.includes(Buffer.from('moov')))
}
console.log('Identical video, front-loaded index, valid AAC, six boards and thumbnail',video,stream)
fs.writeFileSync('docs/delivery-checks.json',JSON.stringify({matchingVideoStreams:video,fastStart:true,audio:stream,fullHDFrames:frames},null,2))
execFileSync(process.execPath,['render.mjs','publish-preview'],{stdio:'inherit',windowsHide:true})
execFileSync(process.execPath,['audit.mjs','preview'],{stdio:'inherit',windowsHide:true})

