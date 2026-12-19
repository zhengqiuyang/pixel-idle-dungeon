import {bounds} from './grimoire.js';
import {sets,counts,symbol} from './builds.js';
import {procColors} from './impact.js';
import {sfx} from './audio.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tau=2*Math.PI, clamp=x=>Math.min(1,Math.max(0,x));
const clock=()=>performance.now()/1000;
function sheet(name){
  const img=new Image();
  img.src=new URL('../assets/eclipse/'+name+'.webp',import.meta.url);
  return img;
}
const atlas=sheet('treasure'),knight=sheet('knight'),beasts=sheet('beasts');
function emblem(c,id,x,y,size){
  if(!atlas.naturalWidth)return;
  const [l,t,r,b]=bounds[id],w=r-l,h=b-t,k=size/Math.max(w,h);
  c.drawImage(atlas,l,t,w,h,x-w*k/2,y-h*k/2,w*k,h*k);
}
function glow(c,color,x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function ring(c,x,y,r,h=r){
  c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.stroke();
}
function shard(c,x,y,w,h,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(0,-h);c.lineTo(w,0);c.lineTo(0,h*.3);c.lineTo(-w,0);c.fill();c.restore();
}

let drop=null;
const bursts=[],miracles=[],summons=sheet('summons');
export function resetLoot(){drop=null;bursts.length=0;miracles.length=0}
export function showDrop(item,first){
  const tier=item.uniqueId?4:item.rarity;
  sfx[['coin','drop','epic','legend','relic'][tier]]();
  if(drop&&clock()-drop.start<drop.duration&&drop.tier>tier)return;
  drop={item,tier,first,start:clock(),duration:[.56,.74,1.13,1.48,2.06][tier]};
}
export function dropSpeed(phase){
  const slow=phase==='kill'&&!reduced.matches&&drop?.tier===4&&clock()-drop.start<.9;
  return slow ? .25 : 1;
}
export function drawDrop(c){
  if(!drop)return;
  const {item,tier,first,start,duration}=drop,t=clock()-start;
  if(t>=duration){drop=null;return}
  const gold=tier>=3,rare=tier===4;
  const color=['#e0e4ff','#56baff','#cd78ff','#ffd055','#ffa53b'][tier];
  const alpha=clamp(t*14)*clamp((duration-t)*4);
  const a=reduced.matches?.5:t;
  const rise=1-Math.pow(1-clamp(a*3),3);
  const y=278-rise*(gold?89:67)+4*Math.sin(a*5);
  c.save();
  if(rare){c.fillStyle='#100313';c.globalAlpha=alpha*.77;c.fillRect(0,0,640,360)}
  c.translate(432,0);
  c.globalCompositeOperation='lighter';
  c.globalAlpha=alpha*.65;
  const width=(gold?64:35)*rise;
  const beam=c.createLinearGradient(-width,0,width,0);
  for(const [p,v] of [[0,'00'],[.4,'55'],[.5,'ff'],[.6,'55'],[1,'00']])beam.addColorStop(p,color+v);
  if(tier>=2){
    c.fillStyle=beam;c.fillRect(-width,0,width*2,295);
    c.strokeStyle=color;c.lineWidth=2;
    ring(c,0,295,60*rise,8*rise);
    if(gold){
      const f=clamp(a*1.24);
      c.globalAlpha=alpha*(1-f);c.lineWidth=6-5*f;
      ring(c,0,295,254*f,54*f);
      ring(c,0,295,221*f,47*f);
    }
  }
  c.globalAlpha=alpha*.7;
  glow(c,color,0,y,gold?108:50);
  c.fillStyle=color;
  for(let i=0;i<8+tier*8;i++){
    const f=(a*.82+i*.618)%1;
    shard(c,Math.sin(37*i)*(15+f*97),297-f*(65+tier*43),1.4,2+5*f,0);
  }
  if(gold){
    c.save();c.translate(0,y);c.rotate(a*.44);c.scale(rise,rise);
    c.strokeStyle='#ffc35a';c.lineWidth=.8;
    ring(c,0,0,60);ring(c,0,0,64);
    for(let i=0;i<32;i++){
      c.rotate(tau/32);
      c.globalAlpha=alpha*(i%4?.32:.85);
      shard(c,0,-65,2,i%4?7:20,0);
      if(rare){
        c.globalAlpha=alpha*.13;
        shard(c,0,-58,6,80+36*Math.sin(i*13+a*4),0);
      }
    }
    c.restore();
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=alpha;
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.shadowColor='#18030a';c.shadowBlur=10;
  emblem(c,symbol(item),0,y,[24,34,62,85,107][tier]*rise);
  if(tier>=2||item.setId){
    const panel=c.createLinearGradient(-152,0,152,0);
    for(const [k,v] of [[0,'00'],[.23,'fa'],[.77,'fa'],[1,'00']])panel.addColorStop(k,'#120b17'+v);
    c.fillStyle=panel;c.fillRect(-152,251,304,53);
    c.fillStyle=color;
    for(const dy of [251,303]){c.fillRect(-87,dy,174,.75);for(const x of [-89,89])shard(c,x,dy,3,5,Math.PI/2)}
    c.textAlign='center';c.font='bold 12px "Microsoft YaHei",sans-serif';
    c.fillText('◆  '+(rare?'暗 金':(gold?'传 说':tier===2?'史 诗':'稀 有')+(item.setId?' · 套装':''))+(first?'   ·   首次收录':'')+'  ◆',0,269);
    c.font='bold 22px SimSun,serif';c.fillStyle='#fff2cf';c.fillText(item.name,0,293,245);
  }
  c.restore();
}

const colors={dawn:'#ffe280',ember:'#ff512a',winter:'#75dfff',raven:'#c087ff'};
export function retinue(c,s,g,t,x){
  c.save();
  const a=reduced.matches?0:t;
  for(const [id,n] of Object.entries(counts(s.equipped))){
    if(n<2)continue;
    c.strokeStyle=c.fillStyle=colors[id];
    c.globalAlpha=.74;
    ring(c,x,298,60,9);
    for(let i=0;i<8;i++){
      const u=i*tau/8+a;
      shard(c,x+60*Math.cos(u),296+9*Math.sin(u),2,n===4?13:5,0);
    }
    if(n===4){
      c.globalAlpha=.35;glow(c,colors[id],x,212,114);
      c.globalAlpha=.82;emblem(c,sets[id][1],x-54,162+4*Math.sin(a*3),48);
    }
  }
  if(g.shades&&knight.naturalWidth){
    c.globalAlpha=.65;c.shadowBlur=16;c.shadowColor='red';
    c.drawImage(knight,0,0,508,498,x-103+7*Math.sin(a*6),207,95,93);
    c.shadowBlur=0;
  }
  if(g.bones&&beasts.naturalWidth){
    c.globalAlpha=.86;c.scale(-1,1);
    for(let i=0;i<g.bones;i++)c.drawImage(beasts,1331,0,443,436,-x-83-i*22-7*Math.cos(a*4+i),248+3*Math.sin(a*6+i),56,55);
  }
  c.restore();
}
// Divine effects share one atlas, cropped in 420-unit artwork coordinates.
function apparition(c,box,x,y,w){
  if(!summons.naturalWidth)return;
  const [l,t,r,b]=box,h=w*(b-t)/(r-l),k=summons.naturalWidth/420;
  c.drawImage(summons,l*k,t*k,(r-l)*k,(b-t)*k,x-w/2,y-h/2,w,h);
}
function paintMiracles(c,now,x){
  while(miracles.length&&now-miracles[0].start>2)miracles.shift();
  for(const {id,start} of miracles){
    const u=(now-start)/(id==='chronos'?2:1.26);
    if(u>1)continue;
    c.save();
    c.globalAlpha=Math.min(1,u*9,(1-u)*4)*.92;
    const f=reduced.matches?.45:u;
    if(id==='drake'){
      c.translate(112+205*f,103-30*Math.sin(Math.PI*f));
      const attack=f>.19;
      if(attack){
        const dx=348-205*f,dy=134+30*Math.sin(Math.PI*f);
        const fire=c.createLinearGradient(75,0,dx,dy);
        fire.addColorStop(0,'#fffa93');fire.addColorStop(.52,'#ff6311c9');fire.addColorStop(1,'#fc220022');
        c.fillStyle=fire;c.beginPath();c.moveTo(68,-17);c.lineTo(dx+25,dy-38);c.lineTo(dx-29,dy+51);c.fill();
        c.fillStyle='#ffbc2a';
        for(let i=0;i<22;i++){
          const p=(f*3+i*.419)%1;
          shard(c,74+(dx-74)*p+28*p*Math.sin(i),dy*p,3,13,-.77);
        }
        glow(c,'#ff9314',dx,dy,51);
      }
      c.rotate(attack?.5:0);
      apparition(c,attack?[199,27,420,166]:[0,0,198,169],0,0,attack?202:168);
    }else if(id==='worldtree'){
      c.globalAlpha*=.78;
      apparition(c,[0,176,204,415],x-51,169,183);
      c.fillStyle='#cfff8b';
      for(let i=0;i<25;i++)shard(c,x+85*Math.sin(i*45),300-206*((f+i*.618)%1),2,7,0);
    }else if(id==='chronos'){
      c.translate(455,144);c.rotate(-.34*f);
      apparition(c,[205,170,420,407],0,0,142);
      c.strokeStyle='#ffdfa4';ring(c,0,0,82+6*f);
    }else{
      c.translate(446,183);c.rotate(f*1.6);
      for(let i=0;i<4;i++){
        c.rotate(tau/8);c.strokeStyle=['#ffda65','#ff5528','#70faff','#da8dff'][i];
        c.lineWidth=2;ring(c,0,0,118,30+f*52);
      }
    }
    c.restore();
  }
}
export function flourish(type,p){
  if(type==='divine'){
    if(miracles.length>=4)miracles.shift();
    miracles.push({id:p.id,start:clock()});
    if(p.id==='drake')sfx.omen();
    if(p.id==='chronos'||p.id==='worldtree')sfx.inlay();
    return;
  }
  const id=type==='shatter'?'ice':type==='barrier'?'wall':p.proc;
  if(!id)return;
  if(id==='phoenix')sfx.awaken();
  if(id==='wall')sfx.shield();
  if(bursts.length>=8)bursts.shift();
  bursts.push({id,start:clock(),offset:Math.random()-.5});
}
export function paintProcs(c,g,x){
  const now=clock();
  while(bursts.length&&now-bursts[0].start>.5)bursts.shift();
  c.save();
  paintMiracles(c,now,x);
  if(g.poison){
    c.fillStyle='#a6ff63';c.font='bold 12px sans-serif';c.fillText('毒 × '+g.poison,480,287);
  }
  if(g.freeze>0){
    c.fillStyle='#83ecff99';
    for(let i=-3;i<=3;i++)shard(c,450+i*16,283,14,56+26*Math.cos(i*4),i*.14);
  }
  if(!reduced.matches)for(const {id,start,offset} of bursts){
    const f=(now-start)*2,color=procColors[id];
    c.save();c.translate(id==='wall'||id==='phoenix'?x:450,225);
    c.globalAlpha=(1-f)*.89;
    c.fillStyle=c.strokeStyle=color;c.lineWidth=3;
    c.shadowColor=color;c.shadowBlur=9;
    if(id==='bolt'||id==='sun'||id==='star'){
      c.rotate(offset*.7+(id==='star'?-.6:0));
      if(id==='bolt'){
        c.beginPath();c.moveTo(0,0);
        for(let j=1;j<15;j++)c.lineTo(20*Math.sin(j*13.6+offset*17),-j*18);
        c.lineWidth=7;c.stroke();c.strokeStyle='white';c.lineWidth=2;c.stroke();
      }else if(id==='star'){
        shard(c,0,0,25,216,0);glow(c,'#fffab5',0,0,53);
      }else{
        shard(c,0,-96,9,144,Math.PI);c.fillRect(-34,-111,68,6);
      }
    }else if(id==='spin'||id==='blade'||id==='echo'){
      c.rotate(offset*2+f);
      for(let j=-1;j<=1;j++)ring(c,0,j*20,63+58*f,id==='spin'?19:3);
    }else if(id==='wall')ring(c,0,0,72+f*15,88);
    else if(id==='phoenix')emblem(c,16,0,-16,186+f*155);
    else if(id==='blood'||id==='bones'){
      c.beginPath();c.moveTo(x-450,0);c.quadraticCurveTo(-90,offset*220,0,0);c.stroke();
    }else for(let i=-4;i<=4;i++){
      shard(c,i*15,59-30*f,7,60+50*Math.sin(i*5+f*2),i*.15);
    }
    c.restore();
  }
  c.restore();
}
