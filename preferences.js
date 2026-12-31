'use strict'
const battlePrefs=(()=>{
 const touch=matchMedia('(pointer:coarse)').matches
 function read(name,fallback){
  try{return localStorage.getItem('dead-signal.'+name)??fallback}catch{return fallback}
 }
 function save(name,value){
  try{localStorage.setItem('dead-signal.'+name,value)}catch{}
 }
 const quality={low:1.5,high:2.4,max:3}
 let preset=read('quality','high')
 if(!Object.hasOwn(quality,preset))preset='high'
 const portrait=()=>innerHeight>innerWidth
 const zoomKey=()=>portrait()?'zoom-portrait':'zoom-landscape'
 const defaults=()=>touch&&Math.min(innerWidth,innerHeight)<600?(portrait()?150:125):100
 function zoom(){
  const v=Number(read(zoomKey(),defaults()))
  return (v>=100&&v<=185?v:defaults())/100
 }
 function ratio(){
  if(!touch&&preset==='high')return Math.min(devicePixelRatio,1.6)
  return Math.min(devicePixelRatio,quality[preset],Math.sqrt(3200000/(innerWidth*innerHeight)))
 }
 const hud=document.getElementById('hud')
 if(!hud)return {ratio,zoom}
 const toggle=document.createElement('button')
 toggle.id='liveMix'
 toggle.setAttribute('aria-label','Громкость в бою')
 toggle.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/></svg>'
 hud.append(toggle)
 const box=document.createElement('dialog')
 box.id='battlePrefs'
 box.setAttribute('aria-label','Звук и графика')
 hud.parentElement.append(box)
 const sliders={}
 function close(){if(box.open)box.close()}
 function slider(key,label,max,value,set,min=0){
  const line=document.createElement('label')
  line.innerHTML='<span>'+label+'</span><output></output><input type="range" min="'+min+'" max="'+max+'" step="5" id="mix-'+key+'">'
  const input=line.querySelector('input'),out=line.querySelector('output')
  const paint=v=>{input.value=v;out.textContent=v+'%';input.setAttribute('aria-valuetext',v+'%')}
  paint(value)
  input.oninput=()=>{paint(input.value);set(Number(input.value))}
  sliders[key]=paint
  box.append(line)
 }
 function open(live){
  if(box.open){close();return}
  box.classList.toggle('live',live)
  box.innerHTML='<header><strong>'+(live?'Громкость':'Звук и графика')+'</strong><button aria-label="Закрыть">✕</button></header>'
  box.querySelector('button').onclick=close
  if(typeof platform!=='undefined'&&platform.muted){
   const unmute=document.createElement('button')
   unmute.textContent='Включить звук'
   unmute.onclick=()=>{platform.mute();close();if(!live){if(state==='pause'){state='play';pause()}else optionsMenu()}open(live)}
   box.append(unmute)
  }
  for(const [key,[name]] of Object.entries(combatAudio.groups)){
   slider(key,name,150,combatAudio.levelsByGroup[key],v=>combatAudio.volume(key,v))
  }
  if(!live){
   const row=document.createElement('label')
   row.innerHTML='<span>Чёткость</span><select id="detailQuality"><option value="low">Экономная</option><option value="high">Высокая</option><option value="max">Максимальная</option></select>'
   const select=row.querySelector('select')
   select.value=preset
   select.onchange=()=>{preset=select.value;save('quality',preset);resize()}
   box.append(row)
   slider('zoom','Приближение камеры',185,Math.round(zoom()*100),v=>{save(zoomKey(),v);updateView()},100)
   const actions=document.createElement('div')
   actions.innerHTML='<button class="alt">Сбросить</button><button>Готово</button>'
   actions.firstChild.onclick=()=>{
    for(const key in combatAudio.groups){combatAudio.volume(key,100);sliders[key](100)}
    select.value='high';save(zoomKey(),defaults());sliders.zoom(defaults());select.onchange()
   }
   actions.lastChild.onclick=close
   box.append(actions)
   box.showModal()
  }else box.show()
  box.scrollTop=0
 }
 toggle.onclick=()=>{if(state==='play')open(true)}
 addEventListener('resize',()=>{if(box.open&&!box.classList.contains('live'))sliders.zoom(Math.round(zoom()*100))})
 function key(e){
  if(!box.open)return false
  if(e.code==='Escape'){e.preventDefault();close();return true}
  return !box.classList.contains('live')||e.target.tagName==='INPUT'&&e.code.startsWith('Arrow')
 }
 return {open,close,key,ratio,zoom}
})()
