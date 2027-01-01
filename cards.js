'use strict'
const paths={
 surge:['Разряд','#55d9ff','bolt fork arc charge','ϟ'],
 det:['Пламя','#ff905b','fire crit ember fuse','♨'],
 storm:['Холод','#99afff','ice chill brittle snow','❄'],
 rail:['Баллистика','#67e3bc','pierce reload caliber hunt','◎'],
 volley:['Шквал','#f7ca63','double rate bounce mag','»']
}
const combos=Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,p[2].split(' ')]))
const pairs={
 plasma:['surge','det','Плазменный взрыв','Раз в 1,4 с попадание бьёт на 120 в радиусе 105 и поджигает на 4 с.'],
 blizzard:['surge','storm','Грозовая стужа','Раз в 1,5 с разряд бьёт до 8 целей на 70 и замораживает обычных врагов на 1 с.'],
 coil:['surge','rail','Рельс Теслы','Каждый пробитый Рельсотроном враг передаёт разряд на 80 урона двум соседям.'],
 web:['surge','volley','Электросеть','Каждый третий залп выпускает из точки попадания 6 разрядов по 65 урона.'],
 steam:['det','storm','Термошок','Раз в 0,9 с удар по горящей и охлаждённой цели наносит 240 урона и бьёт соседей на 90.'],
 lava:['det','rail','Огненный след','Каждое попадание Рельсотрона поджигает врагов в радиусе 70 и наносит 95 урона.'],
 meteor:['det','volley','Метеорный дождь','Каждый третий залп взрывает до трёх разных целей. По 60 урона в радиусе 65 и поджог.'],
 shard:['storm','rail','Ледокол','Рельсотрон наносит ещё 180 урона и замораживает обычных врагов в радиусе 90 на 0,8 с.'],
 avalanche:['storm','volley','Лавина','Каждый третий залп выпускает вокруг героя волну холода на 105 урона в радиусе 190.'],
 overload:['rail','volley','Перегрузка','Каждый пятый залп выпускает веер из пяти снарядов с уроном ×2,25 и пробитием.']
}
const isSSS=k=>Object.hasOwn(pairs,k)
const core=t=>combos[t][0]
const complete=(d,t)=>!!d[t]&&progressOf(d,t)>=3&&d[core(t)]===3
const pairReady=(d,k)=>complete(d,pairs[k][0])&&complete(d,pairs[k][1])
const pairKeys=Object.keys(pairs)
const samplePair=k=>{
 const deck={[k]:1}
 for(const t of pairs[k].slice(0,2)){
  const [a,b,c]=combos[t]
  Object.assign(deck,{[a]:3,[b]:1,[c]:1,[t]:1})
 }
 return deck
}
const special=k=>isSSS(k)||Object.hasOwn(combos,k)
const branch=k=>Object.keys(combos).find(t=>combos[t].includes(k))
const progressOf=(deck,t)=>combos[t].filter(k=>deck[k]).length
const supers=deck=>Object.keys(combos).filter(k=>deck[k]).length
const eligible=(deck,k)=>isSSS(k)?pairReady(deck,k):!special(k)||progressOf(deck,k)>=3
const maxRank=k=>special(k)||['fork','arc','charge','ember','fuse','chill','snow','brittle','heal'].includes(k)?1:3
const cards={
 bolt:['Молния','+17% шанса за ранг поразить до двух соседей по 32 урона.'],
 fork:['Развилка','+10% шанса разряда. До трёх соседей по 24 урона.'],
 arc:['Дуга','+10% шанса разряда. До четырёх соседей по 19 урона. С Развилкой — по 24.'],
 charge:['Конденсатор','+10% шанса разряда и +35% к его урону.'],
 surge:['Грозовой фронт','Разряд раз в 0,85 с бьёт до 8 врагов на 65 урона.'],
 fire:['Огонь','Поджог на 3 с. +5 урона в секунду за ранг. На III горит 5 с.'],
 crit:['Критический удар','+15% шанса двойного урона за ранг. На III урон тройной.'],
 ember:['Искры','Каждое попадание поджигает цель и одного соседа на 2 с.'],
 fuse:['Запал','+30% урона снарядом по горящим. 20% шанса поджечь цель на 2 с.'],
 det:['Детонация','Крит по горящей цели взрывает её и поджигает соседей. Один взрыв на залп. Даёт минимум 18% крита.'],
 ice:['Лёд','Цель и ближайший сосед в радиусе 85 замедляются на 22% за ранг, бегуны на 14%. На III шанс заморозки 18%.'],
 chill:['Иней','Охлаждение длится 3 с. Цель и ближайший сосед замедляются минимум как при Льде I.'],
 brittle:['Хрупкость','+30% урона снарядом по охлаждённым. Охлаждает цель и ближайшего соседа.'],
 snow:['Позёмка','Раз в 0,6 с охлаждает цель и всех в радиусе 85.'],
 storm:['Полярная буря','Попадание по охлаждённой цели раз в 0,9 с замораживает обычных врагов и бьёт до 8 целей на 61.'],
 pierce:['Пробитие','+1 цель навылет за ранг. На III первые три пробития усиливают снаряд на 10% каждое.'],
 reload:['Перезарядка','−20% ко времени смены магазина за ранг. На III первый выстрел наносит тройной урон.'],
 caliber:['Тяжёлый калибр','+12% урона за ранг. На III ещё +25% по боссам и тяжёлым.'],
 hunt:['Охота','+20% урона по отмеченной цели за ранг. На III бонус всегда действует по боссам.'],
 rail:['Рельсотрон','Каждый четвёртый залп выпускает центральный снаряд с четырёхкратным уроном на 8 целей.'],
 double:['Двойной выстрел','Дополнительный снаряд с 45%, затем 75% урона. На III два дополнительных по 75%.'],
 rate:['Темп','+15% к частоте выстрелов за ранг. На III ещё 10 патронов в магазине.'],
 bounce:['Рикошет','Один отскок, затем два. На III три отскока и раздвоение при первом.'],
 mag:['Расширенный магазин','+8 патронов за ранг. На III последние 8 патронов бьют вдвое сильнее.'],
 volley:['Перекрёстный огонь','Каждый третий залп выпускает ещё два боковых снаряда по 85% урона.'],
 ...Object.fromEntries(pairKeys.map(k=>[k,pairs[k].slice(2)])),
 heal:['Аптечка','Восстанавливает 30% максимального HP.']
}
function cardInfo(k,bow){
 if(bow){
  if(k==='mag')return ['Наконечник','+12% урона стрелы за ранг. На III стрела пробивает ещё одну цель.']
  if(k==='reload')return ['Натяжение','−10% ко времени натяжения за ранг. На III каждая пятая стрела наносит тройной урон.']
  if(k==='rate')return ['Темп','+15% к частоте выстрелов за ранг.']
 }
 return cards[k]
}
function deal(deck,wounded=false,rng=Math.random,luck=0){
 const pool=Object.keys(cards).filter(k=>k==='heal'?wounded:eligible(deck,k)&&(deck[k]||0)<maxRank(k))
 const result=[]
 while(result.length<3&&pool.length){
  const weights=pool.map(k=>weightOf(deck,k)*(special(k)?1+luck:1))
  let r=rng()*weights.reduce((a,b)=>a+b,0),i=0
  while(i<pool.length-1&&r>=weights[i])r-=weights[i++]
  result.push(pool.splice(i,1)[0])
 }
 return result
}

function weightOf(d,k){
 if(isSSS(k))return 4
 if(special(k))return 2
 if(k==='heal')return 1
 const t=branch(k)
 if(k===core(t)&&progressOf(d,t))return d[t]?6:3
 return d[k]?1.2:progressOf(d,t)?1.65:1
}
