// The order within a school is also the order on the painted sheets.
export const moves = [
  {id:'sunder', from:'crack', name:'碎甲圣裁', color:'#ffd27d', desc:'圣剑追击，造成 165% 攻击伤害。破甲目标提高至 300%。'},
  {id:'drain', from:'crack', name:'汲血之刃', color:'#ff7884', desc:'造成 135% 攻击伤害，回复最大生命的 7%。'},
  {id:'rift', from:'crack', name:'地火奔涌', color:'#ffa353', desc:'地火横扫敌阵，对每个目标造成 165% 攻击伤害。'},
  {id:'rush', from:'shield', name:'苍穹盾冲', color:'#78caff', desc:'冲击全场，造成 110% 攻击伤害，敌军停手 1.2 秒。'},
  {id:'grace', from:'shield', name:'翠羽圣域', color:'#bcff8b', desc:'净化中毒并恢复最大生命的 12%。'},
  {id:'briar', from:'shield', name:'荆棘王冠', color:'#e8a0ff', desc:'持续 5 秒，受击后反刺敌人，造成 95% 攻击伤害。'},
  {id:'reap', from:'warcry', name:'猩红断头台', color:'#ff7d62', desc:'造成 180% 攻击伤害，敌人生命不高于 35% 时提高至 450%。'},
  {id:'pack', from:'warcry', name:'群狼夜袭', color:'#7bf7ec', desc:'三只幽狼依次扑向敌阵，每次造成 70% 全场伤害。'},
  {id:'rewind', from:'warcry', name:'逆转沙漏', color:'#fbd588', desc:'全部起手技能冷却缩短 3 秒，积攒 15 点觉醒能量。'}
];
export const schools = ['crack','shield','warcry'];
export const byId = Object.fromEntries(moves.map((m,i)=>[m.id,{...m,tile:i}]));
export const styles = {balanced:'应变',assault:'强攻',survive:'坚守',collect:'收集'};
export const thresholds = [1,8,30];
export function stars(n=0){return thresholds.filter(t=>n>=t).length}
export const spiritSteps=[100,500,2000];
export const spiritNames=['','战魂','英魂','神魂'];
export const spiritTier=(n=0)=>spiritSteps.filter(t=>n>=t).length;
export function potency(n){
  const tier=spiritTier(n);
  const echo=tier>0&&n%(6-tier)===0;
  return [1,1,1.2,1.5][stars(n)]*(echo?2:1);
}
export function mastery(s){
  let known=0,total=0,used=0,spirits=0;
  for(const {id} of moves){
    const n=s.practice?.[id]||0;
    known+=Number(n>0);
    total+=stars(n);
    spirits+=Number(n>=spiritSteps[0]);
    used+=n;
  }
  const rank=Math.floor(used/30);
  const treasures=s.collection?.length||0;
  return {known,total,used,rank,spirits,treasures,bonus:total+rank*8+treasures};
}
export function cleanPractice(raw){
  const out={};
  for(const {id} of moves){
    if(Number.isSafeInteger(raw?.[id])&&raw[id]>0)out[id]=Math.min(raw[id],1e9);
  }
  return out;
}
export function pilotSettings(raw,initialGold=0){
  const p={
    enabled:true, style:'balanced', counter:true, gear:true, gold:true, party:true,
    paths:true, choices:true, retreat:true, embers:false, fixed:{}, reserve:initialGold
  };
  for(const k in p)if(typeof p[k]==='boolean'&&typeof raw?.[k]==='boolean')p[k]=raw[k];
  if(typeof raw?.style==='string'&&Object.hasOwn(styles,raw.style))p.style=raw.style;
  if(Number.isFinite(raw?.reserve))p.reserve=Math.max(0,Math.floor(raw.reserve));
  for(const from of schools){
    const id=raw?.fixed?.[from];
    if(typeof id==='string'&&byId[id]?.from===from)p.fixed[from]=id;
  }
  return p;
}

// Re-evaluate at impact. The opener can kill its target or a poison tick
// can change the safest move before the follow-up lands.
export function chooseMove(s,from,scene){
  const p=s.pilot||{}, style=p.style;
  const fixed=p.fixed?.[from];
  const pick=(id,reason)=>({id,reason});
  if(byId[fixed]?.from===from)return pick(fixed,'指定连招');
  const hp=s.hero.hpNow/s.hero.maxHp;
  const hurt=hp<(style==='survive' ? .82 : style==='assault' ? .26 : .5);
  if(from==='shield'&&(scene.poison||hurt))return pick('grace',scene.poison?'净化中毒':'生命告急');
  if(from==='crack'&&hurt)return pick('drain','汲血续战');
  if(style==='collect'){
    const list=moves.filter(m=>m.from===from);
    list.sort((a,b)=>(s.practice[a.id]||0)-(s.practice[b.id]||0));
    return pick(list[0].id,'修习招式');
  }
  if(from==='crack'){
    if(scene.crowd)return pick('rift','群敌压境');
    return pick('sunder',scene.broken?'破甲追击':'单体强袭');
  }
  if(from==='shield'){
    if(scene.crowd||scene.boss||style==='assault')return pick('briar','借力反伤');
    return pick('rush','压制敌军');
  }
  if(scene.hp<=.35)return pick('reap','残血处刑');
  if(scene.crowd)return pick('pack','狼群围猎');
  if(style==='assault'||scene.boss)return pick('pack','集火强敌');
  return pick('rewind','加速循环');
}
