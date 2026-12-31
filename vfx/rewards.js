function createRewards(T,scene,camera,hero,crowd){
 const V=T.Vector3,pi=Math.PI,cyan=0x1defff,gold=0xffaf26,green=0x23ff86
 const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x)),rand=i=>{const x=Math.sin(234*i+1.6)*43758;return x-Math.floor(x)}
 // Six irregular facets, offset crown, bevel and a pointed pavilion. Real geometry casts the shadow.
 const vertices=[],bands=[]
 const ring=(y,r,turn,x=0)=>Array.from({length:6},(_,i)=>[r*Math.cos(i*pi/3+turn)+x,y,r*Math.sin(i*pi/3+turn)])
 const cuts=[ring(-14,0,0,-1),ring(-5,6,0),ring(5,6.6,.03),ring(6,6,.03),ring(14,0,.03,1.3)]
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
  const a=cuts[j],b=cuts[j+1],k=(i+1)%6
  function tri(p,q,r){vertices.push(...p,...q,...r);bands.push(j,j,j)}
  if(j!==0)tri(a[i],b[i],a[k])
  if(j!==3)tri(a[k],b[i],b[k])
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geom.setAttribute('band',new T.Float32BufferAttribute(bands,1));geom.computeVertexNormals()
 const crystal=new T.ShaderMaterial({
  vertexShader:`attribute float band;varying vec3 n,p,eye;varying float cut;
  void main(){cut=band;p=position;n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);eye=-v.xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec3 n,p,eye;varying float cut;
  void main(){
   vec3 N=normalize(n),L=normalize(vec3(-.72,.72,.44)),H=normalize(L+vec3(0.,0.,1.));
   float incidence=dot(N,L)*.5+.5,fresnel=pow(1.-abs(N.z),2.);
   float glint=pow(max(0.,dot(H,N)),21.)+.68*pow(max(0.,dot(normalize(vec3(.81,.24,.55)),N)),18.);
   float inner=smoothstep(.15,.83,abs(sin(dot(p,vec3(.23,.105,.15))+N.x*3.)));
   vec3 c=mix(vec3(.018,.11,.52),vec3(.02,1.,.98),clamp(incidence*1.22-.27+.19*inner+.012*p.y,0.,1.));
   if(cut>2.5)c=mix(c,vec3(.7,1.,1.),incidence*.48);
   if(cut>1.5&&cut<2.5)c=vec3(.88,1.,1.);
   c+=vec3(.25,.55,.72)*fresnel+vec3(1.,.81,.61)*glint;
   gl_FragColor=vec4(c,1.);
  }`})
 const violet=0xc453ff,eliteXP=5
 const rare=crystal.clone()
 rare.fragmentShader=crystal.fragmentShader.replace('vec4(c,1.)','vec4(.35*c.b+.65*c.g,.15*c.g+.78*c.r,c.b,1.)')
 const gems=Array.from({length:6},()=>{const m=new T.Mesh(geom,crystal);m.castShadow=true;scene.add(m);return m})
 const kit=new T.Group();scene.add(kit)
 function part(w,h,d,x,y,z,c,bevel=0){
  let g
  if(bevel){
   const path=new T.Shape()
   path.moveTo(-w/2,-h/2);path.lineTo(w/2,-h/2);path.lineTo(w/2,h/2);path.lineTo(-w/2,h/2);path.closePath()
   g=new T.ExtrudeGeometry(path,{depth:d,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3});g.center()
  }else g=new T.BoxGeometry(w,h,d)
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.43}))
  m.position.set(x,y,z);m.castShadow=true;kit.add(m)
 }
 part(22,14,10,0,0,0,0x972332,1.7);part(22,14,1,0,0,6,0xf33b41,1.2)
 part(11,2,3,0,12,0,0x303847)
 for(const s of [-1,1]){part(2,5,3,s*5,10,0,0x293345);part(3,3,2,s*8,6,7,0xb4bdc6)}
 part(4,11,1,0,0,7.5,0xffffff);part(11,4,1,0,0,7.6,0xffffff)
 const lamp=new T.PointLight(cyan,0,108,1.65);scene.add(lamp)
 const dummy=new T.Object3D(),color=new T.Color(),groups=[]
 function batch(g,m){
  const b=new T.InstancedMesh(g,m,1450);b.frustumCulled=false;b.setColorAt(0,color);scene.add(b);groups.push(b);return b
 }
 const additive={transparent:true,blending:T.AdditiveBlending,depthWrite:false}
 const glows=batch(new T.PlaneGeometry(),new T.ShaderMaterial({...additive,
 vertexShader:'varying vec2 p;varying vec3 c;void main(){p=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 p;varying vec3 c;void main(){gl_FragColor=vec4(c,pow(max(0.,1.-length(p)),2.65));}'}))
 const dots=batch(new T.OctahedronGeometry(),new T.MeshBasicMaterial(additive))
 const hoops=batch(new T.RingGeometry(.978,1,96),new T.MeshBasicMaterial({...additive,side:T.DoubleSide}))
 const bars=batch(new T.BoxGeometry(),new T.MeshBasicMaterial(additive))
 function emit(b,p,x,y,z,c,k=1){
  if(b.count>=b.instanceMatrix.count)return
  if(k<=0||x<=0)return
  dummy.position.copy(p);dummy.scale.set(x,y,z);dummy.updateMatrix()
  b.setMatrixAt(b.count,dummy.matrix);b.setColorAt(b.count++,color.set(c).multiplyScalar(k))
 }
 function glow(p,r,c,k,flat=false){
  if(flat)dummy.rotation.set(-pi/2,0,0);else dummy.quaternion.copy(camera.quaternion)
  emit(glows,p,r,r,1,c,k)
 }
 function hoop(x,y,z,r,c,k){
  dummy.rotation.set(-pi/2,0,0);emit(hoops,new V(x,y,z),r,r,1,c,k)
 }
 function star(p,r,c,plus=false){
  dummy.quaternion.copy(camera.quaternion)
  if(plus){
   emit(bars,p,r*.29,r,.45,c);emit(bars,p,r,r*.29,.45,c)
  }else{
   emit(dots,p,r,r*.1,r*.1,c);emit(dots,p,r*.09,r*1.35,r*.09,c)
  }
  glow(p,r*3,c,.5)
 }
 function burst(p,d,c,low,mode){
  if(d<0||d>1.47)return
  const life=sat(1-d/1.47)
  for(let i=0;i<(low?22:54);i++){
   const a=2.4*i,u=(d-.27*rand(i))/(.51+rand(i+8)*.68)
   if(u<0||u>1)continue
   const r=(mode===3?15:7)+Math.sqrt(u)*rand(i+2)*(mode===3?60:34)
   const pos=p.clone().add(new V(Math.cos(a)*r,u*(30+rand(i+5)*62),Math.sin(a)*r))
   const size=Math.sin(pi*u)
   if(mode===2&&i%4===0)star(pos,8*size,0x85ffb6,true)
   else if(i%5===0)star(pos,3.8*size,0xfffee1)
   else{
    dummy.rotation.set(0,a,0)
    emit(dots,pos,.81*size,(mode===3?9:3)*size,.81*size,c)
    glow(pos,11,c,.6*size)
   }
  }
  if(mode===3||mode===2){
   hoop(p.x,1,p.z,16+64*(1-life**4),c,life**2)
   hoop(p.x,2+d*55,p.z,23+5*Math.sin(d*7),c,life)
   glow(p,153,c,.9*life,true)
   if(mode===3)for(let i=0;i<22;i++){
    const a=2.4*i+d,r=27+rand(i)*18
    const h=(46+rand(i+4)*61)*Math.sin(pi*life)
    glow(new V(p.x+r*Math.cos(a),h*.5,r*Math.sin(a)),52,c,.13*life)
    dummy.rotation.set(0,a,0)
    emit(dots,new V(p.x+r*Math.cos(a),h*.5,r*Math.sin(a)),1.18,h*.5,1.18,c,life*.73)
   }
  }
 }
 gems.forEach(g=>scene.remove(g))
 return {kit,groups,lamp,geom,crystal,rare,eliteXP,burst,glow,hoop,star,dots,emit,dummy}
}
