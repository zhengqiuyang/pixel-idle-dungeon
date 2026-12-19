import {chapters,chapter} from './chapters.js';

export const allies=[
 ['vera','薇拉','秘法使',0,21,'灼烧'],['irene','艾琳','圣愈者',0,23,'治愈'],['kai','凯','影刃',0,25,'斩杀'],
 ['wight','莫尔','亡誓骑士',5,2,'护盾'],['ranger','芙蕾','绿林猎手',10,3,'穿透'],['smith','奥恩','熔炉卫士',15,7,'灼烧'],
 ['frost','希瓦','冰冠女巫',20,10,'冻结'],['countess','莉薇','血月伯爵',25,12,'汲取'],['lance','莱恩','圣翼枪骑',30,16,'蓄能'],
 ['void','诺克斯','占星师',35,19,'崩解'],['engineer','米娅','机弩师',55,28,'破军'],['ronin','凛','雷切剑客',75,22,'追击']
];
export const slots=['强攻','牵制','守御'];
export const unitIds=allies.map(r=>r[0]);
const book=[
 ['葬魂斩','斩杀'],['幽魂锁','迟滞'],['白骨壁垒','护盾'],
 ['翠矢齐发','穿透'],['荆棘牢笼','破军'],['古树回春','治愈'],
 ['熔岩喷涌','灼烧'],['炎枪破阵','崩解'],['涅槃之火','汲取'],
 ['冰棱风暴','穿透'],['永冻锁链','冻结'],['冰晶守护','护盾'],
 ['绯月收割','汲取'],['蝠群夜袭','迟滞'],['献血圣杯','治愈'],
 ['天罚剑雨','穿透'],['圣裁长枪','破军'],['黎明祝祷','蓄能'],
 ['星核爆裂','追击'],['虚空吞噬','崩解'],['日蚀结界','护盾']
];
export const perks={斩杀:'半血以下双倍伤害',灼烧:'追加 3 秒燃烧',冻结:'冻结 1.3 秒',迟滞:'推迟敌人下一击',
 治愈:'恢复 16% 生命',护盾:'获得 18% 护盾',汲取:'吸取 9% 生命',蓄能:'觉醒能量 +25',穿透:'全体受击',
 破军:'清除护卫，首领增伤',崩解:'目标后续 4 秒承伤 +30%',追击:'追加两次追击'};
const masters=['秘法雷鸣','圣莲净界','残月刃','亡誓战旗','风矢贯星','地心熔锤','绝零时刻','鲜血之誓','圣翼号令','引力坍缩','连弩阵地','惊雷三闪'];
export const spells=book.concat(allies.map((a,i)=>[masters[i],a[5]])).map(([name,kind],i)=>({
 i,name,kind,icon:i<21?i:allies[i-21][4],slot:i<21?i%3:[0,2,0,2,0,0,1,2,2,1,1,0][i-21],
 tone:['#62f7e3','#93ff91','#ffa052','#89daff','#ff637e','#ffeb96','#c69cff','#8cd8ff','#cb9dff','#86eaff','#ffd599'][Math.floor(i/3)]
}));
export const lesson=i=>i<21?chapters[Math.floor(i/3)].name+(i%3===2?' · 首领':' · 狩猎'):allies[i-21][1]+' · 默契 60';
export const grade=n=>n?1+Math.floor(Math.log2(n)):0;
export const level=(s,i)=>1+Math.floor(Math.sqrt(s.tome.favor[i]/60));
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const int=n=>Number.isSafeInteger(n)&&n>0?n:0;
export function library(a={}){
  const pages=list(spells.length,i=>int(a?.pages?.[i]));
  return {pages,favor:list(12,i=>int(a?.favor?.[i])),dry:list(7,i=>int(a?.dry?.[i])%18),
    pins:list(3,k=>{const i=a?.pins?.[k];return Number.isInteger(i)&&pages[i]&&spells[i]?.slot===k?i:-1}),
    teach:Number.isInteger(a?.teach)&&spells[a.teach]?a.teach:-1,
    casts:list(spells.length,i=>int(a?.casts?.[i])),rotate:a?.rotate!==false};
}
export function recruit(s,cleared=0){
  for(const [id,,,floor] of allies.slice(3)){
    if(cleared===floor||s.bestFloor>floor||floor<=35&&(s.eternal.souls[floor/5-1]>=10||s.echo.wins[floor/5-1])){
      s.party.unlocked[id]=true;
      s.party.levels[id]=level(s,unitIds.indexOf(id));
    }
  }
}
export function formation(s){
  const {active,unlocked}=s.party;
  if(!s.tome.rotate||!s.pilot.enabled||!s.pilot.party)return;
  const boss=s.floor%5===0,defense=s.echo.train&&s.echo.reason===1;
  const priority=[s.eternal.mode==='study'?s.tome.teach-21:-1,...(defense?[1,3,6]:boss?[6,11,10,2,8,3,1]:[4,9,5,0,7,8,1]),...unitIds.keys()];
  const roster=[...new Set(priority)].map(i=>unitIds[i]).filter(id=>id&&unlocked[id]).slice(0,3);
  if(active.join()!==roster.join())s.party.active=roster;
}
export function deck(s,boss=s.floor%5===0){
  const b=s.tome,defend=s.echo.train&&s.echo.reason===1;
  return b.pins.map((pin,k)=>{
    if(pin>=0)return pin;
    let top=0,id=-1;
    for(const x of spells){
      if(k!==x.slot||!b.pages[x.i])continue;
      const score=grade(b.pages[x.i])+(x.i>=21?1:0)+(defend?['护盾','治愈','冻结']:boss?
        ['崩解','斩杀','破军','追击']:['穿透','蓄能','灼烧']).includes(x.kind)*3;
      if(score>top){top=score;id=x.i}
    }
    return id;
  });
}
export function study(s,m,notify=()=>{}){
  const b=s.tome,z=chapter(s.floor).i;
  if(!b)return;
  const learn=i=>{
    if(!b.pages[i]++)notify({i,name:spells[i].name});
    if(b.teach===i){b.teach=-1;if(s.eternal.mode==='study'){s.eternal.mode='smart';s.eternal.returning=true}}
  };
  if(m.isBoss){learn(z*3+2);recruit(s,s.floor)}
  else if(++b.dry[z]>=18||s.eternal.zone[z]===3||Math.random()<.035){
    b.dry[z]=0;
    const base=z*3;
    learn(b.teach===base||b.teach===base+1?b.teach:base+Number(b.pages[base]>b.pages[base+1]));
  }
  for(let i=0;i<12;i++){
    const id=unitIds[i];
    if(!s.party.unlocked[id])continue;
    const before=b.favor[i];
    b.favor[i]+=s.party.active.includes(id)?(m.isBoss?10:3):1;
    if(before<60&&b.favor[i]>=60||Math.floor(before/300)<Math.floor(b.favor[i]/300))learn(i+21);
    if(i>=3)s.party.levels[id]=level(s,i);
  }
}
export function studyRoute(s,front){
  const i=s.tome.teach;
  if(i<0||i>=21)return front;
  const z=Math.floor(i/3);
  return Math.min(front,z*5+(i%3===2?5:1+s.eternal.zone[z]%4));
}
export function supportRate(s){
  const team=s.party.active.reduce((v,id)=>{
    const i=unitIds.indexOf(id);
    return v+(i<3?.36:.47+level(s,i)*.035);
  },0);
  return team+deck(s).reduce((v,id)=>v+(id<0?0:.39+.05*grade(s.tome.pages[id])),0);
}
