// Atlas coordinates use source pixels. Stage coordinates are in 640 × 360 units.
import {motion} from './motion.js';
import {cueAge} from './cinema.js';
import {jobActor,regalia} from './regalia.js';
import {equipmentForm} from './jobs.js';
import {source} from './resources.js';
const sheets={};
function sheet(name){
  const img=sheets[name]??=source('eclipse/'+name);
  return img.naturalWidth?img:null;
}
const accents = ['#55ffed','#86ffa5','#ff7527','#86ddff','#ed8fff','#dcff6d','#abafff','#ffb14b'];
const { sin, cos, PI } = Math;

function light(c,x,y,r,color,a) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);
  g.addColorStop(1,color+'00');
  c.save();
  c.globalCompositeOperation='lighter';
  c.globalAlpha*=a;
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
  c.restore();
}

export function arena(c,t,floor,dx,dy) {
  const zone = Math.floor((floor-1)/5)%7;
  const custom=zone===1||zone>=4;
  const img = sheet(custom?'realms':!zone?'cathedral':'worlds');
  if (!img) return false;
  const cell = [0,0,1,2,1,2,3][zone];
  const hue = accents[zone];
  c.save();
  c.translate(dx,dy);
  c.imageSmoothingEnabled=true;
  if (zone) {
    // The painted bridge is at 77% in the atlas. Place its surface at y=300.
    c.drawImage(img,2+cell%2*836,2+Math.floor(cell/2)*470,832,464,-6,0,652,custom?422:386);
  } else {
    c.drawImage(img,-3,0,646,360);
    for(const x of [29,612])light(c,x,127,46,'#ff9225',.21+.08*sin(t*8+x));
    light(c,363,60,81,hue,.075+.04*sin(t*2));
  }
  const shade=c.createLinearGradient(0,0,0,360);
  for(const [h,a] of [[0,.42],[.25,.02],[.52,.06],[.76,zone ? .43 : .26],[.83,.08],[1,.91]]){
    shade.addColorStop(h,'rgba(2,8,13,'+a+')');
  }
  c.fillStyle=shade;
  c.fillRect(0,0,640,360);
  // Independent wind fields for snow, ash, spores and foreground leaves.
  const snow=zone===3, leaves=zone===0||zone===1;
  for(let i=0;i<(snow?175:74);i++){
    const v=i%7+1, speed=t*(7+v*3);
    const x=((i*213+speed*.55+sin(i+t)*13)%680+680)%680-20;
    const y=((i*157+(snow||leaves?speed:-speed))%345+345)%345;
    c.globalAlpha=.46+.34*sin(i*19+t*1.9);
    if(leaves && i%5===0){
      c.save();c.translate(x,y);c.rotate(t+i);
      c.fillStyle=zone?'#ddf164':'#fd552b';
      c.beginPath();c.ellipse(0,0,1.2+sin(t*4+i),3.4,0,0,2*PI);c.fill();
      c.restore();
    } else {
      c.fillStyle=snow?'#fff':accents[zone];
      c.fillRect(x,y,v*.28,v*.28);
    }
  }
  c.globalAlpha=1;
  if(zone===6 && t%6<.13)light(c,240,50,430,'#bcaaff',.37);
  c.restore();
  return true;
}

