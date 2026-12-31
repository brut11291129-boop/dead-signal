'use strict'
// Independent live version of the instanced primitives from sss.js.
function makeLiveSSS(T,scene,camera){
 let low=false
 const V=T.Vector3,up=new V(0,1,0),dummy=new T.Object3D(),tone=new T.Color()
 const sat=x=>Math.max(0,Math.min(1,x)),rand=i=>{const v=Math.sin(i*17.134+8)*43758;return v-Math.floor(v)}
 const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
 const batches=[]
 function batch(geom,material,max,order){
  const b=new T.InstancedMesh(geom,material,max)
  b.frustumCulled=false;b.count=0;b.setColorAt(0,tone);b.renderOrder=order
  batches.push(b);scene.add(b);return b
 }
 const streaks=batch(new T.CylinderGeometry(.13,1,1,6),new T.MeshBasicMaterial(add),2400,4)
 const halos=batch(new T.PlaneGeometry(),new T.ShaderMaterial({...add,
  vertexShader:'varying vec2 p;varying vec3 c;void main(){p=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;varying vec3 c;void main(){gl_FragColor=vec4(c,pow(max(0.,1.-length(p)),2.8));}'
 }),640,3)
 function emit(b,p,x,y,z,c,strength=1){
  if(strength<=0||b.count>=b.instanceMatrix.count)return
  dummy.position.copy(p);dummy.scale.set(x,y,z);dummy.updateMatrix()
  b.setMatrixAt(b.count,dummy.matrix);b.setColorAt(b.count++,tone.set(c).multiplyScalar(strength))
 }
 function glow(p,size,c,a){
  dummy.quaternion.copy(camera.quaternion);emit(halos,p,size,size,1,c,a)
 }
 function ray(p,q,w,c,a=1){
  const d=q.clone().sub(p),len=d.length()
  if(len<.01||a<=0)return
  dummy.quaternion.setFromUnitVectors(up,d.normalize())
  emit(streaks,p.clone().lerp(q,.5),w,len,w,c,a)
 }
 const gold=0xffaa32,white=0xfff6cd
 const ice=batch(new T.OctahedronGeometry(),new T.MeshPhongMaterial({flatShading:true,shininess:85,specular:0xbfffff,emissive:0x12304d}),260,1)
 const floor=batch(new T.PlaneGeometry(),halos.material,250,2)
 const pi=Math.PI,tau=2*pi,offset=(p,x,y,z)=>new V(p.x+x,p.y+y,p.z+z)
 const radial=(p,r,a,h=0)=>offset(p,r*Math.cos(a),h,r*Math.sin(a))
 const ground=p=>new V(p.x,.95,p.z)
 const cyan=0x44eaff,blue=0x527aff,hot=0xff5214,pink=0xff408a
 function reflect(p,r,c,a){dummy.rotation.set(-pi/2,0,0);emit(floor,ground(p),r,r,1,c,a)}
 function strand(a,b,w,c,f){
  ray(a,b,w,c,f);ray(b,a,w,c,f)
 }
 function curve(fn,n,w,c,f){
  if(f<=0)return
  let a=fn(0)
  for(let i=1;i<=n;i++){const b=fn(i/n);strand(a,b,w,c,f);a=b}
 }
 function ring(p,r,w,c,f,start=0,len=tau){
  curve(u=>radial(p,r,start+u*len),48,w,c,f)
 }
 function bolt(a,b,d,k,c,f){
  if(f<=0)return
  const seed=Math.floor(d*16)+k*37
  let p=a
  for(let j=1;j<=11;j++){
   const h=Math.sin(pi*j/11),i=seed+j*39
   const q=a.clone().lerp(b,j/11).add(new V(rand(i)-.5,rand(i+9)-.2,rand(i+13)-.5).multiplyScalar(h*18))
   strand(p,q,2,c,f*.72);strand(p,q,.59,white,f*1.6);glow(q,20,c,f*.45)
   if(j===5||j===8)ray(q,offset(q,rand(i)*32-16,9,rand(i+2)*32-16),.86,c,f)
   p=q
  }
 }
 function sparks(p,d,c,n,r,life=.84){
  if(d<0||d>life)return
  const f=1-d/life
  for(let i=0;i<(low?Math.ceil(n*.48):n);i++){
   const a=i*2.4,v=r*(.36+rand(i)*.83),vel=new V(Math.cos(a)*v,rand(i+4)*125-18,Math.sin(a)*v)
   const q=p.clone().addScaledVector(vel,d*(1-.35*d));q.y-=d*d*155
   if(q.y<0)continue
   const col=i%4?c:white
   ray(q,q.clone().addScaledVector(vel,-.083*f),1.25*f,col,f*1.5)
   glow(q,12*f,col,f)
  }
 }
 function frost(p,d,h,k){
  if(d<0||d>1.45)return
  const f=sat(d*8)*sat((1.45-d)*3)
  for(let j=0;j<4;j++){
   const a=j*1.57+k,r=7+rand(k+j)*6
   const q=radial(ground(p),r,a,h*f*(.35+.24*rand(k+j)))
   dummy.rotation.set(Math.sin(a)*.38,a,-Math.cos(a)*.38)
   emit(ice,q,5*f,q.y,6*f,j%2?0x83ddff:0x489cfa)
   glow(q,27,cyan,.48*f)
  }
  reflect(p,68,blue,.8*f)
 }
 function blast(p,d,r,c){
  if(d<0||d>1.1)return
  const f=sat(1-d/1.1),a=sat(1-d/.53)
  glow(p,r*1.8,c,a*1.6);glow(p,r*.67,white,a*a*2)
  reflect(p,r*2.8,c,f)
  reflect(p,r*1.6,c,a)
  ring(ground(p),r*(1-a**3),2.3*a+.16,c,f)
  sparks(p,d,c,45,r*2.7)
 }
 function flame(p,d,k){
  if(d<0||d>1.65)return
  const f=sat((1.65-d)*2.1)
  for(let j=0;j<12;j++){
   const t=(rand(j+k)+d*1.9)%1
   const q=radial(p,10*(1-t),j*2.4+d*3,40*t)
   glow(q,(29-18*t)*f,j%3?hot:gold,(1-t)*f)
   ray(q,offset(q,4*Math.sin(j+d*14),14*f,2),2.4*(1-t),j%3?hot:gold,f)
  }
 }
 const point=(e,h=33)=>new V(e.x,e.h??h,e.y)
 function show(event){
  const {key}=event,d=time-event.begin
  const p=point(event),targets=event.targets?.map(q=>point(q))
  if(key==='web')targets.sort((a,b)=>Math.atan2(a.z-p.z,a.x-p.x)-Math.atan2(b.z-p.z,b.x-p.x))
  const f=sat(1-d/.51),g=sat(1-d/.78)
  if(key==='plasma'){
   blast(p,d,105,hot)
   for(let j=0;j<7;j++){
    const a=j*tau/7+d*2,q=radial(ground(p),72,a)
    bolt(offset(p,0,45*f,0),q,d,j,j%2?pink:gold,f)
    flame(q,d-.12,j)
   }
   for(let j=0;j<4;j++)curve(u=>{
    const a=u*tau+j,r=64*(1-g**6)
    return radial(p,r*Math.cos(a),j*pi/4+d*2,r*Math.sin(a))
   },32,2,j%2?hot:pink,g)
  }else if(key==='blizzard'){
   targets.forEach((q,i)=>{
    const age=d-i*.025
    if(age<0)return
    bolt(i?targets[i-1]:p,q,age,i,blue,sat(1-age/.48))
    frost(q,age,40,i)
   })
   for(let j=0;j<6;j++){
    const a=j*pi/3,r=47*sat(d*6),q=radial(p,r,a,38)
    strand(offset(p,0,38,0),q,1.7,cyan,g)
    for(const s of [-1,1])strand(radial(p,r*.57,a,38),radial(q,r*.37,a+2*s),1.2,white,g)
   }
  }else if(key==='coil'){
   targets.forEach((q,i)=>bolt(p,q,d,i,cyan,f))
   const a=event.angle
   curve(u=>{const v=u*tau*2+d*9
    return radial(radial(p,30*u-15,a),13*Math.cos(v),a+pi/2,13*Math.sin(v))
   },32,1.5,cyan,f)
   glow(p,60,cyan,f)
  }else if(key==='web'){
   targets.forEach((q,i)=>{
    bolt(p,q,d,i,0xb265ff,f)
    const r=targets[(i+1)%targets.length]
    if(targets.length>2)for(let n=1;n<=3;n++){
     const a=p.clone().lerp(q,n/3),b=p.clone().lerp(r,n/3)
     curve(u=>a.clone().lerp(b,u).lerp(p,.14*Math.sin(pi*u)),6,1.2,0xc58cff,f)
    }
    ring(ground(q),14,1.4,pink,f);glow(q,46,0xad60ff,f)
   })
  }else if(key==='steam'){
   const r=85*(1-f**3)
   glow(p,75,white,f*f);sparks(p,d,cyan,28,187)
   for(let n=0;n<2;n++){
    const col=n?cyan:hot,a=n*pi+d*4
    ring(ground(p),r,2.4,col,g,a,pi)
    curve(u=>radial(p,r*(.36+.65*u),a+u*3.1,15*u),36,2.8,col,g)
    for(let i=0;i<16;i++){
     const q=radial(p,r,a+i*pi/16)
     glow(q,38,col,.65*g);reflect(q,52,col,.5*g)
    }
   }
  }else if(key==='lava'){
   blast(p,d*1.6,70,hot)
   for(let i=0;i<6;i++){
    const q=radial(ground(p),59*sat(d*7),i*2.4)
    curve(u=>ground(p).lerp(q,u).add(new V(0,0,5*Math.sin(16*u+i)*Math.sin(pi*u))),9,1.5,i%2?hot:gold,g)
    flame(q,d*2.1,i)
   }
  }else if(key==='meteor'){
   // Damage happens immediately. Only the falling trail and afterglow are delayed.
   const a=offset(p,-145,184,-45)
   const head=a.clone().lerp(p,sat(d/.105))
   ray(head,a,9,hot,f*f);ray(head,a,4,gold,f*f)
   glow(head,48,gold,f);blast(p,d*1.65,65,gold);flame(ground(p),d*2.3,1)
  }else if(key==='shard'){
   ring(ground(p),90*sat(d*6),1.6,cyan,f)
   for(let j=0;j<6;j++)frost(radial(p,23+j*7,j*2.4),d*1.7-j*.027,28+j*4,j)
   sparks(p,d,cyan,21,155)
  }else if(key==='avalanche'){
   const r=190*sat(d/.32),a=sat(1-d/.47)
   ring(ground(p),r,3,cyan,a);ring(ground(p),r*.92,1,white,a)
   for(let i=0;i<36;i++){
    const q=radial(ground(p),r,i*tau/36)
    glow(q,56,cyan,a*.66)
    if(i%3===0)frost(q,d*3.1,17+rand(i)*20,i)
    const x=radial(q,rand(i)*26,i,rand(i+6)*55)
    ray(x,radial(x,10,i*tau/36),1.7,white,a)
   }
  }
 }
 function render(economy){
  low=economy
  for(const b of batches)b.count=0
  for(const b of bullets)if(b.sssStart){
   const q=point(b),a=point(b.sssStart),col=b.over?pink:b.sssColor
   strand(a,q,2,col,.78);strand(a,q,.64,white,1)
   glow(q,32,col,1.5)
   for(let j=1;j<=4;j++)glow(a.clone().lerp(q,j/5),23,col,.36)
  }
  let count=0
  for(let i=roundFX.length-1;i>=0;i--){
   const e=roundFX[i]
   if(e.type==='sssTrace'){
    const f=sat(1-(time-e.begin)/.18),q=point(e)
    strand(point(e.origin),q,1.65,e.col,f*.73);glow(q,31,e.col,f)
   }else if(e.type==='sss'&&e.key!=='overload'&&count++<18)show(e)
  }
  for(const b of batches)b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true
 }
 return render
}
