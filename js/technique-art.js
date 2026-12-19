import { rank } from './eternity.js';
import { cueAge } from './cinema.js';
import { byId,stars,mastery,spiritTier,potency } from './techniques.js';
import { unit,ease,bell,stamp,pool,sparks,wave,streak,still } from './vfx.js';

const {sin,cos,PI}=Math;
const all=Object.values(byId);

// The halo grows from one orbiting mote to a winged crest. Its rear and
// foreground passes follow the same actor origin even during a camera shake.
function halo(c,x,s,back,clock){
  const count=mastery(s).total;
  if(!count)return;
  const t=still?.matches?0:clock;
  const amount=Math.min(6,Math.ceil(count/4));
  if(back&&count>=9){
    const span=110+count*2+sin(t*2)*4;
    if(!s.eternal||s.eternal.small||rank(s.eternal)<3)stamp(c,count>=18?1:3,x,222,span,110,.29+count*.007);
    if(count===27)stamp(c,2,x,217,154,154,.31,t*.22);
    // Each ten different treasures adds another orbiting, gold-edged gem.
    const gems=Math.min(5,Math.floor(s.collection.length/10));
    for(let i=0;i<gems;i++){
      const a=(i-(gems-1)/2)*.45;
      const px=x+62*sin(a),py=210-58*cos(a)+2*sin(t*2+i);
      pool(c,px,py,11,14,'#ffb838',.86);
      streak(c,px,py,PI/2,6,3,'#ffe896',.99);
      streak(c,px,py,-PI/2,6,3,'#fffedd',.99);
    }
  }
  if(back){
    // Display up to three spirits at once. Fade between groups without
    // obscuring the hero's face or covering the front enemy.
    const souls=all.filter(m=>spiritTier(s.practice[m.id]));
    const visible=Math.min(3,souls.length);
    const pages=Math.ceil(souls.length/3);
    const page=pages>1?Math.floor(t/5)%pages:0;
    const alpha=pages>1&&!still?.matches?unit(Math.min(t%5,5-t%5)*4):1;
    const group=souls.slice(page*3,page*3+visible);
    group.forEach((m,i)=>{
      const tier=spiritTier(s.practice[m.id]);
      const a=(i-(group.length-1)/2)*.64;
      const px=x+85*sin(a),py=211-85*cos(a)+4*cos(t*2+i);
      const size=30+tier*5;
      pool(c,px,py,size*.68,size*.68,m.color,.48*alpha);
      stamp(c,2,px,py,size*1.25,size*1.25,.6*alpha,t*.42);
      stamp(c,32+m.tile,px,py,size,size,alpha);
    });
  }
  for(let i=0;i<amount;i++){
    const a=t*1.72+2*PI*i/amount;
    if(back!==(sin(a)<0))continue;
    const color=['#ffdb86','#82edff','#ffa993'][i%3];
    const px=x+cos(a)*47,py=252+sin(a)*14+sin(a*2)*15;
    pool(c,px,py,10,10,color,.9);
    streak(c,px,py,0,5,2,'#fff9dd',.97);
    streak(c,px,py,0,-5,2,color,.97);
  }
}

export function paintTechnique(c,hx,s,back,clock){
  halo(c,hx,s,back,clock);
  for(const m of all){
    const age=cueAge('tech-'+m.id);
    if(age>=.92)continue;
    const level=stars(s.practice[m.id]);
    const t=still?.matches ? .25:age,fade=bell(age,.92,.31);
    const color=m.color, tile=32+m.tile;
    const ally=['grace','briar','rewind'].includes(m.id);
    const x=ally?hx:450;
    c.save();
    c.globalAlpha*=fade*(still?.matches ? .7:1);
    if(back){
      pool(c,x,239,135,119,'#0e071c',.69);
      if(level>=2){
        stamp(c,2,x,237,196,196,.28,t*.65);
        if(level===3)stamp(c,1,x,199,278,157,.56);
      }
      if(m.id==='grace')stamp(c,tile,hx,219-28*t,221,183,.96);
      if(m.id==='rewind')stamp(c,tile,hx,223,173,173,.9,-t*2);
    }else{
      if(potency(s.practice[m.id])>2){
        stamp(c,tile,hx,142-38*t,90,90,.93);
        wave(c,hx,138,t/.52,color,73);
        sparks(c,hx,154,t,color,17,.84,m.tile);
      }
      const p=ease(t*4);
      switch(m.id){
        case 'sunder':
          for(let i=1-level;i<level;i++){
            const d=t-Math.abs(i)*.068;
            if(d<0)continue;
            stamp(c,tile,x+i*48,190-(1-ease(d*8))*116,87,219,i ? .69:1,i*.18);
          }
          break;
        case 'drain':
          stamp(c,tile,x,230,185,158,.96,1.15-t*3.5);
          for(let i=0;i<5;i++){
            const f=unit((t-.046*i)*1.75);
            pool(c,x+(hx-x)*f,233-sin(f*PI)*(36+12*i),11,11,color,.94);
          }
          break;
        case 'rift':
        case 'briar':
          for(let i=0;i<5;i++){
            const f=unit((t-i*.041)*3);
            if(f<=0)continue;
            const height=(i===2?158:105)*ease(f*2);
            stamp(c,tile,x+(i-2)*53,303-height*.5,123,height,bell(f,1,.58));
          }
          break;
        case 'rush':
          stamp(c,tile,hx+(x-hx)*ease(t*7),235,170,154,bell(t,.65,.22));
          break;
        case 'reap':
          stamp(c,tile,x+37-84*p,176+79*p,209,209,bell(t,.64,.25),-1.42+1.98*p);
          break;
        case 'pack':
          for(let i=0;i<3;i++){
            const f=unit((t-.17*i)*2.3);
            if(f<=0)continue;
            stamp(c,tile,hx-24+408*f,255-52*sin(f*PI)+i*9,174,140,bell(f,1,.68));
          }
          break;
      }
      wave(c,x,296,t/.64,color,110+level*21);
      sparks(c,x,ally?270:250,t,color,11+level*5,.87,m.tile,true);
    }
    c.restore();
  }
}