// left, top, width, height, ground baseline, rendered width
const figures={
  slime:[0,0,443,436,416,86], bat:[444,0,443,436,389,92],
  goblin:[888,0,442,436,407,115], skeleton:[1331,0,443,436,413,111],
  mushroom:[0,441,443,446,419,95], gargoyle:[444,441,443,446,420,117],
  imp:[888,441,442,446,417,88], ghost:[1331,441,443,446,441,104],
  goblinKing:[0,0,502,503,488,161], boneLord:[506,0,512,503,488,169],
  golem:[1024,0,512,503,488,176], vera:[0,510,498,502,482,100],
  irene:[500,510,517,502,482,104], kai:[1020,510,516,502,482,91],
};
const party = new Set(["irene","vera","kai"]);
const court = new Set(['goblinKing','boneLord','golem','vera','irene','kai']);
const dragon = [[0,0,680,665,640,210],[693,0,664,665,640,190],[1362,0,810,665,640,224]];
const poses = [
  [0,0,508,498,472,147],[512,0,508,498,472,147],[1024,0,512,498,472,148],
  [0,511,466,485,456,135],[470,511,585,485,448,170],[1056,511,480,485,448,139]
];
// New poses are drawn frames, not faded copies of the idle character.
const counterFrames = [
  [0,0,484,450,433,140], [493,0,514,451,431,149], [1012,0,524,450,431,152],
  [0,461,494,530,492,143], [499,459,508,540,467,147], [1012,460,524,540,490,152]
];
// Last field masks adjacent silhouettes where the painter crossed a cell edge.
const windup={
  goblinKing:[0,150,531,338,334,186],
  boneLord:[514,0,510,494,488,180,[514,0,1024,0,1024,494,535,494,535,150,514,150]],
  golem:[1040,0,496,493,483,171],
  vera:[0,488,454,528,503,94], irene:[462,500,552,518,491,112], kai:[1018,600,518,410,387,99],
  slime:[0,0,443,421,404,90], bat:[445,0,438,422,414,92],
  goblin:[890,0,443,418,400,120], skeleton:[1335,0,439,417,402,125],
  mushroom:[0,438,440,449,425,99], gargoyle:[445,438,437,449,425,117],
  imp:[890,438,435,449,425,90], ghost:[1332,421,442,466,451,106]
};
const strike={
  goblinKing:[0,50,540,404,385,211,[0,50,449,50,449,260,540,310,540,454,0,454]],
  boneLord:[450,50,595,400,387,217,[450,50,1045,50,1045,450,548,450,548,310,450,260]],
  golem:[1047,50,489,405,389,180],
  vera:[0,500,543,454,431,128,[0,500,543,500,543,653,513,718,465,746,465,954,0,954]],
  irene:[466,500,583,454,433,133,[540,500,1049,500,1049,656,1003,710,1003,954,466,954,466,751,514,725,540,673]],
  kai:[1002,561,534,390,366,124,[1051,561,1536,561,1536,951,1002,951,1002,710,1051,656]],
  slime:[0,0,402,420,405,88], bat:[401,0,466,420,328,101,[401,0,867,0,867,221,785,221,774,251,750,251,750,420,401,420]],
  goblin:[759,0,574,420,404,148,[870,0,1333,0,1333,218,1269,218,1269,292,1333,292,1333,420,870,420,870,308,759,308,759,251,774,251,785,221,870,221]],
  skeleton:[1270,0,504,420,405,129,[1345,0,1774,0,1774,420,1345,420,1345,296,1270,296,1270,217,1345,217]],
  mushroom:[0,450,425,420,394,100,[0,450,364,450,364,788,425,810,425,870,0,870]],
  gargoyle:[365,442,545,430,398,149,[365,442,883,442,883,631,851,650,851,719,907,802,907,872,427,872,427,810,365,788]],
  imp:[860,445,491,431,392,114,[883,445,1303,445,1303,741,1351,741,1351,876,907,876,907,802,851,719,851,650,883,631]],
  ghost:[1302,450,472,425,397,120,[1302,450,1774,450,1774,875,1350,875,1350,749,1302,749]]
};
const journey=[
  [0,0,497,446,430,155],[504,0,499,446,430,155],[1018,0,500,446,430,149],
  [0,454,445,521,494,123],[452,460,425,530,465,119],[900,500,636,490,422,176]
];
function draw(c,img,frame,x,y,flash) {
  const [u,v,w,h,base,width]=frame;
  const mask=frame[6];
  if(mask){
    c.save();c.beginPath();
    for(let i=0;i<mask.length;i+=2)c.lineTo(x-width/2+(mask[i]-u)*width/w,y+(mask[i+1]-v-base)*width/w);
    c.closePath();c.clip();
  }
  const args=[img,u,v,w,h,x-width/2,y-base*width/w,width,h*width/w];
  const lit=cueAge('signature')<.48||cueAge('unleash')<.84;
  if(lit){
    c.save();c.shadowColor='#060315';c.shadowBlur=13;
    c.drawImage(...args);c.restore();
  }else c.drawImage(...args);
  if(flash>0){
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.28*Math.min(1,flash*2);c.drawImage(...args);c.restore();
  }
  if(mask)c.restore();
}

