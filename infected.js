'use strict'
// One instance batch per silhouette. Rows in the texture contain the Blender skin
// matrices for a single pose. This keeps the cost of animating the horde off the CPU.
const FALL_LIMIT=96
// Instances are packed from zero every frame. Discard pending ranges on hidden batches.
function uploadPrefix(attribute,count){
 if(!attribute||!count)return
 attribute.clearUpdateRanges()
 attribute.addUpdateRange(0,count*attribute.itemSize)
 attribute.needsUpdate=true
}
function uploadBatch(mesh){
 uploadPrefix(mesh.instanceMatrix,mesh.count)
 uploadPrefix(mesh.instanceColor,mesh.count)
}
function impactAmount(e){
 const u=Math.min(1,(e.impactAge??1)/.24)
 const pulse=u<.22?Math.sin(u/.22*Math.PI/2):Math.pow((1-u)/.78,2)
 return pulse*(e.big?.105:e.tough?.175:.245)
}
function fallDuration(e){return e.big?.94:e.tough?.78:.66}
function fallFade(e){return Math.max(0,Math.min(1,(e.fallAge-fallDuration(e)-.85)/.55))}
function buildInfected(T,scene,variants=[]){
 const pools=[[],[]]
 const batches=[],dummy=new T.Object3D(),tint=new T.Color()
 const crowd={loaded:false,batches,begin,put,end,mixed:variants.length>0}
 const bytes=Uint8Array.from(atob(infectedData),c=>c.charCodeAt(0))
 new GLTFLoader().parse(bytes.buffer,'',asset=>{
  const mixer=new T.AnimationMixer(asset.scene)
  for(const clip of asset.animations)mixer.clipAction(clip).setLoop(T.LoopOnce,1).play()
  const actors=['Walker','Bruiser','Ram'].map(name=>asset.scene.getObjectByName(name+'Body'))
  const palettes=actors.map(m=>new Float32Array(92*m.skeleton.bones.length*16))
  const matrix=new T.Matrix4()
  for(let f=0;f<=91;f++){
   mixer.setTime(Math.min((f+1)/30,92/30-.00001))
   asset.scene.updateMatrixWorld(true)
   actors.forEach((m,i)=>{
    const sk=m.skeleton
    sk.update()
    for(let b=0;b<sk.bones.length;b++){
     matrix.fromArray(sk.boneMatrices,b*16).premultiply(m.bindMatrixInverse).multiply(m.bindMatrix)
     matrix.toArray(palettes[i],(f*sk.bones.length+b)*16)
    }
   })
  }
  actors.forEach((m,i)=>makeBatch(m.name,m.geometry,m.material.clone(),palettes[i],m.skeleton.bones.length,true))
  crowd.loaded=true
  function bytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer}
  const loader=new T.TextureLoader()
  for(const entry of variants){
   const geom=new T.BufferGeometry()
   const data=new T.InterleavedBuffer(new Float32Array(bytes(entry.vertices)),11)
   for(const [key,n,offset] of [['position',3,0],['normal',3,3],['uv',2,6]])
    geom.setAttribute(key,new T.InterleavedBufferAttribute(data,n,offset))
   const count=data.count,indices=new Uint8Array(count*4),weights=new Float32Array(count*4)
   for(let j=0;j<count;j++){
    indices[j*4]=data.array[j*11+8];indices[j*4+1]=data.array[j*11+9]
    weights[j*4]=data.array[j*11+10];weights[j*4+1]=1-weights[j*4]
   }
   geom.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
   geom.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
   geom.setIndex(new T.BufferAttribute(new Uint16Array(bytes(entry.indices)),1))
   const map=loader.load('data:image/jpeg;base64,'+entry.jpeg,()=>{batch.userData.ready=true})
   map.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshStandardMaterial({map,roughness:.85})
   const batch=makeBatch(entry.name,geom,mat,new Float32Array(bytes(entry.poses)),entry.bones,false)
   pools[entry.heavy?1:0].push(batches.length-1)
  }
  // About a quarter of the mixed wave keeps the original looks.
  for(const [type,pool] of pools.entries()){
   for(let j=pool.length-3;j>=0;j-=3)pool.splice(j,0,type)
   if(!pool.length)pool.push(type)
  }
 },console.error)
 // Bound each joint's influenced vertices, then transform the boxes at each pose.
 // Blended poses stay inside the union of their endpoint bounds.
 function poseBounds(geom,palette,boneCount){
  const {position,skinWeight,skinIndex}=geom.attributes
  const boxes=Array.from({length:boneCount},()=>new T.Box3())
  const p=new T.Vector3(),m=new T.Matrix4(),box=new T.Box3()
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i)
   boxes[skinIndex.getX(i)].expandByPoint(p)
   if(skinWeight.getY(i)>0)boxes[skinIndex.getY(i)].expandByPoint(p)
  }
  const limits=[]
  for(let f=0;f<92;f++){
   let radius=0,lo=0,hi=0
   for(let j=0;j<boneCount;j++){
    if(boxes[j].isEmpty())continue
    box.copy(boxes[j]).applyMatrix4(m.fromArray(palette,(f*boneCount+j)*16))
    const dx=Math.max(-box.min.x,box.max.x),dz=Math.max(-box.min.z,box.max.z)
    radius=Math.max(radius,Math.sqrt(dx*dx+dz*dz))
    lo=Math.min(lo,box.min.y);hi=Math.max(hi,box.max.y)
   }
   limits.push({radius,lo,hi})
  }
  return limits
 }
 function makeBatch(name,geom,mat,palette,boneCount,original){
   // Affine bone matrices have a constant last row. Store three RGBA texels per bone.
   const rows=new Float32Array(92*boneCount*12)
   for(let i=0,k=0;i<palette.length;i+=16){
    for(let r=0;r<3;r++)for(let c=0;c<16;c+=4)rows[k++]=palette[i+r+c]
   }
   const tex=new T.DataTexture(rows,3*boneCount,92,T.RGBAFormat,T.FloatType)
   tex.needsUpdate=true

   const frame=new T.InstancedBufferAttribute(new Float32Array(400+FALL_LIMIT),1)
   geom.setAttribute('poseFrame',frame)
   geom.setAttribute('reaction',new T.InstancedBufferAttribute(new Float32Array((400+FALL_LIMIT)*4),4))
   const batch=new T.InstancedMesh(geom,mat,400+FALL_LIMIT)
   batch.name=name
   batch.userData.limits=poseBounds(geom,palette,boneCount)
   batch.frustumCulled=false
   batch.count=0
   batch.castShadow=batch.receiveShadow=true
   batch.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
   for(const material of [mat,batch.customDepthMaterial]){
    material.onBeforeCompile=shader=>{
     // The orange fissures and eyes remain readable in the night lighting.
     if(original&&material===mat)shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 pigment=texture2D(map,vMapUv).rgb;
      float hot=smoothstep(.50,.83,pigment.r)*(1.-smoothstep(.055,.20,pigment.b));
      if(vMapUv.x>.29 && vMapUv.x<.56 && vMapUv.y<.81)hot*=.08;
      totalEmissiveRadiance+=hot*vec3(1.6,.33,.025);
     `)
     shader.fragmentShader='varying float dissolve;\n'+shader.fragmentShader.replace('void main() {',`void main() {
      if(dissolve>0. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))<dissolve)discard;`)
     shader.uniforms.bonesAtlas={value:tex}
     shader.vertexShader=`
      uniform highp sampler2D bonesAtlas;
      attribute vec4 skinIndex, skinWeight;
      attribute float poseFrame;
      attribute vec4 reaction;
      varying float dissolve;
      mat4 jointAt(int x,int y){
       return transpose(mat4(texelFetch(bonesAtlas,ivec2(x,y),0),texelFetch(bonesAtlas,ivec2(x+1,y),0),
                   texelFetch(bonesAtlas,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));
      }
      mat4 poseAt(int y){
       mat4 skin=jointAt(int(skinIndex.x)*3,y)*skinWeight.x;
       if(skinWeight.y>0.)skin+=jointAt(int(skinIndex.y)*3,y)*skinWeight.y;
       return skin;
      }
     `+shader.vertexShader.replace('void main() {',`void main() {
       int row=int(poseFrame);
       float blend=fract(poseFrame);
       mat4 pose=poseAt(row)*(1.-blend)+poseAt(min(91,row+1))*blend;
       dissolve=reaction.w;
       if(row>=61 && row<66){
        int prev=int(reaction.z);
        float k=fract(reaction.z);
        mat4 source=poseAt(prev)*(1.-k)+poseAt(prev+1)*k;
        float w=smoothstep(61.,66.,poseFrame);
        pose=source*(1.-w)+pose*w;
       }
       // Local torso rotation around the waist. The feet stay planted.
       if(dot(reaction.xy,reaction.xy)>0.){
        vec2 r=reaction.xy*smoothstep(.79,1.24,position.y);
        float c=sqrt(1.-dot(r,r)), h=1./(1.+c);
        mat3 turn=mat3(1.-r.x*r.x*h,-r.x,-r.x*r.y*h,r.x,c,r.y,-r.x*r.y*h,-r.y,1.-r.y*r.y*h);
        vec3 waist=vec3(0.,.92,0.);
        pose=mat4(turn)*pose;
        pose[3].xyz+=waist-turn*waist;
       }`)
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=mat3(pose)*normal;')
      .replace('#include <begin_vertex>','vec3 transformed=(pose*vec4(position,1.)).xyz;')
    }
   }
   scene.add(batch);batches.push(batch)
   return batch
 }
 let view=null
 function begin(camera=null){view=camera;for(const b of batches)b.count=0}
 function put(type,x,z,angle,size,frame,e={}){
  if(crowd.mixed&&type!==2){
   const pool=pools[type]
   const pick=pool[(e.look??0)%pool.length]
   if(batches[pick]?.userData.ready)type=pick
  }
  const b=batches[type]
  const fallen=e.fallAge!=null
  const impulse=impactAmount(e)
  const dir=(e.impactAngle??angle+Math.PI)-angle
  if(fallen)frame=61+30*Math.min(1,e.fallAge/fallDuration(e))
  if(view&&!impulse&&(!fallen||frame>=66)){
   const row=Math.floor(frame),a=b.userData.limits[row],c=b.userData.limits[Math.min(row+1,91)]
   if(a&&c){
    const scale=size*29,r=scale*Math.max(a.radius,c.radius)+2
    const dy=(z-view.position.z+500)*.866-.5
    if(Math.abs(x-view.position.x)>view.right+r||
       dy>view.top+r*.866+scale*Math.max(a.hi,c.hi)*.5||
       dy< -view.top-r*.866+scale*Math.min(a.lo,c.lo)*.5)return
   }
  }
  const i=b.count++
  b.geometry.attributes.reaction.setXYZW(i,-Math.sin(dir)*impulse,Math.cos(dir)*impulse,e.startPose??0,fallen?fallFade(e):0)
  dummy.position.set(x,1,z)
  dummy.rotation.y=Math.PI/2-angle
  dummy.scale.setScalar(size*29)
  dummy.updateMatrix()
  b.setMatrixAt(i,dummy.matrix)
  b.setColorAt(i,e.flash?tint.setRGB(3,2,1.6):e.freeze||e.slow?tint.setRGB(.38,1.28,2.4):e.burn?tint.setRGB(2,.68,.38):e.runner?tint.setRGB(2.2,1.03,.47):e.elite?tint.setRGB(1.67,.88,2.1):e.kind===1?tint.setRGB(1,1.65,.6):tint.setRGB(1,1,1))
  b.geometry.attributes.poseFrame.setX(i,frame)
 }
 function end(){
  for(const b of batches)if(b.count){
   uploadBatch(b)
   uploadPrefix(b.geometry.attributes.reaction,b.count)
   uploadPrefix(b.geometry.attributes.poseFrame,b.count)
  }
 }
 return crowd
}
function infectedPose(e,t){
 if(e.freeze)return e.lastPose??0
 let f=(t*1.27+e.phase/6.283)%1*20
 if(e.prep>0)f=40+8*(1-e.prep)
 else if(e.rush>0)f=49+((.72-e.rush)*32)%10
 else if(e.wind>0)f=20+12*(1-e.wind/.4)
 else if(e.cool>.49)f=32+8*(.75-e.cool)/.26
 e.lastPose=f
 return f
}
