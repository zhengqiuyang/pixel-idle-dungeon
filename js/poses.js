import {source} from './resources.js';
import {cueAge} from './cinema.js';

// Last field masks adjacent silhouettes where the painter crossed a cell edge.
export const windup={
  goblinKing:[0,150,531,338,334,186],
  boneLord:[514,0,510,494,488,180,[514,0,1024,0,1024,494,535,494,535,150,514,150]],
  golem:[1040,0,496,493,483,171],
  vera:[0,488,454,528,503,94], irene:[462,500,552,518,491,112], kai:[1018,600,518,410,387,99],
  slime:[0,0,443,421,404,90], bat:[445,0,438,422,414,92],
  goblin:[890,0,443,418,400,120], skeleton:[1335,0,439,417,402,125],
  mushroom:[0,438,440,449,425,99], gargoyle:[445,438,437,449,425,117],
  imp:[890,438,435,449,425,90], ghost:[1332,421,442,466,451,106]
};
export const strike={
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
// Use the same masked poses in reserve regiments and in the commander's preview.
export function drawRecruit(c,i,x,y,size,action){
  const img=source('eclipse/'+(action===0?'prepare':'release'));
  if(!img.naturalWidth)return false;
  const key=['vera','irene','kai'][i],frame=[...(action===0?windup:strike)[key]];
  frame[5]=size*frame[2]/Math.max(frame[2],frame[3])*(action===1?1.15:1);
  draw(c,img,frame,x,y,0);
  return true;
}
export function draw(c,img,frame,x,y,flash) {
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
