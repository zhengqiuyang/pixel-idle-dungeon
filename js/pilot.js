import { UPGRADES, upgradeCost, BALANCE } from './data.js';
import { buyUpgrade, computeDerived } from './state.js';
import { itemStats, myth } from './smithing.js';
import { trees, learn, spare } from './builds.js';
import { COMPANIONS, companionUpgradeCost } from './skills.js';
import { RELICS } from './relics.js';
import { EVENTS } from './narrative.js';
import { census,rank } from './eternity.js';
import {stalled} from './night.js';
import { mastery, spiritNames } from './techniques.js';

const weights={
  balanced:[1.7,1.1,1,.9,1.3], assault:[2.6,.7,.55,1.5,2],
  survive:[1.35,2,1.6,.7,1], collect:[1.7,1.1,1,1,1.4]
};
const branches={
  knight:[0,2,1], reaver:[1,0,2], oracle:[2,0,1], shade:[2,1,0]
};
export const strength=s=>Math.round(s.hero.atk*s.hero.aspd*(1+.5*s.hero.critChance));
export function snapshot(s){
  return {floor:s.frontier,archive:census(s.eternal).total,realm:rank(s.eternal),level:s.hero.level,dps:strength(s),hp:s.hero.maxHp,
    kills:s.stats.kills,boss:s.stats.bossKills,gold:s.stats.totalGold,
    collection:s.collection.length,...mastery(s)};
}

function gearValue(it,s){
  if(!it)return -1;
  const stats=itemStats(it);
  const w=weights[s.pilot.style];
  const value=UPGRADES.reduce((sum,u,i)=>sum+(stats[u.id]||0)*w[i]/u.per,0);
  return value+(it.affixes?.length||0)*1.5+it.rarity*.5+
    (it.setId?3:0)+(it.uniqueId?6:0)+(myth(it)?10:0);
}

function betterItem(s){
  const best={};
  for(const item of s.inventory){
    const old=s.equipped[item.slot];
    if(item.locked||old?.locked||old?.plus||old?.pity||old?.socket!=null)continue;
    // Keep the build, but let a higher-floor roll of the same piece replace it.
    if(old?.setId&&old.setId!==item.setId)continue;
    if(old?.uniqueId&&old.uniqueId!==item.uniqueId)continue;
    const score=gearValue(item,s);
    if(score>(best[item.slot]?.score??gearValue(old,s)))best[item.slot]={item,score};
  }
  return Object.values(best).sort((a,b)=>b.score-a.score)[0]?.item;
}

// Reserve gold for the first companion before spending it on incremental stats.
function grow(s,actions,record){
  const p=s.pilot, roster=s.party, cost=COMPANIONS.vera.unlock.cost.gold;
  const saving=p.party&&!roster.unlocked.vera&&s.stats.bossKills>0;
  if(p.party){
    const free=Object.keys(COMPANIONS).find(id=>roster.unlocked[id]&&!roster.active.includes(id));
    if(s.tome.rotate&&free&&roster.active.length<3&&actions.deployCompanion(free,true))record('伙伴上阵',COMPANIONS[free].name);
    if(saving&&s.gold-p.reserve>=cost&&actions.recruitCompanion('vera'))record('招募伙伴',COMPANIONS.vera.name);
    if(p.embers){
      const missing=['irene','kai'].find(id=>!roster.unlocked[id]);
      if(missing){
        if(s.embers>=COMPANIONS[missing].unlock.cost&&actions.recruitCompanion(missing))record('招募伙伴',COMPANIONS[missing].name);
      }else{
        const id=roster.active.filter(id=>COMPANIONS[id]).sort((a,b)=>roster.levels[a]-roster.levels[b])[0];
        if(id&&s.embers>=companionUpgradeCost(roster.levels[id])&&actions.upgradeCompanion(id))record('伙伴升级',COMPANIONS[id].name);
      }
    }
  }
  if(p.paths&&spare(s)>0){
    const route=branches[s.job];
    const order=p.style==='survive'?[route[1],route[0],route[2]]:route;
    for(const i of order){
      const [key,label]=trees[s.job][i];
      if(!learn(s,key))continue;
      computeDerived(s);
      record('自动加点',label+' · '+s.paths[key]+' 阶');
      break;
    }
  }
  if(p.gear){
    const item=betterItem(s);
    if(item&&actions.equipItem(item.uid))record('自动换装',item.name);
  }
  if(!p.gold||saving&&!roster.unlocked.vera)return;
  const weight=weights[p.style],levels={};
  for(let step=0;step<12;step++){
    const options=UPGRADES.map((u,i)=>{
      const price=upgradeCost(u,s.upgrades[u.id]);
      return {u,price,rank:price/weight[i]};
    }).filter(o=>o.price<=s.gold-p.reserve).sort((a,b)=>a.rank-b.rank);
    const pick=options.find(o=>buyUpgrade(s,o.u.id).bought);
    if(!pick)break;
    const key=pick.u.name;
    levels[key]=(levels[key]||0)+1;
  }
  if(Object.keys(levels).length)record('自动强化',Object.entries(levels).map(([k,n])=>k+' +'+n).join(' · '));
}

