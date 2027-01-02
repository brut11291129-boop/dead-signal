'use strict'
// Fixed encounter budget. Never scale with inventory, purchases or the current build.
const districts=['Перекрёсток','Старый рынок','Набережная','Автопарк','Вокзал','Северный мост','Больница','Промзона','Верфи','Деловой центр','Тоннель','Складской район','Аэропорт','Цитадель','Последний рубеж']
const districtLights=[0xc0d8ff,0xffcf9a,0x93f1ff,0xd3c0ff,0xffa587,0x94bbff,0xc0f5dd,0xffb079,0x7adbef,0xdfa8ff,0x8c99e2,0xf2cc90,0xaedfff,0xf78788,0xff6348]
const districtId=n=>String(n).padStart(2,'0')
function enterDistrict(n){
 if(!Number.isInteger(n)||n<1||n>campaignSize||n>profile.cleared+1)return
 profile.selected=n
 start(false)
}
function completeDistrict(){
 if(!hero.campaign||trial||!fullRun()||hero.demo||wave!==15||bossKills!==3||time<15*waveLength||hero.hp<=0)return
 if(difficulty.stage!==profile.cleared+1||difficulty.stage>campaignSize)return
 profile.cleared=difficulty.stage
 hero.unlocked=profile.cleared<campaignSize?profile.cleared+1:0
 saveProfile()
}
const campaignSize=districts.length*5
const stageName=n=>districts[Math.floor((n-1)/5)]+' · '+((n-1)%5+1)+'/5'
function mapDifficulty(stage=1,training=false){
 const number=Math.ceil(stage/5)
 if(training)return {...mapDifficulty(12),number,stage}
 // Introductory ramp, then spread the old 14 difficulty increments over 63 stages.
 const p=Math.max(0,stage-12)*14/63
 const ramp=(first,second)=>stage===1?first:second+(1-second)*Math.min(1,(stage-2)/10)
 return Object.freeze({number,stage,attack:ramp(.18,.24)*(1+p*.015),hp:ramp(.40,.48)*1.085**p,
  boss:ramp(.32,.40)*1.10**p,spawn:ramp(.68,.74)*(1+Math.min(p,10)*.018),pace:ramp(.68,.74)})
}
let difficulty=mapDifficulty(1)
// Per wave: enemies/s, health, base speed, runners %, bruisers %, elemental elites %.
const waves=[
 [2.1,24,34,0,0,0],[2.5,26,39,0,0,0],[2.9,29,44,0,0,0],
 [3.3,32,49,0,0,0],[3.6,35,53,0,0,0],[4.1,40,57,7,0,0],
 [4.6,45,61,10,5,0],[5.1,51,65,12,8,0],[5.7,58,68,14,10,2],
 [6.1,65,71,15,12,3],[6.8,75,74,16,13,4],[7.6,88,77,17,15,5],
 [8.4,104,80,18,17,6],[9.3,123,83,19,18,7],[10.1,143,86,20,19,8]
]
const bossNames=['Таран','Кислотник','Колосс']
const introductions={5:'Таран · уходи вбок',6:'Бегуны · оранжевые, быстрые',7:'Тяжёлые · двойное здоровье',9:'Элита · значок показывает сопротивление',10:'Кислотник · выходи из кругов',15:'Колосс · войди в зелёный сектор'}
const fullRun=()=>!practice&&!quick
let bosses=[],bossKills=0,records=[],hitsTaken=0
function logWave(){
 records.push({wave,kills,hitsTaken,level,close:0})
}
function advanceWave(){
 if(!fullRun()||wave>=waves.length||time+1e-8<wave*waveLength)return
 earn(5)
 wave++;logWave();nextSurge=time+8
 if(wave%5===0)spawn(true,315)
 notify('Волна '+wave+' · '+(wave===4&&profile.credits===15?'Хватает на первое улучшение':introductions[wave]||'Орда усиливается'))
}
function configureEnemy(e){
 const [,hp,speed,runner,tank,elite]=waves[wave-1]
 if(e.big){
  e.kind=wave/5-1
  e.bornAt=time;e.attacks=0
  e.hp=e.max=Math.round([1650,3300,6100][e.kind]*difficulty.boss)
  e.speed=[60,75,94][e.kind]*difficulty.pace
  e.size=[29,24,32][e.kind]
  e.next=[1.55,1.35,1.1][e.kind]
  bosses.push(e)
  return
 }
 const roll=random(100)
 e.runner=roll<runner
 e.elite=roll>=runner+tank&&roll<runner+tank+elite
 e.tough=!e.runner&&roll<runner+tank+elite
 e.size=e.runner?10:e.tough?16:12
 e.hp=e.max=Math.round(hp*difficulty.hp*(e.runner?.73:e.elite?2.85:e.tough?2.1:1))
 e.speed=e.runner?92+wave*5+random(10)+Math.max(0,wave-11)*4:(speed+random(11))*(e.tough?.76:1)
 e.speed*=difficulty.pace
 if(e.elite)e.resist=['fire','ice','bolt'][Math.floor(random(3))]
}
function activeBossAttack(e,dt,d,a){
 if(!fullRun()||!e.kind)return false
 if(e.cast){
  const c=e.cast,t=time-c.start
  if(e.kind===1){
   for(let i=0;i<3;i++)if(t>=1.48+i*.31&&t-dt<1.48+i*.31)cue('acid')
   for(let i=0;i<3;i++)if(t>=1.48+i*.31&&t<3.86&&dist(hero,c.sites[i])<37)hurt('acid')
  }else{
   const r=dist(hero,c.center),delta=angle(c.center,hero)-c.safe
   if(t>=1.65&&t-dt<1.65)cue('quake')
   if(!c.hitHero&&t>=1.65&&t<3.55&&Math.abs(r-(t-1.65)*158)<10&&Math.cos(delta)<Math.cos(.57)){
    c.hitHero=true;hurt('quake')
   }
  }
  if(t>=4){e.cast=null;e.next=e.kind===1?1.9:1.45}
  return true
 }
 e.next-=dt
 if(e.next>0||d>(e.kind===1?270:208))return false
 e.attacks++
 const c=e.cast={start:time,angle:a}
 if(e.kind===1){
  const side=Math.atan2(hero.dy||0,hero.dx||0)
  c.sites=[{x:hero.x,y:hero.y},{x:hero.x+Math.cos(side)*86,y:hero.y+Math.sin(side)*86},
    {x:hero.x+Math.cos(side+1.86)*79,y:hero.y+Math.sin(side+1.86)*79}]
  for(const p of c.sites){p.x=clamp(p.x,-limit,limit);p.y=clamp(p.y,-limit,limit)}
 }else{
  c.center={x:e.x+34*Math.cos(a),y:e.y+34*Math.sin(a)}
  c.safe=a+(Math.random()<.5?1:-1)*.92
 }
 e.wind=0
 return true
}
function bossStatus(){
 if(!fullRun())return ''
 return bosses.filter(e=>e.hp>0).map(e=>{
  const a=angle(hero,e),dir='→↘↓↙←↖↑↗'[(Math.round(a*4/Math.PI)+8)%8]
  return dir+' '+bossNames[e.kind]+' '+Math.ceil(e.hp/e.max*100)+'%'
 }).join('   ')
}
function waveReport(){
 const rows=records.map((r,i)=>{
  const end=records[i+1]||{kills,hitsTaken,level}
  return '<tr><td>'+r.wave+'</td><td>'+(end.kills-r.kills)+'</td><td>'+(end.hitsTaken-r.hitsTaken)+'</td><td>'+Math.round(r.close)+' с</td><td>'+end.level+'</td></tr>'
 })
 $('#report').innerHTML='<summary>Баланс по волнам</summary><table><thead><tr><th>Волна</th><th>Убито</th><th>Удары</th><th>Враги рядом</th><th>Уровень</th></tr></thead><tbody>'+rows.join('')+'</tbody></table><p>Враги рядом — время, когда хотя бы один противник был в радиусе 70 единиц.</p>'+bosses.map(e=>{
  const seconds=Math.round((e.killedAt??time)-e.bornAt)
  return '<div>'+bossNames[e.kind]+' · '+seconds+' с · спецатак начато '+e.attacks+(e.hp>0?' · остался жив':'')+'</div>'
 }).join('')
 $('#report').hidden=false
}


