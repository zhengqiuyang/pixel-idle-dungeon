import {realm,laws,swordSkin,bonds,tier} from './night.js';
import {cueAge,cue} from './cinema.js';
import {paint} from './legion-art.js';
import {pool,sparks,streak,wave,still,stamp} from './vfx.js';
import {resonance} from './realm-art.js';
import {actor} from './eclipse.js';
import {spells,lineup,allies,affinity} from './scrolls.js';
import {tints} from './atlas.js';
import {drawAlly,pose} from './party-art.js';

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
import {cels} from '../assets/orbit/cels.js';
import {rifts,grades,relicGrade,strength} from './empire.js';
let last,guest,scroll,fusion,reinforcements,spellcast,spoils;
function displayRelic(c,e,i,t){
  const img=source('orbit/relics');
  if(!img.naturalWidth)return;
  const rect=cels.relics[i],tone=rifts[i].color;
  const u=still?.matches?1:Math.min(1,t*3.5),y=104+36*(1-u)**3;
  const scale=(42+Math.sin(u*Math.PI)*12)/Math.max(rect[2],rect[3]);
  c.save();c.globalAlpha=Math.min(1,t*8,(2.25-t)*3);
  pool(c,312,y,124,41,'#100a1b',.98);
  pool(c,246,y,43,40,tone,.48);
  if(!still?.matches)sparks(c,246,y,t,tone,15,1.2,i,true);
  c.drawImage(img,...rect,246-rect[2]*scale/2,y-rect[3]*scale/2,rect[2]*scale,rect[3]*scale);
  const n=strength(e,i);
  c.textAlign='left';c.fillStyle='#ffdfa4';c.font='bold 10px Microsoft YaHei';
  c.fillText(grades[relicGrade(n)]+'  ·  铸力 '+n,277,y-3);
  c.fillStyle='#fff2da';c.font='bold 15px SimSun,serif';
  c.fillText(e.names[i]||rifts[i].item,277,y+15,116);
  c.restore();
}
export function nightCue(type,p){
  if(type==='harmony'||type==='ancestral'){
    last={...p,type};cue('night');
  }
  if(type==='conquest'){spoils=p.i;cue('spoils')}
  if(type==='rally'){reinforcements=p;cue('rally')}
  if(type==='inherit'){spellcast=p;cue('inherit')}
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
    const age=cueAge('ally-'+i),frame=quiet?-1:pose(i,age);
    const u=Math.min(1,age/.72);
    const hit=u===1?0:Math.sin(u*Math.PI);
    const color=tints[affinity[i]],support=['护盾','蓄能','治愈'].includes(kind);
    const shift=frame===0?-3:quiet?0:hit*(support?5:17);
    const py=y-(quiet?0:Math.max(0,Math.sin(phase))*1.4+hit*6);
    pool(c,x,y,24,4,'#080412',.85);
    if(hit)pool(c,x,y-32,48,49,color,hit*.6);
    c.globalAlpha=view.phase==='heroDead'?.65:1;
    drawAlly(c,i,x+shift,py,64,frame);
    if(hit&&!quiet&&frame!==0){
      const f=Math.min(1,Math.max(0,(age-.12-(i%4)*.024)*3.7)),end=support?265:444;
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
    const elapsed=cueAge('rally');
    if(reinforcements&&elapsed<1.24){
      const alpha=Math.min(1,elapsed*8,(1.24-elapsed)*4);
      const a=quiet?.43:elapsed;
      c.save();c.globalAlpha=alpha;
      for(const [slot,i] of reinforcements.units.entries()){
        const age=a-slot*.095,x=48+slot*66,y=200-slot*8;
        const f=Math.max(0,Math.min(1,(age-.18)*2.7));
        pool(c,x,y-19,46,48,'#100d1c',.8);
        pool(c,x,y-22,24,36,'#f5b751',.23);
        c.save();c.translate(x,y);c.scale(1,.24);
        c.strokeStyle='#ffe8af';c.lineWidth=1.7;
        for(let ring=0;ring<3;ring++){
          const spin=ring*2.094+age*6;
          c.beginPath();c.arc(0,0,28,spin,spin+1.68);c.stroke();
        }
        c.restore();
        pool(c,x,y,31,5,'#ffc969',.92);
        drawAlly(c,i,x,y,53,pose(i,age));
        if(f>0&&f<1){
          const px=x+(443-x)*f,py=y-27+f*79-30*Math.sin(f*Math.PI);
          streak(c,px,py,-82,-21,2,'#ffc975',.95);
          pool(c,px,py,13,10,'#fff2ad',.83);
        }
      }
      c.restore();
    }
    if(elapsed<1.24)return;
    if(active&&k?.boss||cur&&last.type==='harmony'){
      const i=cur?bonds[last.link][2]:k.i;
      const form=[10,50,200,1000].filter(value=>e.souls[i]>=value).length;
      const x=84+Math.sin(q*Math.PI)*23,y=137-8*Math.sin(q*6);
      pool(c,x,y,95,71,'#110f2c',.8*alpha);
      paint(c,i<4?'kings':'kings2',i%4*4+Math.max(0,form-1),x,y,cur?142:90,cur?142:90,alpha);
    }
    return;
  }
  const ageLoot=cueAge('spoils');
  if(spoils!=null&&ageLoot<2.25)displayRelic(c,s.empire,spoils,ageLoot);
  const life=cueAge('inherit');
  if(spellcast&&life<.68&&!cur){
    const tone=spellcast.unit.color,combo=spellcast.mix>=0;
    const f=quiet?.3:life,k=spellcast.mix>=0?spellcast.mix:spellcast.ids[0];
    c.save();c.globalAlpha=Math.min(1,(.68-life)*4);
    const u=Math.sin(f/.68*Math.PI);
    pool(c,444,242,105,96,tone,u*.34);
    stamp(c,[33,36,10,3,31,27,34,9,28,26,14,38][k],444,243,75+u*72,95+u*49,.93,f*.27);
    if(combo){wave(c,444,294,f/.68,tone,119);sparks(c,451,255,life,tone,21,.95,17,true)}
    c.restore();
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
