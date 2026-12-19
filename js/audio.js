import { score } from './score.js';
const schedule = score();
let restBeat=0,restTime=0,duckUntil=0;
export function quietMusic(scene){
  if(!ctx||muted||!levels.music||ctx.state!=='running'||document.hidden||ctx.currentTime<duckUntil)return;
  const city=scene==='city',beat=city?.356:.49;
  if(restTime<ctx.currentTime)restTime=ctx.currentTime+.01;
  const chords=city?[[50,57,65,69,76],[46,53,62,65,72],[41,48,57,64,69],[48,55,60,67,74]]:[[38,45,53,60,64],[34,41,50,57,65],[31,38,46,53,62],[33,40,49,52,64]];
  while(restTime<ctx.currentTime+.1){
    const j=restBeat%8,bar=chords[(restBeat>>3)%4];
    const note=(m,life,amp,type='sine',attack=.012)=>{
      const hz=440*2**((m-69)/12);
      voice(buses.get('music'),restTime,life,amp,hz,hz,type,attack);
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
  schedule(ctx.currentTime,state,(...args)=>voice(buses.get('music'),...args));
}

// Web Audio: four independent buses, short room reflections, shared dynamics.
const storageKey = 'ember-abyss-mix-v1';
const levels = { battle: 80, party: 58, rewards: 60, music: 42 };
const buses = new Map();
const last = new Map();
let ctx, master, buffer, muted = false;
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
  if (master) master.gain.setTargetAtTime(muted ? 0 : .68,ctx.currentTime,.008);
}

export function initAudio() {
  try {
    if (!ctx) {
      ctx = new AudioContext({latencyHint:'interactive'});
      master = ctx.createGain();
      master.gain.value = muted ? 0 : .68;
      master.connect(ctx.destination);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 9;
      limiter.ratio.value = 8;
      limiter.attack.value = .003;
      limiter.release.value = .19;
      limiter.connect(master);
      for (const [id,value] of Object.entries(levels)) {
        const bus = ctx.createGain();
        bus.gain.value = value/100;
        buses.set(id,bus);
        bus.connect(limiter);
        if (id === 'rewards' || id === 'music') continue;
        const echo=ctx.createDelay();
        echo.delayTime.value=id==='party' ? .116:.073;
        const wet=ctx.createGain();
        wet.gain.value=.13;
        bus.connect(echo).connect(wet).connect(limiter);
      }
      buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  } catch { /* Audio support is optional. */ }
}

// A single envelope per partial. Stop all sources, including filtered noise.
function voice(bus,t,duration,level,from,to,type,attack=.005){
  const noise=type.endsWith('pass');
  const src=noise?ctx.createBufferSource():ctx.createOscillator();
  const tone=noise?ctx.createBiquadFilter():src;
  if(noise){
    src.buffer=buffer;
    src.connect(tone);
  }
  tone.type=type;
  tone.frequency.setValueAtTime(from,t);
  tone.frequency.exponentialRampToValueAtTime(to,t+duration);
  const env=ctx.createGain();
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(level,t+attack);
  env.gain.exponentialRampToValueAtTime(.0001,t+duration);
  tone.connect(env).connect(bus);
  if(noise)src.start(t,Math.random()*(1-duration));
  else src.start(t);
  src.stop(t+duration+.01);
}

function kit(id,now){
  const bus=buses.get(id);
  const pitch=.95+Math.random()*.1;
  const play=(delay,...args)=>voice(bus,now+delay,...args);
  return {
    impact(delay=0,weight=1){
      play(delay,.24,.46*weight,165*pitch,48,'sine');
      play(delay,.145,.44*weight,1900*pitch,180,'lowpass');
    },
    wind(delay=0,weight=1){
      play(delay,.185,.48*weight,580,5200*pitch,'bandpass',.052);
    },
    ring(f,level,delay=0){
      for(const [ratio,gain,life] of [[1,1,.53],[1.52,.42,.34],[2.71,.18,.18]]){
        play(delay,life,level*gain,f*ratio*1.01,f*ratio,'sine');
      }
    },
    chord(notes,interval,level,delay=0){
      notes.forEach((f,i)=>play(delay+i*interval,.62,level,f*.985,f,'triangle',.016));
    },
    play,pitch
  };
}

// Each cue owns its cooldown. Repeated UI events and simultaneous loot do not stack.
// Hammer: short metal transients above an anvil's low, slowly decaying partials.
const cues={
  hammer:['rewards',.15,k=>{
    k.impact(.04,.91);k.play(.042,.11,.49,5900,2800,'highpass');
    [673,1068,1785,2688,4023].forEach((f,i)=>k.play(.044,.98-i*.12,.21/(1+i*.54),f*1.02,f,'sine',.002));
    k.wind(.14,.33);
  }],
  inlay:['rewards',.16,k=>{k.ring(1320,.11);k.ring(1760,.12,.077);k.ring(2217,.12,.18)}],
  gates:['rewards',.4,k=>{k.wind(0,.75);k.chord([147,220,294,349,440],.065,.17);k.ring(880,.13,.31)}],
  divinity:['rewards',1,k=>{
    k.wind(0,1.2);k.play(.05,.7,.46,190,36,'triangle');
    k.impact(.45,1.65);k.chord([147,220,294,440,554,659,880,1109],.089,.2,.45);
    for(let i=0;i<4;i++)k.ring(440*2**(i/2),.14,1.03+i*.16);
  }],
  knight:['battle',.2,k=>{k.chord([294,440,587,880],.06,.18);k.ring(1175,.19)}],
  reaver:['battle',.2,k=>{k.impact(0,1.6);k.play(.045,.66,.55,560,52,'lowpass');k.impact(.14,.75)}],
  oracle:['battle',.2,k=>{k.wind(0,1.2);[880,1175,1480,1760].forEach((n,i)=>k.ring(n,.14,i*.051))}],
  shade:['battle',.2,k=>{for(let i=0;i<4;i++){k.play(i*.055,.115,.5,6100,450,'bandpass');k.ring(660+i*135,.084,i*.055)}}],
  finish:['battle',.28,k=>{k.impact(.055,1.4);k.ring(588,.29);k.chord([147,220,294,440],.047,.16)}],
  omen:['battle',.38,k=>{k.play(0,.78,.44,170,41,'triangle',.058);k.wind(0,1.3);k.impact(.13,1.3)}],
  swing: ['battle',.06,k=>k.wind(0,.92)],
  hit: ['battle',.07,k=>k.impact(0,1.2)],
  hurt: ['battle',.14,k=>{k.impact(0,.76);k.play(0,.27,.19,180,65,'triangle')}],
  parry: ['battle',.16,k=>{k.ring(1175,.24);k.ring(784,.13,.045);k.wind(.055)}],
  early: ['battle',.25,k=>k.play(0,.16,.19,230,116,'triangle')],
  shield: ['battle',.3,k=>{k.ring(660,.16);k.ring(988,.13,.09)}],
  warcry: ['battle',.4,k=>k.chord([110,165,220],.064,.16)],
  boss: ['battle',1,k=>{k.impact();k.play(0,.85,.42,98,69,'triangle',.09);k.play(.16,.9,.29,147,104,'triangle',.12)}],
  awaken: ['battle',.8,k=>{k.chord([196,294,392,587,784],.064,.18);k.impact(.24,1.22);k.ring(988,.14,.34)}],
  kill: ['battle',.18,k=>{k.play(.05,.34,.31,520,80,'lowpass');k.play(.08,.33,.24,115,38,'sine')}],
  arc: ['party',.17,k=>{k.play(0,.23,.2,1240,260,'sine');k.play(0,.29,.35,4700,320,'bandpass')}],
  flurry: ['party',.18,k=>{k.wind(0,.78);k.wind(.09,.6);k.ring(1024,.12,.07)}],
  heal: ['party',.34,k=>k.chord([523,659,784],.072,.12)],
  respawn: ['battle',.5,k=>k.chord([294,440,587,880],.105,.15)],
  coin: ['rewards',.15,k=>{k.ring(1046,.111);k.ring(1318,.088,.057)}],
  transform:['battle',.6,k=>{k.impact(0,1);k.wind(.04,1.3);k.chord([147,220,294,440,587,880,1174],.092,.14);k.wind(.66,1.6);k.impact(.86,1.4)}],
  epic: ['rewards',.35,k=>{k.wind(0,.7);k.chord([554,830,1109,1661],.066,.14)}],
  legend: ['rewards',.45,k=>{k.impact(.04,1);k.chord([330,494,659,988,1318],.074,.19);k.ring(1568,.15,.39)}],
  relic: ['rewards',.7,k=>{k.wind(0,1);k.play(0,.75,.38,147,48,'triangle',.08);k.impact(.29,1.3);k.chord([196,294,392,494,587,784,988],.089,.18);k.ring(1175,.2,.66);k.ring(1568,.17,.88)}],
  drop: ['rewards',.35,k=>k.chord([659,830,988,1318],.064,.13)],
  levelup: ['rewards',.6,k=>{k.chord([392,494,587,784],.09,.17);k.ring(1175,.09,.27)}],
  click: ['rewards',.05,k=>{k.play(0,.055,.14,720,380,'sine');k.play(0,.05,.2,3150,900,'lowpass')}],
  fail: ['rewards',.25,k=>k.chord([247,196],.108,.13)]
};
export const sfx=Object.fromEntries(Object.entries(cues).map(([id,[bus,gap,render]])=>[id,()=>{
  if(!ctx || muted || !levels[bus] || ctx.state!=='running' || document.hidden)return;
  const t=ctx.currentTime;
  if(id==='divinity')duckUntil=t+2.3;
  else if(t<duckUntil)return;
  if(t-(last.get(id)??-Infinity)<gap)return;
  last.set(id,t);
  render(kit(bus,t));
}]));

// The same normalized energy drives the on-screen burst and all audio layers.
// One transient per bus per short window keeps simultaneous procs intelligible.
export function soundContact({power,party,crit,tick}){
  const bus=party?'party':'battle';
  if(!ctx || muted || !levels[bus] || ctx.state!=='running' || document.hidden)return;
  if(ctx.currentTime<duckUntil)return;
  const t=ctx.currentTime, key='contact-'+bus;
  const prev=last.get(key);
  if(prev && t-prev.t<(party ? .065:.034) && power<=prev.power)return;
  last.set(key,{t,power});
  const k=kit(bus,t);
  if(tick){
    k.play(0,.062,.12,1300,310,'bandpass',.001);
    return;
  }
  const f=power, pitch=k.pitch*(1.16-.34*f);
  // Fast crack and midrange punch remain audible on small speakers.
  k.play(0,.067,.48+.54*f,5200*pitch,720,'lowpass',.001);
  k.play(0,.135,.27+.39*f,385*pitch,93,'triangle',.0015);
  k.play(.004,.18+.19*f,.25+.63*f,167*pitch,51,'sine',.003);
  k.play(.013,.14+.16*f,.25+.42*f,2300,170,'bandpass',.009);
  if(f>.55){
    k.play(.038,.39,.38*f,93,38,'sine',.018);
    k.play(.04,.39,.58*f,1050,110,'lowpass',.013);
    for(let i=0;i<4;i++){
      const delay=.02+.024*i;
      k.play(delay,.06+.022*i,.18*f,(3400-i*450)*pitch,800,'bandpass',.001);
    }
  }
  if(crit || f>.7)k.ring((crit?1240:825)*pitch,.12*f,.006);
}
