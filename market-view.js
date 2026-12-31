'use strict'
function buildMarket(T,scene){
 const group=new T.Group(),sets=[[],[],[],[]],lights=[]
 scene.add(group)
 const houses=placeArchitecture(T,group)
 function box(x,y,z,w,h,d,c,tilt=0,kind=0){
  sets[kind].push({x,y,z,w,h,d,c,tilt})
 }
 let seed=684
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const paint=[0x9d2933,0x227e73,0xdb8123,0x345996,0x943452]
 function crate(x,z,y,c){
  box(x,y+7,z,32,14,30,0x6c4022)
  for(const s of [-1,1]){
   box(x,y+14,z+s*14,32,5,2,0xbc8546)
   box(x+s*15,y+14,z,2,5,28,0xd19c56)
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   box(x+i*8-8,y+15+rnd()*3,z+j*8-8,8,7,8,c,0,2)
 }
 for(const {kind,x,y:z,w,d,color} of marketLots){
  const c=paint[color]
  box(x,1,z,w+8,2,d+8,0x393136)
  if(kind==='hall'){
   houses.put(w>d?'industrial-a':'industrial-k',x,z,w,d,w>d?133:105,w>d?0:Math.PI/2)
  }else if(kind==='stall'){
   box(x,10,z,w-6,19,d-6,0x71412c)
   for(const a of [-1,1])for(const b of [-1,1])
    box(x+a*(w/2-9),32,z+b*(d/2-18),5,61,5,0x463536)
   const stripes=w>150?11:7
   for(let i=0;i<stripes;i++){
    const u=x-w/2+(i+.5)*w/stripes
    for(const s of [-1,1]){
     const tint=i%2?0xf0d4a0:c
     const depth=d*.36
     box(u,64,z,w/stripes+.25,32,depth,tint,s<0?Math.PI:0,3)
    }
   }
   for(const s of [-1,1]){
    box(x,21,z+s*(d/2-9),w,5,19,0xc3894b)
    for(let i=-2;i<=2;i++){
     const px=x+i*w*.18
     const fruit=[0xef5b24,0xd13623,0x88af32,0xfaac28,0x842947][Math.floor(rnd()*5)]
     box(px,24,z+s*(d/2-9),w*.17,4,17,0x6a3720)
     box(px+w*.085,26,z+s*(d/2-9),2,7,18,0xdfa068)
     box(px,42,z+s*(d*.36+2),6,7,6,0xffc15e,0,1)
     for(let j=-1;j<=1;j++)for(const r of [-1,1])
      box(px+j*w*.047,28+rnd()*3,z+s*(d/2-9)+r*4,7,8,8,fruit,0,2)
     if(rnd()<.42)box(px+4,33,z+s*(d/2-2),9,7,1,0xf5dfaa,-.45)
    }
   }
   lights.push({x,z:z+d/2+12,tint:0xff9f40,power:3800,radius:150})
  }else{
   for(const a of [-1,1])for(const b of [-1,1])
    crate(x+a*18,z+b*17,2,[0xe83925,0xffac20,0x89b748][Math.floor(rnd()*3)])
  }
 }
 for(const {x,y:z} of marketPads){
  box(x,1,z,72,2,72,0x262a30)
  for(let s of [-1,1])for(let i=-2;i<=2;i++)box(x+i*14,2.1,z+s*34,8,1,4,0xe8a534)
 }
 for(let s of [-1,1])for(let i=-65;i<=65;i++){
  box(i*21,.6,s*1344,13,1,7,0xf3873c)
  box(s*1344,.6,i*21,7,1,13,0xf3873c)
 }
 for(const o of marketLots)if(o.kind!=='hall'){
  for(let i=0;i<13;i++){
   const x=o.x+(rnd()-.5)*(o.w+26),z=o.y+o.d/2+5+rnd()*23
   box(x,1.1,z,2+rnd()*5,.5,2+rnd()*3,[0xb96b32,0xd99538,0x888841,0xc0ad89][i%4],rnd()*.45,2)
  }
 }
 const temp=new T.Object3D(),color=new T.Color()
 sets.forEach((parts,k)=>{
  for(const list of streetsByBlock(parts,o=>[o.x,o.z,o.w,o.d])){
  const mesh=new T.InstancedMesh(k===3?fabric(T):k===2?new T.SphereGeometry(.5,14,10):castForm(T,.13,k===1?1:2),k===1?new T.MeshBasicMaterial():enamel(T),list.length)
  if(k===3)mesh.material.side=T.DoubleSide
  list.forEach((o,i)=>{
   temp.position.set(o.x,o.y,o.z);temp.rotation.set(k===3?0:o.tilt,k===3?o.tilt:0,0);temp.scale.set(o.w,o.h,o.d);temp.updateMatrix()
   mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,color.set(o.c))
  })
  mesh.castShadow=mesh.receiveShadow=k!==1;group.add(mesh)
  }
 })
 const tile=document.createElement('canvas');tile.width=tile.height=1024
 const ctx=tile.getContext('2d')
 ctx.fillStyle='#484546';ctx.fillRect(0,0,1024,1024)
 for(let j=0;j<32;j++)for(let i=-1;i<16;i++){
  const x=i*64+(j%2)*32,y=j*32,v=85+Math.floor(rnd()*24)
  ctx.fillStyle='rgb('+v+','+(v-4)+','+(v-7)+')';ctx.fillRect(x+1,y+1,62,30)
  ctx.fillStyle='#ffffff12';ctx.fillRect(x+1,y+1,62,1)
 }
 for(let i=0;i<800;i++){
  const x=rnd()*1024,y=rnd()*1024
  ctx.fillStyle=i%3?'#1e18162a':'#d9aa6e18'
  ctx.beginPath();ctx.ellipse(x,y,2+rnd()*17,1+rnd()*4,rnd()*6,0,Math.PI*2);ctx.fill()
 }
 for(let i=0;i<32000;i++){
  ctx.fillStyle=i%2?'#f0c69917':'#10080720'
  ctx.fillRect(rnd()*1024,rnd()*1024,1+rnd()*2,1+rnd()*2)
 }
 const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,5)
 const floor=new T.Mesh(new T.PlaneGeometry(2700,2700),new T.MeshPhongMaterial({map:tex,bumpMap:tex,bumpScale:1.6,specular:0x201c1a}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;group.add(floor)
 return {group,lights,houses}
}
