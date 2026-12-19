import {chapters,chapter} from './chapters.js';
import {MOB_ROSTER,BALANCE} from './data.js';

// Only counters and preferences are saved. The catalogue, rewards, ranks and
// owned forms are derived, so loading a save never reapplies a bonus.
export const realms=['凡人','勇者','英雄','传奇','神话','半神','真神','古神','创世神','永恒'];
export const gates=[0,60,360,1800,5400,21600,86400,345600,1209600,5184000];
export const changes=['启程','武器附魔','浮游兵装','职业光翼','星辉领域','神环降临','诸神化身','星陨天象','神兵列阵','永恒星海'];
export const plans={smart:'自主远征',push:'极限推层',book:'补全图鉴',artifact:'神器猎人',soul:'首领追猎',gold:'资源积累',bond:'共鸣培养',forge:'神兵修行',study:'战技寻卷'};
export const tones=['#82f5cf','#c4f984','#ff9259','#81eaff','#ff829e','#ffe7a3','#cc98ff','#ffe08f'];
export const patrons=[...chapters.map(c=>c.boss),'九霄天龙'];
export const stages=['幼体','战将','王者','神临'];
export const contracts=[10,50,200,1000];
export const incantations=['冥镰收割','万木回春','熔火流星','冰河龙息','血月汲取','天罚剑雨','星界坍缩','天龙破阵'];
export const miracles=[
  ['安魂钟','生命低于四成时，直击伤害提高 50%'],
  ['常青之树','职业绝技恢复最大生命的 8%'],
  ['不灭熔炉','职业绝技点燃目标，每秒造成 60% 攻击伤害，持续 4 秒'],
  ['时间沙漏','职业绝技冰封敌群 1.5 秒'],
  ['永夜圣杯','暴击时恢复最大生命的 2%'],
  ['晨曦天仪','职业绝技额外积攒 12 点觉醒能量'],
  ['寂灭之书','全体宠物和首领的伤害提高 50%']
];
export const hasMiracle=(e,z)=>e?.artifact[z*15+14]>0;
export const names=('幽火灵犬 骨面枭 碧眼鸦 白骨狼 影翼蝠 赤尾狐 森角鹿 菌帽精 金针蜂 古木苗 '+
 '炎鬃狮 熔甲龟 火蜥 雏凰 焦岩牛 霜牙狼 雪团豹 帝企鹅 霜夜枭 幼霜龙 '+
 '绯瞳猫 赤翼蝠 兜帽狸 血甲豚 蔷薇蛇 晨光鹰 金翼狮 星角兽 天使侍从 孔雀王 '+
 '星海乌贼 独眼猫 暗星 幽冥龙 夜幕蝶 引魂灯 圣甲虫 灵角鹿 王冠蛙 火尾熊猫 '+
 '日光蛾 熔刺猬 炽焰犬 黑岩鼹 霜月兔 晶钳蟹 极地熊 血刺猬 绯衣狸 鬼面兽').split(' ');
