import {actor,royal} from './eclipse.js';
import {forms,encounters} from './chapters.js';
import {stamp,impact,sparks,hues} from './vfx.js';

import {source} from './resources.js';
const cuts=source('eclipse/awaken');
const {sin,cos,PI}=Math,unit=x=>Math.max(0,Math.min(1,x));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const spirits=source('eclipse/ascended');
// Coordinates at half resolution, including a separate pivot for each pose.
const poses={
  knight:[[0,0,192,140,84,134],[194,0,377,140,291,134],[381,0,627,140,488,134]],
  reaver:[[0,142,190,300,83,295],[192,142,374,300,287,294],[378,142,627,300,479,294]],
  oracle:[[0,302,193,457,88,450],[193,302,373,457,283,449],[377,302,627,457,477,449]],
  shade:[[0,459,188,627,84,607],[194,459,369,627,275,607],[372,459,627,627,472,607]]
};
export function transformed(c,g,t,x,anim,flash,size=1){
  if(!g.awake||!spirits.naturalWidth)return false;
  const p=anim.name==='atk'?1-anim.t/anim.dur:0;
  const job=g.spiritJob,frame=p>0?(p<.35?1:2):0;
  const [l,top,r,b,ax,ay]=poses[job][frame];
  const y=job==='oracle'?286+sin(t*4)*5:300;
  c.save();
  c.translate(x,300);c.scale(size,size);c.translate(-x,-300);
  c.fillStyle='#09071699';c.beginPath();c.ellipse(x,300,52,6,0,0,2*PI);c.fill();
  c.translate(x+(anim.name==='hurt'?-9:0)+sin(p*PI)*(job==='shade'?128:84)/size,y);
  c.scale(.98,.98);
  c.imageSmoothingEnabled=true;
  c.shadowColor=forms[job][3];c.shadowBlur=flash>0?24:8;
  const args=[spirits,l*2,top*2,(r-l)*2,(b-top)*2,l-ax,top-ay,r-l,b-top];
  c.drawImage(...args);
  if(flash>0){c.globalCompositeOperation='lighter';c.globalAlpha=.5;c.drawImage(...args)}
  c.restore();return true;
}
const fx=[];
export function resetBattle(){fx.length=0}
export function battleEvent(type,p){
  if(!['splash','volley','escaped','plunder'].includes(type))return;
  const now=performance.now()/1000;
  if(type==='splash'){
    const prev=fx.find(e=>e.type===type&&e.x===p.x&&e.y===p.y&&e.full===p.full&&now-e.start<.21);
    if(prev){
      prev.dmg+=p.dmg;prev.dead||=p.dead;prev.chain||=p.chain;
      if(p.dead)prev.start=now;
      return;
    }
  }
  if(fx.length>=40)fx.shift();
  fx.push({type,...p,start:now+(p.delay||0)});
}
function line(c,color,w,...points){
  c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function spark(c,x,y,r,color){
  const f=c.createRadialGradient(x,y,0,x,y,r);
  f.addColorStop(0,'#ffffff');f.addColorStop(.22,color);f.addColorStop(1,color+'00');
  c.fillStyle=f;c.fillRect(x-r,y-r,r*2,r*2);
}
function word(c,x,y,label,color,size=14){
  c.textAlign='center';c.font='bold '+size+'px SimSun,serif';
  c.lineWidth=3;c.strokeStyle='#10091c';c.strokeText(label,x,y);
  c.fillStyle=color;c.fillText(label,x,y);
}
export function army(c,g,t,advance,clean=false){
  if(g.eventId==='cache')royal(c,8,331,297,t);
  for(const unit of g.ranks){
    c.save();
    const fly=unit.y<240;
    const rush=!reduce.matches&&unit.timer>2.64&&unit.timer<=2.9?sin((2.9-unit.timer)*PI/.26):0;
    const x=unit.x+advance+unit.flash*25,y=unit.y+(fly&&!reduce.matches?4*sin(t*5+unit.x):0);
    c.translate(x,y);
    const size=fly?.56:.62;
    c.scale(size,size);
    c.translate(-18,-300);
    actor(c,unit.data.id,0,300,t,{minion:true,airborne:fly,leap:rush*.5,flash:unit.flash>.13?1:0},0,1-unit.timer/2.9,Infinity);
    c.restore();
    if(clean)continue;
    c.fillStyle='#130d18';c.fillRect(x-21,y+1,42,5);
    c.fillStyle=unit.data.isElite?'#ffd66d':'#ef5658';
    c.fillRect(x-20,y+2,40*unit.hp/unit.data.hp,3);
  }
}
export function aura(c,g,t,x,size=1){
  if(!g.awake)return;
  c.save();c.translate(x,300);c.scale(size,size);c.translate(-x,-300);
  const job=g.spiritJob,phase=reduce.matches?0:t;
  const pulse=.71+.1*sin(phase*3);
  if(job==='knight')stamp(c,1,x-17,205,288,180,pulse);
  if(job==='reaver')stamp(c,5,x-24,215,177,195,pulse);
  if(job==='oracle')stamp(c,10,x,199,161,161,pulse,phase*.29);
  if(job==='shade')stamp(c,14,x-16,219,183,183,pulse,-phase*.42);
  c.restore();
}
function cutIn(c,g){
  const job=g.spiritJob,[name,art,,color]=forms[job],i=Object.keys(forms).indexOf(job);
  const u=reduce.matches?.5:1-g.casting/.86;
  const size=unit(Math.min(u*7,(1-u)*8));
  c.save();
  c.fillStyle='#07020cca';c.fillRect(0,0,640,360);
  c.translate(320,178);
  c.save();c.scale(1,size);
  c.beginPath();c.moveTo(-326,-74);c.lineTo(326,-139);c.lineTo(326,75);c.lineTo(-326,139);c.closePath();c.clip();
  if(cuts.naturalWidth)c.drawImage(cuts,(i%2)*836+2,Math.floor(i/2)*470+2,832,465,-361+u*32,-185,690,386);
  const fade=c.createLinearGradient(0,0,300,0);fade.addColorStop(0,'#09051100');fade.addColorStop(1,'#090511ed');
  c.fillStyle=fade;c.fillRect(0,-155,320,310);
  for(let j=0;j<32;j++){
    const x=(j*91+1150*u)%850-540,y=sin(j*71)*142;
    line(c,color+'99',j%3+.3,x,y,x+160,y-16);
  }
  c.restore();
  for(const s of [-1,1])line(c,color,2,-325,106*s*size+32,325,106*s*size-32);
  c.globalAlpha=size;
  c.shadowColor=color;c.shadowBlur=15;
  word(c,173,-31,'◆  '+name+'  ◆',color,17);
  word(c,175,24,art,'#fff9dd',44);
  c.restore();
}
export function finale(c,g,t,clean=false){
  c.save();
  if(g.eventId&&!g.casting){
    const [name,hint]=encounters[g.eventId];
    c.fillStyle='#0c0715d9';c.fillRect(179,65,282,40);
    word(c,320,81,name+(g.thief?'  '+g.thief.toFixed(1)+'s':''),'#ffda74',15);
    word(c,320,98,hint,'#fff1d4',12);
  }
  const now=performance.now()/1000;
  for(let i=fx.length-1;i>=0;i--){
    const e=fx[i],a=(now-e.start)/(e.type==='splash'?.65:e.type==='volley'?.32:1.1);
    if(a>=1){fx.splice(i,1);continue}
    if(a<0)continue;
    const {x,y}=e;
    c.save();c.globalAlpha=unit((1-a)*3);
    if(e.type==='splash'){
      if(a<.38&&e.chain)stamp(c,27,(451+x)/2,y-58,94,84,.57,x>451?.87:-.82);
      impact(c,e.chain?3:0,x,y-36,a/.43,57,.73);
      if(e.dead)sparks(c,x,y-35,a*.65,hues[0],11,.65,x,true);
      // Equal area hits are counted by the primary label. Unequal splash
      // still gets one local number per target.
      if(e.full||clean){c.restore();continue}
      const px=x+(x<450?-27:18),py=y-39-(reduce.matches?0:a*38);
      c.globalAlpha*=.9;
      c.translate(px,py);c.scale(Math.min(1,6/String(e.dmg).length),1);
      word(c,0,0,String(e.dmg),'#fff5de',12);
    }else if(e.type==='volley')spark(c,x+(239-x)*a,y-40+(250-y)*a-48*sin(PI*a),12,'#ff5733');
    else word(c,320,100,e.type==='escaped'?'哥布林逃走了':'截获宝袋 · 装备 × 3','#ffd677',19);
    c.restore();
  }
  if(g.casting)cutIn(c,g);
  c.restore();
}
