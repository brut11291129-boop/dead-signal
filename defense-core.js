'use strict'
// Distances in world units. The same simulation drives the renderer and balance tests.
const route=[[-525,-210],[257,-210],[257,0],[-257,0],[-257,210],[504,210]]
const pads=[[-355,-105],[-128,-105],[95,-105],[358,-105],[-358,105],[-95,105],[128,105],[355,105]]
const towerStats=[
 {cost:70,damage:12,delay:.39,range:188},
 {cost:95,damage:21,delay:.31,range:207},
 {cost:155,damage:32,delay:.245,range:226}
]
const wavesTD=[
 [15,60,66,1.42],[19,90,69,1.28],[23,125,71,1.16],[26,170,73,1.08],[30,224,76,.99],
 [34,282,79,.91],[38,351,81,.85],[42,426,84,.8],[46,512,87,.75],[52,602,90,.69]
]
const ends=[0]
for(let i=1;i<route.length;i++)ends.push(ends[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]))
const distanceTD=ends.at(-1)
function locate(e){
 let i=1
 while(i<ends.length-1&&ends[i]<e.at)i++
 const [x,z]=route[i-1],dx=route[i][0]-x,dz=route[i][1]-z,t=(e.at-ends[i-1])/(ends[i]-ends[i-1])
 const offset=e.lane*Math.min(1,(e.at-ends[i-1])/42,(ends[i]-e.at)/42)
 e.x=x+dx*t;e.z=z+dz*t+offset*Math.cos(Math.atan2(dz,dx))
 e.x-=offset*Math.sin(Math.atan2(dz,dx));e.dir=Math.atan2(dz,dx)
}
function defenseGame(){
 const g={phase:'build',gold:150,hearts:15,wave:0,kills:0,enemies:[],fallen:[],time:0,total:0,
 towers:pads.map(([x,z])=>({x,z,level:0,cd:0,dir:0,shot:null,kills:0}))}
 g.buy=i=>{
  const t=g.towers[i],s=towerStats[t?.level]
  if(!t||!s||g.gold<s.cost||!['play','build'].includes(g.phase))return false
  t.level++;g.gold-=s.cost;return true
 }
 g.start=()=>{
  if(g.phase!=='build'||!g.towers.some(t=>t.level))return
  g.wave++;g.sent=0;g.next=0;g.phase='play'
 }
 g.tick=dt=>{
  if(g.phase!=='play')return
  g.time+=dt;g.next-=dt
  const [count,hp,speed,gap]=wavesTD[g.wave-1]
  if(g.sent<count&&g.next<=0){
   const j=++g.sent,big=g.wave%5===0&&j===count,tough=!big&&g.wave>=3&&j%6===0,runner=!big&&!tough&&g.wave>=2&&j%4===0
   const max=Math.round(hp*(big?5:tough?1.85:runner?.68:1))
   g.enemies.push({at:0,hp:max,max,speed:speed*(big?.67:tough?.81:runner?1.35:1),lane:big?0:(j%3-1)*13,phase:j,look:g.total++,big,tough,runner,impactAge:1})
   g.next+=gap
  }
  for(const e of g.enemies){
   e.at+=dt*e.speed;e.impactAge+=dt;e.flash=e.impactAge<.065;locate(e)
   if(e.at>=distanceTD){
    e.hp=0;g.hearts=Math.max(0,g.hearts-(e.big?5:e.tough?2:1))
    if(!g.hearts){g.phase='lost';return}
   }
  }
  for(const t of g.towers){
   if(!t.level)continue
   const s=towerStats[t.level-1]
   t.cd=Math.max(0,t.cd-dt)
   let target=null
   for(const e of g.enemies)if(e.hp>0&&(!target||target.at<e.at)&&(t.x-e.x)**2+(t.z-e.z)**2<=s.range**2)target=e
   if(!target)continue
   t.dir=Math.atan2(target.z-t.z,target.x-t.x)
   if(t.cd>0)continue
   t.cd=s.delay
   const e=target
   t.shot={x:e.x,z:e.z,y:e.big?48:e.tough?33:26,time:g.time,dir:t.dir}
   e.hp-=s.damage;e.impactAngle=t.dir;e.impactAge=0;e.flash=true
   if(e.hp<=0){
    const value=e.big?36:e.tough?10:6
    g.gold+=value;t.kills++;g.kills++
    g.fallen.push({...e,value,fallAge:0,startPose:e.lastPose??0})
   }
  }
  g.enemies=g.enemies.filter(e=>e.hp>0)
  g.fallen=g.fallen.filter(e=>(e.fallAge+=dt)<1.55)
  if(g.sent===count&&!g.enemies.length){
   g.phase=g.wave===10?'won':'build'
   for(const t of g.towers){t.shot=null;t.cd=0}
  }
 }
 return g
}
