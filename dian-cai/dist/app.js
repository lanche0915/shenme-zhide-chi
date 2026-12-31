import {icon} from './icons.js'
import {kinds,sample,parse,plan,blocked,money,cents,cost,why,trial,dishKey,autoQty} from './plan.js'
const $=s=>document.querySelector(s)
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const fmt=n=>'¥'+money(n)
const btn=(id,name,cls='outline')=>'<button id="'+id+'" class="'+cls+'">'+name+'</button>'
const err='<div class="error" role="alert" hidden></div>'
let dishes=[],mode=1,tags=[],likes='',fees=0,cap=null,config,order=[],notice=[],timer,worker
const modal=$('#modal'),body=$('#body')
function toast(s){
 clearTimeout(timer);$('#toast').textContent=s;$('#toast').hidden=false
 timer=setTimeout(()=>$('#toast').hidden=true,3200)
}
function open(title,html){
 $('#modalTitle').textContent=title;body.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function error(s){const e=$('.error'); e.textContent=s;e.hidden=false;e.scrollIntoView({block:'nearest'})}
const close=()=>modal.close()
$('#close').onclick=close
modal.onclose=()=>{worker?.terminate();worker=null;body.replaceChildren()}
$('#help').setAttribute('aria-label','使用帮助')
$('#help').onclick=()=>open('使用帮助','<b>怎样拍得更准？</b><p>正对菜单，尽量避开反光。多栏菜单建议按栏拍，每张同时拍到菜名和价格。首次使用需下载约 30 MB 的识别组件，图片留在浏览器里。</p><b>怎样录入？</b><p>每行一道菜，例如「招牌盐焗鸡（半只） 48」。时价和称重菜请先向店员确认整份金额。茶位等费用在「更多」里填写。</p><b>推荐依据是什么？</b><p>按菜名判断类别、常见做法和招牌字样，再按人数与预算搭配。省钱优先找低价组合，稳妥均衡倾向常见做法，大胆尝鲜更偏好特殊风味。没有门店口碑或市场均价数据。同桌不重复推荐同一道菜。单人餐尽量每人一种，白米饭按人数计，其他菜默认一份。可手动加量。</p><p class="notice">忌口只按菜名关键词过滤，无法排除隐藏配料及交叉接触。涉及过敏请务必向店员确认。</p><small>点菜记录仅在主动保存后保存在此浏览器。识别组件使用 PaddleOCR 与 ONNX Runtime Web。</small>')
function renderMenu(){
 $('#empty').hidden=!!dishes.length;$('#loaded').hidden=!dishes.length
 $('#sample').innerHTML=dishes.length? '清空菜单':icon('demo')+'试试示例菜单'
 if(!dishes.length)return
 const excluded=dishes.filter(d=>blocked(d,tags)).length
 $('#loaded').innerHTML='<div class="flex"><b>共 '+dishes.length+' 道菜</b>'+btn('editMenu',icon('edit')+'核对菜单','link')+'</div><div class="list">'+dishes.map(d=>'<div class="row"><span>'+esc(d.n)+'</span><small>'+(blocked(d,tags)?'忌口已排除':kinds[d.k])+'</small><b>'+fmt(d.p)+'</b></div>').join('')+'</div>'+(excluded?'<small>按菜名排除 '+excluded+' 道。配料请向店员确认。</small>':'')+'<div class="actions">'+btn('appendPhoto',icon('camera')+'补拍菜单')+btn('appendText',icon('plus')+'补充菜品')+'</div>'
 $('#editMenu').onclick=()=>review(dishes)
 $('#appendPhoto').onclick=choosePhoto
 $('#appendText').onclick=()=>manual()
}
$('#sample').onclick=()=>{
 if(dishes.length){open('清空这份菜单？','<p>当前已录入的菜品会被移除，已保存的记录不受影响。</p>'+btn('clear','确认清空','red'));$('#clear').onclick=()=>{dishes=[];close();renderMenu()}}
 else{dishes=parse(sample).items;renderMenu();toast('已载入客家菜示例，可修改后搭配')}
}
function manual(initial='',fromPhoto=false){
 open(fromPhoto?'核对识别文字':'输入菜单','<p>菜名后写整份价格（元），可以分两行。请核对漏项、错字和价格。</p><textarea aria-label="菜单文字" rows="8" placeholder="姜葱白切鸡（半只） 42&#10;蒜蓉菜心 18&#10;米饭 3元/碗"></textarea><small>按斤、时价菜请换算为整份金额。餐位费等请在用餐偏好里单独填写。</small>'+err+btn('parse','核对菜品','red'))
 $('textarea').value=initial
 $('#parse').onclick=()=>{
  const raw=$('textarea').value
  const {items,bad}=parse(raw)
  if(!items.length){error('还没读到完整的菜名和价格，请按「菜名 价格」填写。');return}
  const next=[...dishes,...items.filter(d=>!dishes.some(t=>dishKey(t)===dishKey(d)&&t.p===d.p&&t.n.replace(/\s/g,'')===d.n.replace(/\s/g,'')))]
  review(next,bad,raw,fromPhoto)
 }
}
function review(items,bad=[],raw=null,fromPhoto=false){
 open('核对菜单', (bad.length?'<details class="notice"><summary>有 '+bad.length+' 处待核对，展开查看</summary><p>这些文字未计入，可返回修改或手动新增。</p>'+bad.map(esc).join('<br>')+'</details>':'')+'<small>已列出 '+items.length+' 项，请核对菜名、单价和分类。白米饭按人数计，其他菜默认每种一份。</small><div id="review"></div>'+btn('newDish',icon('plus')+'新增一行')+err+'<div class="actions">'+(raw!==null?btn('back','返回文字'):'')+btn('confirmMenu',bad.length?'仅使用有效菜品':'确认菜单','red')+'</div>')
 function add(d){
  let row=document.createElement('div');row.className='editrow'
  row.innerHTML='<input aria-label="菜名" class="box" placeholder="菜名" value="'+esc(d.n)+'"><input aria-label="单价" class="box" type="number" step=".01" min=".01" inputmode="decimal" placeholder="元" value="'+(d.p?money(d.p):'')+'"><select aria-label="菜品分类">'+kinds.map((k,j)=>'<option value="'+j+'" '+(j===d.k?'selected':'')+'>'+k+'</option>').join('')+'</select><button aria-label="删除该行">'+icon('x')+'</button>'
  row.querySelector('button').onclick=()=>row.remove()
  $('#review').append(row)
  return row
 }
 items.forEach(add)
 $('#newDish').onclick=()=>add({n:'',k:0}).firstChild.focus()
 if(raw!==null)$('#back').onclick=()=>manual(raw,fromPhoto)
 $('#confirmMenu').onclick=()=>{
  const next=Array.from($('#review').children,r=>({n:r.children[0].value.trim(),p:cents(r.children[1].value),k:+r.children[2].value,q:1}))
  if(!next.length||next.some(d=>!d.n||!(d.p>0&&d.p<=9999999)))return error('请检查菜名和价格，或移除空行。')
  dishes=next.filter((d,i)=>i===next.findIndex(v=>v.n.replace(/\s/g,'')===d.n.replace(/\s/g,'')&&v.p===d.p));close();renderMenu()
 }
}
$('#manual').onclick=()=>manual()
function choosePhoto(){
 open('添加菜单照片','<p>每张拍清一栏菜名和价格，识别后可修改。</p>'+btn('take',icon('camera')+'拍摄菜单','red')+btn('select',icon('photo')+'从设备选择图片（可多选）')+'<small>首次识别需加载约 30 MB 的组件。照片仅在本机处理。</small>')
 $('#take').onclick=()=>$('#camera').click()
 $('#select').onclick=()=>$('#photos').click()
}
$('#drop').onclick=choosePhoto
for(const id of ['#photos','#camera'])$(id).onchange=e=>{const files=Array.from(e.target.files);e.target.value='';if(files.length)read(files)}
$('#drop').ondragover=e=>{e.preventDefault();$('#drop').classList.add('hover')}
$('#drop').ondragleave=()=>$('#drop').classList.remove('hover')
$('#drop').ondrop=e=>{e.preventDefault();$('#drop').ondragleave();read(Array.from(e.dataTransfer.files))}
document.addEventListener('paste',e=>{if(!modal.open&&e.clipboardData.files.length)read(Array.from(e.clipboardData.files))})
async function read(files){
 open('正在识别菜单','<p id="progress">正在加载识别组件，首次下载约 30 MB…</p><progress style="width:100%"></progress><small>图片仅在本机处理，关闭此窗口可取消。</small>')
 const output=[]
 try{
  worker=new Worker('./reader.js',{type:'module'})
  const w=worker
  const run=blob=>new Promise((resolve,reject)=>{
   w.onerror=e=>reject(new Error(e.message))
   w.onmessage=e=>{
    const {message,lines,issue}=e.data
    if(issue)reject(new Error(issue))
    if(message)$('#progress').textContent=message
    if(lines)resolve(lines)
   }
   w.postMessage(blob)
  })
  for(const [i,file] of files.entries()){
   if(w!==worker)return
   const bitmap=await createImageBitmap(file)
   const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height))
   const canvas=document.createElement('canvas')
   canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale)
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
   if(w!==worker)return
   const lines=await run({data:ctx.getImageData(0,0,canvas.width,canvas.height),prefix:'第 '+(i+1)+' / '+files.length+' 张'})
   output.push(...lines)
  }
  w.terminate();worker=null
  if(!output.length)throw Error('empty')
  manual(output.join('\n'),true)
 }catch(e){
  if(!modal.open)return
  console.warn(e);worker?.terminate();worker=null
  open('请再试一次','<p>未能完整读取菜单。请检查网络，换用清晰的单栏图片，或手动粘贴文字。</p>'+btn('retry','重新选图','red')+btn('fallback',output.length?'编辑已识别内容':'输入文字'))
  $('#retry').onclick=choosePhoto;$('#fallback').onclick=()=>manual(output.join('\n'))
 }
}
const quick=['不吃辣','不吃香菜','不吃蒜'],others=['不吃葱','不吃牛羊','不吃海鲜','不吃猪肉']
function chips(list,chosen){return list.map(t=>'<button aria-pressed="'+chosen.includes(t)+'">'+esc(t)+'</button>').join('')}
function renderTags(){
 const list=[...new Set([...quick,...tags])]
 $('#avoid').innerHTML=chips(list,tags)+btn('more',icon('plus')+'更多','')
 ;[...$('#avoid').children].slice(0,-1).forEach((el,i)=>el.onclick=()=>{const t=list[i];tags=tags.includes(t)?tags.filter(x=>x!==t):[...tags,t];renderTags();renderMenu()})
 $('#more').onclick=preferences
 $('#extra').hidden=!likes&&!fees&&mode!==2
 $('#extra').innerHTML=(likes||fees?btn('changeExtra',esc([likes?'偏爱 '+likes:'',fees?'额外费用 '+fmt(fees):''].filter(Boolean).join(' · '))+' · 修改','link'):'')+(mode===2?'<label>尝鲜上限（元）<input type="number" inputmode="decimal" class="box" id="limit" min="0" value="'+money(cap??Math.max(0,Math.round(cents($('#budget').value)*.2)))+'"></label>':'')
 if($('#changeExtra'))$('#changeExtra').onclick=preferences
 if($('#limit'))$('#limit').oninput=()=>cap=cents($('#limit').value)
}
function preferences(){
 open('更多用餐偏好','<div class="chips" id="otherTags">'+chips(others,tags)+'</div><div><label>其他不吃的食材</label><input id="custom" class="box" placeholder="用空格分开，例如 花生 芹菜"></div><div><label>偏爱的菜名或食材</label><input id="likes" class="box" placeholder="例如 鸡 番茄"></div><div><label>全桌额外费用（元）</label><input type="number" inputmode="decimal" min="0" class="box" id="fees" value="'+money(fees)+'"><small>含茶位、餐具等，填整桌合计。</small></div><p class="notice">按菜名字面筛选，隐藏配料和过敏风险请向店员核实。</p>'+err+btn('prefer','保存偏好','red'))
 $('#custom').value=tags.filter(t=>![...others,...quick].includes(t)).join(' ')
 $('#likes').value=likes
 for(const el of $('#otherTags').children)el.onclick=()=>el.ariaPressed=String(el.ariaPressed!=='true')
 $('#prefer').onclick=()=>{
  const f=cents($('#fees').value);if(!(f>=0&&f<1e8))return error('请检查额外费用。')
  fees=f;likes=$('#likes').value.trim()
  tags=[...new Set([...tags.filter(t=>quick.includes(t)),...others.filter((_,i)=>$('#otherTags').children[i].ariaPressed==='true'),...$('#custom').value.split(/[、,，\s]+/).filter(Boolean)])]
  close();renderTags();renderMenu()
 }
}
function setMode(i){mode=i;for(const el of $('#modes').children)el.setAttribute('aria-pressed',+el.dataset.mode===mode);renderTags()}
for(const el of $('#modes').children)el.onclick=()=>setMode(+el.dataset.mode)
$('#budget').oninput=()=>{if(cap===null&&$('#limit'))$('#limit').value=money(Math.round(cents($('#budget').value)*.2))}
$('#minus').onclick=()=>$('#people').stepDown()
$('#plus').onclick=()=>$('#people').stepUp()
$('#reset').onclick=()=>{tags=[];likes='';fees=0;cap=null;$('#people').value=2;$('#budget').value=100;setMode(1);renderMenu()}
renderTags()
$('#go').onclick=()=>{
 if(!dishes.length){open('先添加一份菜单',btn('startPhoto',icon('camera')+'拍照或上传菜单','red')+btn('startText','手动输入或粘贴')+btn('startDemo','试试示例菜单','link'));$('#startPhoto').onclick=choosePhoto;$('#startText').onclick=()=>manual();$('#startDemo').onclick=()=>{close();$('#sample').click();$('#go').click()};return}
 const people=+$('#people').value,budget=cents($('#budget').value)
 if(!Number.isInteger(people)||people<1||people>30){$('#people').focus();return toast('请填写 1 至 30 人')}
 if(!(budget>0&&budget<1e8)||fees>=budget){$('#budget').focus();return toast('整桌预算需为正数且高于额外费用')}
 if(mode===2&&cap!==null&&!(cap>=0&&cap<=budget))return toast('尝鲜上限需在 0 元至整桌预算之间')
 config={people,budget,mode,tags,fees,cap:cap??Math.round(budget*.2),likes}
 generate()
 $('#setup').hidden=true;$('#result').hidden=false
 $('#result').scrollIntoView({block:'start'})
}
function generate(){
 $('#toast').hidden=true
 const {chosen,warnings}=plan(dishes,config)
 order=chosen;notice=warnings
 renderOrder()
}
function edit(){
 $('#setup').hidden=false;$('#result').hidden=true;setMode(config.mode);renderMenu()
 $('#setup').scrollIntoView({block:'start'})
}
const total=()=>cost(order)+config.fees

