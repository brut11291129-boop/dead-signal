function buildCrossroads(T,layout,mobile){
const s=new T.Group(),V=T.Vector3,lights=[]
let seed=719;function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
let elevation=-6.85
function mesh(g,m,x,y,z){const obj=new T.Mesh(g,m);obj.position.set(x,y+elevation,z);obj.castShadow=obj.receiveShadow=true;s.add(obj);return obj}
const batches={},dummy=new T.Object3D()
const shapes={b:new T.BoxGeometry(),r:castForm(T,.17,1),c:new T.CylinderGeometry(.5,.5,1,16),o:new T.SphereGeometry(.5,10,8),l:new T.BoxGeometry(),t:new T.CylinderGeometry(.2,.5,1,12)}
function add(k,x,y,z,w,h,d,c,rot=0,tilt=0,lean=0){
 dummy.position.set(x,y+elevation,z);dummy.scale.set(w,h,d);dummy.rotation.set(lean,rot,tilt,'YXZ');dummy.updateMatrix()
 ;(batches[k]??=[]).push([dummy.matrix.clone(),new T.Color(c)])
}
const b=(...a)=>add('b',...a),lit=(...a)=>add('l',...a),round=(...a)=>add('r',...a),cyl=(...a)=>add('c',...a)
function light(x,y,z,tint,power,radius){lights.push({x,y,z,tint,power,radius})}
function surface(w,h){let v=document.createElement('canvas');v.width=w;v.height=h;return v.getContext('2d')}
function texture(c){const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const a=surface(3072,3072),scale=3072/3900
a.scale(scale,scale);a.translate(1950,1950)
function paint(x,z,w,h,col){a.fillStyle=col;a.fillRect(x,z,w,h)}
function oval(x,z,w,h,col){
 a.save();a.translate(x,z);a.scale(w,h);let g=a.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');a.fillStyle=g;a.fillRect(-1,-1,2,2);a.restore()
}
paint(-1950,-1950,3900,3900,'#2b3747')
for(let i=0;i<2300;i++)oval(rnd()*2700-1350,rnd()*2700-1350,rnd()*80+6,3+rnd()*56,i%2?'#080f202f':'#8ba6b621')
// Continuous boulevards. Leave the intersection boxes free of lane lines.
const axes=[-900,0,900],rows=[-900,-100,900]
for(const x of axes)for(const z of rows){
 for(const side of [-1,1]){
  for(let i=0;i<11;i++){
   paint(x+side*144,z-93+i*17.6,side*33,9,'#bbc4c5')
   paint(x-110+i*21,z+side*120,11,side*29,'#bbc4c5')
  }
  paint(x+side*189,z-96,side*4,192,'#bfc4be')
  paint(x-113,z+side*160,226,side*4,'#bfc4be')
  const dx=x===0?450:side*x>0?1100:450
  const dz=z===-100?(side<0?400:500):side*z>0?1100:z<0?400:500
  for(const d of [-5,5]){
   paint(x+side*200,z+d,side*(dx-200),2,'#dca95e')
   paint(x+d,z+side*170,2,side*(dz-170),'#dca95e')
  }
  for(const d of [-1,1]){
   paint(x+side*126,z+d*102,side*(dx-126),2,'#d4c492')
   paint(x+d*119,z+side*110,2,side*(dz-110),'#d4c492')
   for(let j=213;j<dx-26;j+=75)paint(x+side*j,z+d*52,side*34,2,'#aab8c0')
   for(let j=189;j<dz-26;j+=75)paint(x+d*61,z+side*j,2,side*33,'#aab8c0')
  }
 }
}
// Tile the full blocks, including the back streets beyond the playable border.
for(const [l,r] of [[-1950,-1026],[-774,-126],[126,774],[1026,1950]])
for(const [t,u] of [[-1950,-1010],[-790,-210],[10,790],[1010,1950]]){
 paint(l,t,r-l,u-t,'#354554')
 for(let x=l;x<r;x+=30)for(let y=t;y<u;y+=30){
  const edge=Math.min(x-l,r-x,y-t,u-y)
  const shades=edge<90?['#637180','#5a6876','#62707b']:['#475764','#465560','#495968']
  paint(x+.7,y+.7,Math.min(28.8,r-x-1),Math.min(28.8,u-y-1),shades[Math.floor(rnd()*3)])
 }
 for(const x of [l+4,r-4])for(let y=t;y<u;y+=32)b(x,5,y+Math.min(32,u-y)/2,7,5,Math.min(32,u-y)-.6,0xa4aeb1)
 for(const y of [t+4,u-4])for(let x=l;x<r;x+=32)b(x+Math.min(32,r-x)/2,5,y,Math.min(32,r-x)-.6,5,7,0xa4aeb1)
}
for(const o of layout.lots)if(o.kind!=='car')oval(o.x,o.y,o.w*.78+20,o.d*.78+20,'#030d21e8')
for(let i=0;i<135;i++){
 let x=rnd()*2700-1350,z=rnd()*2700-1350
 a.beginPath();a.moveTo(x,z)
 for(let j=0;j<14;j++){x+=rnd()*12-2;z+=rnd()*13-6;a.lineTo(x,z)}
 a.lineWidth=rnd()*1.25+.4;a.strokeStyle='#121e2c99';a.stroke()
}
for(let i=0;i<32000;i++)paint(rnd()*2700-1350,rnd()*2700-1350,rnd()*4,.4+rnd(),i%2?'#19202e55':'#5d677085')
for(const d of [0,30]){
 a.lineWidth=5;a.beginPath();a.moveTo(-590,-62+d);a.bezierCurveTo(-250,-70+d,-276,-158+d,-64,-136+d);a.strokeStyle='#0c152437';a.stroke()
}
function glint(x,z,col,r=50){
 oval(x,z,r,r*.75,col+'57')
 for(let j=0;j<330;j++){
 const f=rnd(),u=x+(rnd()-.5)*r*(.45+f*.42)+Math.sin(f*32)*3
 a.globalAlpha=(1-f)*rnd()*.6;paint(u,z+f*r*1.6,1+rnd()*9,.45+rnd()*1.45,col)
 }
 a.globalAlpha=1
}
const dark=0x1b2b3c,steel=0x495767,cream=0xe5d6b7
function sign(x,y,z,w,h,label,fg,bg){
 const g=surface(768,144)
 g.fillStyle=bg;g.fillRect(0,0,768,144);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(7,7,754,130)
 g.font='900 96px Arial';g.fillStyle=fg;g.textAlign='center';g.fillText(label,384,108,730)
 let o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(g)}),x,y,z);o.rotation.x=-.58;o.castShadow=false
}
// Separate detail RNG keeps road markings and light placement stable.
let detailSeed=817
const jitter=()=>((detailSeed=Math.imul(detailSeed,1664525)+1013904223>>>0)/4294967296)
function grain(ctx,strength){
 const w=ctx.canvas.width,h=ctx.canvas.height,d=ctx.getImageData(0,0,w,h)
 for(let i=0;i<d.data.length;i+=4){
  const n=(jitter()-.5)*strength
  for(let c=0;c<3;c++)d.data[i+c]+=n
 }
 ctx.putImageData(d,0,0)
 return texture(ctx)
}
function facade(x,h){
 const bakery=x<0,ctx=surface(1368,h*4)
 ctx.fillStyle=bakery?'#814838':'#316568';ctx.fillRect(0,0,1368,h*4)
 const w=bakery?56:148,step=bakery?26:67
 for(let j=0;j<h*4/step;j++)for(let i=-1;i<1368/w;i++){
  const u=(i+(bakery?j%2*.5:0))*w,y=j*step
  ctx.fillStyle=bakery?['#bd6247','#af573e','#c97051','#ae5036'][jitter()*4|0]:['#468c89','#539897','#458784'][jitter()*3|0]
  ctx.fillRect(u,y,w-2,step-2)
  ctx.fillStyle='#ffefc72b';ctx.fillRect(u,y,w-1,2)
 }
 for(let i=0;i<500;i++){
  ctx.fillStyle='#28181210';ctx.fillRect(jitter()*1368,0,1+jitter()*6,jitter()*h*3)
 }
 for(let j=-3;j<=3;j++){
  const u=684+j*184
  const shade=ctx.createLinearGradient(0,(h-96)*4,0,(h-76)*4)
  shade.addColorStop(0,'#1c1427bc');shade.addColorStop(1,'#24121600')
  ctx.fillStyle=shade;ctx.fillRect(u-70,(h-96)*4,140,80)
 }
 const wall=mesh(new T.PlaneGeometry(342,h-6),new T.MeshLambertMaterial({map:grain(ctx,28)}),x,h/2,-288.8)
 wall.castShadow=false
}
// Four independent panes leave the frame and mullions in one continuous plane.
const glassTypes={}
function glazing(key){
 if(glassTypes[key])return glassTypes[key]
 const ctx=surface(96,144),gradient=ctx.createLinearGradient(0,0,0,144)
 const palette={night:['#142336','#44617a','#233749'],gold:['#bf6633','#ffda92','#f29550'],aqua:['#1b7484','#92ffdd','#30b7b2']}[key]
 palette.forEach((v,i)=>gradient.addColorStop(i/2,v))
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,144)
 ctx.fillStyle='#ffffff18';ctx.beginPath();ctx.moveTo(0,61);ctx.lineTo(76,0);ctx.lineTo(96,0);ctx.lineTo(0,97);ctx.fill()
 ctx.fillStyle='#06142542';ctx.fillRect(0,0,96,9);ctx.fillRect(0,0,5,144)
 for(let n=0;n<6;n++){
  ctx.fillStyle='#18202a36';ctx.fillRect(0,n*6,96,3)
 }
 ctx.fillStyle='#10192939'
 for(let i=0;i<8;i++)ctx.fillRect(i*14,139-(i*31%19),12,25)
 const mat=glassTypes[key]=new T.MeshBasicMaterial({map:grain(ctx,8)})
 shapes[key]=new T.PlaneGeometry()
 return mat
}
function windowUnit(q,y,z,w,h,top,kind){
 const bar=1.65,frame=2.2,paint=0x354352
 b(q,y,z-1,w+frame*2,h+frame*2,2,dark)
 glazing(kind)
 add(kind,q,y,z+.08,w,h,1,0xffffff)
 for(const dir of [-1,1]){
  b(q+dir*(w+frame)/2,y,z+.39,frame,h+frame*2,.88,paint)
  b(q,y+dir*(h+frame)/2,z+.39,w,frame,.88,paint)
  b(q+dir*(w+bar)/4,y+h/2-top,z+.39,(w-bar)/2,bar,.88,paint)
 }
 b(q,y,z+.39,bar,h,.88,paint)
}
function trim(){
 const ctx=surface(256,256);ctx.fillStyle='#efefef';ctx.fillRect(0,0,256,256)
 for(let j=0;j<320;j++){
  ctx.fillStyle=j%3?'#3b261517':'#ffffff60';ctx.fillRect(jitter()*256,jitter()*256,jitter()*6+1,1)
 }
 return grain(ctx,27)
}
const patina=trim()
function shop(side){
 let x=side*369,z=-412,H=side<0?158:181,brick=side<0?0xab5644:0x40848a,trim=side<0?0x753d36:0x23505b,glow=side<0?0xffab5a:0x4fe6dc
 b(x,H/2,z,342,H,246,brick);facade(x,H)
 for(const y of [14,77,H-8,H+3])b(x,y,z,351,7,254,y===14?dark:cream)
 for(let j=-3;j<=3;j++){
 let q=x+j*46
 const color=side<0?'gold':'aqua'
 windowUnit(q,45,-283,36,51,17,j%3?color:'night')
 b(q,116,-286,33,49,6,cream)
 windowUnit(q,116,-282,24,39,12,rnd()>.6?color:'night')
 b(q,93,-284,36,4,8,cream)
 b(q,141,-284,36,3,7,cream)
 if(side<0){
 for(let k=0;k<4;k++){
 let t=q-17.3+k*11.5,col=k%2?0xc84335:0xffe6bc
 round(t,72,-261,11.8,5,46,col,0,0,.25)
 round(t,62,-240,11.7,12,4,col)
 }
 }else{
 b(q,73,-263,46,5,45,trim)
 lit(q,72,-240,46,2,2,glow)
 }
 }
 for(let j=-2;j<=2;j++){
 b(x-side*172,107,z+j*42,6,45,28,dark)
 lit(x-side*176,107,z+j*42,2,38,22,j%2?0x284357:glow)
 }
 b(x,H+5,z,335,4,240,steel)
 for(const k of [-1,1]){
 b(x+k*170,H+10,z,7,16,247,cream);b(x,H+10,z+k*120,342,17,7,cream)
 }
 for(let j=0;j<(side<0?2:1);j++){
 let q=x-80+j*64
 round(q,H+19,z+50,53,24,51,0x9ca8af)
 cyl(q,H+32,z+50,41,3,41,dark)
 for(let i=0;i<7;i++)b(q,H+34,z+50,35,2,1.6,steel,i*.45)
 cyl(q,H+35,z+50,7,3,7,0x87909b)
 for(const r of [9,15,19])add('rim',q,H+35,z+50,r,10,r,0x677685)
 }
 if(side<0){
 for(let i=0;i<2;i++){
  const u=x+112-i*35
  cyl(u,H+31,z+30,25,55,25,trim);cyl(u,H+59,z+30,28,5,28,steel);cyl(u,H+62,z+30,20,2,20,black)
 }
 for(let i=0;i<16;i++)b(x+25,H+9,z-87+i*7,252,4,5,0x354251)
 for(let i=0;i<3;i++)b(x-133+i*12,H+14,z+20,7,10,134,0x728089)
}else{
 for(let i=0;i<4;i++){
  const u=x+2+i*34
  round(u,H+14,z+37,34,13,113,0x182d3e)
  for(let j=0;j<3;j++)b(u,H+21,z+2+j*35,30,3,32,(i+j)%3?0x3c7885:0x65a39a)
 }
 for(let j=0;j<3;j++)b(x-75,H+12,z-40+j*12,114,11,8,0x91a3ae)

}
for(let j=0;j<24;j++)b(x-160+j*14,H+8,-293,2,6,9,steel)
 for(let i=0;i<18;i++)b(x+side*158,12+i*9,-284,13,2,3,dark)
 for(const k of [-1,1])cyl(x+side*158+7*k,H*.52,-283,3,H,3,dark)
 sign(x,92,-245,177,30,side<0?'ПЕКАРНЯ':'АПТЕКА  +',side<0?'#fff1c1':'#84ffec',side<0?'#a33720':'#073d47')
 light(x,48,-230,glow,6200,202)
 glint(x,-202,side<0?'#ff8b38':'#13efcf',98)
 for(const k of [-1,1])b(x+k*145,36,-247,6,66,6,trim)
}
const black=0x17212b
shop(-1);shop(1)

