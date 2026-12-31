function makeCollector({T,scene,camera,hero,crowd,V,pi,sat,ease,rand,groups,geom,crystal,rare,cyan,violet,eliteXP,lamp,glow,hoop,star,dots,emit,dummy,caption,meter,gain}){
 const cards=[
  ['Искра','Осмотр помощника','#ffbc53','M3 4l6 3h6l6-3-1 13-8 5-8-5zM7 12h2m6 0h2m-7 4h4l-2 2z'],
  ['В движении','Следование за героем','#ffc068','M2 7h8m-7 5h4m-6 5h8M12 5l8 7-8 7'],
  ['Импульс','Сразу к сбору','#62ebff','M4 3v10a8 8 0 0 0 16 0V3h-5v10a3 3 0 0 1-6 0V3zM4 8h5m6 0h5'],
  ['Полный цикл','Каждые 15 секунд','#65f5da','M12 3a9 9 0 1 1-1 0M12 7v5l4 2']]
 const clock=document.querySelector('#clock'),up=new V(0,1,0)
 const group=(parent,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
 const dog=group(scene),body=group(dog),head=group(body,9,5,0),tail=group(body,-10,2,0),coil=group(body,-2,6,0)
 const paint=(color,metalness=.33)=>new T.MeshStandardMaterial({color,roughness:.36,metalness})
 const honey=paint(0xff981a),ivory=paint(0xffecd0),carbon=paint(0x18202d),steel=paint(0x536076,.68),rubber=paint(0x0b121d,.08)
 const neon=new T.MeshBasicMaterial({color:0x5dfbff}),core=new T.MeshBasicMaterial({color:0x31ecff})
 const sphere=new T.SphereGeometry(1,20,14),capsule=new T.CapsuleGeometry(1,1,5,14)
 function shape(parent,g,m,x,y,z,sx=1,sy=1,sz=1){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=m!==neon&&m!==core;o.receiveShadow=true;parent.add(o);return o
 }
 const oval=(p,m,...args)=>shape(p,sphere,m,...args)
 oval(body,carbon,0,0,0,11.8,5.7,6.1)
 oval(body,honey,-1,1,0,10.8,5.6,6.4)
 oval(body,steel,7,2,0,4.7,5.6,6.2)
 oval(head,honey,1,1,0,7.25,7.1,7.65)
 oval(head,ivory,3,-1,0,6.35,5.5,7.45)
 oval(head,rubber,5.2,1.4,0,5.4,5.1,7.16)
 oval(head,ivory,8,-2,0,4,2.4,4.1)
 oval(head,carbon,11.3,-1.3,0,1.6,1.26,2)
 const ears=[],eyes=[],legs=[]
 for(const s of [-1,1]){
  const ear=group(head,0,5.3,4.9*s)
  ears.push(ear)
  shape(ear,new T.ConeGeometry(3.2,8.5,6),honey,0,2,0,1,1,1.08)
  shape(ear,new T.ConeGeometry(2.2,6.3,6),carbon,1.3,2,0,.92,1,1)
  eyes.push(oval(head,neon,9.98,2,2.72*s,.77,1.76,.86))
  const pivot=group(head,0,1,s*7.26)
  oval(pivot,carbon,0,0,0,2.95,2.95,1.17)
  oval(pivot,neon,0,0,s,1.72,1.72,.38)
  for(const f of [-1,1]){
   const hip=group(dog,0,0,5.7*s),knee=group(hip,0,-7.3,0),paw=group(knee,0,-7.3,0)
   oval(hip,steel,0,0,0,3.54,3.54,2.32)
   oval(hip,honey,0,-2.1,s*.6,3.24,5.22,2.31)
   oval(hip,ivory,0,0,s*2.7,1.41,1.41,.4)
   oval(knee,carbon,0,0,0,2.32,2.32,2.32)
   shape(knee,capsule,steel,0,-3.6,0,1.65,2.42,1.65)
   oval(paw,rubber,1,0,0,3.43,1.68,2.38)
   oval(paw,ivory,1,.95,0,3.12,1.31,2.24)
   legs.push({hip,knee,paw,f,s})
  }
 }
 oval(tail,carbon,-3,1.5,0,4.8,1.8,1.8).rotation.z=-.42
 oval(tail,honey,-6.8,4,0,2.18,3.86,2.18).rotation.z=.54
 oval(tail,ivory,-8.25,6.1,0,1.73,2,1.76)
 shape(coil,new T.CylinderGeometry(5.45,5.8,3,24),carbon,0,0,0)
 for(let i=0;i<2;i++)shape(coil,new T.TorusGeometry(4.88-i*1.35,.44,8,32),core,0,1.72,0).rotation.x=pi/2
 const orb=oval(coil,core,0,2.3,0,2,1.6,2)
 const arms=[]
 for(let i=0;i<4;i++){
  const pivot=group(coil);pivot.rotation.y=i*pi/2
  const arm=group(pivot,4.85,1.3,0)
  oval(arm,steel,0,1.4,0,1.28,2.4,1.48)
  oval(arm,neon,0,3.1,0,1.05,.86,1.34);arms.push(arm)
 }
 function animate(t,gait,stride,charge,pulse){
  const y=14+Math.cos(gait*2)*.75*stride+.32*Math.sin(4*t)-charge*2.8+pulse*1.1
  body.position.y=y;body.rotation.z=.05*Math.sin(gait)*stride-.12*charge+.09*pulse
  head.rotation.y=.35*Math.sin(2*t)*(1-stride*.84)
  head.rotation.z=.12*Math.sin(4*t)+.18*charge
  tail.rotation.y=.65*Math.sin(t*9);tail.rotation.z=.16*Math.sin(t*7)
  const blink=1-.93*Math.max(0,Math.cos(t*2.9))**90
  for(const eye of eyes)eye.scale.y=1.76*blink
  ears.forEach((e,i)=>{e.rotation.x=(i?1:-1)*(.33+.12*Math.sin(t*6));e.rotation.z=.22+stride*.49+charge*.6})
  for(const {hip,knee,paw,f,s} of legs){
   const a=gait+(f*s===1?pi:0),dx=5.1*Math.cos(a)*stride+f*.85
   const dy=y-1.7-4.1*Math.max(0,Math.sin(a))*stride
   const bend=f*Math.acos(sat(Math.hypot(dx,dy)/14.6))
   hip.position.set(7*f,y,5.7*s)
   hip.rotation.z=Math.atan2(dx,dy)+bend;knee.rotation.z=-2*bend
   paw.rotation.z=-hip.rotation.z-knee.rotation.z
  }
  arms.forEach(a=>a.rotation.z=-1.35+1.6*charge+.77*pulse)
  orb.position.y=2+charge*6+pulse*3;orb.scale.setScalar(2+charge+pulse)
  core.color.set(charge>.35?0xfff693:0x3cffff)
  return orb.getWorldPosition(new V())
 }
 return {dog,animate}
}
