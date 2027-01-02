'use strict'
const profileKey='dead-signal.outpost.v2'
const perkIds=['damage','hp','speed','reload','crit','critical','run','pickup','armor','xp','luck']
const maxHealth=rank=>100+rank*10
const units=[5,10,2,-2,1,5,1.5,5,2,2,3]
const perks=Object.fromEntries(prices.map(([name,bonus,steps],i)=>[perkIds[i],[name,steps.length,n=>i===1?maxHealth(n)+' HP':i===8?2*n+'%':(!n?'':i===8?'−':units[i]>0?'+':'')+(n?n*units[i]:0).toLocaleString('ru-RU')+([4,5].includes(i)?' п.п.':'%'),steps,bonus]]))
const ammoTypes={
 basic:['Стандартные',0,'Без дополнительного эффекта'],
 armorPierce:['Бронебойные',250,'+20% урона по тяжёлым и элите'],
 hollow:['Экспансивные',250,'+10% по обычным и бегунам'],
 incendiary:['Зажигательные',350,'10% шанса поджечь на 2 с'],
 electric:['Электрические',350,'+8 п.п. к шансу разряда'],
 cold:['Криогенные',350,'15% шанса охладить на 1,6 с']
}
const weapons={
 rifle:{price:0,info:'30 патронов · средняя дистанция',name:'Автомат',size:30,power:17,delay:.108,reload:1.2,range:385},
 shotgun:{price:100,info:'8 патронов · 5 дробин за выстрел',name:'Дробовик',size:8,power:26,delay:.43,reload:1.45,range:300},
 lmg:{price:150,info:'Урон 14 · короб на 100 · 1000 выстр./мин · смена за 3,8 с',name:'Пулемёт',size:100,power:14,delay:.06,reload:3.8,range:390},
 plasma:{premium:true,info:'12 зарядов · радиус взрыва 88',name:'Плазменная винтовка',size:12,power:49,delay:.27,reload:1.75,range:405},
 bow:{premium:true,info:'Бесконечные стрелы · автонатяжение · пробивает две цели',name:'Лук',size:1,power:105,delay:.45,reload:0,range:425}
}
const owns=id=>profile.unlocked.includes(id)
const usingBow=()=>hero.gun===weapons.bow
const drawProgress=()=>1-clamp(hero.fire/(hero.interval||1),0,1)
function tryWeapon(id){
 start(false,false,true)
 Object.assign(hero,loadout(true));hero.hp=hero.maxHP
 hero.gun=weapons[id];hero.weapon=id;hero.ammo=hero.gun.size;hero.reloadDuration=hero.gun.reload;hero.demo=id
 notify(hero.gun.name+' · проба 60 с без наград')
}
let temporary=false,tab='hero'
function newProfile(){
 return {campaignVersion:2,cleared:0,selected:1,credits:0,...Object.fromEntries(perkIds.map(k=>[k,0])),owned:false,unlocked:['rifle'],gun:'rifle',ammo:'basic',rounds:['basic']}
}
function loadProfile(){
 const p=newProfile()
 try{
  const saved=localStorage.getItem(profileKey)
  const data=JSON.parse(saved||localStorage.getItem('dead-signal.outpost.v1'))
  if(data){
   if(!saved){
    data.hp=Math.ceil(data.hp*10/3)
    data.speed*=2;data.reload*=2
   }
   for(const k of ['credits',...perkIds])if(Number.isSafeInteger(data[k]))p[k]=Math.max(0,Math.min(data[k],perks[k]?.[1]??Number.MAX_SAFE_INTEGER))
   if(Number.isInteger(data.cleared))p.cleared=Math.min(75,Math.max(0,data.cleared)*(data.campaignVersion===2?1:5))
   p.selected=Math.min(75,p.cleared+1)
   p.owned=data.owned===true
   for(const id of Object.keys(weapons))if((Array.isArray(data.unlocked)&&data.unlocked.includes(id)||id==='shotgun'&&p.owned)&&!p.unlocked.includes(id))p.unlocked.push(id)
   if(p.unlocked.includes(data.gun))p.gun=data.gun
   if(Array.isArray(data.rounds))for(const id of Object.keys(ammoTypes))if(data.rounds.includes(id)&&!p.rounds.includes(id))p.rounds.push(id)
   if(p.rounds.includes(data.ammo))p.ammo=data.ammo
  }
 }catch{temporary=true}
 return p
}
const mainProfile=loadProfile()
let profile=mainProfile
const testing=()=>false
// A trial is available for this page session only. Never persist an entitlement.
let lastOwnedGun=mainProfile.gun
function saveProfile(){
 if(testing())return
 if(owns(profile.gun))lastOwnedGun=profile.gun
 try{localStorage.setItem(profileKey,JSON.stringify({...profile,gun:lastOwnedGun}));temporary=false}
 catch{temporary=true}
}
const upgradeCost=k=>perks[k][3][profile[k]]??Infinity
const wallet=()=>profile.credits.toLocaleString('ru-RU')+' кр.'+(testing()?'':temporary?' · Только на эту сессию':'')
function loadout(active){
 const p=active?profile:newProfile(),gun=weapons[p.gun]
 return {gun,weapon:p.gun,maxHP:maxHealth(p.hp),ammo:gun.size,ammoType:p.ammo,
  damageFactor:1+p.damage*.05,speedFactor:1+p.speed*.02,reloadFactor:1-p.reload*.02,
  critBonus:p.crit*.01,critPower:p.critical*.05,moveSpeed:170*(1+p.run*.015),
  pickupRadius:39*(1+p.pickup*.05),armor:p.armor*2/100,xpFactor:1+p.xp*.02,luck:p.luck*.03}
}
function earn(amount){
 if(!hero.campaign||!fullRun()||trial||state!=='play')return
 hero.earned+=amount;profile.credits+=amount;saveProfile()
}
function buy(id){
 if(state!=='shop')return
 if(Object.hasOwn(perks,id)){
  const cost=upgradeCost(id)
  if(profile.credits<cost)return
  profile.credits-=cost;profile[id]++
 }else if(Object.hasOwn(weapons,id)||Object.hasOwn(ammoTypes,id)){
  const gun=Object.hasOwn(weapons,id),owned=gun?profile.unlocked:profile.rounds
  const cost=gun?weapons[id].price:ammoTypes[id][1]
  if(!owned.includes(id)){
   if(gun&&weapons[id].premium)return
   if(profile.credits<cost)return
   profile.credits-=cost;owned.push(id)
   if(id==='shotgun')profile.owned=true
  }
  profile[gun?'gun':'ammo']=id
 }else return
 saveProfile();shop()
}
function priceBadge(price){
 return '<span class="priceBadge" aria-label="Цена '+price+'">'+price+'</span>'
}
function confirmPurchase(id,name,details,cost,selection){
 const card=selection.currentTarget,opened=performance.now()
 if(state!=='shop'||!card.isConnected)return
 const dialog=document.createElement('dialog')
 dialog.id='purchase'
 dialog.setAttribute('aria-labelledby','purchaseName')
 const trial=weapons[id]?.premium&&!owns(id)
 const enough=trial||profile.credits>=cost
 const balance=enough?'Останется '+(profile.credits-cost).toLocaleString('ru-RU'):'Не хватает '+(cost-profile.credits).toLocaleString('ru-RU')
 const rank=perks[id]?'Улучшение · '+(profile[id]+1)+' / '+perks[id][1]:weapons[id]?'Оружие':'Боеприпасы'
 dialog.innerHTML='<small>'+rank+'</small><h2 id="purchaseName">'+name+'</h2><div class="detail">'+details+'</div>'+
  '<div class="payment">'+priceBadge(cost)+'<div>Баланс '+profile.credits.toLocaleString('ru-RU')+'<br><b>'+balance+'</b></div></div>'+
  '<div class="decision"><button class="alt" autofocus>Отмена</button><button class="buyNow">Купить</button></div>'
 if(trial){
  dialog.querySelector('small').textContent='Премиум · Тест'
  dialog.querySelector('.payment').textContent='Бесплатно до перезагрузки страницы. Доступны полные забеги. Деньги и кредиты не списываются.'
  dialog.querySelector('.buyNow').textContent='Испытать'
 }
 const confirm=dialog.querySelector('.buyNow')
 confirm.disabled=!enough
 card.classList.add('pending')
 dialog.onclose=()=>{card.classList.remove('pending');dialog.remove()}
 dialog.querySelector('.alt').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog){
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
 }}
 confirm.onclick=event=>{
  // A second tap can land on the newly opened button under the same finger.
  if(event.detail&&performance.now()-opened<420&&Math.hypot(event.clientX-selection.clientX,event.clientY-selection.clientY)<24)return
  if(!dialog.open||confirm.disabled||!card.isConnected||state!=='shop')return
  confirm.disabled=true
  dialog.close()
  if(trial){profile.gun=id;shop()}else buy(id)
 }
 $('#overlay').append(dialog)
 dialog.showModal()
}
function shop(){
 const actions=[],count=perkIds.reduce((s,k)=>s+profile[k],0)
 for(const [key,title] of [['hero','Герой · '+count+'/130'],['guns','Оружие'],['rounds','Боеприпасы']])
  actions.push([title,()=>{tab=key;shop()},'alt shopTab '+(key===tab?'chosen':'')])
 if(tab==='hero'){
  for(const [id,[name,max,format,steps,bonus]] of Object.entries(perks)){
   const n=profile[id],done=n===max,cost=upgradeCost(id)
   const change=format(n)+(done?'':' → '+format(n+1))
   const detail=id==='hp'?'Аптечка · '+maxHealth(n)*.3+' → '+maxHealth(n+1)*.3+' HP':
    id==='armor'?'Урон обычного зомби на первой карте · '+(34*(100-2*n)/100).toLocaleString('ru-RU')+' → '+(34*(98-2*n)/100).toLocaleString('ru-RU')+' HP':bonus
   const footer=done?'<strong>Максимум</strong>':priceBadge(cost)
   actions.push(['<div class="perkHead">'+perkIcon(id)+'<small>'+n+' / '+max+'</small></div><b>'+name+'</b><span>'+change+'</span><div class="perkFoot"><i style="--pct:'+100*n/max+'%"></i>'+footer+'</div>',
    e=>confirmPurchase(id,name,change+'<br>'+detail,cost,e),'card perk '+id+(profile.credits<cost?' short':''),done])
  }
 }else{
  const guns=tab==='guns'
  for(const [id,v] of Object.entries(guns?weapons:ammoTypes)){
   const equipped=(guns?profile.gun:profile.ammo)===id,locked=!(guns?profile.unlocked:profile.rounds).includes(id)
   const [name,cost,info]=guns?[v.name,v.price,v.info]:v
   const premium=guns&&v.premium
   const footer=premium?'<strong>◆ '+(equipped?(locked?'Тест активен':'Выбрано'):locked?'Испытать':'Взять')+'</strong>':locked?priceBadge(cost):'<strong>'+(equipped?'Выбрано':'Взять')+'</strong>'
   const art=guns?'<canvas class="weaponModel" width="840" height="420" data-weapon="'+id+'" aria-hidden="true"></canvas>':'<small>БОЕПРИПАСЫ</small>'
   actions.push([art+(premium?'<small class="premiumTag">ПРЕМИУМ</small>':'')+'<b>'+name+'</b><span>'+info+'</span>'+footer,
    e=>locked&&!equipped?confirmPurchase(id,name,info,cost??0,e):!equipped&&buy(id),'card gun'+(guns?' weaponCard':'')+(premium?' premium':'')+(equipped?' equipped':locked&&profile.credits<cost?' short':''),equipped&&!guns])
  }
 }
 actions.push(['В меню',menu,'alt'],['Выбрать карту',districtMenu])
 panel('shop','Баланс '+profile.credits.toLocaleString('ru-RU')+(temporary?' · Только на эту сессию':'')+'　 /　 '+weapons[profile.gun].name+' · '+ammoTypes[profile.ammo][0], 'Арсенал',
'Выбери карточку и нажми «Купить».',actions)
 if(tab==='guns'){
  $('p').textContent='Проведи по модели, чтобы повернуть. Нажми на карточку, чтобы выбрать оружие.'
  mountShopModels()
 }
}