import {sheet as atlasSheet} from './realm-art.js';
import {rect} from '../assets/atlas/frames.js';
let lastEnemy;
export function sovereign(c,g,x,y,t,leap,flash){
  const img=atlasSheet('crowns');
  if(!img)return false;
  const i=g.land,cell=rect('crowns',i);
  const width=[220,234,233,228,236,229,240,224,221,219,226,232][i];
  const frame=[...cell,[319,310,322][Math.floor(i/4)],width*.82];
  const float=[0,4,6,9,10,11].includes(i);
  x-=leap*66;
  shadow(c,x,y,frame[5]*.34);
  y-=leap*26+(float?8+Math.sin(t*3)*5:0);
  lastEnemy={key:g.enemy,img,frame,x,y};
  c.save();c.imageSmoothingEnabled=true;
  light(c,x,y-76,121,g.enraged?'#ff5431':'#e1b4ff',.24);
  draw(c,img,frame,x,y,flash);
  c.restore();
  return true;
}
export function snapshotEnemy(id){
  if(lastEnemy?.key!==id)return null;
  const {img,frame,x,y}=lastEnemy;
  const tile=document.createElement('canvas');
  tile.width=tile.height=240;
  draw(tile.getContext('2d'),img,frame,120,220,0);
  return {tile,x:x-120,y:y-220};
}
function shadow(c,x,y,r) {
  c.save();c.fillStyle='#01060bbd';
  c.beginPath();c.ellipse(x,y,r,5,0,0,PI*2);c.fill();c.restore();
}
// Hand-fitted cells keep the crowns and wings out of adjacent sprites.
const royals=[
 [0,0,418,391,387,182],[418,0,410,391,387,191],[828,0,426,392,388,192],
 [0,394,432,405,391,212],[432,394,392,398,388,165],[824,394,430,413,396,199],
 [0,806,417,448,433,192],[417,808,400,446,418,116],[818,812,436,442,416,62]
];
export function royal(c,index,x,y,t,leap=0,flash=0,id=''){
  const img=sheet('monarchs');
  if(!img)return false;
  const frame=royals[index].slice();
  frame[5]*=index===8?.74:.84;
  const air=[3,5,6].includes(index);
  const lift=(air?12+Math.sin(t*3)*6:0)+leap*20;
  x-=leap*72;
  shadow(c,x,y,frame[5]*.33);
  if(id)lastEnemy={key:id,img,frame,x,y:y-lift};
  c.save();
  c.imageSmoothingEnabled=true;
  light(c,x,y-64,113,index===7?'#ffc238':['#937dff','#96ff4e','#ff4112','#79ebff','#ff224f','#ffeead','#c059ff'][index]||'#ffae43',.22+leap*.34);
  draw(c,img,frame,x,y-lift,flash);
  c.restore();
  return true;
}
export function actor(c,key,x,y,t,o,fire,progress,parryAge) {
  key=key.split('_')[0].replace(/\d+$/,'');
  const hero=key==='hero';
  if(hero&&o.job&&o.eq){
    const current=motion(c,x,y,t,o,parryAge,regalia,equipmentForm(o.eq).tier,cueAge('down'));
    if(current)return current;
  }
  if(hero&&o.job&&o.job!=='knight'){
    const at=jobActor(c,x,y,t,o,parryAge);
    if(at)return at;
  }
  let img=sheet(hero?'knight':key==='dragon'?'wyrm':court.has(key)?'court':'beasts');
  if(!img || !(hero || figures[key] || key==='dragon'))return null;
  c.save();
  c.imageSmoothingEnabled=true;
  c.globalAlpha=o.alpha??1;
  let frame=figures[key];
  let lift=0;
  const counter = hero && !o.down && parryAge < .4 && o.anim?.name !== 'hurt' && sheet('counter');
  if(counter){
    img=counter;
    const phase=parryAge/.4;
    const index=Math.min(5,Math.floor(phase*6));
    frame=counterFrames[index];
    const dash=sin(PI*phase)**2;
    x+=(366-x)*dash;
    lift=phase<.5?0:26*sin((phase-.5)*2*PI)**2;
    light(c,x,y-54,96,fire?'#ff9130':'#55edff',.32);
  }else if(hero){
    const anim=o.anim;
    const p=anim?.name==='atk' ? 1-anim.t/anim.dur : -1;
    const pose=p<0?(sin(t*4)>0?1:0):p<.19?2:p<.38?3:p<.77?4:5;
    frame=poses[pose];
    const alt=o.down ? (o.kneel?4:5) : anim?.name==='hurt'?2 : o.run?Math.floor(t*9)%2 : o.cast && p<0?3:-1;
    if(alt>=0 && sheet('journey')){
      img=sheet('journey');frame=journey[alt];
      if(alt===2)x-=10;
      if(o.run)lift=Math.abs(sin(t*9*PI))*4;
    }else if(p>=0){
      const dash=Math.sin(PI*Math.min(p,1))**2;
      x+=(352-x)*dash;
      lift=pose===3?17:0;
    }else if(anim?.name==='hurt')x-=9;
    light(c,x,y-54,104,fire?'#ff5926':'#44edee',fire ? .42 : .13);
  }else{
    const act=o.act||0;
    const release=party.has(key)?o.actionPhase>.34:o.leap>.04;
    const ready=party.has(key)?act>0:progress>.64;
    if(key==='dragon'){
      frame=dragon[release||o.breathing?2:ready?1:0];
      lift=o.flight||0;
    }else if(ready||release){
      const next=sheet(court.has(key)?(release?'release':'prepare'):(release?'rush':'coil'));
      if(next){img=next;frame=(release?strike:windup)[key];}
    }
    if(key==='irene'){
      x+=14;lift=42+sin(t*3)*6+act*9;
      light(c,x,y-lift-70,55,'#ffcd69',.16+act*.32);
    }
    if(key==='kai'){
      // Vault above the back line and descend at the point of contact.
      lift=o.step?act*30+sin(PI*act)*123:act*13;
      if(act>.2){
        c.save();c.globalCompositeOperation='lighter';c.globalAlpha=act*.44;
        c.strokeStyle='#9c73fb';c.lineWidth=2;
        for(let i=0;i<4;i++){
          c.beginPath();c.moveTo(x,y-18+i*4);
          c.quadraticCurveTo(x+80,y-18-i*12-lift,x+act*(o.step??190),y-32-lift+i*7);
          c.stroke();
        }
        c.restore();
      }
      x+=act*(o.step??172);
    }
    if(key==='vera'){
      x+=12;
      lift=act*7;
      if(act>0){
        const u=x+24+((o.aimX??464)-24-x)*act, v=y-83-34*sin(PI*act);
        light(c,u,v,18,'#41ffff',.72);
        c.fillStyle='#c4ffff';c.beginPath();c.arc(u,v,3,0,2*PI);c.fill();
      }
      light(c,x+24,y-83,18+act*16,'#2afff2',.45);
    }
    if(key==='bat'||key==='ghost')lift=18+sin(t*4)*5;
    if(key==='imp')lift=6;
    if(!party.has(key)) {
      const leap=o.leap||0;
      x+=(o.size<1?-12:18)-leap*(key==='dragon'?66:103);
      lift+=leap*12;
    }
    if(progress>.64 && !party.has(key)){
      light(c,x+18,y-8,60,'#ff492f',(progress-.64)*.92);
    }
    if(key==='slime')light(c,x,y-28,54,'#98fe29',.2);
    if(key==='dragon'||key==='golem')light(c,x,y-76,110,'#ff480c',.26);

  }
  if(o.size<1){
    // Snapshot and shadow use the same reduced frame as the live enemy.
    frame=frame.slice();frame[5]*=o.size;
  }
  if(!hero && !party.has(key) && !o.minion)lastEnemy={key,img,frame,x,y:y-lift};
  if(!o.airborne)shadow(c,x,300,frame[5]*.31);
  if(hero&&o.eq&&!o.down)regalia(c,'knight',o.eq,equipmentForm(o.eq).tier,x,y-lift,t);
  draw(c,img,frame,x,y-lift,o.flash);
  c.restore();
  return {x,lift,mouth:[x-92,y-lift-59]};
}
