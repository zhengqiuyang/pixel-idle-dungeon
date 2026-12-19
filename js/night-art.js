import {squad} from './eternity.js';
import {realm,laws,swordSkin,bonds,tier} from './night.js';
import {cueAge,cue} from './cinema.js';
import {paint} from './legion-art.js';
import {pool,sparks,streak,wave,still} from './vfx.js';
import {spells} from './scrolls.js';

const tiles={};
if(typeof Image!=='undefined')for(const key of ['legacy','roster','worlds']){
  const img=tiles[key]=new Image();
  img.src=new URL('../assets/eternal/'+key+'.webp',import.meta.url);
}
export function tile(c,key,id,x,y,size,angle=0){
  const img=tiles[key];
  if(!img?.naturalWidth)return;
  const n=key==='legacy'?4:3;
  const cuts=key==='legacy'?[[0,313,627,941,1254],[0,314,623,936,1254]]:[[0,400,819,1254],[0,390,809,1254]];
  const col=id%n,row=Math.floor(id/n),[u,v]=cuts;
  c.save();c.translate(x,y);c.rotate(angle);
  c.drawImage(img,u[col]+3,v[row]+3,u[col+1]-u[col]-6,v[row+1]-v[row]-6,-size/2,-size/2,size,size);c.restore();
}
let last,guest,scroll;
export function nightCue(type,p){
  if(type==='harmony'||type==='ancestral'){
    last={...p,type};cue('night');
  }
  if(type==='assist'||type==='legion'||type==='companionSkill'){
    guest={...p,type};cue('guest');
  }
  if(type==='grimoire'){scroll=p;cue('scroll')}
}
export const visitor=()=>cueAge('night')<1?null:cueAge('guest')<.82?guest:null;
export function light(c,s,t){
  const {law,w}=realm(s.floor),color=laws[law]?.[2];
  if(still?.matches)t=0;
  if(color){
    const bg=tiles.worlds;
    if(bg?.naturalWidth&&s.floor%5===0){
      const i=[0,0,1,3,2][w]??(w%4);
      const sx=bg.width/2,sy=bg.height/2;
      c.save();c.imageSmoothingEnabled=true;
      c.drawImage(bg,sx*(i%2)+4,Math.floor(i/2)*sy+3,sx-8,sy-6,
        -12+Math.sin(t*.25)*6,-2,664,i<2?430:416);
      c.restore();
    }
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
    if(v?.ally!=null){
      c.save();c.globalAlpha=alpha;
      const x=50+54*Math.sin(q*Math.PI);
      pool(c,x,299,44,6,'#100a15',.72);
      tile(c,'roster',v.ally-3,x,236-6*Math.sin(q*Math.PI),130,-.045*Math.sin(q*6));c.restore();
    }
    return;
  }
  if(!cur&&v?.id==null&&v?.ally==null&&s.echo.focus){
    const lead=squad(e,"pets")[0]??-1;
    const pet=k&&!k.boss?k.i:lead;
    if(pet>=0){
      const jump=k&&!k.boss?Math.sin(q*Math.PI):0;
      pool(c,85,299,26,4,'#050510',.68);
      paint(c,pet<25?'familiars':'familiars2',pet%25,85+58*jump,273-29*jump-Math.abs(Math.sin(t*3))*3,56,56,1,-jump*.13,e.shiny[pet]?124:0);
    }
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
      tile(c,'legacy',swordSkin(a),x,y,142,-.52);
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
  }else if(cueAge('scroll')<.55&&scroll){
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
