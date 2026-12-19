// Layered combat choreography in 640 × 360 screen space.
import {unit,ease,stamp,hues,impact,sparks,pool,arc,wave,bell,still} from './vfx.js';
const {sin,cos,PI}=Math,tau=PI*2;
let reward=0;
export function collect(amount){
  if(cueAge('gold')>.28){reward=0;cue('gold')}
  reward+=amount;
}
export function receipt(c){
  const t=cueAge('gold')-.18;
  if(t<0||t>.92||!reward)return;
  const a=unit(t*9)*bell(t,.92,.54);
  const x=566,y=89+(still?.matches?0:9*(1-ease(t*5)));
  c.save();c.globalAlpha=a;
  c.font='bold 14px Georgia,serif';c.textAlign='left';
  const text='+'+reward,w=Math.min(74,c.measureText(text).width);
  const l=x-w*.5;
  const bg=c.createLinearGradient(l-46,0,l+w+30,0);
  bg.addColorStop(0,'#170c1000');bg.addColorStop(.26,'#211118dd');
  bg.addColorStop(.72,'#211118cc');bg.addColorStop(1,'#170c1000');
  c.fillStyle=bg;c.fillRect(l-46,y-13,w+76,26);
  stamp(c,28,l-14,y,24,24,1,still?.matches?0:t*.92);
  c.lineWidth=3;c.strokeStyle='#241111';c.strokeText(text,l,y+5,74);
  c.fillStyle='#ffdf90';c.fillText(text,l,y+5,74);
  c.restore();
}
const cues=new Map();
export function cueAge(id){return cues.get(id) ?? Infinity}
export function resetCues(){
  cues.clear();
  labels.length=0;
  shieldDuration=0;
}
export function cue(id){cues.set(id,0)}
export function advanceCues(dt){
  shieldDuration=Math.max(0,shieldDuration-dt);
  for(let i=labels.length-1;i>=0;i--){
    labels[i].t+=dt;
    if(labels[i].t>=.85)labels.splice(i,1);
  }
  for(const [id,t] of cues) {
    if(t>1.6)cues.delete(id);
    else cues.set(id,t+dt);
  }
}
function stroke(c,col,width,...points){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.stroke();
}
function seal(c,x,y,r,a,col){
  c.save();c.translate(x,y);c.rotate(a);c.strokeStyle=col;
  for(const k of [1,.92,.74]){
    c.lineWidth=k===.92?2:1;
    c.beginPath();c.arc(0,0,r*k,0,tau);c.stroke();
  }
  for(let i=0;i<24;i++){
    c.rotate(tau/24);
    stroke(c,col,1,0,r*.78,0,r*.88);
    if(i%3===0){
      stroke(c,col,2,0,r*.73,r*.09,r,0,r*1.21,-r*.09,r,0,r*.73);
      stroke(c,col,1,0,r*.73,r*.73,0);
    }
  }
  c.restore();
}
export function behind(c,t,blaze,offset=0){
  const x=220+offset;
  const boss=cueAge('boss');
  if(boss<1.45){
    const a=unit(Math.min(boss*6,(1.45-boss)*2));
    pool(c,455,219,194,181,'#2e031e',a*.85);
    stamp(c,31,457,211,254,251,a*.89,boss*.45);
  }
  const sun=cueAge('sun');
  if(sun<1.12){
    const f=unit(sun*9)*bell(sun,1.12,.43);
    stamp(c,2,x,207,220,220,.7*f,sun*.59);
    stamp(c,1,x,190,307,184,.86*f);
  }
  if(blaze>0)stamp(c,29,x,252,142,142,unit(blaze)*(.56+.08*sin(t*7)));
  for(const [id,n] of [['irene',30],['warcry',29],['shield',10]]){
    const q=cueAge(id);
    if(q<.96)stamp(c,n,x,258-q*53,138,164,.8*sin(q*PI),n===10?q*.8:0);
  }
}
export function foreground(c,hx){
  const hit=cueAge('incoming');
  if(hit<.28){
    impact(c,1,hx+19,239,hit/.28,71,.69);
    sparks(c,hx+19,229,hit,hues[1],9,.68);
  }
  const heavy=cueAge('signature')<.43||cueAge('unleash')<.64;
  const ground=cueAge('crack');
  if(ground<.68){
    const a=bell(ground,.68,.19)*(heavy?.39:.94);
    stamp(c,7,450,296,222*ease(ground*9),44,a);
    stamp(c,25,448,286-60*ease(ground*4)+103*ground**2,182,82,a);
    if(!heavy){
      wave(c,450,298,ground/.48,hues[1]);
      sparks(c,450,292,ground,hues[0],22,.87,2,true);
    }
  }
  const bolt=cueAge('bolt'),vera=cueAge('vera'),kai=cueAge('kai');
  if(bolt<.33)stamp(c,27,458,147,141,205,bell(bolt,.33,.08)*(heavy?.37:.95),-.57);
  if(vera<.41)stamp(c,27,328,237,223,183,bell(vera,.41,.1)*(heavy?.32:.82),.66);
  if(kai<.42)arc(c,3,427,241,kai/.42,117,-.79,heavy?.34:.86);
  for(const [id,n] of [['burn',29],['bleed',21],['poison',30],['chill',9]]){
    const u=cueAge(id);
    if(u<1.4&&u<cueAge('fall')){
      stamp(c,n,id==='poison'?hx:460,270,84,68,bell(u,1.4,.21)*.61);
    }
  }
  drawLabels(c);
}

