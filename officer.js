'use strict'
function buildOfficer(T,data=officerData,ground=null){
 const root=new T.Group()
 root.userData.pose=()=>{}
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 new GLTFLoader().parse(bytes.buffer,'',asset=>{
  const model=asset.scene
  model.scale.setScalar(31.5)
  model.rotation.y=Math.PI/2
  model.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=true
   o.receiveShadow=true
   o.frustumCulled=false
   if(o.material.map)o.material.map.anisotropy=4
  })
  if(typeof fitArms==='function')fitArms(T,model,root)
  root.add(model)
  // Blender timeline: sample upper and lower body independently.
  const channels=asset.animations[0].tracks.map(track=>{
   const [name,property]=track.name.split('.')
   return {dest:model.getObjectByName(name)[property],sampler:track.createInterpolant(),
    leg:/^(Thigh|Shin|Foot)/.test(name)}
  })
  const thighs=['ThighL','ThighR'].map(name=>model.getObjectByName(name))
  const up=new T.Vector3(0,1,0)
  const rotation=new T.Quaternion()
  root.userData.pose=(cycle,gait,recoil,reload=null)=>{
   const step=cycle===null?1:2+16*(cycle%1)
   if(ground)model.position.y=31.5*T.MathUtils.lerp(ground[Math.floor(step)],ground[Math.ceil(step)],step%1)
   const frame=reload===null||recoil>0?84+6*recoil:21+60*Math.max(0,Math.min(1,reload))
   for(const {dest,sampler,leg} of channels)dest.fromArray(sampler.evaluate((leg?step:frame)/30))
   root.userData.updateArms?.(recoil>0?null:reload)
   if(cycle!==null&&gait){
    const side=Math.atan2(Math.sin(gait),Math.abs(Math.cos(gait)))
    for(const thigh of thighs){
     thigh.parent.getWorldQuaternion(rotation)
     const axis=up.clone().applyQuaternion(rotation.invert())
     thigh.quaternion.premultiply(rotation.setFromAxisAngle(axis,-side*.65))
    }
   }
  }
  root.userData.pose(null,0,0)
  root.userData.muzzle=model.getObjectByName('Muzzle')
  root.userData.loaded=true
 },error=>{root.userData.error=error;console.error(error)})
 return root
}
