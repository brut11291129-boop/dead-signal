'use strict'
;(()=>{
 let showFPS=false
 try{showFPS=localStorage.getItem('dead-signal.fps')==='1'}catch{}
 const meter=document.createElement('output')
 meter.id='fpsReadout'
 meter.setAttribute('aria-hidden','true')
 meter.hidden=!showFPS
 document.getElementById('player').append(meter)
 let frames=0,from=performance.now()
 window.toggleFrameRate=()=>{
  showFPS=!showFPS;meter.hidden=!showFPS
  try{localStorage.setItem('dead-signal.fps',showFPS?'1':'0')}catch{}
 }
 window.sampleFrameRate=now=>{
  if(testRun){sampleBattle(now);return}
  if(!showFPS)return
  frames++
  if(now-from>=750){
   meter.textContent=Math.round(1000*frames/(now-from))+' FPS'
   frames=0;from=now
  }
 }
 // Optional device test, launched only from the dedicated link. No profile rewards.
 let testRun
 function startStress(){
  start(false,false,true)
  time=14*waveLength+5;wave=15;level=20;hero.immune=3600;hero.hasPair=true
  Object.assign(levels,{fire:3,crit:3,det:1,ice:3,storm:1,bolt:3,surge:1,pierce:3,rate:3,double:3,rail:1,volley:1,bounce:3})
  for(const key of Object.keys(pairs))levels[key]=1
  spawn(true,175)
  while(mobs.length<380)spawn(false,55+random(385))
  testRun={player:hero,last:0,ms:0,frames:[],seen:new Set()}
  meter.hidden=false
  meter.textContent='Разогрев · 3 с'
  notify('Тест FPS · волна 15')
 }
 function sampleBattle(now){
  const t=testRun
  if(hero!==t.player||!['play','pause'].includes(state)){
   frames=0;from=now;meter.hidden=!showFPS;meter.textContent='';testRun=null;return
  }
  if(state!=='play'||platform.locked){t.last=0;return}
  while(mobs.length<380)spawn(false,170+random(240))
  const elapsed=t.last?now-t.last:0
  t.last=now;t.ms+=elapsed
  if(t.ms<3000||!elapsed)return
  if(!t.frames.length)t.ms=3000+elapsed
  for(const effect of roundFX)if(effect.type==='sss')t.seen.add(effect.key)
  t.frames.push(elapsed)
  const duration=t.ms-3000
  if(duration<30000){
   if(t.frames.length%10===1)meter.textContent='Тест · '+Math.ceil(30-duration/1000)+' с · '+Math.round(1000*t.frames.length/Math.max(duration,elapsed))+' FPS'
   return
  }
  t.frames.sort((a,b)=>a-b)
  const fps=(1000*t.frames.length/duration).toFixed(1),p95=t.frames[Math.ceil(t.frames.length*.95)-1]
  const slow=t.frames.filter(v=>v>20).length
  const screen=document.querySelector('canvas')
  testRun=null;meter.hidden=!showFPS;meter.textContent=''
  panel('options','ВОЛНА 15 · 380 ВРАГОВ',fps+' FPS',
   '95% кадров заняли до '+p95.toFixed(1)+' мс. Дольше 20 мс — '+(100*slow/t.frames.length).toFixed(1)+'%.\n'+
   'Разрешение '+screen.width+' × '+screen.height+' · Эффекты SSS '+t.seen.size+' / 10.\nЦель — 16,7 мс на кадр.',
   [['Повторить',startStress],['В меню',menu,'alt']])
 }
 const page=document.querySelector('#overlay section')
 if(page&&new URLSearchParams(location.search).get('stress')==='15'){
  addEventListener('DOMContentLoaded',()=>panel('options','DEAD SIGNAL · ТЕСТ','Орда на 15-й волне',
   '3 секунды разогрева и 30 секунд замера. 380 врагов, Колосс и все 10 SSS. Можно двигаться. Герой неуязвим, прогресс и награды не меняются.',
   [['Начать тест',startStress],['В меню',menu,'alt']]))
 }
 if(page){
  const button=document.createElement('button')
  button.className='shareGame'
  button.textContent='Поделиться игрой ↗'
  button.onclick=async()=>{
   const url=new URL('./',location.href).href
   try{
    if(navigator.share){await navigator.share({title:'Dead Signal',url});return}
    await navigator.clipboard.writeText(url)
    button.textContent='Ссылка скопирована'
    setTimeout(()=>button.textContent='Поделиться игрой ↗',2200)
   }catch(e){if(e.name!=='AbortError')window.prompt('Ссылка на Dead Signal',url)}
  }
  page.append(button)
 }
 const showProblem=message=>{
  const label=document.getElementById('launchText')
  if(label){
   label.textContent=message
   document.getElementById('retry').hidden=false
  }
 }
 document.addEventListener('webglcontextcreationerror',()=>showProblem('Браузер не смог открыть 3D-сцену. Закрой другие вкладки и открой игру в Safari.'),true)
 window.addEventListener('error',e=>{
  if(e.target instanceof HTMLScriptElement)showProblem('Загрузка прервалась. Проверь интернет и повтори попытку.')
 },true)
 if(page){
  let portrait=innerWidth<innerHeight
  window.addEventListener('resize',()=>{
   const next=innerWidth<innerHeight
   if(next!==portrait&&typeof release==='function'){
    release()
    if(state==='play')pause()
   }
   portrait=next
  })
 }
})()
