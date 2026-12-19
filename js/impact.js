// One contact clock for the number, shards, recoil and sound. Combat stays authoritative.
import { byId } from './techniques.js';
import { jobs } from "./jobs.js";
import {impact,sparks,index} from './vfx.js';
export const procColors={sun:'#fff088',thorn:'#a4ff8a',wall:'#ffdf75',blood:'#ff4162',lava:'#ff702a',spin:'#ffb659',ice:'#83eeff',bolt:'#a8a4ff',star:'#ff955b',venom:'#aeff48',echo:'#c786ff',blade:'#ff659a',bones:'#83ffdb',phoenix:'#ff9724'};
const pending=[], active=[];
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const clamp=x=>Math.max(0,Math.min(1,x));

export function describeHit(type,p){
  const party=p.source==='companion', tick=type==='dotTick';
  const move=byId[p.technique];
  const direct=type==='hit'||type==='crit'||(!!move&&!p.echo);
  const crit=type==='crit'||!!p.crit;
  const big=p.counter||p.skillId==='crack'||p.breach;
  const ratio=p.dmg/Math.max(1,p.attack);
  const strength=clamp(.14+.34*Math.log2(1+ratio)+(crit ? .22:0)+(big ? .18:0)+(p.fatal ? .12:0));
  const weight = p.proc ? .84 : tick ? .18 : party ? .56 : (direct || p.breach) ? 1 : .45;
  const power = type==='nova'?1:p.finisher ? 1 : p.ultimate ? Math.max(.86,strength) : strength * weight;
  const accent=p.unit?p.unit.color:move?move.color:p.proc?procColors[p.proc]:p.ultimate?jobs[p.job].color:p.finisher?"#fff68e":p.breach?'#ff6636':crit?'#ff9839':p.counter?'#6cfff1':
    p.id==='vera'||type==='lightning'?'#82bfff':p.id==='kai'||p.kind==='bleed'?'#ff789d':
    type==='reflect'?'#92efaa':tick?'#ff9248':'#ffda92';
  const title=p.unit?p.unit.spell:move&&!p.echo?(p.resonant?`共鸣 · ${move.name}`:move.name):p.double?'二重暴击':type==='nova'?'觉醒':p.proc==='phoenix'?'凤凰涅槃':p.proc==='wall'?'不死壁垒':p.ultimate?jobs[p.job].art:p.finisher?"十连终结":p.breach?'破绽':crit?(p.counter?'反击暴击':'暴击'):p.counter?'反击':p.skillId==='crack'?'重斩':'';
  // A killing blow removes its target immediately, so never postpone its feedback.
  const delay = p.fatal||move||p.unit ? 0 : (p.counter || p.breach) ? .15 : party ? .11 : p.contact ?? (direct && !p.skillId ? .08 : 0);
  return {highlight:type==='rally'||type==='inherit'||p.reaction>=0||p.scroll>=105||type==='harmony'||type==='ancestral',technique:p.technique,echo:p.echo,nova:type==='nova',amount:p.dmg,targets:p.targets||1,job:p.job,skillId:p.skillId,ultimate:p.ultimate,finisher:p.finisher,power,accent,title,crit,party,tick,direct,delay,age:0};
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
  // A signature keeps its lane and its sound even if a companion finishes
  // the same enemy. Group short volleys of secondary damage by source.
  const priority=h=>(h.highlight?12:0)+(h.ultimate?8:0)+(h.finisher?4:0)+(h.direct?2:0)+h.power;
  arrived.sort((a,b)=>priority(b)-priority(a));
  let burstShown=false;
  const sounded=new Set();
  for(const hit of arrived){
    const important=hit.highlight||hit.ultimate||hit.finisher||hit.title==='觉醒';
    const lanes=important?[0,1,2]:hit.direct?[1,2,3,4]:[3,4,2,1];
    if(!hit.direct&&!important&&!hit.title){
      const batch=active.find(a=>!a.direct&&!a.title&&a.age<.15&&a.party===hit.party&&a.tick===hit.tick&&a.accent===hit.accent&&a.targets===hit.targets);
      if(batch){batch.amount+=hit.amount;continue}
    }
    let lane=lanes.find(n=>!active.some(a=>a.lane===n));
    if(lane==null){
      const oldest=active.findIndex(a=>lanes.includes(a.lane)&&(priority(a)<=priority(hit)||a.age>.48));
      if(oldest<0)continue;
      lane=active.splice(oldest,1)[0].lane;
    }
    hit.lane=lane;
    active.push(hit);
    hit.burst=!burstShown && !hit.tick;
    if(hit.burst)burstShown=true;
    const bus=hit.party?'party':'battle';
    if(!sounded.has(bus)||hit.ultimate||hit.finisher||hit.job){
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
  if(h.age>=.42||h.tick||reduced?.matches||h.ultimate||h.finisher||h.skillId||h.technique)return;
  const f=h.power,k=index[h.job]??(h.party?2:0);
  impact(c,k,450,237,h.age/.27,52+f*79,.51+.33*f);
  sparks(c,451,238,h.age,h.accent,6+Math.round(12*f),.43+f*.41,h.amount%17);
}
// The central impact and the lower arc of the swing stay free of captions.
const lanes=[[309,153],[472,152],[574,185],[379,195],[539,265]];
function caption(c,h){
  const [x,y]=h.focus?[300,108]:lanes[h.lane],t=h.age;
  const big=h.power>.7;
  const primary=h.lane===0||h.direct;
  const fade=primary?.76:.59;
  if(t>=fade)return;
  const pop=reduced?.matches?1:1+(.24+h.power*.42)*Math.exp(-t*16)*Math.cos(t*32);
  const size=primary?16+Math.round(h.power*20):13+Math.round(h.power*11);
  const amount=h.focus&&h.amount>=1e5?(h.amount>=1e8?(h.amount/1e8).toFixed(1)+'亿':(h.amount/1e4).toFixed(1)+'万'):String(h.amount);
  const text=amount+(h.crit?'!':'');
  c.save();
  c.globalAlpha=clamp((fade-t)*5)*(primary?1:.88);
  const rise=reduced?.matches?0:1-(1-clamp(t/.75))**2;
  c.translate(x+(h.lane===0?-11:6)*rise,y-33*rise);
  c.rotate(big?-.105:-.045);
  c.font='italic 1000 '+size+'px Arial, sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const width=c.measureText(text).width;
  const scale=Math.min(pop,(h.lane===0?148:h.lane===1?117:91)/Math.max(1,width));
  c.scale(scale,Math.min(pop,primary?1.39:1.16));
  c.strokeStyle='#160d19';c.lineWidth=big?7:5;
  c.strokeText(text,0,2);c.strokeText(text,0,0);
  c.fillStyle=big?'#982019':'#502236';c.fillText(text,0,2);
  const g=c.createLinearGradient(0,-size*.4,0,size*.4);
  g.addColorStop(0,'white');g.addColorStop(.4,t<.05?'white':'#fff8d7');g.addColorStop(1,h.accent);
  c.fillStyle=g;c.fillText(text,0,0);
  if(h.targets>1){
    c.font='italic 900 '+(primary?15:11)+'px Arial';
    c.lineWidth=4;c.textAlign='left';
    const label='×'+h.targets;
    c.strokeText(label,width*.5+4,4);
    c.fillStyle=h.accent;c.fillText(label,width*.5+4,4);
    c.textAlign='center';
  }
  if(h.title&&(primary||!h.crit)){
    c.font='bold 12px "Microsoft YaHei",sans-serif';
    c.lineWidth=4;c.strokeText(h.title,0,-size*.55-7);
    c.fillStyle=h.accent;c.fillText(h.title,0,-size*.55-7);
  }
  c.restore();
}
export function drawHits(c,focus=false){
  if(focus){
    if(!active.length)return;
    const rank=h=>(h.highlight?8:h.ultimate?6:h.finisher?4:h.crit?2:0)+h.power-h.age;
    const hero=active.reduce((a,h)=>rank(a)>rank(h)?a:h);
    const chosen={...hero,lane:0,focus:true};
    if(!hero.highlight&&!hero.ultimate&&!hero.crit){
      const recent=active.filter(h=>Math.abs(h.age-hero.age)<.23);
      chosen.amount=recent.reduce((n,h)=>n+h.amount,0);
      if(recent.length>1){chosen.title='合击';chosen.targets=1}
      chosen.power=Math.min(.6,chosen.power);
    }
    if(hero.burst&&!hero.highlight)burst(c,hero);
    caption(c,chosen);
    return;
  }
  for(const h of active)if(h.burst)burst(c,h);
  for(const h of active)caption(c,h);
}
