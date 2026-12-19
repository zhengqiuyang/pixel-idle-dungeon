import assert from 'node:assert/strict';
import {newGame,computeDerived,grantOffline,performPrestige,sanitizeState,
  exportSaveString,importSaveString} from '../js/state.js';
import {chooseMove,moves,schools,mastery,stars,potency,spiritTier} from '../js/techniques.js';
import {expedition,snapshot} from '../js/pilot.js';
import {EVENTS} from '../js/narrative.js';
import {syncHeroSkillUnlocks} from '../js/skills.js';
import * as combat from '../js/combat.js';

function start(level=1){
  const s=newGame();
  s.hero.level=level;
  computeDerived(s);
  s.hero.hpNow=s.hero.maxHp;
  syncHeroSkillUnlocks(s);
  return s;
}

const s=start();
const pick=(from,scene={})=>chooseMove(s,from,scene).id;
assert.equal(pick('crack',{broken:true}),'sunder');
assert.equal(pick('crack',{crowd:true}),'rift');
assert.equal(pick('shield'),'rush');
assert.equal(pick('shield',{boss:true}),'briar');
assert.equal(pick('shield',{poison:true}),'grace');
assert.equal(pick('warcry',{crowd:true,hp:.35}),'reap');
assert.equal(pick('warcry',{crowd:true,hp:.36}),'pack');
assert.equal(pick('warcry',{hp:1}),'rewind');
s.hero.hpNow=20;
assert.equal(pick('crack',{crowd:true}),'drain');
s.pilot.fixed.crack='rift';
assert.equal(pick('crack'),'rift');
s.hero.hpNow=s.hero.maxHp;
s.pilot.style='collect';
s.practice={briar:4,rush:1};
assert.equal(pick('shield'),'grace');
assert.deepEqual([0,1,7,8,29,30].map(stars),[0,1,1,2,2,3]);

// Import an old save without a pilot. Existing gold is a reserve, preferences
// are type-checked, and arbitrary imported keys cannot grant permanent bonus.
assert.equal(sanitizeState({hero:{},gold:440}).pilot.reserve,440);
const restored=sanitizeState({...s,pilot:{style:'bad',fixed:{crack:'rift',shield:'reap'},reserve:-7,embers:'yes'},
  practice:{briar:-1,foo:45,rift:30},collection:['legend-head','legend-head','invalid']});
assert.deepEqual(restored.pilot.fixed,{crack:'rift'});
assert.equal(restored.pilot.style,'balanced');
assert.equal(restored.pilot.embers,false);
assert.equal(restored.pilot.reserve,0);
assert.deepEqual(restored.practice,{rift:30});
assert.equal(mastery(restored).bonus,12);
computeDerived(restored);
assert.equal(restored.hero.maxHp,112);
restored.floor=10;
assert(performPrestige(restored));
const save=importSaveString(exportSaveString(restored));
assert.deepEqual(save.practice,{rift:30});
assert.equal(save.pilot.fixed.crack,'rift');
assert.equal(mastery(save).bonus,12);

const off=start(2);
off.pilot.fixed.crack='drain';
assert.equal(grantOffline(off,59),null);
assert.equal(grantOffline(off,90).practice,3);
assert.deepEqual(off.practice,{drain:3});
off.pilot.enabled=false;
assert.equal(grantOffline(off,90).practice,0);
const capped=start(9);
const gain=grantOffline(capped,86400);
assert.equal(gain.practice,2880);
assert.equal(gain.stars,27);
assert.equal(gain.rank,96);
assert.equal(gain.learned,9);
assert.equal(gain.spirits,9);
assert.deepEqual([99,100,499,500,1999,2000].map(spiritTier),[0,1,1,2,2,3]);
assert.deepEqual([30,99,100,101,105,500,504,2001].map(potency),[1.5,1.5,3,1.5,3,3,3,3]);
assert.equal(mastery(importSaveString(exportSaveString(capped))).spirits,9);

const safeCombat={guardState:()=>({ready:false}),view:{phase:'fight'}};
const make=(s,actions={},engine=safeCombat)=>expedition(s,engine,actions,snapshot(s),()=>{});
const budget=start();
budget.gold=650;
budget.embers=1000;
budget.pilot.reserve=200;
const grow=make(budget);
grow.tick(1,true);
assert.equal(budget.gold,650);
budget.pilot.enabled=false;
grow.tick(1);
assert.equal(budget.gold,650);
budget.pilot.enabled=true;
grow.tick(1);
assert(budget.gold<650&&budget.gold>=200);
assert.equal(budget.embers,1000);
assert.equal(budget.paths.sun,1);