const describe=()=>order.map(d=>d.n+' × '+d.q+'  '+fmt(d.p*d.q)).concat(config.fees?['额外费用 '+fmt(config.fees)]:[]).concat('合计 '+fmt(total())+' · '+config.people+' 人').join('\n')
function renderOrder(){
 const sum=total(),left=config.budget-sum
 const warnings=[...notice]
 if(!order.length)warnings.push('还没有可用的搭配，可返回核对菜单或修改预算。')
 if(!order.some(d=>[0,6].includes(d.k))&&order.length)warnings.push('当前没有主菜或单人餐，请确认是否够吃。')
 if(left<0)warnings.push('已超预算 '+fmt(-left)+'，请减少份数或换菜。')
 if(config.mode===2&&cost(order.filter(trial))>config.cap)warnings.push('当前搭配超出尝鲜上限，请调整菜品。')
 const rows=order.map((d,i)=>'<div class="row"><div><strong>'+esc(d.n)+'</strong><small>'+why(d)+'</small></div><div class="qty"><button data-minus="'+i+'" aria-label="减少或移除'+esc(d.n)+'">'+icon(d.q===1?'x':'minus')+'</button>'+d.q+'<button data-plus="'+i+'" aria-label="增加'+esc(d.n)+'">'+icon('plus')+'</button></div><b>'+fmt(d.p*d.q)+'</b><button class="link" data-swap="'+i+'">换菜</button></div>').join('')
 $('#result').innerHTML='<div class="heading"><h2>'+icon('bowl')+'这一桌怎么点</h2>'+btn('change','修改条件','link')+'</div><div class="modes" id="variants">'+$('#modes').innerHTML+'</div><div class="summary"><div>'+config.people+' 人 · 预算 '+fmt(config.budget)+'</div><strong>合计 '+fmt(sum)+'</strong><span>人均 '+fmt(Math.round(sum/config.people))+' · '+(left>=0?'剩余 '+fmt(left):'超出 '+fmt(-left))+'</span></div>'+rows+(config.fees?'<div class="row">额外费用<b>'+fmt(config.fees)+'</b></div>':'')+warnings.map(s=>'<div class="notice">'+esc(s)+'</div>').join('')+'<div class="actions">'+btn('add',icon('plus')+'加菜')+(order.length?btn('copy','复制清单')+btn('save','保存记录','red'):'')+'</div><div class="note">根据菜名和价格估算，未核实本店出品与份量。'+(config.mode===2?'小菜、甜饮及特殊做法计入尝鲜，上限 '+fmt(config.cap)+'。':'')+'忌口仅按菜名过滤，过敏和配料请向店员确认。切换风格会重新搭配。</div>'
 $('#change').onclick=edit
 for(const b of $('#variants').children){
  b.setAttribute('aria-pressed',+b.dataset.mode===config.mode)
  b.onclick=()=>{config.mode=+b.dataset.mode;generate()}
 }
 $('#result').onclick=e=>{
  const el=e.target.closest('button');if(!el)return
  const {minus,plus,swap}=el.dataset
  if(swap!==undefined)return swapDish(+swap)
  if(minus!==undefined){if(--order[minus].q===0)order.splice(+minus,1)}
  else if(plus!==undefined)order[plus].q++
  else return
  notice=[];renderOrder()
 }
 $('#add').onclick=()=>swapDish(-1)
 if(!order.length)return
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(describe());toast('点菜清单已复制')}catch{open('长按复制清单','<textarea readonly rows="8">'+esc(describe())+'</textarea>');$('textarea').select()}}
 $('#save').onclick=()=>{
  try{
   const list=getRecords()
   list.unshift({text:describe(),time:new Date().toLocaleString('zh-CN'),dishes,config,order})
   localStorage.setItem('dining-v1',JSON.stringify(list.slice(0,20)));toast('已保存到此设备的点菜记录')
  }catch{toast('浏览器存储不可用，请复制清单')}
 }
}
function swapDish(index){
 const old=order[index]
 const selected=new Set(order.map(dishKey))
 const eligible=dishes.filter(d=>!blocked(d,config.tags)&&!selected.has(dishKey(d)))
 const options=eligible.map(d=>({...d,q:autoQty(d,config.people)})).sort((a,b)=>Number(b.k===old?.k)-Number(a.k===old?.k)||a.p-b.p)
 const diff=d=>d.p*d.q-(old?old.p*old.q:0)
 open(old?'替换'+escTitle(old.n):'加一道菜','<small>剩余预算 '+fmt(config.budget-total())+'，仅展示未选且未命中忌口的菜。</small>'+(options.length?options.map((d,j)=>{
  const delta=diff(d)
  return '<button class="option" data-index="'+j+'"><span>'+esc(d.n)+' × '+d.q+'<small>'+kinds[d.k]+' · '+fmt(d.p*d.q)+(total()+delta>config.budget?' · 超预算':'')+'</small></span><b>'+(delta>0?'多花 '+fmt(delta):delta<0?'省 '+fmt(-delta):'同价')+'</b></button>'
 }).join(''):'<p>没有其他候选菜，可返回补充菜单。</p>'))
 for(const el of body.querySelectorAll('.option'))el.onclick=()=>{
  const d=options[+el.dataset.index]
  if(old)order[index]=d;else order.push(d)
  notice=[];close();renderOrder()
 }
}
const escTitle=n=>'「'+n+'」'
const getRecords=()=>{try{return JSON.parse(localStorage.getItem('dining-v1')||'[]')}catch{return []}}
$('#history').onclick=()=>{
 const records=getRecords()
 open('点菜记录','<small>仅保留此浏览器最近 20 条手动保存的记录。打开记录会替换当前菜单。</small>'+(records.length?records.map((r,i)=>'<div class="row"><button class="option" data-open="'+i+'"><span>'+esc(r.time)+'<small style="white-space:pre-wrap">'+esc(r.text)+'</small></span></button><button class="link" data-delete="'+i+'">删除</button></div>').join(''):'<p>还没有记录。配好一桌菜后，点击「保存记录」即可在这里查看。</p>'))
 for(const b of body.querySelectorAll('[data-delete]'))b.onclick=()=>{records.splice(+b.dataset.delete,1);localStorage.setItem('dining-v1',JSON.stringify(records));$('#history').click()}
 for(const b of body.querySelectorAll('[data-open]'))b.onclick=()=>{
  const r=records[+b.dataset.open];dishes=r.dishes;config=r.config;order=r.order;tags=config.tags;likes=config.likes;cap=config.cap;fees=config.fees;notice=[]
  $('#people').value=config.people;$('#budget').value=money(config.budget)
  setMode(config.mode);renderMenu();close();$('#setup').hidden=true;$('#result').hidden=false;renderOrder();$('#result').scrollIntoView()
 }
}
