function createBosses(T,scene,camera,officer,crowd){
 const cards=[
  ['Таран','Волна 5 · рывок','#ff7654','M3 5l8 7-8 7m9-14 8 7-8 7'],
  ['Кислотник','Волна 10 · кислотный залп','#b1f94d','M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2ZM9 15q0 3 3 3'],
  ['Колосс','Волна 15 · ударная волна','#ffc259','M6 4a10 10 0 1 1-3 13m6-9a5 5 0 1 1-1 7M2 7l10 5-11 1']]
 const zones=[[-83,5],[-29,-57],[23,28]]
 let slam
 const uniforms={safeAngle:{value:.55},pair:{value:[new T.Vector2(),new T.Vector2()]},t:{value:0},kind:{value:0},sites:{value:zones.map(p=>new T.Vector2(...p))}}
 const floor=new T.Mesh(new T.PlaneGeometry(1100,1100),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p;void main(){p=(uv-.5)*vec2(1100.,-1100.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
  varying vec2 p;uniform float t,kind,safeAngle;uniform vec2 pair[2];uniform vec2 sites[3];
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  float glow(float d,float w){return exp(-abs(d)/w);}
  float edge(float x){return 1.-smoothstep(-.7,.7,x);}
  void main(){
   vec3 col=vec3(0);float opacity=0.;
   if(kind<.5){
    float age=t-1.42,x=234.-p.x,y=abs(p.y),pos=clamp(age*650.,0.,468.);
    float mask=edge(abs(p.x)-234.)*edge(y-44.);
    float arrow=glow(mod(x+y*.91-t*88.,62.)-31.,1.9)*edge(y-23.);
    float stripe=glow(y-42.,1.6)+.37*glow(y-42.,6.);
    float hot=clamp(.24+age*.3+.11*sin(t*16.),0.,1.);
    float trail=glow(x-pos,90.)*edge(x-pos);
    float h=age<0.?stripe+arrow:trail*(.32+stripe+noise(p*.23)*.5);
    col=mix(vec3(.94,.05,.016),vec3(1.,.82,.33),h);
    opacity=mask*(age<0.?hot+h:1.6*h*(1.-smoothstep(2.14,2.7,t)));
   }else if(kind<1.5){
    for(int i=0;i<3;i++){
     float d=t-1.48-.31*float(i);
     vec2 q=p-sites[i];float r=length(q),a=atan(q.y,q.x);
     float n=noise(q*.13+t*.55)+.35*noise(q*.35-t);
     float radius=35.+4.*sin(5.*a)+3.*cos(8.*a+t)+n*5.;
     float wave=glow(r-36.,1.2);
     if(d<0.){
      float fill=edge(r-36.*clamp(1.+d/1.35,0.,1.));
      float m=(wave+.22*edge(r-36.)+.25*fill+.45*glow(r-29.,.75)*step(.5,fract(a*2.55)))*smoothstep(-1.48,-1.23,d);
      if(m>opacity){opacity=m;col=vec3(1.,.22,.065)+wave*vec3(0.,.56,.25);}
     }else{
      float rim=r-radius*smoothstep(-.08,.22,d);
      float froth=glow(rim,2.)+.6*glow(n-.86,.09);
      float m=(.83*edge(rim)+.42*glow(rim,6.))*(1.-smoothstep(3.43,4.,t));
      if(m>opacity){opacity=m;col=mix(vec3(.078,.26,.025),vec3(.76,1.,.04),froth+.46*n);}
     }
    }
   }else{
    vec2 q=p-(pair[0]+pair[1])*.5;float r=length(q),a=abs(atan(q.y,-q.x)-safeAngle);
    a=min(a,6.283185-a);
    float border=(a-.57)*r,safe=edge(border),side=glow(border,1.2);
    float age=t-1.65,front=age*158.;
    float dust=noise(q*.18)*5.+noise(q*.06)*9.;
    float d=mix(min(distance(p,pair[0]),distance(p,pair[1])),r,smoothstep(.03,.38,age));
    float rim=glow(d-front+(dust-7.)*smoothstep(.0,.32,age),2.2)+.55*glow(d-front,9.);
    float crack=glow(sin(29.*atan(q.y,q.x)+noise(q*.1)*2.),.095)*edge(r-front);
    float range=edge(r-300.)*smoothstep(17.,35.,r);
    if(age<0.){
     float tick=glow(r-296.,1.8)+.22*glow(mod(r+54.*t,39.)-19.,2.);
     col=mix(vec3(1.,.22,.04),vec3(.19,1.,.78),safe);
     opacity=range*(side+mix(.16+tick,.13,safe));
    }else{
     col=mix(vec3(.96,.27,.028)+rim*vec3(.34,.59,.19),vec3(.23,1.,.74),safe);
     opacity=(1.-smoothstep(2.8,3.54,t))*(range*(side+.12*safe+.55*crack*(1.-safe))+(1.-safe)*rim);
    }
   }
   gl_FragColor=vec4(col,clamp(opacity,0.,1.));
  }`}))
 floor.rotation.x=-Math.PI/2;floor.position.y=.6;floor.renderOrder=1;scene.add(floor)
 const dummy=new T.Object3D(),color=new T.Color(),sat=x=>Math.min(1,Math.max(0,x)),rand=i=>{const x=Math.sin(9+i*172)*3189;return x-Math.floor(x)}
 const ease=x=>sat(x)**2*(3-2*sat(x))
 function batch(geom,material){
  const b=new T.InstancedMesh(geom,material,520);b.frustumCulled=false;b.setColorAt(0,color);scene.add(b);return b
 }
 const rock=batch(new T.DodecahedronGeometry(),new T.MeshStandardMaterial({roughness:.65}))
 const sparks=batch(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial())
 const mist=batch(new T.PlaneGeometry(),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:'varying vec2 v;varying vec3 c;void main(){v=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;varying vec3 c;void main(){gl_FragColor=vec4(c,pow(max(0.,1.-length(v)),2.5));}'}))
 mist.renderOrder=3
 const lights=zones.map(()=>{const l=new T.PointLight(0xff6317,0,120,1.65);scene.add(l);return l})
 function piece(b,x,y,z,s,c,k=1,elong=1){
  if(s<=0)return
  dummy.position.set(x,y,z);dummy.scale.set(s*elong,s,s)
  if(b===mist)dummy.quaternion.copy(camera.quaternion)
  else dummy.rotation.set(y*.12,0,b===rock?x:0)
  dummy.updateMatrix();b.setMatrixAt(b.count,dummy.matrix);b.setColorAt(b.count++,color.set(c).multiplyScalar(k))
 }
 function light(i,x,y,z,c,power){const l=lights[i];l.position.set(x,y,z);l.color.set(c);l.intensity=power}
 const phase={}
 function draw(id,t,low){
  if(!slam&&id===2){
   slam=makeSlam(T,scene,crowd.batches[2])
   slam.contacts.forEach((v,i)=>uniforms.pair.value[i].set(v.x,v.z))
  }
  if(slam)slam.body.visible=id===2
  uniforms.kind.value=id;uniforms.t.value=t
  for(const l of lights)l.intensity=0
  for(const b of [rock,sparks,mist])b.count=0
  const n=low?42:90,fire=0xff781a
  let bx=0,bz=0,hx=-83,hz=0,pose=40,size=1.8,move=0
  crowd.begin()
  if(id===0){
   const d=t-1.42,f=sat(d/.72)
   bx=234-468*f;move=ease((t-.75)/.8);hz=82*move
   pose=d<0?40+8*sat(t/1.42):d<.72?49+(32*d)%10:40
   phase.textContent=d<0?'Уйди вбок':d<.72?'Рывок':'Проход открыт'
   for(let i=0;i<n;i++){
    const age=d-rand(i)*.72,u=age/.56
    if(u<0||u>=1)continue
    const x=234-468*rand(i)-u*37,z=(i%2?1:-1)*(12+u*rand(i+8)*47),y=2+u*(1-u)*rand(i+17)*125
    piece(rock,x,y,z,2.8*(1-u),0x554843)
    piece(mist,x,y,z,32+u*35,0xe68c46,.27*(1-u))
    if(i%2)piece(sparks,x,y+7,z,.85*(1-u),0xffce65,1,13)
   }
   light(0,bx,28,0,fire,12000*sat((1-d)*3))
  }else if(id===1){
   bx=122;size=1.65;move=ease((t-.51)/1.07);hz=5+76*move
   pose=20+17*ease((t-.4)/.8)
   phase.textContent=t<1.48?'Выйди из кругов':'Обойди кислоту'
   zones.forEach(([x,z],i)=>{
    const d=t-1.48-i*.31,fade=sat((4-t)*2)
    for(let j=0;j<14;j++){
     const u=1+(d-j*.013)/.94
     if(u<0||u>1||d>0)continue
     const px=bx-12+(x-bx+12)*u,py=56*(1-u)+u*(1-u)*262,s=1-j/14
     piece(sparks,px,py,z*u,7*s,j?0xb5ff26:0xf8ffad)
     piece(mist,px,py,z*u,47*s,0x82ff0a,.86)
    }
    if(d<0)return
    light(i,x,21,z,0x92ff07,(2600+9000*sat(1-d*3))*fade)
    for(let j=0;j<n/2;j++){
     const a=j*2.4,r=rand(j)*36,k=(d*1.6+rand(j+6))%1
     const splash=d<.62,dist=splash?r*d*2.5:r
     const h=splash?d*(.62-d)*340*rand(j+2):k*9
     const px=x+Math.sin(a)*dist,pz=z+Math.cos(a)*dist
     piece(sparks,px,2+h,pz,fade*(splash?2.3*sat(1-d/.62):2*(1-k)),0xe1ff67)
     piece(mist,px,h+4,pz,20,0xaffc10,.32*fade)
    }
   })
  }else{
   bx=18;size=2.1;move=ease((t-.74)/1.12);hz=-52+123*move
   const age=t-1.65
   slam.draw(t);bz=slam.body.position.z
   if(age>=0&&age<.48)slam.contacts.forEach((p,i)=>{
    const f=sat(1-age/.48)
    light(i+1,p.x,9,p.z,fire,12500*f*f)
    piece(mist,p.x,5,p.z,74,0xffa023,1.4*f*f)
    for(let j=0;j<n/3;j++){
     const a=j*2.4,r=age*(37+rand(j)*86),x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a),y=2+age*f*rand(j+1)*211
     piece(rock,x,y,z,2.7*f,0x704638)
     piece(sparks,x,y+1,z,1.3*f,0xffc257)
    }
   })
   phase.textContent=age<0?'Войди в зелёный сектор':age<.24?'Удар кулаками':age<1.35?'Ударная волна':'Волна прошла'
   light(0,bx,31,0,fire,age<0?0:14000*sat(1-age*1.8))
   for(let j=0;j<n*2;j++){
    const a=1.13+rand(j)*5.11,r=27+rand(j+5)*206,d=age-r/158
    if(d<0||d>.55)continue
    const x=bx-r*Math.cos(a),z=r*Math.sin(a),h=1+d*(.55-d)*(120+rand(j+7)*405)
    piece(rock,x,h,z,(2+rand(j)*4)*sat(1-d/.55),0x78554b)
    piece(mist,x,h,z,51,fire,.65*sat(1-d/.55))
    piece(sparks,x,h+5,z,1.5*sat(1-d/.55),0xffdb62)
   }
  }
  if(id!==2)crowd.put(id===1?1:2,bx,bz,id===0&&t<2.14?Math.PI:Math.atan2(hz,hx-bx),size,pose,{look:0})
  crowd.end()
  for(const b of [rock,sparks,mist])b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true
 }
 function setSites(list){
  list.forEach(([x,z],i)=>{zones[i]=[x,z];uniforms.sites.value[i].set(x,z)})
 }
 return {setSites,safeAngle:uniforms.safeAngle,draw,cards,zones,floor,rock,sparks,mist,lights,width:i=>i===0?586:382}
}
