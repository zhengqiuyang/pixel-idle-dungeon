import assert from 'node:assert/strict';
import {newGame,sanitizeState,grantOffline,performPrestige,computeDerived} from '../js/state.js';
import {lands,atlas,advanceZone,current,goals,route,pairing,reactions,ultimates} from '../js/atlas.js';
import {spells,unitIds,recruit,study,deck,dispatch,crews,pace,cooldown,formation,presets,synergy} from '../js/scrolls.js';
import {rect,sheets} from '../assets/atlas/frames.js';
import {monsterFor} from '../js/data.js';
import {weave} from '../js/night.js';
import * as combat from '../js/combat.js';

const old=Math.random;
Math.random=()=>.68;
try{
  const bad=atlas({zones:[{wins:1},{wins:-4}],lock:44,cursor:-1,relics:[0,1,0],squads:[{ticks:Infinity,pinned:37}]});
  assert.deepEqual(bad.relics,[0]);assert.equal(bad.lock,-1);assert.equal(bad.squads[0].ticks,0);
  const s=newGame();
  assert.equal(lands.length,12);
  assert.equal(new Set(spells.map(x=>x.name)).size,111);
  assert.equal(new Set(unitIds).size,36);
  assert(spells.every(x=>x.tone&&[0,1,2].includes(x.slot)&&x.name));
  for(const [key,{x,y}] of Object.entries(sheets)){
    for(let id=0;id<(x.length-1)*(y.length-1);id++){
      const [u,v,w,h]=rect(key,id);
      assert(w>0&&h>0&&u+w<=x.at(-1)&&v+h<=y.at(-1));
    }
  }
  for(let i=0;i<lands.length;i++){
    // Neither fixed stance may dead-end, even without matching partners.
    for(const choice of [-1,0,1]){
      const p=atlas().zones[i];p.route=choice;
      while(p.progress<goals[i]&&p.kills<120)advanceZone(i,p,route(i,p),false,0);
      assert.equal(p.progress,goals[i],lands[i][0]+' '+choice);
    }
    assert.equal(current(s),i);
    s.floor=1;
    for(let n=0;n<40;n++)study(s,weave(s,monsterFor(1,n%10)));
    assert(s.party.unlocked[unitIds[12+i*2]]);
    s.floor=5;
    const boss=weave(s,monsterFor(5,0));
    assert(boss.secret);assert.equal(boss.name,lands[i][1]);
    study(s,boss);
    assert(s.party.unlocked[unitIds[13+i*2]]);
    assert.equal(s.atlas.zones[i].wins,1);
    assert.equal(s.atlas.zones[i].progress,0);
    assert(s.tome.pages.slice(57+i*4,61+i*4).every(Boolean));
    if(i%2)assert.equal(s.tome.pages[105+Math.floor(i/2)],1);
  }
  assert.equal(current(s),0);assert.deepEqual(s.atlas.relics,[0,1]);
  s.atlas.lock=7;s.eternal.mode='study';s.tome.teach=105;
  assert.equal(current(s),0);
  s.atlas.zones[0].wins++;
  assert.equal(current(s),1);
  s.tome.teach=-1;assert.equal(current(s),7);
  const mob=weave(s,monsterFor(1,0)),before=s.atlas.zones[7].kills;
  s.atlas.lock=2;study(s,mob);assert.equal(s.atlas.zones[7].kills,before+1);
  s.bestFloor=80;recruit(s);
  unitIds.slice(0,3).forEach(id=>s.party.unlocked[id]=true);
  for(let z=0;z<7;z++){
    s.floor=z*5+1;
    for(let i=0;i<40;i++)study(s,monsterFor(s.floor,i%10));
    s.floor+=4;study(s,monsterFor(s.floor,0));
  }
  assert(s.tome.pages.every(Boolean));
  for(const [i,[,team]] of presets.entries())assert.equal(synergy([...team].reverse()),i);
  for(const [i,[[x,y]]] of reactions.entries())assert.equal(pairing(y,x),i);
  s.atlas.lock=0;formation(s);
  assert.equal(synergy(s.party.active.map(id=>unitIds.indexOf(id))),1);
  s.tome.pins=[105,106,108];assert.deepEqual(deck(s),s.tome.pins);
  s.tome.pages[105]=4;
  const normal=cooldown(s,spells[105]);
  s.tome.branch[105]=1;assert(cooldown(s,spells[105])<normal);
  s.atlas.squads[0].pinned=26;s.atlas.squads[0].mates=[27,28];
  s.atlas.squads[1].pinned=26;
  const groups=crews(s),members=groups.flat();
  assert.equal(new Set(members).size,12);assert.deepEqual(groups[0],[26,27,28]);
  assert(members.every(i=>!s.party.active.includes(unitIds[i])));
  const q=s.atlas.squads[0];q.follow=false;
  const time=60/pace(s,q,groups[0]);
  dispatch(s,time*.75);assert.equal(q.trips,0);
  dispatch(s,time*.25);assert.equal(q.trips,1);
  q.pause=true;dispatch(s,120);assert.equal(q.trips,1);
  assert(s.forge.ore>0&&s.echo.essence>0);
  const save=sanitizeState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(save.atlas,s.atlas);assert.deepEqual(save.tome.branch,s.tome.branch);
  performPrestige(save);assert.deepEqual(save.atlas,s.atlas);
  const offline=newGame();offline.atlas.pursue=25;
  assert.equal(current(offline),6);
  const report=grantOffline(offline,28800);
  assert(offline.party.unlocked.pyre);assert.equal(offline.atlas.pursue,-1);
  assert(report.summary.night.crowns>0&&report.summary.night.trips>0);
  assert(report.expeditionOre>0);
  // Verify actual cast effects and all twelve telegraphed moves without a renderer.
  for(let i=0;i<12;i++){
    const duel=newGame();
    duel.floor=duel.bestFloor=duel.frontier=35;duel.stayFloor=true;duel.atlas.lock=i;
    duel.upgrades.hp=1e6;duel.atlas.zones[i].progress=goals[i];
    computeDerived(duel);duel.hero.hpNow=duel.hero.maxHp;
    const moves=[];
    combat.init(duel,{onEvent:(type,p)=>{if(type==='bossArt')moves.push(p.move)}});
    for(let n=0;n<600;n++)combat.update(1/60);
    assert(moves.includes(ultimates[i][0]),lands[i][0]);
  }
  const chain=newGame();chain.floor=35;chain.stayFloor=true;chain.upgrades.hp=1e5;
  chain.tome.pages[6]=chain.tome.pages[10]=1;chain.tome.pins=[6,10,-1];
  computeDerived(chain);chain.hero.hpNow=chain.hero.maxHp;
  combat.init(chain,{});
  for(let n=0;n<300;n++)combat.update(1/60);
  assert(chain.atlas.mixes[0]>0);
  console.log('Atlas: 36 routes, 12 boss moves, 111 skills, 36 heroes, reactions, parties, offline rewards and saves passed');
}finally{Math.random=old}
