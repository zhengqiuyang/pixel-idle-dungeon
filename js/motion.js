// Pivots measured on a 420-unit proof. Combat and town share the same frame clock.
import { mantle } from './legion-art.js';
import { rank } from './eternity.js';
import {source} from './resources.js';
const images={};
const roster=['knight','reaver','oracle','shade'];
for(const key of [...roster,'citizens','wounds','finisher']){
  images[key]=source('eclipse/'+(roster.includes(key)?'move-':'')+key);
}
const base={
  knight:[97,97,97,97,198,198,195,198,304,304,305,305,410,410,410,410],
  reaver:[98,98,98,98,201,198,201,201,308,308,308,308,413,413,413,413],
  oracle:[98,98,98,98,195,198,195,199,306,306,306,306,413,413,413,413],
  shade:[97,97,97,97,201,197,201,201,306,306,305,305,412,412,412,412]
};
const cuts={
  knight:[0,104,208,315,420],reaver:[0,104,210,315,420],
  shade:[0,105,210,315,420],oracle:[0,106,210,315,420],
  citizens:[0,105,210,315,420],wounds:[0,101,195,293,420]
};
const axes={
  knight:[49,155,260,366,51,153,252,358,53,156,261,371,53,154,261,364],
  reaver:[48,154,257,365,44,145,253,354,45,154,255,371,46,152,252,359],
  oracle:[51,157,262,365,54,156,254,364,47,150,254,355,49,154,253,364],
  shade:[55,155,260,367,47,153,253,363,50,153,251,363,53,153,256,363]
};
const edges={
 reaver:[0,104,208,315,420],oracle:[0,104,208,313,420],
 shade:[0,108,212,315,420],knight:[0,108,208,316,420],
 wounds:[0,102,212,315,420],citizens:[0,105,207,304,420]
};
function frame(c,id,n,x,y,h,face=1,flash=false){
  const img=images[id];
  if(!img?.naturalWidth)return false;
  const row=n>>2,col=n%4;
  if(id==='finisher'){
    const [l,top,r,b,pivot,ground]=[
      [0,0,106,103,54,97],[106,0,205,103,154,87],[205,0,309,103,253,90],[310,0,420,103,357,99],
      [0,105,100,205,47,201],[101,105,200,205,140,201],[203,105,315,199,247,199],[316,105,420,205,353,201],
      [0,210,99,314,43,308],[100,209,199,314,143,306],[199,199,290,314,242,304],[292,208,420,314,338,308],
      [0,319,101,420,48,417],[102,315,199,420,149,402],[200,315,316,420,255,400],[317,315,420,420,363,417]
    ][n];
    c.save();c.translate(x,y);
    const scale=h/87;
    c.scale(scale,scale);
    c.drawImage(img,l*img.width/420,top*img.height/420,(r-l)*img.width/420,(b-top)*img.height/420,l-pivot,top-ground,r-l,b-top);
    c.restore();return true;
  }
  const cut=cuts[id],l=cut[col],r=cut[col+1],u=edges[id][row],b=edges[id][row+1];
  const cx=axes[id]?.[n]??(id==='wounds'?[49,151,244,351][col]:(l+r)/2);
  const cy=base[id]?.[n]??(id==='wounds'?[97,207,311,414][row]:[103,203,301,415][row]);
  const k=img.naturalWidth/420;
  c.save();
  c.translate(x,y);c.scale(h*face/92,h/92);c.imageSmoothingEnabled=true;
  const args=[img,l*k,u*k,(r-l)*k,(b-u)*k,l-cx,u-cy,r-l,b-u];
  c.drawImage(...args);
  if(flash){c.globalCompositeOperation='lighter';c.globalAlpha*=.45;c.drawImage(...args)}
  c.restore();return true;
}
export function citizen(c,role,t,x,y,h,dir){
  frame(c,'citizens',role*4+Math.floor(t*(role?7:3.8))%4,x,y,h,dir);
}
export function walk(c,id,t,x,y,h,dir,moving){
  const n=moving?4+Math.floor(t*10)%4:[0,1,2,3,2,1][Math.floor(t*5)%6];
  return frame(c,id,n,x,y,h,dir);
}
export function motion(c,x,y,t,o,parry,regalia,tier,downTime){
  const id=o.job;
  if(!images[id]?.naturalWidth||!images.wounds.naturalWidth)return null;
  const a=o.anim, p=parry<.4?parry/.4:a?.name==='atk'?1-a.t/a.dur:-1;
  let pose=[0,1,2,3,2,1][Math.floor(t*5.4)%6],lift=0,sheet=id,afterimage=false;
  if(o.down||a?.name==='hurt'){
    sheet='wounds';
    pose=4*roster.indexOf(id)+(o.down?Math.min(3,Math.floor(downTime*6)):a.t>a.dur*.5?0:1);
    x-=o.down?15:9;
  }else if(p>=0){
    // Impact is frame five. Match the actual hit queue, including fast attack caps.
    const contact=parry<.4?.375:({knight:.4,reaver:.45,oracle:.46,shade:.38})[id];
    const q=p<contact?p*.5/contact:.5+(p-contact)*.5/(1-contact);
    pose=8+Math.min(7,Math.floor(q*8));
    const step=Math.sin(Math.PI*q)**2;
    // Dash to weapon reach in world space, independently of sprite scale.
    x+=step*(o.size<1?({knight:376,reaver:379,oracle:x+24,shade:400})[id]-x:
      ({knight:111,reaver:120,oracle:24,shade:157})[id]);
    if(id==='reaver')lift=19*Math.sin(Math.min(1,q*2)*Math.PI);
    if(id==='oracle')lift=21*step;
    if(a?.name==='atk'&&a.ultimate&&parry>=.4&&images.finisher.naturalWidth&&q>=.12&&q<.86){
      const special=q<.26?0:q<.425?1:q<.57?2:3;
      sheet='finisher';
      pose=roster.indexOf(id)*4+special;
      if(id==='knight'||id==='shade')lift=59*Math.sin(Math.PI*Math.min(1,(q-.12)/.5));
      if(id==='oracle')lift=38*step;
    }
    afterimage=id==='shade'&&q>.22&&q<.78;
  }else if(o.run)pose=4+Math.floor(t*11)%4;
  else if(o.cast)pose=10;
  if(id==='oracle'&&!o.down)lift+=8+Math.sin(t*3)*3;
  c.save();c.globalAlpha=o.alpha??1;
  if(o.size){
    c.translate(x,y);c.scale(o.size,o.size);c.translate(-x,-y);
  }
  if(afterimage){
    c.save();c.globalAlpha=.22;
    frame(c,sheet,pose,x-51,y,122);c.globalAlpha=.11;frame(c,sheet,pose,x-98,y,122);c.restore();
  }
  c.fillStyle='#030310a8';c.beginPath();c.ellipse(x,300,42,5,0,0,Math.PI*2);c.fill();
  if(!o.down&&o.eternal&&!o.eternal.small&&rank(o.eternal)>=3)mantle(c,o.eternal,id,x,y-lift,t,rank(o.eternal));
  if(!o.down)regalia(c,id,o.eq,tier,x,y-lift,t);
  const level=Math.max(0,...Object.values(o.eq).map(it=>it?.plus||0));
  if(level&&!o.down){
    const color=level===20?'#ff55d2':level>15?'#ff9823':level>10?'#b571ff':level>5?'#54cfff':'#fff3c1';
    c.shadowColor=color;c.shadowBlur=5+level;
    c.fillStyle=color;
    for(let i=0;i<level;i++){
      const u=(i*.67+t*.57)%1;
      c.fillRect(x+56*Math.sin(i*41+t),y-100*u,2,4);
    }
  }
  frame(c,sheet,pose,x,y-lift,id==='shade'?121:id==='reaver'?133:130,1,o.flash>0);
  c.restore();
  return {x,lift:lift*(o.size??1)};
}
