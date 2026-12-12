const invite=location.hash.slice(1)
const $=id=>document.getElementById(id)
const enc=new TextEncoder(),dec=new TextDecoder()
const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))
let key,topic,cacheKey
async function seal(data){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(data))))
 return btoa(Array.from([...iv,...ct],n=>String.fromCharCode(n)).join(''))
}
async function unseal(data){
 const b=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))))
}
async function start(){
 if(!/^[a-f0-9]{64}$/.test(invite))throw Error()
 key=await crypto.subtle.importKey('raw',await digest('cash:'+invite),'AES-GCM',false,['encrypt','decrypt'])
 const names=await unseal('9EYEqhZ302xHZ+flwPkIyzb2937goD3pYDy4R5DHsA/6NZwnC/5OAbiGXfr6XtlXwP0KjasBCOvjLwshQcaXPUJP4betAA==')
 topic='swires/'+Array.from(await digest('room:'+invite),x=>x.toString(16).padStart(2,'0')).join('')+'/'
 cacheKey=topic+'data'
 await run(names)
openAlbum(invite)
}
start().catch(()=>{$('notice').hidden=false;$('status').textContent='未能開啟帳簿';$('share').disabled=true})
async function run(names){

function calculate(items,weights){
 const net=names.map(()=>({paid:0,share:0,received:0,sent:0})), transfers=[]
 let total=0
 for(const row of items){
 const {payer,cents,units}=row
 if(row.to!=null){net[payer].sent+=cents;net[row.to].received+=cents;continue}
 total+=cents
 net[payer].paid+=cents
 const count=units.reduce((a,i)=>a+weights[i],0)
 let rest=cents
 const order=units.map(i=>{
 const amount=cents*weights[i],part=Math.floor(amount/count)
 net[i].share+=part;rest-=part
 return {i,rem:amount%count}
 }).sort((a,b)=>b.rem-a.rem||a.i-b.i)
 for(let n=0;n<rest;n++)net[order[n].i].share++
 }
 const debt=[],credit=[]
 net.forEach((u,i)=>{u.balance=u.paid-u.share+u.sent-u.received
 if(u.balance)(u.balance>0?credit:debt).push({i,cents:Math.abs(u.balance)})})
 for(const a of [debt,credit])a.sort((x,y)=>y.cents-x.cents)
 for(let d of debt)for(let c of credit){
 const cents=Math.min(d.cents,c.cents)
 if(cents){transfers.push({payer:d.i,to:c.i,cents});d.cents-=cents;c.cents-=cents}
 }
 return {net,total,transfers}
}

const money=n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const modes={unit:[1,1,1,1,1],adult:[2,1,2,2,2],all:[2,1,4,4,3]}
let items=[],mode={id:'mode',rev:0,mode:'unit'},state,editing,transfer=false,ready=false,writing=false,seq=0,toastTimer
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const toast=s=>{$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2600)}
const options=names.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')
$('payer').innerHTML=$('to').innerHTML=options
$('checks').innerHTML=names.map((n,i)=>'<label><input type=checkbox value="'+i+'"><span>'+n+'</span></label>').join('')
const boxes=[...document.querySelectorAll('#checks input')]
const desc=x=>x.to!=null?names[x.payer]+' → '+names[x.to]:x.title
const participants=x=>x.to!=null?'已過數':x.units.length===5?'全場':x.units.map(i=>names[i]).join('、')
const balance=v=>v===0?'已平帳':(v>0?'收返 ':'補交 ')+money(Math.abs(v))
function render(){
 const w=modes[mode.mode];state=calculate(items,w)
 const {net,total,transfers}=state,expenses=items.filter(x=>x.to==null)
 $('total').textContent=money(total);$('mode').value=mode.mode
 let shared=expenses.filter(x=>x.units.length===5).reduce((sum,x)=>sum+x.cents,0)
 $('avg').innerHTML=(shared===total?'':'全場項目 · ')+(mode.mode==='unit'?'每組':mode.mode==='adult'?'每位大人':'每人')+'約 <b>'+money(Math.round(shared/w.reduce((a,b)=>a+b)))+'</b>'
 $('people').innerHTML=net.map((x,i)=>'<tr><td><div class=name><span class=avatar>'+names[i][0]+'</span>'+names[i]+'</div></td><td>'+money(x.paid)+'</td><td>'+money(x.share)+'</td><td class="'+(x.balance<0?'minus':'plus')+'"><b>'+balance(x.balance)+'</b></td></tr>').join('')
 $('note').textContent=(mode.mode==='unit'?'每組算一份。':names.map((n,i)=>n+' '+w[i]+'人').join(' · ')+'。')+' 差額已扣除墊支及已記錄嘅過數。每筆計至仙，餘數按小數餘額分配。'
 $('routes').innerHTML=transfers.map((x,i)=>'<div class="line row"><b>'+desc(x)+'</b><b class=amt>'+money(x.cents)+'</b><button class=light data-pay="'+i+'">記過數</button></div>').join('')||'<div class=empty>'+(items.length?'✓ 全部平帳':'入帳後會列出過數建議')+'</div>'
 $('count').textContent=items.length+' 筆'
 $('list').innerHTML=items.map((x,i)=>'<div class=line><div class=row><b>'+esc(desc(x))+'</b><b class=amt>'+money(x.cents)+'</b></div><div class=row><small>'+(x.to==null?names[x.payer]+' 墊支 · ':'')+participants(x)+'</small><button class=light data-edit="'+i+'">修改</button></div></div>').join('')||'<div class=empty>未有開支<br><small>撳「記低開支」加入第一筆</small></div>'
}
function enable(){for(let id of ['pay','add','mode','save','del','summary','export'])$(id).disabled=!ready||writing}
const book=new Map(),clients=[],online=new Set(),seen=new Set()
let dirty=false,localOnly=false,epoch=0
const snapshots=new Map()
const pathFor=x=>x.id+'-'+x.rev+'-'+x.uid
function updateStatus(){
 $('status').className=online.size&&!dirty?'':'bad'
 $('status').textContent=!online.size?'● 等待連線 · 暫未同步':!ready?'● 正在載入共用帳目…':dirty?'● 正在同步改動…':'● 連線正常 · 加密同步'+(localOnly?' · 裝置未能備份':'')
}
function valid(x){
 let id=i=>Number.isInteger(i)&&i>=0&&i<5
 if(!x||!Number.isSafeInteger(x.rev)||x.rev<1||typeof x.uid!=='string'||!Number.isFinite(x.created))return false
 if(x.id==='mode')return ['unit','adult','all'].includes(x.mode)
 return typeof x.id==='string'&&/^[0-9a-f-]{36}$/.test(x.id)&&(x.remove===true||(id(x.payer)&&Number.isSafeInteger(x.cents)&&x.cents>0&&x.cents<=99999999&&(x.to!=null?id(x.to)&&x.to!==x.payer:typeof x.title==='string'&&x.title.length<=80&&Array.isArray(x.units)&&x.units.length>0&&x.units.every(id)&&x.units.length===new Set(x.units).size)))
}
function merge(rows){
 let changed=false
 for(let x of rows){
  if(!valid(x))continue
  let old=book.get(x.id)
  if(!old||old.rev<x.rev||old.rev===x.rev&&old.uid<x.uid){book.set(x.id,x);changed=true}
 }
 if(changed){
 mode=book.get('mode')||mode
 items=[...book.values()].filter(x=>x.id!=='mode'&&!x.remove).sort((a,b)=>b.created-a.created||a.id.localeCompare(b.id))
 render()
 if($('editor').open)preview()
 }
 return changed
}
async function persist(){
 let n=++epoch,data=await seal([...book.values()])
 if(n===epoch)try{localStorage.setItem(cacheKey,data)}catch{localOnly=true}
 return data
}
async function deliver(c){
 if(!online.has(c))return
 for(let [id,data] of snapshots){
 if(c.sent.get(id)===data)continue
 c.sent.set(id,data)
 c.publish(topic+pathFor(book.get(id)),data,{qos:1,retain:true},err=>{
  if(err){c.sent.delete(id);return}
  if(snapshots.get(id)===data){c.done.set(id,data);if([...snapshots].every(([k,v])=>c.done.get(k)===v)){dirty=false;updateStatus()}}
 })
 }
}
async function sync(data){
 if(writing)return
 const old=book.get(data.id)
 if((old?.rev||0)!==data.rev){$('editor').close();render();toast('呢筆帳啱啱改過，請重新核對。');return}
 writing=true;enable()
 try{
 const x={...data,rev:data.rev+1,uid:crypto.randomUUID(),created:old?.created||Date.now()}
 if(!valid(x))throw Error()
 const encrypted=await seal([x])
 snapshots.set(x.id,encrypted);dirty=true;merge([x]);await persist()
 for(let c of online)deliver(c)
 $('editor').close();updateStatus();toast(online.size?'已記低，正在同步':'暫存本機，請保留頁面等候同步')
 }catch{$('err').textContent='儲存失敗，請再試。'}
 finally{writing=false;enable()}
}
enable()
try{const saved=localStorage.getItem(cacheKey);if(saved)merge(await unseal(saved))}catch{localOnly=true}
render()
function connect(url){
 const c=mqtt.connect(url,{reconnectPeriod:6000,connectTimeout:12000,clean:true,resubscribe:false})
 c.sent=new Map();c.done=new Map();clients.push(c)
 c.on('error',()=>{})
 c.on('close',()=>{online.delete(c);updateStatus()})
 c.on('message',async(path,buf)=>{
  try{
   if(!path.startsWith(topic)||buf.length>4096)return
   const data=buf.toString()
   if(seen.has(data))return
   const rows=await unseal(data)
   if(!Array.isArray(rows)||rows.length!==1||!valid(rows[0])||topic+pathFor(rows[0])!==path)return
   seen.add(data)
   if(merge(rows)){
    await persist()
    if(book.get(rows[0].id)===rows[0])snapshots.set(rows[0].id,data)
   }
  }catch{}
 })
 c.on('connect',()=>c.subscribe(topic+'+',{qos:1},(err,g)=>{
  if(err||!g?.length||g[0].qos===128)return
  online.add(c);updateStatus()
  setTimeout(async()=>{
   if(!online.has(c))return
   ready=true;enable();updateStatus()
   for(const x of book.values()){
    if(!snapshots.has(x.id)){
     const data=await seal([x])
     if(book.get(x.id)===x&&!snapshots.has(x.id))snapshots.set(x.id,data)
    }
   }
   c.sent.clear();deliver(c)
  },2000)
 }))
}
for(const u of ['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'])connect(u)
setTimeout(()=>{if(!ready){ready=book.size>0;enable();updateStatus()}},13000)
function openForm(isTransfer,x={}){
 if(!ready||writing)return
 transfer=isTransfer;editing={...x,id:x.id||crypto.randomUUID(),rev:x.rev||0}
 $('err').textContent='';$('heading').textContent=(x.rev?'修改':'記低')+(transfer?'已過數':'開支')
 $('who').textContent=transfer?'付款組別':'邊組墊支？'
 $('purchase').hidden=$('split').hidden=transfer;$('transfer').hidden=!transfer
 $('payer').value=x.payer??localStorage.getItem('swire-payer')??0;$('to').value=x.to??(+$('payer').value+1)%5
 $('title').value=x.title||'';$('amount').value=x.cents?(x.cents/100).toFixed(2):''
 $('del').hidden=!x.rev;boxes.forEach((b,i)=>b.checked=!x.units||x.units.includes(i));preview();$('editor').showModal()
}
function read(){let raw=$('amount').value.trim();return {id:editing.id,rev:editing.rev,payer:+$('payer').value,cents:/^\d{1,6}(\.\d{1,2})?$/.test(raw)?Math.round(Number(raw)*100):0,...(transfer?{to:+$('to').value}:{title:$('title').value.trim(),units:boxes.filter(b=>b.checked).map(b=>+b.value)})}}
function preview(){if(transfer)return;let x=read();$('portion').textContent=x.cents&&x.units.length?calculate([x],modes[mode.mode]).net.map((a,i)=>a.share?names[i]+' '+money(a.share):'').filter(Boolean).join(' · '):''}
$('form').oninput=preview
$('form').onsubmit=e=>{e.preventDefault();let x=read();let error=!x.cents?'請填有效金額，最多兩位小數':transfer?(x.payer===x.to?'請揀唔同收款組別':''):!x.title?'請填開支內容':!x.units.length?'請揀最少一組':''
 if(error)return $('err').textContent=error
 if(transfer&&!confirm('確認已實際過數？ '+desc(x)+' '+money(x.cents)))return
 if(!transfer)localStorage.setItem('swire-payer',x.payer)
 sync(x)}