// Party accents use the native sprite dimensions and foot anchors.
export function companion(c,key,png,x,y,t,act,alpha) {
  const {img,w,h}=png;
  c.save(); c.globalAlpha=alpha??1;
  c.translate(Math.round(x),Math.round(y));
  if(key==="irene"){
    const beat=sin(t*4.6);
    c.translate(0,Math.round(-6+beat*4-act*9));
    c.strokeStyle="#ffe794";c.lineWidth=2;
    c.beginPath();c.ellipse(0,-h-4,14,3,0,0,tau);c.stroke();
    for(const side of [-1,1]){
      c.save();c.translate(side*(w/2-13),-h+18);
      c.rotate(-side*(.13+beat*.13+act*.32));
      c.drawImage(img,side<0?0:w-13,0,13,h,side<0?-13:0,-18,13,h);
      c.restore();
    }
    c.drawImage(img,13,0,w-26,h,13-w/2,-h,w-26,h);
    for(let i=0;i<5;i++){
      c.fillStyle="#fffabe";c.fillRect(sin(t+i*1.3)*26,-(t*20+i*13)%64,2,2);
    }
  } else if(key==="vera"){
    c.translate(0,Math.round(-act*6));
    c.drawImage(img,-w/2,-h);
    c.globalCompositeOperation="lighter";
    seal(c,w*.34,-h*.78,7+sin(t*5)+act*14,t,"#46eefa");
    if(act>0){
      c.globalAlpha*=act;
      stroke(c,"#3dddeb",2,20,-h*.78,130,-80,256,-43,410,-54);
    }
  } else {
    const dash=act*193;
    if(act>0){
      c.save();c.globalCompositeOperation="lighter";
      for(let j=1;j<5;j++){
        c.globalAlpha=act*.09;
        c.drawImage(img,Math.round(dash*j/5-w/2),-h);
      }
      c.globalAlpha=act*.75;
      stroke(c,"#b576f9",2,0,-30,dash,-38,dash+65,-19);
      c.restore();
    }
    c.translate(Math.round(dash),-Math.round(7*act));
    c.rotate(act*.24);
    c.drawImage(img,-w/2,-h);
    c.fillStyle="#9ffafe";c.fillRect(2,-h+22,7,2);
  }
  c.restore();
}

const labels=[];
let shieldDuration=0;
export function shield(seconds) {
  shieldDuration=Math.max(shieldDuration,seconds);
}
export function number(text,color,crit,heal){
  const same=labels.filter(l=>l.heal===heal);
  const prev=same.at(-1);
  if(heal&&prev?.t<.2){
    prev.text='+'+(Number(prev.text)+Number(text));return;
  }
  const lane=[0,1,2,3,4].find(n=>!same.some(l=>l.lane===n));
  if(lane==null) labels.splice(labels.indexOf(same[0]),1);
  labels.push({text,color,crit,heal,lane:lane??same[0].lane,t:0});
}
// Status effects add light only. They never draw their own character.
export function ward(c,x,t,lift=0,rage=0,size=1){
  c.save();c.translate(x,300-lift);c.scale(size,size);c.translate(-x,lift-300);
  drawWard(c,x,t,lift,rage);
  c.restore();
}
function drawWard(c,x,t,lift,rage){
  if(rage>0){
    const p=still?.matches?0:t;
    for(let i=0;i<9;i++){
      const u=(p*1.3+i*.618)%1;
      const dx=sin(i*4+p)*42;
      pool(c,x+dx,297-lift-u*84,2.2,4.3,i%2?'#ff7639':'#ffdc92',sin(u*PI));
    }
  }
  for(const [id,n] of [['heal',30],['level',3],['revive',1]]){
    const q=cueAge(id);
    if(q>=1)continue;
    const u=still?.matches?.45:q;
    stamp(c,n,x,270-lift-85*u,n===1?165:96,117,sin(q*PI)*.79);
  }
  if(shieldDuration<=0)return;
  const strength=cueAge('signature')<.45?.32:.53;
  stamp(c,26,x,235-lift,145,162,unit(shieldDuration*4)*(strength+.05*sin(t*4)),.08*sin(t*2));
}
function drawLabels(c){
  c.save();c.textAlign="center";c.lineWidth=4;c.lineJoin="round";c.strokeStyle="#130a23";
  for(const l of labels){
    const x=l.heal?190:524+(l.lane%2)*42;
    const y=236-l.lane*21-l.t*43;
    c.globalAlpha=Math.min(1,(.85-l.t)*5);
    c.font=l.crit?"italic 900 25px monospace":"bold 18px monospace";
    c.fillStyle=l.crit?"#ffcc4a":l.color;
    c.strokeText(l.text,x,y);c.fillText(l.text,x,y);
  }
  c.restore();
}
