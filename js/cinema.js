// Layered combat choreography in 640 × 360 screen space.
const {sin, cos, PI, pow}=Math, tau=PI*2;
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
function volley(c,x,y,p,n,col){
  if(p<0||p>1)return;
  c.save();c.globalAlpha*=1-p;
  for(let i=0;i<n;i++){
    const a=i*2.4,d=(30+i*71%128)*Math.sqrt(p);
    const u=cos(a)*d,v=sin(a)*d*.74;
    stroke(c,i%3?col:"#fff9d2",1+i%3,x+u,y+v+60*p*p,x+u*1.18,y+v*1.18+60*p*p);
  }
  c.restore();
}
export function behind(c,t,blaze,offset=0){
  c.save();
  const boss=cues.get("boss");
  if(boss<1.45){
    c.save();
    c.globalAlpha=Math.min(1,boss*6,(1.45-boss)*2);
    c.fillStyle="#23001d88";c.fillRect(0,0,640,360);
    c.globalCompositeOperation="lighter";
    seal(c,454,211,96+15*sin(boss*4),boss*.8,"#ff3046");
    seal(c,454,211,72,-boss,"#ff8648");
    c.restore();
  }
  const p=cues.get("sun")/1.28;
  if(p<1){
    const a=Math.min(1,p*12,(1-p)*3);
    c.fillStyle="rgba(9,3,28,"+a*.57+")";c.fillRect(0,0,640,360);
    c.globalCompositeOperation="lighter";c.globalAlpha=a;
    seal(c,450,196,Math.min(101,35+p*400),p*1.5,"#ffc354");
    seal(c,450,196,59,-p*2.6,"#fb6631");
    for(let i=-2;i<=2;i++){
      const x=450+i*32;
      const y=300*Math.min(1,Math.max(0,(p-.09-Math.abs(i)*.044)*6));
      const w=(i?12:26)*Math.min(1,(1-p)*2);
      stroke(c,"#ff47162a",w*2.4,x,0,x,y);
      stroke(c,"#ff952078",w,x,0,x,y);
      stroke(c,"#fff59c",w*.26,x,0,x,y);
    }
  }
  c.globalCompositeOperation="lighter";
  if(blaze>0){
    c.save();c.translate(220+offset,298);c.scale(1,.24);
    c.globalAlpha=Math.min(.85,blaze);
    seal(c,0,0,54,t*1.7,"#ff9840");c.restore();
  }
  for(const [id,x,y,r,col] of [["shield",220,251,58,"#43dfff"],["warcry",220,246,70,"#ff683d"],["irene",220,254,50,"#ffdf65"],["vera",452,241,55,"#b659ff"]]){
    const q=cues.get(id);
    if(q<1){c.globalAlpha=Math.sin(q*PI);seal(c,x===220?x+offset:x,y,r*(.65+q*.5),q*2,col)}
  }
  c.restore();
}
export function foreground(c,blaze,job='knight') {
  c.save();c.globalCompositeOperation="lighter";
  const hit=cues.get("incoming")/.26;
  if(hit<1){
    const u=225+215*(1-Math.min(1,hit*3));
    c.globalAlpha=1-hit;
    stroke(c,"#ff665c",3,u,234,u+40,238,u+80,232);
    volley(c,245,244,hit,16,"#ff5839");
    c.globalAlpha=1;
  }
  const counter=cueAge("parry")/.4;
  const p=counter<1 ? Math.max(0,(counter-.23)/.72) : cues.get("slash")/.29;
  if(job==='knight'&&p<1){
    c.globalAlpha=sin(PI*pow(p,.7));
    c.save();c.translate(300+95*p,233);
    if(counter<1)c.scale(1,-1);
    c.rotate(.28);
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(-86,-66);
      c.quadraticCurveTo(120+j*5,-49,86,68);
      c.quadraticCurveTo(98+j*14,-39,-86,-66);
      c.fillStyle=j===0?(blaze?"#ff7923":"#35abff"):j===1?"#fffbcc":"#ffffff";c.fill();
    }
    c.restore();c.globalAlpha=1;
  }
  for(const [id,col,count] of [["sun","#ffa52a",56],["crack","#ff8637",30],["crit","#ffda78",18],["kai","#fb2f5d",20],["vera","#ba70ff",24]]){
    const q=cues.get(id);
    volley(c,450,id==="crack"?295:253,id==="sun"?(q-.21)/.82:q/.5,count,col);
    if(id==="crack"&&q<.6){
      c.globalAlpha=1-q/.6;
      for(let i=-3;i<=3;i++){
        const h=(108-19*Math.abs(i))*sin(q/.6*PI);
        stroke(c,"#ff8833",6,450+i*19,298,450+i*26,298-h);
        stroke(c,"#fffad3",2,450+i*19,298,450+i*26,298-h);
      }
      c.globalAlpha=1;
    }
  }
  c.restore();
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
  const lane=[0,1,2,3,4].find(n=>!same.some(l=>l.lane===n));
  if(lane==null) labels.splice(labels.indexOf(same[0]),1);
  labels.push({text,color,crit,heal,lane:lane??same[0].lane,t:0});
}
// Status effects add light only. They never draw their own character.
export function ward(c,x,t,lift=0,rage=0){
  c.save();
  c.globalCompositeOperation="lighter";
  c.translate(x,300-lift);
  if(rage>0){
    for(let i=0;i<14;i++){
      const p=(t*1.4+i*.618)%1;
      const u=sin(i*4+t)*43;
      c.globalAlpha=sin(p*PI)*.82;
      stroke(c,i%2?"#ff7639":"#ffca55",1.6,u,-p*84,u+sin(t*7+i)*3,-p*84-5);
    }
  }
  for(const [id,color] of [["heal","#69ffc5"],["level","#ffd269"],["revive","#fff6be"]]){
    const q=cueAge(id);
    if(q>=1)continue;
    c.globalAlpha=sin(q*PI);
    c.save();c.translate(0,-105*q);c.scale(1,.21);
    seal(c,0,0,41+q*12,q*2,color);
    c.restore();
    for(let i=0;i<12;i++){
      const a=i*2.4;
      const u=sin(a)*46, v=-q*120+cos(a)*14;
      stroke(c,color,1.5,u,v,u,v-6);
      stroke(c,color,1.5,u-3,v-3,u+3,v-3);
    }
  }
  c.restore();

  if(shieldDuration<=0)return;
  c.save();c.translate(x,242-lift);
  c.globalAlpha=Math.min(.85,shieldDuration*5);
  c.strokeStyle="#85eaff";c.lineWidth=2;
  c.beginPath();c.arc(0,0,60,0,tau);c.stroke();
  c.fillStyle="#53d9ff15";c.fill();
  for(let i=0;i<6;i++){
    c.rotate(tau/6);
    c.beginPath();c.arc(0,0,63,t*.8,t*.8+.43);c.stroke();
  }
  c.restore();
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
