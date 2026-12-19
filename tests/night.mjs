import assert from 'node:assert/strict';
import {newGame,sanitizeState,grantOffline,performPrestige,computeDerived} from '../js/state.js';
import {weave,realm,legacy,tier,mastery,linked,goal,earnNight,march,stalled,gift,imprint} from '../js/night.js';
import {allies,spells,deck,library,formation,recruit,study,unitIds} from '../js/scrolls.js';
import {monsterFor} from '../js/data.js';
import {credit} from '../js/eternity.js';
import {recycle} from '../js/smithing.js';
import * as combat from '../js/combat.js';

const old=Math.random;
Math.random=()=>.91;
try{
  const legacySave=sanitizeState({hero:{},stats:{kills:1600,bossKills:14},floor:29,bestFloor:51});
  assert.equal(legacySave.echo.essence,1810);
  assert.equal(tier(legacySave.echo),2);
  assert.equal(legacySave.party.unlocked.void,true);
  assert(!legacySave.party.unlocked.ronin);
  assert.equal(legacy({chosen:7,gifts:[0,-3,999]}).chosen,-1);
  assert.deepEqual(library({pages:[1],pins:[99,0,-7]}).pins,[-1,-1,-1]);
  assert.equal(spells.length,111);
  assert.equal(allies.length,36);
  const encounter=newGame();
  encounter.floor=31;
  earnNight(encounter,monsterFor(35,0));
  assert.equal(encounter.echo.trials,0);
  const s=newGame();
  for(let z=0;z<7;z++){
    s.floor=z*5+1;
    for(let n=0;n<36;n++){
      const mob=monsterFor(s.floor,0);
      credit(s,mob);
      study(s,mob);
    }
    s.floor=(z+1)*5;
    const king=monsterFor(s.floor,0);
    credit(s,king);study(s,king);earnNight(s,king,4.25);
  }
  assert(s.tome.pages.slice(0,21).every(Boolean));
  assert.equal(s.echo.trials,1);
  assert.equal(s.echo.seals[0],1);
  earnNight(s,monsterFor(35,0));
  assert.equal(s.echo.trials,1);
  s.floor=40;s.echo.route=3;
  earnNight(s,monsterFor(40,0));s.echo.route=1;
  earnNight(s,monsterFor(40,0));
  assert.equal(gift(s,3),1);
  assert.equal(gift(s,1),0);
  for(let f=45;f<=70;f+=5){
    s.floor=f;
    earnNight(s,monsterFor(f,0));
  }
  assert.equal(s.echo.trials,2);
  assert.equal(imprint(s.echo),1);
  s.floor=71;
  assert.equal(gift(s,1),0);
  assert.equal(s.echo.seals[1],1);
  assert(realm(105).twin>=0);
  assert(weave(s,monsterFor(71,0)).atk>0);
  assert(new Set(Array.from({length:70},(_,i)=>realm(36+i*5).law)).size===7);
  for(const id of ['vera','irene','kai'])s.party.unlocked[id]=true;
  s.bestFloor=76;recruit(s);
  assert(unitIds.slice(0,12).every(id=>s.party.unlocked[id]));
  s.party.active=['vera','irene','kai'];
  for(let i=0;i<60;i++)study(s,monsterFor(71,0));
  assert(s.tome.pages.slice(0,33).every(Boolean));
  assert(s.tome.favor[0]>s.tome.favor[11]);
  s.tome.pins=[0,10,14];
  assert.deepEqual(deck(s),s.tome.pins);
  s.atlas.auto=false; // Classic encounter-based formation
  formation(s);
  assert.deepEqual(s.party.active,['ranger','void','smith']);
  s.floor=75;formation(s);
  assert.deepEqual(s.party.active,['frost','ronin','engineer']);
  s.tome.rotate=false;s.floor=71;formation(s);
  assert.deepEqual(s.party.active,['frost','ronin','engineer']);
  s.frontier=72;s.eternal.mode='bond';s.echo.chosen=0;s.eternal.pets[15]=0;
  assert.equal(goal(s).i,15);assert.equal(march(s),16);
  s.eternal.pets[15]=1;s.eternal.artifact[59]=1;
  assert.equal(linked(s),0);
  s.eternal.mode='study';s.tome.teach=5;
  assert.equal(march(s),10);
  s.floor=10;study(s,monsterFor(10,0));assert.equal(s.tome.teach,-1);
  assert.equal(march(s),72);
  s.floor=71;stalled(s,true);assert.equal(s.echo.reason,1);assert.equal(march(s),72);
  s.stayFloor=true;assert.equal(march(s),71);
  s.forge.recycle=3;
  const before=s.echo.essence;
  assert(!recycle(s,{rarity:1,locked:true}));
  assert(recycle(s,{rarity:1}));assert(s.echo.essence>before);
  const saved=sanitizeState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(saved.echo.seals,s.echo.seals);
  assert.deepEqual(saved.tome.pins,s.tome.pins);
  assert.deepEqual(saved.party.active,s.party.active);
  performPrestige(saved);
  assert.equal(saved.echo.essence,s.echo.essence);
  assert.equal(saved.echo.gifts.reduce((a,b)=>a+b),0);
  assert.equal(saved.tome.pages.filter(Boolean).length,33);
  const gate=newGame();
  gate.floor=55;
  study(gate,monsterFor(55,0));
  assert(gate.party.unlocked.engineer);
  assert(!gate.party.unlocked.ronin);
  gate.floor=75;
  study(gate,monsterFor(75,0));
  assert(gate.party.unlocked.ronin);

  const fights=newGame();
  fights.stayFloor=true;fights.floor=fights.bestFloor=fights.frontier=105;
  fights.upgrades.hp=500000;fights.upgrades.atk=500;fights.echo.essence=400000;
  fights.tome.pages.fill(1);fights.tome.pins=[6,19,14];
  fights.eternal.souls.fill(1100);fights.eternal.pets.fill(1);fights.eternal.artifact.fill(1);
  recruit(fights);
  for(let id=0;id<5;id++){
    fights.echo.chosen=id;
    const hits=[];
    computeDerived(fights);fights.hero.hpNow=fights.hero.maxHp;
    combat.init(fights,{onEvent:(type,p)=>{if(p.dmg>0)hits.push([type,p])}});
    for(let j=0;j<750;j++)combat.update(1/60);
    for(const type of ['grimoire','assist','ancestral','harmony'])assert(hits.some(([name])=>name===type),type);
    assert(hits.some(([type,p])=>type==='harmony'&&p.link===id));
  }
  const expedition=newGame();
  expedition.eternal.mode='study';expedition.tome.teach=1;
  const report=grantOffline(expedition,28800);
  assert(report.kills>50);assert(expedition.tome.pages[1]);assert.equal(expedition.tome.teach,-1);
  assert(report.summary.night.pages>=3);assert(report.summary.night.essence>0);
  assert(expedition.echo.memory.away);
  assert(!expedition.echo.recordAt);
  const full=newGame();
  full.echo.essence=410000;full.tome.pages.fill(100);
  for(const key of ['pets','souls','shiny','artifact','odd','wild','relic'])full.eternal[key].fill(1250);
  full.eternal.time=6000000;full.eternal.zone.fill(60000);full.eternal.bosses=8000;
  full.floor=full.frontier=full.bestFloor=95;
  full.upgrades.atk=10000;full.upgrades.hp=10000;
  const high=mastery(full.echo);
  for(let j=0;j<3;j++){
    const result=grantOffline(full,28800);
    assert.equal(result.summary.book.total,708);
  }
  assert(mastery(full.echo)>high);
  console.log('Night: legacy spells and allies, 5 resonance casts, changing worlds, seal integrity, saves and offline growth passed');
}finally{Math.random=old}
