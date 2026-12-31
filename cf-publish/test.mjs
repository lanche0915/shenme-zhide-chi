import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const base = new URL(process.argv[2]||'http://127.0.0.1:8845').origin
const local = base==='http://127.0.0.1:8845'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[],posts=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.method()==='POST')posts.push(r.url())})
 page.setDefaultTimeout(12000)
 const res=await page.goto(base,{timeout:45000})
 assert.equal(res.status(),200)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.click('#manual')
 await page.fill('textarea','蒸鱼 × 1  ¥36\n米饭 × 2  ¥5\n额外费用 ¥2\n合计 ¥43 · 2 人')
 await page.click('#parse')
 assert.deepEqual(await page.locator('.editrow input').evaluateAll(els=>els.map(el=>el.value)),['蒸鱼','36','米饭','2.5'])
 await page.click('#close')
 console.log('旧版清单换算单价、排除额外费用通过')
 const health=await page.evaluate(async()=>{const r=await fetch('/api/prices');return [r.status,await r.text()]})
 assert.deepEqual(health,[200,'{"code":"ready"}'])
 await page.click('#sample')
 await page.click('#go')
 const summary=await page.innerText('.summary')
 assert.equal(await page.innerText('.summary strong'),'合计 ¥100')
 assert.match(summary,/剩余 ¥0/)
 assert.ok(await page.locator('[data-swap]').count()>=3)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.click('#variants [data-mode="0"]')
 assert.equal(await page.innerText('.summary strong'),'合计 ¥54')
 await page.click('#variants [data-mode="1"]')
 assert.equal(await page.innerText('.summary'),summary)
 await page.click('#save')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dining-v1')).length),1)
 const store='验证'+Array.from({length:9},()=>String.fromCharCode(65+Math.floor(Math.random()*26))).join('')
 async function fill(){
  await page.click('#sharePrice')
  for(const [id,value] of [['cityInput','广州'],['storeInput',store],['portionInput','例份']])await page.fill('#'+id,value)
  await page.click('#shareForm button')
  await page.check('#agree')
 }
 async function submit(expected){
  const [r]=await Promise.all([page.waitForResponse(r=>r.url()===base+'/api/prices'),page.click('#shareForm button')])
  assert.equal(r.status(),expected)
 }
 await fill()
 assert.deepEqual(posts,[])
 console.log('手机布局、示例点菜、本机保存、未同意不提交、数据库连通性通过')
 const denied=await page.evaluate(async()=>(await fetch('/api/prices',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"consent":false}'})).status)
 assert.equal(denied,400)
 if(local){
  await submit(201)
  await page.waitForSelector('#shareForm',{state:'hidden'})
  await fill()
  await submit(409)
  await page.waitForSelector('#feedback:visible')
  console.log('本地写入和同日去重通过')
 }
 await page.route('**/api/prices',route=>route.fulfill({status:503,json:{code:'unavailable'}}))
 await submit(503)
 await page.waitForFunction(()=>document.querySelector('#feedback')?.innerText.includes('正常点菜'))
 await page.click('#close')
 assert.equal(await page.innerText('.summary'),summary)
 console.log('拒绝未授权数据、云端故障保留清单通过')
 await page.unroute('**/api/prices')
 assert.deepEqual(errors,[])
 if(existsSync('../菜单实验') && readdirSync('../菜单实验').some(x=>x.startsWith('03 ')&&x.endsWith('.jpg'))){
 await page.reload()
 const n=posts.length
 const file=readdirSync('../菜单实验').find(x=>x.startsWith('03 ')&&x.endsWith('.jpg'))
 await page.setInputFiles('#photos','../菜单实验/'+file)
 await page.waitForSelector('textarea',{timeout:120000})
 await page.click('#parse')
 await page.waitForSelector('.editrow')
 const count=await page.locator('.editrow').count()
 assert.equal(count,21)
 await page.click('#confirmMenu')
 await page.click('#go')
 const dishes=await page.locator('#result .row strong').allInnerTexts()
 assert.equal(new Set(dishes).size,dishes.length)
 assert.ok(dishes.length>2)
 assert.equal(await page.innerText('.summary strong'),'合计 ¥100')
 console.log('菜单 03 从原图到推荐',dishes.join('、'),await page.innerText('.summary strong'))
 assert.equal(posts.length,n)
 assert.deepEqual(errors,[])
 console.log('菜单 03 识别出 '+count+' 项，期间无 POST 请求，页面无脚本异常')
 }
} finally { await browser.close() }
