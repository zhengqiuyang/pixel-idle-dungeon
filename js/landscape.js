/* Pixel scenery at 320 × 180. Bake only the stonework and distant silhouettes. */
const palettes = [
  ["#131331","#604480","#fa8b6d","#fff1ba","#81bcff"],
  ["#041827","#136161","#75b897","#bcffcd","#6efad6"],
  ["#270e28","#98203c","#fe7429","#ffde76","#fe6232"],
  ["#101836","#326bb2","#94ddf8","#e7ffff","#80eeff"],
  ["#1b0936","#591c75","#e957b7","#ffc8fa","#cf82ff"],
  ["#101b2b","#445b40","#c6b856","#fff9b3","#c6fb66"],
  ["#0c0a35","#303789","#975cfd","#e5cfff","#74baff"],
  ["#25102b","#ae483a","#ffa64b","#fff6c1","#ffbd63"],
];
const { sin, cos, round, PI } = Math;
const tau = 2*PI;
function surface(w=320,h=180) {
  const canvas=document.createElement("canvas");
  canvas.width=w; canvas.height=h;
  return canvas.getContext("2d");
}
function rect(c,color,x,y,w,h) {
  c.fillStyle=color; c.fillRect(round(x),round(y),round(w),round(h));
}
function path(c,color,...points) {
  c.fillStyle=color; c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(round(points[i]),round(points[i+1]));
  c.fill();
}
function glow(c,x,y,r,tint,power) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);g.addColorStop(1,tint+"00");
  c.save();c.globalAlpha*=power;c.globalCompositeOperation="lighter";
  rect(c,g,x-r,y-r,r*2,r*2);c.restore();
}
function disc(c,x,y,r,color) {
  for(let j=-r;j<=r;j++){
    const w=round(Math.sqrt(r*r-j*j));
    rect(c,color,x-w,y+j,w*2+1,1);
  }
}
function bake(zone) {
  let seed=153+zone;
  function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  const [night,mist,dawn,moon,ice]=palettes[zone];
  const sky=surface(), town=surface(), stone=surface(), floor=surface();
  const grad=sky.createLinearGradient(0,0,0,138);
  grad.addColorStop(0,night);grad.addColorStop(.55,mist);grad.addColorStop(1,dawn);
  rect(sky,grad,0,0,320,180);
  for(let i=0;i<160;i++)rect(sky,"#fffbef80",rand(320),rand(95),1,1);
  glow(sky,153,75,55,moon,.46);
  disc(sky,153,75,21,moon);
  for(let i=0;i<38;i++){
    let x=rand(32)-16,y=rand(32)-16;
    if(x*x+y*y<280)rect(sky,dawn+"42",153+x,75+y,rand(4)+1,2);
  }
  for(let i=0;i<2;i++){
    for(let x=-5;x<335;x+=8){
      let y=94+rand(22)+i*15;
      path(sky,i?"#29214199":"#44336166",x-32,143,x,y,x+25,143);
    }
  }
  for(let x=0;x<320;x+=5){
    const y=112+rand(21);
    rect(town,"#201b39",x,y,6,155-y);
    if(rand(3))rect(town,dawn,x+1,y+3,1,2);
  }
  for(let group of [25,107,196,278]){
    for(let j=-2;j<=2;j++){
      const x=group+j*10,y=69+Math.abs(j)*16+rand(13),w=5+rand(3);
      rect(town,"#211d3c",x-w,y,w*2,144-y);
      rect(town,"#393059",x-w,y,3,144-y);
      path(town,"#181630",x-w-2,y,x-2,y-12,x,y-26,x+2,y-12,x+w+2,y);
      rect(town,"#131329",x-w-1,y,w*2+2,2);
      for(let l=0;l<3;l++)for(let a=-2;a<=2;a+=4)rect(town,rand(3)?dawn+"bb":"#100d1d",x+a,y+5+l*8,1,4);
      if(j===0)path(town,"#992846",x,y-25,x+10,y-23,x,y-21);
    }
  }
  const veil=town.createLinearGradient(0,75,0,148);
  veil.addColorStop(0,mist+"00");veil.addColorStop(.62,mist+"48");veil.addColorStop(1,"#131326");
  rect(town,veil,0,75,320,80);
  // Pointed arches with stepped voussoirs and fluted piers.
  for(let x of [43,153,263]){
    for(let side of [-1,1]){
      for(let j=0;j<56;j++){
        const y=9+Math.floor(69*(1-Math.sqrt(1-j*j/3136)));
        rect(stone,"#0d0c1b",x+side*j,0,1,y);
        rect(stone,"#332b46",x+side*j,y-8,1,5);
        rect(stone,"#61506a",x+side*j,y-2,1,1);
      }
      for(let k=0;k<6;k++){
        const a=k*.24;
        path(stone,"#110f21",x+side*55*sin(a),78-69*cos(a),x+side*46*sin(a),78-61*cos(a),x+side*56*sin(a+.03),78-69*cos(a+.03));
      }
    }
  }
  for(let x of [-12,98,208,318]){
    for(let y=0;y<142;y+=9){
      rect(stone,"#100f22",x-10,y,21,10);
      rect(stone,"#39304b",x-9,y,19,8);
      rect(stone,"#211c34",x-7,y,14,8);
      rect(stone,"#141329",x-4,y,5,8);
      rect(stone,"#645069",x+8,y,1,7);
    }
    for(let y of [44,51,120,128,136]){
      rect(stone,"#0f0d1c",x-14,y,29,7);
      rect(stone,"#453750",x-13,y,27,3);
      rect(stone,"#88718a",x-12,y,25,1);
      rect(stone,"#251f36",x-10,y+1,19,3);
    }
    for(let i=0;i<3;i++){
      const xx=x+(i-1)*13;
      for(let y=0;y<30+rand(9);y+=5){
        rect(stone,"#090917",xx,y,3,4);rect(stone,"#554158",xx,y,1,3);
        rect(stone,"#110e20",xx+1,y+3,1,3);
      }
    }
  }
  for(let y=142;y<182;y+=9){
    for(let x=-(y%2)*10;x<320;x+=20){
      const shade=rand(2)?"#29233b":"#221f35";
      rect(floor,"#090819",x,y,20,9);
      rect(floor,shade,x+1,y,19,7);
      rect(floor,y===142?"#95809c":"#51445f",x+1,y,18,1);
      for(let k=0;k<9;k++)rect(floor,rand(2)?"#181526":"#43354b",x+1+rand(16),y+1+rand(6),2,1);
    }
  }
  for(let i=0;i<130;i++)rect(floor,"#100e21",rand(320),140-rand(4),rand(6)+1,4);
  return {sky,town,stone,floor,ice,dawn,moon};
}
let layer, currentZone;
const screen=surface();
function scroll(c,src,offset){
  const x=round(offset)%320;
  c.drawImage(src.canvas,-x,0);
  if(x)c.drawImage(src.canvas,320-x,0);
}
export function landscape(ctx,t,cam,floor,dx,dy,boss) {
  const zone=Math.floor((floor-1)/5)%8;
  if(currentZone!==zone){layer=bake(zone);currentZone=zone}
  const c=screen,{sky,town,stone,floor:tiles,ice,dawn,moon}=layer;
  c.drawImage(sky.canvas,0,0);
  for(let i=0;i<25;i++){
    const x=(i*73+t*(3+i%5))%390-65;
    rect(c,"#fceaff29",x,54+i*37%57,15+i%6*6,1+i%3);
  }
  scroll(c,town,cam*.22);
  // Slow mist and drifting bats between skyline and buttresses.
  for(let i=0;i<6;i++){
    const x=(i*17+t*13)%400-50,y=66+sin(t+i)*3+i*3;
    for(let d of [-1,1])path(c,"#191226",x,y,x+4*d,y+sin(t*9+i)*3,x+2*d,y+1);
  }
  for(let x=0;x<320;x+=2){
    const y=125+sin(x*.055+t)*3+sin(x*.12-t*.8)*2;
    rect(c,ice+"12",x,y,2,16);
  }
  c.drawImage(stone.canvas,0,0);
  // One environmental motif per biome, always behind the combatants.
  if(zone===1 || zone===5){
    for(const x of [88,109,198,219]){
      for(let k=0;k<6;k++){
        let len=15+(k*29+x)%58;
        for(let y=0;y<len;y+=2){
          const px=x+(k-3)*3+sin(y*.2+k+t)*y*.065;
          rect(c,zone===1?"#bbede74a":"#293020",px,y+38,zone===1?1:2,2);
          if(zone===5&&y%10===0)rect(c,"#63783e",px-2,y+39,4,2);
        }
      }
    }
  }
  if(zone===3){
    for(const x of [85,196,307]){
      for(let j=0;j<9;j++){
        const u=x+j*3,h=8+(j*17+x)%23;
        path(c,"#99d9ee",u,51,u+3,51,u+1,51+h);
        rect(c,"#dbf6ff",u,51,1,h/2);
      }
    }
  }
  if(zone===4||zone===7){
    for(const x of [98,208]){
      const tint=zone===4?"#892578":"#b82938";
      path(c,tint,x-8,56,x+8,56,x+8,101,x,111,x-8,101);
      path(c,"#ffcf76",x,66,x+6,80,x,95,x-6,80);
      path(c,tint,x,70,x+4,80,x,91,x-4,80);
    }
  }
  scroll(c,tiles,cam);
  if(zone===2||zone===7){
    for(let i=0;i<28;i++){
      const x=(i*71+320-round(cam)%320)%320;
      rect(c,"#ff4d22",x,151+i%3*9,4+2*sin(t*4+i),1);
      glow(c,x,151+i%3*9,9,"#fc3815",.3);
    }
  }
  for(let x of [43,263]){
    const f=sin(t*7+x)*.08+cos(t*11)*.07;
    rect(c,"#111023",x-3,105,7,36);
    rect(c,"#594354",x-2,105,2,34);
    for(let j=0;j<4;j++)rect(c,"#151122",x-9+j,103+j*2,19-2*j,2);
    rect(c,"#9c6657",x-9,104,19,1);
    glow(c,x,99,37,dawn,.5+f);
    glow(c,x,101,15,"#ff9824",.74);
    for(let j=-5;j<=5;j++){
      const h=round(11-Math.abs(j)+sin(t*12+j*.7)*3+cos(t*17+j)*2);
      rect(c,"#ff7026",x+j,103-h,1,h);
      rect(c,"#ffca43",x+j,104-h*.73,1,h*.73);
      if(Math.abs(j)<4)rect(c,"#fffbc6",x+j,104-h*.48,1,h*.48);
    }
    for(let i=0;i<12;i++)rect(c,"#ffcb61",x+sin(i*18+t*2)*7,100-(i*13+t*15)%32,1,1);
    glow(c,x,142,19,"#ff8432",.26+f);
  }
  for(let i=0;i<75;i++){
    const x=(320+i*87+sin(i*32+t*.8)*12)%320;
    const y=(i*47+t*(zone===3?15:-8)+1800000)%180;
    rect(c,(zone===3?moon:ice)+(i%3?"75":"dd"),x,y,1,i%7===0?2:1);
  }
  if(zone===6 && t%6<.14)rect(c,"#d8edff44",0,0,320,180);
  const shade=c.createLinearGradient(0,0,0,180);
  shade.addColorStop(0,"#070516da");shade.addColorStop(.35,"#09071910");
  shade.addColorStop(.83,"#07051425");shade.addColorStop(1,"#060516fa");
  rect(c,shade,0,0,320,180);
  if(boss){
    glow(c,225,128,66,"#ff2844",.38);
    rect(c,"#49001927",0,0,320,180);
  }
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(c.canvas,dx,dy,640,360);
}
