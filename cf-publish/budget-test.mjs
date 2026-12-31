import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {plan as previous,cost,blocked,dishKey,trial,parse,autoQty} from './public/plan.js'
import {plan} from './public/budget.js'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const withFixtures=existsSync("../识别复测/人工核对.json")
const menus=withFixtures ? JSON.parse(readFileSync('../识别复测/人工核对.json','utf8').replace(/^\uFEFF/,'')).map(s=>parse(s.trim().split(/\s+/).join('\n')).items) : []
if(withFixtures)assert.equal(menus.length,15)
const base={people:2,budget:10000,fees:0,mode:1,tags:[],likes:'',cap:2000}
function check(dishes,cfg=base){
 const {chosen}=plan(dishes,cfg)
 assert.ok(cost(chosen)+cfg.fees<=cfg.budget)
 assert.equal(chosen.length,new Set(chosen.map(dishKey)).size)
 assert.ok(chosen.every(d=>!blocked(d,cfg.tags)&&d.q===autoQty(d,cfg.people)))
 if(cfg.mode===2)assert.ok(cost(chosen.filter(trial))<=cfg.cap)
 return chosen
}
let before=0,after=0,hit=0,tests=0
for(const [i,dishes] of menus.entries()){
 const a=previous(dishes,base).chosen,b=check(dishes)
 before+=cost(a)
 after+=cost(b)
 hit+=cost(b)===base.budget?1:0
 console.log(i+1,dishes.length,a.length,cost(a)/100,b.length,cost(b)/100)
 for(const [people,budget] of [[1,3500],[2,10000],[3,12860],[4,20000],[6,31000],[10,66600]]){
  for(const mode of [1,2]){
   check(dishes,{...base,people,budget,mode,tags:['不吃海鲜','不吃辣'],fees:people*225,cap:Math.round(budget/5)})
   tests++
  }
 }
}
if(withFixtures)console.log('15 份菜单，两人 100 元，平均金额',before/1500,after/1500,'用足预算',hit,'条件测试',tests)
const rows=s=>parse(s.split(' ').join('\n')).items
assert.equal(cost(check(rows('蒸鱼72 豆腐38 炒鸡37 白菜25'))),10000)
assert.equal(cost(check(rows('凉拌黄瓜15 西红柿炒蛋20 番茄炒鸡蛋25 番茄炒蛋（小份）14'))),4000)
assert.equal(cost(check(rows('蒸鱼33.33 招牌蒸鱼（大份）55.55 青菜38.20'),{...base,fees:625})),9375)
assert.equal(cost(check(rows('炒鸡12 拌菜8 牛肉20 虾仁19 皮蛋18 南瓜23'))),10000)
assert.equal(cost(check(rows('炒鸡18 招牌炒鸡（小份）15'),{...base,budget:1000})),0)
assert.equal(cost(check(rows('招牌炒鸡25 牛肉55 拌面20'),{...base,mode:2,cap:0})),7500)
assert.equal(cost(check(rows('凉拌黄瓜10 米饭3 牛肉40'),{...base,people:3})),5900)
console.log('整桌换菜、不同规格去重、小数、费用、缺菜、尝鲜限额和米饭份数通过')
