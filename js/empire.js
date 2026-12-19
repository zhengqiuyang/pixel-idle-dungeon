import {names as pets} from './eternity.js';

// The four armies share the normal expedition clock.
// A rift is attached to an encounter, so a new order never rewrites a live boss.
export const rifts=[
 [0,6,'骸骨龙渊','葬星骨龙','复生','天灾骨龙','骨王号角','每三名敌人化作一名骨卫，随军破甲。','圣骨陵园','亡者天幕','#65ffdb'],
 [7,3,'机械神树','森罗机神','发芽','星火树阵','生命齿轮','采集齿轮，满四枚架设树炮。','翡翠工坊','钢铁雨林','#bbf385'],
 [2,1,'冰火炼狱','焚霜领主','热震','极温爆裂','双极魔刃','每两战切换冰火，交替时引发热震。','寒晶谷地','岩浆海','#ff995d'],
 [4,5,'猩红帝都','不眠女皇','血契','不死王权','蔷薇王冠','白昼储血，入夜献血夺取城门。','黎明王座','永夜宫廷','#ff769b'],
 [8,11,'外神星海','凝视群星者','窥探','群星凝视','观星之眼','窥探积累异象，理智耗尽时点亮星灯。','群岛灯塔','深海圣所','#63e9bb'],
 [9,10,'永劫神战','终焉时神','轮回','无限雷狱','昨日之刃','每六战回到开局，保留雷印并召唤分身。','白昼圣堂','末日钟楼','#c39bff'],
 [6,7,'钢铁龙庭','赤焰歼灭者','组装','钢翼炮龙','龙脊重炮','先拆解装甲，再用零件装配龙炮。','飞龙要塞','机械王庭','#ffae62'],
 [0,2,'冻魂圣堂','无声教宗','解封','寒墓幽军','寒鸦圣铃','每次解封三座冰墓，亡魂反过来削弱敌人。','雪国遗民','霜灵领地','#9be4ff'],
 [3,4,'血枫妖庭','九尾绯狐','追猎','荆血绽放','赤月面具','每四战踏入狐火岔路，追踪真身或取走宝箱。','神木庭院','绯狐神社','#f68b8e'],
 [5,11,'星门要塞','星垣守卫','守城','星穹壁垒','万界盾','守住六轮攻城，远征队越多，修复越快。','天际港','星门堡垒','#8bcfff'],
 [10,8,'雷渊沉城','溺神海王','引雷','深海神罚','唤潮三叉戟','雷击蓄能，退潮时消耗电荷破开海眼。','雷霆神殿','失落海都','#85bbff'],
 [1,9,'熔时裂谷','断世君王','重铸','时烬重燃','赤焰时轮','熔铸碎片，每五战回溯一次并保留铸火。','初火遗迹','终末铸炉','#ef995f']
].map(([a,b,name,boss,verb,spell,item,desc,light,dark,color],i)=>({a,b,name,boss,verb,spell,item,desc,light,dark,color,i}));
export const powers=[
 ['不死军势','召来骨卫协战'],['狱火','附加持续灼烧'],['凛冬','冻结目标'],['神木','回复生命'],
 ['始祖血脉','攻击吸血'],['狮心','获得护盾'],['龙息','横扫敌军'],['机神','连射两枚炮弹'],
 ['外神低语','撕裂护甲'],['时间回响','延迟复击'],['雷神','闪电连锁'],['星核','加速觉醒']
];
export const strategies=['均衡远征','极限突破','万物收藏','神器猎人','伙伴培养','世界征服','隐藏探索'];
export const orders=['循序补全两条命运','进攻姿态，融合领主更易击破','优先夺取缺失能力','优先让神器升品','小队转职经验翻倍','优先征服胜场最少的世界','追寻未记录的命运，奇遇加速'];
export const capitals=['余烬营地','石垒关城','晨曦王都','万界帝都','浮空之城','天穹大陆','永恒神域'];
export const milestones=[0,40,160,540,1600,4800,16000];
export const titles=['流浪骑士','冒险团长','城邦领主','世界征服者','帝国之主','万界君主','创世者'];
export const capLevel=e=>milestones.filter(v=>e.fame>=v).length-1;
export const hours=e=>[24,24,30,36,48,60,72][capLevel(e)];
export const classes=['征伐','守誓','秘法'];
export const campaigns=[
 ['星塔密卷','秘法师破译符文','每座据点额外获得 15 星砂',3],
 ['熔心矿脉','守誓者抵挡塌方','每座据点额外获得 25 精铁',2],
 ['城门争夺','征伐者攻破城防','每座据点额外获得 5 声望',1],
 ['试炼之巅','秘法师唤醒先祖','每座据点全队各获 10 传承',3]
];
export const grades=['未获得','太古','法则','创世'];
export const relicGrade=n=>n>=10?3:n>=3?2:n?1:0;
const count=(n,max=1e12)=>Number.isSafeInteger(n)&&n>0?Math.min(n,max):0;
const timer=(v,limit=1e12)=>Number.isFinite(v)&&v>=0&&v<limit?v:0;
const pick=(n,max,d=-1)=>Number.isInteger(n)&&n>=0&&n<max?n:d;
const arr=(n,v,max)=>Array.from({length:n},(_,i)=>count(v?.[i],max));
const text=(s,n)=>typeof s==='string'?s.slice(0,n):'';
export const cleanName=s=>text(s,16).replace(/[<>\u0000-\u001f]/g,'').trim();
export function empire(raw){
 const a=raw||{};
 const souls=arr(12,a.souls),wins=arr(12,a.wins);
 const pinned=[...new Set(Array.isArray(a.pinned)?a.pinned.filter(i=>pick(i,12)>=0&&souls[i]):[])].slice(-2);
 const queue=Array.isArray(a.queue)?a.queue.filter(i=>pick(i,7)>=0).slice(0,7):[];
 const journal=rows=>Array.isArray(rows)?rows.slice(-24).filter(v=>v&&typeof v.msg==='string').map(v=>({msg:text(v.msg,64),time:count(v.time),kind:pick(v.kind,5,0),i:pick(v.i,12)})):[];
 return {
  souls,wins,pinned,queue,log:journal(a.log),stories:journal(a.stories),mode:pick(a.mode,7,0),route:a.route===-1?-1:pick(a.route,12,-2),cursor:pick(a.cursor,12,0),
  tempered:arr(12,a.tempered),fame:count(a.fame),falls:count(a.falls),clock:timer(a.clock),luck:timer(a.luck,900),events:count(a.events),
  bank:count(a.bank),sigils:arr(12,a.sigils,3),path:arr(12,a.path,2),
  zones:Array.from({length:12},(_,i)=>{const z=a.zones?.[i];return {n:count(z?.n),x:count(z?.x,60),p:count(z?.p,6)}}),
  chosen:pick(a.chosen,12),names:Array.from({length:12},(_,i)=>cleanName(a.names?.[i])),
  xp:arr(36,a.xp),jobs:arr(36,a.jobs,3),fronts:Array.from({length:4},(_,i)=>{
    const f=a.fronts?.[i];return {stage:count(f?.stage,4),wins:count(f?.wins),damage:timer(f?.damage,12),rescues:count(f?.rescues),loot:count(f?.loot)}
  }),seed:count(a.seed,4294967295)||0x53ac91,sorties:count(a.sorties),
  last:a.last&&pick(a.last.i,12)>=0?{i:a.last.i,floor:count(a.last.floor),dmg:count(a.last.dmg),away:!!a.last.away,team:arr(3,a.last.team,36).filter(Boolean),side:count(a.last.side,2)}:null
 };
}
export function openRift(s,i){
 const {a,b}=rifts[i],z=s.atlas.zones;
 return s.bestFloor>=6+5*i||!!(z[a].wins&&z[b].wins);
}
export function routeScore(e,i){
 const r=rifts[i],n=e.wins[i];
 // Preserve a strict preference for new discoveries without starving later worlds.
 const tie=n/(1+n);
 if(e.mode===0)return n+(e.sigils[i]===3?1:0);
 if(e.mode===2)return Number(!!e.souls[r.a])+Number(!!e.souls[r.b])+tie;
 if(e.mode===3){
  const value=strength(e,i);
  return value>=10?9+tie:3*relicGrade(value)-value*.1;
 }
 if(e.mode===6)return (e.sigils[i]===3?2:e.sigils[i]?1:0)+tie;
 return n;
}
export function activeRift(s){
 const e=s.empire;
 if(!e||e.route===-1)return -1;
 if(e.route>=0)return openRift(s,e.route)?e.route:-1;
 if(!s.pilot.enabled||s.atlas.lock>=0||s.atlas.pursue>=12||s.eternal.mode==='study')return -1;
 if(openRift(s,e.cursor)&&e.zones[e.cursor].n)return e.cursor;
 let best=-1;
 for(let i=0;i<12;i++)if(openRift(s,i)&&(best<0||routeScore(e,i)<routeScore(e,best)))best=i;
 return best;
}
export function destiny(e,i){
 return e.path[i]||(e.sigils[i]===1?2:e.sigils[i]===2?1:1+e.wins[i]%2);
}
export const trained=(e,i)=>e.xp[i]>=80?(e.jobs[i]||i%3+1):0;
export const rankOf=(e,i)=>[80,420,1800].filter(v=>e.xp[i]>=v).length;
export function regnant(e){
 if(e.chosen>=0&&e.wins[e.chosen])return e.chosen;
 return e.wins.reduce((j,n,i)=>n&&strength(e,i)>(j<0?0:strength(e,j))?i:j,-1);
}
export function inherited(e){
 if(e.pinned.length)return e.pinned;
 const i=regnant(e);
 if(i>=0)return [rifts[i].a,rifts[i].b].filter(j=>e.souls[j]);
 return e.souls.flatMap((n,i)=>n?[i]:[]).slice(0,2);
}
export const synthesis=ids=>ids.length===2?rifts.findIndex(r=>ids.includes(r.a)&&ids.includes(r.b)):-1;
export function empireStats(e){
 if(!e)return [1,1];
 const k=regnant(e),souls=e.souls.reduce((a,b)=>a+b,0),light=e.sigils.filter(n=>n&1).length,dark=e.sigils.filter(n=>n&2).length;
 return [1+Math.sqrt(souls)*.025+dark*.025+(k<0?0:.08*relicGrade(strength(e,k))),1+capLevel(e)*.085+light*.04];
}
export function sight(s,m){
 const e=s.empire,i=activeRift(s);
 m.rift=i;
 if(i<0)return;
 const z=e.zones[i],w=rifts[i],x=z.x,n=z.n;
 m.side=destiny(e,i);
 m.lord=m.isBoss&&z.p>=6;
 m.war=!m.isBoss&&s.killsOnFloor===3&&n%2===1;
 const risk=m.side===2;
 const armor=[1-x*.04,1-(x%4)*.04,n%4<2?.86:1,1,1-x*.06,1-.04*x,1-.04*x,1-.035*x,1,1,1-x*.04,1-x*.03][i];
 const attack=[1,1,n%4>=2?.76:1,1-x*.04,1+x*.08,1,1,1-x*.04,1.05,1-x*.035,1,1][i];
 const difficulty=m.lord?1.25+Math.log2(1+e.wins[i])*.09:1;
 m.atk=Math.max(1,Math.round(m.atk*attack*(risk?1.07:.91)));
 m.hp=Math.max(1,Math.round(m.hp*difficulty*Math.max(.5,armor)*(e.mode===1?.87:1)));
 m.gold=Math.round(m.gold*(m.lord?3:1)*(risk?1.4:1)*(i===8&&n%4===3?3:1));
 if(m.lord){m.name=w.boss;m.tags.push('裂隙领主')}
}
// A shared event journal, measured in actual expedition time, never frame numbers.
function record(e,msg,kind=0,i=-1,time=e.clock){
 e.log.push({time:Math.floor(time),msg,kind,i});
 if(kind===2){
  e.stories.push(e.log.at(-1));
  if(e.stories.length>24)e.stories.shift();
 }
 if(e.log.length>24)e.log.shift();
}
export function apprentice(e,i,amount){
 if(i<0)return;
 const level=rankOf(e,i);
 e.xp[i]+=amount*(e.mode===4?2:1);
 if(rankOf(e,i)>level)record(e,'第 '+(i+1)+' 席伙伴 · '+classes[trained(e,i)-1]+'传承 '+rankOf(e,i)+' 阶',3);
}
export function sortie(s,team,index){
 const e=s.empire,q=e.fronts[index],order=s.atlas.squads[index];
 if(!team.length||order.pause)return;
 for(const i of team)apprentice(e,i,2);
 const specialist=team.some(i=>trained(e,i)===campaigns[order.job][3]);
 const force=team.reduce((p,i)=>p+1+(trained(e,i)===1)+rankOf(e,i)*.25,0);
 q.damage=Math.min(99,q.damage+Math.max(0,5+(q.stage===4?1:0)-force-Number(specialist)-Math.min(2,team.filter(i=>trained(e,i)===2).length)));
 if(q.damage>=12){q.damage=0;q.rescues++;q.stage=0;return}
 q.stage++;
 if(q.stage<5)return;
 q.stage=0;q.wins++;q.damage=0;
 const loot=Math.ceil(3*force+Math.sqrt(q.wins))+(order.job===0?15:0);
 if(order.job===1)s.forge.ore+=25;
 if(order.job===2)e.fame+=5;
 if(order.job===3)for(const i of team)apprentice(e,i,10);
 q.loot+=loot;e.bank+=loot;e.fame+=2;
 if(q.wins===1||q.wins%25===0)record(e,'第 '+(index+1)+' 队攻克据点 · 星砂 +'+loot,1);
}
function roll(e){
 e.seed=(Math.imul(e.seed,1664525)+1013904223)>>>0;
 return e.seed/4294967296;
}
export function passage(s,seconds,allies){
 const e=s.empire;
 if(!e||!(seconds>0))return;
 const start=e.clock,rate=e.mode===6?2:1;
 e.clock+=seconds;
 let remaining=seconds*rate;
 while(remaining+1e-6>=900-e.luck){
  remaining=Math.max(0,remaining-(900-e.luck));e.luck=0;e.events++;
  const time=start+seconds-remaining/rate;
  const i=activeRift(s),n=1+capLevel(e);
  let msg;
  switch(Math.floor(roll(e)*7)){
   case 0:s.forge.ore+=n*32;msg='地底商队 · 矿石 +'+n*32;break;
   case 1:s.echo.essence+=n*120;msg='失落剑冢 · 剑魂 +'+n*120;break;
   case 2:{
    const list=allies.flatMap(([id],j)=>s.party.unlocked[id]?[j]:[]);
    if(list.length){
     const j=list[Math.floor(roll(e)*list.length)];
     e.xp[j]+=80;
     msg=allies[j][1]+' 探访古代导师 · 传承 +80';break;
    }
    e.bank+=36;msg='旅店密函 · 星砂 +36';break;
   }
   case 3:{
    if(i>=0&&e.zones[i].p<6){
     e.zones[i].p=Math.min(6,e.zones[i].p+2);msg=rifts[i].name+' 发现捷径 · 领主封印松动';break;
    }
    e.fame+=12;msg='重建星门 · 声望 +12';break;
   }
   case 4:e.fame+=18;msg='帝国守城战告捷 · 声望 +18';break;
   case 5:{
    const pet=Math.floor(roll(e)*pets.length);s.eternal.pets[pet]++;msg='救下迷途幻宠 · '+pets[pet]+' +1';break;
   }
   default:e.bank+=n*45;msg='星陨宝箱 · 星砂 +'+n*45;
  }
  record(e,msg,2,i,time);
 }
 e.luck+=remaining;
}
// World resources advance per kill, never during a preview or failed fight.
function objective(z,i,teams,risk){
 const k=++z.n;
 let p=0;
 switch(i){
  case 0: if(k%3===0){z.x=Math.min(6,z.x+1);p=1}break;
  case 1: z.x+=risk?2:1;if(z.x>=4){z.x=0;p=1}break;
  case 2: z.x=Math.floor(k/2)%2;if(k%2===0)p=1;break;
  case 3: if(k%8<4)z.x=Math.min(4,z.x+1);else if(z.x){z.x--;p=1}break;
  case 4: if(z.x>=4){z.x=0;p=2}else z.x++;break;
  case 5: if(k%6===0){z.x++;p=2}break;
  case 6: z.x=(z.x+1)%4;if(!z.x)p=2;break;
  case 7: z.x=Math.min(6,Math.floor(k/3));if(k%3===0)p=1;break;
  case 8: if(k%4===0){z.x++;p=risk?1:2}break;
  case 9: z.x=Math.min(6,z.x+teams);if(k%(teams>=2?2:4)===0)p=1;break;
  case 10: if(k%5===0){p=Math.max(1,Math.floor(z.x/2));z.x=0}else z.x++;break;
  case 11: if(k%5===0){z.x++;p=2}break;
 }
 z.p=Math.min(6,z.p+p);
}
export function conquest(s,m,team,away=false){
 const e=s.empire,i=m.rift;
 if(!e)return;
 if(m.secret)e.souls[m.land]++;
 if(!(i>=0))return;
 const w=rifts[i],z=e.zones[i];
 if(e.route===-2)e.cursor=i;
 if(z.p<6)objective(z,i,s.atlas.squads.filter(q=>!q.pause&&q.trips).length,m.side===2);
 if(!m.lord)return;
 const level=capLevel(e);
 const side=m.side||destiny(e,i);
 e.wins[i]++;e.falls++;e.sigils[i]|=side;
 e.souls[w.a]++;e.souls[w.b]++;
 const sand=(side===2?28:20)+Math.floor(Math.sqrt(e.wins[i]));
 e.bank+=sand;e.fame+=side===2?32:25;
 for(const j of team)apprentice(e,j,12);
 z.n=z.p=z.x=0;
 e.last={i,floor:s.floor,dmg:Math.round(m.flashDmg||0),team:team.map(n=>1+n),away,side};
 record(e,w.boss+' 陨落 · '+w.spell+' · 星砂 +'+sand,4,i);
 if(capLevel(e)>level)record(e,'帝国晋升 · '+capitals[capLevel(e)],1);
 if(e.queue.length&&s.pilot.enabled){e.mode=e.queue.shift();record(e,'新军令 · '+strategies[e.mode],1)}
 return w;
}
export const strength=(e,i)=>e.wins[i]+e.tempered[i];
export function forge(s,i){
 const e=s.empire;
 if(!e.wins[i]||strength(e,i)>=10)return false;
 const cost=80+20*strength(e,i);
 if(e.bank<cost)return false;
 e.bank-=cost;e.tempered[i]++;
 return true;
}