function decide(s,actions,record){
  const roll=s.pendingRelics[0];
  if(roll){
    const tag=s.relicAutoTag||({survive:'survive',collect:'economy'}[s.pilot.style]||'crit');
    const options=RELICS.filter(r=>roll.options.includes(r.id));
    const fresh=options.filter(r=>!s.relics.includes(r.id));
    const choice=fresh.find(r=>r.tag===tag)||fresh[0]||options[0];
    if(choice&&actions.pickRelic(roll.id,choice.id))record('获得遗物',choice.name);
  }
  const e=s.pendingEvents[0];
  const def=EVENTS.find(v=>v.id===e?.eventId);
  if(!def)return;
  const ranked={buffAll:10,buffAtk:9,freeItem:7,goldGain:5,healFull:s.hero.hpNow<s.hero.maxHp*.35?12:1};
  const choice=def.choices.map((c,i)=>({i,score:(ranked[c.effect?.type]||0),risk:c.risk}))
    .filter(c=>c.score>0&&c.risk!=='高').sort((a,b)=>b.score-a.score)[0];
  if(choice&&actions.resolveEvent(e.id,choice.i))record(def.name,def.choices[choice.i].label);
}

// Runs on the simulation clock in town and in battle, never on the title.
// No DOM clicks, no synthetic kills. Purchases go through the same game actions.
export function expedition(s,combat,actions,baseline,log){
  let start=baseline,history=[],fallen=0,floor=s.floor,cool=0,elapsed=0,seconds=0,lastMove,milestone,recent;
  function record(label,detail){
    history.unshift({label,detail,floor:s.floor});
    history.length=Math.min(12,history.length);
  }
  return {
    reset(){
      start=snapshot(s);history=[];seconds=elapsed=cool=fallen=0;floor=s.floor;lastMove=milestone=recent=null;
    },
    report(){return {start,now:snapshot(s),history,seconds,lastMove,milestone,recent}},
    event(type,p){
      if(type==='discovery'){
        if(p.key!=='wild'||p.i%4){
          record(p.key==='realm'?'境界突破':p.key==='egg'?'灵卵孵化中':p.key==='done'?'追踪完成':'万物图鉴',p.name);
          if(!recent||seconds-recent.at>2||['souls','realm','shiny'].includes(p.key))recent={...p,at:seconds};
        }
      }
      if(type==='down')fallen++;
      if(type==='bossFail')record('首领超时','自动修习神兵后再战');
      if(type==='learned')record(p.joined?'新伙伴':p.victory?'征服界主':'习得战技',p.name);
      if(type==='harmony')record('万灵共鸣',p.unit.spell);
      if(type==='bladeRise')record('传世神兵',p.name);
      if(type==='kill'||type==='flankKill')fallen=0;
      if(type==='technique'){
        lastMove={...p,at:seconds};
        if(p.raised||p.rank||p.ascended)milestone={...lastMove,...mastery(s)};
        if(p.rank)record('战意提升','第 '+p.rank+' 阶 · 攻击与生命 +8%');
        if(p.ascended)record(spiritNames[p.ascended]+'觉醒',p.name+' · '+p.count+' 次');
        if(p.raised)record(p.level===1?'招式收录':'招式升星',p.name+' '+ '★'.repeat(p.level));
      }
      if(type==='drop'&&p.first)record('藏品入册',p.item.name);
      if(type==='relicAutoPick')record('获得遗物',p.name);
    },
    tick(dt,suspended=false){
      seconds+=dt;
      if(s.floor!==floor){floor=s.floor;fallen=0}
      const p=s.pilot;
      if(!p.enabled)return;
      const g=combat.guardState();
      cool=Math.max(0,cool-dt);
      if(p.counter&&g.ready&&!g.casting&&g.progress>=.82&&(cool<=0||g.exposed)){
        const heal=!g.exposed&&s.hero.hpNow<s.hero.maxHp*(p.style==='survive' ? .8:.45);
        combat.counter(heal?'mend':'strike');
        cool=2.6;
      }
      elapsed+=dt;
      if(elapsed<1||suspended||g.casting||combat.view.phase==='heroDead'||s.hero.hpNow<=0)return;
      elapsed=0;
      if(s.eternal.prestige&&s.floor>=s.eternal.prestige&&!s.stayFloor&&s.eternal.mode==='push'&&!s.eternal.goal){
        const result=actions.prestige();
        if(result){record('自动轮回','灵魂余烬 +'+result.embersGained);return}
      }
      if(p.retreat&&fallen>=2&&!s.stayFloor&&s.floor>1){
        let target=s.floor-1;
        if(target%BALANCE.BOSS_EVERY===0)target--;
        if(actions.travel(target)){
          stalled(s,true);
          fallen=0;
          record('回撤整备','第 '+target+' 层重新推进');
          log('自动回撤 · 第 '+target+' 层积累资源后再战');
        }
      }
      if(p.choices)decide(s,actions,record);
      grow(s,actions,record);
    }
  };
}
