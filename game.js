'use strict'
const $=q=>document.querySelector(q)
const canvas=$('canvas'), ctx=canvas.getContext('2d')
const TAU=Math.PI*2, limit=1350, waveLength=45
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)
const random=n=>Math.random()*n
const nearest=(a,targets)=>targets.reduce((best,e)=>!best||dist(a,e)<dist(a,best)?e:best,null)
let width,height,scale,state,hero,time,wave,spawnIn,boss,focus,quick,kills,explosions
let fallen=[],lookIndex=[0,0]
let mobs,bullets,items,fx,levels,level,xp,need,noticeUntil,stick,aim,manual
let keys=new Set(),audio
let sector,recoil
function cue(key){if(audio)combatAudio.play(audio,key)}
function resize(){
 width=innerWidth;height=innerHeight
 const ratio=typeof battlePrefs==="undefined"?Math.min(1.6,devicePixelRatio):battlePrefs.ratio()
 canvas.width=width*ratio;canvas.height=height*ratio
 ctx.setTransform(ratio,0,0,ratio,0,0)
 updateView()
}
function updateView(){
 scale=Math.max(.56,Math.min(width/690,height/450,3.2))*(typeof battlePrefs==="undefined"?1:battlePrefs.zoom())
}
resize()
onresize=resize
function sound(from,to,volume,duration){
 if(platform.muted||!audio||audio.state!=='running')return
 const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
 osc.type='triangle'
 osc.frequency.setValueAtTime(from,now)
 osc.frequency.exponentialRampToValueAtTime(to,now+duration)
 gain.gain.setValueAtTime(volume,now)
 gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
 osc.connect(gain).connect(combatAudio.output(audio))
 osc.start();osc.stop(now+duration)
}
function release(){
 keys.clear();stick=aim=manual=null
}
function panel(mode,tag,title,copy,actions){
 if(typeof battlePrefs!=='undefined')battlePrefs.close()
 $('#report').hidden=true;$('#report').open=false
 if(state!==mode)$('#overlay').scrollTop=0
 state=mode;release();$('#overlay').dataset.mode=mode
 $('#hud').hidden=['shop','menu','maps','options'].includes(mode)
 $('#overlay').hidden=false
 $('#tag').textContent=tag
 $('h1').textContent=title
 $('p').textContent=copy
 $('nav').replaceChildren()
 for(const [label,action,style='',disabled=false] of actions){
  const button=document.createElement('button')
  button.className=style;button.disabled=disabled
  button.innerHTML=label
  button.onclick=action
  $('nav').append(button)
 }
}
function resume(){
 if(!platform.locked)platform.sound()
 release();state='play';$('#overlay').hidden=true;$('#hud').hidden=false
}
function menu(){
 panel('menu',weapons[profile.gun].name+'　 /　 '+wallet(),'DEAD SIGNAL','',[
 ['<small>15 ВОЛН　 /　 3 БОССА</small><b>Кампания</b><span>Пройдено районов　'+profile.cleared+' / 15</span><strong>Выбрать карту　→</strong>',districtMenu,'mode campaignMode'],
 ['<small>10 ВОЛН　 /　 8 КРЫШ</small><b>Оборона города</b><span>Tower Defense　·　Эвакуация</span><strong>Начать оборону　→</strong>',()=>location.href='defense.html','mode defenseMode'],
 ['Магазин　↗',shop,'store'],['Настройки и помощь',optionsMenu,'alt options']])
}
function districtMenu(){
 const done=profile.cleared
 panel('maps','КАМПАНИЯ　 /　 '+done+' ИЗ 15　 /　 '+wallet(),'Выбор карты',
 'Пройди 15 волн и уничтожь трёх боссов, чтобы открыть следующий район.',[
 ...districts.map((name,i)=>{
  const n=i+1,locked=i>done,cleared=i<done
  const label=locked?'После карты '+districtId(i):cleared?'✓ Пройдено':'Начать　→'
  return ['<small>'+districtId(n)+'</small><b>'+name+'</b><span>'+label+'</span>',()=>enterDistrict(n),'district '+(n===2?'marketTile ':'tile'+n+' ')+(locked?'locked':cleared?'cleared':'next'),locked]
 }),
 ['← В меню',menu,'alt back'],['Магазин',shop,'alt mapsShop']])
 document.querySelectorAll?.('.district').forEach((b,i)=>{
  b.title='Здоровье зомби ×'+mapDifficulty(i+1).hp.toFixed(2)+' · Боссы ×'+mapDifficulty(i+1).boss.toFixed(2)
 })
 if(done)document.querySelector('.district.next, .district:last-of-type')?.scrollIntoView?.({block:'nearest'})
}
function optionsMenu(){
 panel('options','DEAD SIGNAL','Как играть',[
 'Кампания · Продержись 15 волн и уничтожь трёх боссов. Победа открывает следующий район.',
 'Стартовое здоровье — 100 HP. Броня уменьшает урон, аптечки восстанавливают 30% максимального HP.',
 'Двигайся пальцем, стрелками или WASD. Огонь автоматический. Коснись врага, чтобы выбрать цель. Удерживай кнопку мыши для ручного огня.',
 'Собирай кристаллы и выбирай усиления. Три разных навыка ветки открывают шанс на суперкарточку. Две суперкарточки и обе основы III открывают шанс на SSS.',
 'Искра собирает весь опыт каждые 15 секунд. Кредиты, покупки и открытые районы сохраняются в этом браузере. Усиления действуют до конца забега.',
 'Оборона · Выбирай крыши, строй и улучшай пулемёты. Защити ворота в течение 10 волн. Монеты действуют до конца обороны.'
 ].join('\n\n'),[['Звук и графика',()=>battlePrefs.open(false),'alt preferences'],[platform.muted?'Звук выключен':'Звук включён',()=>{platform.mute();optionsMenu()},'alt'],...(platform.muted||!window.AudioContext?[]:[['Звуки боя',soundGallery,'alt']]),[document.getElementById('fpsReadout').hidden?'Показать FPS':'Скрыть FPS',()=>{toggleFrameRate();optionsMenu()},'alt'],['В меню',menu]])
}
function pause(){
 if(state==='play')panel('pause','ВОЛНА '+wave,'Пауза',districts[difficulty.number-1]+' · '+districtRules[difficulty.number-1][1],[['Продолжить',resume],['Звук и графика',()=>battlePrefs.open(false),'alt preferences'],[platform.muted?'Включить звук':'Выключить звук',()=>{platform.mute();state='play';pause()},'alt'],['В меню',menu,'alt']])
 else if(state==='pause')resume()
}
let fightSpeed=1
const speedButton=$('#fightSpeed')
function setFightSpeed(value){
 fightSpeed=value
 if(!speedButton)return
 speedButton.textContent='×'+value
 speedButton.setAttribute?.('aria-label',value===1?'Удвоить скорость боя':'Вернуть обычную скорость боя')
 speedButton.setAttribute?.('aria-pressed',String(value===2))
}
if(speedButton)speedButton.onclick=()=>{if(state==='play')setFightSpeed(3-fightSpeed)}
$('#pause').onclick=pause
onblur=()=>{release();if(state==='play')pause()}
onkeydown=e=>{
 if(platform.locked)return
 if($('#purchase')?.open)return
 if(typeof battlePrefs!=="undefined"&&battlePrefs.key(e))return
 if(e.code==='Escape'&&!e.repeat){if(['shop','maps','options'].includes(state))menu();else pause()}
 if(state==='play')keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
const cars=[[-320,-165],[328,184],[430,-350],[-600,370],[90,640],[-175,-690],[840,70],[-900,-270]]
const blocks=[-1350,-450,450,1350]
function avoidBuildings(unit){
 if(hasLayout())return marketResolve(unit)
 if(!city)return
 const x=blocks[Math.round((unit.x+1350)/900)]
 const y=blocks[Math.round((unit.y+1350)/900)]
 const dx=unit.x-x,dy=unit.y-y
 if(Math.abs(dx)>=173||Math.abs(dy)>=173)return
 if(Math.abs(dx)>Math.abs(dy))unit.x=x+Math.sign(dx)*173
 else unit.y=y+(Math.sign(dy)||1)*173
}
function start(test,preview=false,sandbox=false){
 if(!preview&&!audio&&window.AudioContext)audio=new AudioContext()
 platform.sound()
 setFightSpeed(1)
 practice=0;quick=test;wave=test==='late'?12:test?7:1;time=spawnIn=kills=explosions=xp=noticeUntil=0
 level=test==='late'?18:test?9:1;need=test?85:24*density
 sector=random(TAU);recoil=0
 boss=focus=null;trial=null
 const campaign=!test&&!preview&&!sandbox,kit=loadout(campaign)
 difficulty=mapDifficulty(campaign?profile.selected:1)
 hero={...kit,campaign,earned:0,x:0,y:0,a:-.6,hp:kit.maxHP,immune:0,reload:0,reloadDuration:kit.gun.reload,fire:0}
 nextMed=38;bosses=[];bossKills=hitsTaken=0;records=[];logWave()
 resetVisuals()
 levels=test?{fire:3,crit:3,ember:1}:{}
 if(test==='late'){
  Object.assign(levels,{rate:3,pierce:2,bounce:2,double:2})
  hero.ammo=magSize()
 }
 lookIndex=[0,0];fallen=[];mobs=[];bullets=[];fx=[];items=[{x:-320,y:-100,med:true}]
 prepareDistrict(difficulty.number)
 
 $('#toast').textContent=''
 resume()
 for(let i=0;i<(test?82:16*density);i++)spawn(false,225+random(225))
 if(test)choose()
 else if(hasLayout())notify(districtRules[difficulty.number-1][1])
 else notify(districts[difficulty.number-1]+' · Боссы на 5-й, 10-й и 15-й волнах')
}
function notify(text){
 $('#toast').textContent=text;noticeUntil=time+3
}
function finish(win){
 panel('end',hero.demo?'ПОЛИГОН · '+hero.gun.name:trial?trial+' · '+hero.gun.name:quick==='late'?'ОРДА · 12':quick?'ДЕТОНАЦИЯ':districts[difficulty.number-1],win?(hero.unlocked?'Открыто · '+districts[hero.unlocked-1]:hero.unlocked===0?'Кампания пройдена':'Выжили'):'Герой пал',
 (fullRun()&&!hero.demo?'Орда ×'+density+' · Волна '+wave+'/15 · Боссы '+bossKills+(trial?'/1 · ':'/3 · '):'')+'Время '+Math.floor(time-(trial?630:0))+' с · Убито '+kills+' · Взрывов '+explosions+' · Уровень '+level+(hero.campaign?' · Заработано '+hero.earned+' кр. · Баланс '+wallet():''),
 [...(hero.unlocked?[['Следующая карта',()=>enterDistrict(hero.unlocked)]]:[]),...(hero.campaign?[['Выбор карты',districtMenu,'alt']]:[]),['Ещё раз',()=>hero.demo?tryWeapon(hero.demo):trial?testBuild(trial,hero.weapon):practice?training(practice):start(quick)],...(trial?[['Другие сборки',()=>laboratory(hero.weapon),'alt']]:[]),...(hero.campaign||hero.demo?[['Магазин',shop]]:[]),['В меню',menu,'alt']])
 
}
const rank=k=>levels[k]||0
function choose(){
 const options=deal(levels,hero.hp<hero.maxHP,Math.random,hero.luck)
 if(quick&&time===0&&!options.includes('det'))options[0]='det'
 panel('cards',quick&&time===0?'ОГОНЬ III + КРИТ III + ИСКРЫ':'УРОВЕНЬ '+level,'Усиление',
 quick==='late'&&time===0?'Волна 12 · 60 секунд. Уже есть темп III, двойной выстрел, пробитие и рикошет II. Полосатые жилеты отмечают крепких зомби.':
 quick&&time===0?'Выбери «Детонацию» и продержись 60 секунд в орде.':'Бой на паузе. Выбери одну карту.',
 options.map(k=>{
  const [name,info]=cardInfo(k,usingBow()),t=branch(k)
  const desc=k==='heal'?info+' До +'+(hero.maxHP*.3)+' HP.':info
  const count=t?progressOf(levels,t)+(rank(k)?0:1):0
  const family=t||k
  const hint=isSSS(k)?' · '+pairs[k].slice(0,2).map(id=>cards[id][0]).join(' + '):k==='heal'?'':(t&&!rank(t)?' · '+(count>=3?'Шанс на ':count+'/3 → ')+cards[t][0]:'')+' · Для SSS нужна основа «'+cardInfo(core(family),usingBow())[0]+'» III'
  const tag=isSSS(k)?'SSS':special(k)?'СУПЕР':k==='heal'?'ЛЕЧЕНИЕ':paths[t][0]+' · '+(rank(k)+1)+'/'+maxRank(k)
  return ['<small style="color:'+(t?paths[t][1]:'#ffce77')+'">'+tag+'</small><b>'+name+'</b><span>'+desc+hint+'</span>',()=>{
   if(k==='heal')restoreHealth(name)
   else {levels[k]=rank(k)+1;if(isSSS(k))hero.hasPair=true;if(k==='mag'&&!usingBow())hero.ammo+=8}
   resume();if(k!=='heal')notify(name);sound(430,950,.08,.23);offerLevel()
  },special(k)?'card hot':'card']
 }))
}
function spawn(big=false,r=400,direction=null){
 let x,y
 for(let i=0;i<30;i++){
  const a=direction!==null&&i<6?direction+random(.65)-.325:random(TAU)
  x=hero.x+Math.cos(a)*r;y=hero.y+Math.sin(a)*r
  if(Math.max(Math.abs(x),Math.abs(y))<limit&&(hasLayout()?!marketInside(x,y,26):!fullRun()||!blocks.some(v=>Math.abs(x-v)<180)||!blocks.some(v=>Math.abs(y-v)<180)))break
 }
 const tough=!fullRun()&&!big&&wave>=6&&Math.random()<Math.min(.34,.1+(wave-6)*.035)
 const baseHP=20+wave*4+Math.max(0,wave-5)**2*1.25
 const hp=big?1650:Math.round(baseHP*(tough?2.3:1))
 const e={x,y,hp,max:hp,big,speed:big?52:quick?43+random(34):26+wave*6+random(12),
  size:big?29:12,wind:0,cool:0,burn:0,slow:0,flash:0,freeze:0,rush:0,prep:0,next:3,phase:random(TAU)}
 // Separate appearance counters preserve the combat RNG and keep consecutive spawns varied.
 e.look=big||fullRun()?0:lookIndex[tough?1:0]++
 e.tough=tough
 if(tough){e.speed*=.85;e.size=15}
 mobs.push(e)
 if(big)boss=e
 if(fullRun()){configureEnemy(e);e.look=e.big?0:lookIndex[e.tough?1:0]++;avoidBuildings(e)}
}
function advanceFalls(dt){
 for(const body of fallen){
  body.fallAge+=dt
  body.impactAge+=dt
  body.flash=Math.max(0,body.flash-dt)
 }
 while(fallen.length&&fallFade(fallen[0])>=1)fallen.shift()
}
function damage(e,n){
 if(e.hp<=0)return
 e.hp-=n;e.flash=.085
 if(e.hp<=0){
  kills++;cue(e.big?'bossDeath':'fall')
  const facing=e.prep>0||e.rush>0?e.direction:angle(e,hero)
  if(fallen.length>=FALL_LIMIT)fallen.splice(fallen[0].big?1:0,1)
  fallen.push({x:e.x,y:e.y,phase:e.phase,look:e.look,kind:e.kind,runner:e.runner,elite:e.elite,big:e.big,tough:e.tough,facing,fallAge:0,
   startPose:e.lastPose??infectedPose(e,time),impactAngle:e.impactAngle,impactAge:e.impactAge??1,flash:.055})
  if(e===focus)focus=null
  e.prep=e.rush=0
  items.push({x:e.x,y:e.y,born:time,elite:fullRun()?e.elite:e.tough})
  if(fullRun()&&!e.big&&hero.hp<hero.maxHP&&time>=nextMed){
   items.push({x:e.x,y:e.y,med:true});nextMed=time+38
  }
  if(e.big){
   if(fullRun()){e.killedAt=time;bossKills++;earn([5,8,12][e.kind]);notify(bossNames[e.kind]+' повержен · '+bossKills+(trial?'/1':'/3'))}
   items.push({x:e.x,y:e.y+30,med:true})
   for(let i=0;i<12;i++)items.push({x:e.x+random(80)-40,y:e.y+random(80)-40,born:time})
  }
 }
}
function pairHit(e,b){
 const v=b.volley
 function burst(key,center,radius,power,burn=0,freeze=0){
  signal('sss',center,1.6,{key,angle:b.a})
  if(!city)fx.push({x:center.x,y:center.y,t:.36,max:.36,radius})
  if(!freeze)explosions++
  for(const z of mobs){
   if(z.hp<=0||dist(center,z)>radius)continue
   if(burn)z.burn=Math.max(z.burn,burn)
   if(freeze){
    z.slow=Math.max(z.slow,2)
    if(!z.big&&z.resist!=='ice')z.freeze=Math.max(z.freeze,freeze)
   }
   damage(z,power*(z.resist===(freeze?'ice':'fire')?.35:1))
  }
 }
 function arcs(key,n,power,freeze=false){
  const targets=[]
  for(const z of mobs){
   if(z===e||z.hp<=0||dist(e,z)>195)continue
   targets.push({x:z.x,y:z.y})
   if(!city)fx.push({x:e.x,y:e.y,to:z,t:.18,max:.18})
   if(freeze&&!z.big&&z.resist!=='ice')z.freeze=Math.max(z.freeze,1)
   damage(z,power*(z.resist==='bolt'?.32:1))
   if(!--n)break
  }
  if(targets.length)signal('sss',e,1.6,{key,targets,angle:b.a})
 }
 if(rank('steam')&&e.burn&&e.slow&&time>=(hero.steamAt||0)){
  hero.steamAt=time+.9;damage(e,240);burst('steam',e,85,90)
 }
 if(rank('plasma')&&time>=(hero.plasmaAt||0)){
  hero.plasmaAt=time+1.4;burst('plasma',e,105,120,4)
 }
 if(rank('blizzard')&&time>=(hero.blizzardAt||0)){
  hero.blizzardAt=time+1.5;arcs('blizzard',8,70,true)
 }
 if(b.rail){
  if(rank('coil'))arcs('coil',2,80)
  if(rank('lava'))burst('lava',e,70,95,3)
  if(rank('shard')){damage(e,180);burst('shard',e,90,0,0,.8)}
 }
 if(v.third){
  if(rank('web')&&!v.web){v.web=true;arcs('web',6,65)}
  if(rank('meteor')){
   v.targets??=new Set()
   if(v.targets.size<3&&!v.targets.has(e)){v.targets.add(e);burst('meteor',e,65,60,3)}
  }
 }
}
function hit(e,b){
 const critical=Math.random()<Math.max(rank('crit')*.15,rank('det')*.18)+hero.critBonus
 const explode=critical&&e.burn>0&&rank('det')&&!b.volley.exploded
 if(!city)fx.push({x:b.x,y:b.y-16,t:.15,max:.15,spark:true,a:b.a,critical})
 if(!b.plasma||critical)signal('hit',b,.5,{h:b.h,kind:critical?2:b.ricochet?4:rank('pierce')?3:1,a:b.a})
 cue(b.plasma?'ionBurst':critical?'crit':b.pierce>0?'pierce':'hit')
 e.impactAge=0;e.impactAngle=b.a
 const hunt=e===focus||e.big&&rank('hunt')===3
 const ammo=hero.ammoType
 const bonus=ammo==='armorPierce'&&e.tough?1.2:ammo==='hollow'&&!e.big&&!e.tough?1.1:1
 damage(e,b.power*bonus*(rank('fuse')&&e.burn?1.3:1)*(rank('brittle')&&e.slow?1.3:1)*(hunt?1+.2*rank('hunt'):1)*(rank('caliber')===3&&(e.big||e.tough)?1.25:1)*(critical?(rank('crit')===3?3:2)+hero.critPower:1))
 if(b.plasma){
  const radius=88
  // Each direct contact emits one pulse. Splash doesn't trigger cards or further pulses.
  signal('ionBurst',e,.34,{radius,angle:b.a})
  const walls=hasLayout()
  for(const z of mobs){
   if(z===e||z.hp<=0)continue
   const d2=(z.x-e.x)**2+(z.y-e.y)**2
   if(d2>=radius*radius||walls&&marketBlocked(e.x,e.y,z.x,z.y,0,true))continue
   damage(z,b.power*(.72-.40*Math.sqrt(d2)/radius))
  }
 }
 if(ammo==='incendiary'&&Math.random()<.1)e.burn=Math.max(e.burn,2)
 if(ammo==='cold'&&Math.random()<.15)e.slow=Math.max(e.slow,1.6)
 if(rank('fire'))e.burn=rank('fire')===3?5:3
 if(rank('ember')||rank('fuse')&&Math.random()<.2)e.burn=Math.max(e.burn||0,2)
 if(rank('ember')){
  const z=mobs.find(z=>z!==e&&z.hp>0&&!z.burn&&dist(e,z)<78)
  if(z)z.burn=2
 }
 const duration=rank('chill')?3:1.6
 if(rank('ice')||rank('chill')||rank('brittle')){
  e.slow=Math.max(e.slow,duration)
  let near=null,limitSq=85*85
  for(const z of mobs){
   if(z===e||z.hp<=0)continue
   const d2=(z.x-e.x)**2+(z.y-e.y)**2
   if(d2>=limitSq||hasLayout()&&marketBlocked(e.x,e.y,z.x,z.y,0,true))continue
   near=z;limitSq=d2
  }
  if(near){
   if(!near.slow)signal(1,near,.46,{speed:7,target:near})
   near.slow=Math.max(near.slow,duration)
  }
 }
 if(rank('snow')&&time>=(hero.snowAt||0)){
  hero.snowAt=time+.6
  for(const z of mobs)if(dist(e,z)<85)z.slow=duration
 }
 if(rank('ice')===3&&!e.big&&e.resist!=='ice'&&Math.random()<.18)e.freeze=.7
 if(e.burn&&!explode&&(!e.flameUntil||time>e.flameUntil)){signal(0,e,1.55,{speed:2.1,target:e});e.flameUntil=time+1.5}
 if(e.slow&&e.hp>0)signal(1,e,e.freeze?.7:.46,{speed:e.freeze?4.7:7,target:e})
 if(explode){
  signal(3,e,1.3,{speed:1.28})
  b.volley.exploded=true
  const radius=84
  if(!city)fx.push({x:e.x,y:e.y,t:.36,max:.36,radius})
  explosions++
  for(const z of mobs){
   const distance=dist(z,e)
   if(z.hp<=0||distance>=radius||time<(z.blastUntil||0))continue
   z.blastUntil=time+.26
   damage(z,(54-35*distance/radius)*(z.resist==='fire'?.35:1))
   z.burn=Math.max(z.burn,1.8)
  }
 }

  if(rank('storm')&&e.slow&&time>=(hero.stormAt||0)){
   hero.stormAt=time+.9
   signal(1,e,.65,{speed:5})
   let left=8
   for(const z of mobs)if(z.hp>0&&dist(z,e)<115){
    if(!z.big&&z.resist!=='ice')z.freeze=z.runner?.18:.4
    damage(z,z.resist==='bolt'?20:61)
    if(!--left)break
   }
  }
 const chance=(ammo==='electric'?.08:0)+.17*rank('bolt')+.1*(rank('fork')+rank('arc')+rank('charge'))
 if(chance&&Math.random()<chance){
  const surge=rank('surge')&&time>=(hero.surgeAt||0)
  if(surge)hero.surgeAt=time+.85
  const targets=surge?8:rank('arc')?4:rank('fork')?3:rank('bolt')||rank('charge')?2:1
  const zap=(surge?65:rank('fork')?24:rank('arc')?19:32)*(rank('charge')?1.35:1)
  let remaining=targets
  for(const z of mobs){
   if(z===e||z.hp<=0||time<(z.shockUntil||0)||(e.x-z.x)**2+(e.y-z.y)**2>=145*145)continue
   z.shockUntil=time+.17
   signal(2,e,.31,{to:z,speed:5,surge});damage(z,zap*(z.resist==='bolt'?.32:1));if(!city)fx.push({x:e.x,y:e.y,to:z,t:.18,max:.18})
   if(!--remaining)break
  }
 }
 if(b.sssStart)signal('sssTrace',b,.18,{origin:b.sssStart,h:b.h,col:b.sssColor})
 if(hero.hasPair)pairHit(e,b)
 b.seen.add(e)
 if(b.pierce>0){
  b.pierce--
  if(rank('pierce')===3&&b.seen.size<=3)b.power*=1.1
  return
 }
 if(b.bounce>0){
  const next=nearest(e,mobs.filter(z=>z.hp>0&&!b.seen.has(z)))
  if(next&&dist(next,e)<230){
   b.a=angle(b,next);b.travel=0;b.launchHeight=b.h;b.slope=(34-b.h)/Math.max(40,dist(b,next))
   b.ricochet=true;cue('bounce')
   b.power*=.68
   if(b.bounce===3)bullets.push({...b,a:b.a+.36,bounce:0,seen:new Set(b.seen)})
   b.bounce--;return
  }
 }
 b.life=0
}
const baseHit={walker:34,runner:20,tough:45,elite:40,ram:55,acid:15,quake:70,hazard:34}
function meleeType(e){
 if(e.big)return ['ram','elite','quake'][e.kind??0]
 return e.runner?'runner':e.elite?'elite':e.tough?'tough':'walker'
}
function restoreHealth(label){
 if(hero.hp<=0||hero.hp>=hero.maxHP)return
 const before=hero.hp
 hero.hp=Math.min(hero.maxHP,Math.round((before+hero.maxHP*.3)*100)/100)
 notify(label+' · +'+Number((hero.hp-before).toFixed(2))+' HP')
 signal('heal',hero,1.47)
}
function hurt(source='hazard'){
 if(hero.immune>0||hero.hp<=0)return
 if(hero.guard){cue('shield');hero.guard=false;hero.immune=1;notify("Щит разбит");return}
 const amount=Math.round(baseHit[source]*(source==='hazard'?1:difficulty.attack)*(1-hero.armor)*100)
 hitsTaken++
 hero.hp=Math.max(0,Math.round(hero.hp*100)-amount)/100
 hero.immune=1;signal('hit',hero,.28,{kind:1,a:hero.a+Math.PI});cue(hero.hp>0?'hurt':'death')
}
function moveEnemy(e,dt){
 if(e.impactAge<.24)e.impactAge+=dt
 const d=dist(e,hero),a=angle(e,hero)
 e.burn=Math.max(0,e.burn-dt);e.slow=Math.max(0,e.slow-dt)
 e.freeze=Math.max(0,e.freeze-dt);e.flash=Math.max(0,e.flash-dt);e.cool=Math.max(0,e.cool-dt)
 if(!e.freeze)e.frostSound=false
 if(e.burn){
  const flash=e.flash
  damage(e,Math.max(1,rank('fire'))*5*dt*(e.resist==='fire'?.35:1))
  e.flash=flash
 }
 if(e.hp<=0||e.freeze)return
 if(e.big&&(practice===1||practice===2)){trainingHit(dt);return}
 if(fullRun()&&d>410&&!e.cast&&!e.rush&&!e.prep){
  e.stranded=(e.stranded||0)+dt
 }else e.stranded=0
 if(fullRun()&&(e.stranded>6||d>740)&&!e.cast&&!e.rush&&!e.prep){
  e.stranded=0
  const p=approachPoint(a+Math.PI+(e.big?0:random(1)-.5));e.x=p.x;e.y=p.y;return
 }
 if(e.big&&activeBossAttack(e,dt,d,a))return
 if(e.big&&!e.kind){
  e.next-=dt
  if(e.next<=0&&d<=410){if(fullRun())e.attacks++;e.wind=0;e.prep=1;e.direction=a;e.next=6}
  if(e.prep>0){
   e.prep-=dt
   if(e.prep<=0){e.rush=.72;cue('ram')}
   return
  }
  if(e.rush>0){
   e.rush-=dt
   e.x=clamp(e.x+Math.cos(e.direction)*dt*650,-limit,limit)
   e.y=clamp(e.y+Math.sin(e.direction)*dt*650,-limit,limit)
   if(d<44)hurt('ram')
   for(const z of mobs)if(!z.big&&dist(z,e)<46){
    const push=angle(e,z)
    z.x+=Math.cos(push)*12;z.y+=Math.sin(push)*12
   }
   return
  }
 }
 if(e.wind>0){
  e.wind-=dt
  if(e.wind<=0){if(d<e.size+31)hurt(meleeType(e));e.cool=.75}
 }else if(d<e.size+20&&!e.cool)e.wind=.4
 else if(d>e.size+13){
  const step=(e.darkBoost?1.55:1)*(fullRun()&&e.big&&d>410?235:e.speed)*dt*(e.slow?1-(e.resist==='ice'?.07:e.runner?.14:.22)*Math.max(1,rank('ice')):1)
  const heading=hasLayout()?routeField(e,a):a
  e.x+=Math.cos(heading)*step;e.y+=Math.sin(heading)*step
 }
}
function shoot(dt){
 // Preserve the fraction of a step after a cooldown expires, but never bank idle time.
 let carry=hero.fire>0?Math.min(0,hero.fire-dt):0
 hero.fire-=dt
 const bow=usingBow(),plasma=hero.weapon==='plasma',speed=bow?620:plasma?780:920
 const capacity=magSize()
 if(hero.reload>0){
  hero.reload-=dt
  if(hero.reload>1e-9)return
  carry=Math.min(0,hero.reload)
  hero.reload=0;hero.ammo=capacity;if(!bow)cue('reload')
 }
 if(focus&&focus.hp<=0)focus=null
 const visible=e=>!marketBlocked(hero.x,hero.y,e.x,e.y,0,true)
 let close=null,bestRange=hero.gun.range**2
 const walls=hasLayout()
 for(const e of mobs){
  const d2=(e.x-hero.x)**2+(e.y-hero.y)**2
  if(d2>=bestRange||walls&&!visible(e))continue
  bestRange=d2;close=e
 }
 const target=focus&&(!hasLayout()||visible(focus))&&dist(hero,focus)<hero.gun.range&&(!close||dist(hero,close)>close.size+34)?focus:close
 let point
 if(manual)point={x:hero.x+(manual.x-width/2)/scale,y:hero.y+((manual.y-height/2)/scale+17)/.866}
 else if(target&&dist(hero,target)<hero.gun.range){
  const t=Math.max(0,dist(hero,target)-36)/speed
  point={x:target.x+target.vx*t,y:target.y+target.vy*t}
 }else return
 hero.a=angle(hero,point)
 if(hero.fire>1e-9)return
 const muzzle=city?.shotOrigin?.(hero.a)
 if(muzzle){
  const side=(muzzle.y-hero.y)*Math.cos(hero.a)-(muzzle.x-hero.x)*Math.sin(hero.a)
  hero.a-=Math.asin(clamp(side/Math.max(28,dist(hero,point)),-.8,.8))
 }
 const origin=muzzle?city.shotOrigin(hero.a):{x:hero.x+36*Math.cos(hero.a),y:hero.y+36*Math.sin(hero.a),h:34}
 const aimAngle=dist(hero,point)>dist(hero,origin)+1?angle(origin,point):hero.a
 hero.shots=(hero.shots||0)+1
 hero.fire=hero.interval=hero.gun.delay/(hero.network?1.6:1)*(bow?hero.reloadFactor*(1-.1*rank('reload')):1)/(hero.speedFactor*(1+rank('rate')*.15))
 hero.fire+=carry
 const volley={exploded:false,third:hero.shots%3===0}
 if(volley.third&&rank('avalanche')){
  signal('sss',hero,.52,{key:'avalanche'})
  if(!city)fx.push({x:hero.x,y:hero.y,t:.36,max:.36,radius:190})
  for(const z of mobs)if(z.hp>0&&dist(z,hero)<=190){
   z.slow=Math.max(z.slow,2);damage(z,z.resist==='ice'?36:105)
  }
 }
 const power=hero.gun.power*hero.damageFactor*(1+.12*rank('caliber'))*(bow?1+.12*rank('mag'):rank('mag')===3&&hero.ammo<=8?2:1)*(rank('reload')===3&&(bow?hero.shots%5===0:hero.ammo===capacity)?3:1)
 const over=rank('overload')&&hero.shots%5===0
 if(over)signal('sss',origin,.18,{key:'overload'})
 const offsets=over?[0,-.15,.15,-.3,.3]:[[0],[0,.045],[0,.045],[0,-.07,.07]][rank('double')]
 if(!over&&rank('volley')&&hero.shots%3===0){offsets.push(-.13,.13);cue('volley')}
 const shotgun=hero.gun===weapons.shotgun
 const pellets=shotgun?[0,-.078,.078,-.156,.156]:[0]
 for(const offset of offsets)for(const spread of pellets){
  const rail=!offset&&!spread&&rank('rail')&&hero.shots%4===0
  if(rail)cue('rail')
  const sssColor=over?0xff408a:rail?(rank('lava')?0xff7750:rank('coil')||rank('shard')?0x56f2f0:0):0
  bullets.push({...origin,bow,plasma,speed,rail,over,sssColor,sssStart:sssColor?origin:null,launchHeight:origin.h,slope:(34-origin.h)/Math.max(40,dist(origin,point)),travel:0,near:true,a:aimAngle+offset+spread,life:plasma?.55:bow?.7:shotgun?.34:.43,volley,
   power:power*(rail?4:over?2.25:Math.abs(offset)===.13?.85:offset?[0,.45,.75,.75][rank('double')]:1),
   seen:new Set(),bounce:over||rail?0:rank('bounce'),pierce:rail?7:Math.max(over?2:0,rank('pierce')+(bow?1+Number(rank('mag')===3):0))})
 }
 if(bow){cue('bow');return}
 signal(plasma?'ionShot':'shot',origin,plasma?.125:.81,{a:aimAngle,h:origin.h})
 recoil=1
 cue(plasma?'ionShot':shotgun?'shotgun':hero.gun===weapons.lmg?'lmg':'rifle')
 if(--hero.ammo===0){
  hero.reloadDuration=hero.gun.reload*hero.reloadFactor*(1-.2*rank('reload'))
  hero.reload=hero.reloadDuration+carry
 }
}
function update(dt){
 time+=dt
 roundFX=roundFX.filter(f=>time-f.begin<=f.length)
 advanceFalls(dt)
 recoil=Math.max(0,recoil-dt*12)
 if(time>noticeUntil&&$('#toast').textContent)$('#toast').textContent=''
 if(wave===15&&time>=15*waveLength&&!hero.lastPaid){hero.lastPaid=true;earn(5)}
 advanceWave()
 spawnIn-=dt
 const mult=fullRun()?density:1,cap=190*mult
 flank(cap)
 if(!practice&&spawnIn<=0&&mobs.length<cap){
  sector+=2.4+random(.5)-.25
  const pack=quick?6:Math.min(cap-mobs.length,(3+Math.floor(wave/4))*mult)
  for(let i=0;i<pack;i++)spawn(false,390+random(125),sector)
  spawnIn=quick==='late'?.44:quick?.57:fullRun()?pack/(waves[wave-1][0]*mult*difficulty.spawn):pack*.62/(1+wave*.48)
 }
 const held=(a,b)=>Number(keys.has(a)||keys.has(b))
 let dx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
 let dy=held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
 if(stick){dx=(stick.x-stick.sx)/40;dy=(stick.y-stick.sy)/40}
 const length=Math.max(1,Math.hypot(dx,dy))
 hero.dx=dx;hero.dy=dy
 hero.x=clamp(hero.x+dx/length*dt*hero.moveSpeed*(hero.boostUntil>time?1.35:1),-limit,limit)
 hero.y=clamp(hero.y+dy/length*dt*hero.moveSpeed*(hero.boostUntil>time?1.35:1),-limit,limit)
 if(difficulty.number===2)marketStep()
 if(difficulty.number>=3)areaTick(dt)
 hero.immune=Math.max(0,hero.immune-dt)
 for(const e of mobs){
  const x=e.x,y=e.y
  if(e.hp<=0)continue
  moveEnemy(e,dt)
  e.vx=(e.x-x)/dt;e.vy=(e.y-y)/dt
 }
 mobs=mobs.filter(e=>e.hp>0)
 for(const unit of [hero,...mobs]){
  if(unit.cast)continue
  avoidBuildings(unit)
  if(hasLayout())continue
  for(const [x,y] of cars){
   const ox=unit.x-clamp(unit.x,x-49,x+49),oy=unit.y-clamp(unit.y,y-22,y+22)
   if(Math.abs(ox)>=14||Math.abs(oy)>=14)continue
   const d=Math.hypot(ox,oy)
   if(d&&d<14){unit.x+=ox*(14/d-1);unit.y+=oy*(14/d-1)}
  }
 }
 separate()
 if(hasLayout())for(const e of mobs)marketResolve(e)
 if(fullRun()&&mobs.some(e=>(e.x-hero.x)**2+(e.y-hero.y)**2<4900))records.at(-1).close+=dt
 shoot(dt)
 for(const b of bullets){
  b.life-=dt
  const dx=Math.cos(b.a),dy=Math.sin(b.a),step=b.speed*dt
  // Sweep from the grip once to catch enemies already overlapping the barrel.
  const behind=b.near?dist(hero,b):0
  if(hasLayout()&&b.near&&marketBlocked(hero.x,hero.y,b.x,b.y,0,true)){b.life=0;continue}
  b.near=false
  const reach=Math.max(step,behind)
  let best=null,entry=Infinity
  for(const e of mobs){
   if(e.hp<=0)continue
   const x=e.x-b.x,y=e.y-b.y,r=e.size+(b.rail?13:3)
   if(Math.abs(x)>reach+r||Math.abs(y)>reach+r||b.seen.has(e))continue
   const side=x*dy-y*dx
   if(Math.abs(side)>r)continue
   const along=x*dx+y*dy,half=Math.sqrt(r*r-side*side)
   if(along+half< -behind||along-half>step)continue
   if(along-half<entry){entry=along-half;best=e}
  }
  const travel=best?Math.max(0,entry):step
  if(hasLayout()&&marketBlocked(b.x,b.y,b.x+dx*travel,b.y+dy*travel,0,true)){b.life=0;continue}
  b.x+=dx*travel;b.y+=dy*travel;b.travel+=travel;b.h=Math.max(34,b.h+b.slope*travel)
  if(best)hit(best,b)
 }
 bullets=bullets.filter(b=>b.life>0)
 mobs=mobs.filter(e=>e.hp>0)
 if(!city)fx=fx.filter(f=>(f.t-=dt)>0)
 if(hero.hp<=0){state='dying';release();bullets=[];recoil=0;$('#toast').textContent='';return}
 if((practice&&boss?.hp<=0)||(fullRun()&&wave===15&&bossKills===(trial?1:3)&&time>=15*waveLength)){completeDistrict();state='victory';release();return}
 if((quick||hero.demo)&&time>=60){finish(true);return}
 advancePickups(dt)
}
canvas.onpointerdown=e=>{
 if(state!=='play')return
 canvas.setPointerCapture(e.pointerId)
 const p={id:e.pointerId,start:performance.now(),mouse:e.pointerType==='mouse',x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}
 if(e.pointerType!=='mouse'&&!stick)stick=p
 else aim=p
}
canvas.onpointermove=e=>{
 const p=stick?.id===e.pointerId?stick:aim
 if(p&&p.id===e.pointerId){p.x=e.clientX;p.y=e.clientY}
}
canvas.onpointerup=e=>{
 const p=stick?.id===e.pointerId?stick:aim
 if(!p||p.id!==e.pointerId)return
 if(p!==manual&&Math.hypot(p.x-p.sx,p.y-p.sy)<13){
  const pos={x:hero.x+(p.x-width/2)/scale,y:hero.y+((p.y-height/2)/scale+16)/.866}
  const picked=nearest(pos,mobs)
  focus=picked&&picked!==focus&&dist(pos,picked)<Math.max(28/scale,picked.size+6)?picked:null
 }
 if(p===stick)stick=null
 else aim=manual=null
}
canvas.onpointercancel=release
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function circle(x,y,r,color,stroke=0){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU)
 if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=color;ctx.stroke()}
 else{ctx.fillStyle=color;ctx.fill()}
}
function glow(x,y,r,color){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'transparent')
 circle(x,y,r,g)
}
const pavement=document.createElement('canvas')
pavement.width=pavement.height=600
const road=pavement.getContext('2d')
road.fillStyle='#283544';road.fillRect(0,0,600,600)
for(let i=0;i<18000;i++){
 road.fillStyle=i%2?'#8497ba22':'#070a162b'
 road.fillRect(random(600),random(600),random(6),random(2))
}
for(let i=0;i<6;i++){
 road.fillStyle='#d5aa5266'
 road.fillRect(i*100,295,54,3);road.fillRect(i*100,302,54,3)
 road.fillStyle='#c9dbe055'
 road.fillRect(298,i*100,5,45)
}
for(let i=0;i<10;i++)road.fillRect(446,175+i*26,45,13)
const asphalt=ctx.createPattern(pavement,'repeat')
function street(){
 if(hasLayout()){
  rect(-limit,-limit,limit*2,limit*2,"#5a5149")
  for(const o of marketLots)rect(o.x-o.w/2,o.y-o.d/2,o.w,o.d,o.kind==="stall"?"#a64235":"#46352e")
  if(difficulty.number===2)marketMarkers();else drawDistrictFX();return
 }
 rect(-3000,-3000,6000,6000,'#101723')
 rect(-limit,-limit,limit*2,limit*2,asphalt)
 ctx.strokeStyle='#ffae48';ctx.lineWidth=6;ctx.strokeRect(-limit,-limit,limit*2,limit*2)
 for(let i=0;i<cars.length;i++){
  const [x,y]=cars[i]
  glow(x+112,y,118,'#ffcb775c')
  rect(x-55,y-24,112,59,'#0a1119aa')
  rect(x-51,y-29,102,53,i?'#111d2b':'#aec6d6')
  rect(x-48,y-27,96,46,i?'#53677a':'#d7e8ee')
  rect(x-32,y-26,62,43,'#112233')
  rect(x-25,y-29,39,47,i?'#354553':'#ffffff')
  for(const off of [-20,12]){
   rect(x+46,y+off,6,9,'#fffada');glow(x+50,y+off,25,'#ffc45c')
   rect(x-52,y+off,5,9,'#ff3442')
  }
  if(i<2){
   const pulse=1+Math.sin(time*8+i*3)
   glow(x,y,75+pulse*27,'#ff13267a')
   rect(x-8,y-10,16,6,'#ff4444')
  }
 }
}
function person(e){
 const player=e===hero
 const a=player?hero.a:e.facing??angle(e,hero)
 const color=player?'#ffb32f':e.flash?'#ffefe7':e.big?'#ba4135':e.slow?'#64baba':['#714657','#546052','#485c74'][Math.floor(e.phase)%3]
 ctx.save();ctx.translate(e.x,e.y)
 if(e.fallAge!=null){
  const progress=Math.min(1,e.fallAge/fallDuration(e))
  ctx.globalAlpha=1-fallFade(e)
  ctx.translate(-Math.cos(a)*21*progress,-Math.sin(a)*21*progress)
  ctx.rotate(progress*1.52)
 }else if(!player&&e.impactAge<.24){
  const force=impactAmount(e)*25
  ctx.translate(Math.cos(e.impactAngle)*force,Math.sin(e.impactAngle)*force)
 }
 if(e.big)ctx.scale(1.85,1.85)
 if(e.tough)ctx.scale(1.24,1.24)
 if(e.burn){
  glow(0,-12,35,'#ff6300')
  for(let i=0;i<3;i++){
   const rise=(time*2+i*.33+e.phase)%1
   circle(i*8-8,-18-23*rise,5*(1-rise),i===1?'#ffda56':'#ff7514')
  }
 }
 if(e.wind>0)circle(0,0,21,'#ff6655',3)
 if(e===focus)circle(0,-9,24,'#fe5656',3)
 ctx.scale(1,1/.866)
 ctx.save();ctx.scale(1,.48);circle(4,4,19,'#0006');ctx.restore()
 const stride=player&&!keys.size&&!stick?0:Math.sin(time*10+(e.phase||0))*4
 rect(-8,-9+stride,6,12,'#121622');rect(3,-9-stride,6,12,'#121622')
 ctx.translate(0,-15);ctx.rotate(a)
 for(const side of [-1,1]){
  rect(0,side*9-3,player?15:19,6,color)
  circle(17,side*9,3,player?'#262325':'#9fa68a')
 }
 circle(-1,0,12,'#101627')
 circle(0,0,10,color)
 if(e.tough){
  rect(-8,-9,16,18,'#243444')
  for(const y of [-7,4])rect(-9,y,18,3,'#ffb95a')
 }
 if(player){
  rect(5-recoil*5,-3,27,6,'#101722');rect(14-recoil*5,-2,15,2,'#809095')
  if(recoil>.25){
   glow(34,0,34*recoil,'#ffb039')
   rect(29,-2,18*recoil,4,'#fff7aa')
  }
 }
 ctx.rotate(-a)
 circle(0,-8,8,player?'#232833':'#27222b')
 circle(0,-10,6,player?'#514636':'#89927d')
 if(player){
  rect(-7,-12,14,4,'#121d2b')
  rect(-5,-12,9,2,'#83ecff')
 }
 if(!player){rect(-4,-9,3,2,'#ff6345');rect(2,-9,3,2,'#ff6345')}
 if(player){
 }else if(e.fallAge==null&&(e.big||e===focus||e.tough&&e.hp<e.max)){
  rect(-19,-24,38,4,'#100d17');rect(-19,-24,38*e.hp/e.max,4,'#ff6153')
 }
 ctx.restore()
}
const city=createCity(canvas)
const hudFields=new Map()
function hudText(id,value){
 let el=hudFields.get(id)
 if(!el){el=$(id);hudFields.set(id,el)}
 if(el.textContent!==value)el.textContent=value
}
function draw(){
 ctx.clearRect(0,0,width,height)
 ctx.save()
 ctx.translate(width/2,height/2);ctx.scale(scale,scale*.866)
 ctx.translate(-hero.x,-hero.y)
 if(city)city.render()
 else {street();for(const body of fallen)person(body)}
 if(!city)for(const item of items){
  const {x,y}=item
  if(item.med){
   glow(x,y,36,'#37f0a2');rect(x-12,y-11,24,22,'#137259');rect(x-8,y-2,16,5,'white');rect(x-2,y-8,5,17,'white')
  }else{
   glow(x,y,15,'#2fdfff')
   ctx.save();ctx.translate(x,y);ctx.rotate(.785);rect(-4,-4,8,8,'#93faff');ctx.restore()
  }
 }
 if(!city)for(const e of mobs)if(e.cast)drawWarning(e)
 if(!city)for(const boss of mobs)if(boss.big&&boss.prep>0){
  ctx.save();ctx.translate(boss.x,boss.y);ctx.rotate(boss.direction)
  rect(0,-43,468,86,'#ff252559');rect(0,-44,468,3,'#ff5647');rect(0,41,468,3,'#ff5647');ctx.restore()
 }
 if(city)city.markers()
 else for(const e of [...mobs,hero].sort((a,b)=>a.y-b.y))person(e)
 if(!city)for(const b of bullets){
  if(city&&!b.ricochet&&b.life>.43-49/920)continue
  ctx.save();ctx.translate(b.x,b.y-(city?26:16));ctx.rotate(b.a)
  if(b.plasma){rect(-25,-3,27,6,'#38e9ff');rect(-10,-2,14,4,'white');ctx.restore();continue}
  if(b.bow){rect(-20,-1,20,2,'#deac5e');rect(-19,-3,5,6,'#57dbee');rect(-3,-2,4,4,'#ddeeff');ctx.restore();continue}
  rect(-20,-1.5,23,3,rank('fire')?'#ff812e':'#ffdd72');rect(-7,-1,10,2,'#fff')
  ctx.restore()
 }
 if(!city)for(const f of fx){
  ctx.globalAlpha=f.t/f.max
  if(f.spark){
   const size=f.critical?2:1
   ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.a-1.6)
   for(let i=0;i<6;i++){
    rect((1-f.t/f.max)*(14+i%3*6)*size,-1,8*size,2*size,f.critical?'#ffae43':'#fffbd7')
    ctx.rotate(.64)
   }
   ctx.restore()
  }else if(f.to){
   ctx.strokeStyle='#81ebff';ctx.lineWidth=4;ctx.beginPath()
   ctx.moveTo(f.x,f.y-14);ctx.lineTo(f.to.x,f.to.y-14);ctx.stroke()
  }else{
   const r=f.radius*(1-f.t/f.max)
   glow(f.x,f.y,r+40,'#ff6814');circle(f.x,f.y,r,'#ffd77c',5)
   circle(f.x,f.y,r*.65,'#fff7ad',3)
   for(let i=0;i<14;i++){
    const d=r*(.72+(i%4)*.13)
    circle(f.x+Math.cos(i*2.4)*d,f.y+Math.sin(i*2.4)*d,5,'#ffad37')
   }
  }
 }
 ctx.restore()
 const health=String(hero.hp).replace('.',',')
 hudText('#healthText',health+' / '+hero.maxHP+' HP')
 hudText('#armorText',Math.round(hero.armor*100)+'%')
 const fill=$('#healthFill')
 const percent=hero.hp/hero.maxHP*100
 const fillKey=percent.toFixed(2)
 if(fill.dataset.hp!==fillKey){
  fill.dataset.hp=fillKey
  fill.style.width=fillKey+'%'
  fill.className=percent<=30?'danger':percent<=55?'wounded':''
 }
 if(hero.hp<=0){$('#stats').textContent='Герой пал · Убито '+kills;return}
 // Keep this overlay above particles and independent of world zoom.
 hudText('#pet',helperOn&&city?'Искра · '+Math.max(0,petState.next-time).toFixed(1)+' с':'')
 $('#hud').style.setProperty('--hurt',Math.max(0,hero.immune*3-2)*.64)
 const loading=hero.reload>0
 const progress=usingBow()?drawProgress():loading?1-hero.reload/hero.reloadDuration:hero.ammo/magSize()
 const y=height/2+Math.max(28,scale*23)
 ctx.save()
 ctx.translate(width/2,y)
 rect(-33,-2,66,10,'#050a12')
 rect(-31,0,62,6,'#384252')
 rect(-31,0,Math.max(0,62*progress),6,usingBow()?'#67f0f9':loading?'#ffaf3f':'#ffe6ad')
 if(loading){
  ctx.font='bold 12px system-ui';ctx.textAlign='center'
  ctx.strokeStyle='#101622';ctx.lineWidth=4
  ctx.strokeText('Перезарядка',0,22)
  ctx.fillStyle='#ffcb70';ctx.fillText('Перезарядка',0,22)
 }
 ctx.restore()
 if(stick){
  const d=Math.max(1,Math.hypot(stick.x-stick.sx,stick.y-stick.sy)/42)
  circle(stick.sx,stick.sy,46,'#fff4',2)
  circle(stick.sx+(stick.x-stick.sx)/d,stick.sy+(stick.y-stick.sy)/d,18,'#fff8')
 }
 const seconds=quick||hero.demo?Math.max(0,Math.ceil(60-time)):practice?Math.floor(time):Math.max(0,Math.ceil(wave*waveLength-time))
 hudText('#bosses',(fullRun()&&wave===15&&seconds===0&&bossKills<(trial?1:3)?'Добей боссов · ':'')+bossStatus())
 hudText('#stats',(testing()?'ТЕСТ · ':'')+(quick||practice?'В'+wave:'Волна '+wave+'/15')+'  ·  '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+'  ·  ☠ '+kills+'  ·  Ур. '+level+(level===20?' MAX':''))
 $('#bar').style.width=(level>=20?100:Math.min(100,xp/need*100))+'%'
 hudText('#loadout',(hero.demo?hero.gun.name+' · Проба  ':hero.campaign?districtId(difficulty.number)+' · '+hero.gun.name+(hero.ammoType==='basic'?'':' · '+ammoTypes[hero.ammoType][0])+' · +'+hero.earned+' кр.  ':'')+Object.entries(levels).map(([k,v])=>(cardInfo(k,usingBow())[0])+(special(k)?'':' '+v)).join('  ·  ')+(hero.reload>0?'  ⟳ Перезарядка':''))
}
let last=0
function frame(now){
 sampleFrameRate(now)
 let dt=Math.min(.06,(now-last)/1000)
 last=now
 if(state==='dying'){deathAge+=dt;advanceFalls(dt);if(deathAge>=1.55)finish(false)}
 else if(state==='victory'){
  advanceFalls(dt)
  recoil=Math.max(0,recoil-dt*12)
  if(!city)fx=fx.filter(f=>(f.t-=dt)>0)
  bullets.length=0
  if(!fallen.some(body=>body.big&&body.fallAge<fallDuration(body)+.1))finish(true)
 }else if(state==='end')advanceFalls(dt)
 if(aim?.mouse&&now-aim.start>170)manual=aim
 dt*=fightSpeed
 while(!platform.locked&&dt>0&&state==='play'){
  const step=Math.min(dt,1/90)
  update(step);dt-=step
 }
 platform.status(state==='play')
 draw()
 requestAnimationFrame(frame)
}
start(false,true);menu()
platform.connect({
 loaded:()=>!!city?.ready,
 audio:()=>audio,
 pause:()=>{release();if(state==='play')pause()}
})
requestAnimationFrame(frame)