export const habitats=names.map((_,i)=>i<35?Math.floor(i/5):[0,0,0,1,1,5,2,2,2,3,3,3,4,4,6][i-35]);
export const colors=['原生','闪光','异色','远古'];
export const jobs=['knight','reaver','oracle','shade'];
export const families=['冥火','青藤','焚天','霜月','绯夜','耀光','星渊'];
export const counts={pets:names.length,shiny:names.length,souls:8,wild:112,artifact:105,relic:56,odd:56};
export const tabs={pets:'幻宠',shiny:'异色宠',souls:'首领',wild:'生灵',artifact:'神器',relic:'遗物',odd:'奇珍',champion:'英灵',wings:'羽翼',skin:'幻武',title:'称号'};
const int=(n,cap=1e10)=>Number.isFinite(n)?Math.max(0,Math.min(cap,Math.floor(n))):0;
const arr=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<max?n:-1;
export function fresh(raw={}){
  raw=raw||{};
  const e={mode:Object.hasOwn(plans,raw.mode)&&typeof raw.mode==='string'?raw.mode:'smart',
    time:int(raw.time),kills:int(raw.kills),bosses:int(raw.bosses),dry:int(raw.dry,200),
    returning:raw.returning===true,nextHunt:int(raw.nextHunt)||400,zone:arr(7,i=>int(raw.zone?.[i])),duplicates:arr(7,i=>int(raw.duplicates?.[i],6)),
    pet:index(raw.pet,names.length),chief:index(raw.chief,8),wing:index(raw.wing,28),
    skin:index(raw.skin,84),title:index(raw.title,100),small:raw.small===true,
    prestige:int(raw.prestige,999),egg:index(raw.egg,names.length),hatch:int(raw.hatch,12)};
  if(e.prestige<10)e.prestige=0;
  for(const [key,n] of Object.entries(counts))e[key]=arr(n,i=>int(raw[key]?.[i]));
  const goal=raw.goal;
  if(goal&&['pets','shiny','wild','artifact','relic','odd','souls'].includes(goal.key)&&
      index(goal.i,counts[goal.key])>=0)e.goal={key:goal.key,i:goal.i,target:int(goal.target,1000)||1};
  for(const key of ['pet','chief','title','wing','skin']){
    if(e[key]>=0&&!unlocked(e,key,e[key]))e[key]=-1;
  }
  return e;
}
export const glory=e=>Math.floor(e.time)+e.kills*2+e.bosses*15;
export const rank=e=>gates.filter(n=>glory(e)>=n).length-1;
export const stage=n=>contracts.filter(t=>n>=t).length;
export const petRank=n=>[1,3,10,30,100].filter(t=>n>=t).length;
export const heroSteps=[10,35,100,300,800];
export const goalThreshold=i=>[2,5,12,25,50,100,250,500,1000,2500,5000,10000,20000,50000][i%14];
export function unlocked(e,key,i){
  if(key==='pet')return e.pets[i]>0;
  if(key==='chief')return stage(e.souls[i])>0;
  if(key==='champion')return e.souls[Math.floor(i/5)]>=heroSteps[i%5];
  if(key==='wing'||key==='wings')return rank(e)>=3+Math.floor(i/4);
  if(key==='skin')return e.zone[Math.floor(i/12)]>=[10,200,2000][Math.floor(i%12/4)];
  if(key==='title')return i<98?e.zone[Math.floor(i/14)]>=goalThreshold(i):i===98?e.bosses>=1000:rank(e)===9;
  return key==='souls'?stage(e[key][i])>0:e[key][i]>0;
}
export const sizes={...counts,souls:32,champion:35,wings:28,skin:84,title:100};
export const volume=Object.values(sizes).reduce((a,b)=>a+b,0);
export function census(e){
  const result={};
  for(const [key,n] of Object.entries(sizes)){
    if(key==='souls')result[key]=e.souls.reduce((a,b)=>a+stage(b),0);
    else if(counts[key])result[key]=e[key].filter(Boolean).length;
    else {let k=0;for(let i=0;i<n;i++)if(unlocked(e,key,i))k++;result[key]=k}
  }
  result.total=Object.values(result).reduce((a,b)=>a+b,0);
  return result;
}
export function power(e){
  if(!e)return 0;
  const c=census(e);
  // Each page matters. Books and living collections contribute even off duty.
  const level=rank(e);
  const extras=['artifact','relic','odd'].reduce((sum,k)=>sum+e[k].reduce((n,v)=>n+Math.max(0,v-1),0),0);
  return c.total+c.champion*2+c.artifact+c.souls*2+level*12+level**3+Math.floor(extras/10);
}
export function squad(e,key){
  const pets=key==='pets',pinned=pets?e.pet:e.chief;
  const list=[];
  for(let i=0;i<e[key].length;i++)if(e[key][i]>=(pets?1:10))list.push(i);
  const score=i=>pinned===i?Infinity:e[key][i]+(pets&&e.shiny[i]?3:0);
  const slots=pets?1+Number(rank(e)>=2)+Number(rank(e)>=5):1+Number(rank(e)>=3)+Number(rank(e)>=6);
  return list.sort((a,b)=>score(b)-score(a)).slice(0,slots);
}
export const region=(key,i)=>key==='pets'||key==='shiny'?habitats[i]:key==='souls'?Math.min(i,6):Math.floor(i/(counts[key]/7));
export const wildName=i=>families[Math.floor(i/16)]+'·'+(i%4?colors[i%4]:'')+MOB_ROSTER[chapters[Math.floor(i/16)].mobs[Math.floor(i%16/4)]].name;
export const antiqueNames={
 artifact:'断罪之刃 寒星剑 开天斧 穿心枪 追日弓 凤凰弓 不灭圣杯 神谕杯 龙魂坠 新月坠 太阳印 英雄冠 禁忌之书 星图 创世仪'.split(' '),
 relic:'祷文 秘卷 天球 灵珠 沙漏 焰晶 星砂 日冕'.split(' '),
 odd:'钥匙 羽毛 罗盘 假面 风灯 灵药 战盔 王玺'.split(' ')
};
export function label(key,i){
  if(key==='pets'||key==='shiny')return (key==='shiny'?'异色·':'')+names[i];
  if(key==='souls')return patrons[i];
  if(key==='wild')return wildName(i);
  if(key==='artifact'&&i%15===14)return miracles[region(key,i)][0];
  return families[region(key,i)]+'·'+antiqueNames[key][i%antiqueNames[key].length];
}
export const targetMet=(e,g=e.goal)=>!g||e[g.key][g.i]>=g.target;
export function track(e,key,i,target=1){
  e.goal={key,i,target};
  e.mode=key==='souls'?'soul':key==='artifact'?'artifact':'book';
}
function choose(list){return list[Math.floor(Math.random()*list.length)]}
function weakest(e,ids,key){
  return ids.reduce((a,b)=>e[key][a]<=e[key][b]?a:b);
}
const localPets=arr(7,z=>habitats.flatMap((zone,i)=>zone===z?[i]:[]));
export function variant(s,m){
  if(!s.eternal||m.isBoss)return;
  const c=chapter(s.floor),kind=c.mobs.findIndex(i=>MOB_ROSTER[i].id===m.id);
  if(kind<0)return;
  const e=s.eternal,base=c.i*16+kind*4,r=Math.random();
  let v=r<.002?3:r<.023?2:r<.115?1:0;
  if(e.zone[c.i]%480===479)v=3;
  if(e.goal?.key==='wild'&&e.goal.i-e.goal.i%4===base&&Math.random()<.05)v=e.goal.i%4;
  m.wild=base+v;
  if(v){
    m.name=colors[v]+'·'+m.name;
    m.tags=[...(m.tags||[]),colors[v]];
    m.gold*=v+1;
  }
}
export function credit(s,m,notify=()=>{},hint){
  const e=s.eternal,z=chapter(s.floor).i;
  if(!e)return;
  const before=rank(e),n=++e.zone[z];
  e.kills++;
  function earn(key,i,amount=1){
    const last=e[key][i];
    e[key][i]+=amount;
    if(last&&s.echo&&antiqueNames[key])s.echo.essence+=6;
    const change=key==='souls'?stage(e[key][i])>stage(last):key==='pets'?petRank(e[key][i])>petRank(last):!last;
    if(change)notify({key,i,name:label(key,i),count:e[key][i],new:!last});
  }
  if(m.isBoss){
    e.bosses++;
    const i=chapters.findIndex(c=>c.id===m.id);
    if(i>=0){
      earn('souls',i,e.souls[i]?2+Math.floor(Math.random()*4):10);
      if(e.souls.slice(0,7).every(v=>v>=10))earn('souls',7,e.souls[7]?1:10);
    }
  }else if(m.wild!=null)earn('wild',m.wild);
  const target=e.goal||hint;
  const goal=target&&region(target.key,target.i)===z?target:null;
  if(e.egg!==-1){
    if(--e.hatch<=0){
      const i=e.egg;
      earn('pets',i);
      if(Math.random()<.035||e.pets[i]%25===0||goal?.key==='shiny'&&goal.i===i&&Math.random()<.14)earn('shiny',i);
      e.egg=-1;e.hatch=0;
    }
  }else if(e.kills===1||m.isBoss||n%32===0||Math.random()<.018){
    const pool=localPets[z];
    const aim=goal&&['pets','shiny'].includes(goal.key)&&Math.random()<.55;
    e.egg=aim?goal.i:n%4===0?weakest(e,pool,'pets'):choose(pool);
    e.hatch=e.kills===1?4:12;
    notify({key:'egg',i:e.egg,name:'灵卵 · '+names[e.egg]});
  }
  if(n===10||++e.dry>=80||Math.random()<(m.isBoss ? .27:.021)){
    e.dry=0;
    const r=Math.random();
    let key=r<.09?'odd':r<.4?'relic':'artifact';
    const focus=goal&&antiqueNames[goal.key];
    if(focus)key=goal.key;
    const pool=arr(counts[key]/7,j=>j+counts[key]/7*z);
    let i=choose(pool);
    if(e.duplicates[z]>=4){
      i=focus?goal.i:weakest(e,pool,key);
      e.duplicates[z]=0;
    }
    if(e[key][i])e.duplicates[z]++;
    earn(key,i);
  }
  if(before!==rank(e))notify({key:'realm',i:rank(e),name:realms[rank(e)]});
  if(e.goal&&targetMet(e)){
    notify({key:'done',name:label(e.goal.key,e.goal.i)});
    delete e.goal;
    e.mode='smart';
    e.returning=true;
  }
}


