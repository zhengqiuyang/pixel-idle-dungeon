import assert from 'node:assert/strict';
import {newGame} from '../js/state.js';
import {firstScene,meter} from '../js/loading.js';
import {source,load,available,parallel} from '../js/resources.js';

const fresh=newGame();
const initial=firstScene(fresh);
for(const key of ['atlas/realm0','eclipse/move-knight','eclipse/wounds','eclipse/beasts','eclipse/city','eclipse/title','eclipse/invocations']){
  assert(initial.includes(key),key);
}
assert(!initial.includes('atlas/crew1')&&!initial.includes('atlas/realm2'));

// The fourth encounter can open on a shrine or a treasure goblin.
const event=firstScene({...fresh,killsOnFloor:3});
for(const key of ['eclipse/ascended','eclipse/awaken','eclipse/monarchs'])assert(event.includes(key),key);

const saved=newGame();
saved.floor=105;saved.job='shade';saved.atlas.lock=10;saved.atlas.zones[10].progress=4;
saved.eternal.time=250000;saved.eternal.pets[34]=300;saved.eternal.souls[6]=700;
saved.party.unlocked.lyra=saved.party.unlocked.irene=true;
saved.tome.pages[108]=1;
const restored=firstScene(saved);
for(const key of ['atlas/crew1','atlas/crowns','atlas/runes','eclipse/court','eclipse/move-shade','atlas/realm2','eternal/kings2','eternal/familiars2','eternal/regalia']){
  assert(restored.includes(key),key);
}
assert(!restored.includes('eclipse/move-knight'));
assert.equal(new Set(restored).size,restored.length);

const readings=[];
const count=meter(['a','b'],(n,done)=>readings.push([n,done]));
count('a',.8);count('a',.2);count('b',1);count('a',1);count('b',1);
assert.deepEqual(readings,[[26,0],[60,1],[66,2]]); // final step belongs to reveal()
let live=0,peak=0;
await parallel(initial,3,async()=>{peak=Math.max(peak,++live);await Promise.resolve();live--});
assert.equal(peak,3);assert.equal(live,0);

// Holding decode must hold the gate even after the final network byte.
// A duplicate consumer shares both the download and the processed image.
const original=globalThis.fetch;
let release,decoding,requests=0,processed=0;
const started=new Promise(resolve=>{decoding=resolve});
const gate=new Promise(resolve=>{release=resolve});
try{
  globalThis.document=new EventTarget();
  globalThis.Image=class {
    naturalWidth=0;
    async decode(){decoding();await gate;this.naturalWidth=128}
  };
  globalThis.fetch=async()=>{requests++;return new Response('sheet')};
  const img=source('example',sheet=>{assert.equal(sheet,img);processed++});
  const first=load('example'),second=load('example');
  await started;
  assert(!available('example'));assert.equal(processed,0);
  release();await Promise.all([first,second]);
  assert(available('example'));assert.equal(processed,1);assert.equal(requests,1);
  assert.equal(source('example'),img);
}finally{
  globalThis.fetch=original;
  delete globalThis.Image;
  delete globalThis.document;
}
console.log('Loading: fresh and saved scenes, monotonic progress, bounded queue, shared decode and postprocessing passed');
