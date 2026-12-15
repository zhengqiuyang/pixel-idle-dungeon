import assert from 'node:assert/strict';
import * as combat from '../js/combat.js';
import {newGame,computeDerived} from '../js/state.js';
import {score} from '../js/score.js';
import {describeHit} from '../js/impact.js';

const events=[];
function waitFor(check){
  for(let i=0;i<1200;i++){
    combat.update(1/60);
    if(check(combat.guardState()))return;
  }
  assert.fail('Combat timeout '+JSON.stringify(events.slice(-4)));
}
const count=name=>events.filter(e=>e.type===name).length;
function start(floor){
  const s=newGame();
  s.floor=floor;
  s.upgrades.hp=2000;
  s.job="shade"; // No barrier masking incoming pulses.
  computeDerived(s);
  s.hero.aspd=1;
  s.hero.hpNow=s.hero.maxHp;
  s.hero.critChance=0;
  events.length=0;
  combat.init(s,{onEvent:(type,p)=>events.push({type,...p})});
  waitFor(g=>g.active);
  assert.equal(combat.guardState().chain,0);
  return s;
}
for(const floor of [5,10,15,20]){
  const s=start(floor);
  waitFor(g=>g.exposed&&g.ready);
  const first=combat.guardState().move;
  combat.counter('strike');
  assert.equal(count('bossArt'),0);
  assert.equal(count('lightning'),1);
  waitFor(()=>count('bossArt')===1);
  const move=events.find(e=>e.type==='bossArt');
  assert.equal(move.move,first);
  assert(!move.second);
  if(floor<=10)assert.equal(combat.guardState().minions,3);
  // Aim for phase two without killing the boss on a charged fourth attack.
  const nextPower=combat.guardState().charge===3?2:1;
  s.hero.atk=Math.ceil(combat.view.monsterMaxHp*(floor<=10?.82:.61)/nextPower);
  waitFor(g=>g.enraged);
  s.hero.atk=1;
  waitFor(()=>count('bossArt')===2);
  const next=events.filter(e=>e.type==='bossArt').at(-1);
  assert(next.second);
  assert.notEqual(next.move,first);
  assert.equal(count('ascend'),1);
  if(floor>=15){
    const n=count('heroHurt');
    for(let i=0;i<62;i++)combat.update(1/60);
    assert.equal(count('heroHurt'),n+3);
  }
  const finish=events.find(e=>e.finisher);
  assert(finish);
  assert.equal(describeHit(finish.type,finish).power,1);
  s.hero.atk=combat.view.monsterMaxHp*3;
  waitFor(()=>count('kill')===1);
  const report=events.find(e=>e.type==='kill');
  assert.equal(report.breaks,1);
  assert(report.peak>=10 && report.seconds>0 && report.gold>0);
}
const s=start(20);
waitFor(g=>g.chain>0);
s.hero.hpNow=1;
waitFor(()=>count('down')===1);
assert.equal(combat.guardState().chain,0);
assert(!combat.guardState().enraged);

const schedule=score(), notes=[];
const play=(...args)=>notes.push(args);
schedule(0,{},play);
assert(notes.length>0);
assert(notes.every(n=>n[5]==='sine'||n[5]==='triangle'));
for(let i=1;i<500;i++)schedule(i/60,{boss:true,enraged:i>200},play);
assert(notes.some(n=>n[5]==='highpass'));
notes.length=0;
schedule(300,{},play);
assert(notes.length>0 && notes.length<24 && notes.every(n=>n[0]>=300));
console.log('Four boss patterns, interruptions, combo, death, report and score passed');
