'use strict'
const T=THREE,$=s=>document.querySelector(s),canvas=$('canvas'),scene=new T.Scene()
const camera=new T.OrthographicCamera(-1,1,1,-1,1,3500)
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
const crowd=buildInfected(T,scene,hordeData),V=T.Vector3,pi=Math.PI
const mats=new Map(),unit=castForm(T,.16),cylinder=new T.CylinderGeometry(1,1,1,36),staticBlocks=[]
function mesh(parent,geo,x,y,z,w,h,d,color,lit=false){
 const key=color+'-'+lit
 if(!mats.has(key))mats.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:30}))
 const o=new T.Mesh(geo,mats.get(key))
 o.scale.set(w,h,d);o.position.set(x,y,z)
 if(geo===unit&&parent===scene)staticBlocks.push(o)
 else parent.add(o)
 return o
}
const box=(...a)=>mesh(scene,unit,...a)
const road=new T.TextureLoader().load(streetImage)
road.wrapS=road.wrapT=T.RepeatWrapping;road.repeat.set(3.2,3.2);road.colorSpace=T.SRGBColorSpace
const floor=new T.Mesh(new T.PlaneGeometry(2400,2400),new T.MeshPhongMaterial({map:road,color:0x8397b3,specular:0x476685}))
floor.rotation.x=-pi/2;scene.add(floor)
scene.add(new T.HemisphereLight(0xc0e4ff,0xd3aaa4,1.52))
const sun=new T.DirectionalLight(0xffedbe,2)
sun.position.set(-340,760,-300);scene.add(sun)
for(const [x,z,c] of [[-425,-210,0xff481b],[455,210,0x24f7be],[0,0,0x2868bf]]){
 const l=new T.PointLight(c,30000,310,1.55)
 l.position.set(x,51,z);scene.add(l)
}
const dark=0x172231,edge=0x576a7f,amber=0xffb440
function block(x,z,w,d,h,i){
 box(x,2,z,w+14,4,d+14,0x3e4d60)
 box(x,h/2,z,w,h,d,0x243447)
 box(x,h,z,w+2,4,d+2,edge)
 box(x,h+2,z,w-8,2,d-8,0x304355)
 for(let j=0;j<4;j++){
  box(x-w*.5+12+j*11,h+6,z-d*.5+13,8,7,13,0x637286)
  box(x-w*.5+12+j*11,h+10,z-d*.5+13,5,1,8,dark)
 }
 for(let j=0;j<Math.floor(w/17);j++){
  const a=x-w/2+10+j*17
  box(a,h*.53,z+d/2,10,7,2,(j+i)%3?0x152636:0xffc674,true)
 }
 box(x+w/2-14,h+4,z,6,2,d*.75,dark)
 box(x+w/2-14,h+5,z+10,3,2,20,i%2?0x89d7fe:amber,true)
}
pads.forEach(([x,z],i)=>block(x,z,135,105,24,i))
for(const x of [-235,-17,217])for(const z of [-105,105])block(x,z,58,87,16,x)
for(let i=-5;i<=5;i++)for(const s of [-1,1])block(i*139,371*s,123,170,28+(i+6)%3*8,i)
for(const s of [-1,1])for(let i=-3;i<=3;i++)if(i!==2*s&&i!==s)block(s*580,102*i,134,85,32,i)
for(let i=1;i<route.length;i++){
 const [x,z]=route[i-1],[u,v]=route[i],a=Math.atan2(v-z,u-x)
 const len=ends[i]-ends[i-1]
 for(const side of [-1,1])box((x+u)/2-Math.sin(a)*side*41,.4,(z+v)/2+Math.cos(a)*side*41,len,1,2,0x748298).rotation.y=-a
 for(let j=37;j<len-23;j+=49){
  const px=x+j*Math.cos(a),pz=z+j*Math.sin(a)
  if(j%147===37)for(const d of [-1,1])box(px-d*5*Math.sin(a),1,pz+d*5*Math.cos(a),16,1,3,0xecc379,true).rotation.y=-a+d*.68
  else box(px,.7,pz,19,1,2,0x96a6a8).rotation.y=-a
 }
}
for(const s of [-1,1]){
 const x=460*s,z=210*s
 for(const r of [-1,1]){
  box(x,13,z+r*39,24,26,13,dark)
  box(x,27,z+r*39,23,3,12,s===1?0x4effc5:0xff5842,true)
 }
 for(let i=0;i<7;i++)box(x-30*s,.8,z-30+10*i,21,1,5,0xaab8c5)
}
for(const mat of mats.values()){
 const parts=staticBlocks.filter(o=>o.material===mat)
 if(!parts.length)continue
 const inst=new T.InstancedMesh(unit,mat,parts.length)
 parts.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix)})
 scene.add(inst)
}
let g=defenseGame(),selected=1,speed=1,last=0,vertical=false
const ring=new T.Mesh(new T.RingGeometry(.992,1,96),new T.MeshBasicMaterial({color:0x7affdd,transparent:true,opacity:.93,depthWrite:false,depthTest:false}))
ring.rotation.x=-pi/2;ring.renderOrder=8;scene.add(ring)
const icons=[],guns=[]
for(const [i,[x,z]] of pads.entries()){
 const b=document.createElement('button');b.className='pad';b.onclick=()=>{selected=i;sync()}
 b.ariaLabel='Крыша '+(i+1);$('#marks').append(b);icons.push(b)
 mesh(scene,cylinder,x,29,z,32,5,32,dark)
 mesh(scene,cylinder,x,32,z,28,2,28,0x65768a)
 const pivot=new T.Group();scene.add(pivot);pivot.position.set(x,34,z)
 mesh(pivot,cylinder,0,5,0,20,10,20,dark)
 mesh(pivot,cylinder,0,11,0,16,6,16,0x8797a0)
 mesh(pivot,unit,-2,18,0,33,16,22,0x384556)
 mesh(pivot,unit,-4,27,0,22,3,17,0xe79133)
 mesh(pivot,unit,25,20,0,39,7,7,0x18202d)
 mesh(pivot,unit,42,20,0,8,9,9,0x889aab)
 const trim=[-1,1].map(s=>mesh(pivot,unit,1,19,s*13,23,16,6,0xffb33e))
 const line=mesh(new T.Group(),unit,0,0,0,1,1,1,0xffda73,true)
 scene.add(line)
 const flash=mesh(pivot,new T.SphereGeometry(1,16,10),49,20,0,10,6,5,0xffee9e,true)
 guns.push({pivot,trim,line,flash})
}
const overlay=document.createElement('canvas'),ctx=overlay.getContext('2d')
overlay.style.cssText='position:absolute;inset:0;pointer-events:none'
canvas.after(overlay)
const project=(x,y,z)=>{
 const v=new V(x,y,z).project(camera)
 return [(v.x+1)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2]
}
function anchor(b,x,y,z){
 const [left,top]=project(x,y,z);b.style.left=left+'px';b.style.top=top+'px'
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h
 vertical=aspect<1
 const width=Math.max(vertical?605:1090,aspect*(vertical?1060:594)),height=width/aspect
 Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2})
 camera.position.set(vertical?-435:0,1130,vertical?0:435);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 renderer.setSize(w,h,false);overlay.width=w*2;overlay.height=h*2;ctx.scale(2,2)
 anchor($('#in'),-455,0,-258);anchor($('#out'),451,0,258)
 sync()
}

