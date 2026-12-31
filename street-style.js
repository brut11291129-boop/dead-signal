'use strict'
// A common rounded profile for instanced street furniture, vehicles and architecture.
// Keep the original bounds; analytic normals meet continuously at every face seam.
function castForm(T,radius=.13,steps=2){
 const n=2*steps+1,geo=new T.BoxGeometry(1,1,1,n,n,n)
 const {position,normal}=geo.attributes,v=new T.Vector3(),out=new T.Vector3()
 const curve=x=>Math.sign(x)*Math.max(0,(Math.abs(x)*n-1)/(n-1))
 for(let i=0;i<position.count;i++){
  v.fromBufferAttribute(position,i)
  out.set(curve(v.x*2),curve(v.y*2),curve(v.z*2)).normalize()
  normal.setXYZ(i,out.x,out.y,out.z)
  const edge=.5-radius
  position.setXYZ(i,Math.sign(v.x)*edge+out.x*radius,Math.sign(v.y)*edge+out.y*radius,Math.sign(v.z)*edge+out.z*radius)
 }
 return geo
}
function enamel(T,color=0xffffff){
 return new T.MeshPhongMaterial({color,specular:0x343b41,shininess:27})
}
// Repeated procedural fabric with a rolled edge and a scalloped skirt.
function fabric(T){
 const g=new T.PlaneGeometry(1,1,10,14)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=.5-p.getY(i)
  const f=Math.min(1,v*14/11)
  const z=v*14>11?1+.022*Math.sin((v*14-11)*Math.PI/3):f
  const y=v*14>11?-.48-(v*14-11)*(.112+.06*Math.cos(Math.PI*u)): -.48*f-.085*Math.sin(f*Math.PI)
  p.setXYZ(i,u,y,z)
 }
 g.computeVertexNormals()
 return g
}

function placeArchitecture(T,parent){
 const library=new Map(),placed=[]

 function put(name,x,z,w,d,height,angle=0){
  if(!library.has(name)){
   const [length,encoded]=districtHouses[name]
   const raw=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0)),read=new DataView(raw.buffer)
   const position=[],normal=[],rgb=[],tint=new T.Color()
   for(let i=0;i<length*12;i+=12){
    position.push(read.getUint16(i,true)/65535-.5,read.getUint16(i+2,true)/65535,read.getUint16(i+4,true)/65535-.5)
    normal.push(read.getInt8(i+6)/127,read.getInt8(i+7)/127,read.getInt8(i+8)/127)
    tint.setRGB(raw[i+9]/255,raw[i+10]/255,raw[i+11]/255,T.SRGBColorSpace)
    rgb.push(tint.r,tint.g,tint.b)
   }
   const geo=new T.BufferGeometry()
   for(const [key,list] of Object.entries({position,normal,color:rgb}))geo.setAttribute(key,new T.Float32BufferAttribute(list,3))
   geo.setIndex(new T.BufferAttribute(new Uint16Array(raw.buffer,length*12),1))
   const mat=enamel(T,0xc0cbd9)
   mat.vertexColors=true;mat.side=T.DoubleSide
   library.set(name,{geo,mat})
  }
  const {geo,mat}=library.get(name)
  const section=new T.Plane(new T.Vector3(0,-1,0),500)
  const o=new T.Mesh(geo,mat.clone());o.material.clippingPlanes=[section]
  o.scale.set(angle?d:w,height,angle?w:d);o.position.set(x,1,z);o.rotation.y=angle
  o.castShadow=o.receiveShadow=true;parent.add(o);placed.push({x,z,w,d,height,section})
 }
 function reveal(x,z){
  for(const a of placed){
   a.section.constant=500
   const gap=a.z-a.d*.5-z
   if(Math.abs(x-a.x)<a.w/2+24&&gap>0&&gap<.65*a.height+20)
    a.section.constant=Math.max(14,(gap-5)*1.5)
  }
 }
 return {put,reveal}
}

// Local batches let Three.js reject detail outside both camera and shadow frusta.
function streetsByBlock(list,point){
 if(list.length<120)return [list]
 const groups=new Map()
 for(const o of list){
  const [x,z,w,d]=point(o)
  const key=w>640||d>640?'wide':Math.floor(x/640)+','+Math.floor(z/640)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(o)
 }
 return groups.values()
}
