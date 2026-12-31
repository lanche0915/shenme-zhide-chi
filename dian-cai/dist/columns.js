// 宽字距的菜名有时会被切成单字。只在反复出现、上下间距稳定的价格列左侧复读整行。
export async function columns(boxes,w,h,read){
 const median=arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)]
 const words=boxes.filter(b=>/[\u3400-\u9fff]/.test(b.text))
 const singles=words.filter(b=>b.text.length===1)
 if(singles.length<12)return
 const prices=words.filter(b=>/^(?:\d+)?元?[\/／]/.test(b.text)&&b.h>9)
 const matched=new Set()
 for(const first of prices){
  if(matched.has(first))continue
  const col=prices.filter(b=>Math.abs(first.x+first.w-b.x-b.w)<first.h*.85)
  if(col.length<6)continue
  col.forEach(b=>matched.add(b))
  const pitch=median(col.slice(1).map((b,j)=>b.mid-col[j].mid))
  const height=median(col.map(b=>b.h))
  if(pitch<height*.8||pitch>height*1.8)continue
  const edge=median(col.map(b=>b.x+b.w))
  const left=median(col.map(b=>b.x).sort((a,b)=>a-b).slice(0,Math.ceil(col.length*.75)))
  const rows=col.map(p=>{
   const near=words.filter(b=>Math.abs(b.mid-p.mid)<.43*pitch&&b.x+b.w<left-.25*pitch&&b.x>left-11*pitch&&b.h<1.7*pitch)
   return {p,near,x:Math.min(...near.map(b=>b.x)),end:Math.max(...near.map(b=>b.x+b.w))}
  }).filter(r=>r.near.length)
  if(rows.filter(r=>r.near.some(b=>b.text.length===1)).length<3)continue
  const x0=median(rows.map(r=>r.x).sort((a,b)=>a-b).slice(0,Math.ceil(rows.length*.55)))
  const x1=median(rows.map(r=>r.end).sort((a,b)=>b-a).slice(0,Math.ceil(rows.length*.55)))
  if(x1-x0<3*pitch||x1-x0>10*pitch)continue
  for(const {p,near,x,end} of rows){
   if(p.x+p.w<edge-height)continue
   const mid=median(near.map(b=>b.mid))
   const a=Math.max(0,Math.min(x,x0)-.25*pitch),b=Math.min(left,Math.max(end,x1)+.23*pitch)
   const rect={x:a,w:b-a,y:mid-.5*pitch,h:pitch,mid}
   const t=await read(rect)
   if(!/^[\u3400-\u9fff/／]{2,12}$/.test(t)||t.length<Math.max(...near.map(b=>b.text.length)))continue
   near.forEach(n=>n.text='')
   boxes.push({...rect,text:t})
  }
 }
}
