function winter(canvas,art){
 const c=canvas.getContext('2d',{alpha:false}), F=Math.PI*2
 let seed=7942
 function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const flakes=Array.from({length:135},()=>[rand()*420,rand(),.8+rand()*2.9,1+Math.floor(rand()*3),rand()*F])
 const dust=Array.from({length:90},(_,i)=>[i%3===0?rand()*375:i%3===1?1365+rand()*320:rand()*1672,rand(),rand()*6,rand()*F,i%3===2?1:0])
 const bulbs=[[277,11],[342,42],[377,35],[428,48],[486,38],[549,37],[586,30],[615,22],[678,20],[689,9],[732,8],[766,20],[823,28],[880,54],[900,30],[960,44],[1055,54],[1084,40],[1138,45],[1187,35],[1242,38],[1296,10]]
 const tree=[[1420,152],[1438,176],[1462,198],[1387,193],[1373,238],[1404,255],[1469,234],[1490,264],[1482,296],[1395,302],[1381,352],[1457,372],[1534,366],[1436,377],[1460,418],[1524,423],[1570,412],[1463,451],[1538,486],[1465,527],[1545,534]]
 const stars=[[1425,104,55],[1424,209,16],[1487,261,14],[1521,425,22],[1463,487,13],[1539,366,12],[367,126,11],[411,158,12],[1145,154,11],[1191,134,14],[808,448,17],[530,477,19],[742,743,15],[939,681,19],[419,856,11],[374,893,10],[900,28,12],[615,23,18],[350,39,14],[1187,37,17],[1297,10,12]]
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=160
 const g=glowCanvas.getContext('2d'),grad=g.createRadialGradient(80,80,0,80,80,80)
 grad.addColorStop(0,'#fffbd7');grad.addColorStop(.1,'#ffdf85cf');grad.addColorStop(.31,'#ffa24172');grad.addColorStop(1,'#ff911300')
 g.fillStyle=grad;g.fillRect(0,0,160,160)
 function glow(x,y,r,a){c.globalAlpha=a;c.drawImage(glowCanvas,x-r,y-r,2*r,2*r)}
 function star(x,y,r,a,angle=0){
  if(a<.005)return
  glow(x,y,r*2,a*.67)
  c.save();c.translate(x,y);c.rotate(angle);c.scale(1,.98);c.fillStyle='#fff3b7';c.globalAlpha=a
  c.beginPath();c.moveTo(0,-r)
  for(let j=0;j<4;j++){c.quadraticCurveTo(r*.04,-r*.035,r,0);c.rotate(Math.PI/2)}
  c.fill();c.restore()
 }
 return t=>{
  const p=t*F
  c.setTransform(canvas.width/1672,0,0,canvas.height/941,0,0)
  c.drawImage(art,0,0,1672,941)
  c.save();c.clip(new Path2D('M586 112H950V233L914 266L868 251L829 216L769 234L761 279L730 303L697 315H590Z'))
  c.fillStyle='#e2f6ff'
  for(const [x,y,r,s,q] of flakes){
   c.globalAlpha=.45+.52*Math.sin(p+q)**2
   c.beginPath();c.arc(559+x+11*Math.sin(p+q)+6*Math.sin(3*p+q),((y+t*s)%1)*235+100,r,0,F);c.fill()
  }
  c.globalCompositeOperation='lighter'
  for(let i=0;i<2;i++){
   const q=((t+i*.5)%1)*4
   if(q>1)continue
   const x=935-327*q,y=110+76*q
   const trail=c.createLinearGradient(x,y,x+80,y-19)
   trail.addColorStop(0,'#fff');trail.addColorStop(1,'#81cdff00');c.strokeStyle=trail;c.lineWidth=2.3;c.globalAlpha=Math.sin(q*Math.PI)
   c.beginPath();c.moveTo(x,y);c.lineTo(x+80,y-19);c.stroke()
   star(x,y,9,Math.sin(q*Math.PI))
  }
  c.restore()
  c.save();c.globalCompositeOperation='lighter'
  for(const [j,chain] of [bulbs,tree].entries()){
   chain.forEach(([x,y],i)=>{
    const pulse=(.5+.5*Math.cos(i*.54-p*(j?3:2)))**4
    glow(x,y,29+pulse*37,.14+pulse*.82)
    glow(x,y,10,.36+.6*pulse)
   })
  }
  for(const [i,[x,y,r]] of stars.entries()){
   let a=(.5+.5*Math.cos(p*(2+i%3)-i*3.817))**7
   star(x,y,(.65+.65*a)*r,a,p*.5+i)
  }
  glow(1425,104,103,.37+.25*Math.cos(p*2))
  for(const [x,h,r,q,bottom] of dust){
   const u=(h+t)%1,a=Math.sin(u*Math.PI)**2*(.54+.31*Math.sin(p*3+q))
   const y=bottom?973-u*180:984-u*914,xx=x+26*Math.sin(p+q)+12*Math.sin(2*p+q)
   glow(xx,y,4+r*2,a);glow(xx,y,2+r*.45,a)
  }
  c.restore()
 }
}
