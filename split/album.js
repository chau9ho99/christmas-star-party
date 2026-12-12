async function openAlbum(secret){
 const el=id=>document.getElementById(id), panel=el('memories'),stage=el('scene'), note=el('albumNote')
 const albumKey=await crypto.subtle.importKey('raw',await digest('album:'+secret),'AES-GCM',false,['decrypt'])
 const assets=new Map()
 async function readFile(name){
  if(!assets.has(name))assets.set(name,(async()=>{
   const r=await fetch('album/'+name+'.bin?v=party16')
   if(!r.ok)throw Error()
   const file=new Uint8Array(await r.arrayBuffer())
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:file.slice(0,12)},albumKey,file.slice(12))
   const type=name==='film'?'video/mp4':'image/jpeg'
   const f=new File([raw],'Swire-Christmas-'+name+(name==='film'?'.mp4':'.jpg'),{type})
   return {f,url:URL.createObjectURL(f)}
  })().catch(e=>{assets.delete(name);throw e}))
  return assets.get(name)
 }
 const groups=[]
 const all=['cover',...groups.flatMap(g=>g.files)]
 let visible=true,index=0,paint,loading=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,frame,ms=0,t0
 function animate(t){
  if(paused||!visible||document.hidden||!paint)return
  if(!t0)t0=t
  if(t-t0>=1000/26){ms+=t-t0;t0=t;paint(ms%10000/10000)}
  frame=requestAnimationFrame(animate)
 }
 function play(){
  cancelAnimationFrame(frame);t0=0
  el('pauseArt').textContent=paused?'▶':'Ⅱ'
  el('pauseArt').ariaLabel=paused?'播放動畫':'暫停動畫'
  frame=requestAnimationFrame(animate)
 }
 el('pauseArt').onclick=()=>{paused=!paused;play()}
 document.addEventListener('visibilitychange',play)
 async function init(){
  if(loading||paint)return
  loading=true;note.textContent='正在開啟加密相簿…'
  try{
   const art=new Image;art.src=(await readFile('cover')).url;await art.decode()
   if(!paint){paint=winter(stage,art);paint(0);play()}
   note.textContent=groups.length?'共 '+(all.length-1)+' 張相片　·　撳相放大':''

   for(const group of groups){
    const title=document.createElement('h2');title.textContent=group.label;el('photos').append(title)
    for(const name of group.files){
     const btn=document.createElement('button'),pic=new Image
     pic.alt=group.label+' '+all.indexOf(name);btn.append(pic);el('photos').append(btn)
     btn.onclick=()=>view(all.indexOf(name))
     readFile(name).then(r=>pic.src=r.url).catch(()=>pic.alt='載入失敗，撳此再試')
    }
   }
  }catch{note.textContent='未能載入，請檢查連線後再撳「派對相簿」。'}finally{loading=false}
 }
 function show(yes){
  panel.hidden=!yes;document.querySelector('main').hidden=yes
  el('bills').setAttribute('aria-pressed',!yes);el('pics').setAttribute('aria-pressed',yes)
  el('share').textContent=yes?'↗ 分享相簿':'↗ 分享夾錢簿'
  init();if(yes){if(!el("saveFilm").hidden)readFile('film').catch(()=>{});if(!panel.dataset.started){
  panel.dataset.started='1'
  enablePictures(secret,assets,all,view).catch(()=>el('pictureStatus').textContent='連線失敗，請重新載入。')
 }}
  play()
 }
 el('welcome').hidden=false
 syncCover(secret,(img,asset)=>{assets.set("cover",Promise.resolve(asset));paint=portrait(stage,img);paint(0);play();el("saveFilm").hidden=true})
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe(stage)
 el('switcher').hidden=false;el('bills').onclick=()=>show(false);el('pics').onclick=()=>show(true)
 show(new URLSearchParams(location.search).get('album')==='1')
 async function save(name,btn){
  const before=btn.textContent
  try{
   btn.disabled=true;btn.textContent='準備中…'
   const {url,f}=await readFile(name)
   if(navigator.canShare?.({files:[f]})&&navigator.userActivation?.isActive){
    try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}
   }
   const a=document.createElement('a');a.href=url;a.download=f.name;a.target='_blank';a.click()
  }catch{note.textContent='未能儲存，請再試。'}finally{btn.textContent=before;btn.disabled=false}
 }
 async function view(i){
  i=(i+all.length)%all.length;index=i
  try{
   const asset=await readFile(all[i]);if(index!==i)return
   el('full').src=asset.url;el('position').textContent=i?i+' / '+(all.length-1):'AI 聖誕封面'
   el('backPhoto').hidden=el('nextPhoto').hidden=all.length<2
   if(!el('viewer').open)el('viewer').showModal()
  }catch{note.textContent='未能開啟相片，請再試。'}
 }
 el('saveFilm').onclick=e=>save('film',e.currentTarget)
 el('savePhoto').onclick=e=>save(all[index],e.currentTarget)
 el('exitPhoto').onclick=()=>el('viewer').close()
 el('bigArt').onclick=stage.onclick=()=>view(0)
 el('nextPhoto').onclick=()=>view(index+1);el('backPhoto').onclick=()=>view(index-1)
 el('viewer').onkeydown=e=>{if(e.key==='ArrowRight')view(index+1);if(e.key==='ArrowLeft')view(index-1)}
 let x;el('full').ontouchstart=e=>x=e.touches.length===1?e.touches[0].clientX:null
 el('full').ontouchend=e=>{if(x!=null&&Math.abs(e.changedTouches[0].clientX-x)>60)view(index+(x>e.changedTouches[0].clientX?1:-1))}
}
async function syncCover(secret,apply){
 const panel=$('pickCover'),pick=$('chooseCover'),input=$('coverFile'),msg=$('coverStatus')
 panel.hidden=new URLSearchParams(location.search).get('cover')!=='1'
 const key=await crypto.subtle.importKey('raw',await digest('portrait:'+secret),'AES-GCM',false,['encrypt','decrypt'])
 const topic='swcover/'+Array.from(await digest('cover:'+secret),x=>x.toString(16).padStart(2,'0')).join('')
 const peers=new Set()
 let latest=0,busy=false
 async function receive(bytes){
  try{
   const b=new Uint8Array(bytes)
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))
   const stamp=new DataView(raw).getFloat64(0)
   if(!(stamp>latest))return
   const f=new File([raw.slice(8)],'Swire-Christmas.jpg',{type:'image/jpeg'})
   const url=URL.createObjectURL(f),img=new Image()
   img.src=url;await img.decode()
   if(stamp<=latest){URL.revokeObjectURL(url);return}
   latest=stamp;apply(img,{url,f})
   msg.textContent='已套用封面，向下捲就睇到動畫。'
   try{localStorage.setItem(topic,btoa(Array.from(b,v=>String.fromCharCode(v)).join('')))}catch{}
  }catch{}
 }
 try{if(localStorage[topic])receive(Uint8Array.from(atob(localStorage[topic]),x=>x.charCodeAt(0)))}catch{}
 function status(){
  pick.disabled=busy||!peers.size
  if(!busy&&!latest)msg.textContent=peers.size?'':'等候連線，請保持畫面開啟…'
 }
 for(const url of ['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt']){
  const client=mqtt.connect(url,{reconnectPeriod:9000,connectTimeout:14000})
  client.on('connect',()=>client.subscribe(topic,{qos:1},(err,g)=>{if(!err&&g?.[0]?.qos<128){peers.add(client);status()}}))
  client.on('message',(path,b)=>{if(path===topic)receive(b)})
  client.on('error',()=>{});client.on('close',()=>{peers.delete(client);status()})
 }
 pick.onclick=()=>input.click()
 input.onchange=async()=>{
  const file=input.files[0];input.value=''
  if(!file||busy)return
  busy=true;status()
  try{
   const img=new Image();img.src=URL.createObjectURL(file)
   try{await img.decode()}finally{URL.revokeObjectURL(img.src)}
   if(Math.abs(img.width/img.height-16/9)>.025){msg.textContent='請揀返 16:9 橫向插畫。';return}
   if(!confirm('用呢張圖做大家嘅首頁封面？持有完整連結嘅朋友都可以睇到同儲存。'))return
   msg.textContent='加密同步中…'
   const canvas=document.createElement('canvas')
   canvas.width=Math.min(1600,img.width);canvas.height=Math.round(canvas.width*img.height/img.width)
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   let blob=file
   if(file.type!=='image/jpeg'||file.size>240000)
    for(const quality of [.94,.89,.82,.74,.64,.52,.4]){
     blob=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',quality))
     if(blob.size<=240000)break
    }
   const stamp=new ArrayBuffer(8);new DataView(stamp).setFloat64(0,Date.now())
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,await new Blob([stamp,blob]).arrayBuffer())
   const bytes=new Uint8Array(12+cipher.byteLength);bytes.set(iv);bytes.set(new Uint8Array(cipher),12)
   await Promise.any([...peers].map(client=>new Promise((ok,no)=>{
    const timer=setTimeout(no,20000)
    client.publish(topic,bytes,{retain:true,qos:1},(err,ack)=>{clearTimeout(timer);err||ack?.reasonCode>=128?no():ok()})
   })))
   await receive(bytes)
   msg.textContent='已同步新封面，朋友用原本條連結就睇到。'
  }catch{msg.textContent='未能確認同步，請檢查網絡同圖檔後再試。'}finally{busy=false;pick.disabled=!peers.size}
 }
}
