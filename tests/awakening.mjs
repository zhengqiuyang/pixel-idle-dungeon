import assert from 'node:assert/strict';
import * as combat from '../js/combat.js';
import {newGame,computeDerived,sanitizeState,performPrestige} from '../js/state.js';
import {chapters,forms,chapter,trophies} from '../js/chapters.js';
import {monsterFor} from '../js/data.js';

const events=[];
const init=s=>{
  events.length=0;
  combat.init(s,{onEvent:(type,p)=>events.push({type,...p})});
};
function until(check,max=3000){
  for(let i=0;i<max;i++){
    combat.update(1/60);
    if(check(combat.guardState()))return;
  }
  assert.fail('Timeout '+JSON.stringify(events.slice(-3)));
}
function state(floor,index=0){
  const s=newGame();
  s.floor=s.bestFloor=s.frontier=floor;
  s.killsOnFloor=index;
  s.upgrades.hp=50000;
  computeDerived(s);
  s.hero.hpNow=s.hero.maxHp;
  return s;
}
const count=type=>events.filter(e=>e.type===type).length;
const original=Math.random;
try{
  for(const c of chapters){
    const floor=5*(c.i+1);
    assert.equal(monsterFor(floor,0).name,c.boss);
    assert.equal(chapter(floor+35),c);
    const s=state(floor);
    init(s);
    until(g=>g.exposed);
    assert.equal(combat.guardState().move,c.moves[0]);
    until(()=>count('bossArt'));
    assert.equal(events.find(e=>e.type==='bossArt').id,c.id);
  }
  Math.random=()=>.05;
  for(const c of chapters){
    const s=state(5*(c.i+1));
    s.hero.atk=1e9;
    s.stayFloor=true;
    init(s);
    until(()=>s.stats.bossKills===1);
    const u=trophies[c.i];
    assert.equal(s.inventory[0].uniqueId,u.id);
    assert.ok(s.collection.includes(u.id));
    s.equipped[u.slot]=s.inventory.pop();
    assert.equal(sanitizeState(s).equipped[u.slot].uniqueId,u.id);
    until(g=>g.active);
    assert.ok(combat.guardState().boss);
  }
  Math.random=original;
  for(const job of Object.keys(forms)){
    const s=state(15);
    s.job=job;s.spirit=100;s.autoSpirit=false;
    init(s);
    until(g=>g.active);
    assert.ok(combat.awaken());
    assert.ok(!combat.awaken());
    until(g=>g.awake>0);
    assert.equal(s.spirit,0);
    assert.equal(count('nova'),1);
    assert.equal(combat.guardState().spiritJob,job);
    if(job==='oracle')assert.equal(combat.guardState().freeze,3);
    if(job==='knight')assert.equal(count('barrier'),1);
  }
  for(const [roll,id] of [[.1,'thief'],[.3,'raid'],[.54,'shrine'],[.7,'cache'],[.9,'rift']]){
    Math.random=()=>roll;
    const s=state(8,3);
    init(s);
    const size=id==='raid'?7:4;
    assert.equal(combat.guardState().eventId,id);
    assert.equal(combat.guardState().ranks.length,size-1);
    if(id==='shrine')until(g=>g.awake>0);
    s.hero.atk=1e8;
    until(()=>s.stats.kills>=size);
    assert.equal(s.stats.kills,size);
    assert.equal(count('flankKill'),size-1);
    if(id==='raid')assert.equal(s.floor,9);
    if(id==='rift')assert.equal(s.inventory.length,size);
    if(id==='cache')assert.ok(s.inventory.some(it=>it.rarity>=2));
    if(id==='thief'){
      assert.equal(count('plunder'),1);
      assert.equal(s.inventory.filter(it=>it.rarity>=2).length,3);
      assert.equal(s.dryBoss,0);
    }
  }
  Math.random=()=>.18;
  const slow=state(13,3);
  init(slow);
  until(()=>count('escaped'));
  assert.ok(count('volley')>0);
  assert.equal(combat.guardState().thief,0);
  assert.equal(count('plunder'),0);

  // Force promotion while rear units remain alive, then run a full cycle.
  Math.random=()=>.51;
  const s=state(1);
  s.hero.atk=38;
  init(s);
  until(()=>s.killsOnFloor===1);
  assert.equal(combat.guardState().ranks.length,1);
  assert.ok(combat.guardState().ranks[0].hp<30);
  s.upgrades.atk=10000000;computeDerived(s);
  until(()=>s.floor===36,40000);
  assert.equal(s.stats.bossKills,7);
  assert.equal(s.stats.kills,287);
  assert.equal(s.frontier,36);
  assert.equal(s.killsOnFloor,0);
  assert.equal(sanitizeState({...s,autoSpirit:false}).autoSpirit,false);
  performPrestige(s);
  assert.equal(s.frontier,s.floor);
  assert.equal(s.spirit,0);
  const legacy=sanitizeState({floor:17,bestFloor:30,hero:{}});
  assert.equal(legacy.frontier,17);
  assert.equal(legacy.autoSpirit,true);
}finally{Math.random=original}
console.log('Seven chapters, four awakenings, encounters, promotion, 287 kills, migration and prestige passed');
