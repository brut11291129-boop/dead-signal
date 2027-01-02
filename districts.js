'use strict'
// Layout units use the same X / Y ground plane as combat. Each feature is both a mesh and a footprint.
const districtRules=[
 ['Перекрёсток','Лавируй между машинами. Аптечка лежит рядом с такси.'],
 ['Торговые ряды','Жёлтые стрелки ускоряют на 4 с. Через ящики можно стрелять.'],
 ['Прилив','Волна с востока отбрасывает к городу. Отводи орду к воде.'],
 ['Сигнализация','Наступи на знак сирены. Через секунду машины оглушат орду рядом на 3 с.'],
 ['Экспресс','Уйди с мигающих путей. Поезд сбивает всех на линии.'],
 ['Боковой ветер','Порывы сносят к ограждениям. Меняй сторону до смены ветра.'],
 ['Медпункт','Удерживайся у зелёного креста 2 с, чтобы восстановить 30% максимального HP.'],
 ['Сброс пара','Решётки краснеют перед выбросом. Заводи туда врагов.'],
 ['Портовый кран','Тень груза следует за тобой. После фиксации выйди из прямоугольника.'],
 ['Перегрузка сети','Светящийся терминал даёт +60% темпа огня. Активный сектор меняется.'],
 ['Аварийный свет','Во время отключения зомби вне кругов света ускоряются на 55%.'],
 ['Конвейеры','Ленты несут всех по стрелкам. Используй встречный поток против орды.'],
 ['Авианалёт','Красные мишени падают по цепочке. Выводи орду на линию удара.'],
 ['Бастион','Удерживай маяк 2 с. Щит поглотит один удар, пока не потратишь его.'],
 ['Кольцо разряда','Встань в голубую зону до разряда. Вне укрытия удар заденет и тебя, и орду.']
]
let area
function layout(n){
 const a={n,lots:[],pads:[],bounds:[-1350,1350,-1350,1350],effects:[],event:-1}
 const lot=(kind,x,y,w,d,color=0)=>a.lots.push({kind,x,y,w,d,color})
 const pad=(x,y,r=58)=>a.pads.push({x,y,r,ready:0,charge:0})
 const row=(count,step,fn)=>{for(let i=-count;i<=count;i++)fn(i*step,i)}
 const sides=[-1,1]
 switch(n){
 case 1:
  // Paint, road hardware below ankle height and fallen paper are walkable.
  for(const x of [-1350,-450,450,1350])for(const y of [-1350,-450,450,1350]){
   if(Math.abs(x)===450&&y===-450)continue
   lot('house',x,y,310,310)
  }
  for(const s of sides){
   lot('shop',s*369,-408,346,258)
   lot('planter',s*360,100,168,36)
   lot('post',s<0?-165:166,16,10,10)
  }
  for(const x of [-520,-155,160,511]){
   lot('tree',x,-253,44,44)
   lot('tree',x+12,119,44,44)
  }
  for(const x of [-289,422])lot('bench',x,-220,60,21)
  for(const x of [-421,300])lot('bin',x,-238,44,27)
  for(const x of [-165,166])lot('post',x,-214,10,10)
  // Outer junctions share footprints with the renderer, spawns and both route graphs.
  a.junctions=[]
  for(const x of [-900,0,900])for(const y of [-900,-100,900]){
   if(!x&&y===-100)continue
   const flip=(a.junctions.length%2?1:-1)
   a.junctions.push({x,y,flip})
   for(const side of sides){
    lot('avenueTree',x+side*195,y+side*flip*157,44,44)
    lot('lamp',x-side*159,y+side*flip*129,12,12)
   }
  }
  for(const s of sides){
   for(const [x,y] of [[420,-706],[520,703],[1140,-373],[1140,263]]){
    lot('kiosk',s*x,y,194,88)
   }
  }
  for(const x of [-900,0,900])for(const [i,y] of [-1230,-485,396,1230].entries()){
   const side=i%2?1:-1
   lot('avenueTree',x+side*169,y-63,44,44)
   lot('stop',x-side*164,y+49,46,94)
  }
  for(const [x,y,angle,taxi] of [[-336,-137,-.16,true],[340,-56,3.04,false],[-1200,-954,.09,false],[-554,-854,3.07,true],[345,-952,.1,false],[946,-545,1.52,true],[-944,-491,-1.62,false],[-1150,-147,.12,true],[1200,-42,3.06,false],[-850,407,-1.51,true],[851,378,1.62,false],[47,534,1.55,true],[-1187,950,3.06,false],[-338,849,.08,true],[535,953,3.12,false],[1204,850,-.08,true],[48,-1200,1.6,false],[-47,1208,-1.52,false]]){
   a.lots.push({kind:'car',x,y,w:124,d:47,angle,taxi,cos:Math.cos(angle),sin:Math.sin(angle)})
  }
  break
 case 3:
  a.bounds[1]=208
  row(2,500,(y,i)=>{
   lot('kiosk',-540,y+80,230,136,i+2);lot('tower',-1070,y-40,320,290)
   lot('garden',-188,y+185,206,64)
   lot('bench',110,y-113,54,94)
   lot('garden',-770,y-134,92,128)
  });break
 case 4:
  row(2,478,(x,i)=>row(2,490,(y,j)=>{
   lot('bus',x+70*(j%2),y+154,275,93,(i+j+5)%4)
   lot('tyres',x-133,y-87,82,73);pad(x+127,y-62,35)
  }));break
 case 5:
  row(2,525,(x,i)=>{
   lot('bench',x+231,0,124,62)
   for(const s of sides){
    lot('kiosk',x,s*452,170,116,i+2)
    lot('train',x+88,s*868,393,116)
    lot('bench',x-98,s*1140,144,63)
   }
  });break
 case 6:
  a.bounds=[-301,301,-1350,1350]
  row(2,508,(y,i)=>{
   for(const s of sides)lot('pylon',s*252,y,98,133)
   lot('barricade',105*(i%2?1:-1),y+213,184,54)
  });break
 case 7:
  row(1,805,x=>row(1,806,y=>{
   pad(x,y-145,66)
   for(const s of sides){
    lot('ward',x+252*s,y-70,148,417)
    lot('bed',x+82*s,y+212,76,145)
   }
  }));break
 case 8:
  row(2,482,(x,i)=>row(2,470,(y,j)=>{
   lot('tank',x-128,y-132,137,137)
   lot('pipe',x+126,y+155,158,63)
   pad(x+80,y-52,65)
  }));break
 case 9:
  a.bounds[0]=-278
  row(2,530,(y,i)=>{
   lot('crane',-203,y+180,132,126)
   lot('container',243,y-135,104,245,i+2)
   lot('container',615,y+95,280,113,2-i)
   lot('container',1100,y-68,244,107,i+2)
  });break
 case 10:
  row(1,794,x=>row(1,795,y=>{
   for(const s of sides){
    lot('tower',x+245*s,y-164*s,240,278)
    lot('garden',x+168*s,y+222*s,172,80)
    pad(x+132*s,y,53)
   }
  }));break
 case 11:
  a.bounds=[-1350,1350,-242,242]
  row(3,380,(x,i)=>{
   lot('generator',x+90,168*(i%2?1:-1),147,85)
   pad(x-68,64*(i%2?-1:1),96)
  });break
 case 12:
  row(2,497,(y,i)=>{
   row(2,465,(x,j)=>lot('rack',x+(i%2?88:-88),y+166,268,114,(i+j+5)%4))
   pad(0,y-62,70)
  });break
 case 13:
  row(1,845,(y,i)=>{
   for(const s of sides){
    lot('plane',s*787,y,354,260)
    lot('cart',s*316,y+191*s,108,74)
    lot('cart',s*1111,y-222*s,148,75)
   }
  });break
 case 14:
  for(const size of [265,653,1090]){
   for(const s of sides)for(const t of sides){
    const len=size*.65
    lot('wall',s*size,t*size*.61,82,len)
    lot('wall',t*size*.51,s*size,len,82)
   }
   for(const s of sides)pad(s*(size-88),0,59)
  }break
 case 15:
  for(const s of sides)for(const t of sides){
   lot('reactor',s*235,t*235,155,155)
   lot('wall',s*580,t*332,250,84)
   lot('wall',s*332,t*580,84,250)
   lot('reactor',s*949,t*933,262,262)
   lot('barricade',s*188,t*1122,203,69)
   lot('barricade',s*1122,t*188,69,203)
  }
  for(const x of [-800,0,800])for(const y of [-800,0,800])pad(x,y,140)
  break
 }
 return a
}
function outsideArea(x,y,r=0){
 const [l,h,b,t]=area.bounds
 return x<l+r||x>h-r||y<b+r||y>t-r
}
function prepareDistrict(n){
 area=layout(n)
 marketLots=n===2?originalLots:area.lots
 resetMarket()
 if(n===1){items=[{x:-244,y:-100,med:true}];return}
 const med=[ [0,-320],[-120,0],[0,300],[0,-120],[-270,-30],[20,205] ].find(([x,y])=>!marketInside(x,y,25))
 items=med?[{x:med[0],y:med[1],med:true}]:[]
}
function zoneImpact(condition,power,player=true){
 if(player&&condition(hero))hurt()
 for(const e of mobs)if(e.hp>0&&condition(e))damage(e,e.big?power*.18:power)
}
function areaTick(dt){
 const {n,pads}=area
 const all=[hero,...mobs]
 const cycle=period=>{area.phase=time%period;return Math.floor(time/period)}
 const within=(p,u)=>dist(p,u)<p.r
 const burst=(p,r)=>area.effects.push({x:p.x,y:p.y,r,t:time})
 const fire=(p,r,power)=>{if(n!==8)cue('det');zoneImpact(u=>dist(p,u)<r,power);burst(p,r)}
 const pick=()=>pads.filter(p=>p!==area.safe).reduce((a,b)=>dist(hero,a)<dist(hero,b)?a:b)
 area.effects=area.effects.filter(e=>time-e.t<.65)
 switch(n){
 case 3:{
  const i=cycle(11),edge=208-(area.phase-6)*270
  area.edge=edge
  if(area.phase>=6)for(const u of all)if(!u.big&&u.tide!==i&&u.x>=edge&&u.x<edge+65){
   u.tide=i;u.wash=.52
  }
  for(const u of all)if(u.wash>0){u.x-=dt*(u===hero?165:345);u.wash-=dt}
  break}
 case 4:
  for(const p of pads){
   if(time>=p.ready&&within(p,hero)){p.ready=time+24;p.siren=time+1}
   if(p.siren&&time>=p.siren){
    for(const e of mobs)if(!e.big&&dist(e,p)<228)e.freeze=Math.max(e.freeze,3)
    cue('freeze');burst(p,228);p.siren=0
   }
  }break
 case 5:{
  const i=cycle(9),s=i%2?-1:1
  area.track=s*204;area.train=s*((area.phase-5)*1080-1830)
  if(area.phase>=5){
   const hit=u=>Math.abs(u.y-area.track)<63&&Math.abs(u.x-area.train)<415
   for(const u of all)if(u.train!==i&&hit(u)){
    u.train=i
    if(u===hero)hurt();else damage(u,u.big?135:900)
   }
  }break}
 case 6:{
  const i=cycle(8)
  area.wind=(i%2?-1:1)*(area.phase>=4?97:0)
  for(const u of all)if(!u.big)u.x+=dt*area.wind*(u===hero?1:.75)
  break}
 case 7:case 14:
  for(const p of pads){
   const can=n===7?hero.hp<hero.maxHP:!hero.guard
   p.charge=can&&time>=p.ready&&within(p,hero)?p.charge+dt:0
   if(p.charge>=2){
    if(n===7)restoreHealth('Медпункт')
    else hero.guard=true
    if(n===14)cue('guard')
    p.ready=time+(n===7?48:32);p.charge=0;burst(p,80)
    if(n===14)notify('Бастион · защита от одного удара')
   }
  }break
 case 8:
  pads.forEach((p,j)=>{
   p.phase=(time+j*2.7)%9
   if(p.phase>=7&&!p.hot){p.hot=true;fire(p,p.r,185)}
   if(p.phase<7)p.hot=false
   if(p.hot&&within(p,hero))hurt()
   if(p.hot)for(const e of mobs)if(within(p,e)&&e.hp>0)damage(e,dt*(e.big?14:85))
  });break
 case 9:{
  const i=cycle(10)
  if(area.phase<5.6||!area.target)area.target={x:hero.x,y:hero.y}
  const p=area.target
  if(area.phase>=7&&area.event!==i){
   area.event=i;zoneImpact(u=>Math.abs(u.x-p.x)<128&&Math.abs(u.y-p.y)<73,440);burst(p,114);cue('quake')
  }break}
 case 10:{
  const i=cycle(8)
  pads.forEach((p,j)=>p.active=j%2===i%2)
  hero.network=pads.some(p=>p.active&&within(p,hero));break}
 case 11:
  cycle(13);area.dark=area.phase>=6
  for(const e of mobs)e.darkBoost=area.dark&&!e.big&&!pads.some(p=>within(p,e))
  break
 case 12:
  for(const u of all)if(!u.big)for(let i=0;i<pads.length;i++)if(Math.abs(u.y-pads[i].y)<70){
   u.x+=(i%2?-1:1)*105*dt;break
  }break
 case 13:{
  const i=cycle(12)
  if(area.event!==i){
   area.event=i;area.strikes=[]
  }
  if(area.phase>=6&&!area.strikes.length)for(let j=-2;j<=2;j++)
   area.strikes.push({x:hero.x+(i%2?0:j*136),y:hero.y+(i%2?j*136:0),at:time+2.2+(j+2)*.42})
  for(const p of area.strikes)if(time>=p.at&&!p.done){p.done=true;fire(p,92,370)}
  break}
 case 15:{
  const i=cycle(16)
  if(area.event!==i){
   area.event=i;area.safe=pick();area.discharged=false
  }
  if(area.phase>=15&&!area.discharged){
   area.discharged=true
   zoneImpact(u=>!within(area.safe,u)&&dist(hero,u)<520,180)
   burst(area.safe,150);cue('surge')
  }break}
 }
 marketResolve(hero)
 for(const e of mobs)marketResolve(e)
}
