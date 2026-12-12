import http from 'node:http'
import {readFileSync} from 'node:fs'
import {timingSafeEqual} from 'node:crypto'
const key=process.env.API_KEY_72AGI?.trim(),code=process.env.PARTY_CODE?.trim()
const issues=[]
if(!key)issues.push('API_KEY_72AGI 未填寫')
if(!/^[A-Za-z0-9_-]{8,100}$/.test(code||''))issues.push('PARTY_CODE 需用 8 至 100 個英文字母、數字、底線或連字號')
if(issues.length)console.warn('AI disabled:',issues.join('; '))
const files={'/':readFileSync(new URL('./photo/index.html',import.meta.url)),'/sample.jpg':readFileSync(new URL('./photo/sample.jpg',import.meta.url))}
const jobs=new Map(),recent=[]
function valid(value){let a=Buffer.from(value||''),b=Buffer.from(code);return a.length===b.length&&timingSafeEqual(a,b)}
http.createServer(async(q,r)=>{
function reply(status,data,type='application/json'){r.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; connect-src 'self' data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});r.end(data)}
let path=q.url.split('?')[0]
try{
const read=q.method==='GET'||q.method==='HEAD'
if(read&&path==='/healthz')return reply(200,JSON.stringify({status:'ok',issues}))
if(read&&Object.hasOwn(files,path))return reply(200,files[path],path==='/'?'text/html; charset=utf-8':'image/jpeg')
if(issues.length)return reply(503,'{}')
if(!valid(q.headers['x-party']))return reply(401,'{}')
if(path==='/api/access')return reply(200,'{}')
let now=Date.now()
for(let [id,j] of jobs)if(now-j.time>36000000)jobs.delete(id)
const remote=(path,options={})=>fetch('https://72agi.com'+path,{...options,redirect:'error',signal:AbortSignal.timeout(35000)})
if(path==='/api/generate'&&q.method==='POST'){
while(recent.length&&recent[0]<now-3600000)recent.shift()
if(recent.length>=40)return reply(429,'{}')
recent.push(now)
let size=0,chunks=[]
for await(let part of q){size+=part.length;if(size>8300000)return reply(413,'{}');chunks.push(part)}
let f=await new Response(Buffer.concat(chunks),{headers:{'content-type':q.headers['content-type']}}).formData()
let photo=f.get('refs'),prompt=f.get('prompt')
if(!photo||photo.type!=='image/jpeg'||typeof prompt!=='string'||!prompt||prompt.length>1200)return reply(400,'{}')
let form=new FormData()
for(let [k,v] of Object.entries({model:'nano-banana-3',size:'3:4',resolution:'2K',prompt}))form.append(k,v)
form.append('refs',photo,'photo.jpg')
let res=await remote(path,{method:'POST',headers:{Authorization:'Bearer '+key},body:form})
if(!res.ok)return reply(res.status===401?403:res.status,'{}')
let {id}=await res.json()
if(!/^[\w-]{1,120}$/.test(id||''))return reply(502,'{}')
jobs.set(id,{time:now});return reply(202,JSON.stringify({id}))
}
let id=path.split('/').pop(),job=jobs.get(id)
if(!job||q.method!=='GET')return reply(404,'{}')
if(path==='/api/task/'+id){
let res=await remote(path)
if(!res.ok)return reply(res.status,'{}')
let {status,url}=await res.json()
if(status==='succeeded'){
let u=new URL(url,'https://72agi.com')
if(u.origin!=='https://72agi.com'||!/^\/outputs\/[\w.-]+$/.test(u.pathname))return reply(502,'{}')
job.path=u.pathname+u.search
}
return reply(200,JSON.stringify({status,url:job.path?'/outputs/'+id:undefined}))
}
if(path==='/outputs/'+id&&job.path){
let res=await remote(job.path),type=res.headers.get('content-type')||''
if(!res.ok||!/^image\/(png|jpeg|webp)/.test(type))return reply(502,'{}')
return reply(200,Buffer.from(await res.arrayBuffer()),type)
}
reply(404,'{}')
}catch{reply(502,'{}')}
}).listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Yuki Snap ready on port',process.env.PORT||3000))
