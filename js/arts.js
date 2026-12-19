import {cueAge} from './cinema.js';
import {jobs} from './jobs.js';
import {index,hues,unit,ease,bell,stamp,pool,sparks,wave,streak,impact,arc,still} from './vfx.js';

const {PI,sin,cos}=Math;
// Side-view choreography. Time zero is the combat contact, t<0 is the part
// of the swing still in progress. A lethal strike can start directly at zero.
function timeline(id,anim){
  if(anim?.name==='atk'&&anim.ultimate){
    const job=jobs[id];
    const lead=anim.dur*job.contact/job.duration;
    const age=anim.dur-anim.t-lead;
    if(age<-.002&&cueAge('art-'+id)>.34)return age;
  }
  return cueAge('art-'+id);
}
function prepare(c,k,x,t){
  const p=unit(1+t/.19);
  if(!p||still?.matches)return;
  const tint=hues[k];
  pool(c,x,224,68*p,80*p,tint,p*.37);
  for(let i=0;i<16;i++){
    const a=i*2.4+p*.64,d=15+(1-p)*(61+i%5*8);
    streak(c,x+cos(a)*d,221+sin(a)*d,-cos(a)*17,-sin(a)*17,.9,tint,p);
  }
}
function dawn(c,t,x,back){
  const q=Math.max(0,t),f=bell(q,.86,.28);
  if(back){
    const u=ease((t+.18)/.27);
    // The wing silhouette opens behind the knight. The enemy stays in front
    // of the corona even on a full-party finisher.
    stamp(c,2,463,189,204+48*u,204+48*u,f*.6*u,.24+q*.62);
    stamp(c,1,x+2,207-q*34-24*unit(1-Math.abs(t)*8),271,171,.89*bell(q,.53,.14)*u,-.1-q*.12);
    stamp(c,3,459,250-q*27,212,114,unit(q*14)*f*.76);
    pool(c,454,298,124,12,'#ff9c29',.8*f);
    return;
  }
  const plunge=unit((t+.166)/.166)**2,fall=unit((t+.17)*12);
  const y=-98+plunge*276+6*sin(q*44)*Math.exp(-21*q);
  // A narrow blade and a fast travelling point of light, no opaque column.
  stamp(c,0,459,y,148,256,fall*bell(q,.53,.15),.065);
  if(t<0)return;
  wave(c,453,298,t/.54,hues[0],155);
  impact(c,0,452,287,t/.35,155);
  sparks(c,452,290,t,'#ffbf47',34,1.22,1,true);
  if(!still?.matches)for(let i=0;i<11;i++){
    const u=(t-i*.013)/.73;
    if(u<0||u>1)continue;
    const a=i*2.399;
    const px=430+cos(a)*(22+136*ease(u))+sin(u*6+i)*11;
    const py=271-(95+i%4*27)*sin(PI*u*.8)+53*u*u;
    stamp(c,24,px,py,10+i%3*6,12+i%3*6,sin(u*PI)*.92,a+u*3);
  }
}
function rupture(c,t,x,back){
  const p=Math.max(0,t),life=bell(p,.83,.2);
  if(back){
    const run=ease((t+.24)/.56);
    stamp(c,4,x-124+run*199,155-46*sin(run*PI),232,153,life*unit((t+.24)*9),-.24+run*.5);
    if(t<0)return;
    stamp(c,7,453,297,328*ease(t*9),68,life);
    for(let i=-2;i<=2;i++){
      const u=t-Math.abs(i)*.072;
      if(u<0)continue;
      const h=(126-24*Math.abs(i))*ease(u*8);
      stamp(c,5,456+i*59,296-h*.52,93,h,life*.84,-i*.07);
    }
  }else if(t>=0){
    const rise=ease(p*10);
    stamp(c,6,455,303-35*rise,197,70*rise,life*.86);
    stamp(c,25,455,267-102*ease(p*2.7)+70*p*p,113+188*rise,134,life*.48,p*.35);
    wave(c,450,298,t/.43,hues[1],160);
    sparks(c,450,290,t,'#ff6322',38,1.3,7,true);
    impact(c,1,450,274,t/.35,207);
  }
}
function winter(c,t,x,back){
  const p=Math.max(0,t),f=bell(p,.92,.35);
  if(back){
    const u=ease((t+.215)/.39);
    stamp(c,10,462,194,211*u,211*u,f*.83,-.46+p*.69);
    pool(c,x,205,80,95,'#309bff',.32*f);
    if(t<0)return;
    for(let i=-1;i<=1;i++){
      const h=(149-63*Math.abs(i))*ease((t-.064*Math.abs(i))*7);
      stamp(c,9,455+106*i,306-h*.5,153,h,f*.88,.17*i);
    }
    return;
  }
  for(let i=-1;i<=1;i++){
    const u=unit((t+.18-.061*Math.abs(i))/.18);
    const y=-90+u*u*(297+24*Math.abs(i));
    if(u)stamp(c,8,460+79*i+(1-u)*59,y,95,182-40*Math.abs(i),bell(p,.36,.07),.25);
  }
  if(t<0)return;
  const h=69*ease(p*11);
  stamp(c,9,455,307-h*.5,179,h,f);
  const d=113+175*ease(p*2.36);
  stamp(c,11,457,232,d,d*.83,bell(p,.74,.09),p*.39);
  wave(c,453,298,t/.55,hues[2]);
  impact(c,2,451,234,t/.32,147);
  sparks(c,451,233,t,'#8aecff',20,.76,3);
}
function eclipse(c,t,x,back){
  const p=Math.max(0,t),f=bell(p,.8,.16);
  if(back){
    const u=ease((t+.15)/.42);
    stamp(c,14,478,171,186,186,u*f*.78,.42-p*1.54);
    stamp(c,12,x-116+u*202,152-48*sin(u*PI),193,157,unit((t+.15)*10)*f,-.26+u*.33);
    return;
  }
  if(t<0)return;
  for(let i=0;i<4;i++){
    const u=(t-i*.055)/.225;
    if(u<0||u>=1)continue;
    const side=i%2?1:-1;
    const d=-74+201*ease(u);
    const y=222+side*d*.41-12*(i-1.5);
    stamp(c,13,420+d,y,158,54,bell(u,1,.28)*.93,side*.39);
    if(i<2)arc(c,3,423,232,u,148,side*1.16,.54);
  }
  stamp(c,15,447,231-26*p,117+201*ease(p*2.3),217,f*.95,-p*.55);
  impact(c,3,452,230,t/.39,146);
  sparks(c,450,236,t,'#eb95ff',19,1.07,11);
}
const signature=[dawn,rupture,winter,eclipse];

