import assert from 'node:assert/strict';
import {newGame,sanitizeState,computeDerived,grantOffline,performPrestige,exportSaveString,importSaveString} from '../js/state.js';
import {monsterFor,depth} from '../js/data.js';
import {fresh,rank,census,power,volume,variant,credit,track,stage,squad,nextFloor,unitSkill,unlocked} from '../js/eternity.js';
import {expedition,snapshot} from '../js/pilot.js';
import {mountEternal} from '../js/eternal-ui.js';
import * as combat from '../js/combat.js';

const oldRandom=Math.random;
let seed=217;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
try{
  const s=newGame(),e=s.eternal;
  assert.equal(census(e).total,0);
  assert.equal(power(e),0);
  assert.equal(volume,708);
  const bad=fresh({mode:'__proto__',goal:{key:'prototype',i:1},souls:[-1,NaN,3.6],
    pets:[Infinity,0,'7'],pet:3,chief:42,wing:0,skin:0,title:3,time:-100,prestige:4});
  assert.equal(bad.mode,'smart');
  assert.equal(bad.goal,undefined);
  assert.equal(bad.souls[2],3);
  assert.deepEqual([bad.time,bad.pet,bad.chief,bad.prestige,bad.wing,bad.skin,bad.title],[0,-1,-1,0,-1,-1,-1]);

  const legacy=sanitizeState({hero:{},stats:{kills:1500,bossKills:35},gold:777});
  assert.equal(legacy.eternal.kills,1500);
  assert.equal(legacy.eternal.bosses,35);
  assert.equal(legacy.pilot.reserve,777);
  assert.equal(census(legacy.eternal).pets,0);
  assert.ok(rank(legacy.eternal)>0);

  const enemy=monsterFor(1,0);
  variant(s,enemy);
  credit(s,enemy);
  const egg=e.egg;
  assert(egg>=0);
  for(let i=0;i<4;i++)credit(s,enemy);
  assert.equal(e.pets[egg],1);
  assert.equal(e.wild[enemy.wild],5);
  assert.deepEqual(squad(e,'pets'),[egg]);
  const bonus=power(e);
  e.shiny[egg]=1;
  assert(power(e)>bonus);
  assert(unitSkill(e,'pets',egg).amount>1);
  e.pet=egg;
  for(let z=0;z<7;z++){
    s.floor=(z+1)*5;
    credit(s,monsterFor(s.floor,0));
    assert.equal(e.souls[z],10);
  }
  assert.equal(e.souls[7],10);

  // Exercise the mounted battle HUD. The first soul notification runs
  // after the kill, independently of opening the collection gallery.
  const element=()=>({
    children:[],dataset:{},style:{setProperty(){}},setAttribute(){},
    append(...items){this.children.push(...items)},
    replaceChildren(...items){this.children=items},
  });
  const frame=element(),battlefield={querySelector:q=>q==='.stage-frame'?frame:element()};
  globalThis.document={createElement:element,querySelector:element};
  try{
    const state=newGame();
    let recent;
    const pilot={report:()=>({recent,seconds:0})};
    const refresh=mountEternal(battlefield,{state,pilot});
    state.floor=5;
    for(const [pieces,form] of [[0,'幼体'],[49,'战将'],[199,'王者'],[999,'神临']]){
      state.eternal.souls[0]=pieces;
      credit(state,monsterFor(5,0),item=>{if(item.key==='souls')recent={...item,at:0}});
      refresh();
      const popup=frame.children[0].children[0];
      assert.equal(popup.children[1].children[0].textContent,'魂契 · '+form);
    }
    recent=null;
    refresh();
    assert.equal(frame.children[0].children.length,0);
  }finally{delete globalThis.document}
  assert.equal(census(e).champion,7);
  assert.deepEqual([9,10,50,200,1000].map(stage),[0,1,2,3,4]);
  e.time=86400;e.chief=7;
  assert.equal(rank(e),6);
  assert.equal(squad(e,'souls').length,3);
  assert.equal(squad(e,'souls')[0],7);
  assert(unlocked(e,'wings',0));
  e.wing=0;
  e.souls[3]=1000;
  assert.equal(census(e).souls,11);
  const bigger=power(e);
  assert(performPrestige(s));
  const copy=importSaveString(exportSaveString(s));
  assert.equal(power(copy.eternal),bigger);
  assert.equal(copy.eternal.pet,egg);
  assert.equal(copy.eternal.chief,7);
  assert.equal(copy.eternal.wing,0);
  assert.deepEqual(copy.eternal.souls,e.souls);

  const farm=newGame(),log=farm.eternal;
  farm.floor=farm.frontier=20;
  track(log,'artifact',15);
  assert.equal(nextFloor(farm),6);
  farm.floor=6;
  log.dry=80;log.duplicates[1]=4;
  credit(farm,monsterFor(6,0));
  assert.equal(log.artifact[15],1);
  assert.equal(log.goal,undefined);
  assert.equal(nextFloor(farm),20);
  track(log,'souls',2,50);
  assert.equal(nextFloor(farm),15);
  farm.stayFloor=true;
  assert.equal(nextFloor(farm),6);
  farm.stayFloor=false;farm.frontier=8;
  assert.equal(nextFloor(farm),8);
  assert.equal(depth(35),34);
  assert(depth(120)>depth(70)&&Number.isFinite(monsterFor(1e7,0).hp));

  const away=newGame();
  const result=grantOffline(away,288000);
  assert.equal(result.minutes,1440);
  assert(away.frontier>5&&result.summary.bosses>0);
  assert.equal(away.stats.kills,result.kills);
  assert.equal(away.stats.bossKills,result.summary.bosses);
  assert.equal(away.eternal.kills,result.kills);
  assert.equal(away.eternal.time,86400);
  assert.equal(result.summary.book.total,census(away.eternal).total);
  assert(result.items.length<=10);
  assert(away.hero.atk>10&&result.summary.firsts.length>0);
  const hunt=newGame();
  hunt.hero.level=20;
  hunt.upgrades.hp=200;hunt.upgrades.atk=80;
  hunt.floor=hunt.frontier=hunt.bestFloor=10;
  track(hunt.eternal,'souls',0,50);
  const summary=grantOffline(hunt,1800);
  assert(summary.summary.bosses>10&&hunt.eternal.souls[0]>=50);
  assert.equal(hunt.eternal.mode,'smart');
  assert.equal(hunt.eternal.goal,undefined);
  assert(hunt.frontier>=10);
  const stopped=newGame();
  stopped.stayFloor=true;
  grantOffline(stopped,300);
  assert.equal(stopped.floor,1);
  assert.equal(stopped.frontier,1);
  assert.equal(stopped.stats.bossKills,0);

  const test=newGame();
  test.floor=test.frontier=15;test.stayFloor=true;
  test.eternal.pets[4]=3;test.eternal.souls[3]=50;
  test.upgrades.hp=5000;test.autoSpirit=false;
  computeDerived(test);
  test.hero.hpNow=test.hero.maxHp;
  const seen=[];
  combat.init(test,{onEvent(type,p){if(type==='legion')seen.push(p)}});
  let ice=false;
  for(let i=0;i<480;i++){
    combat.update(1/60);
    ice||=combat.guardState().freeze>0;
  }
  assert(ice&&seen.some(p=>p.unit.i===3&&p.unit.boss&&p.dmg>0));
  assert(seen.some(p=>!p.unit.boss&&p.dmg>0));
  const loop=newGame();
  loop.floor=20;loop.eternal.mode='push';
  const pilot=expedition(loop,{guardState:()=>({}),view:{}},{prestige:()=>performPrestige(loop)},snapshot(loop),()=>{});
  pilot.tick(1);
  assert.equal(loop.floor,20);
  loop.eternal.prestige=20;
  pilot.tick(1);
  assert.equal(loop.floor,1);
  assert(loop.embers>0);
  console.log('Eternal: encounters, evolution, tracking, pity, offline march, legion hits, prestige and saves passed');
}finally{Math.random=oldRandom}