// Tapered woody forks with leaf sprays distributed at their growing tips.
shapes.wood=new T.CylinderGeometry(.58,1,1,7)
function twig(p,q,r,col){
 const delta=q.clone().sub(p)
 dummy.position.lerpVectors(p,q,.5);dummy.position.y+=elevation
 dummy.scale.set(r,delta.length()+r*.36,r)
 dummy.quaternion.setFromUnitVectors(new V(0,1,0),delta.normalize());dummy.updateMatrix()
 ;(batches.wood??=[]).push([dummy.matrix.clone(),new T.Color(col)])
}
function sprayGeometry(){
 const verts=[],colors=[],faces=[]
 for(let i=0;i<26;i++){
  const d=i*2.3999,rad=Math.sqrt(jitter())*.45,dx=Math.cos(d),dz=Math.sin(d)
  const x=dx*rad,z=dz*rad,y=.22-rad*rad*1.6+jitter()*.25
  const a=d+(jitter()-.5)*2,u=Math.cos(a),v=Math.sin(a)
  const len=.20+jitter()*.16,w=len*(.21+jitter()*.14),tilt=(jitter()-.56)*.32
  const start=verts.length/3,shade=.56+(.55-rad)*.64+jitter()*.33
  for(const [t,f,h,l] of [[-.56,0,0,.62],[-.26,.78,.01,.85],[.12,.93,0,.93],[.62,0,-.025,1.08],[.1,-.89,0,.8],[-.25,-.7,.01,.77],[0,0,.033,1]]){
   verts.push(x+t*len*u-f*w*v,y+t*tilt+h,z+t*len*v+f*w*u)
   colors.push(shade*l,shade*l,shade*l*.91)
  }
  for(let j=0;j<6;j++)faces.push(start+j,start+(j+1)%6,start+6)
 }
 const g=new T.BufferGeometry()
 for(const [id,arr] of [['position',verts],['color',colors]])g.setAttribute(id,new T.Float32BufferAttribute(arr,3))
 g.setIndex(faces);g.computeVertexNormals();return g
}
shapes.spray=sprayGeometry()
function spray(p,r,c){add('spray',p.x,p.y,p.z,r,r*.86,r,c,jitter()*6,(jitter()-.5)*.8,(jitter()-.5)*.8)}
function tree(x,z){
 const root=new V(x,17,z),bend=new V(x+5*jitter()-3,39,z-4),main=new V(x+7*jitter()-4,62,z)
 const bark=0x664234,colors=Math.abs(x)>350?[0x42633d,0x697f32,0x90a949,0xb7bd4c]:[0x96512a,0xd58432,0xf5ab39,0xecc45f]
 cyl(x,12,z,48,13,48,steel);cyl(x,19,z,42,3,42,0x423739)
 twig(root,bend,6.6,bark);twig(bend,main,4.7,bark)
 const shift=jitter()*5
 for(let i=0;i<9;i++){
  const angle=i*2.4+shift
  const point=(a,r,h)=>new V(x+r*Math.cos(a),h,z+r*Math.sin(a))
  const top=i>5,reach=top?14+jitter()*9:30+jitter()*10
  const h=(top?100:75)+jitter()*16
  const joint=point(angle+.19,reach*.59,h-18),tip=point(angle,reach,h)
  twig(top?main:bend.clone().lerp(main,i*.115),joint,top?2.65:3.3,bark)
  twig(joint,tip,2.1,0x794c2e)
  twig(root.clone().setY(27),point(angle,16,20),2.5,bark)
  for(const dir of [-1,1]){
   const end=point(angle+dir*.42,reach+5,h-5+jitter()*10)
   twig(joint,end,1.36,0x80563b)
   const outer=end.clone().add(new V(Math.cos(angle)*9,6,Math.sin(angle)*9))
   twig(end,outer,.8,0x91623a)
   if(i%4||dir>0)spray(end,20+jitter()*7,colors[top?2:1])
   if(i%3)spray(outer,16+jitter()*6,colors[top?3:2])
  }
  spray(tip,25,colors[top?2:1])
  if(i%3)spray(tip.clone().setY(h-9),21,colors[0])
  if(i<6){
   const limb=point(angle+.16,reach*.63,h+3)
   const crown=point(angle-.1,reach*1.04,h+17)
   twig(joint,limb,2.25,0x71412b)
   twig(limb,crown,1.58,0x824626)
   for(const dir of [-1,1]){
    const fork=point(angle+dir*.19,reach*1.22,h+21+dir*6)
    twig(crown,fork,1,0x633924)
    twig(fork,point(angle+dir*.27,reach*1.32,h+27+dir*5),.64,0x592f24)
    if(i%2||dir<0)spray(fork,14,colors[2])
   }
   twig(limb,point(angle+.41,reach*.96,h+12),1.25,0x673d29)
  }
 }
 for(let i=0;i<35;i++)b(x+jitter()*83-41,7.36,z+jitter()*41-20,1+jitter()*3,.45,1.6,colors[2],jitter()*6)
}
function bin(x,z){
 round(x,19,z,44,25,26,0x246459);round(x,33,z,46,5,29,0x143341)
 for(const j of [-15,15])cyl(x+j,10,z,7,10,7,black)
 for(const j of [-10,0,10])b(x+j,19,z+13,3,17,2,0x368678)
 for(let i=0;i<4;i++)add('o',x+23+rnd()*14,14,z+rnd()*19,14,17,14,0x283546)
}
for(const x of [-520,-155,160,511]){
 tree(x,-253)
 tree(x+12,119)
}
bin(-421,-238);bin(300,-238)
// Bent steel supports, separated timber slats and countersunk hardware.
function rail(points,r){
 const [x,,z]=points[0],key='tube'+r
 if(!shapes[key]){
  const path=new T.CatmullRomCurve3(points.map(([u,v,w])=>new V(u-x,v,w-z)))
  shapes[key]=new T.TubeGeometry(path,16,r,8,false)
 }
 add(key,x,0,z,1,1,1,0x344354)
}
for(const x of [-289,422]){
 const timber=[0xb96a38,0xce8348,0xa85932,0xc17a45]
 for(let j=0;j<4;j++){
  const z=-225+j*4.9
  round(x,20,z,61,2.4,4,timber[j])
  for(const k of [-22,22])cyl(x+k,21.25,z,1.15,.22,1.15,steel)
 }
 for(let j=0;j<3;j++){
  const y=26+j*5.7,z=-227-j*1.35
  round(x,y,z,61,4.7,2.25,timber[3-j],0,0,-.23)
  for(const k of [-22,22])add('o',x+k,y,z+1.16,1.2,1.2,.46,steel)
 }
 for(const k of [-22,22]){
  const q=x+k
  rail([[q,7,-227],[q,17,-225],[q,17.4,-212],[q,7,-209]],1.65)
  rail([[q,16,-223],[q,20,-228],[q,39,-231.5]],1.45)
  rail([[q,18,-211],[q,27,-211],[q,29,-217],[q,29,-230]],1.12)
  for(const d of [-227,-209])round(q,7.8,d,6,1.4,5,steel)
 }
}
shapes.lens=new T.SphereGeometry(.5,16,10)
glassTypes.lens=new T.MeshBasicMaterial()
shapes.visor=new T.CylinderGeometry(.5,.5,1,16,1,true,-Math.PI/2,Math.PI).rotateX(-Math.PI/2)
glassTypes.visor=new T.MeshPhongMaterial({side:T.DoubleSide})
for(const x of [-165,166])for(const z of [-214,16]){
 const k=Math.sign(z)
 cyl(x,16,z,12,24,12,dark);cyl(x,68,z,4,118,4,steel)
 round(x,126,z-k*16,5,6,36,steel)
 round(x,125,z-k*34,16,8,24,dark)
 lit(x,120,z-k*34,13,3,20,0xffedb5)
 const sx=x-Math.sign(x)*17
 cyl((x+sx)/2,88,z,4,18,4,steel,0,Math.PI/2)
 round(sx,88,z+4,19,48,13,0x243240)
 round(sx,88,z+9,17,46,6,0x101923)
 for(let n=0;n<3;n++){
  const y=102-14*n,active=n===(k<0?0:2)
  cyl(sx,y,z+12,13,2,13,steel,0,0,Math.PI/2)
  cyl(sx,y,z+13,11.8,2,11.8,black,0,0,Math.PI/2)
  add('lens',sx,y,z+14,10.4,10.4,4,active?(k<0?0xff3825:0x36ee99):[0x552927,0x493921,0x15382e][n])
  add('visor',sx,y,z+14.4,13,13,4.5,0x1b2532)
  if(active)add('lens',sx-1.3,y+.9,z+15.6,5,4,1,k<0?0xffb890:0xc2ffe6)
 }
 light(x,90,z-k*36,0xffb358,6900,164)
 glint(x,z-k*55,'#ffb44d',60)
}
for(let j=0;j<2;j++){
 const z=-214+j*8,curve=new T.CatmullRomCurve3([new V(-165,121,z),new V(0,79+j*13,z),new V(166,121,z)])
 mesh(new T.TubeGeometry(curve,24,.82,6,false),new T.MeshPhongMaterial({color:black}),0,0,0)
}
// Corner services on the outer blocks, with glazed bays and rooftop equipment.
const stores=[
 ['КОФЕ',0x77382e,'#793329','#ffe0a0'],['КНИГИ',0x395878,'#253d65','#95edff'],
 ['ПОЧТА',0x425e96,'#284179','#c1efff'],['РАДИО',0x974736,'#59252b','#ffaf70'],
 ['ЦВЕТЫ',0x7d4860,'#5b2a46','#ffd4e5'],['МЕТРО',0x28645c,'#194940','#9dffcc'],
 ['ПИЦЦА',0x984532,'#852a1b','#ffeca1'],['СЕРВИС',0x485567,'#203444','#ffd271']
]
let storeIndex=0
for(const o of layout.lots){
 const x=o.x,z=o.y
 if(o.kind==='stop'){
  const side=Math.sign(x-axes.find(v=>Math.abs(v-x)<200))
  const back=x+side*19
  for(const dz of [-42,42]){
   cyl(back,43,z+dz,4,82,4,steel)
   cyl(x-side*18,43,z+dz,3,82,3,steel)
   b(x,72,z+dz,41,4,4,dark)
  }
  for(const dz of [-28,0,28]){
   b(back,43,z+dz,2,63,26,0x356077)
   b(back,49,z+dz,3,2,26,cream)
  }
  round(x,84,z,53,6,104,0x1e3448)
  for(const dx of [-16,0,16])round(x+dx,88,z,15,3,98,dx?0x457786:0x60919a)
  lit(x-side*22,80,z,4,3,92,0xffe6a8)
  for(const dx of [-6,0,6])round(x+side*8+dx,23,z,5,3,65,0xa26034)
  for(const dz of [-25,25])b(x+side*8,15,z+dz,14,15,3,dark)
  light(x-side*34,54,z,0xffdea6,4800,125)
  glint(x-side*58,z,'#ffb765',58)
  for(const dz of [-79,79])paint(x-side*68,z+dz,side*52,2,'#d9b66d')
  for(let dz=-76;dz<79;dz+=21)paint(x-side*68,z+dz,2,12,'#d9b66d')
 }
 if(o.kind==='avenueTree')tree(x,z)
 if(o.kind==='lamp'){
  const dir=rows.find(y=>Math.abs(y-z)===129)>z?1:-1
  cyl(x,18,z,13,23,13,dark);cyl(x,63,z,4,110,4,steel)
  round(x,117,z+dir*15,5,5,35,steel)
  round(x,115,z+dir*30,17,7,24,dark)
  lit(x,111,z+dir*30,14,2,20,0xffe6ae)
  glint(x,z+dir*54,'#ffc471',64);light(x,81,z+dir*36,0xffbf73,6800,165)
 }
 if(o.kind!=='kiosk')continue
 const [name,color,back,fg]=stores[storeIndex++],h=97+(storeIndex%3)*11
 round(x,h/2,z,194,h,88,color)
 for(const y of [10,72,h])b(x,y,z,197,5,91,y===10?dark:cream)
 b(x,h+3,z,188,3,83,steel)
 for(const dir of [-1,1]){
  b(x+dir*94,h+6,z,4,9,86,cream)
  b(x,h+6,z+dir*42,190,9,4,cream)
  for(const offset of [-24,0,24])b(x+dir*97,43,z+offset,2,36,16,dark)
 }
 for(let j=-2;j<=2;j++){
  const q=x+j*36
  windowUnit(q,42,z+45,28,44,13,j===0?'night':storeIndex%2?'gold':'aqua')
  b(q,17,z+46,32,3,6,cream)
  for(let k=0;k<3;k++)round(q-12+k*12,68,z+55,12,4,24,k===1&&storeIndex%2?cream:color,0,0,.2)
 }
 sign(x,87,z+49,125,24,name,fg,back)
 round(x-47,h+14,z,50,20,37,0x82919c)
 cyl(x-47,h+25,z,30,3,30,dark)
 for(const r of [6,10,14])add('rim',x-47,h+27,z,r,9,r,0x8c999d)
 for(let j=0;j<4;j++)b(x+36,h+6,z-22+j*11,64,5,8,0x344354)
 const glow=storeIndex%2?0xffab5a:0x5dedd9
 glint(x,z+67,storeIndex%2?'#ff8b38':'#13efcf',87)
 light(x,48,z+62,glow,5900,166)
}
elevation=0
shapes.lid=new T.CylinderGeometry(.5,.5,1,40)
shapes.rim=new T.TorusGeometry(1,.035,6,40).rotateX(-Math.PI/2)
for(const [x,z] of [...layout.junctions.map(j=>[j.x+72*j.flip,j.y-68]),[-408,-77],[112,-23],[450,-172]]){
 oval(x,z,24,24,'#060915ee')
 add("lid",x,.4,z,34,.86,34,0x111924)
 add("lid",x,.85,z,31.8,.58,31.8,0x505664)
 add("lid",x,1.12,z,28.8,.34,28.8,0x101625)
 add("lid",x,1.3,z,26.8,.32,26.8,0x343b47)
 for(const r of [6,12.4,15.4])add('rim',x,1.5,z,r,7,r,0x767981)
 for(let n=0;n<24;n++){
  const t=n*Math.PI/12,u=Math.sin(t),v=Math.cos(t)
  b(x+u*9.15,1.62,z+v*9.15,1.2,.48,4.6,0x59606a,t)
  if(n%4===0)cyl(x+u*14.75,1.45,z+v*14.75,1.2,.38,1.2,0x13151b)
 }
 for(const d of [-3,3])round(x,1.55,z+d,5,.32,1.9,black)
}
for(let i=0;i<95;i++){
 const x=(rnd()-.5)*1030,z=i%2?-203+rnd()*45:-22+rnd()*30
 b(x,1,z,rnd()*7+1,.6,3+rnd()*4,i%3?0x9d9589:0xe1cbae,rnd()*6)
}
const fleet=[streetCar(T,false),streetCar(T,true)]
for(const {x,y:z,angle:rot,taxi} of layout.lots.filter(o=>o.kind==='car')){
 const car=fleet[Number(taxi)].clone()
 car.position.set(x,.1,z);s.add(car)
 car.rotation.y=rot
 oval(x,z,88,49,'#030913fe')
 const h=x+Math.cos(rot)*59,k=z-Math.sin(rot)*59
 light(h,14,k,0xffdfa2,1400,112)
 a.save();a.translate(h,k);a.rotate(-rot)
 // Overlapping soft lobes baked into the wet road for each headlight.
 for(const side of [-1,1]){
  const d=side*14
  oval(9,d,24,10,'#fff2c794')
  oval(32,d,55,17,'#ffe8ae71')
  oval(61,d*1.18,77,27,'#ffe7ae56')
  oval(83,d*1.32,88,41,'#ffe8b634')
 }
 a.restore()
 glint(h,k,'#fee6ac',31)
 glint(x-52*Math.cos(rot),z+52*Math.sin(rot),'#ff3814',43)
}
for(const {x,y} of layout.junctions){
 for(const side of [-1,1]){
  const u=x+side*245,v=y+side*82
  oval(u,v,82,19,'#051325aa')
  for(let i=0;i<75;i++)paint(u+rnd()*114-57,v+rnd()*14-7,1+rnd()*11,.9,'#94cff644')
  for(let i=0;i<80;i++)paint(x+side*(149+rnd()*297),y+side*(93+rnd()*15),1+rnd()*3,2,i%2?'#966b30':'#132235')
 }
}
for(let j=0;j<10;j++){
 const x=(j%2?-1:1)*(235+420*rnd()),z=j%3?-25:-180
 oval(x,z,88,22,'#061322bb')
 for(let i=0;i<130;i++)paint(x+rnd()*116-60,z+15*rnd()-6,rnd()*12,.7,'#77c1db36')
}
for(let k=0;k<2000;k++){
 const x=rnd()*1500-750
 const z=rnd()<.5? -202+rnd()**3*40:2-rnd()**3*40
 if(Math.abs(x)>115)paint(x,z,rnd()*2.2+1,1+rnd()*2,['#151d2b','#987550','#2c2830','#83735f'][k%4])
}
for(const side of [-1,1]){
 for(let j=0;j<4;j++){
  const x=side*(325+j*22)
  for(let k=0;k<4;k++)spray(new V(x+jitter()*18,18+jitter()*6,92+jitter()*16),25,k%2?0x618743:0x326045)
 }
 round(side*360,9,100,170,16,38,0x283342);b(side*360,17,100,152,1,29,0x382d27)
 for(let j=0;j<4;j++){
  const x=side*(124+j*4)
  for(let k=0;k<6;k++)b(x,1.2,-183+k*3,3,1.2,1.6,0x13181f)
 }
}
a.strokeStyle='#e99c55';a.lineWidth=4;a.strokeRect(-1349,-1349,2698,2698)
const noise=Array.from({length:65536},()=>rnd()-.5)
function sample(x,z){
 const i=Math.floor(x),j=Math.floor(z)*256,t=x-i,u=z-j/256
 const get=k=>noise[(i+j+k)&65535]*(1-t)+noise[(i+j+k+1)&65535]*t
 return get(0)*(1-u)+get(256)*u
}
const data=a.getImageData(0,0,3072,3072)
for(let i=0;i<data.data.length;i+=4){
 const x=(i/4)%3072,y=Math.floor(i/12288),f=sample(x/64,y/28)+.6*sample(x/28,y/11)+.28*sample(x/6,y/5)
 const n=(rnd()-.5)*32+f*22+(f>.24?14+rnd()*13:0)-(rnd()<.06?25:0)
 for(let j=0;j<3;j++)data.data[i+j]+=n
}
a.putImageData(data,0,0)
// Fine aggregate, seams and contact shading over the raised pavement.
const paving=surface(1536,1536)
paving.scale(.96,.96);paving.translate(800,920)
for(const side of [-1,1])for(const dir of [-1,1]){
 const z=-100+dir*110
 paving.fillStyle='#eeeeed';paving.fillRect(side*127,z,side*668,dir*639)
 for(let i=0;i<27;i++){
  const x=side*(136+i*27)
  paving.fillStyle='#7d8187';paving.fillRect(x,z,1.6,dir*86)
  for(let j=0;j<20;j++){
   paving.fillStyle=j%3?'#1e2a4040':'#ede7d16b'
   paving.fillRect(x+side*jitter()*24,z+dir*jitter()*79,1+jitter()*2,1.6)
  }
 }
 for(const zz of [117,142,167,192]){
  paving.fillStyle='#89909d';paving.fillRect(side*136,-100+dir*zz,side*640,dir*1.6)
 }
}
paving.save();paving.beginPath()
for(const side of [-1,1])for(const dir of [-1,1])paving.rect(side*136,-100+dir*117,side*640,dir*590)
paving.clip()
function contact(x,z,w,d){
 paving.save();paving.translate(x,z);paving.scale(w,d)
 const grad=paving.createRadialGradient(0,0,.15,0,0,1)
 grad.addColorStop(0,'#091625ee');grad.addColorStop(1,'#0c182200')
 paving.fillStyle=grad;paving.fillRect(-1,-1,2,2);paving.restore()
}
for(const x of [-520,-155,160,511]){contact(x,-253,48,41);contact(x+12,119,51,43)}
for(const x of [-421,300])contact(x,-239,55,26)
for(const x of [-289,422])contact(x,-218,45,17)
for(const x of [-165,166])for(const z of [-214,16])contact(x,z,22,18)
for(const x of [-369,369])contact(x,-288,279,39)
paving.restore()
const pavementMat=new T.MeshBasicMaterial({map:grain(paving,43),alphaTest:.5,blending:T.MultiplyBlending,transparent:true,depthWrite:false})
const pavingMesh=mesh(new T.PlaneGeometry(1600,1600),pavementMat,0,.24,-120)
pavingMesh.rotation.x=-Math.PI/2;pavingMesh.castShadow=pavingMesh.receiveShadow=false
const map=texture(a)
const road=mesh(new T.PlaneGeometry(3900,3900),new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:1.55,shininess:62,specular:0x465775}),0,0,0)
road.rotation.x=-Math.PI/2;road.castShadow=false
for(const [key,items] of Object.entries(batches)){
 const material=glassTypes[key]||(key==='l'?new T.MeshBasicMaterial():key==='spray'?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshPhongMaterial({map:patina,shininess:14,specular:0x101319}))
 const m=new T.InstancedMesh(shapes[key],material,items.length)
 items.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col)})
 m.castShadow=m.receiveShadow=key!=='l'&&!glassTypes[key];s.add(m)
}
// Cut a narrow sightline through elevated scenery in front of the player.
const cut=[new T.Plane(new V(-1,0,0)),new T.Plane(new V(1,0,0)),new T.Plane(new V(0,-1,0),12),new T.Plane(new V(0,0,-1)),new T.Plane(new V(0,0,1))]
s.traverse(o=>{
 if(o.material&&o!==road&&o!==pavingMesh){
  o.material.clippingPlanes=cut;o.material.clipIntersection=true
 }
})
const houses=placeArchitecture(T,s)
let index=0
for(const o of layout.lots)if(o.kind==='house'){
 const name=['commercial-c','suburban-a','industrial-h','suburban-g','commercial-e'][index++%5]
 houses.put(name,o.x,o.y,o.w,o.d,name.startsWith('commercial')?160:123)
}
for(const side of [-1,1])for(const along of [-1650,-1120,-690,-225,225,690,1120,1650]){
 houses.put('commercial-e',along,side*1650,265,231,141)
 if(Math.abs(along)<1500)houses.put('industrial-h',side*1650,along,240,278,117)
}
function reveal(x,z){
 houses.reveal(x,z)
 cut[0].constant=x-35;cut[1].constant=-x-35
 cut[3].constant=z+6;cut[4].constant=-z-123
}
return {group:s,lights,reveal}
}