function contact(c,k,hx,t){
  if(t<0||t>.36)return;
  const u=t/.34;
  if(k===2){
    const x=hx+94+(356-hx)*ease((u+.18)*3.5);
    stamp(c,8,x,229,55,139,bell(u,1,.41),-1.45);
    stamp(c,11,453,235,80+u*55,68+u*38,bell(u,1,.17));
  }else if(k===3){
    arc(c,3,423,228,u,132,-.98);
    arc(c,3,420,244,u-.18,121,.78,.79);
  }else{
    arc(c,k,401,k?239:227,u,k?181:155,k?.64:-.52,.96);
    if(k)stamp(c,7,451,296,157,36,bell(u,1,.3));
  }
}

export function drawArts(c,s,hx,g,anim,back){
  const id=s.job,k=index[id],t=timeline(id,anim),color=hues[k];
  const full=t<.94,awake=cueAge('unleash');
  const quiet=still?.matches;
  c.save();
  if(back){
    // Separate skins from a bright backdrop, especially in the glacial chapter.
    const dim=Math.max(awake<.93?bell(awake,.93,.26)*.48:0,
      full?bell(t,.86,.17)*unit((t+.21)*6)*.37:0);
    if(dim>0){
      c.fillStyle='rgba(6,4,23,'+dim+')';c.fillRect(-20,-20,680,400);
    }
    if(awake<1.05)ascension(c,g.spiritJob||id,awake,true);
    if(k===2&&g.chill)stamp(c,10,459,294,145,34,.55*unit(g.chill*3));
    if(t<0)prepare(c,k,hx+84,t);
  }else{
    const hit=cueAge('touch-'+id);
    if(hit<.36&&(!full||t>.35)&&awake>.45)contact(c,k,hx,quiet?.1:hit);
    if(awake<1.05)ascension(c,g.spiritJob||id,awake,false);
    const change=cueAge('evolve');
    if(change<.77)stamp(c,3,hx,246-36*change,113,129,sin(PI*change/.77));
    const fin=cueAge('finish');
    if(fin<.43&&!full&&awake>.55){
      impact(c,k,452,226,fin/.43,228);
      sparks(c,452,233,fin,color,23,1.25);
    }
  }
  if(full&&awake>.45){
    // Keep the wing roots attached to the knight as the attack recovers.
    const phase=anim?.name==='atk'&&anim.ultimate?1-anim.t/anim.dur:1;
    const stride=phase<.4?phase/.8:.5+(phase-.4)/1.2;
    const x=hx+(k===0?111*sin(stride*PI)**2:[0,68,23,83][k]);
    if(quiet)c.globalAlpha*=.68*bell(t,.81,.17);
    signature[k](c,quiet?.18:t,x,back);
    if(back)pool(c,464,239,98,71,'#100a18',.74*bell(t,.69,.23)*unit((t+.1)*10));
  }
  c.restore();
}

// Awakening follow-through after the portrait cut-in. Stagger each strike across
// the opposing line. Keep major silhouettes behind actors, fragments in front.
function ascension(c,id,t,back){
  const k=index[id],u=still?.matches?.28:t,f=bell(t,1.04,.4);
  if(back){
    const seal=[2,4,10,14][k];
    stamp(c,seal,440,189,290,255,.64*f,k===1?0:u*.8);
    if(k===0)stamp(c,3,275,209-72*u,209,206,.67*f);
    if(k===3)stamp(c,12,160+379*ease(u*1.23),163-50*sin(u*PI),244,188,f);
    return;
  }
  for(let i=0;i<7;i++){
    const age=u-i*.052;
    if(age<0||age>.62)continue;
    const p=unit(age/.24),x=320+(i*107)%298;
    const a=bell(age,.62,.21)*f;
    if(k===0||k===2){
      const h=121+(i%3)*29,tilt=k===0?.06:.49;
      const y=-87+(377-h/2)*p*p;
      stamp(c,k===0?0:8,x+(1-p)*180*tilt,y,86,h,a,tilt);
    }else if(k===1){
      const h=(117+i%3*45)*ease(p);
      stamp(c,5,x,301-h/2,101,h,a*.86);
      stamp(c,6,x,304-h*.23,124,h*.46,a);
    }else{
      const d=i%2?1:-1;
      stamp(c,13,x-142+238*ease(p),218+d*(p-.5)*116,142,63,a,d*.48);
      arc(c,k,x,219,age/.38,135,d*.85,.8);
    }
    if(p===1)sparks(c,x,k===3?230:290,age-.24,hues[k],7,.75,i,true);
  }
  wave(c,447,298,u/.82,hues[k],198);
  if(k===2)stamp(c,11,456,233,378,234,unit(u*3)*f);
  if(k===3)stamp(c,15,446,223,387,230,f);
}
