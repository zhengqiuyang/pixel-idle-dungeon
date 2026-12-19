import {realm,laws,swordSkin,bonds,tier} from './night.js';
import {cueAge,cue} from './cinema.js';
import {paint} from './legion-art.js';
import {pool,sparks,streak,wave,still} from './vfx.js';
import {resonance} from './realm-art.js';
import {actor} from './eclipse.js';
import {spells,lineup,allies,affinity} from './scrolls.js';
import {tints} from './atlas.js';
import {drawAlly} from './party-art.js';

import {source} from './resources.js';
const legacy=typeof Image!=='undefined'?source('eternal/legacy'):null;
export function tile(c,id,x,y,size,angle=0){
  const img=legacy;
  if(!img?.naturalWidth)return;
  const n=4;
  const cuts=[[0,313,627,941,1254],[0,314,623,936,1254]];
  const col=id%n,row=Math.floor(id/n),[u,v]=cuts;
  c.save();c.translate(x,y);c.rotate(angle);
  c.drawImage(img,u[col]+3,v[row]+3,u[col+1]-u[col]-6,v[row+1]-v[row]-6,-size/2,-size/2,size,size);c.restore();
}
let last,guest,scroll,fusion;
export function nightCue(type,p){
  if(type==='harmony'||type==='ancestral'){
    last={...p,type};cue('night');
  }
  if(type==='assist')cue('ally-'+p.ally);
  if(type==='legion'){
    guest={...p,type};cue('guest');
  }
  if(p.reaction>=0||p.scroll>=105){fusion=p;cue('fusion')}
  if(type==='grimoire'){scroll=p;cue('scroll')}
}
const visitor=()=>cueAge('night')<1?null:cueAge('guest')<.82?guest:null;
export function light(c,s,t){
  const {law,w}=realm(s.floor),color=laws[law]?.[2];
  if(still?.matches)t=0;
  if(color){
    c.save();
    c.fillStyle='#100b25';c.globalAlpha=.11+.028*Math.min(5,w);c.fillRect(0,0,640,360);
    c.globalCompositeOperation='screen';
    const fog=c.createLinearGradient(0,0,0,305);
    fog.addColorStop(0,color+'91');fog.addColorStop(.65,color+'12');fog.addColorStop(1,color+'41');
    c.fillStyle=fog;c.globalAlpha=.85;c.fillRect(0,0,640,360);
    for(let i=0;i<18;i++){
      const x=(i*237+6*t)%670,y=310-(i*83+17*t)%317;
      pool(c,x,y,1.4+i%2,1.8+i%2,color,.8);
    }
    c.restore();
  }
  const fade=1-cueAge('night');
  if(fade>0){c.fillStyle='rgba(7,5,22,'+(.42*Math.sin(Math.PI*Math.sqrt(fade)))+')';c.fillRect(0,0,640,360)}
}
// Keep the deployed trio in formation. Original companions have pose
// sheets, recruits use their own assist clocks, even on consecutive casts.
const slots=[[],[131],[81,158],[50,113,176]];
export function drawTeam(c,s,view,t){
  const team=lineup(s),quiet=still?.matches;
  for(const [slot,i] of team.entries()){
    if(i<0)continue;
    const [id,,,,,kind]=allies[i];
    const x=slots[team.length][slot],y=slot===1?302:297;
    const phase=quiet?0:t*3+i*2;
    c.save();
    if(i<3){
      const unit=view.companions.find(a=>a.id===id),anim=unit?.anim;
      const f=anim?.dur&&anim.name!=='idle'?1-anim.t/anim.dur:0;
      const scale=i===1?.63:.68;
      c.translate(x,y);c.scale(scale,scale);
      c.translate(-[12,14,0][i],-300);
      actor(c,id,0,300,t,{act:Math.sin(f*Math.PI),actionPhase:f,alpha:unit?.alpha,
        aimX:(444-x)/scale,step:(365-x)/scale},0,0,Infinity);
      c.restore();continue;
    }
    const u=Math.min(1,cueAge('ally-'+i)/.6);
    const hit=u===1?0:Math.sin(u*Math.PI);
    const color=tints[affinity[i]],support=['护盾','蓄能','治愈'].includes(kind);
    const shift=quiet?0:hit*(support?4:14);
    const py=y-(quiet?0:Math.max(0,Math.sin(phase))*1.4+hit*6);
    pool(c,x,y,24,4,'#080412',.85);
    if(hit)pool(c,x,y-32,48,49,color,hit*.6);
    c.globalAlpha=view.phase==='heroDead'?.65:1;
    drawAlly(c,i,x+shift,py,64);
    if(hit&&!quiet){
      const f=Math.min(1,u*1.75),end=support?265:444;
      const px=x+20+(end-x-20)*f,boltY=y-41-Math.sin(f*Math.PI)*52;
      pool(c,px,boltY,12,12,color,hit);
      streak(c,px,boltY,-30,Math.cos(f*Math.PI)*15,1.6,color,hit);
    }
    c.restore();
  }
}
export function procession(c,s,g,t,back){
  const e=s.eternal,a=s.echo,age=cueAge('night'),v=visitor(),quiet=still?.matches;
  if(quiet)t=0;
  const cur=age<1&&last,p=cur?age:cueAge('guest'),k=cur?last.unit:v?.unit;
  const active=cur||v;
  const color=k?.color||'#ffe5ae';
  const q=quiet?.42:Math.min(1,p/(cur?1:.82));
  const alpha=Math.min(1,q*8,(1-q)*5);
  if(back){
    if(active&&k?.boss||cur&&last.type==='harmony'){
      const i=cur?bonds[last.link][2]:k.i;
      const form=[10,50,200,1000].filter(value=>e.souls[i]>=value).length;
      const x=84+Math.sin(q*Math.PI)*23,y=137-8*Math.sin(q*6);
      pool(c,x,y,95,71,'#110f2c',.8*alpha);
      paint(c,i<4?'kings':'kings2',i%4*4+Math.max(0,form-1),x,y,cur?142:90,cur?142:90,alpha);
    }
    return;
  }
  if(cur){
    c.save();c.globalAlpha=alpha;
    const sword=last.type==='ancestral';
    if(sword){
      const f=Math.min(1,q*3);
      const x=422+(1-f)*85,y=228-142*(1-f)**2;
      for(let i=1;i<=tier(a);i++){
        const d=(i%2?1:-1)*Math.ceil(i/2)*23;
        streak(c,x+d,y-10,40,-128,2,color,.58);
      }
      tile(c,swordSkin(a),x,y,142,-.52);
    }else{
      for(let i=-1;i<=1;i++){
        const f=Math.min(1,q*3),x=150+287*f,y=136+99*f+i*14;
        streak(c,x,y,-88,-28+i*7,2.8,color,.8);
      }
    }
    if(q>.22){
      wave(c,445,287,q-.22,color,130);
      sparks(c,442,245,q-.22,color,20,1.05,5,true);
    }
    c.restore();
  }else if(fusion&&cueAge('fusion')<.62)resonance(c,fusion,cueAge('fusion'));
  else if(cueAge('scroll')<.55&&scroll){
    const dt=quiet?.17:cueAge('scroll'),x=spells[scroll.scroll],tone=x.tone;
    if(x.slot===2)wave(c,212,295,dt,tone,99);
    else if(x.slot===1){
      pool(c,452,240,50,57,tone,.28*(1-dt/.55));
      sparks(c,452,274,dt,tone,12,.75,7,true);
    }else for(let i=0;i<3;i++){
      const d=Math.min(1,dt*4),a=i*21;
      streak(c,257+d*194,244-a*(1-d),-75,13-i*9,2.3,tone,.8*(1-dt/.55));
    }
  }
}
