function reply(status, code) {
  return Response.json({code},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}
function valid(x,low,high) {
  return typeof x==='string' && x.length>=low && x.length<=high &&
    /^[\p{Script=Han}a-zA-Z0-9 .（）()·&/+_-]+$/u.test(x) && !/\d{7}/.test(x)
}
export async function onRequest({request,env}) {
  if(!env.DB)return reply(503,'unavailable')
  if(request.method==='GET') {
    try {
      const check=await env.DB.prepare('SELECT 1 AS ready FROM submit_limits WHERE slot=1').first()
      return check?.ready===1?reply(200,'ready'):reply(503,'unavailable')
    }catch{return reply(503,'unavailable')}
  }
  if(request.method!=='POST')return reply(405,'method')
  const headers=request.headers
  if(headers.get('origin')!==new URL(request.url).origin || headers.get('sec-fetch-site') && headers.get('sec-fetch-site')!=='same-origin')return reply(403,'origin')
  if(headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415,'format')
  if(!headers.has('content-length')||Number(headers.get('content-length'))>2048)return reply(413,'size')
  let input
  try{input=await request.json()}catch{return reply(400,'invalid')}
  if(!input||input.consent!==true||Object.keys(input).some(k=>!['city','restaurant','dish','portion','price','reorder','consent'].includes(k)))return reply(400,'invalid')
  const {price,reorder}=input
  const [city,restaurant,dish,portion]=['city','restaurant','dish','portion'].map(k=>typeof input[k]==='string'?input[k].normalize('NFKC').trim().replace(/\s+/g,' '):'')
  if(!valid(city,1,24)||!valid(restaurant,2,50)||!valid(dish,2,48)||!valid(portion,1,20)||
     !Number.isSafeInteger(price)||price<1||price>9999999||![null,1,0].includes(reorder))return reply(400,'invalid')
  try{
    const result=await env.DB.prepare('INSERT INTO price_samples(city,restaurant,dish,portion,price_fen,reorder) VALUES (?,?,?,?,?,?) ON CONFLICT(city,dish,portion,restaurant,day) DO NOTHING')
      .bind(city,restaurant,dish,portion,price,reorder).run()
    return result.meta.changes?reply(201,'saved'):reply(409,'duplicate')
  }catch{return reply(503,'unavailable')}
}
