// 查找重复排列的深色圆形价格标签。只重读有明确前景数字的区域。
export async function badges(orig,boxes,w,h,recognize){
 const W=orig.width,H=orig.height
 const rgba=orig.getContext('2d').getImageData(0,0,W,H).data
 const mask=new Uint8Array(W*H)
 for(let i=0;i<mask.length;i++){
  const r=rgba[4*i],g=rgba[4*i+1],b=rgba[4*i+2]
  mask[i]=b-r>17&&b-g>14&&r<145&&g<145?1:0
 }
 const cand=[],queue=new Int32Array(W*H)
 for(let i=0;i<mask.length;i++){
  if(!mask[i])continue
  let a=W,b=H,c=0,d=0,q=0
  mask[i]=0;queue[q++]=i
  for(let j=0;j<q;j++){
   const id=queue[j],x=id%W,y=Math.floor(id/W)
   a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=Math.max(d,y)
   for(const n of [id-1,id+1,id-W,id+W,id-W-1,id-W+1,id+W-1,id+W+1])if(mask[n]){mask[n]=0;queue[q++]=n}
  }
  const dx=c-a+1,dy=d-b+1
  if(dx>=12&&dx<W*.09&&dy>dx*2.5&&q>dx*dy*.29){
   const spans=[]
   for(let j=0;j<dy;j++)spans.push([W,0])
   for(let j=0;j<q;j++){
    const y=Math.floor(queue[j]/W)-b,x=queue[j]%W
    const s=spans[y];s[0]=Math.min(s[0],x);s[1]=Math.max(s[1],x)
   }
   let start=-1
   for(let j=0;j<=dy;j++){
    const wide=j<dy&&spans[j][1]-spans[j][0]>dx*.55
    if(wide&&start<0)start=j
    if(!wide&&start>=0){
     if(j-start>dx*.41&&j-start<dx*1.2){
      const row=spans.slice(start,j)
      const x=Math.min(...row.map(t=>t[0]))
      const size=Math.max(...row.map(t=>t[1]))-x+1
      cand.push({a:x,b:Math.round(b+(j+start-size)/2),dx:size,dy:size})
     }
     start=-1
    }
   }
  }
  if(dx<10||dy<10||dx>W*.1||dy>H*.1||Math.abs(dx-dy)>.35*dx||q<dx*dy*.22||q>dx*dy*.91)continue
  cand.push({a,b,dx,dy})
 }
 if(cand.length<5||cand.length>200)return
 const clusters=cand.filter(m=>cand.filter(v=>Math.abs(m.a-v.a)<m.dx&&Math.abs(m.dx-v.dx)<m.dx*.35).length>=3&&!cand.some(o=>o.dx>m.dx*1.25&&m.a>=o.a&&m.a<o.a+o.dx&&m.b>=o.b&&m.b<o.b+o.dy))
 if(clusters.length<5||!clusters.some(m=>clusters.filter(v=>Math.abs(m.a-v.a)<m.dx*.65&&Math.abs(m.dx-v.dx)<m.dx*.3).length>=6))return
 const ctx=new OffscreenCanvas(72,48).getContext('2d',{willReadFrequently:true})
 for(const {a,b,dx,dy} of clusters){
  const x=a*w/W,y=b*h/H,bw=dx*w/W,bh=dy*h/H,mid=y+bh/2
  if(!boxes.some(v=>v.x<x&&v.x+v.w>x-13*bh&&Math.abs(v.mid-mid)<bh*.75&&v.h<bh*1.6&&/[\u3400-\u9fff]/.test(v.text)))continue
  ctx.fillStyle='white';ctx.fillRect(0,0,72,48)
  let count=0
  for(let j=0;j<dy;j++)for(let i=0;i<dx;i++){
   if(((i+.5)/dx-.5)**2+((j+.5)/dy-.5)**2>.205)continue
   const p=((b+j)*W+a+i)*4
   const light=(rgba[p]+rgba[p+1])*.5
   const v=Math.round(Math.min(255,Math.max(0,(184-light)*2.1)))
   if(v<135)count++
   ctx.fillStyle='rgb('+v+','+v+','+v+')'
   ctx.fillRect(12+i*48/dx,j*48/dy,48/dx+.4,48/dy+.4)
  }
  if(count<dx*dy*.045)continue
  let s=await recognize(ctx)
  if(!/^[1-9]\d{1,2}$/.test(s)){
   ctx.fillStyle='white';ctx.fillRect(0,0,72,48)
   ctx.filter='grayscale(1) invert(1) contrast(1.35)'
   ctx.drawImage(orig,a+dx*.11,b+dy*.13,dx*.78,dy*.74,14,4,44,40)
   ctx.filter='none'
   const retry=await recognize(ctx)
   if(/^[1-9]\d{1,2}$/.test(retry))s=retry
  }
  if(!/^[1-9]\d{1,2}$/.test(s)){
   ctx.fillStyle='white';ctx.fillRect(0,0,72,48)
   ctx.filter='invert(1) grayscale(1) contrast(2)'
   ctx.drawImage(orig,a+dx*.16,b+dy*.18,dx*.68,dy*.64,10,6,52,36)
   ctx.filter='none'
   const retry=await recognize(ctx)
   if(/^[1-9]\d{1,2}$/.test(retry))s=retry
  }
  if(!/^[1-9]\d{0,2}$/.test(s))continue
  const prev=boxes.find(v=>Math.abs(v.x-x)<bw*.6&&Math.abs(v.mid-mid)<bh*.55&&/^\d*$/.test(v.text))
  if(prev&&prev.text.length>s.length)continue
  if(prev)prev.text=''
  boxes.push({x,y,w:bw,h:bh,mid,text:s+'元',badge:true})
 }
}