$('del').onclick=()=>{if(confirm('確定刪除「'+desc(editing)+'」'+money(editing.cents)+'？全組都會見到改動。'))sync({id:editing.id,rev:editing.rev,remove:true})}
$('add').onclick=()=>openForm(false);$('pay').onclick=()=>openForm(true)
$('routes').onclick=e=>{if(e.target.dataset.pay!=null)openForm(true,state.transfers[e.target.dataset.pay])}
$('list').onclick=e=>{if(e.target.dataset.edit!=null){let x=items[e.target.dataset.edit];openForm(x.to!=null,x)}}
$('mode').onchange=e=>{let value=e.target.value;if(confirm('改為「'+e.target.selectedOptions[0].text+'」？所有人嘅現有開支都會重計。'))sync({...mode,mode:value});else render()}
async function copy(s){try{await navigator.clipboard.writeText(s);toast('已複製，可以貼去 WhatsApp')}catch{prompt('複製以下內容',s)}}
$('share').onclick=()=>{if(ready||!$('switcher').hidden)copy(!$('memories').hidden?'Swire 聖誕派對相簿 🎄\n'+location.origin+location.pathname+'?album=1#'+invite:'Swire 聖誕夾錢簿 🎄 大家揀返自己組別，填低買咗乜同墊咗幾多。\n'+location.origin+location.pathname+'#'+invite);else toast('請先用完整邀請連結開啟')}
$('summary').onclick=()=>copy(['Swire 聖誕夾錢簿 · '+$('mode').selectedOptions[0].text,'總開支 HK'+money(state.total),...state.net.map((x,i)=>names[i]+' 墊支 '+money(x.paid)+' ／應攤 '+money(x.share)+' ／'+balance(x.balance)),'建議過數',...state.transfers.map(x=>desc(x)+' '+money(x.cents)),location.href].join('\n'))
$('export').onclick=()=>{const rows=[['組別','已墊支','應分攤','已轉出','已收款','應收（負數為補交）'],...state.net.map((x,i)=>[names[i],...[x.paid,x.share,x.sent,x.received,x.balance].map(v=>(v/100).toFixed(2))]),['總開支',state.total/100,$('mode').selectedOptions[0].text],[],['付款','項目','港幣','參與組別'],...items.map(x=>[names[x.payer],desc(x).replace(/^[=+@-]/,"'$&"),x.cents/100,participants(x)])];let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}));a.download='Swire-Split.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

}
