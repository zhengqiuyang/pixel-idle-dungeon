import {source} from './resources.js';
import {rect} from '../assets/atlas/frames.js';
import {pool,stamp,sparks,still} from './vfx.js';
import {lands,tints} from './atlas.js';
const cache={};
export function sheet(key){
  if(!cache[key]&&typeof Image!=='undefined'){
    cache[key]=source('atlas/'+key);
  }
  return cache[key]?.naturalWidth?cache[key]:null;
}
import {rifts} from './empire.js';
const bases=[.765,.765,.765,.766,.815,.818,.814,.816,.811,.816,.815,.812];
export function backdrop(c,sheet,i,x,y,w,h){
  const col=i%2,row=Math.floor((i%4)/2);
  const sw=sheet.naturalWidth/2,sh=sheet.naturalHeight/2;
  c.drawImage(sheet,col*sw+2,row*sh+2,sw-4,sh-4,x,y,w,h);
}
export function scenery(c,g,t,dx,dy){
  const i=g.land;
  if(i==null)return false;
  const fusion=g.rift>=0&&source('orbit/fusion'+Math.floor(g.rift/4));
  const mixed=fusion?.naturalWidth;
  const key='realm'+Math.floor(i/4),img=mixed?fusion:sheet(key);
  if(!img)return false;
  if(still?.matches)t=0;
  const hue=mixed?rifts[g.rift].color:tints[lands[i][3]],base=[377,375,374,373,375,374,371,369,373,374,370,370][i];
  c.save();
  c.imageSmoothingEnabled=true;
  if(mixed){
    backdrop(c,img,g.rift,-22+dx+Math.sin(t*.28)*7,dy-6,684,306/bases[g.rift]);
    c.fillStyle=g.side===2?'#5603312e':'#06526117';c.fillRect(0,0,640,360);
  }else c.drawImage(img,...rect(key,i%4,4),-11+dx+Math.sin(t*.3)*5,-4+dy,662,base);
  c.fillStyle='#100b2640';c.fillRect(0,0,640,360);
  const mist=c.createLinearGradient(0,175,0,312);
  mist.addColorStop(0,'#110c2400');mist.addColorStop(.9,'#110c2466');mist.addColorStop(1,'#08081919');
  c.fillStyle=mist;c.fillRect(0,135,640,225);
  c.globalCompositeOperation='screen';
  pool(c,310+Math.sin(t*.5)*190,275,215,30,hue,.17);
  for(let j=0;j<32;j++){
    const x=(j*147+t*(5+j%12))%658-8,y=(j*217+t*(i===2?37:-14)+360000)%320;
    const r=.6+j%4*.49;
    pool(c,x,y,r*1.5,r*2,hue,.6+.28*Math.cos(j+t*2));
  }
  c.restore();return true;
}
const sigils=[5,27,10,28,3,23,6,31,27,26,4,9];
export function resonance(c,p,t){
  if(t>=.62)return;
  const dt=still?.matches ? .18 : t,r=p.reaction;
  const x=443,y=211,alpha=Math.min(1,(.62-dt)*3.5),z=Math.min(1,dt*5);
  const n=r>=0?sigils[r]:[12,9,0,27,31,14][p.scroll-105];
  const tone=p.unit.color;
  c.save();c.globalAlpha=alpha;
  pool(c,x,y,102,119,tone,.2);
  if([1,7,8].includes(r)){
    stamp(c,n,x,y-48,96,205,1,-.14);
    for(let j=-1;j<=1;j+=2)stamp(c,n,x+43*j,y-15,43,138,.8,j*.28);
  }else if([2,6,10].includes(r)){
    for(let j=0;j<5;j++){
      const a=j*1.257+dt*4;
      stamp(c,n,x+Math.cos(a)*62*z,y+Math.sin(a)*50*z,58,78,1,a+1.57);
    }
  }else stamp(c,n,x,y,80+115*z,80+115*z,.91,dt*.4);
  sparks(c,x,y,dt,tone,18,1.3,9,true);c.restore();
}
