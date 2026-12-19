import {jobs,equipmentForm,forms} from './jobs.js';
import {streak,stamp} from './vfx.js';
import {cueAge} from './cinema.js';
const {sin,cos,PI}=Math;
const images={};
for(const id of Object.keys(jobs)){
  const img=images[id]=new Image();
  img.src=new URL('../assets/eclipse/'+id+'.webp',import.meta.url);
}
// Bounds and foot anchors measured independently for each drawn pose.
const frames={
  reaver:[
    [[0,0,350,345,140],[362,0,663,345,531],[687,0,1072,345,823],[1092,0,1448,345,1215]],
    [[0,349,349,709,140],[358,349,660,704,531],[682,349,1084,709,823],[1089,349,1448,709,1215]],
    [[0,718,354,1076,140],[355,708,664,1076,536],[666,718,1084,1076,830],[1087,718,1448,1076,1225]]
  ],
  oracle:[
    [[0,0,341,318,174],[359,0,665,318,520],[688,0,1091,318,862],[1100,0,1448,318,1250]],
    [[0,320,341,661,174],[359,320,665,661,520],[676,320,1119,661,862],[1120,320,1448,644,1250]],
    [[0,662,341,1058,174],[348,668,647,1058,520],[648,668,1117,1058,850],[1118,645,1448,1034,1250]]
  ],
  shade:[
    [[0,0,346,332,170],[359,0,660,332,511],[676,0,1152,332,897],[1153,0,1448,284,1290]],
    [[0,350,346,688,170],[359,350,658,688,511],[665,350,1160,688,897],[1141,350,1448,640,1290]],
    [[0,704,350,1072,170],[351,704,651,1072,511],[652,704,1164,1072,897],[1134,692,1448,1023,1290]]
  ]
};
function sprite(c,id,tier,pose,x,y){
  const img=images[id];
  if(!img.naturalWidth)return false;
  const [l,t,r,b,anchor]=id==='knight'?[0,0,508,472,254]:frames[id][tier][pose];
  const k=id==='knight'?.29:id==='reaver'?.4:id==='oracle'?[.46,.425,.38][tier]:[.435,.41,.37][tier];
  c.save();c.translate(x,y);c.scale(k,k);c.translate(-anchor,-b);
  if(id==='shade'&&tier&&pose>=2){
    const mid=tier===1?510:869;
    c.beginPath();
    if(pose===2){c.moveTo(l,t);c.lineTo(1134,t);c.lineTo(1158,mid);c.lineTo(r,mid+32);c.lineTo(1132,mid+64);c.lineTo(1132,b);c.lineTo(l,b)}
    else{c.moveTo(l,t);c.lineTo(r,t);c.lineTo(r,b);c.lineTo(l,b);c.lineTo(l,mid+57);c.lineTo(1194,mid+29);c.lineTo(1162,mid)}
    c.clip();
  }
  c.drawImage(img,l,t,r-l,b-t,l,t,r-l,b-t);
  c.restore();
  return true;
}
function stroke(c,color,w,...points){
  c.beginPath();c.lineWidth=w;c.strokeStyle=color;
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.stroke();
}
function gem(c,x,y,size,color){
  c.fillStyle=color;c.beginPath();c.moveTo(x,y-size);c.lineTo(x+size*.45,y);c.lineTo(x,y+size);c.lineTo(x-size*.45,y);c.fill();
  stroke(c,'#fffbdc',.8,x,y-size*.8,x,y+size*.45);
}
function circle(c,x,y,r,color){
  c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.arc(x,y,r,0,PI*2);c.stroke();
}
const hues=['#ded9c3','#63dfff','#c681ff','#ffc451'];
const tone=item=>item?.uniqueId?'#ff632b':hues[item?.rarity]||'#f6e1c5';
export function regalia(c,id,eq,tier,x,y,t){
  c.save();c.translate(x,y);
  const color=jobs[id].color;
  if(eq.armor||tier){
    const col=tier===2?'#ffbd56':tier?'#bcefff':tone(eq.armor);
    c.save();c.translate(-19,-73);c.rotate(.09*sin(t*3));
    if(id==='oracle'){
      for(let i=0;i<3+tier*2;i++){
        const a=(i-1-tier)*.45;
        c.save();c.translate(-cos(a)*62,-sin(a)*65+sin(i+t*3)*3);c.rotate(a+PI/2);
        const size=9+4*cos(a*2);
        c.shadowBlur=7;c.shadowColor=color;
        gem(c,0,0,size,'#45c8ffa8');
        stroke(c,'#bdffff',1,0,-size,-.45*size,0,0,size);
        c.restore();
      }
    }else if(id==='reaver'){
      for(let i=0;i<5+tier*3;i++){
        const p=(t*.6+i*.36)%1;
        c.globalAlpha=sin(p*PI);
        const x=-37+sin(t*3+i*4)*12;
        streak(c,x,61-p*121,5,-23,2,'#ff9a45',1);
      }
    }else if(tier===2&&t>0){
      // The summoned wings replace the equipped ones for this swing.
      if(cueAge('signature')>.46)stamp(c,id==='shade'?15:1,8,-4,176,119,.82);
    }else{
    const n=tier===2?8:tier?5:3;
    for(let i=0;i<n;i++){
      c.rotate(-.17);
      const len=id==='shade'?46+sin(i*2)*14:38+7*n-i*4;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-len*.58,-8,-len,-61);c.quadraticCurveTo(-len*.73,-9,-7,9);
      c.fillStyle=i%2?'#142137':color+'66';c.fill();c.strokeStyle=col;c.lineWidth=1.1;c.stroke();
    }
    }
    c.restore();
  }
  if(eq.head||tier===2){
    const col=eq.head?tone(eq.head):'#ffd064';
    c.save();c.translate(0,-99);c.rotate(t*.54);
    if(id==='knight'||id==='oracle')circle(c,0,0,38,col);
    if(id==='knight')circle(c,0,0,35,col+'80');
    for(let i=0;i<12;i++){
      c.rotate(PI/6);
      if(id==='shade'&&i%3)continue;
      gem(c,0,38,i%3?3:9,id==='reaver'?'#ff7029':col);
    }
    c.restore();
  }
  if(eq.trinket)for(let i=0;i<=eq.trinket.rarity;i++){
    const a=i*PI*2/(1+eq.trinket.rarity)+t*1.8;
    gem(c,64*cos(a),-55+22*sin(a),7,tone(eq.trinket));
  }
  if(eq.weapon){
    const n=eq.weapon.rarity+1;
    for(let i=0;i<n;i++){
      const h=7+2*sin(i+t*4);
      gem(c,-52+i*9,-30-i*3,h,tone(eq.weapon));
    }
  }
  c.restore();
}
export function paintPortrait(canvas,id,tier){
  const img=images[id];
  canvas.dataset.tier=tier;
  if(!img.complete){
    img.addEventListener('load',()=>paintPortrait(canvas,id,Number(canvas.dataset.tier)),{once:true});return;
  }
  const c=canvas.getContext('2d');
  c.clearRect(0,0,300,196);
  c.save();c.translate(150,186);c.scale(1.19,1.19);
  regalia(c,id,{},tier,0,0,0);
  sprite(c,id,tier,0,0,0);
  c.restore();
}
export function jobActor(c,x,y,t,o,parry){
  const id=o.job;
  if(!images[id]?.naturalWidth)return null;
  const {tier}=equipmentForm(o.eq);
  const p=parry<.4?parry/.4:o.anim?.name==='atk'?1-o.anim.t/o.anim.dur:-1;
  let pose=0,lift=0;
  if(o.down)pose=id==='reaver'?3:1;
  else if(o.anim?.name==='hurt'){x-=10;pose=id==='oracle'?0:1}
  else if(p>=0){
    const dash=sin(PI*p)**2;
    if(id==='reaver'){
      pose=p<.39?1:p<.65?2:3;x+=dash*105;lift=p<.4?21*sin(p*PI/.4):0;
    }else if(id==='oracle'){
      pose=p<.38?1:p<.72?2:3;lift=27*dash;
    }else{
      pose=p<.26?1:p<.69?2:3;x+=dash*151;lift=pose===3?34*sin((p-.69)*PI/.31):0;
    }
  }else if(o.cast||o.run){pose=id==='reaver'?1:3;lift=o.run?7*Math.abs(sin(t*10)):12}
  if(id==='oracle')lift+=8+sin(t*3)*4;
  c.save();c.imageSmoothingEnabled=true;c.globalAlpha=o.alpha??1;
  c.fillStyle='#01060bbd';c.beginPath();c.ellipse(x,300,43,5,0,0,PI*2);c.fill();
  c.translate(x,y-lift);
  if(o.down&&!o.kneel){c.translate(-53,0);c.rotate(PI/2)}
  else if(o.anim?.name==='hurt')c.rotate(-.14);
  if(!o.down)regalia(c,id,o.eq,tier,0,0,t);
  sprite(c,id,tier,pose,0,0);
  if(o.flash>0){
    c.globalCompositeOperation='lighter';c.globalAlpha*=.45;
    sprite(c,id,tier,pose,0,0);
  }
  c.restore();
  return {x,lift};
}

export function drawCharge(c,s,g){
  const job=jobs[s.job];
  c.save();c.translate(24,319);
  c.font='bold 11px "Microsoft YaHei",sans-serif';
  c.fillStyle='#081017db';c.fillRect(-6,-12,130,20);
  c.fillStyle=job.color;c.fillText(job.name+' · '+forms[equipmentForm(s.equipped).tier],0,2);
  for(let i=0;i<4;i++)gem(c,88+i*10,-2,6,i<g.charge?job.color:'#39424d');
  c.restore();
}
