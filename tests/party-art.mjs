import assert from 'node:assert/strict';
import {newGame} from '../js/state.js';
import {unitIds} from '../js/scrolls.js';
import {firstScene} from '../js/loading.js';
import {source} from '../js/resources.js';
import {allyFrames,drawAlly,portrait} from '../js/party-art.js';

const dimensions={
  'eclipse/court':[1536,1024],'eternal/roster':[1254,1254],
  'atlas/crew0':[1448,1086],'atlas/crew1':[1448,1086]
};
const calls=[],ctx={drawImage:(...args)=>calls.push(args)};
globalThis.Image=class { naturalWidth=1 };
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas');
  return {dataset:{},getContext:()=>ctx};
}};
try{
  assert.equal(allyFrames.length,unitIds.length);
  const seen=new Set();
  for(const [i,id] of unitIds.entries()){
    const {key,rect}=allyFrames[i], [x,y,w,h]=rect;
    const [width,height]=dimensions[key];
    if(i<3)assert.equal(key,'eclipse/court');
    assert(x>=0&&y>=0&&x+w<=width&&y+h<=height,id);
    seen.add(key+':'+rect);
    const s=newGame();
    s.party.unlocked[id]=true;
    s.party.active=[id];
    assert(firstScene(s).includes(key),id);

    portrait(i);
    drawAlly(ctx,i,110,300,64);
    for(const [cx,foot] of [[128,252],[110,300]]){
      const [image,u,v,a,b,left,top,dw,dh]=calls.shift();
      assert.equal(image,source(key));
      assert.deepEqual([u,v,a,b],rect);
      assert.equal(left+dw/2,cx);
      assert.equal(top+dh,foot);
      assert(Math.abs(dw/dh-w/h)<1e-6);
    }
  }
  assert.equal(seen.size,unitIds.length);
}finally{
  delete globalThis.Image;
  delete globalThis.document;
}
console.log('All companion sheets, bounds, portrait and battlefield pivots passed');
