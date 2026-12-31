'use strict'
// Convert the prop atlas into the officer's glTF bind space, once per mesh.
let timber
function grainMap(T){
 if(timber)return timber
 const c=document.createElement('canvas');c.width=512;c.height=256
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(512,256)
 for(let j=0;j<256;j++)for(let i=0;i<512;i++){
  const w=j+6*Math.sin(i*.014+j*.03)+3*Math.sin(i*.031-j*.02)+.08*i
  const grain=Math.sin(w*1.6+Math.sin(w*.4)*4)+.48*Math.sin(w*4.3+i*.024)
  const value=i<5?255:224+grain*17+10*Math.sin(w*.15)
  pixels.data.set([value,value,value,255],(j*512+i)*4)
 }
 ctx.putImageData(pixels,0,0)
 timber=new T.CanvasTexture(c)
 return timber
}
function propMesh(T,id){
 const [raw,faces]=armsData[id].map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)))
 const view=new DataView(raw.buffer),n=raw.length/13,g=new T.BufferGeometry()
 const p=[],norm=[],col=[],uv=[],scale=1.84/842
 for(let i=0;i<n;i++){
  const k=i*13
  p.push((view.getInt16(k+2,true)/32-42)*scale,(697+view.getInt16(k+4,true)/32)*scale,view.getInt16(k,true)/32*scale)
  norm.push(view.getInt8(k+7)/126,view.getInt8(k+8)/126,view.getInt8(k+6)/126)
  const wood=id==='rifle'&&raw[k+9]>raw[k+10]*1.4
  uv.push(wood?view.getInt16(k,true)/14500:0,wood?.5+view.getInt16(k+4,true)/4096:0)
  for(let j=9;j<=11;j++)col.push((raw[k+j]/255)**2)
 }
 for(const [key,data] of Object.entries({position:p,normal:norm,color:col}))g.setAttribute(key,new T.Float32BufferAttribute(data,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(new T.BufferAttribute(new Uint16Array(faces.buffer),1))
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map:grainMap(T),vertexColors:true,metalness:.22,roughness:.5}))
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
function fitArms(T,model,root){
 const bones=['Rifle','Spent','Fresh']
 let rig
 model.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const g=o.geometry,ids=g.attributes.skinIndex,idx=g.index
  const props=new Set(o.skeleton.bones.flatMap((b,i)=>bones.includes(b.name)?[i]:[]))
  if(!props.size)return
  rig=o.skeleton
  const keep=[]
  for(let i=0;i<(idx?idx.count:ids.count);i+=3){
   const a=idx?idx.getX(i):i
   if(/^Hand[LR]$/.test(o.skeleton.bones[ids.getX(a)].name)&&/Nitrile|Fingertips|Parkerized/.test(o.material.name))continue
   if(!props.has(ids.getX(a)))keep.push(a,idx?idx.getX(i+1):i+1,idx?idx.getX(i+2):i+2)
  }
  g.setIndex(keep)
 })
 const sets={}
 for(const id of ['rifle','shotgun','lmg','bow',...(armsData.plasma?['plasma']:[])]){
  const prop=propMesh(T,id)
  if(id==='bow')sets[id]=[prop,propMesh(T,'string'),propMesh(T,'arrow')]
  else{const mag=propMesh(T,id+'Mag');sets[id]=[prop,mag,mag.clone()]}
  sets[id].forEach((part,i)=>{
   const j=rig.bones.findIndex(b=>b.name===bones[id==='bow'?0:i])
   part.name=id+'_'+bones[i]
   part.applyMatrix4(rig.boneInverses[j])
   rig.bones[j].add(part)
  })
 }
 const [,cord,shaft]=sets.bow,scale=1.84/842
 const points=cord.geometry.attributes.position,rest=points.array.slice()
 const restArrow=shaft.position.clone(),axis=new T.Vector3(0,0,1).applyQuaternion(shaft.quaternion)
 const limbs=armRig(T,model,rig,sets,scale)
 root.userData.updateArms=reload=>{
  limbs.reset()
  if(root.userData.weapon!=='bow')limbs.reload(root.userData.weapon,(reload||0)*60)
 }
 root.userData.drawBow=progress=>{
  // Short release and follow-through, reach for the string, draw and settle.
  const ease=t=>t*t*(3-2*t)
  const reach=progress<.06?0:progress<.42?ease((progress-.06)/.36):1-ease(Math.min(1,(progress-.42)/.5))
  const nock=limbs.bow(reach,progress)
  const travel=((progress<.42?90+140*ease(Math.min(1,progress/.09)):nock)-80)*scale
  for(let i=0;i<points.count;i++)points.setZ(i,rest[3*i+2]+(rest[3*i+2]<150*scale?travel:0))
  points.needsUpdate=true
  shaft.visible=progress>=.42
  shaft.position.copy(restArrow).addScaledVector(axis,travel)
 }
 const tip=new T.Object3D()
 tip.position.set(-42*scale,697*scale,475*scale)
 sets.lmg[0].add(tip)
 const ionTip=new T.Object3D()
 ionTip.position.set(-42*scale,698*scale,468*scale)
 sets.plasma?.[0].add(ionTip)
 const muzzle=model.getObjectByName('Muzzle')
 root.userData.props=sets
 root.userData.arm=id=>{
  root.userData.weapon=id
  root.userData.muzzle=id==='plasma'?ionTip:id==='lmg'?tip:muzzle
  for(const key in sets)for(const m of sets[key])m.visible=key===id
 }
 root.userData.arm('rifle')
}
// Model-space, fixed-length limbs. The old clip drives only the chest, rifle and magazines.
function armRig(T,model,rig,sets,scale){
 const V=T.Vector3,Q=T.Quaternion
 const pos=o=>model.worldToLocal(o.getWorldPosition(new V())).divideScalar(scale)
 const basis=()=>model.getWorldQuaternion(new Q())
 const worldQ=b=>basis().invert().multiply(b.getWorldQuaternion(new Q()))
 const localQ=(b,q)=>b.quaternion.copy(worldQ(b.parent).invert().multiply(q))
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const ramp=(a,b,t)=>smooth((t-a)/(b-a))
 const index=b=>rig.bones.indexOf(b)
 const rest=b=>rig.boneInverses[index(b)].clone().invert()
 const bind=b=>new Q().setFromRotationMatrix(rest(b))
 const point=b=>new V().setFromMatrixPosition(rest(b)).divideScalar(scale)
 const sides={}
 for(const side of ['L','R']){
  const [u,f,h]=['Upper','Fore','Hand'].map(k=>model.getObjectByName(k+side))
  const A=point(u),B=point(f),C=point(h)
  // Match limb proportions on both sides before binding the roll joint.
  const a=162,b=152
  const oldB=B.clone(),oldC=C.clone()
  B.sub(A).setLength(a).add(A)
  C.sub(oldB).setLength(b).add(B)
  for(const [bone,p] of [[f,B],[h,C]]){
   const inv=rig.boneInverses[index(bone)]
   inv.invert().setPosition(p.clone().multiplyScalar(scale)).invert()
  }
  const roll=new T.Bone()
  roll.name='ForearmTwist'+side
  f.add(roll)
  rig.bones.push(roll);rig.boneInverses.push(rig.boneInverses[index(f)].clone())
  sides[side]={u,f,h,A,B,C,a,b,oldB,oldC,roll,uq:bind(u),fq:bind(f),hq:bind(h)}
 }
 rig.boneMatrices=new Float32Array(16*rig.bones.length)
 // Transfer the distal part of each forearm to a dedicated pronation bone.
 const v=new V()
 model.traverse(o=>{
  if(!o.isSkinnedMesh||o.skeleton!==rig)return
  const {skinIndex:ids,skinWeight:w,position:p}=o.geometry.attributes
  for(const {u,f,h,roll,A,B,C,oldB,oldC} of Object.values(sides)){
   const top=oldB.clone().sub(A),bottom=oldC.clone().sub(oldB)
   const de=B.clone().sub(oldB),dw=C.clone().sub(oldC)
   const arm=index(u),fore=index(f),hand=index(h)
   const rel=new V()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).divideScalar(scale)
    const t=Math.max(0,Math.min(1,rel.copy(v).sub(A).dot(top)/top.lengthSq()))
    const s=Math.max(0,Math.min(1,rel.copy(v).sub(oldB).dot(bottom)/bottom.lengthSq()))
    let e=0,r=0
    for(let k=i*4;k<i*4+4;k++){
     const id=ids.array[k],weight=w.array[k]
     if(id===arm)e+=t*weight
     if(id===fore){e+=(1-s)*weight;r+=s*weight}
     if(id===hand)r+=weight
    }
    if(e||r){v.addScaledVector(de,e).addScaledVector(dw,r).multiplyScalar(scale);p.setXYZ(i,v.x,v.y,v.z)}
   }
   const axis=C.clone().sub(B),len=axis.length();axis.normalize()
   const src=index(f),dst=index(roll)
   for(let i=0;i<p.count;i++){
    const j=i*4
    for(let k=j;k<j+4;k++)if(ids.array[k]===src&&w.array[k]>0){
     const t=v.fromBufferAttribute(p,i).divideScalar(scale).sub(B).dot(axis)/len
     const blend=ramp(.23,.94,t)
     if(!blend)continue
     const free=w.array[j+3]===0?j+3:-1
     if(free>k&&blend<1){
      ids.array[free]=dst;w.array[free]=w.array[k]*blend;w.array[k]*=1-blend
     }else if(blend>.5)ids.array[k]=dst
    }
   }
  }
 })
 function reset(){
  for(const {roll} of Object.values(sides))roll.quaternion.identity()
 }
 function solve(side,target,pole,grip,handRot,extension=0){
  const {u,f,h,A,B,C,a,b,roll,uq,fq,hq}=sides[side]
  const shoulder=pos(u),direction=target.clone().sub(shoulder)
  const fore=b+extension,d=Math.max(Math.abs(a-fore)+.1,Math.min(a+fore-.1,direction.length()))
  direction.normalize()
  const run=(a*a-fore*fore+d*d)/(2*d)
  const bend=pole.clone().sub(shoulder)
  bend.addScaledVector(direction,-bend.dot(direction)).normalize()
  const elbow=shoulder.clone().addScaledVector(direction,run).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-run*run)))
  const along=shoulder.clone().addScaledVector(direction,d).sub(elbow).normalize()
  const upper=elbow.clone().sub(shoulder).normalize()
  const rot=(from,to)=>new Q().setFromUnitVectors(from.normalize(),to)
  // Use the bind offsets, never a translated wrist from a sampled animation.
  f.position.copy(B).sub(A).multiplyScalar(scale).applyQuaternion(uq.clone().invert())
  h.position.copy(C).sub(B).multiplyScalar(scale).applyQuaternion(fq.clone().invert())
  localQ(u,rot(B.clone().sub(A),upper).multiply(uq))
  const lower=rot(C.clone().sub(B),along)
  localQ(f,lower.clone().multiply(fq))
  const goal=grip.clone().applyQuaternion(handRot).normalize()
  const palm=rot(goal,along).multiply(handRot)
  const delta=palm.clone().multiply(lower.invert())
  const twist=2*Math.atan2(delta.x*along.x+delta.y*along.y+delta.z*along.z,delta.w)
  const spin=Math.atan2(Math.sin(twist),Math.cos(twist))
  roll.quaternion.setFromAxisAngle(new V(0,1,0),spin*.85)
  localQ(h,palm.multiply(hq))
 }
 const gloves={}
 for(const side of ['L','R'])gloves[side]=makeGlove(T,sides[side].h,side,scale)
 const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
 const rot=(axis,r)=>new Q().setFromAxisAngle(axis,r)
 // A grip is defined by a point on the moving object and a palm-local contact.
 function hold(side,contact,offset,orientation,pole,curl,hook=false,wide=0,trigger=false){
  const wrist=contact.clone().sub(offset.applyQuaternion(orientation))
  const {root,pose}=gloves[side]
  const {h}=sides[side]
  solve(side,wrist,pole,side==='R'?new V(27,10,37):new V(-34,19,17),new Q())
  root.quaternion.copy(worldQ(h).invert().multiply(orientation))
  pose(curl,hook,wide,trigger)
 }
 const shoulderR=sides.R.u,neutral=shoulderR.position.clone()
 function shoulder(offset){
  shoulderR.position.copy(neutral).add(offset.multiplyScalar(scale).applyQuaternion(worldQ(shoulderR.parent).invert()))
 }
 function reload(id,t){
  shoulder(new V())
  const [gun,spent,fresh]=sets[id]
  const at=(part,x,y,z)=>model.worldToLocal(part.localToWorld(new V(x,y,z).multiplyScalar(scale))).divideScalar(scale)
  const relative=part=>worldQ(part)
  const box=id==='lmg',width=box?1:(id==='shotgun'||id==='plasma')?.14:0
  const socket=part=>at(part,-42,697-(box?62:(id==='shotgun'||id==='plasma')?47:54),id==='rifle'?258:box?256:251)
  const home=at(gun,-42,693,304)
  const leave=ramp(0,12,t),returning=ramp(52,60,t),onMag=leave-returning
  const switchMag=ramp(23.5,32.5,t),belt=ramp(21,34,t)*(1-ramp(35,49,t))
  const target=socket(spent).lerp(socket(fresh),switchMag)
  target.lerp(home,1-onMag)
  target.y-=Math.sin(Math.PI*onMag)*56
  target.x+=Math.sin(Math.PI*switchMag)*45+Math.sin(Math.PI*onMag)*26
  const pole=new V(172,560,104).lerp(new V(214,556,-68),belt)
  const support=relative(gun).multiply(new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(new V(0,-1,0),new V(0,0,1),new V(-1,0,0))))
  const magRot=relative(spent).slerp(relative(fresh),switchMag)
  const grasp=support.slerp(magRot,onMag)
  const curl=1-ramp(0,5,t)+ramp(9,14,t)-ramp(23,26,t)+ramp(30,33,t)-ramp(51,55,t)+ramp(56,60,t)
  const gap=(1-curl)*10
  const off=new V(-26,0,20).lerp(new V(-23-18*width,0,18-19*width),onMag)
  off.x-=gap
  hold('R',at(gun,-42,660,206),new V(23,0,21),relative(gun).multiply(rot(X,-.12)),new V(-185,557,70),1,false,0,true)
  hold('L',target,off,grasp,pole,curl,false,width*onMag)
 }
 function bow(reach,progress){
  // Shoulder girdle retracts as the elbow opens sideways along the ribs.
  const draw=1-reach
  const x=-64,y=691,nock=230-140*draw
  shoulder(new V(9*draw,5*draw,14-40*draw))
  const rifle=model.getObjectByName('Rifle')
  rifle.position.copy(rifle.parent.worldToLocal(model.localToWorld(new V(x,y-12,28).multiplyScalar(scale))))
  hold('L',new V(x,y-19,306),new V(-22,0,21),new Q(),new V(155,607,146),1)
  const pinch=1-ramp(0,.055,progress)+ramp(.32,.42,progress)
  const aim=rot(Y,.18+.68*draw)
  const release=ramp(0,.065,progress)*(1-ramp(.065,.19,progress))
  const touch=new V(x-14*(1-pinch)-release*9,y,nock-10*release)
  hold('R',touch,new V(12,10,46),aim,new V(-265,622+52*draw,-35-55*draw),pinch,true)
  return nock
 }
 return {reload,bow,reset}
}
// Finger skeleton in wrist space. Each joint drives the two neighbouring rings
// of one continuous surface, so flexion does not open gaps between phalanges.
function makeGlove(T,hand,side,unit){
 const sign=side==='L'?-1:1,root=new T.Group()
 root.name='Glove'+side;hand.add(root);root.scale.setScalar(unit)
 const N=12,verts=[],colors=[],faces=[],leather=[.025,.022,.023],trim=[.074,.089,.108],skin=[.58,.27,.15]
 const sin=[],cos=[]
 for(let i=0;i<N;i++){sin.push(Math.sin(i*Math.PI/6));cos.push(Math.cos(i*Math.PI/6))}
 function ring(color,first=false){
  const k=verts.length/3
  for(let i=0;i<N;i++){
   verts.push(0,0,0);colors.push(...color)
   if(!first){
    const a=k+i,b=k+(i+1)%N
    faces.push(a-N,b-N,a,b-N,b,a)
   }
  }
  return k
 }
 const palm=[
  [-17,0,.1,.1,leather],[-15,0,10,10,leather],[-11,0,15,15,leather],[-6,0,17,17,leather],[-2,0,17,17,leather],
  [5,0,14,17,leather],[15,1,13,20,leather],[24,3,11,21,leather],[30,4,10,20,leather],
  [35,5,8,19,leather],[39,6,6,17,leather],[41,6,.2,.3,leather]]
 for(const [z,x,r,w,c] of palm){
  const k=ring(c,z===-17)
  for(let i=0;i<N;i++)verts.splice(3*(k+i),3,sign*x+r*cos[i],w*sin[i],z)
 }
 // Seat the wristband on the forearm, independent of the palm roll.
 const band=new T.Mesh(new T.CylinderGeometry(19,20,13,24),new T.MeshStandardMaterial({color:0x263344,roughness:.7}))
 band.name='Cuff'+side
 band.position.y=143*unit
 band.scale.setScalar(unit)
 hand.parent.add(band)
 const fingers=['Index','Middle','Ring','Little','Thumb'].map((name,j)=>{
  const thumb=j===4,len=[[16,12,10],[17,13,10],[16,12,10],[13,10,9],[17,14,12]][j]
  const joints=[]
  for(let a=0;a<4;a++){
   const b=new T.Bone()
   b.name=name+side+['Base','Middle','Distal','Tip'][a]
   if(a)b.position.z=len[a-1]
   else b.position.set(sign*(thumb?8:5),thumb?9:15-j*10,thumb?6:j===3?31:35)
   ;(a?joints[a-1]:root).add(b);joints.push(b)
  }
  const rings=[[-.34,1.1],[0,1.15],[.29,1.13],[.38,1.12],[.39,1],[.85,.94],[1,1],[1.18,.92],[1.78,.85],[2,.89],[2.24,.83],[2.75,.78],[2.96,.62],[3.1,.37],[3.16,.025]].map(([t,r],i)=>({
   k:ring(i<4?leather:skin,i===0),t,r:r*[4.6,4.7,4.5,4,5.6][j]}))
  return {joints,rings}
 })
 const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(verts,3)
 p.setUsage(T.DynamicDrawUsage);g.setAttribute('position',p)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(faces)
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide}))
 mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
 const cache=[],v=new T.Vector3(),nextPoint=new T.Vector3(),q=new T.Quaternion(),other=new T.Quaternion(),m=new T.Matrix4()
 function pose(curl,hook,wide,trigger){
  const key=[curl,hook,wide,trigger]
  if(key.every((x,i)=>cache[i]===x))return
  key.forEach((x,i)=>cache[i]=x)
  for(let j=0;j<5;j++){
   const {joints,rings}=fingers[j],thumb=j===4
   const c=hook&&j===3?.48+.42*curl:curl
   const closed=thumb?(hook?[.55,.18,-.34]:[2.02+.98*wide,1.5+1.53*wide,.87+1.97*wide]):
    hook?[.08,1.46,2.95]:trigger&&j===0?[.21,.46,1.3]:
    [.58-.24*wide,1.55-.18*wide,2.58-.53*wide]
   const open=thumb?[1.39,1.23,.9]:[-.17,.04,.32]
   let yaw=0
   for(let a=0;a<4;a++){
    const bone=joints[a]
    const angle=a===3?yaw:sign*(open[a]+(closed[a]-open[a])*c)
    bone.rotation.set(a?0:thumb?(hook?-.21:-.16):(j-1.5)*.064*(1-c),angle-yaw,0,'YXZ')
    yaw=angle;bone.updateMatrix()
    if(a)bone.matrixWorld.multiplyMatrices(joints[a-1].matrixWorld,bone.matrix)
    else bone.matrixWorld.copy(bone.matrix)
   }
   for(const {k,t,r} of rings){
    const a=Math.max(0,Math.min(2,Math.floor(t))),d=t-a
    const here=joints[a].matrixWorld,next=joints[a+1].matrixWorld
    v.setFromMatrixPosition(here).lerp(nextPoint.setFromMatrixPosition(next),d)
    q.setFromRotationMatrix(here)
    if(d>.74)q.slerp(other.setFromRotationMatrix(next),(d-.74)*1.92)
    if(d<.26&&a)q.slerp(other.setFromRotationMatrix(joints[a-1].matrixWorld),(.26-d)*1.92)
    const e=m.makeRotationFromQuaternion(q).elements
    for(let i=0;i<N;i++){
     const x=r*cos[i],y=r*sin[i]
     p.setXYZ(k+i,v.x+x*e[0]+y*e[4],v.y+x*e[1]+y*e[5],v.z+x*e[2]+y*e[6])
    }
   }
  }
  p.needsUpdate=true;g.computeVertexNormals()
 }
 return {root,pose}
}
