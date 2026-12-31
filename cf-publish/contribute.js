// 本模块只接收用户选定的一道菜。普通点菜、照片识别和本机记录不调用服务端。
export function contribute(order,{open,close,toast,esc}){
 const opts=order.map((d,i)=>'<option value="'+i+'">'+esc(d.n)+'</option>').join('')
 open('自愿分享一道菜的价格',
 '<p class="note">确认后，云端会保存下方这道菜的报价、门店、日期和你选填的再点意愿，用于积累堂食价格参考。请使用真实菜单，不填姓名或联系方式。不会上传照片、整桌清单或忌口信息。</p>'+
 '<form id="shareForm" style="display:grid;gap:14px">'+
 '<div><label for="dishSelect">选择一道菜</label><select id="dishSelect">'+opts+'</select></div>'+
 '<div><label for="dishInput">核对菜名</label><input id="dishInput" required class="box" minlength="2" maxlength="48"></div>'+
 '<div class="duo"><div><label for="priceInput">单价（元）</label><input class="box" id="priceInput" type="number" required inputmode="decimal" min="0.01" max="99999.99" step=".01"></div>'+
 '<div><label for="portionInput">份量</label><input id="portionInput" class="box" required maxlength="20" placeholder="如 半只、例份"></div></div>'+
 '<div><label for="cityInput">城市</label><input id="cityInput" required class="box" maxlength="24" placeholder="如 广州"></div>'+
 '<div><label for="storeInput">餐馆及分店</label><input id="storeInput" required class="box" minlength="2" maxlength="50" placeholder="请填写门店全称"></div>'+
 '<div><label for="again">按这个价格，下次还愿意点吗？</label><select id="again"><option value="">暂不评价</option><option value="1">愿意</option><option value="0">不愿意</option></select></div>'+
 '<label><input type="checkbox" id="agree" required style="width:20px;height:20px">我已核对，愿意将以上信息保存到云端</label>'+
 '<div role="status" id="feedback" class="notice" hidden></div><button class="red" type="submit">提交这一道菜</button></form>')
 const form=document.getElementById('shareForm')
 const el=id=>form.querySelector('#'+id)
 const setDish=()=>{
  const dish=order[+el('dishSelect').value]
  el('dishInput').value=dish.n
  el('priceInput').value=(dish.p/100).toFixed(2)
  el('portionInput').value='';el('agree').checked=false;el('again').value=''
 }
 el('dishSelect').onchange=setDish
 setDish()
 form.onsubmit=async e=>{
  e.preventDefault()
  const submit=form.querySelector('button'),status=el('feedback')
  const data={dish:el('dishInput').value,price:Math.round(100*Number(el('priceInput').value)),
   portion:el('portionInput').value,restaurant:el('storeInput').value,city:el('cityInput').value,
   reorder:el('again').value===''?null:Number(el('again').value),consent:el('agree').checked}
  submit.disabled=true;status.hidden=true
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  try{
   const res=await fetch('/api/prices',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal})
   const result=await res.json()
   if(!form.isConnected)return
   if(res.status===201&&result.code==='saved'){close();toast('已保存这道菜的价格，谢谢分享');return}
   if(res.status===409)status.textContent='今天这家店的同一菜品和份量已有记录，无需重复提交。'
   else if(res.status===400)status.textContent='请核对填写内容，不要包含电话号码或特殊符号。'
   else throw Error()
  }catch{
   status.textContent='暂时无法确认云端保存结果。你仍可正常点菜、复制清单或保存到本机。'
  }finally{
   clearTimeout(timer);submit.disabled=false;status.hidden=false
  }
 }
}
