// Pixel knight. All armour, cloth and articulated joints use local foot coordinates.
const {sin,cos,round,PI}=Math;
const sprite=document.createElement("canvas");
sprite.width=116;sprite.height=80;
const c=sprite.getContext("2d");
const ink="#100e20", steel="#556187", shine="#bcdafa", gold="#ffb749", white="#fff4cf";
function box(col,x,y,w,h){c.fillStyle=col;c.fillRect(round(x),round(y),w,h)}
function poly(col,...p){
  c.fillStyle=col;c.beginPath();
  for(let i=0;i<p.length;i+=2)c.lineTo(round(p[i]),round(p[i+1]));
  c.fill();
}
function joint(x,y,u,v,w){
  c.lineCap="round";
  for(const [color,width] of [[ink,w+2],[steel,w],[shine,1]]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    c.moveTo(round(x),round(y));c.lineTo(round(u),round(v));c.stroke();
  }
}
function sword(angle,fire) {
  c.save();c.rotate(angle);
  box(ink,-5,-2,11,5);box(gold,-5,-1,9,2);
  poly(ink,2,-3,30,-3,37,0,30,4,2,4);
  poly(fire?"#ff8432":"#608fea",3,-2,30,-2,35,0,29,3,3,3);
  poly(fire?"#ffdb5c":"#b2faff",4,-2,30,-2,35,0,4,1);
  box("#fff",5,-2,24,1);
  box(ink,1,-7,3,15);box(gold,2,-6,2,13);box(white,2,-6,1,10);
  box(ink,0,-2,5,5);box("#35dffc",1,-1,3,3);
  c.restore();
}
function leg(hip,knee,foot,sink,lift) {
  joint(hip,-14+sink,knee,-9+sink,5);
  joint(knee,-9+sink,foot,-3-lift,4);
  box(ink,knee-3,-11+sink,7,5);box(steel,knee-2,-10+sink,5,3);
  box(gold,knee-2,-11+sink,5,1);
  box(ink,foot-3,-4-lift,10,5);box("#354064",foot-2,-4-lift,6,3);
  box(shine,foot,-4-lift,3,1);box(gold,foot+3,-2-lift,3,1);
}
export function knight(ctx,x,y,t,anim,flash,alpha,fire,walking) {
  const attack=anim?.name==="atk", hurt=anim?.name==="hurt";
  const p=attack?Math.min(1,1-anim.t/anim.dur):0;
  const reach=attack?Math.sin(Math.pow(p,.6)*PI):0;
  const walk=walking&&!attack?sin(t*19):0;
  const sink=round(3*reach+Math.abs(walk)+.8*sin(t*4));
  const lean=round(reach*6-(hurt?5:0));
  const step=round(walk*4);
  const lunge=round(66*reach);
  c.clearRect(0,0,116,80);
  c.save();c.translate(45,69);
  c.save();c.translate(lean,sink);
  // Split cape, two independently rippling hems.
  for(let j=0;j<26;j++){
    const f=j/25, wave=sin(t*6-f*5)*3*f;
    const yy=-29+f*(21-reach*10)+wave;
    const xx=-4-f*(23+reach*8);
    const h=round(3+9*sin(f*PI));
    box(ink,xx-1,yy-1,4,h+2);box("#800f39",xx,yy,3,h);
    box("#e53143",xx,yy,2,round(h*.52));
    box("#ff6748",xx,yy,2,1);
  }
  c.restore();
  leg(-3,-6+step,-9+step-round(reach*4),sink,Math.max(0,step));
  leg(3,7-step+round(reach*5),6-step+round(reach*6),sink,Math.max(0,-step));
  c.save();c.translate(lean,sink);
  // Cuirass, layered tabard and gorget.
  poly(ink,-8,-28,6,-28,9,-21,6,-16,8,-10,-3,-13,-10,-10,-7,-19);
  poly("#313351",-6,-26,6,-26,7,-21,3,-15,-5,-16);
  poly(steel,-4,-25,6,-25,7,-21,2,-19,-5,-21);
  box(shine,-4,-25,10,2);box(gold,-6,-18,12,2);
  box(ink,-1,-19,5,4);box(gold,0,-18,3,2);
  poly("#b62340",-4,-16,1,-15,-2,-9,-8,-11);
  // Wind-blown plume.
  for(let j=0;j<19;j++){
    const a=-42+sin(t*6-j*.3)*j*.15+Math.abs(5-j)*.21;
    box(ink,2-j,a-1,2,6);box("#b61639",2-j,a,2,4);box("#ff5443",2-j,a,2,1);
  }
  // Visor and cheek plates.
  poly(ink,-7,-34,-4,-39,5,-39,9,-35,9,-26,2,-23,-7,-28);
  poly(steel,-6,-34,-3,-38,4,-38,8,-34,7,-27,2,-25,-5,-28);
  box(shine,-3,-38,7,2);box("#fff",-1,-38,4,1);
  box("#2f385c",-6,-33,6,5);box(ink,0,-34,9,5);
  box(fire?"#ff9b35":"#40faff",2,-33,7,2);box("#fff",5,-33,4,1);
  box(gold,-5,-35,14,1);box(gold,3,-38,2,5);box(white,4,-38,1,4);
  box(shine,5,-29,3,3);box(ink,6,-29,1,3);
  box("#bd1337",-7,-28,11,3);box("#ff5542",-6,-28,10,1);
  const hx=round(9+reach*7),hy=round(-18-reach*5+sin(t*4)*.7);
  joint(-5,-24,0,-19,5);joint(0,-19,hx,hy,4);
  poly(ink,-11,-22,-9,-27,-3,-28,1,-23,-2,-20,-10,-19);
  poly(steel,-10,-22,-8,-26,-4,-27,-1,-23,-3,-21,-9,-20);
  box(shine,-8,-26,5,2);box(gold,-9,-22,8,1);
  c.translate(hx,hy);
  sword(attack?-1.55+2.18*Math.min(1,p*2.1)-1.36*Math.max(0,(p-.6)/.4):-.72+.05*sin(t*4),fire);
  box(ink,-3,-2,5,6);box(shine,-2,-1,3,3);
  c.restore();c.restore();
  if(flash>0){
    c.globalCompositeOperation="source-atop";box("#ffffffad",0,0,116,80);
    c.globalCompositeOperation="source-over";
  }
  ctx.save();ctx.globalAlpha=alpha??1;
  x+=lunge*2-(hurt?10:0);
  ctx.fillStyle="#08051cb0";ctx.beginPath();ctx.ellipse(x,y,32,5,0,0,2*PI);ctx.fill();
  if(reach>.2){
    ctx.save();ctx.globalCompositeOperation="lighter";
    for(let i=1;i<=3;i++){
      ctx.globalAlpha=reach*.085;
      ctx.drawImage(sprite,x-90-i*24,y-138,232,160);
    }
    ctx.restore();
  }
  ctx.drawImage(sprite,x-90,y-138,232,160);
  ctx.restore();
  return x;
}