// Routing happens at the boundary of a cleared wave. Only a clear can move
// the frontier. Earlier chapters can be farmed without resetting a run.
export function nextFloor(s){
  if(s.stayFloor)return s.floor;
  const e=s.eternal,front=Math.max(s.floor+1,s.frontier||1);
  if(!e||!s.pilot?.enabled)return s.floor+1;
  if(e.mode==='push')return front;
  const zones=chapters.filter(c=>c.i*5+1<=front);
  const bossZones=zones.filter(c=>(c.i+1)*5<=front);
  if(e.goal){
    const g=e.goal;
    if(g.key==='souls'){
      const z=g.i===7?e.souls.slice(0,7).findIndex(n=>n<10):g.i;
      const dest=z===-1?5:(z+1)*5;
      return dest<=front?dest:front;
    }
    const dest=region(g.key,g.i)*5+1;
    if(dest>front)return front;
    return dest+(s.floor>=dest&&s.floor<dest+3?s.floor-dest+1:0);
  }
  if(e.mode==='gold')return front<=5?front:Math.max(1,front-(front%5===1?2:1));
  if(e.mode==='soul')return bossZones.length?(weakest(e,bossZones.map(z=>z.i),'souls')+1)*5:front;
  if(e.mode==='book'||e.mode==='artifact'){
    if(e.kills%100<12)return front;
    function missing(c){
      const z=c.i;
      const art=e.artifact.slice(z*15,z*15+15).filter(n=>!n).length;
      if(e.mode==='artifact')return art;
      return art+e.wild.slice(z*16,z*16+16).filter(n=>!n).length+localPets[z].filter(i=>!e.pets[i]).length*3;
    }
    const z=zones.sort((a,b)=>missing(b)-missing(a)||e.zone[a.i]-e.zone[b.i])[0];
    return missing(z)>0?z.i*5+1+e.zone[z.i]%Math.min(4,front-z.i*5):front;
  }
  if(e.returning){delete e.returning;return front}
  // Every few hundred kills, strengthen a neglected contract before pushing on.
  if(front>10&&bossZones.length&&e.kills>=e.nextHunt){
    e.nextHunt=e.kills+250;
    const z=weakest(e,bossZones.map(z=>z.i),'souls');
    if((z+1)*5<front){e.returning=true;return (z+1)*5}
  }
  return s.floor+1;
}

export function unitSkill(e,key,i){
  const boss=key==='souls',z=boss?i:habitats[i];
  const tier=boss?stage(e.souls[i]):petRank(e.pets[i]);
  const amount=(boss?1.8+tier*1.2:.44+tier*.36+(e.shiny[i] ? .65:0))*(hasMiracle(e,6)?1.5:1);
  return {boss,z,i,tier,amount,area:boss||z===2||z===6,
    color:tones[z],spell:boss?incantations[i]:names[i],key};
}
