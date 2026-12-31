'use strict'
// CC0 field recordings and Foley, see sound-credits.txt. Layer parameters:
// source, onset in seconds, peak gain, speed, excerpt duration, offset, fade-in.
const combatAudio=(()=>{
 const rate=24000,cache=new Map(),voices=new Set(),next=new Map(),decoded=new Map()
 let context,bus,pitchSeed=77
 const channels={},levelsByGroup={},groups={
  shooting:['Стрельба','rifle lmg bow ionShot ionBurst shotgun tower hit crit pierce bounce rail volley reload'],
  elements:['Стихии','bolt freeze det surge storm'],
  sss:['SSS-способности','plasma blizzard coil web steam lava meteor shard avalanche overload'],
  monsters:['Монстры','ram acid quake fall bossDeath']
 }
 const routing={}
 function volume(group,value){
  levelsByGroup[group]=Math.max(0,Math.min(150,Math.round(value)))
  if(channels[group])channels[group].gain.setTargetAtTime(levelsByGroup[group]/100,context.currentTime,.012)
  try{localStorage.setItem('dead-signal.volume.'+group,String(levelsByGroup[group]))}catch{}
 }
 for(const [group,[,keys]] of Object.entries(groups)){
  for(const key of keys.split(' '))routing[key]=group
  let v=100
  try{v=Number(localStorage.getItem('dead-signal.volume.'+group)??100)}catch{}
  levelsByGroup[group]=Number.isFinite(v)&&v>=0&&v<=150?v:100
 }
 const muted=()=>typeof platform!=='undefined'&&(platform.muted||platform.locked)
 const arc=[['spark',0,.82,1.08,.115],['tesla',0,.58,1.19,.084],['zap',.008,.48,1.68,.09],['tesla',.116,.56,.89,.133,.1],['spark',.122,.69,1.3,.135,.12],['zap',.12,.49,1.22,.139,.06]]
 const frost=[['frost',0,.76,1.01,.35],['frost',.24,.88,1.19,.39,.24],['frost',.55,.56,1.32,.37,.43],['frost',.91,.36,1.19,.26,.23]]
 const boom=[['bang',0,.83,1.02,.29],['blast',.009,1,1.24,.67],['thunder',.047,.31,1.59,.48,.1]]
 const gale=[['gust',0,1,1.12,1.59,0,.1],['wind',0,.69,1.38,1.42,.03,.19],['gust',.31,.43,.89,1.21,.36,.19]]
 const recipes={
  bolt:arc,freeze:frost,det:boom,storm:gale,surge:[['thunder',0,1,1.12,1.5],['thunder',.16,.33,.84,1.38,.13]],
  plasma:[...arc,['blast',.098,1,1.19,.84],['flame',.18,.54,1.23,.7]],
  blizzard:[...arc,['wind',0,.48,1.67,1.02],['frost',.095,1,1.19,.8],['thunder',.18,.48,1.45,.81]],
  coil:[['shot',0,.86,1.22],['tesla',.032,.57,1.4,.31],['spark',.055,1,1.36],['zap',.066,.65,1.31,.19],['steel',.17,.33,1.52]],
  web:[...arc,['spark',.19,.92,1.47],['tesla',.204,.41,1.4,.066],['zap',.283,.39,1.94,.09],['spark',.303,.81,.94,.18]],
  steam:[['frost',0,1,1.38,.39,.22],['steam',.039,.86,1.05,.89,0,.045],['flame',.13,.53,1.61,.62]],
  lava:[['bang',0,.9,.81],['air',.03,.72,.72],['flame',.06,1,1.09,1.07],['blast',.105,.4,1.12,.64]],
  meteor:[['air',0,.38,.77],['blast',.058,.91,1.4,.47],['bang',.07,.7,.84],['blast',.276,.77,1.22,.59],['blast',.49,1,.95,.93],['flame',.51,.64,1,.85]],
  shard:[['thud',0,.87,.61],['frost',0,1,.79,.87,.145],['glass',.076,.37,1.28,.54],['frost',.34,.59,1.41,.4,.32]],
  avalanche:[...gale,['thunder',.02,.79,.79,1.32,.08],['frost',.08,1,.85,.96,.16],['frost',.73,.63,1.29,.62]],
  overload:[['lock',0,.92,1.36],['shot',.047,.89,1.12],['bang',.1,.71,.99],['shot',.152,.87,.81],['case',.23,.66,1.14]],
  hit:[['hit',0,.78,1.16],['thud',.012,1,.85]],crit:[['thud',0,1,.68],['hit',.007,1,.96],['clack',.012,.66,1.39]],
  pierce:[['hit',0,1,1.25],['air',.03,.64,1.29]],bounce:[['ric',0,1,1.42,.35],['steel',0,.48,1.39]],
  rail:[['bang',0,.98,1.16],['ric',.023,.39,.77,.41],['air',.04,.63,1.18]],
  volley:[['shot',0,1,1.13],['shot',.042,.87,.91],['case',.114,.43]],
  reload:[['mag',0,1,1.29],['lock',.254,.86,1.19]],tower:[['shot',0,1,.91],['clack',.033,.49]],
  ionShot:[['zap',0,.82,1.28,.19],['tesla',.012,.46,1.61,.14],['lock',0,.4,1.44]],
  ionBurst:[['blast',0,.65,1.58,.26],['spark',.02,.52,.79,.18],['air',.03,.39,1.27,.24]],
  rifle:[['shot',0,.91,1.08],['lock',.018,.43,1.45]],lmg:[['shot',0,1,.85],['clack',.03,.58,.83]],
  shotgun:[['shotgun',0,1,.89],['bang',.008,.48,.86],['mag',.18,.34,1.27]],
  bow:[['string',0,1],['arrow',.012,.64],['air',.031,.41,1.07]],
  ram:[['fall',0,.84,1.05,.48],['air',.03,.93,.49],['gust',0,.51,1.58,.74,0,.08],['fall',.24,.45,1.3,.38]],
  acid:[['splash',0,1,1.36],['steam',.07,.64,1.26,.66]],quake:[['fall',0,.94,.85],['blast',.086,.86,.74],['thunder',.17,.88,.86,1.52],['thud',.08,1,.47]],
  guard:[['steel',0,1,.79],['lock',.091,.75]],shield:[['steel',0,.89,.72],['glass',.04,.79,1.12],['clack',.08,.53]],
  hurt:[['thud',0,.9,.64],['fall',.012,1,1.3,.39,.1]],fall:[['fall',0,1,1.09,.73]],
  death:[['thud',0,.8,.69],['fall',.124,1,.83],['case',.42,.46,.91]],
  heal:[['mag',0,.57,1.57],['steam',.045,.64,1.74,.35],['lock',.27,.85,1.46]],
  level:[['air',0,.67,.87],['steel',.059,.55,1.44],['case',.115,.93,1.28],['case',.209,.64,1.67]]
 }
 function decode(name){
  if(decoded.has(name))return decoded.get(name)
  const raw=atob(recordedClips[name]),samples=new Float32Array(raw.length/2)
  let peak=1
  for(let i=0;i<samples.length;i++){
   samples[i]=(raw.charCodeAt(2*i+1)<<24>>16)+raw.charCodeAt(2*i)
   peak=Math.max(peak,Math.abs(samples[i]))
  }
  for(let i=0;i<samples.length;i++)samples[i]/=peak
  decoded.set(name,samples)
  return samples
 }
 function render(key){
  const out=new Float32Array(2*rate)
  let end=0,peak=.001
  for(const [name,delay,amp,speed=1,duration=2,offset=0,attack=.001] of recipes[key]){
   const src=decode(name),start=Math.round(delay*rate),pos=offset*rate
   const n=Math.floor(Math.min(duration*rate,(src.length-pos-1)/speed))
   if(n<1||start+n>out.length)throw Error(key)
   end=Math.max(end,start+n)
   const release=Math.min(.29*rate,n*.35)
   for(let i=0;i<n;i++){
    const p=pos+i*speed,j=p|0
    out[start+i]+=(src[j]+(src[j+1]-src[j])*(p-j))*amp*Math.min(1,i/(attack*rate),(n-1-i)/release)
   }
  }
  for(let i=0;i<end;i++)peak=Math.max(peak,Math.abs(out[i]))
  for(let i=0;i<end;i++)out[i]=Math.tanh(out[i]*1.55/peak)
  return out.slice(0,end)
 }
 function output(ctx){
  if(ctx!==context){
   context=ctx;cache.clear();voices.clear();next.clear()
   bus=ctx.createDynamicsCompressor()
   bus.threshold.value=-10;bus.knee.value=8;bus.ratio.value=6;bus.attack.value=.003;bus.release.value=.15
   bus.connect(ctx.destination)
   for(const group in groups){
    const channel=channels[group]=ctx.createGain()
    channel.gain.value=levelsByGroup[group]/100
    channel.connect(bus)
   }
  }
  return bus
 }
 // Level, minimum interval, priority. Reserve capacity for boss and player cues.
 const mix={hit:[.073,.092,0],crit:[.137,.14,1],fall:[.068,.43,0],pierce:[.09,.135,0],bounce:[.077,.21,1],
  bolt:[.16,.226,2],freeze:[.20,.52,2],det:[.26,.32,3],storm:[.14,1.22,3],surge:[.22,.84,3],
  ionShot:[.18,.065,2],ionBurst:[.155,.095,2],rifle:[.15,.048,2],lmg:[.135,.045,2],shotgun:[.24,.15,2],bow:[.19,.13,2],
  volley:[.144,.21,2],guard:[.17,.4,4],reload:[.128,.19,1],rail:[.125,.23,2],tower:[.16,.065,1],hurt:[.34,.4,4],death:[.34,.7,4],
  ram:[.29,.55,4],quake:[.36,.74,4],acid:[.19,.25,4],heal:[.18,.4,4],level:[.14,.6,4],shield:[.19,.4,4]}
 function play(ctx,key,solo=false){
  if(!ctx||ctx.state!=='running'||muted())return
  const group=routing[key]
  if(group&&levelsByGroup[group]===0)return
  if(key==='bossDeath')key='death'
  const master=output(ctx),dest=channels[group]||master,now=ctx.currentTime
  const [volume,gap,priority]=mix[key]||[.195,.55,3]
  if(solo){for(const v of voices)v.stop();voices.clear();next.clear()}
  if(now<(next.get(key)||0))return
  if(voices.size>=6+priority*2){
   if(priority<3)return
   const old=[...voices].find(v=>v.priority<priority)
   if(!old)return
   old.envelope.gain.setTargetAtTime(0,now,.003)
   old.stop(now+.014);voices.delete(old)
  }
  next.set(key,now+gap)
  if(!cache.has(key)){
   const samples=render(key),buf=ctx.createBuffer(1,samples.length,rate)
   buf.getChannelData(0).set(samples);cache.set(key,buf)
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=cache.get(key)
  pitchSeed=(pitchSeed*16807)%2147483647
  src.playbackRate.value=solo?1:.946+.108*pitchSeed/2147483647
  gain.gain.value=volume
  src.connect(gain).connect(dest)
  src.priority=priority;src.envelope=gain
  voices.add(src);src.onended=()=>voices.delete(src);src.start()
 }
 function stopPreview(){for(const v of voices)v.stop();voices.clear();next.clear()}
 return {play,output,render,stopPreview,mix,groups,volume,levelsByGroup}
})()
function soundGallery(){
 const choices={bolt:'Молния',freeze:'Заморозка',surge:'Грозовой фронт',storm:'Полярная буря',det:'Детонация',rail:'Рельсотрон',bounce:'Рикошет',crit:'Крит',pierce:'Пробитие',volley:'Перекрёстный огонь',ram:'Таран',acid:'Кислотник',quake:'Колосс'}
 for(const [key,pair] of Object.entries(pairs))choices[key]='SSS · '+pair[2]
 Object.assign(choices,{ionShot:'Плазменная винтовка',ionBurst:'Взрыв плазмы',rifle:'Автомат',lmg:'Пулемёт',bow:'Лук',shotgun:'Дробовик',hit:'Попадание',reload:'Перезарядка',tower:'Пулемёт башни',guard:'Защита',shield:'Разрушение щита',hurt:'Ранение',fall:'Падение зомби',death:'Гибель',heal:'Лечение',level:'Новый уровень'})
 const listen=key=>{
  if(!audio)audio=new AudioContext()
  audio.resume().then(()=>combatAudio.play(audio,key,true))
 }
 panel('options','DEAD SIGNAL','Звуки боя','Нажми на эффект, чтобы услышать его.',[['Назад',()=>{combatAudio.stopPreview();optionsMenu()}],...Object.entries(choices).map(([k,label])=>[label,()=>listen(k),'alt'])])
 document.querySelector('nav button').classList.add('soundBack')
 document.querySelector('#overlay').scrollTop=0
}
