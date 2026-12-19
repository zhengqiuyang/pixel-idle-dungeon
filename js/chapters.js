// One gate every five floors. Higher cycles retain the existing endless scaling.
export const chapters=[
 ['遗忘墓园','骸骨君王','boneLord',11,72,'亡者行军','灵魂虹吸',[3,7,1,0],'紫雾漫过墓碑。亡者听见了远征的钟声。'],
 ['腐化森林','千眼树魔','treant',26,40,'荆棘围城','万眼汲取',[4,0,2,1],'林间每一道目光，都连着同一条树根。'],
 ['熔岩地狱','炎狱暴君','golem',40,69,'地脉崩裂','熔岩喷涌',[6,5,2,3],'熔炉的心跳在桥下回响。'],
 ['永冻神殿','冰霜巨龙','dragon',55,29,'极寒吐息','冰锥风暴',[7,5,3,1],'王国沉睡在冰下，唯有守卫仍在飞翔。'],
 ['血月王城','吸血鬼始祖','vampire',70,56,'绯红献祭','血月虹吸',[1,7,3,6],'每逢红月升起，王城便多出一座空坟。'],
 ['天空圣域','堕落六翼天使','seraph',80,19,'圣裁之剑','天罚雷阵',[5,7,6,3],'羽翼遮蔽日光，圣殿已无人回应祈祷。'],
 ['虚空深渊','吞噬世界之神','void',90,46,'星核坍缩','万物归寂',[7,6,5,4],'吞下最后一颗星后，深渊盯上了你的火。']
].map(([name,boss,id,x,y,first,final,mobs,lore],i)=>({name,boss,id,x,y,moves:[first,final],mobs,lore,i}));
export const chapter=floor=>chapters[Math.floor((floor-1)/5)%chapters.length];
export const forms={
 knight:['六翼圣裁者','万剑审判','全场圣剑，获得 25% 生命护盾','#ffda7b'],
 reaver:['深渊魔神','毁灭天地','损血越多伤害越高，回复 30% 生命','#ff6533'],
 oracle:['星界支配者','星辰坠落','星雨冻结全场 3 秒','#79deff'],
 shade:['暗影君主','百鬼夜行','分身斩杀，半血以下伤害翻倍','#cf84ff']
};
export const encounters={
 thief:['宝藏哥布林','8 秒内击败前排，夺取三件装备'],
 raid:['亡灵狂潮','敌军增援，击杀金币翻倍'],
 shrine:['觉醒祭坛','立即充满觉醒能量'],
 cache:['黄金宝箱','击败守卫，必得史诗或更高品质装备'],
 rift:['虚空裂隙','怪物生命提高 30%，每只必掉装备']
};

// Only the matching chapter boss can roll its trophy.
export const trophies=[
 ['骨王遗冕','head',12,'每场抵挡一次致命伤，击杀额外获得 25% 金币。',[['cheatDeath',1],['goldOnKill',.25]]],
 ['千眼藤甲','armor',5,'反弹 30% 伤害，直击吸血 5%。',[['reflect',.3],['lifesteal',.05]]],
 ['裂狱战斧','weapon',9,'点燃敌人 5 秒，每秒造成 35% 攻击，暴击伤害 +25%。',[['burnOnHit',.35,{dur:5}],['critDmg',.25]]],
 ['霜龙之瞳','trinket',1,'暴击使敌人减速 40% 持续 3 秒，并获得 4% 生命护盾。',[['chillOnCrit',.4,{dur:3}],['shieldOnCrit',.04]]],
 ['绯月双生','weapon',11,'直击吸血 10%，暴击伤害 +45%。',[['lifesteal',.1],['critDmg',.45]]],
 ['折翼圣痕','trinket',16,'暴击召唤 90% 攻击的连锁闪电，伙伴技能冷却减少 0.5 秒。',[['chainLightning',.9],['partyCdrOnCrit',.5]]],
 ['噬星者','weapon',10,'暴击伤害 +50%，对生命低于 25% 的目标增伤 75%。',[['critDmg',.5],['execute',.75,{threshold:.25}]]]
].map(([name,slot,art,description,effects],i)=>({
  id:'abyss-'+chapters[i].id,name,slot,art,description,
  baseStats:{weapon:{atk:13},armor:{def:7},head:{hp:60},trinket:{crit:8,aspd:16}}[slot],
  hooks:effects.map(([effect,value,opts])=>({effect,value,...opts}))
}));
