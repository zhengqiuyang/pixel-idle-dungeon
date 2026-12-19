import { samples } from './samples.js';
import { score } from './score.js';
const schedule = score();
let restBeat=0,restTime=0,duckUntil=0;
export function quietMusic(scene){
  if(!ctx||muted||!levels.music||ctx.state!=='running'||document.hidden||ctx.currentTime<duckUntil)return;
  const city=scene==='city',beat=city ? .356:.49;
  if(restTime<ctx.currentTime)restTime=ctx.currentTime+.01;
  const chords=city?[[50,57,65,69,76],[46,53,62,65,72],[41,48,57,64,69],[48,55,60,67,74]]:[[38,45,53,60,64],[34,41,50,57,65],[31,38,46,53,62],[33,40,49,52,64]];
  while(restTime<ctx.currentTime+.1){
    const j=restBeat%8,bar=chords[(restBeat>>3)%4];
    const note=(m,life,amp,type='sine',attack=.012)=>{
      const hz=440*2**((m-69)/12);
      musicNote(restTime,life,amp,hz,hz,type,attack);
    };
    if(!j){
      note(bar[0]-12,beat*11,.23,'triangle',.27);
      for(const n of bar.slice(1))note(n,beat*12,.105,'sine',.48);
    }
    if(city||j%2===0){
      const n=bar[[0,2,1,3,4,3,2,1][j]];
      note(n,1.8,.121,'triangle');note(n+12,.86,.063);
      if(city&&j===4)note(n+19,1.7,.047);
    }
    restBeat++;restTime+=beat;
  }
}
export function updateMusic(state){
  if(ctx&&ctx.currentTime<duckUntil)return;
  if(!ctx || muted || !levels.music || ctx.state!=='running' || document.hidden)return;
  schedule(ctx.currentTime,state,musicNote);
}

// Independent player, party, reward and score buses, then one output limiter.
const storageKey = 'ember-abyss-mix-v1';
const levels = { battle: 80, party: 58, rewards: 60, music: 42 };
const buses = new Map();
const last = new Map();
let ctx, master, bank, muted = false;
const trims = new Map();
// Fetch during the title screen. Only the first user gesture opens a live output.
if (typeof window !== 'undefined') {
  fetch(new URL('../assets/audio/ember.mp3',import.meta.url))
    .then(res=>{
      if(!res.ok)throw Error(res.status);
      return res.arrayBuffer();
    })
    .then(bytes=>new OfflineAudioContext(1,1,44100).decodeAudioData(bytes))
    .then(data=>{bank=data})
    .catch(()=>{}); // The small procedural kit also works offline.
}
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  for (const id of Object.keys(levels)) {
    if (Number.isFinite(saved?.[id])) levels[id] = Math.max(0, Math.min(100, saved[id]));
  }
} catch { /* Storage may be unavailable in a private window. */ }

export function volume(id) { return levels[id]; }
export function setVolume(id, value) {
  if (!Object.hasOwn(levels,id) || !Number.isFinite(value)) return;
  levels[id] = Math.max(0, Math.min(100,value));
  buses.get(id)?.gain.setTargetAtTime(levels[id]/100,ctx.currentTime,.015);
  try { localStorage.setItem(storageKey, JSON.stringify(levels)); } catch {}
}
export function isMuted() { return muted; }
export function setMuted(value) {
  muted = Boolean(value);
  if (master) master.gain.setTargetAtTime(muted ? 0 : .72,ctx.currentTime,.008);
}

