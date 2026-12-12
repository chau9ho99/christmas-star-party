async function enablePictures(secret,assets,all,view){
 const $=id=>document.getElementById(id),select=$('choosePics'),btn=$('addPics'),info=$('pictureStatus')
 const album=await crypto.subtle.importKey('raw',await digest('uploads:'+secret),'AES-GCM',false,['encrypt','decrypt'])
 const hex=arr=>Array.from(new Uint8Array(arr),v=>v.toString(16).padStart(2,'0')).join('')
 const prefix='swpic/'+hex(await digest('photos:'+secret))+'/'
 const active=new Set(),parts=new Map(),seen=new Set(),complete=new Set()
 let busy=false
 function status(){
 btn.disabled=busy||!active.size
 $('photoCount').textContent=complete.size+' 張 · '+(active.size?'加密同步':'等候連線')
 }
 const db=await new Promise(resolve=>{
  try{const r=indexedDB.open('swire-photo-cache',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('pics')
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null)}catch{resolve(null)}
 })
 async function receive(topic,payload,backup=true){
  if(!topic.startsWith(prefix)||payload.length>55000||seen.has(topic))return
  const m=/^([a-f0-9]{32})\/(\d+)\/(\d+)$/.exec(topic.slice(prefix.length));if(!m)return
  const [,id,nn,ii]=m,n=+nn,i=+ii
  if(n<1||n>32||i>=n||complete.has(id))return
  try{
   const b=new Uint8Array(payload)
   const chunk=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:enc.encode(topic)},album,b.slice(12))
   if(seen.has(topic))return
   seen.add(topic)
   if(backup&&db)try{db.transaction('pics','readwrite').objectStore('pics').put(b,topic)}catch{}
   if(!parts.has(id))parts.set(id,new Array(n).fill(null))
   const list=parts.get(id);list[i]=chunk
   if(list.length!==n||list.some(v=>!v))return
   const f=new File(list,'Swire-'+id.slice(0,8)+'.jpg',{type:'image/jpeg'})
   const url=URL.createObjectURL(f),pic=new Image
   pic.src=url;await pic.decode()
   complete.add(id);parts.delete(id)
   assets.set(id,Promise.resolve({url,f}));all.push(id)
   const tile=document.createElement('button')
   pic.alt='派對相片 '+complete.size;tile.append(pic);tile.onclick=()=>view(all.indexOf(id))
   $('photos').append(tile);status()
  }catch{}
 }
 if(db){
  const r=db.transaction('pics').objectStore('pics').openCursor(IDBKeyRange.bound(prefix,prefix+'~'))
  r.onsuccess=()=>{const cursor=r.result;if(cursor){receive(cursor.key,cursor.value,false);cursor.continue()}}
 }
 for(const url of ['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt']){
  const c=mqtt.connect(url,{reconnectPeriod:9000,connectTimeout:14000,resubscribe:false})
  c.on('connect',()=>c.subscribe(prefix+'#',{qos:1},(err,g)=>{if(!err&&g?.length&&g[0].qos!==128){active.add(c);setTimeout(status,1800)}}))
  c.on('error',()=>{});c.on('close',()=>{active.delete(c);status()})
  c.on('message',(t,b)=>receive(t,b))
 }
 function deliver(c,packets){
  return Promise.all(packets.map(([path,bytes])=>new Promise((ok,no)=>{
   const timeout=setTimeout(()=>no(Error()),20000)
   c.publish(path,bytes,{retain:true,qos:1},err=>{clearTimeout(timeout);err?no(err):ok()})
  })))
 }
 async function upload(file){
  const src=URL.createObjectURL(file),pic=new Image
  pic.src=src
  try{await pic.decode()}finally{URL.revokeObjectURL(src)}
  const canvas=document.createElement('canvas')
  let ratio=Math.min(1,1600/Math.max(pic.width,pic.height))
  canvas.width=Math.round(pic.width*ratio);canvas.height=Math.round(pic.height*ratio)
  canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height)
  let raw=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.88))
  if(raw.size>1400000)raw=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.72))
  const bytes=new Uint8Array(await raw.arrayBuffer())
  const id=hex(await crypto.subtle.digest('SHA-256',await new Blob([secret,bytes]).arrayBuffer())).slice(0,32)
  const count=Math.ceil(bytes.length/48000),packets=[]
  if(count>32||!active.size)throw Error()
  for(let i=0;i<count;i++){
   let path=prefix+id+'/'+count+'/'+i,iv=crypto.getRandomValues(new Uint8Array(12))
   const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(path)},album,bytes.slice(i*48000,(i+1)*48000))
   const payload=new Uint8Array(12+encrypted.byteLength);payload.set(iv);payload.set(new Uint8Array(encrypted),12)
   packets.push([path,payload])
  }
  const results=await Promise.allSettled([...active].map(c=>deliver(c,packets)))
  if(!results.some(x=>x.status==='fulfilled'))throw Error()
  for(const [p,d] of packets)await receive(p,d)
 }
 btn.onclick=()=>select.click()
 select.onchange=async()=>{
  const files=[...select.files];select.value=''
  if(!files.length||busy||!confirm('加入 '+files.length+' 張相？相片會壓縮及加密，經公共同步服務分享。持有連結嘅人可以睇同儲存。請確認已取得相中人士同小朋友監護人同意。'))return
  busy=true;status();let failed=0
  for(const [i,file] of files.entries()){
   info.textContent='加入相片中 '+(i+1)+' / '+files.length+'　請保持畫面開啟'
   try{await upload(file)}catch{failed++}
  }
  await new Promise(r=>setTimeout(r,2400));busy=false;status();info.textContent=failed?'有 '+failed+' 張未確認同步，請檢查網絡或轉用 JPEG，再選相。':'已同步，重複相片只顯示一次。'
 }
 status()
}
