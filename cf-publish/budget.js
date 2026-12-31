import {plan as economy,blocked,dishKey,trial,autoQty} from './plan.js'

// 按菜名分组，每组至多取一个规格。全部金额为整数分。
export function plan(all,config){
 const {people,budget,mode,tags=[],fees=0,likes=''}=config
 if(mode===0)return economy(all,config)
 const limit=budget-fees,cap=mode===2?(config.cap??Math.round(budget*.2)):limit
 const want=likes.trim().split(/[\s、,，]+/).filter(Boolean)
 const groups=new Map()
 let eligible=0
 for(const d of all){
  if(blocked(d,tags)||d.k===5||/^(?:自制|秘制|特制)?(?:辣椒油|调料|蘸料|打包盒|餐具|纸巾)(?:费|包)?$/.test(d.n))continue
  eligible++
  const q=autoQty(d,people),price=d.p*q,key=dishKey(d)
  const sample=mode===2&&trial(d)?price:0
  if(!Number.isSafeInteger(price)||price<=0||price>limit||sample>cap)continue
  const classic=/清炒|清蒸|家常|白灼|白切|蒜蓉|红烧|土豆丝|炒蛋|番茄|盐焗|时蔬/.test(d.n)
  const points=(want.some(t=>d.n.includes(t))?120:0)+(mode===2?(sample?18:0):classic?5:trial(d)?-3:0)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push({dish:{...d,q,key},price,sample,points})
 }
 // 先处理受尝鲜上限约束的菜。余下的组不再消耗尝鲜额度时，合并同价状态。
 const sets=[...groups.values()].sort((a,b)=>Number(b.some(x=>x.sample))-Number(a.some(x=>x.sample)))
 const lastTrial=sets.findLastIndex(g=>g.some(x=>x.sample))
 const lastMeal=sets.findLastIndex(g=>g.some(x=>x.dish.k===6))
 const lastStaple=sets.findLastIndex(g=>g.some(x=>x.dish.k===2))
 const lastSoup=sets.findLastIndex(g=>g.some(x=>x.dish.k===4))
 const empty={sum:0,used:0,mask:0,count:0,meals:0,score:0}
 let states=[empty],best=empty
 const target=people+1
 const maxStates=Math.max(1200,Math.min(24000,Math.floor(1800000/Math.max(1,all.length))))
 for(const [i,group] of sets.entries()){
  const next=new Map()
  function offer(s){
   const flags=(i<lastMeal?s.meals*2:0)+(i<lastStaple?s.mask&4:0)*32+(i<lastSoup?s.mask&16:0)*32
   const size=Math.min(s.count,target+1)
   const id=i<lastTrial?s.sum+':'+s.used+':'+flags+':'+size:(s.sum*1024+flags)*64+size
   if(!next.has(id)||next.get(id).score<s.score)next.set(id,s)
   if(s.sum>best.sum||s.sum===best.sum&&s.score>best.score)best=s
  }
  for(const s of states){
   offer(s)
   for(const {dish,price,sample,points} of group){
    const k=dish.k,bit=1<<k
    const sum=s.sum+price,used=s.used+sample
    if(sum>limit||used>cap)continue
    if(k===6&&s.meals>=people||((k===2||k===4)&&(s.mask&bit)))continue
    const count=s.count+Number(k!==2)
    const variety=s.mask&bit?0:[65,38,26,12,16,0,40][k]
    const size=k===2?0:count<=target?24:count===target+1?3:-45
    const score=s.score+points+variety+size
    offer({sum,used,mask:s.mask|bit,count,meals:s.meals+Number(k===6),score,prev:s,dish})
   }
  }
  states=[...next.values()]
  // 极大或小数价格很多的菜单，按金额区间取样，限制手机的计算量。
  if(states.length>maxStates){
   states.sort((a,b)=>a.sum-b.sum||b.score-a.score)
   const stride=(states.length-1)/(maxStates-1)
   states=Array.from({length:maxStates},(_,j)=>states[Math.round(j*stride)])
  }
 }
 const chosen=[],warnings=[]
 for(let s=best;s.dish;s=s.prev)chosen.push(s.dish)
 const rank=[0,1,4,2,3,5,0]
 chosen.reverse().sort((a,b)=>rank[a.k]-rank[b.k])
 if(!eligible)warnings.push('没有可自动搭配的菜，请核对忌口和菜单。甜饮和酒水可手动添加。')
 else if(!chosen.length)warnings.push('没有符合当前预算和偏好设置的菜，请核对条件。')
 if(best.count>people+2)warnings.push('这桌菜品较多，请确认份量，吃不完可以减菜。')
 if(best.meals&&best.meals<people&&best.meals===chosen.length)warnings.push('不同的单人餐不足每人一份，可手动加量。')
 if(mode===2&&chosen.length&&!best.used)warnings.push('当前组合未包含尝鲜菜，可调整尝鲜上限。')
 return {chosen,warnings}
}
