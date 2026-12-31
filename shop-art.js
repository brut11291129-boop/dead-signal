'use strict'
// A common 32-unit drawing grid keeps the upgrade symbols legible on a phone.
const perkSymbols={
 damage:['#ffaf60','M5 22 17 10l9-4-4 9-12 12z M15 12l5 5 M6 16l5-5 M14 27l5-5 M4 27l1-1'],
 hp:['#ff8088','M16 27 5 16C-2 7 11 1 16 10 21 1 34 7 27 16Z M12 16h8 M16 12v8'],
 speed:['#ffcb68','M5 24 13 16 5 8h6l8 8-8 8z M18 8l8 8-8 8'],
 reload:['#6edcff','M6 13a11 11 0 0 1 19-4l2 3 M27 5v7h-7 M26 19A11 11 0 0 1 7 23l-2-3 M5 27v-7h7'],
 crit:['#ff9372','M26 16a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16 3v6 M16 23v6 M3 16h6 M23 16h6 M18 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0'],
 critical:['#ff887b','M16 3l3 8 9-3-5 8 6 6-9-1-4 8-3-8-10 2 6-7-5-8 9 3z M16 14v4'],
 run:['#73e5ce','M21 7a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0 M7 14l5-5 7 2 4 5 5-2 M19 11l-5 8 7 3-2 6 M14 19l-5 6H3 M3 18h5'],
 pickup:['#61d6ff','M6 6h7v11a3 3 0 0 0 6 0V6h7v11a10 10 0 0 1-20 0Z M6 12h7 M19 12h7'],
 armor:['#8cb9ff','M16 4 26 8v7q0 8-10 13Q6 23 6 15V8z M16 9l5 2v4q0 4-5 7z'],
 xp:['#ba9eff','M4 13l6-8h12l6 8-12 14z M4 13h24 M16 5l-5 8 5 14 5-14z'],
 luck:['#84ed9f','M16 15C3 10 13 1 16 7 20 1 29 10 16 15Z M17 16C22 3 31 13 25 16 31 20 22 29 17 16Z M15 16C10 3 1 13 7 16 1 20 10 29 15 16Z M16 17q1 7-5 11']
}
function perkIcon(id){
 const [color,path]=perkSymbols[id]
 return '<svg class="perkIcon" aria-hidden="true" viewBox="0 0 32 32" style="color:'+color+'"><path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="'+path+'"/></svg>'
}

// One transparent renderer, shared by every card. Paint only on open and drag.
let shopStudio
function createShopStudio(T){
 const surface=document.createElement('canvas')
 const gl=surface.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)return
 const renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true})
 renderer.setSize(840,420,false)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,.5,-.5,.01,30)
 camera.position.z=8
 scene.add(new T.HemisphereLight(0xfffaff,0xacc4e7,2.1))
 for(const [x,y,z,c,i] of [[3,5,4,0xffe6ce,3],[-1,3,-4,0x8ccfff,5],[-4,-2,2,0xffaf73,1.1]]){
  const light=new T.DirectionalLight(c,i)
  light.position.set(x,y,z);scene.add(light)
 }
 const models=new Map()
 return (canvas,id,angle)=>{
  if(!models.has(id)){
   const pivot=new T.Group(),prop=new T.Group()
   prop.add(propMesh(T,id))
   if(id==='bow')prop.add(propMesh(T,'string'),propMesh(T,'arrow'))
   else prop.add(propMesh(T,id+'Mag'))
   const center=new T.Box3().setFromObject(prop).getCenter(new T.Vector3())
   prop.position.copy(center).negate()
   pivot.add(prop)
   models.set(id,pivot)
  }
  const model=models.get(id)
  scene.add(model)
  model.rotation.set(.21,Math.PI/2-.31+angle,id==='bow'?1.32:.17,'ZXY')
  model.updateMatrixWorld(true)
  const p=new T.Vector3(),bounds=new T.Box3()
  for(const mesh of model.children[0].children){
   const positions=mesh.geometry.attributes.position
   for(let i=0;i<positions.count;i++)bounds.expandByPoint(p.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld))
  }
  const size=bounds.getSize(p)
  if(!angle)model.userData.span=Math.max(size.x/2,size.y)*1.13
  const span=Math.max(model.userData.span,size.x/2*1.1,size.y*1.1)
  bounds.getCenter(p)
  camera.position.set(p.x,p.y,8)
  camera.zoom=1/span
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  scene.remove(model)
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(surface,0,0)
 }
}
function mountShopModels(){
 if(!window.THREE||typeof propMesh!=='function')return
 shopStudio??=createShopStudio(THREE)
 if(!shopStudio)return
 for(const canvas of document.querySelectorAll('nav .weaponModel')){
  const id=canvas.dataset.weapon
  let start,angle=0,drag=false,raf=0
  shopStudio(canvas,id,0)
  canvas.onpointerdown=e=>{
   start={x:e.clientX,angle,id:e.pointerId}
   drag=false
   canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
   if(!start||start.id!==e.pointerId)return
   const dx=e.clientX-start.x
   if(!drag&&Math.abs(dx)<7)return
   drag=true
   angle=start.angle+dx*4/canvas.clientWidth
   if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(canvas.isConnected)shopStudio(canvas,id,angle)})
  }
  canvas.onpointercancel=canvas.onpointerup=()=>{start=null}
  canvas.onclick=e=>{if(drag)e.stopPropagation()}
 }
}
