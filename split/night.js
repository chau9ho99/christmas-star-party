function winter(canvas,art){
 const c=canvas.getContext('2d',{alpha:false}),F=Math.PI*2
 let seed=721
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const snow=Array.from({length:190},()=>[random()*780,random(),.7+random()*2.6,1+Math.floor(random()*3),random()*F])
 const lamps=[[417,22],[455,39],[492,35],[531,12],[600,35],[653,36],[712,27],[748,10],[816,14],[871,33],[927,47],[974,30],[1015,28],[1153,12],[1394,37],[1468,29],[123,128],[164,151],[212,174],[228,216],[68,275],[163,287],[190,326],[82,293],[56,316],[37,348],[183,991],[380,997],[1504,338]]
 const glints=[[166,58,42],[410,843,13],[850,781,12],[329,478,18],[716,453,22],[1223,123,11],[1489,326,22],[238,862,18],[632,795,16],[1411,964,26],[846,65,16],[1369,100,14]]
 function glow(x,y,r,k){
 c.save();c.globalCompositeOperation='lighter'
 c.globalAlpha=k
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff5b6');g.addColorStop(.2,'#ff9d32a0');g.addColorStop(1,'#ed701000')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
 }
 function star(x,y,r,a){glow(x,y,r*1.5,a*.65);c.save();c.translate(x,y);c.rotate(.22*a);c.globalAlpha=a;c.fillStyle='#ffffec';c.beginPath();c.moveTo(0,-r);for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,r*.77,0);c.rotate(Math.PI/2)}c.fill();c.restore()}
 function sleigh(t){
 const x=300+880*t,y=114-61*Math.sin(t*3.14)+9*Math.sin(t*F*2)
 for(let j=0;j<50;j++){
 let p=t-j/440
 let sx=300+880*p,sy=114-61*Math.sin(p*3.14)+9*Math.sin(p*F*2)+Math.sin(j*71)*j*.22
 star(sx,sy,1.2+(j%5)*.5,(1-j/50)*.95)}
 c.save();c.translate(x,y);c.rotate(-.18*Math.cos(t*3.14));c.lineJoin='round';c.lineCap='round'
 c.lineWidth=2;c.strokeStyle='#ffe4a3';c.fillStyle='#f14a2f'
 const path=(d,f=false)=>{let p=new Path2D(d);if(f)c.fill(p);c.stroke(p)}
 path('M-21 -11 Q-16 0 -4 -3 L13 -5 L18 -11 Q24 -13 21 -7 L12 4 H-12 Q-20 3 -21 -11Z',true)
 path('M-18 9H15 Q25 9 26 3 M-9 4V9 M10 4V9 M20 -6Q34 3 49 -10')
 c.fillStyle='#fff2ca';path('M-5 -4L-4 -16L1 -24L6 -15L6 -5Z',true)
 c.translate(51,-9+3*Math.sin(12*F*t));c.lineWidth=3
 path('M-11 0L5 0L11 -11L16 -12M10 -10L7 -18M8 -15L4 -16M-10 0L-15 -3')
 for(let i of [-1,1]){let k=Math.sin(t*F*12)*i;path('M-7 0l'+(-6+k*5)+' 7M4 0l'+(6+k*5)+' 6')}
 glow(18,-12,8,.8);c.restore()
 }
 return t=>{
 c.setTransform(canvas.width/1536,0,0,canvas.height/1024,0,0)
 c.drawImage(art,0,0,1536,1024)
 c.save();c.clip(new Path2D('M391 0H591V285L391 257ZM615 0H875V193L795 198L750 140H684L647 205H615ZM902 0H1083V174H902Z'))
 c.fillStyle='white'
 for(const [x,y,r,s,q] of snow){c.globalAlpha=.52+.4*Math.sin(q+t*F)**2;c.beginPath();c.arc(352+x+24*Math.sin(q+t*F),((y+t*s)%1)*340-12,r,0,F);c.fill()}
 c.globalAlpha=1;sleigh(t);c.restore()
 lamps.forEach(([x,y],i)=>glow(x,y,35+i%5*5,.09+.72*(.5+.5*Math.cos(i*.65-t*F*4))**3))
 glints.forEach(([x,y,r],i)=>{const a=(.5+.5*Math.cos(i*2.4-t*F*(2+i%3)))**6;star(x,y,r*(.5+a),a)})
 glow(1507,334,105,.22+.11*Math.sin(t*F*9)+.07*Math.cos(t*F*17))
 for(let i=0;i<34;i++){const p=(i*.618+t)%1;let x=(i*79)%1580+15*Math.sin(t*F+i),y=1020-p*200;glow(x,y,5+i%8,.56*Math.sin(p*Math.PI)**2)}
 }
}
