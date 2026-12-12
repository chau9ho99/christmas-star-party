// Coordinates measured on the 1280 × 720 Christmas illustration.
function portrait(canvas,art){
 const c=canvas.getContext('2d'),tau=2*Math.PI
 const lights=[[20,67],[61,48],[92,51],[149,16],[204,26],[310,44],[346,37],[400,23],[466,36],[514,31],[594,22],[641,45],[702,19],[767,46],[813,50],[869,43],[943,16],[1024,53],[1063,35],[1112,41],[1167,43],[1228,25],[1266,48],[241,95],[311,145],[192,175],[262,196],[337,204],[209,241],[273,233],[291,259],[175,311],[244,331],[199,362],[1119,158],[1168,194],[1180,155],[1048,246]]
 return t=>{
  c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0)
  c.drawImage(art,0,0,1280,720)
  c.save();c.globalCompositeOperation='lighter'
  function light(x,y,r,a){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'#fffadc');g.addColorStop(.22,'#ffbd4888');g.addColorStop(1,'#ff9a1900')
   c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  lights.forEach(([x,y],i)=>light(x,y,i===36?55:23,.12+.62*(.5+.5*Math.cos(t*tau*3-i*.77))**4))
  const pulse=.5+.5*Math.cos(t*tau*2)
  light(259,40,65,.22+pulse*.56)
  c.save();c.translate(259,40);c.rotate(t*tau);c.globalAlpha=pulse*.8;c.fillStyle='#fff6ba'
  for(let j=0;j<4;j++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(-3,0);c.lineTo(0,32);c.lineTo(3,0);c.fill()}
  c.restore()
  for(let i=0;i<50;i++){
   const u=(t+i*.618)%1
   light((i%2?1060:0)+i*83%205+12*Math.sin(u*tau),730-u*740,3+i%6,.6*Math.sin(u*Math.PI)**2)
  }
  c.clip(new Path2D('M420 106H698V180H675V222H640L617 175H581L566 227H526L515 255H466V235H426Z'))
  c.fillStyle='white'
  for(let i=0;i<75;i++){
   c.globalAlpha=.3+.55*Math.sin(i+t*tau)**2
   c.beginPath();c.arc(420+i*61%279+5*Math.sin(t*tau+i),102+((i*.618+t*(1+i%2))%1)*160,1+i%3*.42,0,tau);c.fill()
  }
  c.restore()
 }
}
