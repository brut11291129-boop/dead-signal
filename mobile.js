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
  if(!showFPS)return
  frames++
  if(now-from>=750){
   meter.textContent=Math.round(1000*frames/(now-from))+' FPS'
   frames=0;from=now
  }
 }
 const page=document.querySelector('#overlay section')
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
