'use strict'
// A single footprint list drives rendering, routing, spawning and collisions.
const originalLots=[],marketPads=[]
let marketLots=originalLots
function marketLot(kind,x,y,w,d,color=0){
 marketLots.push({kind,x,y,w,d,color})
}
for(const s of [-1,1]){
 for(const i of [-1,0,1]){
  marketLot('hall',i*760+s*85,s*1060,460,240,i+1)
  marketLot('hall',s*1110,i*635+s*70,230,340,i+1)
 }
 for(const i of [-1,0,1]){
  marketLot('stall',i*360+s*52,s*175,208,88,(i+2+s)%4)
  marketLot('stall',i*365-s*70,s*693,202,96,(i+3+s)%4)
 }
 for(const t of [-1,1]){
  marketLot('stall',s*732,t*245,104,258,s+t+2)
  marketLot('crates',s*565,t*464,118,74)
  marketLot('crates',s*205,t*417,88,102)
  marketPads.push({x:s*345,y:t*332,ready:0})
 }
 marketLot('crates',s*572,0,86,94)
 marketPads.push({x:s*193,y:0,ready:0})
}
const hasLayout=()=>difficulty.number>=2
function marketInside(x,y,r=14){
 return outsideArea(x,y,r)||marketLots.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(y-o.y)<o.d/2+r)
}
function marketResolve(u){
 const r=u.big?22:14
 const [l,h,b,t]=area.bounds
 u.x=clamp(u.x,l+r,h-r);u.y=clamp(u.y,b+r,t-r)
 for(const o of marketLots){
  const dx=u.x-o.x,px=o.w/2+r-Math.abs(dx)
  if(px<=0)continue
  const dy=u.y-o.y,py=o.d/2+r-Math.abs(dy)
  if(py<=0)continue
  if(px<py)u.x=o.x+(dx<0?-1:1)*(o.w/2+r)
  else u.y=o.y+(dy<0?-1:1)*(o.d/2+r)
  if(u.rush>0)u.rush=0
 }
}
// Slab intersection. Shots clear fruit crates, but not kiosks or halls.
function marketBlocked(x,y,X,Y,r=0,shot=false){
 const dx=X-x,dy=Y-y
 for(const o of marketLots){
  if(shot&&o.kind==='crates')continue
  const w=o.w/2+r,h=o.d/2+r,ox=o.x-x,oy=o.y-y
  if(Math.abs(ox-dx/2)>w+Math.abs(dx/2)||Math.abs(oy-dy/2)>h+Math.abs(dy/2))continue
  const a=dx?(ox-w)/dx:-Infinity,b=dx?(ox+w)/dx:Infinity
  const c=dy?(oy-h)/dy:-Infinity,d=dy?(oy+h)/dy:Infinity
  if(Math.max(0,Math.min(a,b),Math.min(c,d))<Math.min(1,Math.max(a,b),Math.max(c,d)))return true
 }
 return false
}
// One shared distance field, recomputed only when the player changes cells.
const marketGrid=90,marketCell=30
let routeField
function marketRoute(){
 const n=marketGrid,cell=marketCell
 const id=(x,y)=>clamp(Math.floor((x+limit)/cell),0,n-1)+n*clamp(Math.floor((y+limit)/cell),0,n-1)
 const cx=i=>i%n*cell-limit+cell/2,cy=i=>Math.floor(i/n)*cell-limit+cell/2
 const free=Uint8Array.from({length:n*n},(_,i)=>+!marketInside(cx(i),cy(i),23))
 const cost=new Int16Array(n*n),q=new Int16Array(n*n)
 let last=-1
 return (e,direct)=>{
  if(e.turnAt>time&&Math.hypot(e.x-hero.x,e.y-hero.y)>50)return e.turn
  e.turnAt=time+.115
  if(!marketBlocked(e.x,e.y,hero.x,hero.y,e.big?21:13))return e.turn=direct
  const goal=id(hero.x,hero.y)
  if(goal!==last){
   last=goal;cost.fill(32000)
   let head=0,tail=0
   cost[goal]=0;q[tail++]=goal
   while(head<tail){
    const i=q[head++]
    for(const j of [i-1,i+1,i-n,i+n]){
     if(!free[j]||cost[j]!==32000||Math.abs(j%n-i%n)>1)continue
     cost[j]=cost[i]+1;q[tail++]=j
    }
   }
  }
  const i=id(e.x,e.y)
  let best=Infinity,turn=direct
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const j=i+dy*n+dx
   if(!free[j]||cost[j]===32000||Math.abs(j%n-i%n)>2)continue
   const x=cx(j),y=cy(j),d=Math.hypot(x-e.x,y-e.y)
   const score=cost[j]*cell+d*.65
   if(d<9||score>=best||marketBlocked(e.x,e.y,x,y,e.big?21:13))continue
   best=score;turn=Math.atan2(y-e.y,x-e.x)
  }
  return e.turn=turn
 }
}
function resetMarket(){
 routeField=marketRoute()
 for(const p of marketPads)p.ready=0
 hero.boostUntil=0
}
function marketStep(){
 marketResolve(hero)
 for(const p of marketPads)if(time>=p.ready&&dist(hero,p)<35){
  hero.boostUntil=time+4;p.ready=time+18
  notify('Рывок по рядам · +35% скорости на 4 с')
 }
}
function marketMarkers(){
 ctx.save()
 for(const p of marketPads){
  const active=time>=p.ready
  ctx.save();ctx.translate(p.x,p.y)
  ctx.strokeStyle=active?'#ffcd58':'#93a2af';ctx.lineWidth=3
  ctx.beginPath();ctx.arc(0,0,35,-Math.PI/2,TAU*(active?1:1-(p.ready-time)/18)-Math.PI/2);ctx.stroke()
  if(active){
   ctx.globalAlpha=.78+.22*Math.sin(time*5)
   ctx.lineWidth=5
   for(const i of [-1,0,1]){
    ctx.beginPath();ctx.moveTo(i*13-5,-12);ctx.lineTo(i*13+3,0);ctx.lineTo(i*13-5,12);ctx.stroke()
   }
  }else{
   ctx.fillStyle='#eee';ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.fillText(Math.ceil(p.ready-time),0,7)
  }
  ctx.restore()
 }
 if(hero.boostUntil>time){
  ctx.strokeStyle='#ffcb53';ctx.lineWidth=3;ctx.beginPath()
  ctx.arc(hero.x,hero.y,23,0,TAU*(hero.boostUntil-time)/4);ctx.stroke()
 }
 ctx.restore()
}