let nextMed
// Re-enter along an open street if the player leaves enemies behind or they get stuck.
function approachPoint(dir){
 for(let i=0;i<16;i++){
  const a=dir+Math.ceil(i/2)*(i%2?-1:1)*Math.PI/8
  const x=hero.x+430*Math.cos(a),y=hero.y+430*Math.sin(a)
  if(Math.max(Math.abs(x),Math.abs(y))<limit&&
    (!marketInside(x,y,25)))return {x,y}
 }
 return {x:hero.x*.7,y:hero.y*.7}
}

function drawWarning(e){
 const c=e.cast,t=time-c.start
 if(e.kind===1){
  c.sites.forEach((p,i)=>{
   circle(p.x,p.y,37,t<1.48+i*.31?'#ff60284a':'#a0f420a6')
   circle(p.x,p.y,37,'#ffb266',2)
  })
 }else{
  ctx.save()
  ctx.translate(c.center.x,c.center.y);ctx.rotate(c.safe)
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,300,-.57,.57)
  ctx.fillStyle='#22ffbc55';ctx.fill()
  ctx.beginPath();ctx.arc(0,0,t<1.65?300:(t-1.65)*158,.57,TAU-.57)
  ctx.strokeStyle='#ff613c';ctx.lineWidth=t<1.65?3:16;ctx.stroke()
  ctx.restore()
 }
}

