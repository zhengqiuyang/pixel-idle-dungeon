import { rank, squad, stage, jobs, habitats, tones, petRank } from './eternity.js';
import { cueAge } from './cinema.js';
import { pool, sparks, stamp, wave, bell, unit, still, streak, hues } from './vfx.js';

import {source} from './resources.js';
const pages={};
const {sin,cos}=Math;
// Cell bounds reflect the painted baselines. Remove only the exterior black
// matte so dark armour, black cats and the pupils of the pets stay opaque.
const cuts={
  kings:[[0,286,596,898,1254],[0,294,600,900,1254]],
  kings2:[[0,308,621,932,1254],[0,299,615,928,1254]],
  familiars:[[0,249,495,745,991,1254],[0,240,491,748,993,1254]],
  familiars2:[[0,247,497,746,1005,1254],[0,241,484,743,994,1254]],
  regalia:[[0,316,630,938,1254],[0,291,615,900,1254]]
};
function load(key){
  source('eternal/'+key,image=>{
    const canvas=document.createElement('canvas'),w=image.width,h=image.height;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const field=ctx.getImageData(0,0,w,h),d=field.data;
    const len=w*h,queue=new Int32Array(len);
    let end=0;
    function visit(p){
      const i=p*4;
      if(d[i+3]!==255)return;
      const peak=Math.max(d[i],d[i+1],d[i+2]);
      if(peak>=65)return;
      d[i+3]=Math.max(0,(peak-14)*4.9);
      if(peak<30)queue[end++]=p;
    }
    for(let i=0;i<w;i++){visit(i);visit(len-i-1)}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
    for(let k=0;k<end;k++){
      const p=queue[k];
      if(p>=w)visit(p-w);
      if(p<len-w)visit(p+w);
      if(p%w)visit(p-1);
      if(p%w!==w-1)visit(p+1);
    }
    ctx.putImageData(field,0,0);
    const [x,y]=cuts[key],tiles=[],n=x.length-1;
    for(let i=0;i<n*n;i++){
      const a=i%n,b=Math.floor(i/n);
      const tile=document.createElement('canvas');
      tile.width=x[a+1]-x[a]-2;tile.height=y[b+1]-y[b]-2;
      const c=tile.getContext('2d');
      c.drawImage(canvas,-x[a]-1,-y[b]-1);
      if(key==='regalia'&&b===1){
        c.globalCompositeOperation='destination-in';
        const g=c.createLinearGradient(0,0,0,tile.height);
        g.addColorStop(0,'transparent');g.addColorStop(.1,'black');
        g.addColorStop(.6,'black');g.addColorStop(1,'transparent');
        c.fillStyle=g;c.fillRect(0,0,tile.width,tile.height);
      }
      tiles.push(tile);
    }
    pages[key]=tiles;
  });
}
if(typeof Image!=='undefined')Object.keys(cuts).forEach(load);
export function paint(c,key,i,x,y,w,h,alpha=1,angle=0,hue=0){
  const tile=pages[key]?.[i];
  if(!tile||alpha<=0)return;
  c.save();c.translate(x,y);c.rotate(angle);c.imageSmoothingEnabled=true;
  c.globalAlpha*=unit(alpha);
  if(hue)c.filter='hue-rotate('+hue+'deg)';
  c.drawImage(tile,-w/2,-h/2,w,h);
  c.restore();
  return true;
}
function insignia(c,e,job,x,t,anim){
  const level=rank(e),tone=hues[job],swing=anim.name==='atk'?sin(Math.PI*anim.t/anim.dur):0;
  const skin=e.skin>=0?e.skin:job;
  const skinHue=e.skin<0?0:Math.floor(skin/4)*31;
  if(level>=7&&!still?.matches){
    for(let i=0;i<(level===9?58:24);i++){
      const y=(i*187+t*(9+i%37))%312;
      const xx=(i*147+640-y*.29)%640;
      streak(c,xx,y,2,-8-i%5,1,tone,.3+sin(i)*.2);
    }
  }
  if(level>=1)pool(c,x,246,65,73,tone,.26+.08*sin(t*2));
  if(level>=4){
    const width=175+level*8;
    paint(c,'regalia',12+job,x,295,width,38,.76);
    if(level>=5)paint(c,'regalia',12+job,x,192,width*.77,width*.77,.65,t*.36);
  }
  if(level>=6){
    const side=x-33+36*swing;
    paint(c,'regalia',4+job,side,147+4*sin(t*2),178,177,.5+.35*swing,.14*swing);
  }

  if(level>=2||e.skin>=0){
    const blades=level>=8?5:level>=5?3:1;
    for(let i=0;i<blades;i++){
      const a=(i-(blades-1)/2)*.47;
      const px=x-9+94*sin(a)+swing*87,py=208-91*cos(a)+5*sin(t*2+i);
      const size=job===2?45:54;
      paint(c,'regalia',8+skin%4,px,py,size,size,.93,a-.72+1.32*swing,skinHue);
    }
  }
}
function discharge(c,x,y,z,age,boss){
  if(age>.72)return;
  const tint=tones[z],fade=bell(age,.62,.12);
  const vfx=[33,36,34,9,38,32,14,39][z];
  const size=boss?132:57;
  const dx=446-x,dy=242-y;
  if(!still?.matches){
    for(let i=0;i<16;i++){
      const f=1-i/16;
      const px=x+dx*f,py=y+dy*f-sin(f*Math.PI)*41;
      pool(c,px,py,8,5,tint,fade*(1-age)*.64);
    }
  }
  stamp(c,vfx,446,232,size,size,fade*.93,0);
  sparks(c,447,251,age,tint,boss?22:8,.89,z);
  if(boss)wave(c,448,292,age/.72,tint,116);
}
// Anchor the wings to the live hero pose, including the dash, parry and leap.
export function mantle(c,e,id,x,y,t,level){
  const job=jobs.indexOf(id),wing=e.wing>=0?e.wing:job;
  const phase=still?.matches?0:t;
  const span=145+level*9+7*sin(phase*2);
  paint(c,'regalia',wing%4,x-11,y-94+sin(phase*3)*3,span,span*.66,.92,0,e.wing<0?0:Math.floor(wing/4)*47);
}

