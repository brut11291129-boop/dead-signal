function createCity(overlay){
 const T=window.THREE
 const surface=document.createElement('canvas')
 const mobile=matchMedia('(pointer:coarse)').matches
 const gl=surface.getContext('webgl2',{antialias:!mobile,alpha:false})
 if(!T||!gl)return null
 const renderer=new T.WebGLRenderer({canvas:surface,context:gl})
 overlay.before(surface)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,3600)
 scene.background=new T.Color(0x101b2c)
 scene.add(new T.HemisphereLight(0xc2dcff,0x736465,1.48))
 const moon=new T.DirectionalLight(0xc0d8ff,2.1)
 scene.add(moon,moon.target)
 renderer.shadowMap.enabled=!mobile
 renderer.shadowMap.type=T.PCFShadowMap
 moon.castShadow=!mobile
 moon.shadow.mapSize.set(1536,1536)
 Object.assign(moon.shadow.camera,{left:-720,right:720,top:720,bottom:-720,near:1,far:2400})
 moon.shadow.normalBias=.65
 moon.shadow.bias=-.00015
 const temp=new T.Object3D(),color=new T.Color()
 const cube=castForm(T,.16),round=new T.SphereGeometry(.5,18,12)
 function batch(geometry,material,count,shadow=true){
  const mesh=new T.InstancedMesh(geometry,material,count)
  mesh.count=0;mesh.castShadow=shadow;mesh.receiveShadow=shadow
  mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
 }
 const matte=enamel(T)
 const neon=new T.MeshBasicMaterial()
 renderer.localClippingEnabled=true
 const people=batch(round,matte,6000)
 const gear=batch(cube,matte,4000)
 const lit=batch(cube,neon,1200,false)
 const shade=batch(round,new T.MeshBasicMaterial({transparent:true,opacity:.43,depthWrite:false}),450,false)
 function part(mesh,x,h,z,w,t,d,tint,yaw=0,tilt=0){
  temp.position.set(x,h,z)
  temp.rotation.set(0,-yaw,tilt,'YXZ')
  temp.scale.set(w,t,d)
  temp.updateMatrix()
  mesh.setMatrixAt(mesh.count,temp.matrix)
  mesh.setColorAt(mesh.count++,color.set(tint))
 }
 const texture=new T.TextureLoader().load(streetImage)
 const pool=Array.from({length:mobile?2:5},()=>{
  const light=new T.PointLight(0xffffff,0,240,1.6)
  scene.add(light);return light
 })
 // Elliptical sections describe the silhouette along each bone.
 function sculpt(rows,segments=12){
  const vertices=[],faces=[]
  rows.forEach(([h,x,r,w],j)=>{
   for(let i=0;i<segments;i++){
    const a=TAU*i/segments
    vertices.push(x+r*Math.cos(a),h,w*Math.sin(a))
    if(j){
     const u=(j-1)*segments+i,v=(j-1)*segments+(i+1)%segments
     faces.push(u,u+segments,v,v,u+segments,v+segments)
    }
   }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(faces);geometry.computeVertexNormals()
  return geometry
 }
 const fabric=new T.MeshPhongMaterial({shininess:12,specular:0x151414})
 const jacket=batch(sculpt([[0,0,0,0],[1,0,5,7],[4,0,6,8],[7,0,5,7],[13,1,6,9],[17,1,5,10],[19,1,4,7],[21,1,0,0]]),fabric,220)
 const face=batch(sculpt([[0,2,0,0],[1,2,3,3],[4,1,5,4.4],[6,0,5,4.7],[9,0,4.3,4],[11,0,0,0]]),fabric,220)
 const limb=batch(sculpt([[-.58,0,0,0],[-.47,0,.34,.34],[-.24,.04,.45,.47],[.16,0,.52,.52],[.42,0,.47,.47],[.56,0,.26,.26],[.59,0,0,0]],8),fabric,1900)
 const axis=new T.Vector3(0,1,0),bone=new T.Vector3()
 const coats=[0xa34c3b,0x596573,0x5c705b,0x77445a,0x474359,0x6d5f4b]
 const crowd=buildInfected(T,scene,hordeData)
 const tactical=buildOfficer(T,tacticalData,tacticalGround)
 const officer=tactical
 const muzzlePosition=new T.Vector3()
 scene.add(officer)
 const rim=new T.PointLight(0xffb76b,640,45,1.5)
 scene.add(rim)
 function enemyScale(e){return e.big?(e.kind===1?1.65:e.kind===2?2.1:1.85):e.runner?.97:e.tough?1.29:1.11}
 function character(e){
  const player=e===hero
  const a=player?hero.a:e.cast?.angle??angle(e,hero)
  const size=player?1.26:enemyScale(e)
  const ca=Math.cos(a)*size,sa=Math.sin(a)*size
  function piece(mesh,x,y,z,w,h,d,c,tilt=0){
   part(mesh,e.x+x*ca-z*sa,y*size,e.y+x*sa+z*ca,w*size,h*size,d*size,c,a,tilt)
  }
  function segment(p,q,r,tint){
   const x=q[0]-p[0],z=q[2]-p[2]
   bone.set(x*ca-z*sa,(q[1]-p[1])*size,x*sa+z*ca)
   temp.position.set(e.x+p[0]*ca-p[2]*sa,p[1]*size,e.y+p[0]*sa+p[2]*ca).addScaledVector(bone,.5)
   temp.scale.set(r*size,bone.length(),r*size)
   temp.quaternion.setFromUnitVectors(axis,bone.normalize())
   temp.updateMatrix()
   limb.setMatrixAt(limb.count,temp.matrix)
   limb.setColorAt(limb.count++,color.set(tint))
  }
  const moving=player?keys.size||stick:Math.abs(e.vx)+Math.abs(e.vy)>1
  const phase=moving?Math.sin(time*(player?13:8)+(e.phase||0)):0
  const gait=player?Math.atan2(hero.dy||0,hero.dx||0)-a:0
  if(player){
   officer.userData.arm?.(hero.weapon)
   officer.position.set(e.x,1,e.y)
   officer.rotation.y=-a
   officer.scale.setScalar(size)
   const cycle=hero.dx||hero.dy?time*2.15:null
   // Let the last shot settle before the support hand leaves the gun.
   const change=hero.reload>0?1-hero.reload/(hero.reloadDuration-1/12):null
   officer.userData.pose(cycle,gait,recoil,change)
   if(usingBow())officer.userData.drawBow?.(drawProgress())
   rim.position.set(e.x-9,76,e.y-16)
   piece(shade,0,.5,0,27,1,19,0x050812)
   return
  }
  if(crowd.loaded){
   const facing=e.prep>0||e.rush>0?e.direction:a
   crowd.put(e.big?(e.kind===1?1:2):e.tough?1:0,e.x,e.y,facing,size,e.kind===1&&e.cast?20+17*clamp((time-e.cast.start-.4)/.8,0,1):infectedPose(e,time),e)
   if(!mobile||Math.abs(e.x-hero.x)<camera.right+15*size&&Math.abs(e.y-hero.y)<camera.top/.866+16*size)
    piece(shade,0,.5,0,27,1,19,0x050812)
   return
  }
  const bob=Math.abs(phase)*1.6
  const id=player?0:Math.floor(e.phase*11)
  const coat=player?0x285ac0:e.flash?0xffddaa:e.slow?0x338eb1:e.big?0xa63327:coats[id%6]
  const skin=player?0xd8986e:id%2?0xa5a08c:0x859485
  const pants=player?0x303038:id%3?0x303541:0x493832
  const lean=player?.17: .3+.12*Math.sin(e.phase*3)+e.wind*.42-e.flash*3
  const chest=lean*16
  const head=chest+3
  const top=46+bob-lean*6
  piece(shade,0,.5,0,27,1,19,0x050812)
  piece(jacket,0,25+bob,0,1,1,1,coat,-lean)
  piece(people,0,27+bob,0,13,5,16,0x352d2a)
  piece(people,chest,top,0,9,10,9,skin)
  piece(face,head,top,0,1,1,1,skin,-lean*.8)
  piece(people,head+5,top+4,0,3,3,2,skin)
  for(const s of [-1,1]){
   const step=s*phase
   const knee=[3+step*4*Math.cos(gait),15+bob+Math.max(0,step*2),s*5+step*4*Math.sin(gait)]
   const ankle=[step*10*Math.cos(gait)-2,4+Math.max(0,-step*5),s*6+step*9*Math.sin(gait)]
   segment([0,26+bob,s*4],knee,8.5,pants)
   segment(knee,ankle,6.6,pants)
   piece(people,ankle[0]+2,ankle[1]-1,ankle[2],12,6,7,0x201e20)
   piece(people,knee[0]+2,knee[1],s*5,6,6,6,player?0x17181c:pants)
   const shoulder=[chest,top-5,s*9]
   const elbow=player?[s>0?7:12,top-12,s*10]:[chest+6,top-13+e.wind*18,s*12]
   const hand=player?[s>0?14:23,top-6,3]:[chest+15+step*2,top-12+step*4+e.wind*26,s*10]
   segment(shoulder,elbow,8,coat)
   segment(elbow,hand,6,player?skin:id%2?coat:skin)
   piece(people,...hand,6,5,5,player?0x29252a:skin)
   piece(people,head,top+4,s*4.4,2,3,1.8,skin)
   if(!player)piece(lit,head+4.8,top+6,s*1.9,1,1,1.5,0xff783a)
  }
  {
   if(id%4!==0)piece(people,head-1,top+8,0,11,7,11,[0x382921,0x463735,0x252327][id%3])
   if(e.tough)for(const y of [31,39])piece(people,lean*(y-25),y+bob,0,15,4,21,0xffb335)
   if(e.burn)piece(lit,chest,37,-10,6,10,3,0xff731a)
   if(e===focus)piece(lit,head,top+16,0,6,4,6,0xff3429)
  }
 }
 const liveFX=createLiveFX(T,scene,camera,tactical,crowd)
 // Keep the player silhouette legible through roofs without cutting the facade.
 const playerDepth={value:0},playerMaterials=new WeakSet()
 function highlightPlayer(obj){
  const m=obj.material
  if(!m||playerMaterials.has(m))return
  playerMaterials.add(m)
  const base=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-player-layer'
  m.onBeforeCompile=function(shader,renderer){
   base.call(this,shader,renderer)
   shader.uniforms.playerDepth=playerDepth
   shader.vertexShader='uniform float playerDepth;\n'+shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z-=playerDepth*gl_Position.w;')
  }
  m.needsUpdate=true
 }
 let crossing
 // Only static, world-space decorations. Keep original order and full geometry.
 // The camera translates without rotating. Cache projected bounds once per district.
 const visibleSets=new WeakMap()
 function trimScenery(mesh,x,z){
  if(!mesh.isInstancedMesh||!mesh.instanceColor)return
  let set=visibleSets.get(mesh)
  if(!set){
   mesh.computeBoundingSphere()
   mesh.geometry.computeBoundingBox()
   const matrix=new T.Matrix4(),box=new T.Box3()
   const ranges=[]
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix)
    box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
    ranges.push([box.min.x,box.max.x,.866*box.min.z-.5*box.max.y,.866*box.max.z-.5*box.min.y])
   }
   set={ranges,matrices:mesh.instanceMatrix.array.slice(),colors:mesh.instanceColor.array.slice(),ids:new Int32Array(mesh.count).fill(-1)}
   visibleSets.set(mesh,set)
  }
  const {ranges,matrices,colors,ids}=set
  const left=x-camera.right-3,right=x+camera.right+3,top=z*.866-camera.top-3,bottom=z*.866+camera.top+3
  let count=0,dirty=false
  for(let i=0;i<ranges.length;i++){
   const r=ranges[i]
   if(r[1]<left||r[0]>right||r[3]<top||r[2]>bottom)continue
   if(ids[count]!==i){
    ids[count]=i;dirty=true
    mesh.instanceMatrix.array.set(matrices.subarray(i*16,i*16+16),count*16)
    mesh.instanceColor.array.set(colors.subarray(i*3,i*3+3),count*3)
   }
   count++
  }
  // An invisible parent may delay uploads until after the next camera move.
  if(count>mesh.count)dirty=true
  mesh.count=count
  if(dirty)uploadBatch(mesh)
 }
 let market,local,previous=''
 function render(){
  const profile=mobile&&mobs.length>95
  const ratio=typeof battlePrefs==='undefined'?Math.min(devicePixelRatio,1.6):battlePrefs.ratio()
  const id=width+'x'+height+':'+ratio+':'+scale
  if(id!==previous){
   previous=id
   if(surface.width!==Math.floor(width*ratio)||surface.height!==Math.floor(height*ratio)){
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
   }
   Object.assign(camera,{left:-width/scale/2,right:width/scale/2,top:height/scale/2,bottom:-height/scale/2})
   camera.updateProjectionMatrix()
  }
  const x=hero.x,z=hero.y
  const bazaar=difficulty.number===2
  if(local?.n!==difficulty.number){
   if(local){
    scene.remove(local.group)
    local.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
    local=null
   }
   if(difficulty.number>=3)local=buildDistrict(T,scene,area)
  }
  if(local)local.update(area,time)
  if(bazaar&&!market)market=buildMarket(T,scene)
  if(market){market.group.visible=bazaar;if(bazaar)market.houses.reveal(x,z)}
  if(difficulty.number===1&&!crossing){
   crossing=buildCrossroads(T,area,mobile);scene.add(crossing.group)
  }
  if(crossing){
   crossing.group.visible=difficulty.number===1
   if(crossing.group.visible)crossing.reveal(x,z)
  }
  if(mobile||difficulty.number===1){
   const decor=local?local.group.children:bazaar?market.group.children:crossing.group.children
   for(const mesh of decor)trimScenery(mesh,x,z)
  }
  const sources=local?local.lights:bazaar?market.lights:crossing.lights
  moon.color.set(districtLights[difficulty.number-1])
  camera.position.set(x,866,z+500);camera.lookAt(x,0,z)
  moon.position.set(x-480,920,z-360);moon.target.position.set(x,0,z)
  for(const l of sources)l.dist=(l.x-x)**2+(l.z-z)**2
  sources.sort((a,b)=>a.dist-b.dist)
  pool.forEach((light,i)=>{
   const l=sources[i]
   if(!l){light.intensity=0;return}
   light.position.set(l.x,l.y??32,l.z)
   light.color.set(l.tint)
   light.distance=l.radius
   light.intensity=profile&&i?0:l.power*(l.flashing?.55+.45*Math.sin(time*9):1)
  })
  const dynamic=[gear,people,lit,shade,jacket,face,limb]
  for(const m of dynamic)m.count=0
  crowd.begin(mobile?camera:null)
  if(crowd.loaded)for(const e of fallen){
   if(Math.abs(e.x-x)>camera.right+130||Math.abs(e.y-z)>camera.top/.866+150)continue
   crowd.put(e.big?(e.kind===1?1:2):e.tough?1:0,e.x,e.y,e.facing,enemyScale(e),0,e)
  }
  for(const e of mobs)if(!(e.kind===2&&e.cast)&&!((practice===1||practice===2)&&e.big)&&Math.abs(e.x-x)<camera.right+80&&Math.abs(e.y-z)<camera.top/.866+120)character(e)
  character(hero)
  camera.updateMatrixWorld()
  liveFX(officer,profile||mobile)
  crowd.end()
  for(const m of dynamic)uploadBatch(m)
  playerDepth.value=difficulty.number===1?.18:0
  officer.traverseVisible(highlightPlayer)
  renderer.render(scene,camera)
 }
 function markers(){
  if(difficulty.number===2)return marketMarkers()
  if(local)return drawDistrictFX()
  for(const e of mobs){
   if(Math.abs(e.x-hero.x)>camera.right+28||Math.abs(e.y-hero.y)>camera.top/.866+82)continue
   if(e.resist){
    const c={ice:'#7af2ff',bolt:'#d1a2ff',fire:'#ff9358'}[e.resist]
    circle(e.x,e.y-56,9,'#171427');circle(e.x,e.y-56,9,c,1)
    ctx.save();ctx.fillStyle=c;ctx.font='bold 14px system-ui';ctx.textAlign='center'
    ctx.fillText({ice:'❄',bolt:'ϟ',fire:'♨'}[e.resist],e.x,e.y-51);ctx.restore()
   }
   if(e.wind>0)circle(e.x,e.y,20,'#ff5533',2)
   if(e===focus)circle(e.x,e.y-16,23,'#ff6251',2)
   if(e.big||e===focus||e.tough&&e.hp<e.max){
    const y=e.y-(e.big?62:e.resist?72:42)
    rect(e.x-18,y,36,4,'#191526');rect(e.x-18,y,36*e.hp/e.max,4,'#ff514c')
   }
   if(e.burn)glow(e.x,e.y-19,19,'#ff6c0677')
  }
  if(recoil>.25&&officer.userData.muzzle){
   const p=officer.userData.muzzle.getWorldPosition(muzzlePosition)
   glow(p.x,p.z-p.y*.5/.866,30*recoil,'#ffb937')
  }
 }
 // Sample the same animated rig at the start of recoil, even between rendered frames.
 function shotOrigin(a){
  officer.userData.arm?.(hero.weapon)
  const muzzle=officer.userData.muzzle
  if(!muzzle)return null
  officer.position.set(hero.x,1,hero.y)
  officer.rotation.y=-a
  officer.scale.setScalar(1.26)
  officer.userData.pose(hero.dx||hero.dy?time*2.15:null,0,usingBow()?0:1)
  if(usingBow())officer.userData.drawBow?.(1)
  liveFX.flinch(officer)
  const p=muzzle.getWorldPosition(muzzlePosition)
  return {x:p.x,y:p.z,h:p.y}
 }
 return {shotOrigin,render,markers,crowd,get ready(){return tactical.userData.loaded&&crowd.loaded&&texture.image},get tactical(){return officer===tactical}}
}
