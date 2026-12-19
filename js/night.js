import {invade,owns} from './atlas.js';
import {studyRoute} from './scrolls.js';
import {chapters} from './chapters.js';
import {nextFloor,names,patrons,miracles,census} from './eternity.js';

// World modifiers are a function of floor, never of the frame rate or the save time.
export const worlds=['初火','噩梦','地狱','深渊','诸神黄昏','永恒'];
export const laws=[
  ['余烬','击杀获得额外剑魂','#e0b779'],
  ['坚壁','敌人生命 +32%，金币 +40%','#75c9ef'],
  ['血潮','敌人攻击 +23%，剑魂 +50%','#ff697d'],
  ['群星','首领生命 +55%，首领剑魂翻倍','#c294ff'],
  ['淘金','金币翻倍，小怪生命 +25%','#ffd476'],
  ['霜夜','敌人攻击 +12%，经验 +60%','#8efbea'],
  ['烬海','敌人生命 +18%，共鸣修习翻倍','#fa8952']
];
export const boons=['锋刃','坚守','寻宝','淬魂','破军'];
export const blessingText=['攻击 +14%','生命 +25%','金币 +40%','剑魂 +35%','首领受伤 +20%'];
export const swords=['骑士长剑','圣火之刃','龙魂圣剑','弑神之刃','创世神兵','永恒圣裁'];
export const gates=[0,140,1800,16000,88000,380000];
export const aspects=['自适应','毁灭','守护'];
export const bonds=[
 ['极寒领域',15,3,3,'冻结敌阵，优先打断首领蓄力','#8aeaff'],
 ['永燃地狱',10,2,2,'点燃主目标，烈焰席卷敌阵','#ffa446'],
 ['圣光审判',25,5,-1,'蓄积觉醒，天罚轰击残血敌人','#ffe5a7'],
 ['血月降临',-1,4,4,'恢复生命，同时生成护盾','#ff769a'],
 ['万灵归一',-1,7,-1,'七王驱散护卫，重创首领','#ffc45e']
];
export const cycle=f=>Math.floor((f-1)/35);
export function realm(f){
  const w=cycle(f),z=Math.floor((f-1)%35/5);
  const seed=Math.imul(w+1,2654435761)^Math.imul(z+17,1597334677);
  const mix=Math.imul(seed^(seed>>>16),2246822519)>>>0;
  const law=w?mix%7:-1;
  const twin=w>=2&&(z===6||mix%3===0)?(z+1+(mix>>>8)%6)%7:-1;
  return {w,z,law,twin,name:worlds[Math.min(w,5)]+(w>5?' · '+(w-4):'')};
}
const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
const pick=(n,max,def=-1)=>Number.isInteger(n)&&n>=0&&n<max?n:def;
export function legacy(raw,stats={},best=1){
  const a=raw||{};
  const values=(key,n)=>Array.from({length:n},(_,i)=>count(a[key]?.[i]));
  const top=Math.max(count(best),count(a.peak),1);
  return {
    focus:a.focus!==false,aspect:pick(a.aspect,3,0),style:pick(a.style,6),chosen:pick(a.chosen,5),
    essence:raw?count(a.essence):count(stats.kills)+count(stats.bossKills)*15,
    xp:values('xp',5),calls:values('calls',5),strikes:count(a.strikes),peak:top,
    power:count(a.power),fails:count(a.fails),train:Math.min(5,count(a.train)),reason:pick(a.reason,2),
    route:pick(a.route,5),run:count(a.run),gifts:values('gifts',7).map(n=>n<=5?n:0),
    wins:values('wins',7),seals:values('seals',5),trials:count(a.trials),
    record:count(a.record),recordAt:count(a.recordAt),last:count(a.last),
    memory:cleanMemory(a.memory)
  };
}
function cleanMemory(m){
  if(!m||!count(m.floor))return null;
  return {floor:m.floor,link:pick(m.link,5),dmg:count(m.dmg),seconds:count(m.seconds),away:m.away===true,breaks:count(m.breaks),sword:pick(m.sword,6,0)};
}
export const tier=a=>gates.filter(k=>k<=a.essence).length-1;
export const mastery=a=>Math.floor(Math.sqrt(a.essence/40));
export const bondLevel=(a,i)=>1+Math.floor(Math.sqrt((a.xp[i]||0)/25));
export const swordSkin=a=>a.style<0||a.style>tier(a)?tier(a):a.style;
export function missing(e,i){
  const [,pet,king,art]=bonds[i];
  if(pet>=0&&!e.pets[pet])return {key:'pets',i:pet,name:names[pet]};
  if(e.souls[king]<10)return {key:'souls',i:king,name:patrons[king]};
  if(art>=0&&!e.artifact[art*15+14])return {key:'artifact',i:art*15+14,name:miracles[art][0]};
  return null;
}
export const ingredients=i=>{
  const [,pet,king,art]=bonds[i];
  return [names[pet],king===7?'七章魂契':patrons[king],miracles[art]?.[0]].filter(Boolean).join(' · ');
};
export function linked(s,boss=s.floor%5===0){
  const a=s.echo;
  if(!a)return -1;
  const {law,twin}=realm(s.floor);
  const hurt=a.train&&a.reason===1;
  const order=[a.chosen,hurt?3:-1,boss?(twin>=0||law===2?0:4):1,boss?0:2,4,2,3,1,0];
  return order.find(i=>i>=0&&!missing(s.eternal,i))??-1;
}
export const stance=s=>s.echo.aspect||(s.echo.train&&s.echo.reason===1||s.pilot.style==='survive'?2:1);
export function gift(s,i){
  return s.echo.run===cycle(s.floor)?s.echo.gifts.filter(n=>n===i+1).length:0;
}
export function factors(s){
  const a=s.echo;
  if(!a)return [1,1];
  const k=tier(a),n=mastery(a),guard=stance(s)===2;
  const base=1+n*.032+k*.12+Math.log2(1+cycle(a.peak))*.12;
  return [base*(1+gift(s,0)*.14+Math.sqrt(a.seals[0])*.12+(guard?0:k*.06)),
    base*(1+gift(s,1)*.25+Math.sqrt(a.seals[1])*.2+(guard?k*.15:0))];
}
import {sight} from './empire.js';
export function weave(s,m){
  const {w,law,twin}=realm(s.floor);
  invade(s,m);
  sight(s,m);
  if(!w)return m;
  // Depth continues to grow after the base gear curve flattens.
  const deep=1+Math.max(0,w-5)*.023;
  m.hp=Math.round(m.hp*deep*(law===1?1.32:law===3&&m.isBoss?1.55:law===4&&!m.isBoss?1.25:law===6?1.18:1));
  m.atk=Math.round(m.atk*Math.sqrt(deep)*(law===2?1.23:law===5?1.12:1));
  m.gold=Math.round(m.gold*(law===4?2:law===1?1.4:1)*(1+.4*gift(s,2)+.18*Math.sqrt(s.echo.seals[2])));
  if(law===5)m.xp=Math.round(m.xp*1.6);
  if(m.isBoss&&twin>=0){
    m.twin=twin;
    m.hp=Math.round(m.hp*1.28);
    m.tags.push('双生');
  }
  return m;
}
export function stalled(s,death){
  const a=s.echo;
  if(!a||s.stayFloor||!s.pilot.enabled||!s.pilot.retreat)return;
  a.reason=Number(death);
  a.fails++;
  if(s.floor>1)a.train=Math.min(5,1+Math.floor(a.fails/2));
}
export function goal(s){
  const e=s.eternal,a=s.echo;
  if(!a||!s.pilot.enabled||s.stayFloor||e.goal||e.mode!=='bond'||a.chosen<0)return null;
  return missing(e,a.chosen);
}
export function march(s){
  const e=s.eternal,a=s.echo;
  if(!a||s.stayFloor||!s.pilot.enabled)return nextFloor(s);
  const front=Math.max(s.frontier,s.floor+1);
  if(e.returning&&!e.goal){delete e.returning;return front}
  if(a.train>0){
    a.train--;
    if(a.train)return Math.max(1,s.floor-(s.floor%5===0?1:0));
    if(!e.goal&&['smart','push','forge','bond'].includes(e.mode))return front;
  }
  if(e.goal)return nextFloor(s);
  if(e.mode==='study')return studyRoute(s,front);
  const aim=goal(s);
  if(aim)return nextFloor({...s,eternal:{...e,goal:aim}});
  if(e.mode==='forge'&&front>5&&e.bosses%4!==0)return Math.floor((front-1)/5)*5;
  if(e.mode==='forge'||e.mode==='bond')return front;
  return nextFloor(s);
}
export function blessing(s,z,w){
  const a=s.echo;
  if(a.route>=0)return a.route;
  if(a.reason===1&&a.train)return 1;
  if(s.eternal.mode==='forge')return 3;
  if(s.eternal.mode==='gold')return 2;
  return [0,1,4,3,4,0,1][(w*3+z)%7];
}
export function bossAmp(s){
  return 1+(owns(s,5)?.2:0)+gift(s,4)*.2+Math.sqrt(s.echo.seals[4])*.1;
}
// Majority blessing survives the crossing. Ties favor the last chapter.
export function imprint(a){
  let id=0,best=0;
  for(const n of a.gifts){
    if(!n)continue;
    const votes=a.gifts.filter(i=>i===n).length;
    if(votes>=best){best=votes;id=n-1}
  }
  return id;
}
export function earnNight(s,m,seconds=0,breaks=0,away=false){
  const a=s.echo;
  if(!a)return;
  const {w,z,law}=realm(s.floor),boss=m.isBoss,i=linked(s,boss);
  const unit=(boss?16:1)*(owns(s,0)?1.3:1);
  a.essence+=Math.ceil(unit*(1+Math.sqrt(w)*.34+gift(s,3)*.35+Math.sqrt(a.seals[3])*.15+(law===0?.3:law===2?.5:law===3&&boss?1:0)));
  if(i>=0)a.xp[i]+=(boss?6:1)*(law===6?2:1);
  if(s.floor>=s.frontier&&(boss||s.killsOnFloor>=9)){a.fails=0;a.train=0}
  if(!boss||s.floor%5!==0)return;
  a.wins[z]++;
  if(w>a.run){a.run=w;a.gifts.fill(0)}
  if(w&&w===a.run&&!a.gifts[z])a.gifts[z]=blessing(s,z,w)+1;
  const ms=Math.max(1,Math.round(seconds*1000));
  if(!away){
    a.last=ms;
    if(s.floor>a.recordAt||s.floor===a.recordAt&&ms<a.record){a.recordAt=s.floor;a.record=ms}
  }
  if(!a.memory||s.floor>a.memory.floor||s.floor===a.memory.floor&&(!away||a.memory.away)){
    a.memory={floor:s.floor,link:m.link??-1,dmg:Math.round(m.flashDmg||0),seconds:ms,breaks,away,sword:tier(a)};
  }
  if(!s.stayFloor&&(s.pilot.enabled||!away)&&s.floor>=a.peak){
    a.peak=s.floor+1;
    if(z===6){
      a.trials++;
      const sigil=w?imprint(a):0;
      a.seals[sigil]++;
      return sigil;
    }
  }
}
export function ledger(s){
  const a=s.echo;
  return {trips:s.atlas.squads.reduce((v,q)=>v+q.trips,0),crowns:s.atlas.zones.reduce((v,z)=>v+z.wins,0),
    sword:tier(a),essence:a.essence,bonds:bonds.filter((_,i)=>!missing(s.eternal,i)).length,
    seals:a.trials,pages:s.tome.pages.filter(Boolean).length,level:mastery(a),turn:cycle(s.frontier)+1,book:census(s.eternal).total};
}
