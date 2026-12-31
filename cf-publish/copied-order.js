// 识别新旧版“复制清单”的固定格式，按行小计还原单价。其他菜单仍沿用原解析器。
import {cents,classify,parse} from './plan.js'
export function parseInput(raw,fromPhoto){
 const lines=raw.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 if(fromPhoto||!/^合计\s+¥[\d.]+\s+·\s+\d+\s+人$/.test(lines.at(-1))||!lines.some(s=>s.includes(' × ')))return parse(raw)
 const items=[],bad=[]
 for(const line of lines.slice(0,-1)){
  if(/^额外费用\s+¥[\d.]+$/.test(line))continue
  const m=line.match(/^(.+?)\s+×\s+([1-9]\d*)\s+¥(\d+(?:\.\d{1,2})?)$/)
  if(!m){bad.push(line);continue}
  const n=m[1].trim(),p=cents(m[3])/Number(m[2])
  if(!n||!Number.isSafeInteger(p)||p<=0||p>9999999){bad.push(line);continue}
  items.push({n,p,k:classify(n),q:1})
 }
 return {items,bad}
}
