import {actor,snapshotEnemy} from './eclipse.js';
import {cue,cueAge} from './cinema.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI}=Math;
const unit=x=>Math.min(1,Math.max(0,x));
let art,death,report,entrance,until=0;
export function resetStage(){
  art=death=report=entrance=null;
  until=0;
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
export function pausedFrame(){return !reduced.matches && until>performance.now()}
export function camera(c){
  c.save();
  if(reduced.matches)return;
  const end=cueAge('finish'),crit=cueAge('crit');
  const zoom=1+.105*unit(1-end/.42)**2+.046*unit(1-crit/.24)**2+.055*unit(1-cueAge('ascend')/.55);
  if(Math.min(end,crit)<.035 && until<performance.now()-150)until=performance.now()+(end<.035?56:36);
  c.translate(370*(1-zoom),224*(1-zoom));c.scale(zoom,zoom);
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
  for(let i=0;i<225;i++){
    const u=i%15*16,v=Math.floor(i/15)*16;
    const a=unit(age*1.55-.52*(fire?(220-v)/220:sin(i*7)**2));
    if(a>=1)continue;
    c.globalAlpha=1-a;
    const px=x+u+a*(spirit?sin(i+age*6)*21:(u-116)*.56+cos(i)*48);
    const py=y+v+a*(spirit?-132:fire?-82:-80+140*a)+a*38*sin(i);
    c.drawImage(tile,u,v,16,16,px,py,16*(1-a),16*(1-a));
    if(i%4===0&&a>.12)orb(c,px,py,fire?9:5,fire?'#ff6318':spirit?'#48ffe2':'#a0cbff');
  }
  c.restore();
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
  const fin=cueAge('finish')/.38;
  const a=cueAge('art');
  c.save();c.globalCompositeOperation='lighter';
  if(fin<1){
    c.globalAlpha=(1-fin)**2;
    for(let i=0;i<3;i++){
      const d=100-i*55;
      line(c,'#ff8d17',12,231,226+d,603,226-d);
      line(c,'#fff9c8',2,231,226+d,603,226-d);
    }
    orb(c,429,222,105,'#ffc624');
  }
  if(a<1.26&&art){
    const {id,second}=art;
    if(id==='dragon'&&second){
      for(let i=0;i<4;i++){
        const u=unit((a-.32*i+.23)/.24);
        const x=hx+43*sin(i*13)+145*(1-u), y=275*u;
        c.globalAlpha=u===1?unit(1-(a-i*.32)*5):u;
        line(c,'#338fff',12,x,y,x+48,y-92);line(c,'#b4fcff',4,x,y,x+36,y-68);
        orb(c,x,y,u===1?55:24,'#58cbff');
      }
    }else if(id==='dragon'){
      c.globalAlpha=unit(1-a/.67);
      for(let i=0;i<48;i++){
        const q=(a*2.3+i/48)%1;
        orb(c,mx+(hx-mx)*q,my+(245-my)*q+sin(i*7)*q*35,10+q*21,i%3?'#4999ee':'#90faff');
      }
    }else if(id==='seraph'||id==='void'){
      const tone=id==='seraph'?'#ffdf88':'#b063ff';
      c.globalAlpha=unit(1-a*.79);
      for(let j=0;j<9;j++){
        const u=unit((a-j*.055)*1.6),x=hx+85*cos(j*5);
        if(id==='seraph'){
          line(c,tone,7,x+70,0,x+70-70*u,298*u);
          orb(c,x,298*u,17,tone);
        }else orb(c,hx+190*(1-u)*cos(j+u*5),215+125*(1-u)*sin(j+u*5),19,tone);
      }
    }else if(id==='golem'){
      for(let i=0;i<15;i++){
        const q=unit((a-i*.012)/(second?1.09:.45));
        const x=408-i*16,h=(second?84:40)*sin(q*PI)*(.7+.3*cos(i*7+a*24));
        c.globalAlpha=1-q;
        line(c,'#fa481b',6,x,299,x-10,294,x-20,300);
        orb(c,x,299-h,13,'#ff6911');
        line(c,'#ffb62c',3,x,298,x-4,295-h);
      }
    }else if(['boneLord','treant','vampire'].includes(id)&&second){
      c.globalAlpha=unit(1-a/.84);
      for(let i=0;i<23;i++){
        const q=(a*1.85+i/23)%1;
        orb(c,hx+(440-hx)*q,237-54*sin(q*PI)+17*sin(i*3+a*16),11,id==='vampire'?'#f82947':'#36ffd5');
      }
    }else if(!second){
      c.globalAlpha=unit(1-a/.64);
      for(let i=0;i<3;i++)orb(c,344+39*i,291-87*a,42,id==='boneLord'?'#58ffc1':'#ffab38');
    }else{
      c.globalAlpha=unit(1-a/.42);
      for(let i=0;i<16;i++)line(c,'#ff7938',1+i%3,478,224+4*i,hx-28,205+i*6);
    }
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
    if(g.exposed)ribbon(c,125,g.move+(g.attempted?'  ·  反击落空':g.ready?'  ·  立即反击！':'  ·  蓄力中'),'#ffaf76',14);
    else if(cueAge('ascend')<1.2)ribbon(c,125,'Ⅱ   狂暴觉醒   ·   '+g.move,'#ff9266',15);
    else if(art&&cueAge('art')<.78)ribbon(c,125,art.move,'#ffab88',14);
    else if(g.minions)ribbon(c,125,'护卫 × '+g.minions+'  ·  减伤 30%','#b9fcef',12);
  }
  c.restore();
}
