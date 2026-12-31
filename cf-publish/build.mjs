import {readFileSync,writeFileSync,existsSync,readdirSync,statSync,copyFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const source='../dian-cai/dist/'
const files=['app.js','badges.js','columns.js','dinner.webp','icons.js','index.html','layout.js','logo.svg','menu.svg','plan.js','reader.js','style.css',...readdirSync(source+'ocr').filter(s=>/\.(mjs|wasm|onnx|txt)$/.test(s)).map(s=>'ocr/'+s)]
const out='public/'
mkdirSync(out+'ocr',{recursive:true})
const allowed=new Set([...files,'contribute.js','copied-order.js','budget.js','_routes.json','_headers'])
for(const file of readdirSync(out,{recursive:true})){
 if(!statSync(out+file).isDirectory()&&!allowed.has(file.replaceAll('\\','/')))throw Error('检查非预期发布文件 '+file)
}
for(const file of files) copyFileSync(source+file,out+file)
copyFileSync('contribute.js',out+'contribute.js')
copyFileSync('copied-order.js',out+'copied-order.js')
copyFileSync('budget.js',out+'budget.js')
const plan=readFileSync(source+'plan.js','utf8')
if(!plan.includes('function classify(n){'))throw Error('请检查分类函数')
writeFileSync(out+'plan.js',plan+'\nexport {classify}\n')
let js=readFileSync(source+'app.js','utf8')
if(!js.includes('parse,plan,blocked'))throw Error('请检查推荐函数入口')
js="import {plan} from './budget.js'\n"+js.replace('parse,plan,blocked','parse,blocked')
 .replace('省钱优先找低价组合，稳妥均衡倾向常见做法，大胆尝鲜更偏好特殊风味。','默认尽量用足预算，不超过整桌上限。同价时兼顾人数、偏好与荤素搭配。大胆尝鲜也尽量用足预算，并遵守尝鲜上限。省钱优先保留低价组合。甜饮和酒水可手动加。')
 .replace("config.people+' 人 · 预算 '","config.people+' 人 · '+order.length+' 种 · 预算 '")
if(!js.includes('const {items,bad}=parse(raw)'))throw Error('请检查手动输入入口')
js="import {parseInput} from './copied-order.js'\n"+js.replace('const {items,bad}=parse(raw)','const {items,bad}=parseInput(raw,fromPhoto)').replace('菜名后写整份价格（元），可以分两行。','菜名后写整份价格（元），可以分两行。也可粘贴旧版「复制清单」的完整内容，只导入菜名和单价。')
const anchor="$('#add').onclick=()=>swapDish(-1)"
if(!js.includes(anchor))throw Error('结果页有变化，请检查价格分享入口')
js="import {contribute} from './contribute.js'\n"+js.replace(anchor,anchor+`
 if(order.length){
  const share=document.createElement('button')
  share.className='link';share.id='sharePrice'
  share.textContent='自愿分享一道菜的价格'
  share.style.margin='12px auto 0'
  share.onclick=()=>contribute(order,{open,close,toast,esc})
  $('#result').append(share)
 }`).replace('点菜记录仅在主动保存后保存在此浏览器。','点菜记录只保存在此浏览器。仅在你另外勾选并提交时，才向云端发送确认过的单项报价。')
writeFileSync(out+'app.js',js)
writeFileSync(out+'index.html',readFileSync(source+'index.html','utf8').replace('菜单仅在当前设备处理，照片不会上传','照片只在本机识别，分享菜价由你决定').replace('稳妥均衡','用足预算'))
writeFileSync(out+'_routes.json',JSON.stringify({version:1,include:['/api/prices'],exclude:[]}))
writeFileSync(out+'_headers','/ocr/*\n  Cache-Control: public, max-age=604800\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n')
const real=process.env.PRIVATE_NAME || (/^[一-鿿]{2,4}$/.test(process.env.USERNAME || '') ? process.env.USERNAME : '')
for(const file of [...allowed,'../functions/api/prices.js']){
 const data=readFileSync(out+file)
 if(data.length>25*1024*1024||(real && (file.includes(real)||data.includes(real)||data.includes(Buffer.from(real,'utf16le')))))throw Error('文件未通过检查')
}
if(!existsSync('wrangler.json'))copyFileSync(existsSync('.local/wrangler.base.json') ? '.local/wrangler.base.json' : 'wrangler.base.json','wrangler.json')
console.log('已核验静态文件 '+allowed.size+' 个，动态路由仅 /api/prices')
