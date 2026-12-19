// One contact clock for the number, shards, recoil and sound. Combat stays authoritative.
import { jobs } from "./jobs.js";
export const procColors={sun:'#fff088',thorn:'#a4ff8a',wall:'#ffdf75',blood:'#ff4162',lava:'#ff702a',spin:'#ffb659',ice:'#83eeff',bolt:'#a8a4ff',star:'#ff955b',venom:'#aeff48',echo:'#c786ff',blade:'#ff659a',bones:'#83ffdb',phoenix:'#ff9724'};
const pending=[], active=[];
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const clamp=x=>Math.max(0,Math.min(1,x));

export function describeHit(type,p){
  const party=p.source==='companion', tick=type==='dotTick';
  const direct=type==='hit'||type==='crit';
  const crit=type==='crit'||!!p.crit;
  const big=p.counter||p.skillId==='crack'||p.breach;
  const ratio=p.dmg/Math.max(1,p.attack);
  const strength=clamp(.14+.34*Math.log2(1+ratio)+(crit ? .22:0)+(big ? .18:0)+(p.fatal ? .12:0));
  const weight = p.proc ? .84 : tick ? .18 : party ? .56 : (direct || p.breach) ? 1 : .45;
  const power = type==='nova'?1:p.finisher ? 1 : p.ultimate ? Math.max(.86,strength) : strength * weight;
  const accent=p.proc?procColors[p.proc]:p.ultimate?jobs[p.job].color:p.finisher?"#fff68e":p.breach?'#ff6636':crit?'#ff9839':p.counter?'#6cfff1':
    p.id==='vera'||type==='lightning'?'#82bfff':p.id==='kai'||p.kind==='bleed'?'#ff789d':
    type==='reflect'?'#92efaa':tick?'#ff9248':'#ffda92';
  const title=p.double?'二重暴击':type==='nova'?'觉醒':p.proc==='phoenix'?'凤凰涅槃':p.proc==='wall'?'不死壁垒':p.ultimate?jobs[p.job].art:p.finisher?"十连终结":p.breach?'破绽':crit?(p.counter?'反击暴击':'暴击'):p.counter?'反击':p.skillId==='crack'?'重斩':'';
  // A killing blow removes its target immediately, so never postpone its feedback.
  const delay = p.fatal ? 0 : (p.counter || p.breach) ? .15 : party ? .11 : p.contact ?? (direct && !p.skillId ? .08 : 0);
  return {amount:p.dmg,job:p.job,ultimate:p.ultimate,finisher:p.finisher,power,accent,title,crit,party,tick,direct,delay,age:0};
}
export function queueHit(type,p){
  // Resolve outstanding hits before the target disappears.
  if(p.fatal)for(const hit of pending)hit.delay=0;
  pending.push(describeHit(type,p));
}
export function clearHits(){pending.length=active.length=0}
export function advanceHits(dt,onContact){
  for(let i=active.length-1;i>=0;i--){
    active[i].age+=dt;
    if(active[i].age>.76)active.splice(i,1);
  }
  const arrived=[];
  for(let i=pending.length-1;i>=0;i--){
    const hit=pending[i];
    hit.delay-=dt;
    if(hit.delay>0)continue;
    pending.splice(i,1);
    arrived.push(hit);
  }
  // Strongest contact gets the main lane. Side lanes keep party hits off the hero.
  arrived.sort((a,b)=>Number(!!b.finisher)-Number(!!a.finisher)||Number(!!b.ultimate)-Number(!!a.ultimate)||b.power-a.power);
  let burstShown=false;
  const sounded=new Set();
  for(const hit of arrived){
    const lanes=hit.direct||hit.finisher||hit.title==='破绽'?[0,1,2,3,4]:[2,3,4,1,0];
    let lane=lanes.find(n=>!active.some(a=>a.lane===n));
    if(lane==null){
      const oldest=active.findIndex(a=>a.power<=hit.power||a.age>.4);
      if(oldest<0)continue;
      lane=active.splice(oldest,1)[0].lane;
    }
    hit.lane=lane;
    active.push(hit);
    hit.burst=!burstShown && !hit.tick;
    if(hit.burst)burstShown=true;
    const bus=hit.party?'party':'battle';
    if(!sounded.has(bus)||hit.ultimate){
      onContact(hit);
      sounded.add(bus);
    }
  }
}
export function recoil(){
  if(reduced?.matches)return 0;
  let force=0;
  for(const h of active)force=Math.max(force,h.power*clamp(1-h.age/.14)**2);
  return force;
}
function burst(c,h){
  const t=h.age/.29;
  if(t>=1||h.tick||reduced?.matches)return;
  const f=h.power;
  c.save();
  c.translate(453,248);
  c.globalCompositeOperation='lighter';
  c.globalAlpha=(1-t)**2*(.35+.48*f);
  const radius=18+56*f;
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,'#fffad4');g.addColorStop(.27,h.accent);g.addColorStop(1,h.accent+'00');
  c.fillStyle=g;c.fillRect(-radius,-radius,radius*2,radius*2);
  if(f>.55){
    c.strokeStyle=h.accent;c.lineWidth=3*(1-t)+.6;
    c.beginPath();c.arc(0,0,12+radius*Math.sqrt(t),0,Math.PI*2);c.stroke();
  }
  for(let i=0;i<6+21*f;i++){
    const angle=i*2.4+h.amount%7;
    const distance=(18+(i*31%78)*f)*(1-(1-t)**3);
    const length=(9+(i*13%43)*f)*(1-t);
    c.save();c.rotate(angle);
    c.fillStyle=i%3?h.accent:'#ffffdc';
    c.beginPath();c.moveTo(distance,-1-f);c.lineTo(distance+length,0);
    c.lineTo(distance,1+f);c.lineTo(distance-7,0);c.fill();
    c.restore();
  }
  c.restore();
}
const lanes=[[485,193],[355,182],[565,246],[558,153],[395,276]];
function caption(c,h){
  const [x,y]=lanes[h.lane],t=h.age;
  const big=h.power>.7;
  const pop=reduced?.matches?1:1+(.24+h.power*.42)*Math.exp(-t*16)*Math.cos(t*32);
  const size=15+Math.round(h.power*21);
  const text=String(h.amount)+(h.crit?'!':'');
  c.save();
  c.globalAlpha=clamp((.76-t)*4);
  c.translate(x+Math.min(t,.3)*26,y-47*t);
  c.rotate(big?-.105:-.045);
  c.font='italic 1000 '+size+'px Arial, sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const width=c.measureText(text).width;
  const scale=Math.min(pop,(h.lane===0?169:116)/Math.max(1,width));
  c.scale(scale,Math.min(pop,1.45));
  c.strokeStyle='#160d19';c.lineWidth=big?7:5;
  c.strokeText(text,0,2);c.strokeText(text,0,0);
  c.fillStyle=big?'#982019':'#502236';c.fillText(text,0,2);
  const g=c.createLinearGradient(0,-size*.4,0,size*.4);
  g.addColorStop(0,'white');g.addColorStop(.4,t<.05?'white':'#fff8d7');g.addColorStop(1,h.accent);
  c.fillStyle=g;c.fillText(text,0,0);
  if(h.title){
    c.font='bold 12px "Microsoft YaHei",sans-serif';
    c.lineWidth=4;c.strokeText(h.title,0,-size*.55-7);
    c.fillStyle=h.accent;c.fillText(h.title,0,-size*.55-7);
  }
  c.restore();
}
export function drawHits(c){
  for(const h of active)if(h.burst)burst(c,h);
  for(const h of active)caption(c,h);
}
