import { BALANCE, monsterFor } from './data.js';
import { credit, variant, squad, unitSkill, rank, census, realms } from './eternity.js';

import {conquest,regnant,inherited,synthesis,capLevel} from './empire.js';
import {formation,study,supportRate,dispatch,lineup} from './scrolls.js';
import {bossAmp,march,earnNight,linked,goal,bondLevel,stalled,weave,tier,ledger} from './night.js';

// Bounded, per-enemy expedition estimate. Use real floor and encounter rewards,
// but no rendered frames, inventory actions or synthetic high-frequency timer.
export function awayMarch(s,seconds,mult,applyXp,derive){
  const e=s.eternal,auto=s.pilot.enabled;
  const {clock,events,falls,bank}=s.empire,city=capLevel(s.empire);
  const start={night:ledger(s),floor:s.frontier,realm:rank(e),book:census(e),atk:s.hero.atk};
  const firsts=[],seen=new Set();
  const note=p=>{
    if(['egg','done','realm'].includes(p.key)||seen.has(p.key+p.i))return;
    seen.add(p.key+p.i);
    firsts.push(p);
  };
  let left=seconds,gold=0,xp=0,kills=0,bosses=0,pending=0,rate=0,high=1,record=null;
  let settled=seconds;
  const refresh=()=>{
    if(settled>left){dispatch(s,settled-left);settled=left}
    if(pending)applyXp(s,pending);
    pending=0;
    formation(s);
    derive(s);
    const h=s.hero;
    const helpers=['pets','souls'].reduce((total,k)=>total+squad(e,k)
      .reduce((n,i)=>n+unitSkill(e,k,i).amount/(k==='pets'?4:9),0),0);
    const i=linked(s);
    const combo=i<0?0:(4+bondLevel(s.echo,i)*.28)/7;
    const ids=inherited(s.empire),royal=regnant(s.empire),fused=synthesis(ids);
    const aid=ids.length*.28+(fused>=0?1:0)+(royal>=0?.3:0);
    rate=h.atk*(h.aspd*(1+.5*h.critChance) +aid+helpers+combo+tier(s.echo)*.28+(s.hero.level>=2 ? .4:0)+supportRate(s));
  };
  refresh();
  while(left>0){
    const m=weave(s,monsterFor(s.floor,s.killsOnFloor));
    variant(s,m);
    const time=.95+m.hp/Math.max(1,rate*(m.isBoss?bossAmp(s):1));
    const danger=Math.max(0,m.atk-s.hero.def)*Math.max(0,Math.floor((time-.95)/1.2));
    const blocked=m.isBoss&&time>BALANCE.BOSS_TIME_LIMIT||danger>s.hero.maxHp*(auto&&s.pilot.counter?2:1);
    if(blocked){
      if(!auto||s.stayFloor||!s.pilot.retreat||s.floor===1)break;
      stalled(s,danger>s.hero.maxHp);
      left-=Math.min(left,10);
      s.floor-=s.floor%5===1?2:1;
      s.killsOnFloor=0;
      refresh();
      continue;
    }
    if(time>left)break;
    left-=time;
    kills++;
    if(m.isBoss)bosses++;
    earnNight(s,m,time,0,true);
    credit(s,m,note,goal(s));
    study(s,m);
    conquest(s,m,lineup(s),true);
    if(m.isBoss&&(!record||s.floor>record.floor))record={floor:s.floor,ms:Math.round(time*1000),link:linked(s,true)};
    high=Math.max(s.floor,high);
    gold+=m.gold*mult;
    const gain=Math.round(m.xp*mult);
    pending+=gain;xp+=gain;
    if(auto){
      s.killsOnFloor++;
      if(m.isBoss||s.killsOnFloor>=BALANCE.MONSTERS_PER_FLOOR){
        s.killsOnFloor=0;
        const floor=s.floor,next=march(s);
        s.frontier=Math.max(s.frontier,next,s.stayFloor?s.floor:s.floor+1);
        s.bestFloor=Math.max(s.bestFloor,s.frontier);
        s.floor=next;
        // Repeatedly farming one boss can mean 270k wins in 72 h.
        // Rebuild the party on transitions and batch uninterrupted farm runs.
        if((m.isBoss||next%5===0)&&next!==floor)refresh();
      }
    }
    if(settled>left&&(kills%(kills<1024?32:128)===0||kills===8||m.isBoss&&kills<100))refresh();
  }
  left=0;
  e.time+=Math.floor(seconds);
  refresh();
  s.stats.bossKills+=bosses;
  const book=census(e);
  const priority=['souls','shiny','odd','pets','artifact','relic','wild'];
  firsts.sort((a,b)=>priority.indexOf(a.key)-priority.indexOf(b.key));
  return {gold:Math.round(gold),xp,kills,high,
    summary:{empire:{from:clock,city,level:capLevel(s.empire),sand:s.empire.bank-bank,
      falls:s.empire.falls-falls,events:s.empire.events-events,
      entries:s.empire.events>events?s.empire.stories.slice(-Math.min(6,s.empire.events-events)):[]},start,record,night:ledger(s),book,bosses,realm:realms[rank(e)],floor:s.frontier,firsts:firsts.slice(0,8)}};
}
