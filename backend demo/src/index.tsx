import React,{useLayoutEffect,useRef,useState} from 'react'
import {Composition,registerRoot,useCurrentFrame,staticFile,delayRender,continueRender,cancelRender} from 'remotion'
import {scene,fonts,sprites} from './film'

const factory=(w:number,h:number)=>{let el=document.createElement('canvas');el.width=w;el.height=h;return el}
const Journey:React.FC<{proof:boolean}>=({proof})=>{
 const canvas=useRef<HTMLCanvasElement>(null)
 const frame=useCurrentFrame()
 const [draw,setDraw]=useState<ReturnType<typeof scene>>()
 const [handle]=useState(()=>delayRender('Load local fixture and type'))
 useLayoutEffect(()=>{
  let mounted=true
  const load=async()=>{
   const images:Record<string,HTMLImageElement>={}
   await Promise.all(Object.entries(fonts).map(async ([name,file])=>{
    const font=new FontFace(name,'url('+staticFile(file+'.ttf')+')')
    document.fonts.add(await font.load())
   }))
   await Promise.all(sprites.map(async key=>{const image=new Image();image.src=staticFile(key+'.png');await image.decode();images[key]=image}))
   const trace=await (await fetch(staticFile('trace.json'))).json()
   if(mounted){const renderer=scene(canvas.current!.getContext('2d')!,images,factory,trace);setDraw(()=>renderer)}
  }
  load().catch(cancelRender)
  return ()=>{mounted=false}
 },[])
 useLayoutEffect(()=>{if(draw){draw(frame,proof);continueRender(handle)}},[draw,frame,proof,handle])
 return <canvas ref={canvas} width={1920} height={1080}/>
}
const Root=()=> <>{[false,true].map(proof=><Composition key={String(proof)} id={proof?'Optics':'Remi'} component={Journey} defaultProps={{proof}} width={1920} height={1080} fps={30} durationInFrames={proof?450:3600}/>)}</>
registerRoot(Root)

