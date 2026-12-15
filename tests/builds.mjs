import assert from 'node:assert/strict';
import {newGame,sanitizeState,computeDerived,exportSaveString,importSaveString,performPrestige} from '../js/state.js';
import {learn,spare,build,trees,discover} from '../js/builds.js';
import {rollItem,uniqueById} from '../js/data.js';
import * as combat from '../js/combat.js';

const s=newGame();
assert.equal(spare(s),1);
assert.ok(learn(s,'sun'));
assert.ok(!learn(s,'bolt'));
assert.ok(!learn(s,'sun'));
s.bestFloor=s.floor=20;
for(const key of ['sun','sun','wall','wall'])assert.ok(learn(s,key));
assert.ok(!learn(s,'thorn'));
s.job='oracle';
assert.equal(spare(s),5);
assert.ok(learn(s,'ice'));
assert.ok(learn(s,'reset'));
assert.equal(s.paths.sun,3);
assert.equal(build(s).sun,undefined);
assert.deepEqual(sanitizeState({hero:{},paths:{ice:20,sun:-1,bolt:2}}).paths,{ice:1});

function play(state,seconds,boss=false){
  const events=[];
  combat.init(state,{onEvent:(type,p)=>events.push({type,...p})});
  if(boss)combat.triggerBossRush();
  for(let i=0;i<seconds*60;i++)combat.update(1/60);
  return events;
}
function hero(...items){
  const state=newGame();
  state.floor=state.bestFloor=20;
  state.upgrades.hp=3000;
  state.upgrades.atk=85;
  for(const id of items){
    const u=uniqueById(id);
    state.equipped[u.slot]={slot:u.slot,uniqueId:id,rarity:3,stats:{},uid:id,name:u.name};
  }
  computeDerived(state);
  state.hero.hpNow=state.hero.maxHp;
  return state;
}

const rand=Math.random;
try{
  Math.random=()=>.42;
  s.focusSet='winter';
  const setItem=rollItem(20,true,s.focusSet);
  assert.equal(setItem.setId,'winter');
  s.inventory.push(setItem);
  assert.ok(discover(s,setItem));
  assert.ok(!discover(s,setItem));
  const restored=importSaveString(exportSaveString(s));
  assert.deepEqual(restored.paths,s.paths);
  assert.equal(restored.inventory[0].setId,'winter');
  performPrestige(restored);
  assert.deepEqual(restored.collection,s.collection);
  assert.equal(restored.focusSet,'winter');

  for(const [job,list] of Object.entries(trees))for(const [key] of list){
    const state=hero();
    state.job=job;
    for(let i=0;i<3;i++)assert.ok(learn(state,key));
    computeDerived(state);
    if(key==='wall')state.hero.hpNow=1;
    if(key==='blade')state.upgrades.atk=740;
    computeDerived(state);
    const events=play(state,18);
    assert.ok(events.some(e=>e.proc===key),key);
  }
  for(const [setId,proc] of Object.entries({winter:'ice',dawn:'sun',ember:'lava',raven:'echo'})){
    const state=hero();
    for(const slot of Object.keys(state.equipped))state.equipped[slot]={...setItem,slot,setId};
    assert.ok(play(state,7).some(e=>e.proc===proc),setId);
  }
  const phoenix=hero('phoenix');
  phoenix.hero.hpNow=1;
  assert.equal(play(phoenix,6).filter(e=>e.proc==='phoenix').length,1);
  assert.ok(phoenix.hero.hpNow>phoenix.hero.maxHp*.5);
  const lightning=hero('tempest');
  lightning.hero.critChance=.5;
  assert.equal(play(lightning,2).filter(e=>e.proc==='bolt').length,3);
  const allies=hero('harvester','glacier','lich');
  allies.hero.atk=1e7;
  allies.dryBoss=4;
  const events=play(allies,8,true);
  const drop=events.find(e=>e.type==='drop');
  assert.ok(drop.item.uniqueId&&drop.first);
  assert.equal(allies.dryBoss,0);
  for(const id of ['ice','blood','bones'])assert.ok(events.some(e=>e.proc===id),id);
  const filtered=hero();
  filtered.hero.atk=1e7;
  filtered.lootFilter.autoSellBelow=3;
  filtered.focusSet='dawn';
  play(filtered,3,true);
  assert.equal(filtered.inventory[0].setId,'dawn');
  assert.equal(filtered.dryBoss,1);
}finally{Math.random=rand}
console.log('All branches, set bonuses, relics, protection, guarantee and persistence passed');
