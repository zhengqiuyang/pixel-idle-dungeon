// Luminous VFX in 640 × 360 world coordinates. Black in the painted sheets
// encodes transparency. Reconstruct alpha once, then draw with normal coverage
// so detail survives over snow and several hits cannot add up to solid white.
const sheets=[];
export const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const unit=v=>Math.max(0,Math.min(1,v));
export const ease=v=>1-(1-unit(v))**3;
export const bell=(t,end,hold=0)=>unit((end-t)/(end-hold));
export const index={knight:0,reaver:1,oracle:2,shade:3};
export const hues=['#ffbd4b','#ff481b','#52dafa','#c854ff'];
const {sin,cos,PI}=Math;
if(typeof Image!=='undefined'){
  for(const [i,name] of ['invocations','embers','spirits'].entries()){
    const img=new Image();
    img.onload=()=>{
      const page=document.createElement('canvas');
      page.width=img.naturalWidth;page.height=img.naturalHeight;
      const c=page.getContext('2d');
      c.drawImage(img,0,0);
      const pixels=c.getImageData(0,0,page.width,page.height),d=pixels.data;
      for(let p=0;p<d.length;p+=4){
        const peak=Math.max(d[p],d[p+1],d[p+2]);
        // A short toe discards the compressed black matte and its fringe.
        d[p+3]=Math.min(255,Math.max(0,(peak-10)*1.28));
        if(!d[p+3])continue;
        const k=255/Math.max(peak,d[p+3]);
        d[p]*=k;d[p+1]*=k;d[p+2]*=k;
      }
      c.putImageData(pixels,0,0);sheets[i]=page;
    };
    img.src=new URL('../assets/eclipse/'+name+'.webp',import.meta.url);
  }
}

// 0–15: sword, wings, sun, plumes / wolf, flame, basalt, rift /
// lance, ice, snowflake, shards / raven, knife, moon, feathers.
// 16–23: four arcs and their respective impacts. 24–31: feather, rocks,
// barrier, lightning, gold, fire, healing, smoke. Bounds at 1254 px.
const tiles=[
 [2,1,311,312],[315,1,626,312],[631,0,936,311],[941,1,1253,312],
 [0,317,312,618],[316,314,626,619],[632,317,936,620],[941,316,1253,619],
 [1,623,311,930],[314,623,626,930],[631,623,936,930],[941,623,1253,930],
 [0,934,311,1253],[315,934,626,1253],[631,934,936,1253],[941,934,1253,1253],
 [1,1,319,310],[322,1,627,310],[630,1,938,310],[943,1,1253,310],
 [1,313,315,608],[318,313,625,608],[630,313,938,608],[942,313,1253,608],
 [1,615,314,905],[317,615,624,905],[630,615,937,905],[940,615,1253,905],
 [1,911,314,1253],[317,911,625,1253],[630,911,937,1253],[941,911,1253,1253],
 // 32–40: the nine follow-ups, left to right in each of three schools.
 [1,1,414,414],[420,1,833,414],[840,1,1253,414],
 [1,418,414,808],[420,418,828,808],[839,418,1253,808],
 [1,816,414,1253],[420,816,833,1253],[840,816,1253,1253]
];
export function stamp(c,n,x,y,w,h=w,alpha=1,angle=0){
  const image=sheets[n>>4];
  if(!image||alpha<=.005||w===0||h===0)return;
  const [l,t,r,b]=tiles[n],k=image.width/1254;
  c.save();c.translate(x,y);if(angle)c.rotate(angle);
  if(w<0){c.scale(-1,1);w=-w}
  c.imageSmoothingEnabled=true;c.globalAlpha*=unit(alpha);
  c.drawImage(image,l*k,t*k,(r-l)*k,(b-t)*k,-w/2,-h/2,w,h);
  c.restore();
}
export function pool(c,x,y,r,h,color,alpha){
  if(alpha<=.005||r<.1||h<.1)return;
  c.save();c.translate(x,y);c.scale(r,h);c.globalAlpha*=unit(alpha);
  const light=c.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,color);light.addColorStop(.32,color+'91');light.addColorStop(1,color+'00');
  c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore();
}
// Taper both ends. The hot core stays smaller than a pixel at the tip.
export function streak(c,x,y,dx,dy,w,color,alpha){
  if(alpha<=.005)return;
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
  const length=Math.hypot(dx,dy);
  c.globalAlpha*=unit(alpha);
  c.fillStyle=color;c.beginPath();
  c.moveTo(0,0);c.quadraticCurveTo(length*.82,-w*1.5,length,0);
  c.quadraticCurveTo(length*.8,w,0,0);c.fill();c.restore();
}
// Deterministic ballistic paths. Sparks have separate launch delay, velocity,
// gravity, drag, lifetime and direction, with the tail tangent to the path.
export function sparks(c,x,y,t,color,count=18,spread=1,seed=0,up=false){
  if(t<0||t>.76||still?.matches)return;
  c.save();
  for(let i=0;i<count;i++){
    const a=i*2.39996+seed*.47;
    const age=t-((i*31)%13)*.005;
    if(age<=0)continue;
    const life=.25+(i*97%50)*.009;
    const f=age/life;if(f>=1)continue;
    const speed=(100+i*193%398)*spread;
    const vx=cos(a)*speed,vy=(up?-Math.abs(sin(a))-.2:sin(a)*.73-.21)*speed;
    const drag=(1-Math.exp(-3.1*age))/3.1;
    const px=x+vx*drag,py=y+vy*drag+age*age*(up?117:168);
    if(py>308)continue;
    const l=(1-f)*.039+.002;
    const col=i%3?color:'#fff0bd';
    streak(c,px,py,-vx*l,(age*-(up?234:336)-vy)*l,.52+i%4*.23,col,bell(f,1,.19));
    if(i%3===0)pool(c,px,py,3.8,3.8,col,.65*(1-f));
  }
  c.restore();
}
export function wave(c,x,y,t,tone,r=120){
  if(t<0||t>1||still?.matches)return;
  const w=18+r*ease(t);
  c.save();c.translate(x,y);c.scale(1,.145);
  c.globalAlpha*=.68*(1-t)**2;
  const g=c.createRadialGradient(0,0,0,0,0,w);
  g.addColorStop(0,tone+'00');g.addColorStop(.7,tone+'11');g.addColorStop(.94,tone+'c0');
  g.addColorStop(.97,'#fff9e3');g.addColorStop(1,tone+'00');
  c.fillStyle=g;c.fillRect(-w,-w,w*2,w*2);c.restore();
}
export function arc(c,k,x,y,t,size,angle=0,alpha=1){
  if(t<0||t>=1)return;
  const u=still?.matches?.29:t;
  const w=size*(.7+.34*ease(u*2));
  stamp(c,16+k,x-23+ease(u)*47,y,w,w*.86,alpha*bell(t,1,.14)**1.5,angle+(u-.3)*.82);
}
export function impact(c,k,x,y,t,r,alpha=1){
  if(t<0||t>=1)return;
  const size=r*(still?.matches?.64:.39+.69*ease(t));
  const f=bell(t,1,.06)**1.6*alpha;
  pool(c,x,y,size*.31,size*.28,hues[k],f*.42);
  stamp(c,20+k,x,y,size,size,f,-PI*.12);
}