// Pets stand in the gaps between the deployed adventurers.
const petSlots=[[175,60,116],[203,65,168],[213,41,119],[214,80,144]];
export function drawLegion(c,s,x,clock,anim,back){
  const e=s.eternal,t=still?.matches?0:clock;
  if(!e)return;
  const level=rank(e);
  c.save();
  if(back&&!e.small){
    insignia(c,e,jobs.indexOf(s.job),x,t,anim);
    if(cueAge('ascension')<1.5){
      const a=cueAge('ascension');
      stamp(c,2,x,214,205,205,bell(a,1.5,.4),a);
      sparks(c,x,292,a,'#ffcb60',42,1.2,10,true);
    }
  }
  for(const key of ['souls','pets']){
    const boss=key==='souls';
    if(boss?s.echo.focus:back)continue;
    squad(e,key).forEach((id,i)=>{
      if(e.small&&i>0)return;
      const tier=boss?stage(e.souls[id]):petRank(e.pets[id]);
      const age=cueAge('host-'+key+id);
      const attack=still?.matches?0:sin(Math.PI*unit(age/.64));
      const zone=boss?id:habitats[id],color=tones[zone];
      if(boss){
        const size=(i?46:72)+tier*(i?4:10);
        const xx=[96,39,164][i]+attack*24, yy=[113,160,87][i]+sin(t*2+i)*4-attack*9;
        if(back){
          pool(c,xx,yy,size*.7,size*.7,'#0d051a',.64);
          paint(c,id<4?'kings':'kings2',(id%4)*4+tier-1,xx,yy,size,size,.97,.12*attack);
        }else if(!e.small)discharge(c,xx+26,yy,zone,age,true);
      }else{
        const pos=petSlots[s.party.active.length][i];
        const xx=pos+attack*24,size=(i?25:34)+tier;
        const yy=306-size*.5-Math.abs(sin(t*3+i))*2-attack*16;
        pool(c,pos,305,size*.52,3,'#050510',.74);
        if(e.shiny[id])pool(c,xx,yy,size*.7,size*.68,color,.64);
        paint(c,id<25?'familiars':'familiars2',id%25,xx,yy,size,size,1,-.13*attack,e.shiny[id]?124:0);
        if(!s.echo.focus&&!e.small)discharge(c,xx+14,yy,zone,age,false);
      }
    });
  }
  if(!back&&!s.echo.focus&&level>0&&cueAge('ascension')<1){
    wave(c,x,297,cueAge('ascension'),'#ffe594',159);
  }
  c.restore();
}
