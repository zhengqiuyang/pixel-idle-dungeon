import {trophies} from './chapters.js';
import {jobs,jobId} from './jobs.js';

// The three nodes in a branch are sequential. Five points allow one capstone.
export const trees={
  knight:[
    ['sun','圣光审判',5,'直击伤害 +10%','绝技追加 80% 攻击的圣光','绝技再降下两道 90% 圣剑'],
    ['thorn','荆棘反伤',3,'反弹所受攻击的 25%','受击再反弹 50% 攻击','受击召出荆棘，追加 120% 攻击'],
    ['wall','不死壁垒',16,'受伤减少 10%','绝技再获 6% 生命护盾','每战首次致命伤留 30% 生命并震击']
  ],
  reaver:[
    ['blood','吸血狂怒',0,'直击吸血 6%','半血以下直击增伤 40%','绝技血爆，造成 180% 攻击并吸血'],
    ['lava','熔岩爆破',6,'直击点燃，每秒 15% 攻击','点燃提高至每秒 35% 攻击','绝技引爆熔岩，追加 200% 攻击'],
    ['spin','旋风连斩',2,'攻速 +10%','普攻追斩 25% 攻击','绝技再旋斩三次，每次 55% 攻击']
  ],
  oracle:[
    ['ice','冰封领域',1,'直击减速 20% 持续 2 秒','对减速目标增伤 25%','绝技冻结 1 秒并引发 120% 冰爆'],
    ['bolt','雷霆风暴',10,'暴击率 +8 个百分点','暴击落雷，追加 65% 攻击','绝技引发三道 70% 连雷'],
    ['star','陨石天灾',9,'直击伤害 +12%','绝技召唤 100% 攻击的陨石','再坠两颗陨石，每颗 90% 攻击']
  ],
  shade:[
    ['venom','万毒缠身',14,'每次直击叠毒，每层每秒 9% 攻击，最多 5 层','毒层上限提高至 9','绝技引爆毒素，每层追加 36% 攻击'],
    ['echo','分身乱舞',8,'攻速 +10%','普攻唤影，追加 30% 攻击','绝技再唤两道分身，各 85% 攻击'],
    ['blade','暴击处刑',11,'暴击率 +8 个百分点','暴击伤害提高 35%','半血以下绝技必暴击，追加 120% 攻击']
  ]
};
export const sets={
  dawn:['曙光誓约',5,'受到伤害降低 12%','绝技获得 10% 生命护盾并召唤圣剑'],
  ember:['焚天战铠',6,'直击伤害 +15%','绝技触发 200% 熔岩爆破'],
  winter:['霜月之冠',7,'直击减速 25% 持续 2 秒','绝技冻结 1 秒并追加 160% 冰爆'],
  raven:['夜鸦之翼',8,'暴击率 +10 个百分点','每次普攻召唤分身追加 55% 攻击']
};
export const relics=[
  ['harvester','鲜血收割者','weapon',{atk:13},'击杀召唤血影，接下来 4 次普攻追击 65% 攻击。'],
  ['glacier','永冻之心','trinket',{crit:8,aspd:15},'直击减速 30%。击杀减速目标引发冰爆，下个敌人承受 200% 攻击。'],
  ['tempest','雷神之怒','weapon',{atk:12},'暴击连锁落雷三次，每次造成 45% 攻击。'],
  ['lich','冥王遗骨','head',{hp:54},'击杀召出骷髅，最多 3 名。每名每 1.5 秒造成 30% 攻击。'],
  ['phoenix','不灭凤凰','armor',{def:6},'每战首次致命伤时满血重生，焚天造成 300% 攻击。']
];
export function budget(s){return Math.min(5,1+Math.floor((s.bestFloor||1)/3))}
export function ranks(s,job=s.job){
  return Object.fromEntries(trees[jobId(job)].map(([key])=>[key,s.paths?.[key]||0]));
}
export function spare(s,job=s.job){return budget(s)-Object.values(ranks(s,job)).reduce((a,b)=>a+b,0)}
export function learn(s,key){
  if(!Object.hasOwn(jobs,s.job))return false;
  const list=ranks(s);
  if(key==='reset'){
    for(const k of Object.keys(list))delete s.paths[k];
  }else{
    if(!Object.hasOwn(list,key)||spare(s)<=0||list[key]>=3)return false;
    s.paths[key]=list[key]+1;
  }
  return true;
}
export function cleanPaths(s,raw){
  const out={};
  for(const job in trees){
    let left=budget(s);
    for(const [key] of trees[job]){
      const n=Math.max(0,Math.min(left,3,Math.floor(Number(raw?.[key])||0)));
      if(n)out[key]=n;
      left-=n;
    }
  }
  return out;
}
export function counts(eq){
  const out={dawn:0,ember:0,winter:0,raven:0};
  for(const item of Object.values(eq))if(item?.setId&&Object.hasOwn(out,item.setId))out[item.setId]++;
  return out;
}
export function build(s){
  const result={...ranks(s),...counts(s.equipped)};
  for(const it of Object.values(s.equipped))if(it?.uniqueId)result[it.uniqueId]=true;
  return result;
}
export function collectionId(it){
  if(!it)return '';
  if(it.uniqueId)return it.uniqueId;
  if(it.setId)return it.setId+'-'+it.slot;
  return it.rarity===3?'legend-'+it.slot:'';
}
export function discover(s,it){
  const key=collectionId(it);
  if(!key||s.collection.includes(key))return false;
  s.collection.push(key);
  return true;
}
export function symbol(it){
  const trophy=trophies.find(u=>u.id===it.uniqueId);
  if(trophy)return trophy.art;
  const i=relics.findIndex(([id])=>it.uniqueId===id);
  return i>=0?i:sets[it.setId]?.[1]??({weapon:9,head:12,armor:4,trinket:15}[it.slot]??13);
}