let paused=false,key='',resetUntil=0
const ranks=['','I','II','III']
function sync(){
 const t=g.towers[selected],s=t&&towerStats[t.level],play=g.phase==='play',done=['lost','won'].includes(g.phase)
 const wave=g.wave+(g.phase==='build'?1:0),count=wavesTD[wave-1][0]
 $('#wave').textContent=wave+' / 10'
 $('#gold').textContent=g.gold;$('#hp').textContent=g.hearts;$('#kills').textContent=g.kills
 $('#speed').textContent='×'+speed
 $('#bar').style.width=(play?(g.sent-g.enemies.length)/count:done?1:0)*100+'%'
 $('#notice').textContent=!crowd.loaded?'Загрузка орды…':paused?'Пауза':play?'Осталось врагов · '+(count-g.sent+g.enemies.length):
 !g.wave?'Выберите крышу и поставьте башню':'Волна '+wave+' · '+count+' врагов'+(wave%5===0?' · Босс':'')
 $('#go').disabled=done||!crowd.loaded||!g.towers.some(a=>a.level)
 $('#go').textContent=play?paused?'Продолжить':'Пауза':'Начать волну '+wave
 $('#end').hidden=!done
 if(done){
  $('h2').textContent=g.phase==='won'?'Район спасён':'Ворота пали'
  $('#end p').textContent='Волна '+g.wave+' из 10 · Убито '+g.kills+' · Осталось монет '+g.gold
 }
 $('#build').hidden=!t
 $('#build').disabled=!s||done||g.gold<s.cost
 $('#build').textContent=s?(t.level?'Улучшить':'Поставить')+' · '+s.cost:'III · Максимум'
 $('#detail strong').textContent=!t?'Выберите крышу':t.level?'Пулемёт '+ranks[t.level]+' · Убито '+t.kills:'Крыша '+(selected+1)+' · Пулемёт'
 const stats=t&&(towerStats[t.level-1]||s)
 const stat=f=>stats[f]+(s&&t.level?' → '+s[f]:'')
 $('#detail p').textContent=t?'Урон '+stat('damage')+' · Радиус '+stat('range')+' · '+(1/stats.delay).toFixed(1)+' выстр./с':'За убийство +6, за тяжёлого +10, за босса +36'
 ring.visible=!!t&&!done
 if(t){ring.position.set(t.x,2,t.z);ring.scale.setScalar(stats.range)}
 icons.forEach((b,i)=>{
  const a=g.towers[i]
  anchor(b,a.x,a.level?-24:36,a.z)
  b.textContent=ranks[a.level]||'+'
  b.className='pad'+(a.level?' set':'')+(selected===i?' chosen':'')
  b.disabled=done
 })
}
canvas.onpointerdown=e=>{
 const rect=canvas.getBoundingClientRect()
 selected=g.towers.findIndex(a=>{
  const [x,y]=project(a.x,40,a.z)
  return Math.hypot(e.clientX-rect.left-x,e.clientY-rect.top-y)<29
 })
 sync()
}
$('#build').onclick=()=>{if(g.buy(selected))sync()}
let towerAudio
$('#go').onclick=()=>{
 if(window.AudioContext){
  towerAudio??=new AudioContext()
  if(typeof platform==='undefined')towerAudio.resume()
  else platform.sound()
 }
 if(g.phase==='build')g.start();else paused=!paused;sync()}
