// Origin: original generated artwork for Ember Abyss. Top-left pixel coordinates,
// row major. Coordinates refer to these WebP sheets, not a particular engine.
export const sheets={
  crew0:{x:[0,358,706,1076,1448],y:[0,343,707,1086],facing:'right',pivot:[.5,.97]},
  crew1:{x:[0,350,723,1075,1448],y:[0,343,706,1086],facing:'right',pivot:[.5,.97]},
  crowns:{x:[0,348,724,1086,1448],y:[0,344,697,1086],facing:'left',pivot:[.5,.89]},
  runes:{x:[0,168,335,503,671,838,1006,1173,1341],y:[0,168,335,503,670,838,1005,1173],pivot:[.5,.5]}
};
for(let i=0;i<3;i++)sheets['realm'+i]={x:[0,836,1672],y:[0,470,941],pivot:[.5,.82]};
export const file=key=>new URL('./'+key+'.webp',import.meta.url).href;
export function rect(key,id,inset=0){
  const {x,y}=sheets[key],n=x.length-1,col=id%n,row=Math.floor(id/n);
  return [x[col]+inset,y[row]+inset,x[col+1]-x[col]-inset*2,y[row+1]-y[row]-inset*2];
}
