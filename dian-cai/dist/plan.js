export const kinds=['主菜','蔬菜','主食','小菜','汤羹','甜饮','单人餐']
export const sample='姜葱白切鸡（半只） 42\n招牌手撕盐焗鸡（半只） 48\n瓦罐神仙鸡 68\n香煎酿豆腐 32\n蒜蓉菜心 18\n清炒时蔬 16\n紫苏梅渍小番茄（小份） 16\n凉拌黄瓜 12\n米饭（碗） 3'
export const money=n=> +(n/100).toFixed(2)
export const cents=s=>Math.round(Number(s)*100)
export const cost=items=>items.reduce((t,d)=>t+d.p*d.q,0)
function classify(n){
 if(/套餐|盖[浇码]?饭|炒[饭粉面]|拌饭|[肉鸡鸭鱼排]饭|[^表]面(?:[（(](?:碗|大|小|中|大份|小份)[）)])?$|米线|螺蛳粉|河粉|馄饨|水饺/.test(n))return 6
 if(/米饭|白饭|馒头|花卷|主食|[面烧]饼|面条|白粥|杂粮饭/.test(n))return 2
 if(/汤|羹/.test(n))return 4
 if(/果汁|奶茶|可乐|豆浆|雪碧|[啤白红]酒|酸梅|饮料|冰粉|甜品|布丁|冰淇淋|汽水|矿泉水/.test(n))return 5
 if(/小吃|小菜|小份|凉拌|拍黄瓜|花生|泡菜|毛豆|梅渍|凉粉|春卷|炸酥肉/.test(n))return 3
 if(/肉|排骨|牛|虾|羊|鱼|鸡(?!蛋)|鸭|蟹|猪|豆腐|肠|腊|蛙|鱿|鹅/.test(n))return 0
 return /[青白生油花芹波苋韭酸包]菜|西兰花|青瓜|菜[心花苔]|时[蔬菜]|茄子|地三鲜|土豆|清炒|蒜蓉|豆角|空心菜|豆苗|藕|手撕包菜|西红柿|番茄|芦笋|莴笋|素|小炒黄瓜/.test(n)?1:0
}
// 价格和菜名分别确认，保留含多个规格、称重或带附加费的行供食客核对。
const han=/[\u3400-\u9fff]/
const unit='(?:半打|份|碗|个|盘|位|杯|例|人|只|盒|串|打|瓶|盅|锅|古|条|煲|套|件|包|笼|张)'
const priceEnd=new RegExp('(?:[¥￥Yy][:：]?|[:：])?(\\d{1,5}(?:\\.\\d{1,2})?)(?:元|块|RMB|CNY)?(?:/?(?:1)?('+unit+'))?$','i')
const priceOnly=new RegExp('^(?:[¥￥Yy][:：]?)?\\d{1,5}(?:\\.\\d{1,2})?(?:元|块|RMB|CNY)?(?:/?1?'+unit+')?$','i')
const splitPrice=new RegExp('((?:[¥￥Yy]:?)?\\d+(?:\\.\\d+)?(?:元|块|RMB|CNY)(?:/?1?'+unit+')?|[¥￥Yy]:?\\d+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?(?=\\s))\\s*(?=[\\u3400-\\u9fff])','gi')
const unsafe=/时价|市价|称重|每斤|每两|公斤|\/斤|\/两|每100|元起|起售|每500|茶位费|服务费|餐位费|餐具费|包间费|加底|加蛋[:：]|^加面|^\d+元\/[大小中]|[0-9]\s*[-~至/]\s*\d|元\/?[大中小](?:份|碗)?\s*\d|[大中小]\s*\d+元?[大中小]\s*\d/
function trimName(n){
 return n.replace(/^[•*·.。:、\s-]+|[·.。…:、\s￥¥—*-]+$/g,'').replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g,'').trim()
}
export function parse(raw){
 const items=[],bad=[],seen=new Set()
 const lines=raw.normalize('NFKC').replace(/\r/g,'').replace(/^(\s*\d{1,3})[、.]\s*(?=[^\d\s])/gm,'').replace(/[,;、；|]/g,'\n').split(/\n/)
 const strip=s=>s.trim().replace(/\s*([¥:\/])\s*/g,'$1').replace(/(\d)\s+(?=元|RMB|CNY)/gi,'$1').replace(/(元|RMB|CNY)\s*\/\s*1?(?=份)/gi,'$1/').replace(/[·…]{2,}|\.{2,}/g,' ')
 for(let i=0;i<lines.length;i++){
  let line=strip(lines[i])
  if(!line)continue
  const after=strip(lines[i+1]||'')
  if(!/\d/.test(line)&&han.test(line)&&line.length<=22&&!/(?:菜单|价目表|系列|类|推荐)$/.test(line)&&priceOnly.test(after)){
   line+=' '+after;i++
  }else if(/^[\u3400-\u9fff]{2,8}$/.test(line)&&/(?:炒|烧|拌|炖|焗|蒸|煮|炸|烤|煎|溜|爆|煲|焖)$/.test(line)&&/^[\u3400-\u9fff]{1,3}\s*[¥:]?\d+/.test(after)){
   line+=after;i++
  }
  if(unsafe.test(line)||unsafe.test(line.replace(/\s/g,''))||/待核对/.test(line)){bad.push(line);continue}
  // 已有货币单位的价格之后，单独的页码不作第二个报价。
  line=line.replace(/(元|RMB|CNY)(?:\/份)?\s+\d{1,3}$/i,'$1')
  if(/^\d{1,3}$/.test(line))continue
  const parts=line.replace(splitPrice,(v,num,j,str)=>/^[元块]/.test(str.slice(j+v.length))?v:num+'\n')
   .replace(/(\d{1,4})(?=[\u3400-\u9fff]{2,}\s*[¥:]?\d)/g,(m,a,j,str)=>/^(件|个|位|只|人|元|克|份|两|斤|串|片|瓶|号|寸|碗|盘|块)/.test(str.slice(j+m.length))?m:m+'\n').split('\n')
  for(let s of parts){
   s=s.trim()
   if(!s)continue
   const compact=s.replace(/([¥Yy])\s*:?\s*(?=\d)/g,'$1').replace(/(\d)\s+(?=元|RMB|CNY)/gi,'$1')
   const m=compact.match(priceEnd)
   const n=m?trimName(compact.slice(0,m.index)):''
   if(!m||!n||n==='面'&&+m[1]<=2||!/[a-z\u3400-\u9fff]/i.test(n)||/[\d.][\s./~至—-]*$|[¥￥]|\d\s*(?:元|RMB|CNY)|\d\s+\d|^.{25,}$|^加[蛋底面]$|^[大中小]$|^\([^)]*$/i.test(n)||!cents(m[1])){
    bad.push(s);continue
   }
   const name=n+(m[2]&&!/份|例|盘/.test(m[2])?'（'+m[2]+'）':'')
   const token=name.replace(/\s/g,'')+'|'+cents(m[1])
   if(!seen.has(token)){
    items.push({n:name,p:cents(m[1]),k:classify(n),q:1})
    seen.add(token)
   }
  }
 }
 return {items,bad}
}
// 同一道菜只占一个推荐位置。菜谱中仍保留其他规格和价格。
export function dishKey(value){
 const name=(typeof value==='string'?value:value.n).normalize('NFKC').toLowerCase()
 return name.replace(/\s/g,'').replace(/^\d{1,3}[.、号]/,'')
 .replace(/^(?:(?:本店)?(?:招牌|特色|推荐|主推)|人气推荐|必点|大份|小份|中份)+/,'')
 .replace(/\((?:大|小|中|大份|小份|中份|半只|整只|[大小中]碗|[大小中]盘|例|份|碗|位|个|盘|[一-龥]{1,4}味|[大小中]号|招牌|推荐|特色|半份|例份|\d+(?:克|g|人份|件|只))\)/g,'')
 .replace(/(?:特大份|[大中小](?:份|例|盘|碗|号)|半份|半只|整只|\d+(?:克|g|件|个|只|人份))$/,'')
 .replace(/[·:，,。!！★☆*、-]/g,'').replace(/西红柿/g,'番茄').replace(/番茄炒鸡蛋/g,'番茄炒蛋').replace(/土豆丝炒肉/g,'土豆炒肉丝')||name
}
export const autoQty=(dish,people)=>/^(?:白米饭|米饭|白饭)(?:[（(]碗[）)])?$/.test(dish.n)?people:1
const avoidPatterns={
 '不吃辣':/辣|麻婆|水煮[肉鱼牛]|川味|毛血旺|剁椒|泡椒|干锅|香锅|小米椒|回锅肉|红油|宫保|鱼香|湘味|虎皮青椒/,
 '不吃葱':/葱/,'不吃蒜':/蒜/,'不吃香菜':/香菜|芫荽/,
 '不吃牛羊':/牛(?!奶|油)|肥羊|羊[肉腿排杂蝎肚腰汤]|烤羊/,
 '不吃海鲜':/海鲜|虾|鱼|蟹|贝|蚝|蛤|蛏|鱿|扇贝|花甲|海参|海蜇|海螺|鲍/,
 '不吃猪肉':/猪|排骨|五花|培根|肥肠|回锅肉|红烧肉|里脊|扣肉|肉末|肉沫|肉丝|腊肉|火腿|香肠|肉馅|肉片|肉丸/
}
export const blocked=(d,tags)=>tags.some(t=>Object.hasOwn(avoidPatterns,t)?avoidPatterns[t].test(d.n):d.n.includes(t))
const novel=/特色|招牌|拿手|秘制|限定|本店|独家|创意|紫苏|梅渍|酒酿|怪味|折耳根|臭豆腐|榴莲|鱼腥草|神仙|猎奇/
const classic=/清炒|清蒸|家常|白灼|白切|蒜蓉|红烧|土豆丝|炒蛋|番茄|盐焗|烧肉|黄瓜|时蔬|米饭/
export function why(d){
 if(d.k===2)return '主食按份计，请确认每份大小'
 if(d.k===6)return '单人餐，默认每种只选一份'
 if(/招牌|特色|拿手|本店|限定|独家/.test(d.n))return '菜单标为特色，实际出品待确认'
 if(novel.test(d.n))return '做法或配料有特点，适合尝鲜'
 if(classic.test(d.n))return '常见做法，口味相对容易判断'
 return ['作为这桌的主菜','搭配一份蔬菜','','小份搭配，留意份量','搭配汤羹','餐后甜点或饮品'][d.k]
}
export const trial=d=>d.k===3||d.k===5||(novel.test(d.n)&&!classic.test(d.n))
export function plan(all,{people,budget,mode,tags,cap,fees,likes}){
 const pool=all.filter(d=>!blocked(d,tags))
 const has=k=>pool.some(d=>d.k===k)
 const one=has(6)&&(people===1||!has(0)||!has(1)&&!has(2)&&pool.filter(d=>d.k===6).length>=people)
 const core=[0,1,3,2,4].find(has)??0
 const roles=one?Array(people).fill(6):[core,...(core!==1&&has(1)&&people>1?[1]:[]),...(core!==2&&has(2)?[2]:[])]
 if(!one&&people>2)for(let j=2;j<people;j++) roles.push(j%3===0&&has(1)?1:core)
 if(mode===2&&cap>0&&has(3)&&core!==3)roles.push(3)
 const want=(likes||'').trim().split(/[\s、,，]+/).filter(Boolean)
 const score=d=>(want.some(t=>d.n.includes(t))?100:0)+(mode===0?0:((classic.test(d.n)?6:0)+(/招牌|拿手|特色/.test(d.n)?5:0)+(novel.test(d.n)?(mode===2?15:-2):0)+(/蒜蓉|清蒸/.test(d.n)?1:0)))
 const available=budget-fees
 let left=available,used=0
 const chosen=[],missing=[]
 const set=pool.map(d=>({...d,q:autoQty(d,people),key:dishKey(d)}))
 const total=d=>d.p*d.q
 const candidates=(k,selected)=>{
  const keys=new Set(selected.map(d=>d.key))
  return set.filter(d=>d.k===k&&!keys.has(d.key))
 }
 const cheapest=(k,selected)=>candidates(k,selected).sort((a,b)=>total(a)-total(b))[0]
 // 先为后面的必选类别预留价格，再按偏好挑菜。
 const reserve=(from,selected)=>{
  const pending=[...selected];let sum=0
  for(const k of roles.slice(from)){
   if(k===3&&core!==3)continue
   const d=cheapest(k,pending)
   if(d){pending.push(d);sum+=total(d)}
  }
  return sum
 }
 const min=reserve(0,[])
 for(const [j,k] of roles.entries()){
  const options=candidates(k,chosen).filter(d=>total(d)<=left&&(mode!==2||!trial(d)||used+total(d)<=cap))
  const fits=options.sort((a,b)=>score(b)-score(a)||total(a)-total(b)).find(d=>total(d)+reserve(j+1,[...chosen,d])<=left)
  const best=fits||options.sort((a,b)=>total(a)-total(b))[0]
  if(best){chosen.push(best);left-=total(best);if(trial(best))used+=total(best)}
  else if(k!==3||core===3)missing.push(kinds[k])
 }
 if(!chosen.length&&roles[0]!==6){
  const alt=set.filter(d=>total(d)<=left&&d.k!==5&&(mode!==2||!trial(d)||total(d)<=cap)).sort((a,b)=>total(a)-total(b))[0]
  if(alt)chosen.push(alt)
 }
 const warnings=[]
 if(!pool.length)warnings.push('没有符合当前忌口的菜，请补充菜单或核对菜名。')
 else if(min>available)warnings.push('按当前搭配补齐现有类别至少还差 '+money(min-available)+' 元。')
 if(missing.length)warnings.push('未配齐'+[...new Set(missing)].join('、')+'，请检查份量、预算和菜单。')
 if(mode===2&&!chosen.some(trial))warnings.push('没有找到符合尝鲜限额和剩余预算的新口味，暂不额外加菜。')
 return {chosen,warnings}
}
