// FK in the Ram mesh's bind space. Keep the shared atlas and geometry untouched.
function makeSlam(T,scene,source){
 const M=T.Matrix4,V=T.Vector3,scale=60.9
 const geo=source.geometry.clone(),mat=source.material.clone()
 geo.deleteAttribute('poseFrame');geo.deleteAttribute('reaction')
 const body=new T.Mesh(geo,mat)
 body.scale.setScalar(scale);body.rotation.y=-Math.PI/2+.63
 body.castShadow=body.receiveShadow=true;body.frustumCulled=false;scene.add(body)
 const {position,normal,skinIndex,skinWeight}=geo.attributes
 const rest=[],norm=[],hands=[[],[]]
 const data=Uint8Array.from(atob(infectedData),c=>c.charCodeAt(0)),length=new DataView(data.buffer).getUint32(12,true)
 const doc=JSON.parse(new TextDecoder().decode(data.subarray(20,20+length)))
 const skin=doc.skins.find(s=>s.name==='Ram'),acc=doc.accessors[skin.inverseBindMatrices]
 const binds=new Float32Array(data.buffer,28+length+doc.bufferViews[acc.bufferView].byteOffset+(acc.byteOffset||0),16*acc.count)
 const names=skin.joints.map(i=>doc.nodes[i].name),p={},m={},rot={}
 names.forEach((name,i)=>{
  p[name]=new V().setFromMatrixPosition(new M().fromArray(binds,i*16).invert())
  m[name]=new M();rot[name]=new M()
 })
 const origin=p.Root.x
 for(const v of Object.values(p))v.x-=origin
 for(let i=0;i<position.count;i++){
  const a=new V().fromBufferAttribute(position,i);a.x-=origin
  const key=names[skinIndex.getX(i)]
  if(key.startsWith('Elbow')&&a.y<.94){
   hands[key==='ElbowL'?0:1].push(i)
   // Curl the last phalanges into the palm on this private geometry.
   if(a.y<.89){const f=(.89-a.y)/.12;a.y+=.078*f*f;a.z-=.037*f}
  }
  rest.push(a);norm.push(new V().fromBufferAttribute(normal,i))
 }
 const offset=new V(),v=new V(),w=new V()
 function joint(name,parent,rx,rz=0){
  const a=p[name],b=m[name]
  if(parent)offset.copy(a).applyMatrix4(m[parent])
  else offset.copy(a).add(v)
  b.makeRotationX(rx).multiply(rot[name].makeRotationZ(rz))
  b.setPosition(offset.sub(w.copy(a).applyMatrix4(b)))
 }
 let correction=0
 function pose(bend,lean,upper,lower,inward){
  // Solve the pelvis translation backwards from stationary ankles.
  const leg=p.KneeL.clone().sub(p.HipL),shin=p.BootL.clone().sub(p.KneeL)
  const x=new V(1,0,0)
  v.copy(leg).add(shin).sub(leg.applyAxisAngle(x,-bend*1.14)).sub(shin.applyAxisAngle(x,bend*.86))
  joint('Root',null,0);joint('Spine','Root',lean);joint('Head','Spine',lean*.57)
  for(const side of ['L','R']){
   const s=side==='L'?1:-1
   joint('Hip'+side,'Root',-bend*1.14);joint('Knee'+side,'Hip'+side,bend*.86);joint('Boot'+side,'Knee'+side,0)
   joint('Arm'+side,'Spine',upper,-s*inward*.4)
   joint('Elbow'+side,'Arm'+side,lower+(side==='R'?correction:0),-s*inward)
  }
 }
 function minimum(j){
  let y=Infinity
  for(const i of hands[j])y=Math.min(y,v.copy(rest[i]).applyMatrix4(m[j?'ElbowR':'ElbowL']).y)
  return y
 }
 let lo=.5,hi=1.48
 const slam=b=>pose(b,1.52,-.13,-.65,.35)
 for(let i=0;i<18;i++){
  const mid=(lo+hi)/2;slam(mid)
  if(minimum(0)>.004)lo=mid;else hi=mid
 }
 slam(hi)
 correction=(minimum(1)-minimum(0))/.31
 slam(hi)
 const hits=hands.map((indices,j)=>{
  const hand=m[j?'ElbowR':'ElbowL'],center=new V();let count=0
  for(const i of indices){v.copy(rest[i]).applyMatrix4(hand);if(v.y<.038){center.add(v);count++}}
  return center.divideScalar(count).multiplyScalar(scale)
 })
 const center=hits[0].clone().lerp(hits[1],.5).applyQuaternion(body.quaternion)
 body.position.set(18-center.x,.12,-center.z)
 const contacts=hits.map(a=>a.applyQuaternion(body.quaternion).add(body.position))
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
 function draw(t){
  const prep=smooth(t/.36),lift=smooth((t-.3)/.87),recover=smooth((t-2.14)/1.52)
  const swing=Math.max(0,Math.min(1,(t-1.22)/.43))**2
  const drop=smooth((t-1.17)/.48)
  const mix=(start,finish,f)=>start+(finish-start)*f
  const track=(idle,load,raised,hit,f)=>mix(mix(mix(mix(idle,load,prep),raised,lift),hit,f),idle,recover)
  pose(track(.32,.68,.18,hi,drop),track(.36,.75,-.24,1.52,drop),
       track(-.53,-.18,-2.86,-.13,swing),track(-1.12,-.83,-3.56,-.65,swing),track(.14,.08,.28,.35,swing))
  const a=new V(),b=new V()
  for(let i=0;i<position.count;i++){
   const j=m[names[skinIndex.getX(i)]],k=m[names[skinIndex.getY(i)]],weight=skinWeight.getY(i)
   a.copy(rest[i]).applyMatrix4(j);b.copy(norm[i]).transformDirection(j)
   if(weight>0){
    a.lerp(v.copy(rest[i]).applyMatrix4(k),weight)
    b.lerp(w.copy(norm[i]).transformDirection(k),weight).normalize()
   }
   position.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i,b.x,b.y,b.z)
  }
  position.needsUpdate=normal.needsUpdate=true
  body.userData.clearance=[0,1].map(j=>.12+scale*minimum(j))
 }
 return {body,draw,contacts}
}
