'use strict'
// Static parts are batched by shape and material. Only the active district owns GPU resources.
function buildDistrict(T,scene,a){
 const {n,bounds:[l,h,b,t]}=a,group=new T.Group(),lights=[],sets=[[],[],[],[],[]]
 scene.add(group)
 const houses=placeArchitecture(T,group),water=[]
 let seed=217*n
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const box=(x,y,z,w,H,d,c,k=0,r=0)=>sets[k].push([x,y,z,w,H,d,c,r])
 const lamp=(x,z,tint,power=3500,radius=160)=>lights.push({x,z,tint,power,radius})
 const dark=0x172636,metal=0x526779,white=0xe0e5db,amber=0xffb636,cyan=0x70f4fc,red=0xff4237
 const accent=[0,0,0,0x24bba8,amber,red,0x70bbff,0x49ffb7,0xff6420,amber,cyan,0xff9140,amber,0x95dfff,0x81ffdf,0xff442a][n]
 const stripe=(x,z,w,d,c)=>box(x,.58,z,w,.36,d,c,1)
 const texture=document.createElement('canvas');texture.width=texture.height=512
 const pen=texture.getContext('2d')
 pen.fillStyle=['','','','#867665','#424953','#594946','#35485e','#708383','#503e36','#4b4d51','#435065','#353744','#564f44','#525963','#505c52','#422e39'][n]
 pen.fillRect(0,0,512,512)
 const tile=[3,7,10,14,15].includes(n)?64:128
 for(let y=0;y<512;y+=tile)for(let x=0;x<512;x+=tile){
  pen.fillStyle='rgba(0,0,0,'+rand()*.16+')';pen.fillRect(x,y,tile,tile)
  pen.strokeStyle='#09111c66';pen.strokeRect(x,y,tile,tile)
  pen.fillStyle='#ffffff18';pen.fillRect(x+1,y+1,tile,1)
 }
 for(let i=0;i<16000;i++){
  pen.fillStyle=rand()<.5?'#15141c19':'#efdac30f'
  pen.fillRect(rand()*512,rand()*512,rand()*2,rand()*1.5)
 }
 const map=new T.CanvasTexture(texture);map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(5,5)
 const floor=new T.Mesh(new T.PlaneGeometry(2700,2700),new T.MeshPhongMaterial({map,specular:0x202126,shininess:38}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;group.add(floor)
 const sides=[-1,1]
 for(const s of sides){
  for(let i=-1330;i<1350;i+=48){
   stripe(i,s===1?t:b,30,4,accent);stripe(s===1?h:l,i,4,30,accent)
  }
 }
 if([3,6,9].includes(n)){
  for(const s of sides){
   const x=s>0?h:l
   if(Math.abs(x)>1300)continue
   const sea=new T.Mesh(new T.PlaneGeometry(1340,3200,58,140),new T.ShaderMaterial({
    uniforms:{clock:{value:0}},vertexShader:`
     uniform float clock; varying vec2 uv0;varying float swell;
     void main(){
      vec3 p=position;uv0=p.xy;
      swell=sin(.047*p.x+.02*p.y+clock*1.25)+.6*sin(.09*p.y-.02*p.x-clock*1.9);
      p.z+=swell*1.65;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
    fragmentShader:`
     uniform float clock;varying vec2 uv0;varying float swell;
     void main(){
      float y=uv0.y+2.*swell;
      float ripple=sin(y*.35+.032*uv0.x-clock*2.)*cos(.019*uv0.x+.04*y+clock);
      float rim=smoothstep(630.,670.,abs(uv0.x));
      vec3 col=mix(vec3(.006,.045,.099),vec3(.012,.22,.29),.39+ .14*swell+rim*.32);
      col+=vec3(.2,.48,.56)*smoothstep(.76,1.,ripple)*(.55+.35*swell);
      col+=vec3(.07,.17,.19)*rim*rim;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
     }`
   }))
   sea.rotation.x=-Math.PI/2;sea.position.set(x+s*670,3,0);group.add(sea);water.push(sea)
   box(x,4,0,18,8,2700,0x98a299)
   for(let i=-1320;i<=1320;i+=120){
    box(x,12,i,14,23,14,dark,2);box(x,24,i,15,4,15,cyan,2)
    if(n===6)box(x,19,i,6,7,120,metal)
    if(n===3){
     box(x-22,1,i,18,1,118,0xad9973)
     if(i%360===0){
      box(x-20,44,i,4,88,4,dark,2)
      box(x-20,89,i,18,19,18,0xffdc86,4);lamp(x-23,i,0xffb856)
     }
    }
   }
   if(n!==6)for(let i=-1150;i<1300;i+=460){
    const u=x+s*97
    box(u,7,i,65,21,169,white,3);box(u,16,i,53,15,135,0x875b40,3)
    box(u,24,i-15,44,19,62,dark);box(u,36,i-15,48,5,67,white)
    box(u,39,i-22,24,3,23,0x468f9e);box(u,24,i+40,26,8,15,red)
   }
  }
 }
 if([4,5,6,11,13].includes(n)){
  for(let i=-1320;i<1340;i+=90){
   if(n===4)for(let j=-2;j<=2;j++)stripe(i,j*490-175,60,4,0xbca276)
   if(n===6||n===13)stripe(0,i,10,53,white)
   if(n===11)stripe(i,0,52,5,amber)
  }
  for(const s of sides){
   if(n===5)for(let j=-2;j<=2;j++){
    const z=j*408+204
    for(let i=-1350;i<1350;i+=34)box(i,1,z,10,2,97,0x302a29)
    for(const k of sides){box(0,3,z+k*34,2700,4,6,0xa7a4a1);stripe(0,z+k*74,2700,5,amber)}
   }
   if(n===5)break
   if(n===6||n===13)for(let i=-1320;i<1350;i+=66){
    const x=s*(n===6?208:215)
    stripe(x,i,4,66,white);box(x+18*s,3,i,8,5,8,cyan,1)
    if(n===13&&i%330===0)for(let j=0;j<4;j++)stripe(x-s*(30+j*28),i,16,96,white)
   }
   if(n===11){
    box(0,23,317*s,2750,45,141,metal)
    for(let i=-1350;i<1350;i+=115){
     box(i,51,317*s,92,16,115,dark)
     box(i,58,265*s,66,5,6,amber,1)
     box(i,28,246*s,25,60,18,0x252938)
    }
   }
  }
 }
 for(const p of a.pads){
  if(n===12){
   box(0,1,p.y,2700,2,140,0x232e36)
   for(let i=-1350;i<1350;i+=20)box(i,3,p.y,17,3,134,metal)
   for(const s of sides)stripe(0,p.y+s*73,2700,4,amber)
  }else if(n===8){
   box(p.x,1,p.y,112,3,112,dark)
   for(let i=-5;i<=5;i++)box(p.x+i*10,3,p.y,5,4,106,metal)
  }else if(n!==11&&n!==15){
   box(p.x,1,p.y,p.r*1.65,2,p.r*1.65,dark,2)
   box(p.x,2,p.y,p.r*1.38,1,p.r*1.38,metal,2)
  }
  lamp(p.x,p.y,accent,2100)
 }
 const colors=[0xb93424,0x397692,0xd99029,0x42816e,0x924154]
 for(const {x,y:z,w,d,kind,color} of a.lots){
  const c=colors[color%5]
  const part=(u,y,v,W,H,D,C,k=0,r=0)=>box(x+u,y,z+v,W,H,D,C,k,r)
  part(0,1,0,w+5,2,d+5,0x1b2532)
  switch(kind){
  case 'garden':
   part(0,9,0,w,18,d,0xc0ad8e)
   part(0,19,0,w-9,6,d-9,0x2f463d)
   for(let i=0;i<12;i++){
    const u=(rand()-.5)*(w-38),v=(rand()-.5)*(d-38),height=29+rand()*9
    part(u,height,v,43,29,39,0x356141,3)
    for(let j=0;j<6;j++)part(u+13*Math.cos(j),height+11+rand()*4,v+11*Math.sin(j),21,13,16,[0x487d49,0x568444,0x698c43][j%3],3,j)
   }
   break
  case 'bench':
   for(const s of sides)part(s*w*.34,11,0,8,20,d,dark)
   for(let i=-2;i<=2;i++)part(0,21,i*d*.19,w,6,d*.16,0xab6537)
   part(0,34,-d*.45,w,25,6,0x865032);break
  case 'tower':case 'ward':case 'kiosk':{
   if(kind==='tower'||kind==='kiosk'&&n===3){
    const home=n===3?(kind==='tower'?'suburban-a':'suburban-g'):(z>0?'commercial-c':'commercial-e')
    houses.put(home,x,z,w,d,kind==='tower'?139:91)
    lamp(x,z+d/2,accent);break
   }
   const ht=kind==='tower'?87:53
   part(0,ht/2,0,w,ht,d,kind==='ward'?0xb8cecc:metal)
   part(0,ht,0,w+4,6,d+4,kind==='kiosk'?c:dark)
   part(0,ht+4,0,w-10,5,d-10,kind==='kiosk'?c:0x4b6170)
   for(const s of sides)for(let i=-2;i<=2;i++){
    part(i*w*.18,ht*.55,s*d*.5,w*.14,ht*.43,3,i%2?dark:0x9eeffa,1)
    part(s*w*.5,ht*.6,i*d*.18,4,ht*.4,d*.14,i%2?0x66cede:dark,1)
   }
   if(kind==='ward'){
    part(0,ht+8,0,84,4,24,accent,1);part(0,ht+8,0,24,4,84,accent,1)
    for(const s of sides)part(0,ht+10,s*131,78,12,56,white)
   }else if(kind==='kiosk'){
    for(let i=-3;i<=3;i++)part(i*w/8,ht+10,0,5,5,d-4,0xc9a568)
    part(0,41,d/2,115,7,18,amber,1)
   }else{
    for(let i=-2;i<=2;i++)part(i*w*.18,ht+10,0,w*.13,7,d*.77,0x243b53)
    part(0,ht+16,d*.35,w*.7,6,5,cyan,1)
   }
   lamp(x,z+d/2,accent);break}
  case 'train':case 'bus':case 'cart':
   for(const s of sides)for(const r of sides){
    part(s*w*.34,10,r*d*.48,29,25,11,0x111622,3)
    part(s*w*.34,10,r*d*.51,14,15,12,metal,3)
   }
   part(0,14,0,w,25,d,c);part(0,32,0,w-7,18,d-3,0x142434)
   part(0,44,0,w-9,8,d-3,white)
   for(const s of sides){
    part(s*w*.44,47,0,w*.08,6,d*.81,0x284359)
    part(s*w*.25,50,0,w*.18,8,d*.55,metal)
    for(let i=-3;i<=3;i++)part(i*w*.121,32,s*d*.5,6,20,5,white)
    part(w/2,16,s*d*.36,4,8,14,amber,1)
    part(-w/2,16,s*d*.36,4,8,14,red,1)
   }
   lamp(x+w/2+12,z,amber);break
  case 'tyres':case 'generator':case 'bed':
   if(kind==='bed'){
    part(0,16,0,w,26,d,metal);part(0,31,0,w-5,11,d-6,white)
    part(0,38,-d*.31,w*.78,10,31,0xaed1e4,3);part(0,38,19,w-4,5,d*.55,0x368a88)
   }else if(kind==='tyres'){
    for(const s of sides)for(const r of sides){
     part(18*s,13,r*17,34,26,34,0x141722,2);part(18*s,27,r*17,14,3,14,metal,2)
    }
   }else{
    part(0,21,0,w,42,d,0xbb661d)
    for(let i=-4;i<=4;i++)part(i*13,43,0,8,3,55,dark)
   }break
  case 'pylon':case 'barricade':case 'wall':
   part(0,19,0,w,36,d,0x5f6062)
   part(0,39,0,w-7,8,d-6,dark)
   for(let i=-3;i<=3;i++)part(i*w*.14,44,0,w*.07,3,d*.87,kind==='wall'?metal:amber)
   for(const s of sides)part(w*.4*s,48,d*.37*s,13,9,13,accent,1)
   if(kind==='pylon'){part(0,80,0,50,105,73,metal);part(0,136,0,54,10,76,red,1)}
   break
  case 'tank':case 'reactor':{
   const r=w*.91
   part(0,33,0,r,65,r,metal,2)
   for(const k of [14,48,67])part(0,k,0,r+7,5,r+7,k===48?accent:dark,2)
   part(0,71,0,r*.78,7,r*.78,kind==='tank'?0xbb5c2d:dark,2)
   part(0,77,0,r*.48,9,r*.48,accent,2)
   for(let i=0;i<8;i++)part(Math.cos(i*Math.PI/4)*r*.35,78,Math.sin(i*Math.PI/4)*r*.35,9,4,9,white)
   lamp(x,z+r*.56,accent,6200);break}
  case 'pipe':
   for(const j of [-1,0,1])part(0,22,j*19,w,18,18,j?0xb74d28:metal,3)
   for(const s of sides)part(s*52,23,0,8,27,64,dark)
   break
  case 'container':case 'rack':
   part(0,26,0,w,50,d,c)
   if(kind==='rack'){
    part(0,52,0,w,5,d,metal)
    for(let i=-2;i<=2;i++)for(const s of sides){
     part(i*50,70,26*s,46,34,43,rand()<.5?0xb58655:0xd9ae68)
     part(i*50,88,26*s,8,2,42,0xe3c68d)
    }
   }else{
    for(let i=-5;i<=5;i++)part(i*w*.084,52,0,w*.035,5,d*.96,0x344656)
    for(const s of sides)part(s*w*.47,54,0,5,4,d,white)
   }break
  case 'crane':
   part(0,42,0,86,84,83,0xd48419)
   part(0,87,0,81,12,78,dark)
   part(-69,100,0,243,21,34,amber)
   for(let j=0;j<6;j++)part(-160+j*32,112,0,15,5,34,dark)
   lamp(x+50,z,amber);break
  case 'plane':
   part(0,28,0,w,62,68,white,3)
   for(const s of sides){
    part(-14,28,s*d*.24,74,16,d*.55,0xb0cddd,0,-s*.45)
    part(-39,34,s*d*.48,31,20,11,0x26749d)
    for(let i=-5;i<6;i++)part(i*16,44,s*23,8,8,12,dark,3)
   }
   part(-w*.36,40,0,41,20,134,white)
   part(-w*.39,64,0,52,76,13,0x186c9c)
   part(w*.34,49,0,48,15,47,dark,3)
   for(const s of sides){
    part(19,23,79*s,84,43,44,metal,3)
    part(0,39,124*s,36,9,9,s>0?red:cyan,1)
   }break
  }
 }

 const tmp=new T.Object3D(),col=new T.Color()
 sets.forEach((parts,k)=>{
  for(const list of streetsByBlock(parts,([x,,z,w,,d])=>[x,z,w,d])){
  if(!list.length)continue
  const mesh=new T.InstancedMesh(k===2?new T.CylinderGeometry(.5,.5,1,36):k>=3?new T.SphereGeometry(.5,20,14):castForm(T,k===1?.21:.14,k===1?1:2),k===1||k===4?new T.MeshBasicMaterial():enamel(T),list.length)
  list.forEach(([x,y,z,w,H,d,c,r],i)=>{
   tmp.position.set(x,y,z);tmp.rotation.y=r;tmp.scale.set(w,H,d);tmp.updateMatrix()
   mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,col.set(c))
  })
  mesh.castShadow=mesh.receiveShadow=k!==1;group.add(mesh)
  }
 })
 const train=new T.Group();group.add(train)
 if(n===5)for(let j=-1;j<=1;j++){
  const car=(x,y,z,w,H,d,c)=>{
   const m=new T.Mesh(castForm(T,.17,3),enamel(T,c));m.scale.set(w,H,d);m.position.set(j*277+x,y,z)
   m.castShadow=true;train.add(m)
  }
  car(0,23,0,268,44,94,0x972e28);car(0,44,0,258,21,92,dark)
  car(0,58,0,265,9,92,white);car(0,64,0,143,6,36,metal)
  for(const s of sides)car(s*101,64,0,37,5,74,0x244456)
 }
 const cargo=new T.Group();group.add(cargo)
 if(n===9){
  const piece=(x,y,z,w,H,d,c)=>{
   const m=new T.Mesh(castForm(T,.11),enamel(T,c))
   m.scale.set(w,H,d);m.position.set(x,y,z);m.castShadow=true;cargo.add(m)
  }
  piece(0,25,0,244,50,136,0x9e442f)
  for(let i=-5;i<=5;i++)piece(i*20,52,0,9,5,129,0xde7137)
  for(const s of sides)piece(115*s,54,0,9,9,138,amber)
 }
 return {n,group,lights,update(a,time){
  houses.reveal(hero.x,hero.y)
  for(const sea of water)sea.material.uniforms.clock.value=time
  cargo.visible=n===9&&!!a.target&&a.phase>=6.48&&a.phase<7.6
  if(cargo.visible){
   cargo.position.set(a.target.x,640*Math.max(0,7-a.phase)**1.6,a.target.y)
   cargo.scale.y=Math.min(1,(7.6-a.phase)*3)
  }
  train.visible=n===5&&a.phase>=5
  if(train.visible)train.position.set(a.train,0,a.track)
 }}
}

function drawDistrictFX(){
 const {n,pads,phase:f=0}=area
 const yellow='#ffcc59',red='#ff5a47',blue='#6bfaff',mint='#71ffbf'
 const label=(x,y,text,c)=>{
  ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.strokeStyle='#081526';ctx.lineWidth=4;ctx.strokeText(text,x,y)
  ctx.fillStyle=c;ctx.fillText(text,x,y)
 }
 const ring=(p,c,t)=>{circle(p.x,p.y,p.r,c+'23');circle(p.x,p.y,p.r,c,3);if(t)label(p.x,p.y,t,c)}
 const pulse=(p,ratio,c)=>{
  ctx.strokeStyle=c;ctx.lineWidth=6;ctx.beginPath()
  ctx.arc(p.x,p.y,p.r-6,-Math.PI/2,Math.max(0,ratio)*TAU-Math.PI/2);ctx.stroke()
 }
 ctx.save()
 for(const e of area.effects){
  const k=Math.max(0,(time-e.t)/.65)
  ctx.globalAlpha=Math.max(0,1-k);circle(e.x,e.y,e.r*k,n===4||n===14?blue:n===7?mint:yellow,7)
 }
 ctx.globalAlpha=1
 if(n===3){
  if(f>4&&f<6)label(hero.x,hero.y-100,'← ПРИЛИВ',blue)
  if(f>=6){
   const x=area.edge
   rect(x,-1350,208-x,2700,'#1cccf338')
   for(let i=0;i<4;i++){
    ctx.beginPath();ctx.strokeStyle=i?'#80effe88':'#e0ffff';ctx.lineWidth=4-i*.8
    for(let y=hero.y-720;y<=hero.y+720;y+=7)ctx.lineTo(x+i*15+6*Math.cos(y*.055+time*5+i),y)
    ctx.stroke()
   }
  }
 }
 if(n===5&&f>=2.6&&f<5){
  const y=area.track
  rect(-1350,y-63,2700,126,'rgba(255,32,14,'+(.24+.09*Math.sin(time*16))+')')
  for(let i=-1350;i<1350;i+=120)label(i,y,y>0?'>>>':'<<<',yellow)
  label(hero.x,hero.y-99,y>0?'Поезд слева →':'← Поезд справа',yellow)
 }
 if(n===6&&f>2){
  const s=Math.floor(time/8)%2?-1:1
  label(hero.x,hero.y-90,(f<4?'Скоро ветер ':'Ветер ')+(s>0?'→':'←'),blue)
  if(f>=4)for(let i=0;i<45;i++)rect(((i*97+time*530*s)%760+760)%760-400,hero.y-460+i*21,52,1.5,'#c7f7ff94')
 }
 if(n===9&&f>=3&&f<7.6&&area.target){
  const {x,y}=area.target
  rect(x-128,y-73,256,146,f<5.6?'#ffcd482b':'#f331335b');ctx.strokeStyle=f<5.6?yellow:red;ctx.lineWidth=4;ctx.strokeRect(x-128,y-73,256,146)
  label(x,y+38,f<5.6?'НАВЕДЕНИЕ':f<7?'ОТОЙДИ':'УДАР',yellow)

 }
 if(n===11&&area.dark)rect(-1350,-242,2700,484,'#07153358')
 if(n===13)for(const p of area.strikes||[])if(!p.done){
  ring({...p,r:92},red,Math.max(0,p.at-time).toFixed(1));circle(p.x,p.y,Math.max(2,Math.min(90,(p.at-time)*40)),yellow,3)
 }
 if(n===15&&area.safe){
  const p=area.safe
  ring(p,blue,'УКРЫТИЕ');pulse(p,(15-f)/15,blue)
  if(f>=9&&f<15){
   const a=angle(hero,p)
   const safe=dist(hero,p)<p.r
   label(hero.x,hero.y-94,(safe?'Защита ':'Разряд ')+Math.ceil(15-f)+' с',safe?mint:yellow)
   if(!safe){
    ctx.save();ctx.translate(hero.x,hero.y);ctx.rotate(a)
    ctx.beginPath();ctx.moveTo(83,0);ctx.lineTo(59,-12);ctx.lineTo(59,12);ctx.fillStyle=blue;ctx.fill();ctx.restore()
   }
  }
 }
 for(const [j,p] of pads.entries()){
  if(Math.abs(p.y-hero.y)>height/scale*.6+130||n!==12&&Math.abs(p.x-hero.x)>width/scale*.5+130)continue
  if([4,7,14].includes(n)){
   const active=p.ready<=time
   const c=active?n===7?mint:blue:'#97a3ad'
   ring(p,c,active?n===4?'EMP':n===7?'+':'ЩИТ':String(Math.ceil(p.ready-time)))
   if(p.siren)circle(p.x,p.y,228,blue,3)
   if(p.charge)pulse(p,p.charge/2,'#ffffff')
  }
  if(n===8&&p.phase>=5){
   ring(p,p.hot?red:yellow,p.hot?'ПАР':'!')
   if(p.hot)for(let i=0;i<9;i++)circle(p.x+41*Math.sin(i*61),p.y+29*Math.cos(i)-((time*66+i*29)%65),19,'#ffdfa749')
  }
  if(n===10)ring(p,p.active?blue:'#8799a6',p.active?'+60%':'—')
  if(n===11)ring(p,area.dark?yellow:'#99b2cd88','')
  if(n===12){
   const s=j%2?-1:1
   for(let i=-1440;i<1440;i+=96)label(i+s*(time*105%96),p.y,s>0?'›››':'‹‹‹',yellow)
  }
 }
 if(hero.guard)circle(hero.x,hero.y-14,37,blue,4)
 if(hero.network)circle(hero.x,hero.y,25,blue,3)
 ctx.restore()
}
