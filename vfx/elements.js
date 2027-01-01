function createEffects(T,scene,camera){
 const V=T.Vector3,pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),frac=x=>x-Math.floor(x),rnd=i=>frac(Math.sin(127.1*i+18.47)*43758.54)
 const pool=[],plane=new T.PlaneGeometry(),rod=new T.CylinderGeometry(1,1,1,5),gem=new T.OctahedronGeometry(),up=new V(0,1,0)
 const lamp=new T.PointLight(0xff9234,0,205,1.6)
 scene.add(lamp)
 let n=0
 const dummy=new T.Object3D(),tone=new T.Color()
 const lines=new T.InstancedMesh(rod,new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}),512)
 const halos=new T.InstancedMesh(plane,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:'varying vec2 v;varying vec3 c;void main(){v=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;varying vec3 c;void main(){gl_FragColor=vec4(c,pow(max(0.,1.-length(v)),2.6));}'
 }),256)
 lines.renderOrder=5;halos.renderOrder=4
 for(const batch of [lines,halos]){batch.frustumCulled=false;batch.count=0;batch.setColorAt(0,tone);scene.add(batch)}
 function emit(batch,c,a){
  dummy.updateMatrix()
  batch.setMatrixAt(batch.count,dummy.matrix)
  batch.setColorAt(batch.count++,tone.set(c).multiplyScalar(cl(a)))
 }
 function mesh(g){
  let m=pool[n++]
  if(!m){
   m=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
   pool.push(m);scene.add(m);m.userData.flat=m.material
  }
  m.visible=true;m.geometry=g;m.material=m.userData.flat;m.rotation.set(0,0,0);m.renderOrder=2
  return m
 }
 const shader={
 vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec2 v;uniform float time,opacity,mode;uniform vec3 tint;
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){return .54*noise(p)+.26*noise(p*2.15)+.14*noise(p*4.4)+.06*noise(p*10.);}
 void main(){
 float r=length(v),a=pow(max(0.,1.-r),2.6);vec3 col=tint;
 if(mode>0.5&&mode<1.5){a=exp(-abs(r-.87)*50.)+.22*exp(-abs(r-.86)*12.);}
 if(mode>1.5){
 vec2 p=v*3.-vec2(0.,time*3.7);
 float f=fb(p+fb(p*1.6+time)*2.);
 float d=r+.57*(f-.5);
 if(mode<2.5){
 d=length(vec2(v.x*(1.1+.63*v.y),v.y+.16))+.95*(f-.5);
 float h=1.-smoothstep(.07,.82,d);
 col=mix(vec3(.92,.035,.002),vec3(1.,.51,.018),smoothstep(.19,.62,h));
 col=mix(col,vec3(1.,.98,.61),smoothstep(.67,1.,h));a=smoothstep(.04,.31,h);
 }else if(mode<3.5){a=(1.-smoothstep(.26,.94,d))*.84;}
 else{float h=clamp(1.25-d*.95+1.5*(f-.5)-time*.78,0.,1.);
 col=mix(vec3(.07,.052,.059),vec3(.99,.16,.012),smoothstep(.14,.46,h));
 col=mix(col,vec3(1.,.89,.38),smoothstep(.44,.94,h));a=1.-smoothstep(.63,.98,d);}
 a*=1.-smoothstep(.8,1.,r);}
 gl_FragColor=vec4(col,a*opacity);
 }`,transparent:true,depthWrite:false}
 function patch(pos,w,h,col,alpha,mode=0,time=0,floor=false){
  if(!mode&&!floor){
   dummy.position.copy(pos);dummy.scale.set(w,h,1);dummy.quaternion.copy(camera.quaternion)
   emit(halos,col,alpha);return
  }
  const m=mesh(plane)
  if(!m.userData.fx)m.userData.fx=new T.ShaderMaterial({...shader,uniforms:{time:{},opacity:{},mode:{},tint:{value:new T.Color()}}})
  m.material=m.userData.fx
  const u=m.material.uniforms
  u.tint.value.set(col);u.time.value=time;u.mode.value=mode;u.opacity.value=cl(alpha)
  m.material.blending=mode<2?T.AdditiveBlending:T.NormalBlending
  m.position.copy(pos);m.scale.set(w,h,1)
  if(floor)m.rotation.x=-pi/2
  else m.quaternion.copy(camera.quaternion)
  m.renderOrder=floor?1:mode>=2?3:4
 }
 function line(a,b,width,c,alpha){
  const vec=b.clone().sub(a),len=vec.length()
  if(len<.001)return
  const m=dummy
  m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(up,vec.normalize());m.scale.set(width,len,width);emit(lines,c,alpha)
 }
 function radial(p,i,r,y=0){return p.clone().add(new V(Math.cos(i)*r,y,Math.sin(i)*r))}
 const ice=new T.MeshPhongMaterial({color:0x69daff,emissive:0x104377,flatShading:true,shininess:12,specular:0xffffff})
 function bolt(a,b,seed,alpha,branch){
  let last=a
  const count=branch?5:13
  for(let j=1;j<=count;j++){
   let k=seed+j,pt=a.clone().lerp(b,j/count)
   if(j<count)pt=radial(pt,k*5,rnd(k)*8,(rnd(k+21)-.5)*12)
   line(last,pt,branch?.32:.83,0xedffff,alpha)
   line(last,pt,branch?.8:2.1,0x5577ff,alpha*.29)
   if(!branch){
    patch(pt,40,40,0x2545ff,.48*alpha)
    if(j%4===2)bolt(pt,radial(pt,k,22,rnd(k)*23-12),k*8,alpha*.72,true)
   }
   last=pt
  }
 }
 return function draw(kind,t,targets,muzzle,low=false,personalIce=false){
  n=0;lamp.intensity=0;lines.count=halos.count=0
  const p=targets[0],base=p.clone();base.y=1
  const color=[0xff5911,0x52dfff,0x696bff,0xff8422][kind]
  if(muzzle&&t>-.16&&t<.08){
   patch(muzzle,42,42,0xffbd63,1-cl((t+.16)*10))
   line(muzzle.clone().lerp(p,cl((t+.08)/.16)),muzzle.clone().lerp(p,cl(1+t/.16)),.88,0xffec94,1)
  }
  if(t>=0&&t<3.45){
   const fade=cl((3.45-t)*2),flash=cl(1-t*5),boom=kind===3
   lamp.color.set(color);lamp.position.copy(p);lamp.position.y+=9
   lamp.intensity=(flash*16000+(boom?19000*cl(1-t):kind===2?5000*cl(2-t):3500))*fade
   const ground=personalIce?1/3:1
   patch(p,100*ground,100*ground,0xfffbea,flash)
   patch(base,145*ground,145*ground,color,.55*fade*(kind===2?cl(2-t):1),0,0,true)
   if(kind===0||boom){
    patch(base,boom?155:67,boom?155:67,0x140f11,fade,3,0,true)
    for(let i=0;i<(low?4:8);i++){
     const a=i*2.4,f=frac(t*.92+rnd(i)),r=boom?40:11
     const foot=radial(base,a,r*(.5+rnd(i)*.56),16+f*22)
     patch(radial(foot,a,5,20+f*19),42,53,0x302b32,.44*(1-f)*fade,3,t+i)
     patch(foot,23+14*rnd(i),42+f*25,0xffffff,fade*Math.sin(pi*f)*(boom?cl(1.7-t):1),2,t+i)
     patch(foot,55,64,0xff4808,.37*fade*(boom?cl(2-t):1))
    }
    if(boom){
     const q=1-Math.exp(-5*t)
     patch(base,270*q,270*q,0xffa254,cl(1-t)*1.3,1,t,true)
     for(let i=0;i<(low?5:10);i++){
      const s=(53+rnd(i)*51)*q
      patch(radial(p,i*2.4,q*36,22*t+16*rnd(i)),s,s,color,cl((1.45-t-rnd(i)*.4)*2),4,t+i*.018)
     }
     patch(p,240,240,0xff6415,cl(1-t*1.4))
    }
   }
   if(kind===1){
    const sh=cl((t-2.15)*1.6),grow=cl(t*4)
    patch(base,127*grow*ground,127*grow*ground,color,.7*(1-sh),1,t,true)
    for(let i=0;i<16;i++){
     const a=i*2.4,L=cl(t*5-rnd(i))*(1-sh),h=(15+38*rnd(i+3))*L*(personalIce?.6:1)
     const x=radial(base,a,(14+sh*44)*ground,1+sh*(1-sh)*105)
     const end=radial(x,a,((6+11*rnd(i))*L+sh*28)*ground,h)
     const fork=radial(base,a,27*L*ground),tip=radial(fork,a+rnd(i)-.5,(15+14*rnd(i))*L*ground)
     line(base,fork,.65,color,.64*L);line(fork,tip,.45,color,.55*L)
     for(const sign of [-1,1])line(fork,radial(fork,a+sign*.71,12*L*ground),.35,color,.64*L)
     const m=mesh(gem);m.material=ice;m.position.lerpVectors(x,end,.5);m.scale.set(6*L*ground,end.distanceTo(x)*.57,5*L*ground)
     m.quaternion.setFromUnitVectors(up,end.clone().sub(x).normalize())
     patch(end,22,22,0x92ffff,L)
    }
   }
   if(kind===2){
    for(let i=1;i<targets.length;i++){
     const d=t-(i-1)*.14,s=cl((1.24-d)*2)
     if(d<0||!s)continue
     const dest=targets[i]
     bolt(targets[i-1],dest,Math.floor(t*13)*71+i*21,s,false)
     patch(dest,85,85,0x587aff,s);patch(dest,33,33,0xffffff,s)
    }
   }
   for(let i=0;i<(low?29:76);i++){
    const a=2.4*i,f=kind===0?frac(t*.64+rnd(i)):t/(.55+rnd(i)*1.1)
    if(f>=1)continue
    const radius=kind===0?10+f*17:f*(boom?150:70)*(.35+rnd(i+4))
    const y=kind===0?f*78:f*(rnd(i+13)*100-115*f)
    const v=radial(p,a,radius*ground,y)
    if(v.y<1)continue
    line(v,radial(v,a,kind===0?1:3+5*rnd(i),kind===0?3:2-6*f),.46,i%3?color:0xfffddd,fade*(1-f))
    patch(v,10,10,color,fade*(1-f))
   }
  }
  for(const batch of [lines,halos])uploadBatch(batch)
  for(let i=n;i<pool.length;i++)pool[i].visible=false
 }
}
