'use strict'
// Shared lifecycle for both the campaign and tower defense pages.
const platform=(()=>{
 let sdk,ready=false,playing=false,blocked=false,muted=false,controls
 try{muted=localStorage.getItem('dead-signal.mute')==='1'}catch{}
 const screen=document.getElementById('launch')
 const message=document.getElementById('launchText')
 const retry=document.getElementById('retry')
 const root=document.getElementById('player')
 const fail=text=>{if(ready)return;message.textContent=text;retry.hidden=false}
 retry.onclick=()=>location.reload()
 document.addEventListener('contextmenu',e=>e.preventDefault())
 document.addEventListener('dragstart',e=>e.preventDefault())
 function status(active){
  const next=ready&&!blocked&&!document.hidden&&active
  if(playing===next)return
  playing=next
  const api=sdk?.features?.GameplayAPI
  if(next)api?.start()
  else api?.stop()
 }
 function suspend(){
  controls?.pause()
  controls?.audio()?.suspend().catch(()=>{})
  status(false)
 }
 function sound(){
  const audio=controls?.audio()
  if(!audio)return
  if(muted||blocked||document.hidden)audio.suspend().catch(()=>{})
  else audio.resume().catch(()=>{})
 }
 function mute(){
  muted=!muted
  try{localStorage.setItem('dead-signal.mute',muted?'1':'0')}catch{}
  sound()
 }
 addEventListener('blur',suspend)
 addEventListener('pagehide',suspend)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
 const sdkReady=(async()=>{
  if(!document.getElementById('yandexSDK'))return
  try{
   sdk=await YaGames.init()
   sdk.on('game_api_pause',()=>{blocked=true;root.inert=true;suspend()})
   sdk.on('game_api_resume',()=>{blocked=false;root.inert=!ready})
  }catch{fail('Сервис Яндекс Игр недоступен. Проверьте подключение и повторите загрузку.');return false}
 })()
 setTimeout(()=>fail('Загрузка затянулась. Проверьте соединение и поддержку WebGL 2.'),45000)
 async function connect(bindings){
  controls=bindings
  if(await sdkReady===false)return
  function check(){
   if(!bindings.loaded()){requestAnimationFrame(check);return}
   requestAnimationFrame(()=>{
    ready=true
    root.inert=blocked;screen.remove()
    sdk?.features?.LoadingAPI?.ready()
   })
  }
  check()
 }
 return {status,connect,mute,sound,get muted(){return muted},get locked(){return blocked||!ready||document.hidden}}
})()
