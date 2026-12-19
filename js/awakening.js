import {actor,royal} from './eclipse.js';
import {forms,encounters} from './chapters.js';

const cuts=new Image();
cuts.src=new URL('../assets/eclipse/awaken.webp',import.meta.url);
const {sin,cos,PI}=Math,unit=x=>Math.max(0,Math.min(1,x));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const spirits=new Image();
spirits.src=new URL('../assets/eclipse/ascended.webp',import.meta.url);
// Coordinates at half resolution, including a separate pivot for each pose.
const poses={
  knight:[[0,0,192,140,84,134],[194,0,377,140,291,134],[381,0,627,140,488,134]],
  reaver:[[0,142,190,300,83,295],[192,142,374,300,287,294],[378,142,627,300,479,294]],
  oracle:[[0,302,193,457,88,450],[193,302,373,457,283,449],[377,302,627,457,477,449]],
  shade:[[0,459,188,627,84,607],[194,459,369,627,275,607],[372,459,627,627,472,607]]
};
export function transformed(c,g,t,x,anim,flash){
  if(!g.awake||!spirits.naturalWidth)return false;
  const p=anim.name==='atk'?1-anim.t/anim.dur:0;
  const job=g.spiritJob,frame=p>0?(p<.35?1:2):0;
  const [l,top,r,b,ax,ay]=poses[job][frame];
  const y=job==='oracle'?286+sin(t*4)*5:300;
  c.save();
  c.fillStyle='#09071699';c.beginPath();c.ellipse(x,300,52,6,0,0,2*PI);c.fill();
  c.translate(x+(anim.name==='hurt'?-9:0)+sin(p*PI)*(job==='shade'?128:54),y);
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
  if(!['splash','volley','unleash','escaped','plunder'].includes(type))return;
  if(fx.length>=40)fx.shift();
  fx.push({type,...p,start:performance.now()/1000});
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
export function army(c,g,t,advance){
  if(g.eventId==='cache')royal(c,8,331,297,t);
  for(const unit of g.ranks){
    c.save();
    const fly=unit.y<240;
    const rush=unit.timer>2.64?sin((2.9-unit.timer)*PI/.26):0;
    const x=unit.x+advance+unit.flash*36,y=unit.y+(fly?4*sin(t*5+unit.x):0);
    c.translate(x,y);
    c.scale(fly?.59:.76,fly?.59:.76);
    c.translate(-18,-300);
    actor(c,unit.data.id,0,300,t,{minion:true,leap:rush*.5,flash:unit.flash>.13?1:0},0,1-unit.timer/2.9,Infinity);
    c.restore();
    c.fillStyle='#130d18';c.fillRect(x-21,y+1,42,5);
    c.fillStyle=unit.data.isElite?'#ffd66d':'#ef5658';
    c.fillRect(x-20,y+2,40*unit.hp/unit.data.hp,3);
  }
}
export function aura(c,g,t,x){
  if(!g.awake)return;
  const job=g.spiritJob,color=forms[job][3];
  c.save();c.globalCompositeOperation='lighter';
  c.globalAlpha=.22;spark(c,x,222,114,color);
  c.translate(x,225);
  if(job!=='knight'){
    const phase=reduce.matches?0:t;
    for(let i=0;i<22;i++){
      const f=(phase*.74+i*.63)%1,px=sin(i*71+phase)*78;
      c.globalAlpha=sin(f*PI)*.8;
      if(job==='oracle')spark(c,px,cos(i*4+phase)*36-76,6,color);
      else line(c,color,2,px,68-144*f,px+(job==='shade'?24:-5),48-144*f);
    }
    c.restore();return;
  }
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    for(let i=0;i<3;i++){
      const bend=reduce.matches?0:9*sin(t*5+i);
      c.save();c.rotate((i-1)*.44);
      const span=job==='knight'?129:job==='reaver'?97:80;
      for(let j=0;j<9;j++){
        const u=j/9;
        c.beginPath();c.moveTo(6,0);
        c.quadraticCurveTo(42,-54+42*u,span-j*6,-75+64*u+bend);
        c.quadraticCurveTo(66,-13+42*u,6,0);
        c.fillStyle=j%3?color:'#fff6cf';c.fill();
      }
      c.restore();
    }
    c.restore();
  }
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
function eruption(c,job,a){
  const color=forms[job][3];
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=unit((1-a)*2);
  if(reduce.matches){spark(c,440,215,70,color);c.restore();return}
  for(let i=0;i<13;i++){
    const u=unit((a-.018*i)*2.6);
    const x=303+(i*97)%304,y=218+68*cos(9*i);
    const h=sin(PI*u);
    c.save();c.globalAlpha*=h;
    if(job==='knight'){
      const bottom=300*u;
      line(c,color,10,x,0,x,bottom);line(c,'white',3,x,0,x,bottom);
      line(c,color,6,x-18,bottom-77,x+18,bottom-77);
    }else if(job==='oracle'){
      const px=x+(1-u)*170,py=y*u;
      line(c,color,9,px,py,px+45,py-71);
      spark(c,px,py,36,color);
    }else if(job==='reaver'){
      const py=300-h*(90+i*13);
      line(c,color,15,x,300,x-15,py+50,x+5,py);
      line(c,'#fff9a4',4,x,300,x-15,py+50,x+5,py);
    }else{
      const d=i%2?1:-1;
      line(c,color,9,x-157,y+77*d,x+137,y-75*d);
      line(c,'white',2,x-157,y+77*d,x+137,y-75*d);
      spark(c,x-157+294*u,y+(77-152*u)*d,25,color);
    }
    c.restore();
    if(u===1)spark(c,x,y,30*(1-a)+3,color);
  }
  c.restore();
}
export function finale(c,g,t){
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
    const {x,y}=e;
    c.save();c.globalAlpha=unit((1-a)*3);
    if(e.type==='splash'){
      if(a<.38&&e.chain)line(c,'#86edff',2,460,208,x-23,y-62,x+9,y-49,x,y-37);
      if(a<.36)spark(c,x,y-36,18,'#ffb632');
      if(e.dead)for(let j=0;j<15;j++){
        c.fillStyle=j%2?'#ffe07d':'#ff623d';
        c.fillRect(x+sin(j*7)*62*a,y-20-131*a+122*a*a+cos(j*4)*44*a,3,3);
      }
      word(c,x,y-53-a*49,String(e.dmg),e.full?'#ffcf56':'#fff5de',e.full?20:15);
    }else if(e.type==='volley')spark(c,x+(239-x)*a,y-40+(250-y)*a-48*sin(PI*a),12,'#ff5733');
    else if(e.type==='unleash')eruption(c,e.job,a);
    else word(c,320,100,e.type==='escaped'?'哥布林逃走了':'截获宝袋 · 装备 × 3','#ffd677',19);
    c.restore();
  }
  if(g.casting)cutIn(c,g);
  c.restore();
}
