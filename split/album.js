async function openAlbum(secret){
 const el=id=>document.getElementById(id), panel=el('memories'),stage=el('scene'), note=el('albumNote')
 const albumKey=await crypto.subtle.importKey('raw',await digest('album:'+secret),'AES-GCM',false,['decrypt'])
 const assets=new Map()
 async function readFile(name){
  if(!assets.has(name))assets.set(name,(async()=>{
   const r=await fetch('album/'+name+'.bin?v=left18')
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
   if(!paint){paint=portrait(stage,art);paint(0);play()}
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