const outfit=start();
const old={uid:'old',slot:'weapon',stats:{atk:5},rarity:1};
const better={uid:'new',slot:'weapon',stats:{atk:20},rarity:2};
outfit.inventory=[better];
const equips=[];
const dresser=make(outfit,{equipItem(uid){equips.push(uid);return true}});
for(const flag of [{locked:true},{setId:'set'},{plus:1},{uniqueId:'rare'},{socket:0}]){
  outfit.equipped.weapon={...old,...flag};
  dresser.tick(1);
}
assert.deepEqual(equips,[]);
outfit.equipped.weapon=old;
dresser.tick(1);
assert.deepEqual(equips,['new']);
outfit.equipped.weapon={...old,setId:'dawn'};
outfit.inventory=[{...better,setId:'dawn',uid:'upgrade'},{...better,setId:'ember',stats:{atk:90}}];
dresser.tick(1);
assert.deepEqual(equips,['new','upgrade']);

const party=start();
party.gold=599;
party.stats.bossKills=1;
party.pilot.reserve=100;
const choices=[];
party.pendingRelics=[{id:'r',options:['keenFang']}];
party.pendingEvents=[{id:'e',eventId:EVENTS[0].id}];
const recruit=make(party,{
  recruitCompanion(id){party.gold-=500;party.party.unlocked[id]=true;choices.push(id);return true},
  pickRelic(id,key){party.pendingRelics.shift();choices.push(key);return true},
  resolveEvent(id,index){party.pendingEvents.shift();choices.push(EVENTS[0].choices[index].effect.type);return true}
});
recruit.tick(1);
assert.equal(party.gold,599);
assert.deepEqual(choices,['keenFang','buffAtk']);
party.gold++;
recruit.tick(1);
assert.equal(party.gold,100);
assert.equal(choices.at(-1),'vera');

// A failed push backs out to a normal wave, unless the player chose to stay.
const back=start(12);
back.floor=11;
const reached=[];
const retreat=make(back,{travel(n){reached.push(n);back.floor=n;return true}});
retreat.event('down');
retreat.event('kill');
retreat.event('down');
retreat.tick(1);
assert.deepEqual(reached,[]);
back.stayFloor=true;
retreat.event('down');
retreat.tick(1);
assert.deepEqual(reached,[]);
back.stayFloor=false;
retreat.tick(1);
assert.deepEqual(reached,[9]);

// Run all nine follow-ups through the live combat clock. A manual opener also
// gets its follow-up automatically, with only one mastery credit per cast.
for(const m of moves){
  const run=start(12);
  run.floor=20;
  run.upgrades.hp=5000;
  computeDerived(run);
  run.hero.hpNow=run.hero.maxHp;
  for(const id of schools)run.skills[id].tactic='manual';
  run.pilot.fixed[m.from]=m.id;
  const hits=[],movesSeen=[];
  combat.init(run,{onEvent(t,v){
    if(t==='technique')movesSeen.push(v);
    if(t==='techniqueHit')hits.push(v);
  }});
  for(let i=0;i<180&&!combat.guardState().active;i++)combat.update(1/60);
  assert(combat.castNow(m.from));
  for(let i=0;i<120;i++)combat.update(1/60);
  assert.deepEqual(movesSeen.map(a=>a.id),[m.id]);
  assert.equal(movesSeen[0].raised,true);
  assert.equal(mastery(run).used,1);
  if(!['grace','briar','rewind'].includes(m.id))assert(hits[0]?.dmg>0,m.id);
  if(m.id==='pack')assert.equal(hits.length,3);
}

const boss=start();
boss.floor=20;
boss.upgrades.hp=5000;
computeDerived(boss);
boss.hero.hpNow=boss.hero.maxHp;
let broken=0;
combat.init(boss,{onEvent(t,p){if(t==='counter'&&p.exposed)broken++}});
const parry=make(boss,{},combat);
for(let i=0;i<60*12&&!broken;i++){combat.update(1/60);parry.tick(1/60)}
assert(broken>0);

console.log('Auto tactics, nine follow-ups, boss counter, upgrades, safety, offline training and prestige passed');
