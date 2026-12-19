import { BALANCE, monsterFor } from './data.js';
import { credit, variant, nextFloor, squad, unitSkill, rank, census, realms } from './eternity.js';

// Bounded, per-enemy expedition estimate. Use real floor and encounter rewards,
// but no rendered frames, inventory actions or synthetic high-frequency timer.
export function awayMarch(s,seconds,mult,applyXp,derive){
  const e=s.eternal,auto=s.pilot.enabled;
  const start={floor:s.frontier,realm:rank(e),book:census(e),atk:s.hero.atk};
  const firsts=[],seen=new Set();
  const note=p=>{
    if(['egg','done','realm'].includes(p.key)||seen.has(p.key+p.i))return;
    seen.add(p.key+p.i);
    firsts.push(p);
  };
  let left=seconds,gold=0,xp=0,kills=0,bosses=0,pending=0,rate=0,high=1;
  const refresh=()=>{
    if(pending)applyXp(s,pending);
    pending=0;
    derive(s);
    const h=s.hero;
    const helpers=['pets','souls'].reduce((total,k)=>total+squad(e,k)
      .reduce((n,i)=>n+unitSkill(e,k,i).amount/(k==='pets'?4:9),0),0);
    rate=h.atk*(h.aspd*(1+.5*h.critChance)+helpers+(s.hero.level>=2 ? .4:0)+s.party.active.length*.36);
  };
  refresh();
  while(left>0){
    const m=monsterFor(s.floor,s.killsOnFloor);
    variant(s,m);
    const time=.95+m.hp/Math.max(1,rate);
    const danger=Math.max(0,m.atk-s.hero.def)*Math.max(0,Math.floor((time-.95)/1.2));
    const stalled=m.isBoss&&time>BALANCE.BOSS_TIME_LIMIT||danger>s.hero.maxHp*(auto&&s.pilot.counter?2:1);
    if(stalled){
      if(!auto||s.stayFloor||!s.pilot.retreat||s.floor===1)break;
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
    credit(s,m,note);
    high=Math.max(s.floor,high);
    gold+=m.gold*mult;
    const gain=Math.round(m.xp*mult);
    pending+=gain;xp+=gain;
    if(auto){
      s.killsOnFloor++;
      if(m.isBoss||s.killsOnFloor>=BALANCE.MONSTERS_PER_FLOOR){
        s.killsOnFloor=0;
        const next=nextFloor(s);
        s.frontier=Math.max(s.frontier,next,s.stayFloor?s.floor:s.floor+1);
        s.bestFloor=Math.max(s.bestFloor,s.frontier);
        s.floor=next;
      }
    }
    if(kills%32===0||kills===8||m.isBoss&&kills<100)refresh();
  }
  e.time+=Math.floor(seconds);
  refresh();
  s.stats.bossKills+=bosses;
  const book=census(e);
  const priority=['souls','shiny','odd','pets','artifact','relic','wild'];
  firsts.sort((a,b)=>priority.indexOf(a.key)-priority.indexOf(b.key));
  return {gold:Math.round(gold),xp,kills,high,
    summary:{start,book,bosses,realm:realms[rank(e)],floor:s.frontier,firsts:firsts.slice(0,8)}};
}
