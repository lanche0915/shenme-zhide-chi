const chinese=/[\u3400-\u9fff]/
const priced=/\d+(?:\.\d+)?(?:元|RMB|CNY)|[¥Y]:?\d/i
function clean(text){
 return text.normalize('NFKC').trim().replace(/\s+/g,'').replace(/[·。…]+$|[.*]+$|^[.·]+(?=\d)/g,'')
 .replace(/^[□☑凹☐]+/,'').replace(/^\d{1,3}[.、](?=[\u3400-\u9fff])/,'')
 .replace(/^(?:[Yy¥]:?)(?=\d)/,'¥').replace(/(\d)元\/(?:修|仔|停|1)$/,'$1元/份')
 .replace(/(\d)元\/$/,'$1元').replace(/^\d{3}(?=[\u3400-\u9fff]{2})/,'')
 .replace(/瘦内/g,'瘦肉').replace(/荤([一二三四五六七八九十两])泰/g,'荤$1素')
}
function type(box){
 const t=box.s
 if(/^(?:[¥Yy]:?)?\d+(?:\.\d+)?(?:元|RMB|CNY)?(?:\/?1?(?:份|位|瓶|人|例|个|打|半打|锅|盘|串|斤|碗|两|古|件))?$/i.test(t))return 'price'
 if(chinese.test(t)&&priced.test(t)&&!/^(?:\d+元|[大中小]\d+元)/.test(t))return 'whole'
 if(/^\d+元/.test(t))return 'reverse'
 if(chinese.test(t)&&!/^元|^\/|^\d+元|价目表|菜单|类$|系列$|地址|营业时间|图片|欢迎|本店|参考|销售|服务费|^[大中小]\d/.test(t))return 'name'
 return 'other'
}
// 以每个价格为锚点。先找同一行左侧的菜名，再匹配下方标价的卡片。
export function group(boxes){
 const data=boxes.map(b=>({...b,s:clean(b.text),end:b.x+b.w})).filter(b=>b.s)
 for(const b of data)b.type=type(b)
 const prices=data.filter(b=>b.type==='price'),names=data.filter(b=>b.type==='name')
 const free=b=>!b.taken
 const lines=[]
 function add(b,s){lines.push({x:b.x,y:b.mid,s});b.taken=true}
 const same=(a,b)=>Math.abs(a.mid-b.mid)<.52*Math.max(a.h,b.h)
 const close=(a,b)=>b.x-a.end<Math.max(a.h,b.h)*(/味$/.test(b.s)?2.2:1.75)
 function collect(seed){
  let first=seed,s=first.s
  first.taken=true
  while(true){
   const prev=names.filter(a=>free(a)&&a.x<first.x&&same(a,first)&&close(a,first)&&Math.abs(a.mid-seed.mid)<.62*Math.max(a.h,seed.h))
    .sort((a,b)=>b.x-a.x)[0]
   if(!prev||!(first.s.length<=1||prev.s.length===1||/味$/.test(first.s)||prev.s.endsWith('(')||/^[（(]/.test(first.s)||/^[\u3400-\u9fff]{1,2}[¥Y:]/.test(first.s)))break
   if(prices.some(p=>p.x>prev.x&&p.x<first.x&&same(p,prev)))break
   if(prev.s.length===1&&first.s.length>=3&&!/[¥:]/.test(first.s))break
   prev.taken=true;s=prev.s+s;first=prev
  }
  return s
 }
 for(const b of data.filter(b=>b.type==='whole')){
  let s=collect(b)
  add(b,/^[\u3400-\u9fff]\d/.test(s)?s+' 待核对':s)
 }
 // 含菜名和单价的相邻栏不跨栏借用价格。倾斜照片按位置误差择优。
 for(const p of prices){
  if(!/^\d+元$/.test(p.s))continue
  const next=names.filter(n=>free(n)&&n.x>=p.end-4&&n.x-p.end<5*p.h&&Math.abs(n.mid-p.mid)<.55*p.h&&/^[一二三四五六七八九十两].*[荤素道]/.test(n.s)).sort((a,b)=>Math.abs(a.mid-p.mid)-Math.abs(b.mid-p.mid))
  if(next.length){
   const n=next[0]
   const suffix=names.find(a=>a.x>=n.x+n.w*.8&&a.x<n.end+p.h&&same(n,a)&&/道/.test(a.s))
   n.taken=true
   if(suffix)suffix.taken=true
   add(p,n.s+(suffix?.s||'')+' '+p.s)
  }
 }
 const edges=[]
 for(const p of prices){
  for(const n of names.filter(free)){
   const dx=p.x-n.end,dy=Math.abs(p.mid-n.mid),h=Math.max(p.h,n.h)
   if(n.x>=p.x||dx<-.65*h||dx>h*12||dy>h*.85||n.h>p.h*2.6||n.h<p.h*.32||(/^\d+$/.test(p.s)&&!p.badge&&(dy>.46*h||p.h<.52*n.h)))continue
   if(data.some(t=>t!==n&&t!==p&&t.x>n.end&&t.x<p.x&&same(t,n)&&['whole','price'].includes(t.type)))continue
   edges.push({p,n,score:dy/h+Math.max(0,dx)/h*.115})
  }
 }
 for(const {p,n} of edges.sort((a,b)=>a.score-b.score)){
  if(!free(p)||!free(n)||(/^\d{3}$/.test(p.s)&&p.w<p.h*2&&n.s.length<2))continue
  if(/^\d{3}$/.test(p.s)&&p.h<.76*n.h)continue
  const s=collect(n)
  if(/^\d元[\/]例/.test(p.s)&&p.w>3*p.h&&prices.filter(t=>Math.abs(t.x-p.x)<p.h&&/^\d\d元/.test(t.s)).length>=4){
   add(p,s+' 价格待核对（'+p.s+'）')
  }else if(s.length===1&&!/^[茶饭蛋粥汤面粉]$/.test(s)||/^(?:传统|经典|本店|明档|[一二三四]楼).*(?:热卤|家常菜|套餐|系列|菜品)$/.test(s)){
   add(p,s+' 待核对（'+p.s+'）')
  }else add(p,s+' '+p.s)
 }
 const down=[]
 for(const p of prices.filter(free)){
  for(const n of names.filter(free)){
   const dy=p.mid-n.mid,h=Math.max(p.h,n.h)
   if(dy<.45*h||dy>h*2.2||p.x+p.w<n.x-h||p.x>n.end+h||/套餐$/.test(n.s))continue
   down.push({p,n,score:Math.abs(p.x-n.x)/h+dy/h})
  }
 }
 for(const {p,n} of down.sort((a,b)=>a.score-b.score)){
  if(!free(p)||!free(n)||/^\d+$/.test(p.s))continue
  const s=collect(n)
  add(p,s.length===1?s+' 待核对（'+p.s+'）':s+' '+p.s)
 }
 for(const p of data.filter(t=>t.type==='reverse'&&/^\d+元$/.test(t.s))){
  const next=names.filter(n=>free(n)&&n.x>p.x&&same(p,n)&&n.x-p.end<7*p.h).sort((a,b)=>a.x-b.x)
  if(next.length&&/^[一二三四五六七八九十两]/.test(next[0].s)){
   add(p,next.map(n=>{n.taken=true;return n.s}).join('')+' '+p.s)
  }
 }
 // 非标准行留给用户核对，页码和孤立的数字不作报价。
 for(const b of data.filter(free)){
  if(b.type==='name'&&b.s.length>=2)add(b,b.s+(/\d$/.test(b.s)?' 待核对':''));else if(priced.test(b.s)&&b.type!=='price'&&b.type!=='reverse')add(b,b.s)
 }
 return lines.sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.s)
}