$('#speed').onclick=()=>{speed=speed%3+1;sync()}
function restart(){
 g=defenseGame();paused=false;selected=1;resetUntil=0;$('#reset').textContent='Заново';sync()
}
$('#again').onclick=restart
$('#reset').onclick=()=>{
 if(resetUntil>performance.now()||!g.wave||['won','lost'].includes(g.phase))restart()
 else{resetUntil=performance.now()+3000;$('#reset').textContent='Сбросить?'}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.phase==='play'){paused=true;sync()}})
function draw(){
 ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight)
 crowd.begin()
 for(const e of [...g.enemies,...g.fallen]){
  const dead=e.fallAge!=null
  if(dead)e.flash=false
  crowd.put(e.big?2:e.tough?1:0,e.x,e.z,e.dir,e.big?1.5:e.tough?1.04:.82,infectedPose(e,g.time),e)
  const [x,y]=project(e.x,e.big?90:60,e.z)
  if(dead&&e.fallAge<.8){
   ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffdc78'
   ctx.globalAlpha=1-e.fallAge/.8;ctx.fillText('+'+e.value,x,y-22*e.fallAge);ctx.globalAlpha=1
  }else if(!dead&&(e.hp<e.max||e.big)){
   const w=e.big?42:19
   ctx.fillStyle='#171822';ctx.fillRect(x-w/2-1,y-1,w+2,5)
   ctx.fillStyle=e.big?'#ff6460':'#ffb04d';ctx.fillRect(x-w/2,y,w*e.hp/e.max,3)
  }
 }
 crowd.end()
 guns.forEach(({pivot,trim,line,flash},i)=>{
  const t=g.towers[i],a=t.shot
  pivot.visible=t.level>0;pivot.rotation.y=-t.dir
  trim.forEach((o,j)=>o.visible=t.level>j+1)
  line.visible=flash.visible=!!a&&g.time-a.time<.105
  if(!line.visible)return
  if(t.lastSound!==a&&!paused){t.lastSound=a;combatAudio.play(towerAudio,'tower')}
  const p=new V(t.x+46*Math.cos(a.dir),54,t.z+46*Math.sin(a.dir)),q=new V(a.x,a.y,a.z)
  line.position.lerpVectors(p,q,.5);line.scale.set(p.distanceTo(q),1.85,1.85)
  line.quaternion.setFromUnitVectors(new V(1,0,0),q.sub(p).normalize())
 })
 renderer.render(scene,camera)
}
let carry=0
function frame(now){
 sampleFrameRate(now)
 const dt=Math.min(.12,(now-last)/1000);last=now
 if(!platform.locked&&!paused&&g.phase==='play'){
  const health=g.hearts,killed=g.kills
  carry+=dt*speed
  while(carry>=1/60){g.tick(1/60);carry-=1/60}
  if(g.hearts<health)combatAudio.play(towerAudio,'hurt')
  if(g.kills>killed)combatAudio.play(towerAudio,'fall')
 }else if(g.phase==='build')g.fallen=g.fallen.filter(e=>(e.fallAge+=dt)<1.55)
 if(resetUntil&&now>resetUntil){resetUntil=0;$('#reset').textContent='Заново'}
 const next=[g.phase,g.wave,g.gold,g.hearts,g.sent,g.enemies.length,crowd.loaded].join('/')
 if(key!==next){key=next;sync()}
 platform.status(!paused&&g.phase==='play');draw();requestAnimationFrame(frame)
}
new ResizeObserver(resize).observe(canvas)
resize();requestAnimationFrame(frame)

platform.connect({loaded:()=>crowd.loaded&&road.image,audio:()=>towerAudio,pause:()=>{
 if(g.phase==='play'){paused=true;sync()}
}})