export function initAudio() {
  try {
    if (!ctx) {
      ctx = new AudioContext({latencyHint:'interactive'});
      master = ctx.createGain();
      master.gain.value = muted ? 0 : .72;
      master.connect(ctx.destination);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -7;
      limiter.knee.value = 6;
      limiter.ratio.value = 8;
      limiter.attack.value = .001;
      limiter.release.value = .19;
      limiter.connect(master);
      for (const [id,value] of Object.entries(levels)) {
        const bus = ctx.createGain();
        bus.gain.value = value/100;
        buses.set(id,bus);
        const trim=ctx.createGain();
        trims.set(id,trim);
        bus.connect(trim);
        if(id==='battle'){
          const hits=ctx.createDynamicsCompressor();
          hits.threshold.value=-11;
          hits.knee.value=7;
          hits.attack.value=.002;
          hits.release.value=.11;
          hits.ratio.value=3;
          trim.connect(hits).connect(limiter);
        }else trim.connect(limiter);
      }
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
  } catch { /* Audio support is optional. */ }
}

// Sustained backing notes and a small fallback when samples are unavailable.
function voice(bus,t,duration,level,from,to,type,attack=.005){
  const src=ctx.createOscillator();
  src.type=type;
  src.frequency.setValueAtTime(from,t);
  src.frequency.exponentialRampToValueAtTime(to,t+duration);
  const env=ctx.createGain();
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(level,t+attack);
  env.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(env).connect(bus);
  src.start(t);
  src.stop(t+duration+.01);
}

// Shuffle the takes and avoid repeating the last take across bag boundaries.
const bags=new Map();
function take(name,n){
  if(n===1)return 0;
  if(!bags.has(name))bags.set(name,{pool:[]});
  const bag=bags.get(name);
  if(!bag.pool.length){
    bag.pool=Array.from({length:n},(_,i)=>i);
    for(let i=n-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [bag.pool[i],bag.pool[j]]=[bag.pool[j],bag.pool[i]];
    }
    if(bag.pool[n-1]===bag.last)[bag.pool[0],bag.pool[n-1]]=[bag.pool[n-1],bag.pool[0]];
  }
  return bag.last=bag.pool.pop();
}

const voices=new Map();
const caps={battle:9,party:4,rewards:6,music:14};
function sample(id,name,t,gain,rate=1,pan=0){
  const bus=buses.get(id);
  if(!bank){
    // Network or codec fallback. Never replay a late sample over a later hit.
    if(name==='pluck')voice(bus,t,.6,gain*.45,294*rate,294*rate,'sine');
    else if(id==='battle'||name==='drum'){
      voice(bus,t,.22,gain*.73,176*rate,52,'sine',.002);
      voice(bus,t,.12,gain*.25,name==='swing'?490:740,158,'triangle');
    }else voice(bus,t,.14,gain*.45,770*rate,520*rate,'triangle');
    return;
  }
  const [offset,duration,n]=samples[name];
  const start=offset+(duration+.052)*take(name,n);
  if(!voices.has(id))voices.set(id,new Set());
  const live=voices.get(id);
  if(live.size>=caps[id]){
    let tail;
    for(const v of live){
      if(!tail||v.gain*(v.end-t)<tail.gain*(tail.end-t))tail=v;
    }
    live.delete(tail);
    tail.env.gain.setTargetAtTime(0,ctx.currentTime,.004);
    tail.src.stop(ctx.currentTime+.02);
  }
  const src=ctx.createBufferSource(),env=ctx.createGain();
  src.buffer=bank;
  src.playbackRate.value=rate;
  env.gain.value=gain;
  src.connect(env);
  if(pan&&ctx.createStereoPanner){
    const stage=ctx.createStereoPanner();
    stage.pan.value=pan;
    env.connect(stage).connect(bus);
  }else env.connect(bus);
  const v={src,env,gain,end:t+duration/rate};
  live.add(v);
  src.onended=()=>live.delete(v);
  src.start(t,start,duration);
}

function musicNote(t,life,amp,from,to,type,attack=.005){
  if(type==='highpass')return;
  if(type==='bandpass'||from!==to){
    sample('music','drum',t,.51*amp,type==='bandpass'?1.62:.93);
  }else if(attack<.06&&from>=145){
    sample('music','pluck',t,amp*1.46,from/293.665,from>=500 ? .21:-.21);
  }else{
    voice(buses.get('music'),t,life,.74*amp,from,to,type,attack);
  }
}

// Duck independent trims so changing a slider never fights an envelope.
function spotlight(t,strong=false){
  const until=t+(strong ? .23:.075);
  if(until<(last.get('release')||0))return;
  for(const id of ['music','party','rewards']){
    const g=trims.get(id).gain;
    const floor=id==='party'?.36:id==='music'?.62:.68;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(strong?floor*.69:floor,t,.007);
    g.setTargetAtTime(1,until,.097);
  }
  last.set('release',until);
}

function available(bus){
  return ctx&&!muted&&levels[bus]&&!document.hidden&&ctx.state!=='closed';
}
function allow(key,t,gap){
  if(t-(last.get(key)??-Infinity)<gap)return false;
  last.set(key,t);
  return true;
}
const signatures={knight:'dawn',reaver:'inferno',oracle:'glacier',shade:'phantom'};
// Bus, retrigger interval, sample, gain, rate, delay. Keep secondary cues
// out of the first transient even when three auto skills fire on one tick.
const cues={
  swing:['battle',.12,'swing',.23],
  hit:['battle',.1,'knight',.72],
  hurt:['battle',.2,'hurt',.36,.9],
  parry:['battle',.16,'parry',.84],
  early:['battle',.25,'click',.42,.54],
  shield:['battle',.3,'shield',.52,1,.012],
  warcry:['battle',.4,'warcry',.59],
  boss:['battle',1,'omen',.69,.79],
  omen:['battle',.5,'omen',.58],
  awaken:['battle',.8,'dawn',.67,1.12],
  kill:['battle',.24,'hurt',.28,.72,.091],
  respawn:['battle',.5,'shield',.52,.85],
  transform:['battle',.6,'gate',.72,1.25],
  arc:['party',.2,'arc',.44],
  flurry:['party',.2,'flurry',.51],
  heal:['party',.42,'gem',.32,.87],
  hammer:['rewards',.15,'hammer',.79],
  inlay:['rewards',.16,'gem',.49],
  gates:['rewards',.4,'gate',.65],
  divinity:['rewards',1,'dawn',.87,.79],
  coin:['rewards',.33,'coin',.32,1,.13],
  epic:['rewards',.35,'gem',.48,.92],
  legend:['rewards',.45,'hammer',.56,.83],
  relic:['rewards',.7,'dawn',.63,.89],
  drop:['rewards',.35,'coin',.45,.91],
  levelup:['rewards',.6,'gem',.51,1.1],
  click:['rewards',.06,'click',.41],
  fail:['rewards',.25,'hurt',.44,.65]
};
for(const [job,name] of Object.entries(signatures))cues[job]=['battle',.2,name,.74];
const motifs={gates:[146.83,220,293.66],divinity:[147,220,294,440,587,880,1175],
  legend:[220,330,440],relic:[294,440,587,880],levelup:[392,494,587,784],respawn:[294,440,587]};
export const sfx=Object.fromEntries(Object.entries(cues).map(([id,[bus,gap,name,gain,rate=1,offset=0]])=>[id,()=>{
  if(!available(bus))return;
  const t=ctx.currentTime;
  if(t<duckUntil||!allow(id,t,gap))return;
  let delay=offset;
  if(id==='divinity')duckUntil=t+2.3;
  if(id==='warcry'&&t-last.get('shield')<.07)delay=.32;
  if(id==='shield'&&t-last.get('warcry')<.07)delay=.25;
  if(id==='parry'||id==='transform')spotlight(t,true);
  const pan=bus==='party'?-.32:id==='swing'?-.18:id==='omen'?.31:0;
  sample(bus,name,t+delay,gain,rate*(.963+Math.random()*.074),pan);
  motifs[id]?.forEach((hz,i)=>sample(bus,'pluck',t+.09+i*.103,id==='divinity'?.39:.24,hz/293.665));
}]));

// Use the same contact clock and power curve as damage text. One main
// transient per impact, even on an ultimate that also completes a combo.
export function soundContact({power,party,crit,tick,job,skillId,ultimate,finisher,direct,nova}){
  const bus=party?'party':'battle';
  if(!available(bus)||ctx.currentTime<duckUntil)return;
  const t=ctx.currentTime,variation=.94+.12*Math.random();
  if(party&&finisher){
    sample(bus,'critical',t,.57,variation,.21);
    return;
  }
  if(party||tick||(!direct&&!nova&&!finisher)){
    if(!allow('detail-'+bus,t,party ? .12:.093))return;
    sample(bus,'spark',t,tick ? .11:.2+.2*power,variation*(tick?1.37:1),.25);
    return;
  }
  const signature=ultimate||nova,slam=skillId==='crack';
  const strong=signature||finisher||slam||crit;
  if(!allow(signature?'signature':slam?'smash':'strike',t,.06))return;
  spotlight(t,strong);
  const name=signature?signatures[job]:slam?'crack':finisher?'critical':Object.hasOwn(signatures,job)?job:'knight';
  const gain=signature||slam ? .97:.47+.42*power;
  sample(bus,name,t,gain,variation*(1.09-.17*power),.12);
  if(signature||finisher||crit){
    sample(bus,signature||finisher?'drum':'critical',t+.009,.38+.27*power,nova ? .71:variation,-.08);
  }
}

// Resolve on the same simulation tick as the follow-up and its first damage text.
const motifsByMove={
  sunder:['dawn',1.15],drain:['shade',.81],rift:['inferno',.92],
  rush:['parry',.78],grace:['gem',.92],briar:['glacier',.83],
  reap:['critical',.8],pack:['warcry',1.28],rewind:['shield',1.23]
};
export function soundTechnique({id,level,raised,resonant,ascended}){
  if(!available('battle')||ctx.currentTime<duckUntil)return;
  const [name,rate]=motifsByMove[id], t=ctx.currentTime;
  spotlight(t,level===3);
  sample('battle',name,t,.64+.06*level,rate,.09);
  if(id==='pack')for(const d of [0,.17,.34])sample('battle','swing',t+d,.42,1.22,.22);
  if(id==='rewind')for(let i=0;i<3;i++)sample('battle','click',t+.1*i,.35,1.2-i*.19);
  if(resonant)sample('battle','drum',t+.028,.66,.86,.04);
  if((raised||ascended)&&levels.rewards){
    for(let i=0;i<level+1;i++)sample('rewards','pluck',t+.16+i*.09,.43,[1,1.5,2,3][i]);
  }
}

export function soundLegion({z,tier}){
  if(!available('battle')||ctx.currentTime<duckUntil)return;
  const t=ctx.currentTime;
  const spell=['shade','gem','inferno','glacier','critical','dawn','warcry','parry'][z];
  sample('battle',spell,t,.54,.93-tier*.04,-.21);
  sample('battle','drum',t+.025,.24+.08*tier,.91,.17);
}
