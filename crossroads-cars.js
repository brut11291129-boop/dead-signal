// Local axes: nose +X, up +Y. Bake parts into one indexed mesh per finish.
function streetCar(T,taxi){
 const body=taxi?0xf9aa28:0x41879c,trim=taxi?0xd37a19:0x235066
 const black=0x111823,steel=0x556170,chrome=0xc0cddb,glass=0x25445d
 const group=new T.Group(),bins={},V=T.Vector3,pi=Math.PI
 const cube=new T.BoxGeometry(),rounded=castForm(T,.21,2),sphere=new T.SphereGeometry(.5,12,8)
 function part(g,c,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0,type='solid'){
  const bin=bins[type]??={p:[],n:[],c:[],i:[]},start=bin.p.length/3
  const transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).scale(new V(w,h,d)).setPosition(x,y,z)
  const normal=new T.Matrix3().getNormalMatrix(transform),v=new V(),col=new T.Color(c)
  const {position,normal:n}=g.attributes
  for(let i=0;i<position.count;i++){
   bin.p.push(...v.fromBufferAttribute(position,i).applyMatrix4(transform).toArray())
   bin.n.push(...v.fromBufferAttribute(n,i).applyNormalMatrix(normal).toArray())
   bin.c.push(col.r,col.g,col.b)
  }
  for(let i=0;i<(g.index?.count??position.count);i++)bin.i.push(start+(g.index?g.index.getX(i):i))
 }
 const box=(...args)=>part(cube,...args),soft=(...args)=>part(rounded,...args),oval=(...args)=>part(sphere,...args)
 function line(c,r,pts){
  part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),Math.max(2,pts.length*2),r,5,false),c)
 }
 function skin(c,rows,finish='solid'){
  const p=[],i=[],size=rows[0].length
  rows.forEach((row,j)=>row.forEach((pt,k)=>{
   const a=j*size+k;p.push(...pt)
   if(j&&k)i.push(a-size-1,a-1,a,a-size-1,a,a-size)
  }))
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals()
  part(g,c,0,0,0,1,1,1,0,0,0,finish)
 }
 // Rolled shoulders and actual openings for the wheels.
 const xs=[-60,-59,-57,-54,-51,-49,-48,-46,-43,-40,-37,-34,-31,-28,-26,-25,-23,-10,5,21,24,25,27,30,33,36,39,42,45,47,48,50,53,56,58,59]
 function section(x){
  const u=Math.max(0,x-24)/35,bend=Math.max(0,Math.abs(x)-53)
  const w=23.6-bend*bend*.101,h=25.3-3.1*u*u-Math.max(0,-x-40)*.083
  const f=Math.min(Math.abs(x+37),Math.abs(x-36))
  const y=f<12?10+Math.sqrt(144-f*f):6
  const dent=taxi?Math.exp(-((x-49)**2)/24)*2.1:Math.exp(-((x+50)**2)/22)*1.75
  function side(s){
   const z=s*w-(s===1?dent:0)
   return [[x,y,z-s*1.35],[x,y+.6,z-s*.32],[x,y+(h-y)*.43,z],[x,h-2.1,z-s*.26],[x,h-.85,z-s*1.42],[x,h-.36,z-s*4.5]]
  }
  return [...side(-1),[x,h,0],...side(1).reverse()]
 }
 skin(body,xs.map(section))
 soft(black,-1,8,0,115,7,37)
 for(const x of [-60,59]){
  soft(body,x,14.4,0,3.8,15.5,39)
  soft(trim,x,9,0,5,6.6,42)
  soft(black,x,6.4,0,5.6,2.1,41)
 }
 // Curved windshield, rear glass and roof. The estate has a longer cabin.
 const rear=taxi?-25:-37,tail=taxi?-44:-50
 const cab=[[tail,24,21],[tail+3,26,21],[rear-3,35,18.6],[rear,36.8,18],[0,37,18],[6,36,18.4],[21,26.6,21],[24,24.5,21]]
 skin(glass,cab.map(([x,h,w])=>[[x,23,-21],[x,h-1,-w],[x,h,-w+1],[x,h+.55,0],[x,h,w-1],[x,h-1,w],[x,23,21]]),'glass')
 skin(body,[[rear-4,35.6,18.7],[rear,37.9,18.4],[-8,38.6,18.4],[4,38.1,18.3],[7,36.6,18.65]].map(([x,h,w])=>[[x,h-1.6,-w],[x,h-.35,-w+.7],[x,h,0],[x,h-.35,w-.7],[x,h-1.6,w]]))
 for(const s of [-1,1]){
  line(body,1.22,[[tail,24,s*20.8],[rear-2,35.8,s*18.5],[rear+4,36.35,s*18.3],[4,36,s*18.4],[9,33.5,s*19.2],[23,24.6,s*21]])
  line(black,1.18,[[-10,24,s*21],[-9,36,s*18.6]])
  line(chrome,.37,[[tail,24.6,s*21.35],[-9,25,s*21.4],[23,25,s*21.4]])
  if(!taxi){
   line(body,1.25,[[-30,24,s*21],[-28,36,s*18.6]])
   line(steel,.72,[[-35,37,s*14],[-32,39.6,s*14],[-16,40,s*14],[0,39.8,s*14],[3,37,s*14]])
  }
  for(const x of [-22,-7,22]){
   line(trim,.21,[[x,24.8,s*21.5],[x,22.7,s*23.55],[x,15,s*23.73],[x-1,7.7,s*22.9]])
  }
  soft(black,0,7,s*22.85,48,2.8,1.6)
  box(steel,0,8.5,s*23.2,46,.42,.67)
  for(const x of [-17,-2]){
   oval(trim,x,21,s*23.52,6,2,.75)
   soft(chrome,x,21.3,s*24,5.2,.83,.88)
  }
  if(taxi){
   box(black,0,15,s*23.63,46,3.6,.27)
   for(let j=0;j<24;j++)box(0xffcc50,-21.85+j*1.9,14.1+1.8*(j%2),s*23.8,1.85,1.76,.18)
  }else soft(trim,0,13,s*23.7,46,1.5,.65)
  line(black,.85,[[17,25,s*20.7],[16,26,s*24],[14,27,s*26]])
  soft(black,14,27,s*26.6,4.1,4.35,7.3,0,s*.18)
  soft(body,14.65,27.5,s*26.6,3.6,3.62,7.2,0,s*.18)
  oval(chrome,11.98,27,s*26.95,.58,3.18,5.78,0,s*.18)
  line(trim,.24,[[26,25.15,s*15],[42,24.18,s*14.25],[56,22.58,s*12]])
  line(black,.34,[[21,27.25,s*15],[19,28.7,s*7],[18.6,29,s*2]])
  for(const x of [-37,36]){
   const arc=Array.from({length:15},(_,j)=>[x+12*Math.cos(j*pi/14),10+12*Math.sin(j*pi/14),s*23.4])
   line(black,.73,[[x+12,6,s*22.8],...arc,[x-12,6,s*22.8]])
   const disk=(r,d,z,c)=>part(new T.CylinderGeometry(r,r,d,28),c,x,10.6,s*z,1,1,1,pi/2)
   disk(10.55,5.8,21,0x10121a)
   for(const [r,t,z,c] of [[9.13,1.47,23.43,0x191d26],[6.58,.53,24.5,chrome],[5.8,.34,24.6,steel]]){
    part(new T.TorusGeometry(r,t,6,26),c,x,10.6,s*z)
   }
   disk(6.32,.9,24.12,black)
   for(let j=0;j<7;j++){
    const a=2*pi*j/7
    box(chrome,x+3.68*Math.cos(a),10.6+3.68*Math.sin(a),s*24.8,4.8,1.02,.52,0,0,a+.16)
   }
   disk(2,1.25,24.76,steel);disk(1.13,.45,25.5,chrome)
  }
  soft(black,59.45,17.4,s*14,4.2,6.6,11.8,0,s*.14)
  soft(chrome,60.2,17.55,s*14,3.8,5.5,11,0,s*.14)
  for(const z of [11.74,15.38]){
   oval(steel,61.76,17.55,s*z,2.4,4.85,4.65)
   oval(0xffedb6,62.12,17.6,s*z,2.6,3.85,3.81,0,0,0,'light')
  }
  soft(0xff922c,61.52,17.45,s*18.55,1.9,3.7,1.84,0,0,0,'light')
  soft(black,60.85,9.3,s*15,2.5,3.65,7)
  oval(chrome,62,9.3,s*15,1.6,2.64,2.64)
  soft(0x932229,-60.72,17.8,s*14,3.6,6.7,12)
  soft(0xff3820,-62.25,18.75,s*14,1.4,2.85,10,0,0,0,'light')
  box(chrome,-62.63,16.3,s*12,1,1.3,5)
 }
 soft(black,61,17,0,2,7.6,16.9)
 for(let j=0;j<4;j++)box(steel,62.2,14.4+j*1.72,0,.62,.56,16)
 oval(chrome,62.72,17.1,0,.86,2.85,3.24)
 soft(black,61.6,9,0,1.6,4.6,22)
 for(const x of [-62.3,62.64]){
  box(chrome,x,10.65,0,.44,3.6,10.5)
  for(let i=-3;i<4;i++)box(black,x+Math.sign(x)*.25,10.7,i*1.1,.28,1.67,.51)
 }
 if(taxi){
  soft(black,-8,39,0,10,2.3,17)
  soft(0xffdda1,-8,41.4,0,8.2,4.1,15,0,0,0,'light')
  for(let i=0;i<7;i++)box(black,-3.85,40.8+i%2*1.3,-5.7+i*1.9,.26,1.35,1.85)
 }
 // Scuffed lacquer, shallow creases and a small star in the windscreen.
 for(let i=0;i<4;i++){
  const h=10+i*1.35
  line(i%2?steel:0x9a6546,.21,[[4+i,h,23.85*(taxi?1:-1)],[12,h+.67,23.92*(taxi?1:-1)],[21-i*1.34,h+.4,23.8*(taxi?1:-1)]])
 }
 const pane=(u,v)=>[u,40.8-u*.627-Math.abs(v)*.033,v]
 if(taxi)for(const [x,z] of [[9,-13],[17,-16],[19,-5],[13,-4],[11,-8]]){
  line(0x96b7bf,.104,[pane(14,-10),pane((14+x)*.5,(z-10)*.5+.66),pane(x,z)])
 }
 for(const [key,bin] of Object.entries(bins)){
  const g=new T.BufferGeometry()
  for(const [name,arr] of [['position',bin.p],['normal',bin.n],['color',bin.c]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
  g.setIndex(bin.i)
  const opt={vertexColors:true,side:T.DoubleSide}
  const mat=key==='light'?new T.MeshBasicMaterial(opt):new T.MeshPhongMaterial({...opt,shininess:key==='glass'?46:21,specular:key==='glass'?0x66829e:0x262528})
  mat.shadowSide=T.BackSide
  if(key==='glass'){
   mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', [
     'vec3 sky = reflect(-normalize(vViewPosition),normal);',
     'float streak = 1.0-smoothstep(0.0,0.12,abs(sky.x+0.38*sky.y-0.18));',
     'outgoingLight += vec3(0.055,0.104,0.155)*(0.55+0.42*sky.y+0.3*streak);',
     '#include <opaque_fragment>'
    ].join('\n'))
   }
  }
  const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=key!=='light';group.add(m)
 }
 return group
}
