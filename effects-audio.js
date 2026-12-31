'use strict'
// One cached mono sample per cue. Sound variations never touch gameplay RNG.
const combatAudio=(()=>{
 const prepared=new Map()
 // Prepare common samples off the main thread during the menu on phones.
 if(typeof document!=='undefined'&&location.protocol==='https:'&&window.Worker&&window.AudioContext){
  try{
   const worker=new Worker(document.currentScript.src)
   worker.onmessage=({data})=>{
    if(!data){worker.terminate();return}
    if(!cache.has(data.key))prepared.set(data.key,data.samples)
   }
   worker.onerror=e=>{e.preventDefault();worker.terminate()}
   worker.postMessage(location.pathname.endsWith('defense.html')?'tower hurt fall':'volley guard hit fall crit fire bolt ice det surge freeze storm rail pierce bounce reload hurt death ram acid quake shield heal level plasma blizzard coil web steam lava meteor shard avalanche overload')
  }catch{} // file:// and restricted hosts use the synchronous renderer.
 }
 const rate=24000,cache=new Map(),voices=new Set(),next=new Map()
 let context,bus,pitchSeed=77
 const muted=()=>typeof platform!=='undefined'&&(platform.muted||platform.locked)
 function render(key){
  let seed=9127,end=0
  for(const c of key)seed=(seed*31+c.charCodeAt(0))>>>0
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const data=new Float32Array(rate*1.6)
  function layer(start,len,amp,sample,attack=.001,decay=5){
   const offset=Math.round(start*rate),n=Math.floor(len*rate)
   end=Math.max(end,offset+n)
   for(let i=0;i<n;i++){
    const t=i/rate
    data[offset+i]+=amp*sample(t)*Math.min(1,t/attack,(n-i)/110)*Math.exp(-decay*t/len)
   }
  }
  function tone(t,d,a,f,to=f,attack){
   let phase=0
   layer(t,d,a,x=>Math.sin(phase+=Math.PI*2/rate*(to+(f-to)*Math.exp(-x*6/d))),attack)
  }
  function air(t,d,a,lo,hi,attack,decay){
   let l=0,h=0
   const u=1-Math.exp(-6.28*lo/rate),v=1-Math.exp(-6.28*hi/rate)
   layer(t,d,a,x=>{const w=rnd()*2-1;l+=u*(w-l);h+=v*(w-h);return h-l},attack,decay)
  }
  function grit(t,d,n,a,base){
   for(let i=0;i<n;i++){
    const at=t+rnd()*d,f=base*(1+rnd()*2),v=a*(.2+.8*rnd())
    air(at,.012+rnd()*.04,v,550,8500)
    tone(at,.045,v*.4,f,f*.65)
   }
  }
  function ice(t,f,a){
   air(t,.21,a*.5,2100,9400,.012)
   for(let i=0;i<8;i++){
    const at=t+i*.021*rnd(),p=f*(1+rnd()*1.75),v=a/(3+i)
    tone(at,.27+rnd()*.29,v,p,p*1.016)
    tone(at,.14,v*.45,p*2.18)
   }
   grit(t,.19,12,a*.48,1800)
  }
  function arc(t,n,a){
   for(let i=0;i<n;i++){
    const at=t+i*.043+rnd()*.009
    air(at,.066,a,850,9800)
    tone(at,.074,a*.48,1800+rnd()*2000,180)
    tone(at,.09,a*.42,470,72)
    grit(at,.031,4,a*.85,1200)
   }
   air(t+.025,.41,a*1.7,62,630,.028)
  }
  function blast(t,a,f){
   air(t,.078,a*1.45,450,8900)
   tone(t,.32,a*.72,f*3.7,f)
   tone(t+.025,.49,a*.53,f*1.9,f*.68)
   air(t+.01,.78,a*3.3,36,920,.022)
   air(t+.08,.83,a*2.55,32,305,.055)
   grit(t+.075,.39,18,a*.36,510)
  }
  function flame(t,a){
   air(t,.52,a*2.3,110,1620,.055)
   air(t,.49,a*.54,1800,6800,.036)
   grit(t,.37,21,a*.48,720)
  }
  function slam(t,f){
   tone(t,.18,.65,f,58);air(t,.125,1.3,180,2700);air(t,.032,.8,1000,7200)
  }
  switch(key){
   case 'bolt':arc(0,3,1);break
   case 'surge':arc(0,5,1);blast(.09,.64,77);arc(.3,2,.48);break
   case 'ice':ice(0,1290,1);break
   case 'freeze':slam(0,380);ice(.016,840,1.65);break
   case 'storm':air(0,.72,1.5,340,3800,.09);ice(.02,710,1);ice(.14,1440,.65);break
   case 'fire':flame(0,1);break
   case 'det':blast(0,1,65);air(.11,.34,1.1,130,2200);flame(.155,.42);break
   case 'plasma':arc(0,2,.9);tone(0,.28,.7,1290,58);blast(.056,1,88);break
   case 'blizzard':ice(0,890,1.4);arc(.05,4,.78);ice(.24,1600,.95);break
   case 'coil':tone(0,.34,.52,2300,128);arc(.014,2,.85);arc(.13,2,.52);break
   case 'web':for(let i=0;i<3;i++){arc(i*.098,2,.83);tone(i*.098,.12,.43,480+420*i,240)}break
   case 'steam':slam(0,390);ice(0,1550,.91);air(.026,.65,.89,1900,9100,.06,3);break
   case 'lava':flame(0,1);tone(0,.41,.58,424,44);grit(.075,.5,34,.5,330);break
   case 'meteor':blast(0,1,84);blast(.166,.82,65);blast(.335,.69,54);break
   case 'shard':ice(0,621,1.45);slam(.036,620);grit(.072,.35,30,.76,2070);break
   case 'avalanche':air(0,.87,3.8,46,810,.12,3);ice(0,1220,1);ice(.19,810,1);ice(.34,590,.83);break
   case 'overload':for(let i=0;i<5;i++){slam(.036*i,260+128*i);tone(.036*i,.16,.37,360+180*i,87)}break
   case 'rail':tone(0,.26,.7,2160,115);air(0,.17,1,910,6100);break
   case 'bounce':tone(0,.24,.41,2950,790);air(0,.12,.66,1430,7900);break
   case 'pierce':air(0,.14,1.15,430,4800,.012);tone(0,.1,.4,810,158);break
   case 'crit':slam(0,360);tone(0,.13,.49,1590,1220);grit(0,.055,6,.68,920);break
   case 'hit':slam(0,220);break
   case 'hurt':slam(0,170);tone(.04,.31,.52,118,55);break
   case 'shield':ice(0,660,1.42);grit(.04,.31,28,.79,710);break
   case 'fall':air(0,.24,1,90,620);slam(.09,142);break
   case 'death':slam(0,210);tone(.06,.91,.48,196,32);air(.16,.88,2,58,760,.17);break
   case 'ram':air(0,.67,2.1,67,1200,.12,3);grit(.03,.46,22,.58,230);break
   case 'acid':air(0,.41,1,680,5500);for(let i=0;i<12;i++)tone(.23*rnd(),.06,.21,210+rnd()*220,900);break
   case 'quake':blast(0,1,49);blast(.094,.68,61);grit(.15,.58,37,.62,245);break
   case 'reload':for(const t of [0,.064]){air(t,.065,1,760,6800);tone(t,.074,.29,t?670:1040,480)}break
   case 'volley':slam(0,400);slam(.036,340);air(.04,.18,1,680,8200);break
   case 'guard':tone(0,.35,.4,230,740);tone(.055,.36,.33,470,1490);break
   case 'tower':slam(0,330);air(0,.124,1.1,740,9100);break
   case 'heal':tone(0,.34,.47,544,821);tone(.1,.34,.31,880,1320);break
   case 'level':for(let i=0;i<4;i++)tone(i*.068,.53,.42,530+i*224,570+i*224,.009);break
   default:throw Error('Unknown cue '+key)
  }
  const out=data.slice(0,end)
  let peak=.001
  for(const v of out)peak=Math.max(peak,Math.abs(v))
  for(let i=0;i<end;i++)out[i]=Math.tanh(out[i]*1.65/peak)
  return out
 }
 function output(ctx){
  if(ctx!==context){
   context=ctx;cache.clear();voices.clear();next.clear()
   bus=ctx.createDynamicsCompressor()
   bus.threshold.value=-10;bus.knee.value=8;bus.ratio.value=6;bus.attack.value=.003;bus.release.value=.15
   bus.connect(ctx.destination)
  }
  return bus
 }
 // Level, minimum interval, priority. Reserve capacity for boss and player cues.
 const mix={hit:[.073,.092,0],crit:[.137,.14,1],fall:[.068,.43,0],pierce:[.09,.135,0],bounce:[.077,.21,1],
  fire:[.134,.31,1],bolt:[.195,.185,2],ice:[.098,.26,1],freeze:[.151,.36,2],det:[.31,.31,3],
  volley:[.144,.21,2],guard:[.17,.4,4],reload:[.128,.19,1],rail:[.125,.23,2],tower:[.16,.065,1],hurt:[.34,.4,4],death:[.34,.7,4],
  ram:[.29,.55,4],quake:[.36,.74,4],acid:[.19,.25,4],heal:[.18,.4,4],level:[.14,.6,4],shield:[.19,.4,4]}
 function play(ctx,key,solo=false){
  if(!ctx||ctx.state!=='running'||muted())return
  const dest=output(ctx),now=ctx.currentTime
  const [volume,gap,priority]=mix[key]||[.224,.42,3]
  if(solo){for(const v of voices)v.stop();voices.clear();next.clear()}
  if(now<(next.get(key)||0)||voices.size>=6+priority*2)return
  next.set(key,now+gap)
  if(!cache.has(key)){
   const samples=prepared.get(key)||render(key),buf=ctx.createBuffer(1,samples.length,rate)
   buf.getChannelData(0).set(samples);cache.set(key,buf);prepared.delete(key)
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=cache.get(key)
  pitchSeed=(pitchSeed*16807)%2147483647
  src.playbackRate.value=solo?1:.946+.108*pitchSeed/2147483647
  gain.gain.value=volume
  src.connect(gain).connect(dest)
  voices.add(src);src.onended=()=>voices.delete(src);src.start()
 }
 return {play,output,render}
})()
function soundGallery(){
 const choices={bolt:'Молния',ice:'Лёд',fire:'Огонь',freeze:'Заморозка',surge:'Грозовой фронт',storm:'Полярная буря',det:'Детонация',rail:'Рельсотрон',bounce:'Рикошет',crit:'Крит',pierce:'Пробитие',volley:'Перекрёстный огонь',ram:'Таран',acid:'Кислотник',quake:'Колосс'}
 for(const [key,pair] of Object.entries(pairs))choices[key]='SSS · '+pair[2]
 Object.assign(choices,{hit:'Попадание',reload:'Перезарядка',tower:'Пулемёт башни',guard:'Защита',shield:'Разрушение щита',hurt:'Ранение',fall:'Падение зомби',death:'Гибель',heal:'Лечение',level:'Новый уровень'})
 const listen=key=>{
  if(!audio)audio=new AudioContext()
  audio.resume().then(()=>combatAudio.play(audio,key,true))
 }
 panel('options','DEAD SIGNAL','Звуки боя','Нажми на эффект, чтобы услышать его.',[['Назад',optionsMenu],...Object.entries(choices).map(([k,label])=>[label,()=>listen(k),'alt'])])
 document.querySelector('nav button').classList.add('soundBack')
 document.querySelector('#overlay').scrollTop=0
}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=({data})=>{
  for(const key of data.split(' ')){
   const samples=combatAudio.render(key)
   self.postMessage({key,samples},[samples.buffer])
  }
  self.postMessage(null)
 }
}
