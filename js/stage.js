import {actor,snapshotEnemy} from './eclipse.js';
import {cue,cueAge} from './cinema.js';
import {stamp,sparks,pool,impact,ease,bell} from './vfx.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI}=Math;
const unit=x=>Math.min(1,Math.max(0,x));
let art,death,report,entrance;
export function resetStage(){
  art=death=report=entrance=null;
}
export function stageEvent(type,p){
  if(type==='bossSpawn'||type==='bossFail')resetStage();
  if(type==='bossSpawn')entrance=p.name;
  if(type==='bossArt'){art=p;cue('art');}
  if(type==='ascend'||type==='down')cue(type);
  if(type==='kill'){
    art=null;
    const id=p.monster.id;
    death={image:snapshotEnemy(id),spirit:/ghost|boneLord|bat/.test(id),fire:/dragon|imp|mushroom/.test(id)};
    cue('fall');
    if(p.monster.isBoss)report={...p,start:performance.now()};
  }
}
export function camera(c){
  c.save();
  if(reduced.matches)return;
  // A short, damped punch on the contact clock. Never skip a rendered frame.
  const power=Math.max(.058*unit(1-cueAge('finish')/.38)**2,
    .042*unit(1-cueAge('signature')/.32)**2,.023*unit(1-cueAge('crit')/.21)**2,
    .046*unit(1-cueAge('ascend')/.55));
  c.translate(-385*power,-222*power);c.scale(1+power,1+power);
}
function line(c,color,width,...points){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.stroke();
}
function orb(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fffbe3');g.addColorStop(.22,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function dissolve(c){
  const age=cueAge('fall')/.68;
  if(age>=1||!death?.image)return;
  const {tile,x,y}=death.image;
  const {spirit,fire}=death;
  c.save();
  c.imageSmoothingEnabled=true;
  c.globalAlpha=bell(age,.49,.035)**1.5;
  c.drawImage(tile,x+(reduced.matches?0:ease(age*2)*13),y-(spirit?34:7)*age);
  c.restore();
  const col=fire?'#ff7626':spirit?'#6bead4':'#cba877';
  pool(c,x+120,y+186,72,42,col,unit(1-age*2.5)*.22);
  sparks(c,x+120,y+170,age*.68,col,20,.94,11,true);
}
export function ritual(c,g,t){
  dissolve(c);
  if(!g.active||!g.boss)return;
  c.save();
  const hue=g.enraged?'#ff4927':'#ffaa46';
  const burst=cueAge('ascend')/.84;
  if(g.enraged&&burst<1){
    c.save();
    c.globalAlpha=.57*(1-burst);
    c.fillStyle='#360010';c.fillRect(0,0,640,360);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<28;i++){
      const r=60+(i%7)*8+95*burst, angle=i*2.4;
      const x=468+cos(angle)*r,y=211+sin(angle)*r;
      line(c,'#ff481d',2,x,y,x+cos(angle)*28,y+sin(angle)*28);
      orb(c,x,y,9,hue);
    }
    c.restore();
  }
  if(g.enraged||g.exposed){
    c.save();c.translate(468,224);c.rotate(t*.43);
    c.globalCompositeOperation='lighter';
    c.globalAlpha=g.exposed?.51:.28;
    for(const radius of [81,85]){
      c.strokeStyle=hue;c.lineWidth=1.3;c.beginPath();c.arc(0,0,radius,0,PI*2);c.stroke();
    }
    for(let i=0;i<12;i++){
      c.rotate(PI/6);
      line(c,hue,1,-15,-79,0,-97,15,-79,0,-51,-15,-79);
      orb(c,0,-84,6,hue);
    }
    c.restore();
  }
  if(g.exposed){
    c.save();c.translate(237,298);c.scale(1,.18);
    c.strokeStyle='#ff6042';c.lineWidth=5;
    c.beginPath();c.arc(0,0,69,0,PI*2*g.progress);c.stroke();
    c.restore();
  }
  for(let i=0;i<g.minions;i++){
    c.save();c.translate(344+i*39,300);c.scale(.56,.56);c.translate(0,-300);
    actor(c,g.enemy==='boneLord'?'skeleton':'goblin',0,300,t,{minion:true},0,g.progress,Infinity);
    c.restore();
  }
  c.restore();
}
export function special(c,hx,[mx,my]=[370,190]){
  const a=cueAge('art');
  if(a>=1.26||!art)return;
  const {id,second}=art,t=reduced.matches?.35:a;
  const alpha=bell(a,1.26,.45);
  c.save();
  c.globalAlpha=alpha;
  if(id==='dragon'&&second){
    for(let i=0;i<4;i++){
      const p=unit((t-.22*i)/.28);
      if(!p)continue;
      const x=hx+59*sin(i*14);
      stamp(c,8,x+109*(1-p),-61+289*p,73,154,bell(t-.22*i,.46,.21),.39);
      if(p===1)impact(c,2,x,278,(t-.22*i-.28)/.39,110);
    }
  }else if(id==='dragon'){
    const f=bell(t,.78,.32);
    const dx=hx-mx,dy=240-my;
    // A directed icy jet widens toward the target.
    for(let i=0;i<6;i++){
      const p=(i*.167+t*2.34)%1;
      stamp(c,11,mx+p*dx,my+p*dy,30+p*78,21+p*72,f*.8,t+i);
      pool(c,mx+p*dx,my+p*dy,26,11+18*p,'#48aaff',f*.39);
    }
    stamp(c,9,hx,279,111,74,f);
  }else if(id==='seraph'||id==='void'){
    for(let i=0;i<6;i++){
      const v=t-i*.092;
      if(v<0)continue;
      const u=unit(v*2.1),x=hx+71*cos(i*5);
      if(id==='seraph')stamp(c,0,x+62*(1-u),-80+307*u,81,146,bell(v,.69,.44),.23);
      else{
        const r=182*(1-u),b=i+u*3;
        stamp(c,13,hx+r*cos(b),210+.68*r*sin(b),106,53,bell(v,.6,.37),b+PI);
      }
    }
  }else if(id==='golem'){
    for(let i=0;i<9;i++){
      const q=unit((t-i*.056)/(second?.79:.46));
      const h=sin(q*PI)*(second?100:61);
      if(h>1)stamp(c,6,409-i*32,300-h/2,68,h,.95);
    }
  }else if(['boneLord','treant','vampire'].includes(id)&&second){
    for(let i=0;i<9;i++){
      const q=(t*1.85+i/9)%1;
      stamp(c,id==='vampire'?29:30,hx+(440-hx)*q,237-54*sin(q*PI)+17*sin(i*3+t*16),33,48,bell(t,.84,.23),1.37);
    }
  }else if(!second){
    for(let i=0;i<3;i++)stamp(c,id==='boneLord'?30:29,344+39*i,286-67*t,57,102,bell(t,.73,.17));
  }else{
    for(let i=0;i<3;i++)stamp(c,17,421-ease(t*3)*174,223+i*16,-151,152,bell(t,.45,.12),i*.23);
  }
  c.restore();
}
function ribbon(c,y,text,color,size){
  c.save();c.translate(320,y);
  const w=Math.max(92,text.length*size*.53+21);
  const grad=c.createLinearGradient(-w,0,w,0);
  for(const [pos,a] of [[0,'00'],[.2,'ef'],[.8,'ef'],[1,'00']])grad.addColorStop(pos,'#090810'+a);
  c.fillStyle=grad;c.fillRect(-w,-13,w*2,26);
  for(const d of [-1,1])line(c,color,.8,-w*.67,d*13,w*.67,d*13);
  c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=color;c.fillText(text,0,0,w*1.74);
  c.restore();
}
export function stageHUD(c,g){
  c.save();
  if(g.chain>1){
    c.textAlign='center';c.lineWidth=4;c.strokeStyle='#0b0710';
    c.fillStyle=g.chain%10>=7?'#ff9943':'#fff2b6';
    c.font='italic 900 21px Arial';
    const n=g.chain+' ×';
    c.strokeText(n,53,169);c.fillText(n,53,169);
    c.font='bold 10px sans-serif';c.strokeText('连 击',53,183);c.fillText('连 击',53,183);
    c.fillStyle='#130f1d';c.fillRect(23,188,60,3);
    c.fillStyle='#ffc867';c.fillRect(23,188,g.chainTime*25,3);
  }
  const intro=cueAge("boss");
  if(entrance&&intro<1.32&&!report){
    c.save();
    c.translate(0,14);
    c.globalAlpha=Math.min(unit(intro*6),unit((1.32-intro)*3));
    const glow=c.createLinearGradient(160,0,480,0);
    for(const [stop,col] of [[0,'#15081500'],[.26,'#120912e6'],[.74,'#120912e6'],[1,'#15081500']])glow.addColorStop(stop,col);
    c.fillStyle=glow;c.fillRect(160,101,320,47);
    const reach=64+unit(intro*1.6)*48;
    for(const sign of [-1,1]){
      line(c,'#efa653',1,320+sign*26,110,320+sign*reach,110);
      line(c,'#efa653',1,320+sign*reach,110,320+sign*(reach-5),115,320+sign*(reach-10),110);
      orb(c,320+sign*reach,110,5,'#ffa434');
    }
    c.textAlign='center';c.fillStyle='#ffbb68';c.font='bold 10px Georgia';c.fillText('B O S S',320,113);
    c.fillStyle='#ffe6ae';c.font='bold 21px "Microsoft YaHei",sans-serif';
    c.fillText(entrance,320,137);
    c.restore();
  }
  if(report&&performance.now()-report.start<2600){
    ribbon(c,94,report.monster.name+' 已击破  ·  '+report.seconds.toFixed(1)+'s  ·  '+report.peak+' 连击  ·  打断 '+report.breaks+' 次  ·  +'+report.gold+' 金币  ·  +'+report.monster.xp+' 经验','#ffdf88',12);
  }else if(g.active&&g.boss){
    if(g.exposed)ribbon(c,85,g.move+(g.attempted?'  ·  反击落空':g.ready?'  ·  立即反击！':'  ·  蓄力中'),'#ffaf76',14);
    else if(cueAge('ascend')<1.2)ribbon(c,85,'Ⅱ   狂暴觉醒   ·   '+g.move,'#ff9266',15);
    else if(art&&cueAge('art')<.78)ribbon(c,85,art.move,'#ffab88',14);
    else if(g.minions)ribbon(c,85,'护卫 × '+g.minions+'  ·  减伤 30%','#b9fcef',12);
  }
  c.restore();
}
