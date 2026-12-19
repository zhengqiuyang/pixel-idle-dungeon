import {drawRecruit} from './poses.js';
import {cels} from '../assets/orbit/cels.js';
import {source,load} from './resources.js';

// Full silhouettes, in the same order as scrolls.allies. The paintings are
// unevenly spaced. Use their actual edges and place every pair of feet at y.
const bounds=[
  [12,515,414,995],[505,512,975,997],[1024,593,1506,995],
  [9,7,404,386],[433,12,784,386],[842,19,1242,386],
  [2,395,386,806],[402,406,811,804],[830,389,1249,803],
  [2,814,384,1239],[408,815,821,1240],[834,814,1245,1243],
  [7,1,359,342],[372,5,705,343],[766,45,1076,339],[1107,19,1431,339],
  [12,372,322,708],[366,360,706,706],[755,373,1029,703],[1092,360,1418,704],
  [9,732,331,1071],[368,724,688,1070],[721,735,1050,1067],[1091,723,1438,1068],
  [13,14,333,344],[366,0,713,344],[770,0,1074,344],[1100,0,1418,344],
  [11,364,352,709],[366,368,724,703],[734,362,1057,710],[1091,367,1437,710],
  [8,715,352,1075],[360,720,711,1078],[725,732,1077,1077],[1092,719,1437,1086]
];
export const allyFrames=bounds.map(([l,t,r,b],i)=>({
  key:i<3?'eclipse/court':i<12?'eternal/roster':i<24?'atlas/crew0':'atlas/crew1',
  rect:[l,t,r-l,b-t]
}));

export const sheetOf=i=>i<12?0:i<24?1:2;
export function pose(i,t){
  if(t<0||t>=.72)return -1;
  const windup=.115+(i%4)*.024;
  return t<windup?0:t<windup+.18?1:t<.59?2:-1;
}
export function drawAlly(c,i,x,y,size,action=-1){
  let {key,rect}=allyFrames[i],img=source(key);
  if(i<3&&(action===0||action===1)&&drawRecruit(c,i,x,y,size,action))return;
  if(action>=0&&i>=3){
    const n=sheetOf(i),art='act'+n+action;
    const sprite=source('orbit/'+art);
    if(sprite.naturalWidth&&cels[art]){
      img=sprite;rect=cels[art][i<12?i-3:i%12];
      size*=action===1?1.18:1.05;
    }
  }
  if(!img.naturalWidth)return;
  const w=rect[2],h=rect[3],scale=size/Math.max(w,h);
  c.imageSmoothingEnabled=true;
  c.drawImage(img,...rect,x-w*scale/2,y-h*scale,w*scale,h*scale);
}

// Unrecruited allies can be previewed in the tavern before the optional
// sheets finish downloading. Reuse the same decoded sheet as the battlefield.
export function portrait(i){
  const cell=document.createElement('canvas');
  cell.width=cell.height=256;
  cell.className='n-ico';
  cell.dataset.ally=i;
  const {key}=allyFrames[i];
  const paint=()=>drawAlly(cell.getContext('2d'),i,128,252,248);
  if(source(key).naturalWidth)paint();
  else load(key).then(paint,()=>{});
  return cell;
}
