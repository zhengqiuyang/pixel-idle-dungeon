import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {newGame,computeDerived,sanitizeState,grantOffline,performPrestige,exportSaveString,importSaveString} from '../js/state.js';
import {dispatch,unitIds,crews,allies} from '../js/scrolls.js';
import {activeRift,sight,conquest,inherited,regnant,synthesis,strength,forge,relicGrade,rifts,empire,capLevel,hours,passage,rankOf} from '../js/empire.js';
import * as combat from '../js/combat.js';
import {monsterFor} from '../js/data.js';
import {ultimates} from '../js/atlas.js';
import {firstScene} from '../js/loading.js';
import {pose} from '../js/party-art.js';
import {cels} from '../assets/orbit/cels.js';

const original=Math.random;
let rng=555;
Math.random=()=>((rng=rng*16807%2147483647)-1)/2147483646;
try {
 const old=newGame();
 delete old.empire;
 old.atlas.zones[0].wins=4;
 const migrated=sanitizeState(old);
 assert.equal(migrated.empire.souls[0],4);
 assert.equal(sanitizeState(migrated).empire.souls[0],4);
 assert.equal(activeRift(migrated),-1);
 migrated.atlas.zones[6].wins=1;
 assert.equal(activeRift(migrated),0);
 const bad=empire({clock:Infinity,luck:901,queue:[7,4,'1'],souls:[4],pinned:[0,0,1],names:['<>新名'],zones:[{p:90,x:-1}],jobs:[-1],last:{i:12}});
 assert.deepEqual([bad.clock,bad.luck,bad.queue,bad.pinned,bad.names[0],bad.zones[0].p,bad.zones[0].x,bad.last],[0,0,[4],[0],'新名',6,0,null]);
 const s=newGame(),e=s.empire;
 s.floor=s.bestFloor=s.frontier=65;
 s.pilot.enabled=true;
 s.atlas.lock=2;
 assert.equal(activeRift(s),-1);
 s.atlas.lock=-1;
 e.queue=[2,3];
 for(let i=0;i<12;i++){
   e.route=i;
   const w=rifts[i],z=e.zones[i];
   assert.equal(activeRift(s),i);
   const first=monsterFor(65,0);sight(s,first);
   assert.equal(first.lord,false);
   for(let j=0;j<36&&z.p<6;j++){
     const m=monsterFor(64,j%10);sight(s,m);conquest(s,m,[]);
   }
   assert.equal(z.p,6,w.name);
   const m=monsterFor(65,0);sight(s,m);
   assert(m.lord);assert.equal(m.name,w.boss);
   assert.equal(e.wins[i],0);
   assert.equal(conquest(s,m,[0,1,2]).i,i);
   assert.equal(e.mode,i?3:2);
   assert.equal(e.wins[i],1);
   assert.equal(e.sigils[i],1);
   assert.equal(e.zones[i].p,0);
   e.chosen=i;
   assert.equal(regnant(e),i);
   assert.equal(synthesis(inherited(e)),i);
   assert.equal(synthesis([w.b,w.a]),i);
   const again=monsterFor(65,0);z.p=6;sight(s,again);
   assert.equal(again.side,2);
   conquest(s,again,[0],true);
   assert.equal(e.sigils[i],3);
   assert.equal(e.last.away,true);
 }
 assert(e.souls.every(n=>n>0));
 assert.equal(e.falls,24);
 const longRun=newGame();
 longRun.bestFloor=90;
 longRun.empire.wins.fill(200);longRun.empire.wins[9]=105;
 longRun.empire.souls.fill(40);longRun.empire.sigils.fill(3);
 for(const mode of [0,1,2,3,4,5,6]){
   longRun.empire.mode=mode;
   assert.equal(activeRift(longRun),9);
 }
 e.route=-2;e.mode=5;e.chosen=-1;
 e.wins[6]=0;assert.equal(activeRift(s),6);
 e.bank=0;assert(!forge(s,6));assert(!forge(s,0));
 e.bank=10000;
 for(let i=2;i<10;i++)assert(forge(s,0));
 assert(!forge(s,0));
 assert.equal(relicGrade(strength(e,0)),3);
 assert.equal(regnant(e),0);
 e.names[0]='霜明';e.pinned=[8,11];
 assert.equal(synthesis(inherited(e)),4);
 assert(performPrestige(s));
 const copy=importSaveString(exportSaveString(s));
 assert.deepEqual(copy.empire,e);
 const patrol=newGame(),a=patrol.empire;
 for(const id of unitIds)patrol.party.unlocked[id]=true;
 patrol.atlas.squads[2].pause=true;
 const groups=crews(patrol);
 assert.equal(new Set(groups.flat()).size,9);
 dispatch(patrol,899.5);
 assert.equal(a.events,0);
 const next=sanitizeState(patrol);dispatch(next,.5);
 assert.equal(next.empire.events,1);
 assert.equal(next.empire.clock,900);
 assert.equal(a.fronts[2].wins,0);
 assert(a.fronts[0].wins>0&&a.bank>0);
 a.mode=4;dispatch(patrol,1800);
 assert(rankOf(a,groups[0][0])>0);
 a.mode=6;const before=a.events;passage(patrol,900,allies);
 assert.equal(a.events-before,2);
 const long=newGame();long.empire.fame=16000;
 assert.equal(capLevel(long.empire),6);assert.equal(hours(long.empire),72);
 long.hero.level=100;long.upgrades.atk=10000;long.upgrades.hp=50000;
 long.floor=long.bestFloor=long.frontier=10;long.stayFloor=true;long.empire.route=0;
 computeDerived(long);
 const {summary,minutes}=grantOffline(long,80*3600);
 assert.equal(minutes,72*60);assert.equal(summary.empire.events,288);
 assert.equal(summary.empire.entries.length,6);assert(long.empire.falls>0);
 assert(long.empire.stories.length===24&&long.empire.log.length===24);
 assert(long.empire.stories.every(row=>row.kind===2));
 assert(Number.isFinite(long.hero.atk));
 const play=newGame();
 play.bestFloor=play.frontier=play.floor=65;
 play.upgrades.hp=50000000;play.pilot.enabled=false;
 for(const id of unitIds)play.party.unlocked[id]=true;
 play.party.active=['smith','frost',unitIds[25]];
 play.empire.souls.fill(1);
 computeDerived(play);
 play.hero.hpNow=play.hero.maxHp;
 for(const w of rifts){
   play.empire.route=w.i;play.empire.zones[w.i]={n:15,p:6,x:2};
   play.empire.pinned=[w.a,w.b];
   const events=[];
   combat.init(play,{onEvent:(type,data)=>events.push({type,...data})});
   for(let i=0;i<390;i++)combat.update(1/60);
   assert(combat.guardState().lord);
   assert(events.some(v=>v.type==='rally'&&v.units.length===3&&v.dmg>0));
   assert(events.some(v=>v.type==='inherit'&&v.mix===w.i&&v.dmg>0));
   assert.equal(combat.guardState().move,ultimates[w.a][0]);
   assert(Number.isFinite(combat.view.monsterHp));
 }
 play.floor=64;play.killsOnFloor=3;
 play.empire.zones[11].n=3;
 const events=[];
 combat.init(play,{onEvent:(type,data)=>events.push({type,...data})});
 for(let i=0;i<80;i++)combat.update(1/60);
 assert(combat.guardState().war);
 assert(events.some(v=>v.type==='rally'&&v.targets===7));
 const needed=firstScene(play);
 assert(needed.includes('orbit/fusion2')&&needed.includes('orbit/act22'));
 let cells=0;
 for(const [key,rects] of Object.entries(cels)){
   assert(existsSync(new URL('../assets/orbit/'+key+'.webp',import.meta.url)));
   const first=key.startsWith('act0');
   assert.equal(rects.length,first?9:12);
   for(const [x,y,w,h] of rects){
     assert(w>90&&h>90&&x>=0&&y>=0&&x+w<=(first?1254:1448)&&y+h<=(first?1254:1086));
     if(key.startsWith('act'))cells++;
   }
 }
 assert.equal(cells,99);
 for(let j=3;j<36;j++)assert.deepEqual([0,.2,.44,.8].map(t=>pose(j,t)),[0,1,2,-1]);
 console.log('12 rifts and dual paths, boss theft, live rallies, capped 72h, save round-trip and 99 animation cels passed');
}finally{Math.random=original}