let density=1,trial=null,nextSurge=0
const magSize=()=>hero.gun.size+(rank('rate')===3?10:0)+rank('mag')*8
// Nearby pairs only. Include previous cells that can overlap the largest body.
const neighborOffsets=[-129,-128,-127,-1,0,1,127,128,129]
const occupiedCells=new Map(),cellPool=[]
function separate(){
 const cells=occupiedCells
 cells.clear()
 let used=0
 for(const e of mobs){
  const key=Math.floor(e.x/72)+128*Math.floor(e.y/72)
  for(const off of neighborOffsets){
   const group=cells.get(key+off)
   if(!group)continue
   for(const z of group){
    const x=z.x-e.x,y=z.y-e.y,gap=e.size+z.size+4
    if(x*x+y*y>=gap*gap)continue
    const d=Math.hypot(x,y)||1,force=(gap-d)*.37/d
    if(!e.big){e.x-=x*force;e.y-=y*force}
    if(!z.big){z.x+=x*force;z.y+=y*force}
   }
  }
  let bucket=cells.get(key)
  if(!bucket){
   bucket=cellPool[used]??(cellPool[used]=[])
   used++
   bucket.length=0
   cells.set(key,bucket)
  }
  bucket.push(e)
 }
}

function flank(cap){
 if(!fullRun()||wave<8||time<nextSurge)return
 nextSurge=time+(wave<10?21:wave<13?16:14)
 const n=Math.min(cap-mobs.length,[6,8,10,14,18,23,28,32][wave-8]*density)
 const a=random(TAU)
 for(let i=0;i<n;i++)spawn(false,(wave<11?240:205)+random(60),a+TAU*.87*i/n)
 if(n>0)notify('Окружение · ищи проход')
}
const builds={
 'Детонация':{fire:3,crit:3,ember:1,fuse:1,det:1,rate:3,bounce:2,double:3,pierce:2},
 'Полярная буря':{ice:3,chill:1,brittle:1,snow:1,storm:1,rate:3,bounce:3,double:3,caliber:3},
 'Рельсотрон':{reload:3,pierce:3,rail:1,caliber:3,rate:3,double:3,mag:3},
 'Грозовой фронт':{bolt:3,fork:1,arc:1,charge:1,surge:1,rate:3,bounce:3,double:3,pierce:3},
 'Перекрёстный огонь':{double:3,rate:3,bounce:3,mag:3,volley:1,pierce:3,caliber:3}
}
for(const k of pairKeys){
 const d=samplePair(k)
 let spare=6
 if(!d.rail&&!d.volley){d.pierce=2;spare-=2}
 for(const card of ['rate','double','pierce','caliber','reload']){
  const n=Math.min(spare,3-(d[card]||0))
  if(n)d[card]=(d[card]||0)+n
  spare-=n
 }
 builds['SSS · '+cards[k][0]]=d
}
function laboratory(id=profile.gun){
 const ids=Object.keys(weapons),next=ids[(ids.indexOf(id)+1)%ids.length]
 panel('options','ОРДА ×'+density+' · УРОВЕНЬ 20','Волна 15','Выживи '+waveLength+' секунд и убей Колосса. Любое оружие без покупки, 19 карт, без улучшений магазина и наград.',[
  [weapons[id].name+' · сменить оружие',()=>laboratory(next),'alt'],
  ...Object.keys(builds).map(name=>[name,()=>testBuild(name,id)]),['Назад',menu,'alt']])
}
function testBuild(name,id=profile.gun){
 start(false,false,true)
 hero.weapon=id;hero.gun=weapons[id];hero.reloadDuration=hero.gun.reload
 trial=name;wave=15;level=20;levels={...builds[name]};hero.hasPair=pairKeys.some(rank)
 hero.ammo=usingBow()?1:magSize()
 time=14*waveLength;petState.next=time+15;nextSurge=time+8;nextMed=time+38
 records=[];logWave();mobs=[]
 for(let i=0;i<36*density;i++)spawn(false,220+random(200))
 spawn(true,315);notify(name+' · Колосс')
}
