import * as ort from './ocr/ort.wasm.min.mjs'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=new URL('./ocr/',self.location.href).href
ort.env.logLevel='error'
let detector,reader,alphabet
async function prepare(){
 if(detector)return
 async function load(name){
  const response=await fetch('./ocr/'+name)
  if(!response.ok)throw Error('无法加载识别组件')
  return new Uint8Array(await response.arrayBuffer())
 }
 const [det,rec,keys]=await Promise.all(['ch_PP-OCRv4_det_infer.onnx','ch_PP-OCRv4_rec_infer.onnx','ppocr_keys_v1.txt'].map(load))
 alphabet=['',...new TextDecoder().decode(keys).trimEnd().split(/\r?\n/),' ']
 const options={executionProviders:['wasm'],enableCpuMemArena:false,enableMemPattern:false}
 detector=await ort.InferenceSession.create(det,options)
 reader=await ort.InferenceSession.create(rec,options)
}
// 将像素转换为 PP-OCR 接受的 BGR 通道张量。
async function predict(session,ctx){
 const {width:w,height:h}=ctx.canvas,N=w*h
 const pixels=ctx.getImageData(0,0,w,h).data
 const input=new Float32Array(3*N)
 const isDet=session===detector
 for(let c=0;c<3;c++){
  const mean=isDet?[.485,.456,.406][c]:.5
  const std=isDet?[.229,.224,.225][c]:.5
  for(let i=0;i<N;i++)input[c*N+i]=(pixels[4*i+2-c]/255-mean)/std
 }
 const t=new ort.Tensor('float32',input,[1,3,h,w])
 const out=await session.run({[session.inputNames[0]]:t})
 return out[session.outputNames[0]]
}
// 提取文字热图的连通区域，扩展到字形边缘。
function regions(map,w,h){
 const boxes=[],stack=new Int32Array(w*h)
 for(let p=0;p<map.length;p++){
  if(map[p]<.30)continue
  let count=0,top=0,l=w,r=0,t=h,b=0,sum=0
  stack[top++]=p;sum+=map[p];map[p]=0
  while(top){
   const cur=stack[--top],x=cur%w,y=Math.floor(cur/w)
   l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b);count++
   for(const n of [cur-1,cur+1,cur-w,cur+w]){
    if(map[n]>=.30&&Math.abs(n%w-x)<=1){sum+=map[n];map[n]=0;stack[top++]=n}
   }
  }
  if(count<12||sum/count<.48||b-t<3||r-l<2)continue
  const pad=Math.max(3,(b-t)*(r-l)/((r-l)+(b-t))*.83)
  const x=Math.max(0,Math.floor(l-pad)),y=Math.max(0,Math.floor(t-pad))
  boxes.push({x,y,w:Math.min(w,Math.ceil(r+pad+1))-x,h:Math.min(h,Math.ceil(b+pad+1))-y,mid:(t+b)/2})
 }
 return boxes.sort((a,b)=>a.mid-b.mid)
}
function decode({dims,data}){
 const size=dims[2];let prev=-1,s=''
 for(let i=0;i<data.length;i+=size){
  let best=0
  for(let j=1;j<size;j++)if(data[i+j]>data[i+best])best=j
  if(best!==prev&&best)s+=alphabet[best]||''
  prev=best
 }
 return s.trim()
}
import {group} from './layout.js'
import {badges} from './badges.js'
import {columns} from './columns.js'
self.onmessage=async({data:{data,prefix}})=>{
 try{
  await prepare()
  self.postMessage({message:prefix+' · 正在定位菜名和价格…'})
  const orig=new OffscreenCanvas(data.width,data.height)
  orig.getContext('2d').putImageData(data,0,0)
  const scale=Math.min(1.5,(Math.max(data.width,data.height)>1540&&data.width/data.height<1.6?1440:1056)/Math.max(data.width,data.height))
  const round=v=>Math.max(32,Math.round(v*scale/32)*32)
  const w=round(data.width),h=round(data.height)
  const ctx=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
  ctx.drawImage(orig,0,0,w,h)
  const heat=await predict(detector,ctx)
  const boxes=regions(heat.data,w,h)
  const line=new OffscreenCanvas(48,48).getContext('2d',{willReadFrequently:true})
  async function read(box){
   const width=Math.max(16,Math.min(960,Math.round(box.w*48/box.h)))
   line.canvas.width=width
   line.drawImage(orig,box.x*data.width/w,box.y*data.height/h,box.w*data.width/w,box.h*data.height/h,0,0,width,48)
   return decode(await predict(reader,line))
  }
  for(const [i,box] of boxes.entries()){
   if(i%3===0)self.postMessage({message:prefix+' · 识别文字 '+(i+1)+' / '+boxes.length})
   box.text=await read(box)
  }
  await columns(boxes,w,h,read)
  await badges(orig,boxes,w,h,async ctx=>decode(await predict(reader,ctx)))
  self.postMessage({lines:group(boxes)})
 }catch(e){self.postMessage({issue:String(e)})}
}
