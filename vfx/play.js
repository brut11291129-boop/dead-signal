'use strict'
// Runtime pickups and timestamps are in simulation seconds, so pausing freezes all effects.
let helperOn=true,petState,practice=0,deathAge=0,roundFX=[]
function signal(type,p=hero,length=1,extra={}){
 if(audio){
  if(type==='sss')cue(extra.key)
  else if(type===1&&!extra.target)cue('storm')
  else if(type===1&&extra.target.freeze&&!extra.target.frostSound){cue('freeze');extra.target.frostSound=true}
  else if(type===2)cue(extra.surge?'surge':'bolt')
  else if(type===3)cue('det')
  else if(type==='heal'||type==='level')cue(type)
 }
 roundFX.push({type,x:p.x,y:p.y,begin:time,length,...extra})
}
function resetVisuals(){
 roundFX=[];deathAge=0
 petState={x:hero.x-34,y:hero.y+25,next:15,phase:0,walk:0}
}
function advancePickups(dt){
 const dog=petState
 const dx=hero.x-34-dog.x,dy=hero.y+25-dog.y
 dog.x+=dx*Math.min(1,dt*9);dog.y+=dy*Math.min(1,dt*9)
 avoidBuildings(dog)
 dog.walk=Math.min(1,Math.hypot(dx,dy)/14)
 dog.phase+=dog.walk*dt*16
 if(city&&helperOn&&time>=dog.next){
  dog.next+=15
  signal('pulse',dog,1.5)
  sound(390,1430,.06,.36)
  for(const item of items)if(!item.med&&!item.fly){
   item.fly=time;item.pet=true;item.duration=.48+Math.min(.95,dist(dog,item)/780)
  }
 }
 let count=0
 items=items.filter(item=>{
  if(item.med&&hero.hp>=hero.maxHP){item.fly=0;return true}
  if(!item.fly&&dist(hero,item)<=hero.pickupRadius){
   item.fly=time;item.duration=.24
  }
  if(!item.fly||time-item.fly<item.duration)return true
  if(item.med){
   restoreHealth('Аптечка')
  }else if(level<20)xp=Math.round((xp+(item.elite?5:1)*hero.xpFactor)*100)/100
  count++
  return false
 })
 if(count&&time>=(dog.chime||0)){sound(650,970,.035,.1);dog.chime=time+.095}
 // Finish the whole pulse before presenting a stack of level choices.
 if(!items.some(i=>i.pet))offerLevel()
}
function offerLevel(){
 if(level>=20){xp=0;return}
 if(xp<need)return
 xp-=need;level++;need=quick?110:Math.round((22+level*13)*(fullRun()?density:1)*((hero.campaign||hero.preview)?xpDurationScale:1))
 signal('level',hero,1.47)
 choose()
}
function training(kind){
 start(false,false,true);practice=kind;mobs=[];items=[];wave=kind===1?10:kind===2?15:5
 if(kind===3){spawn(true,260);notify('Таран · уйди вбок');return}
 hero.x=-83;hero.y=kind===1?5:-52;resetVisuals()
 spawn(true);boss.x=kind===1?122:18;boss.y=0;boss.hp=boss.max=1650
 notify(kind===1?'Кислотник · уходи из кругов':'Колосс · ищи зелёный сектор')
}
function trainingHit(dt){
 const t=time%5
 if(practice===1){
  for(const [i,[x,y]] of acidSites.entries())if(t>=1.48+i*.31&&t<3.86&&dist(hero,{x,y})<37)hurt('acid')
 }else{
  const d=dist(hero,boss),a=Math.atan2(hero.y,18-hero.x)-.55
  if(t>=1.65&&t<3.55&&Math.abs(d-(t-1.65)*158)<9&&Math.cos(a)<Math.cos(.57))hurt('quake')
 }
}
const acidSites=[[-83,5],[-29,-57],[23,28]]
function createLiveFX(T,scene,camera,tactical,crowd){
 const V=T.Vector3,cap=x=>Math.min(1,Math.max(0,x)),pos=(p,h=32)=>new V(p.x,h,p.y)
 const layer=()=>{const l=new T.Group();scene.add(l);l.userData.arena=true;return l}
 const all=layer()
 const renderSSS=makeLiveSSS(T,scene,camera)
 const w=createWeapons(T,all,camera),r=createRewards(T,all,camera),inj=createInjury(T,all,camera,tactical)
 const pet=makeCollector({T,scene:all,V,pi:Math.PI,sat:cap})
 const proxy={batches:crowd.batches,begin(){},end(){},put(type,x,z,ang,size,frame,e){
  if(practice===1)crowd.put(type,x,z,ang,size,frame,e)
 }}
 const hazards=[0,1,2].map(()=>{
  const danger=layer()
  return {danger,bossFX:createBosses(T,danger,camera,null,proxy)}
 })
 const slots=[0,1,2,3,2,3].map((kind,i)=>{
  const g=layer();return {kind,g,second:i>3,draw:createEffects(T,g,camera)}
 })
 const sources=[]
 for(const root of [all,...hazards.map(h=>h.danger),...slots.map(s=>s.g)]){
  for(const l of [...root.children])if(l.isPointLight){sources.push({l,root});root.remove(l)}
 }
 const lamps=[0,1].map(()=>{const l=new T.PointLight(0xffffff,0,124,1.65);scene.add(l);return l})
 const gems=[r.crystal,r.rare].map(material=>{
  const mat=material.clone()
  mat.vertexShader=mat.vertexShader.replace('normalMatrix*normal','normalMatrix*mat3(instanceMatrix)*normal').replace('modelViewMatrix*vec4','modelViewMatrix*instanceMatrix*vec4')
  const b=new T.InstancedMesh(r.geom,mat,1024);b.count=0;b.frustumCulled=false;b.castShadow=true;scene.add(b);return b
 })
 const dart=propMesh(T,'arrow'),unit=1.84/842
 dart.geometry.translate(42*unit,-697*unit,-412*unit)
 const arrows=new T.InstancedMesh(dart.geometry,dart.material,64),flight=new T.Object3D()
 arrows.frustumCulled=false;scene.add(arrows)
 const kits=[r.kit],batches=[arrows,...w.batches,...r.groups,...inj.batches,...gems]
 const dummy=r.dummy
 let init=false
 function render(officer,low){
  if(!officer.userData.loaded||!crowd.loaded)return
  const stamp=time+deathAge
  for(const l of sources)l.l.intensity=0
  for(const b of batches)b.count=0
  for(const k of kits)k.visible=false
  w.label.visible=false
  if(officer===tactical){
   if(!init){
    inj.init();init=true
    officer.position.set(hero.x,1,hero.y);officer.rotation.y=-hero.a
   }
   if(hero.hp<=0){
    officer.rotation.y=0;officer.userData.pose(null,0,0)
    inj.animate(deathAge,true);officer.position.x+=hero.x+23;officer.position.z=hero.y
    inj.dust(pos({x:hero.x-39,y:hero.y},0),deathAge-.89,low)
   }else render.flinch(officer)
  }
  const muzzle=officer.userData.muzzle?.getWorldPosition(new V())||pos(hero,48)
  const dog=petState,d=15-(dog.next-time),pulse=dog.next>15?cap(1-d/1.48):0
  pet.dog.visible=helperOn
  pet.dog.position.set(dog.x,1,dog.y);pet.dog.rotation.y=-angle(dog,hero)
  const charge=cap((d-12.65)/2.25)
  const core=pet.animate(time,dog.phase,dog.walk,charge,pulse)
  if(helperOn)r.glow(core,23+charge*32+pulse*38,0x28ebff,.6)
  let count=0
  for(const item of items){
   if(!item.fly&&(Math.abs(item.x-hero.x)>camera.right+70||Math.abs(item.y-hero.y)>camera.top*1.2+80))continue
   const f=item.fly?cap((time-item.fly)/item.duration):0
   const age=cap((time-(item.born??-1))/.62)
   const start=pos(item,13+age*(1-age)*126+1.5*Math.sin(time*4+item.x))
   const end=item.pet?core:pos(hero,35)
   const point=u=>start.clone().lerp(end,u*u).add(new V(12*Math.sin(Math.PI*u),29*Math.sin(Math.PI*u),0))
   const p=f?point(f):start
   if(Math.abs(p.x-hero.x)>camera.right+70||Math.abs(p.z-hero.y)>camera.top*1.2+80)continue
   if(item.med){
    if(!kits[count]){const k=r.kit.clone();all.add(k);kits.push(k)}
    const k=kits[count++];k.visible=true;k.position.copy(p);k.rotation.set(-.83,.21*Math.sin(time*3),-.1)
    k.scale.setScalar(1-f**3)
    r.hoop(p.x,1,p.z,19+3*Math.sin(time*4),0x51ff8a,.75)
    r.star(p.clone().add(new V(0,20,0)),8,0x67ffa4,true)
   }else{
    const b=gems[item.elite?1:0],c=item.elite?0xcf57ff:0x26ebff
    if(b.count>=b.instanceMatrix.count)continue
    dummy.position.copy(p);dummy.rotation.set(-.61,time*1.86+item.x,.38,'ZXY')
    dummy.scale.setScalar((item.elite?.98:.75)*(1-f**5)*cap(age*8));dummy.updateMatrix()
    b.setMatrixAt(b.count++,dummy.matrix)
    r.glow(p,31,c,.38)
    if(f>0)for(let j=1;j<=(low?2:4);j++)r.glow(point(Math.max(0,f-j*.036)),14,c,.61-j*.11)
   }
  }
  const dir=a=>new V(Math.cos(a),0,Math.sin(a))
  for(const b of bullets){
   const v=dir(b.a),head=pos(b,b.h)
   const tail=Math.min(39,b.travel),start=head.clone().addScaledVector(v,-tail)
   start.y=Math.max(34,b.launchHeight+(b.travel-tail)*b.slope)
   if(b.plasma){
    w.ray(head,start,4.2,0x6844ff,.95)
    w.ray(head,start,2.1,0x3efcff,1.3)
    w.glow(head,38,0x14dcff,2.4);w.glow(head,15,0xeeffff,3)
    if(!low)for(const side of [-1,1]){
     const p=head.clone().lerp(start,.44)
     const phase=b.travel*.14
     p.y+=side*4*Math.cos(phase)
     p.addScaledVector(dir(b.a+Math.PI/2),side*4*Math.sin(phase))
     w.ray(head,p,1.4,0x85eaff);w.ray(p,start,1,0xb755ff)
    }
    continue
   }
   if(b.bow&&arrows.count<64){
    flight.position.copy(head)
    flight.rotation.set(-Math.atan(b.h>34?b.slope:0),Math.PI/2-b.a,0,'YXZ')
    flight.scale.set(64,64,39.69);flight.updateMatrix()
    arrows.setMatrixAt(arrows.count++,flight.matrix)
    if(tail>30)w.ray(head.clone().addScaledVector(v,-29),start,.48,b.over?0xff479a:0x50eefa,.35)
    continue
   }
   const c=b.over?0xff479a:b.rail?0x53ffbd:b.ricochet?0xc38aff:rank('pierce')?0x55ebff:0xffba44
   w.ray(head,start,b.rail?4:b.over?2.3:1.45,c,1);w.ray(head,start,.78,0xffffff,1);w.glow(head,17,c,1)
  }
  for(const f of roundFX){
   const a=stamp-f.begin
   if(a>f.length)continue
   if(f.type==='ionShot'){
    const p=pos(f,f.h),k=cap(1-a/f.length)
    w.glow(p,51,0x00dfff,k*2.7);w.glow(p,21,0xf2ffff,k*3)
    w.ray(p,p.clone().addScaledVector(dir(f.a),19*k),4*k,0x99ffff)
    r.glow(pos(f,2),84,0x0ddfff,.58*k,true)
   }else if(f.type==='ionBurst'){
    const t=cap(a/f.length),k=1-t,d=f.radius*(1-k*k*k),p=pos(f,25)
    r.glow(pos(f,1.6),f.radius*2.5,0x6736ff,k*.85,true)
    r.hoop(f.x,2,f.y,d,0x33faff,k*.94)
    w.glow(p,105*k,0x045cff,2*k);w.glow(p,56*k,0x62ffff,3*k)
    if(!low)r.hoop(f.x,6+20*t,f.y,d*.72,0xaf69ff,k*.66)
    for(let i=0;i<(low?5:10);i++){
     const v=dir(f.angle+i*2.4+f.begin*5),l=d*(.49+.46*Math.sin(i*31+1)**2)
     const end=p.clone().addScaledVector(v,l)
     end.y+=t*(48+26*Math.cos(i*13)-71*t)
     const from=end.clone().lerp(p,.35*k)
     w.ray(from,end,k*2.1,i%2?0xa285ff:0x63fbff,k*1.6)
     if(!low)w.glow(end,11,0x51caff,k)
    }
   }else if(f.type==='shot'){
    if(!f.origin)f.origin=f.h?pos(f,f.h):muzzle.clone()
    w.fire(f.origin,dir(f.a),a,f.begin*10,low)
   }else if(f.type==='hit')w.impact(pos(f,f.h),dir(f.a),a,f.kind,f.begin*10,low)
   else if(f.type==='heal'||f.type==='level')r.burst(pos(hero,1),a,f.type==='heal'?0x36ff82:0xffbb39,low,f.type==='heal'?2:3)
   else if(f.type==='pulse')for(let i=0;i<3;i++)r.hoop(f.x,1.1,f.y,Math.max(0,a-.084*i)*362,0x68eaff,pulse*.8)
  }
  for(const e of fallen)if(e.fallAge>.62&&e.fallAge<1.46)inj.dust(pos(e,0),e.fallAge-fallDuration(e),true)
  for(const s of slots){
   let ev=null,skip=s.second?1:0
   if(!low||!s.second)for(let i=roundFX.length-1;i>=0;i--){
    const f=roundFX[i]
    if(f.type===s.kind&&stamp-f.begin<f.length&&!(s.kind===1&&f.target&&f.target.hp<=0)&&skip--===0){ev=f;break}
   }
   s.g.visible=!!ev
   if(!ev)continue
   const p=ev.target?.hp>0?ev.target:ev
   const points=[pos(p)]
   if(s.kind===2)points.push(pos(ev.to))
   s.draw(s.kind,(stamp-ev.begin)*ev.speed,points,null,low,s.kind===1&&!!ev.target)
  }
  for(const h of hazards)h.danger.visible=false
  for(const enemy of fullRun()?bosses:[boss]){
   if(!enemy||enemy.hp<=0)continue
   const {danger,bossFX}=hazards[enemy.kind??(practice%3)]
   const c=enemy.cast
   if(practice===1||practice===2){
    danger.visible=true;danger.position.set(0,0,0);danger.rotation.y=0
    bossFX.setSites(acidSites);bossFX.safeAngle.value=.55
    bossFX.draw(practice,Math.min(time%5,3.999),low)
   }else if(c){
    danger.visible=true
    if(enemy.kind===1){
     danger.position.set(enemy.x-122,0,enemy.y)
     bossFX.setSites(c.sites.map(p=>[p.x-danger.position.x,p.y-enemy.y]))
    }else{
     const rot=Math.PI-.63-c.angle
     danger.rotation.y=rot
     danger.position.set(c.center.x-18*Math.cos(rot),0,c.center.y+18*Math.sin(rot))
     bossFX.safeAngle.value=.63+c.angle-c.safe
    }
    bossFX.draw(enemy.kind,time-c.start,low)
   }else if(enemy.prep>0||enemy.rush>0){
    danger.visible=true
    const a=enemy.direction,elapsed=enemy.prep>0?0:.72-enemy.rush
    const shift=234-650*elapsed
    danger.rotation.y=Math.PI-a
    danger.position.set(enemy.x+Math.cos(a)*shift,0,enemy.y+Math.sin(a)*shift)
    bossFX.draw(0,enemy.prep>0?1.42*(1-enemy.prep):1.42+elapsed,low)
   }
  }
  renderSSS(low)
  const sorted=sources.filter(x=>x.root.visible&&x.l.intensity>0).sort((a,b)=>b.l.intensity-a.l.intensity)
  lamps.forEach((s,i)=>{
   const src=sorted[i];s.intensity=src?Math.min(src.l.intensity*.5,7200):0
   if(src){s.position.copy(src.l.position).applyQuaternion(src.root.quaternion).add(src.root.position);s.color.copy(src.l.color)}
  })
  for(const b of batches)uploadBatch(b)
 }
 render.flinch=officer=>{
  if(init&&officer===tactical&&hero.immune>.5){
   inj.animate(1-hero.immune,false);officer.position.x+=hero.x+23;officer.position.z=hero.y
  }
 }
 return render
}
