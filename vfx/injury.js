function createInjury(T,scene,camera,hero,crowd){
 const V=T.Vector3,Q=T.Quaternion,sat=x=>Math.min(1,Math.max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x))
 const rand=i=>{const f=Math.sin(i*322.1+32)*43157;return f-Math.floor(f)}
 const lamp=new T.PointLight(0xff5729,0,110,1.5);scene.add(lamp)
 const dummy=new T.Object3D(),color=new T.Color(),up=new V(0,1,0),side=new V(0,0,1),forward=new V(1,0,0)
 const batches=[]
 function batch(geom,material){
  const b=new T.InstancedMesh(geom,material,240)
  b.setColorAt(0,color);b.frustumCulled=false;scene.add(b);batches.push(b);return b
 }
 const flecks=batch(new T.OctahedronGeometry(),new T.MeshBasicMaterial())
 const streak=batch(new T.CylinderGeometry(.07,1,1,6),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 const glow=batch(new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:'varying vec2 p;varying vec3 c;void main(){p=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;varying vec3 c;void main(){gl_FragColor=vec4(c,pow(max(0.,1.-length(p)),2.8));}'
 }))
 function put(b,p,w,h,c,k=1){
  if(k<=0||w<=0||b.count>=b.instanceMatrix.count)return
  if(b===glow)dummy.quaternion.copy(camera.quaternion)
  if(b===flecks)dummy.rotation.set(p.y,p.x,p.z)
  dummy.position.copy(p);dummy.scale.set(w,h,w);dummy.updateMatrix()
  b.setMatrixAt(b.count,dummy.matrix);b.setColorAt(b.count++,color.set(c).multiplyScalar(k))
 }
 function line(a,b,w,c,k){
  const v=b.clone().sub(a),len=v.length()
  if(len<.01)return
  dummy.quaternion.setFromUnitVectors(up,v.normalize())
  put(streak,a.clone().lerp(b,.5),w,len,c,k)
 }
 let belt,meshes=[],bones,indices,gunStart,gunQuat
 function init(){
  hero.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
  const mesh=meshes[0];bones=Object.fromEntries(mesh.skeleton.bones.map(b=>[b.name,b]))
  indices=[[],[]]
  for(const part of meshes){
   const ids=part.geometry.attributes.skinIndex
   for(let i=0;i<ids.count;i+=3){
    const name=part.skeleton.bones[ids.getX(i)].name
    if(name==="Fresh")continue
    indices[+['Rifle','Fresh','Spent','Muzzle'].includes(name)].push([part,i])
   }
  }
  hero.position.set(-23,1,0);hero.rotation.y=0;hero.userData.pose(null,0,0);hero.updateMatrixWorld(true)
  belt=bones.Pelvis.matrixWorld.clone().invert().multiply(bones.Fresh.matrixWorld);gunStart=bones.Rifle.getWorldPosition(new V());gunQuat=bones.Rifle.getWorldQuaternion(new Q())
 }
 const v=new V()
 function bottom(group){
  hero.updateMatrixWorld(true)
  let min=Infinity
  if(group===1&&hero.userData.props){
   for(const [id,[gun,mag]] of Object.entries(hero.userData.props))if(gun.visible){
    for(const part of id==='bow'?[gun]:[gun,mag]){
     const p=part.geometry.attributes.position
     for(let i=0;i<p.count;i++)min=Math.min(min,v.fromBufferAttribute(p,i).applyMatrix4(part.matrixWorld).y)
    }
   }
   return min
  }
  for(const [mesh,i] of indices[group]){
   mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
   min=Math.min(min,v.y)
  }
  return min
 }
 function turn(bone,axis,angle){
  const local=axis.clone().applyQuaternion(bone.parent.getWorldQuaternion(new Q()).invert())
  bone.quaternion.premultiply(new Q().setFromAxisAngle(local,angle))
 }
 function animate(d,dead){
  const flinch=ease(d/.095)*(1-ease((d-.095)/.46)),fall=dead?ease((d-.09)/.81):0
  const buckle=dead?ease((d-.015)/.42)*(1-ease((d-.5)/.65)):0
  const settle=dead?Math.sin(sat((d-.9)/.24)*Math.PI):0
  hero.position.set(-23-10*flinch-28*fall,1,0)
  turn(bones.Pelvis,side,fall*1.52+.08*flinch-.08*settle)
  turn(bones.Spine,side,.37*flinch-.22*buckle)
  turn(bones.Chest,up,.37*flinch+.11*fall)
  turn(bones.Head,side,.28*flinch-.18*fall)
  for(const s of ['L','R']){
   const sign=s==='L'?1:-1
   const knee=(.54+.12*sign)*buckle+.18*flinch+.14*fall
   turn(bones['Thigh'+s],side,knee)
   turn(bones['Shin'+s],side,-2*knee)
   turn(bones['Foot'+s],side,knee)
   turn(bones['Thigh'+s],up,sign*.21*fall)
   turn(bones['Upper'+s],side,-1.03*fall)
   turn(bones['Upper'+s],up,sign*.81*fall)
   turn(bones['Fore'+s],side,-.55*fall)
  }
  if(dead&&d>0){
   hero.position.y+=.75-bottom(0)+settle*2
   const u=sat((d-.055)/.81),release=ease((d-.055)/.18)
   if(u>0){
    const rifle=bones.Rifle,parent=rifle.parent
    bones.Pelvis.updateWorldMatrix(true,false);const spare=bones.Pelvis.matrixWorld.clone().multiply(belt)
    parent.updateWorldMatrix(true,false)
    const target=gunStart.clone().add(new V(23*u,29*u-96*u*u,38*u))
    const spin=new Q().setFromAxisAngle(up,-1.5*u).multiply(new Q().setFromAxisAngle(forward,1.56*u)).multiply(gunQuat)
    rifle.position.lerp(parent.worldToLocal(target),release)
    rifle.quaternion.slerp(parent.getWorldQuaternion(new Q()).invert().multiply(spin),release)
    const floor=bottom(1),bounce=Math.max(0,1.03-d)*Math.abs(Math.sin((d-.71)*26))*10
    if(floor<.75+bounce){
     const fixed=rifle.getWorldPosition(new V());fixed.y+=.75+bounce-floor
     rifle.position.copy(parent.worldToLocal(fixed))
    }
    rifle.updateWorldMatrix(true,false)
    spare.premultiply(rifle.matrixWorld.clone().invert()).decompose(bones.Fresh.position,bones.Fresh.quaternion,bones.Fresh.scale)
   }
  }
 }
 function dust(center,d,low){
  if(d<0||d>.74)return
  const f=sat(1-d/.74)
  for(let i=0;i<(low?13:33);i++){
   const a=i*2.4,r=(1-f*f)*(18+rand(i)*32)
   const pos=center.clone().add(new V(Math.cos(a)*r,2+f*d*rand(i)*32,Math.sin(a)*r*.58))
   put(glow,pos,25+23*d,19+28*d,0xbfa693,.37*f)
   put(flecks,pos,1.55*f,1.1*f,0x645456)
  }
 }
 return {init,animate,dust,batches,lamp}
}
