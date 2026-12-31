function createWeapons(T,scene,camera,officer,crowd){
 const V=T.Vector3,up=new V(0,1,0),dummy=new T.Object3D(),tone=new T.Color()
 const sat=x=>Math.max(0,Math.min(1,x)),rand=i=>{const v=Math.sin(i*17.134+8)*43758;return v-Math.floor(v)}
 const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
 const batches=[]
 function batch(geom,material,max,order){
  const b=new T.InstancedMesh(geom,material,max)
  b.frustumCulled=false;b.count=0;b.setColorAt(0,tone);b.renderOrder=order
  batches.push(b);scene.add(b);return b
 }
 const streaks=batch(new T.CylinderGeometry(.13,1,1,6),new T.MeshBasicMaterial(add),800,4)
 const fragments=batch(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),220,0)
 const brass=batch(new T.CylinderGeometry(.69,.69,2.7,8),new T.MeshPhongMaterial({shininess:65,specular:0xffeaaa}),16,0)
 const halos=batch(new T.PlaneGeometry(),new T.ShaderMaterial({...add,
  vertexShader:'varying vec2 p;varying vec3 c;void main(){p=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;varying vec3 c;void main(){gl_FragColor=vec4(c,pow(max(0.,1.-length(p)),2.8));}'
 }),380,3)
 function emit(b,p,x,y,z,c,strength=1){
  if(b.count>=b.instanceMatrix.count)return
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
 const card=document.createElement('canvas');card.width=256;card.height=128
 const ctx=card.getContext('2d');ctx.font='italic 1000 94px Arial';ctx.textAlign='center';ctx.lineJoin='round'
 ctx.strokeStyle='#461406';ctx.lineWidth=13;ctx.fillStyle='#ffdf62'
 let shown=0
 const labelMap=new T.CanvasTexture(card);labelMap.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map:labelMap,depthWrite:false,transparent:true}));label.renderOrder=7;scene.add(label)
 const lights=[0,1].map(()=>{const l=new T.PointLight(0xff9a32,0,116,1.65);scene.add(l);return l})
 function shine(index,p,c,a){
  const l=lights[index];if(a<=l.intensity)return
  l.position.copy(p);l.position.y+=8;l.color.set(c);l.intensity=a
 }
 const gold=0xffaa32,white=0xfff6cd
 function fire(p,dir,d,seed,low){
  if(d<0)return
  const f=sat(1-d/.086)
  if(f>0){
   shine(0,p,gold,14800*f)
   glow(p,75,gold,f);glow(p,28,white,f*2)
   for(let j=0;j<10;j++){
    const a=j*2.4+seed,b=rand(j+seed)
    const end=p.clone().addScaledVector(dir,(j?4+12*b:29)*f).add(new V(0,Math.sin(a),Math.cos(a)).multiplyScalar(j?f*(6+9*b):0))
    ray(p,end,j?2.1:4.1,j%2?gold:white,f*1.6)
   }
  }
  if(d<.38&&!low){
   for(let j=0;j<4;j++)glow(p.clone().add(new V(6+j*4,32*d,Math.sin(j)*d*18)),12+61*d,0xa9b8cb,.23*sat(1-d/.38))
  }
  // Ejected brass follows a parabola and bounces once.
  const v=rand(seed),bounce=Math.max(0,d-.61),u=Math.min(d,.81)
  const shell=p.clone().add(new V(-23-(16+v*22)*u,0,7+(45+14*v)*u).applyAxisAngle(up,-Math.atan2(dir.z,dir.x)))
  shell.y=d<.61?1+(p.y-1)*(1-d/.61)+d*(.61-d)*190:1+Math.max(0,bounce*(.2-bounce)*440)
  dummy.rotation.set(16*u,seed+21*u,1.57);emit(brass,shell,1,1,1,0xffc552)
 }
 function impact(p,dir,d,kind,seed,low){
  const crit=kind===2,through=kind===3,bank=kind===4
  const c=crit?gold:through?0x46edff:bank?0xb58aff:0xff5824
  const life=crit?.66:.43,f=sat(1-d/life),hot=sat(1-d/(crit?.23:.12))
  if(crit&&d<.74){
   const value=rank('crit')===3?3:2
   if(value!==shown){
    ctx.clearRect(0,0,256,128);ctx.strokeText('×'+value,128,96);ctx.fillText('×'+value,128,96)
    labelMap.needsUpdate=true;shown=value
   }
   label.visible=true;label.position.copy(p).add(new V(5,34+25*d,0))
   label.material.opacity=sat((.74-d)*4);const w=42+11*Math.sin(Math.min(d*19,Math.PI));label.scale.set(w,w/2,1)
  }
  if(!f)return
  glow(p,crit?116:61,c,hot*1.4);glow(p,26,white,hot*2)
  shine(1,p,c,hot*(crit?20000:8900))
  const side=new V(-dir.z,0,dir.x).normalize()
  if(crit||bank){
   const radius=(crit?39:19)*(1-f**5),count=crit?4:6
   for(let j=0;j<count;j++){
    const a=j*Math.PI*2/count+(crit?.72:.16)
    const v=new V(Math.cos(a),0,Math.sin(a)),q=p.clone().addScaledVector(v,radius)
    ray(p,q,crit?4:2,c,f*f)
    ray(p,q,1.3,white,f)
    if(crit){
     const n=new V(-v.z,0,v.x)
     for(const sign of [-1,1]){
      const corner=p.clone().addScaledVector(v,radius*.38).addScaledVector(n,sign*radius*.38)
      ray(corner,q,1.6,gold,f*f)
     }
    }
   }
  }
  for(let j=0;j<(low?7:kind===0?10:21);j++){
   const k=seed*31+j,r=rand(k),vel=new V().addScaledVector(dir,through?95+r*119:(r-.52)*150).addScaledVector(side,(rand(k+5)-.5)*(through?92:183))
   vel.y=rand(k+9)*106-36
   if(crit)vel.multiplyScalar(1.43)
   const pos=p.clone().addScaledVector(vel,d*(1-.46*d))
   pos.y-=155*d*d
   if(pos.y<1)continue
   if(j%3===0&&!bank){
    dummy.rotation.set(k,d*25,d*12)
    emit(fragments,pos,1.3*f,(crit?5:3)*f,1.2*f,j%2?0xa51623:0x5c1017)
   }else{
    ray(pos,pos.clone().addScaledVector(vel,-.091*f),1.25*f,j%2?c:white,f)
    glow(pos,11*f,c,f*.76)
   }
  }
 }
 return {fire,impact,ray,glow,batches,label,lights,ctx}
}
