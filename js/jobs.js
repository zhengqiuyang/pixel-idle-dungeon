export const jobs={
  knight:{name:'初火骑士',color:'#ffcf77',art:'黎明裁决',style:'剑盾 · 守护',detail:'2 倍圣光斩，获得生命上限 5% 的护盾。',power:2,speed:1,force:1,duration:.45,contact:.18},
  reaver:{name:'烬斧狂战',color:'#ff8554',art:'炼狱断层',style:'巨斧 · 重击',detail:'3 倍劈地。每损失 1% 生命，绝技伤害提高 1%。',power:3,speed:.76,force:1.33,duration:.6,contact:.27},
  oracle:{name:'霜星术师',color:'#70e6ff',art:'极夜冰葬',style:'法杖 · 控场',detail:'2.4 倍冰爆，敌人攻击速度降低 35%，持续 2 秒。',power:2.4,speed:.9,force:1.12,duration:.5,contact:.23},
  shade:{name:'暮影双刃',color:'#d7a0ff',art:'千影绝杀',style:'双刃 · 追击',detail:'2 倍交叉斩。目标生命不高于 35% 时提高到 4 倍。',power:2,speed:1.45,force:.72,duration:.36,contact:.1368}
};
export const forms=['初火','耀银','神铸'];
export function jobId(id){return typeof id==='string'&&Object.hasOwn(jobs,id)?id:'knight'}
export function equipmentForm(eq={}){
  let points=0;
  for(const slot of ['weapon','head','armor','trinket']){
    const item=eq[slot];
    if(item)points+=item.uniqueId?10:1+(item.rarity??0);
  }
  return {points,tier:points>=10?2:points>=4?1:0};
}
