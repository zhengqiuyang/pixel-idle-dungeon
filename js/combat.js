// ============================================================================
// 《勇者闯地下城》V2.0 · js/combat.js
// 战斗模拟核心：怪物生成/走入动画、双方攻击计时、伤害与暴击、掉落/金币/经验
// 入账、升级检查、层数推进、Boss 30 秒倒计时、英雄死亡 3 秒复活、停留本层开关。
//
// 纯逻辑模块（无 DOM / 无音频）：表现经 hooks.onEvent(type, payload) 上抛给
// main（main 再映射特效与音效），渲染所需的展示状态经 view 暴露（main 每帧读）。
// view.hero.anim{name,t,dur}/clock：英雄动作计时与动画时钟，供 main 的主题层
// 按攻击进度选 前摇→挥砍→收招 3 帧、按时钟循环 4 帧待机（combat 自身仍按 V1
// 2 帧规则写 view.hero.sprite，作为未接入新帧时的兜底，行为不变）。
//
// ---- 事件类型（引擎↔界面契约）----
//   hit{x,y,dmg}  crit{x,y,dmg}  kill{x,y,monster,gold}  gold{amount,from}
//   drop{item}  levelup{x,y,newLevel}  bossSpawn{x,y,name}  bossFail{x,y}
//   respawn{x,y}  floorAdvance{floor}  heroHurt{x,y,dmg}  poison{x,y}
//   autosell{x,y,item,amount}  skillUnlock{x,y,skillId,name}
//   （gold.from 为附加信息字段；kill.gold 为含乘区的实际入账，供日志取数）
// ---- M3 新增事件（旧 main 缺 case 时走 default 无害）----
//   skillCast{x,y,skillId,name,dmg?,shield?,dur?}   主勇者技能施放
//     crack→dmg/shield→shield/dur、warcry→dur（表现层按 skillId 映射特效音效）
//   lightning{x,y,dmg,name}     暗金 chainLightning/lightningOnHit 闪电追加伤害
//   dotTick{x,y,dmg,kind:"burn"|"bleed"}   灼烧/流血 DoT 每秒跳字
//   dotApply{x,y,kind,dur}      DoT 首次施加/刷新（表现层起 status 循环特效）
//   chill{x,y}                  暗金 chillOnCrit：怪物攻速被缓（首次施加时）
//   reflect{x,y,dmg}            反伤（护盾反伤/荆棘/暗金 reflect）结算
//   lifesteal{x,y,amount}       吸血回血飘字（含羁绊「不灭微火」溢出转护盾部分）
//   cheatDeath{x,y,hp}          暗金 cheatDeath：致命伤免死并回血
//
// ---- HUD 数据接口（getHudState）----
//   monster {name, hpPct, maxHp, tags, isBoss, bossTimerPct}
//     tags：精英（data.monsterFor 15 层起 20% 概率产出，combat 消费 data.isElite/
//           tags，不再自行掷点）/ 剧毒（毒蘑菇）/ 高甲（def≥10）
//     bossTimerPct：Boss 接战期（fight/heroDead）剩余时间比例 1→0，否则 null
//   heroes [{role, hpPct, shieldPct, buffs}]  主勇者恒第 0 位；伙伴随
//     party.active 上报（M4 实装伙伴战斗，本里程碑伙伴恒满血展示位）；
//     护盾为实时值（圣火护盾/护盾暴击/治疗溢出），buffs 为激活增益 id
//     （"shield"/"warcry"/"berserk"）
//   skills [{id, name, cd, cdMax, cdPct, ready, unlocked, tactic}]  3 个主勇者
//     技能全量常驻（含未解锁：ready=false）；cd=剩余冷却秒、cdMax=本期冷却
//     （relic/副词条 cdrPct 缩减后）、cdPct=剩余比例（1=刚释放→0=转好）；
//     tactic={mode:"auto"|"bossOnly"|"belowHp"|"manual"}，belowHp 另带 threshold(0~1)
//   pendingRelics/pendingEvents：state 对应队列长度
//   dps {dps, total, peak, cumulative, sources{attack,skill,companion,dot}}  滚动 10 秒
//     伤害窗口统计（总 DPS=窗口伤害/10；dps 为 total 的别名，供 ui 读取）；
//     cumulative 为本场累计输出（init 起全部入怪伤害求和，ui「累计输出」口径）
//
// ---- M3 机制总览 ----
//   1) 主勇者技能：HERO_SKILLS（skills.js）等级解锁（onKill → syncHeroSkillUnlocks
//      → skillUnlock 事件）；冷却按墙钟走表（relic/副词条 cdrPct 缩减，封顶 60%）；
//      skillReady 战术判定（tactic 存 state.skills[id].tactic，UI 可改）；
//      效果——crack：180% 攻击伤害 + 破甲 30% 5 秒（怪物 def ×0.7）；shield：
//      护盾 15% maxHp（吸收优先，上限 30% maxHp）+ 反伤 20% 6 秒；warcry：
//      全队攻速 +20%、暴击 +10% 8 秒（战斗内派生值，不改英雄面板）。
//      同增益在身时不重复施放（shield/warcry）；技能伤害可暴击、吃爆伤乘区。
//   2) 暗金 hooks 引擎（data.js UNIQUES 契约已交付）：装备栏 4 部位物品的
//      uniqueId → data.uniqueById(id).hooks 按 {on, effect, value} 触发（持有者
//      =英雄视角）。on 触发点：crit/onHit/onHurt/onKill/onHpLoss10/onDeath/
//      passive（大小写不敏感；缺省按 effect 语义推导）。effect 全量实现：
//      chainLightning（暴击闪电链真伤 value×攻）、lightningOnHit（命中 value×攻
//      落雷，可选 chance）、lifesteal（攻击吸血 value）、berserkOnHpLoss
//      （onHpLoss10：每损 10% maxHp 一档、攻速 +value×档位，治疗回落降档）、
//      partyCdrOnCrit（暴击记伙伴 CD 信用 value 秒，M4 伙伴实装前仅累计，
//      getMechanicsDebug 可读）、reflect/thorns（反弹所受伤害 value 比例）、
//      shieldOnCrit（暴击得 value×maxHp 护盾）、burnOnHit（点燃每秒 value×攻，
//      持续 dur 秒）、bleedTouch（叠层流血每层每秒 value×攻，至多 stack 层）、
//      execute（目标血量 <threshold 时伤害 +value）、goldPct（金币 +value）、
//      goldOnKill（击杀额外金币 = 怪物金币 × value）、chillOnCrit（暴击缓速
//      value，持续 dur 秒）、critDmg（爆伤 +value）、hpCostOnCrit（暴击自损
//      value×maxHp，不致死）、cheatDeath（致命伤原地满血复活 value 次/场，
//      每场 Boss 战限 1 次——按「每只怪入场重置次数」实现）。
//   3) 词条乘区（relics.relicMods / relics.talentMods / 装备 affixes /
//      skills.bondMods）：critDmgPct 爆伤、lifestealPct 吸血、thornsPct 反伤、
//      goldPct/goldOnKill 金币、dropLuck 掉落品质（低于稀有整件重掷取优）、
//      cdrPct 技能冷却缩减、dotDmgPct/poisonDmgPct/bleedDmgPct DoT 增伤、
//      critCap/aspdCap 上限已由 state.computeDerived 消费、bond dmgReducePct
//      受伤减免、bond overflowShield 治疗溢出转护盾（上限 healShieldCapPct）。
//   4) DPS 统计：滚动 10 秒伤害窗口按来源 attack/skill/companion(占位)/dot
//      分桶，getHudState().dps 填真实值（总 DPS=窗口伤害/10）。
// ============================================================================

import {
  BALANCE, CRIT_CAP, BOSS_ROSTER, MOB_ROSTER, monsterFor, rollDamage, rollItem,
} from "./data.js";
// 命名空间导入：UNIQUES / uniqueById 由 M3 刷宝里程碑并行交付到 data.js，
// 缺失导出时访问得到 undefined（ESM 命名空间取属性不抛错），引擎静默空转。
import * as dataNs from "./data.js";
import { computeDerived, applyXp, addChronicle } from "./state.js";
import { RELICS, relicMods, talentMods, rollRelicChoices } from "./relics.js";
import { EVENTS, MILESTONE_TEXTS } from "./narrative.js";
import {
  HERO_SKILLS, HERO_SKILL_MAP, COMPANIONS, COMPANION_SKILLS,
  companionLevelMult, skillUnlocked, skillTactic, skillReady, syncHeroSkillUnlocks, bondMods,
} from "./skills.js";

// ---- 场景常量（320x180 帧；美术定位：英雄脚底 (110,150)，怪物脚底 (225,150)）----
import {build,discover} from './builds.js';
import {bossBounty,gemMods,recycle} from './smithing.js';
import {uniqueItem,rollUniqueItem} from './data.js';
import {owns,pairing,reactions,ultimates} from './atlas.js';
import {rifts,powers,inherited,conquest,synthesis,rankOf,trained,regnant,strength,relicGrade} from './empire.js';
import {crews,affinity,cooldown,lineup,synergy,dispatch,weapon,awakened,evo,formation,study,allies,unitIds,level,spells,deck,grade} from './scrolls.js';
import {bossAmp,boons,weave,tier,stance,bondLevel,linked,earnNight,goal,march,stalled,bonds,swords} from './night.js';
import {variant,credit,rank,realms,unitSkill,squad,hasMiracle} from './eternity.js';
import { byId, chooseMove, stars, mastery, spiritTier, potency } from './techniques.js';
import { jobs, jobId } from "./jobs.js";
export const HERO_X = 110;
export const MONSTER_X = 225;
export const GROUND_Y = 150;

const WALK_SPEED = 150;        // 怪物走入速度（px/s，340→225 约 0.77s）
const ENTER_X = 340;           // 走入起点（屏外）
const HERO_SWING_TIME = 0.24;  // 英雄攻击动画时长（atk0→atk1 各半）
const HERO_HURT_TIME = 0.30;   // 英雄受击动画时长
const FLASH_TIME = 0.12;       // 受击闪白时长
const MON_IDLE_FRAME_SEC = 0.4;  // 怪物待机两帧切换周期
const MON_WALK_FRAME_SEC = 0.14; // 怪物走入时切换周期（碎步感）
const HERO_IDLE_FRAME_SEC = 0.45;

const HIGH_ARMOR_DEF = 10;  // 怪物 def≥10 判「高甲」（data.js: def=f×0.5 → 20 层起）
                            // 注：精英化由 data.monsterFor 统一产出（ELITE_FLOOR/
                            // ELITE_CHANCE），combat 只消费 data.isElite/tags，不再自行掷点

// ---- M3 技能/机制常量 ----
const DPS_WINDOW = 10;         // DPS 统计滚动窗口（秒）
const SHIELD_CAP_PCT = 0.30;   // 英雄护盾总量上限（占 maxHp；圣火护盾/暴击护盾共享）
const ARMOR_BREAK_DUR = 5;     // 裂地重斩破甲持续时间（秒，任务规格）
const DOT_TICK = 1.0;          // DoT 结算周期（秒）
const CDR_MAX = 0.6;           // 冷却缩减总封顶（60%）
const HP_TIER_STEP = 0.1;      // berserkOnHpLoss 档位步长：每损 10% maxHp 一档
const BLEED_DUR_DEF = 5;       // bleedTouch 未给 dur 时每层流血持续时间（秒）
const CRIT_ZONE_MAX = 5;       // 爆伤乘区加成封顶（+500%，防坏档数值爆炸）
const REFLECT_MAX = 2;         // 反伤比例封顶（200%）
const EXECUTE_BONUS_MAX = 5;   // 斩杀加成封顶
const EXECUTE_THRESHOLD_DEF = 0.25; // execute 未给阈值时的默认血线

// ---- 运行时（init 时重置）----
let S = null;        // state 引用（原地读写）
let hooks = null;    // { onEvent(type, payload) }
import {chapter,chapters} from './chapters.js';
// Front target owns the guard clock. Rear enemies keep their own health and attack timers.
let ranks=[], eventId='', casting=0, awake=0, spiritJob='', readyTime=0;
// Keep splash and volley anchors on the same rank as their visible actors.
// Normal waves use the two ground slots, raids add air support and a vanguard.
const lanes=[[515,293],[587,301],[527,208],[594,192],[454,193],[367,298]];
function reserve(data,i){
  const [x,y]=lanes[i];
  if(y<240){
    const fliers=chapter(S.floor).mobs.filter(m=>[1,6,7].includes(m));
    Object.assign(data,MOB_ROSTER[fliers[i%fliers.length]]);
  }
  variant(S,data);
  return {data,x,y,hp:data.hp,timer:1.6+i*.37,flash:0};
}
function muster(data,idx){
  eventId='';
  ranks=[];
  if(data.isBoss)return;
  const remaining=BALANCE.MONSTERS_PER_FLOOR-idx;
  if(idx===3){
    const roll=Math.random();
    eventId=data.war?'raid':roll<.24?'thief':roll<.45?'raid':roll<.62?'shrine':roll<.8?'cache':'rift';
  }
  const count=Math.min(remaining,eventId==='raid'?7:idx===3?4:3);
  const troop=[data];
  for(let i=1;i<count;i++)troop.push(weave(S,monsterFor(S.floor,idx+i)));
  variant(S,data);
  for(const m of troop){
    if(eventId==='raid')m.gold*=2;
    if(eventId==='rift')m.hp=Math.ceil(m.hp*1.3);
  }
  if(eventId==='thief'){
    data.thief=8;
    data.original=data.name;
    data.name='宝藏哥布林';
  }
  if(eventId==='shrine')S.spirit=100;
  ranks=troop.slice(1).map(reserve);
  if(eventId)emit('invasion',{id:eventId});
}
function gain(n){
  if(!awake&&!casting)S.spirit=Math.min(100,(S.spirit||0)+n);
}
export function awaken(){
  if(phase!=='fight'||casting||awake||S.spirit<100)return false;
  spiritJob=jobId(S.job);
  casting=.86;
  readyTime=S.spirit=0;
  emit('transcend',{job:spiritJob});
  return true;
}
function releaseSpirit(){
  awake=7;
  const h=S.hero;
  let power=5;
  switch(spiritJob){
    case 'knight':addBarrier(.25);break;
    case 'reaver':
      power+=5*(1-h.hpNow/h.maxHp);
      healHero(Math.ceil(h.maxHp*.3),collectMods());break;
    case 'oracle':monster.freeze=3;break;
    case 'shade':power=monster.hpNow<=monster.maxHp/2?12:6;break;
  }
  if(build(S).ragnarok){
    emit('divine',{id:'ragnarok'});
    for(const id of Object.keys(jobs)){
      if(id===spiritJob)continue;
      monster.echoes.push({id:{knight:'sun',reaver:'lava',oracle:'ice',shade:'echo'}[id],area:true,amount:Math.ceil(h.atk*1.8),source:'skill',delay:.18*(1+monster.echoes.length)});
    }
  }
  emit('unleash',{job:spiritJob});
  dealToMonster(Math.ceil(h.atk*power+monster.maxHp*.12),'skill','nova',{job:spiritJob});
}
function cleave(v,source,evt,extra,full){
  if(!ranks.length||evt==='dotTick'||source==='dot')return;
  const chain=evt==='lightning'||extra?.proc==='bolt'||extra?.id==='vera';
  const mult=full ? 1 : chain ? .8 : source==='companion' ? .42 : evt==='proc' ? .55 : .38;
  for(const [i,target] of ranks.entries()){
    const dmg=Math.max(1,Math.round(v*mult*(chain&&!full ? .84**i : 1)));
    target.hp-=dmg;
    target.flash=.22;
    pushDps(dmg,source);
    const delay=target.hp<=0||monster.hpNow<=0?0:(extra?.contact??0);
    emit('splash',{x:target.x,y:target.y,dmg,chain,full,dead:target.hp<=0,delay});
    if(target.hp<=0)onKill(target.data,true);
  }
  ranks=ranks.filter(t=>t.hp>0);
}
function flank(dt){
  const m=monster.data;
  if(m.thief){
    m.thief=Math.max(0,m.thief-dt);
    if(!m.thief){
      m.name=m.original;
      eventId='';
      emit('escaped',{});
    }
  }
  if(monster.freeze>0)return;
  for(const unit of ranks){
    unit.timer-=dt;
    if(unit.timer>0)continue;
    unit.timer=2.9;
    const mods=collectMods();
    const dmg=rollDamage(unit.data.atk,S.hero.def,0).damage;
    emit('volley',{x:unit.x,y:unit.y});
    receiveStrike(Math.max(1,Math.ceil(dmg*.23*(1-Math.min(.8,mods.bond.dmgReducePct||0)))),mods,unit.data);
    if(phase!=='fight')break;
  }
}
function promote(){
  const next=ranks.shift(),data=next.data;
  const {phoenixUsed,wallUsed,freeze}=monster;
  monster={...encounter(),phoenixUsed,wallUsed,freeze,data,hpNow:next.hp,maxHp:data.hp,tags:data.tags||[],elite:data.isElite};
  monDebuff.chillT=monDebuff.armorBreakT=dotAcc=0;
  monDebuff.burn={t:0,dps:0,acc:0};
  monDebuff.bleed={t:0,dps:0,acc:0,layers:0,perLayer:0,stack:1};
  view.monster.sprite=data.sprite+'0';
  view.monster.x=Math.max(MONSTER_X+12,next.x/2);
  phase='enter';
}

let phase = "idle";  // idle | enter | fight | kill | heroDead
let monster = null;  // { data, hpNow, maxHp, index, tags, elite }
let heroTimer = 0;   // 英雄下次攻击倒计时
let monTimer = 0;    // 怪物下次攻击倒计时
let phaseTimer = 0;  // kill/heroDead 阶段倒计时
let bossTimer = 0;   // Boss 战剩余秒数
let heroClock = 0;   // 动画时钟
let monClock = 0;
let nowT = 0;        // 墙钟（秒，update 累计；DPS 窗口/冷却/计时共用时间轴）
const heroAnim = { name: "idle", t: 0, dur: 0 }; // dur=本次动作总时长（供 main 选前摇/挥砍/收招帧）

// ---- 英雄战斗状态 ----
let heroShieldHp = 0; // 当前护盾值（伤害优先扣减；圣火护盾/暴击护盾/溢出护盾共享）
let heroBuffs = [];   // 主勇者增益 [{id:"shield"|"warcry", t:剩余秒}]；berserk 按已损血档位实时推导
let heroPoisonT = 0;  // 英雄中毒剩余秒数（毒蘑菇攻击施加，艾琳净化可清除）
let heroPoisonAcc = 0;
let nextOpener=0, openerDelay=0, followUps=[];
function resetSkills(){
  followUps=[];
  nextOpener=openerDelay=0;
  heroBuffs=heroBuffs.filter(b=>b.id!=='briar');
}
const skillCd = {};   // 主勇者技能剩余冷却（秒），键 = HERO_SKILLS 的 id
let cheatCharges = 0; // cheatDeath 剩余免死次数（每只怪入场重置为暗金 value；Boss 战限 1 次）

// ---- 伙伴运行时（M4 实战）----
const COMPANION_ORDER = ["vera", "irene", "kai"];
const COMP_ACT_TIME = 0.28;
const COMP_IDLE_FRAME_SEC = 0.45;
const compState = {
  vera: { atkTimer: 0.4, skillCds: {}, anim: { name: "idle", t: 0, dur: COMP_ACT_TIME }, clock: 0 },
  irene: { atkTimer: 0.4, skillCds: {}, anim: { name: "idle", t: 0, dur: COMP_ACT_TIME }, clock: 0.15 },
  kai: { atkTimer: 0.4, skillCds: {}, anim: { name: "idle", t: 0, dur: COMP_ACT_TIME }, clock: 0.3 },
};

// ---- 怪物减益状态（spawnMonster 重置）----
const monDebuff = {
  armorBreakT: 0, armorBreakPct: 0,                    // 裂地重斩破甲：def ×(1-pct)
  chillT: 0, chillPct: 0,                              // chillOnCrit：怪物攻速缓 pct
  burn: { t: 0, dps: 0, acc: 0 },                      // 灼烧 DoT：每秒 dps（带小数累积）
  bleed: { t: 0, dps: 0, acc: 0, layers: 0, perLayer: 0, stack: 1 }, // 流血叠层：每层每秒 perLayer
};
let dotAcc = 0;      // DoT 秒节拍累积器

// ---- DPS 统计（滚动窗口）----
let dpsLog = [];     // [{t, n, src}] src ∈ attack|skill|companion|dot
let dpsPeak = 0;     // 窗口 DPS 峰值（0.5s 采样）
let dpsSampleAcc = 0;
let dpsCumulative = 0; // 本场累计输出（init 起全部入怪伤害求和；HUD「累计输出」口径）

// ---- 暗金 hooks 缓存（装备签名变化才重建；partyCdrOnCrit 记录累计）----
let hookCache = [];  // [{id, effect, trigger, value, chance, dur, threshold, maxStacks}]
let hookSig = "";
const uniqueRuntime = { partyCdrCredit: 0, partyCdrProcs: 0 };

// ---- 渲染展示状态（main 每帧读取；坐标为 320x180 帧内坐标）----
export const view = {
  // anim/clock：动画计时暴露给 main（主题层驱动 3 帧攻击/4 帧待机选帧用）
  hero: { x: HERO_X, y: GROUND_Y, sprite: "hero_idle0", flash: 0, alpha: 1, anim: { name: "idle", t: 0, dur: 0 }, clock: 0 },
  companions: [], // [{ id, x, y, anim:{name,t,dur}, clock, alpha }]
  monster: { x: ENTER_X, y: GROUND_Y, sprite: "slime0", flash: 0, alpha: 1, visible: false },
  // 附加信息（契约之外，供调试/潜在 HUD）：
  monsterHp: 0,
  monsterMaxHp: 0,
  monsterName: "",
  bossTimeLeft: 0,
  phase: "idle",
};

function emit(type, payload) {
  if(type==='companionSkill'&&night){
    const i=unitIds.indexOf(payload.id);
    if(i>=0&&i<3){night.mark=affinity[i];night.markTime=4}
  }
  if (!hooks || typeof hooks.onEvent !== "function") return;
  try {
    hooks.onEvent(type, payload);
  } catch (e) {
    // 表现层异常不允许打断战斗模拟
    console.error(`combat: 事件 "${type}" 处理失败`, e);
  }
}

function setHeroAnim(name, dur) {
  heroAnim.ultimate=false;
  heroAnim.name = name;
  heroAnim.t = dur;
  heroAnim.dur = dur;
}

// ---------------------------------------------------------------------------
// 数值小工具
// ---------------------------------------------------------------------------
const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
/** 取第一个有限正数值，否则默认值（暗金/词条字段容错读取） */
function pos(v, def) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : def;
}
/** 依次取对象中第一个有限数值字段（并行交付 schema 的键名容错） */
function upick(obj, keys, def) {
  for (const k of keys) {
    const n = Number(obj && obj[k]);
    if (Number.isFinite(n)) return n;
  }
  return def;
}

// ---------------------------------------------------------------------------
// 暗金 hooks 引擎：装备 uniqueId → data.UNIQUES/uniqueById 查条目 → 归一化 hooks
// （data.js M3 段并行交付中：优先 uniqueById(id) 函数；缺失时按数组/对象
//   兜底查 UNIQUES；全缺失则空转，零开销等待交付）
// ---------------------------------------------------------------------------
const SLOTS = ["weapon", "head", "armor", "trinket"];

function equippedUniqueIds() {
  const eq = (S && S.equipped) || {};
  const ids = [];
  for (const slot of SLOTS) {
    const it = eq[slot];
    // item.uniqueId/unique 为暗金标识（narrative.UNIQUE_FLAVOR 键）；item.uid 是
    // 实例 id，绝不可参与匹配。
    const uid = it && (it.uniqueId || it.unique);
    if (typeof uid === "string" && uid) ids.push(uid);
  }
  return ids;
}

function resolveUnique(id) {
  if (typeof dataNs.uniqueById === "function") {
    try {
      const u = dataNs.uniqueById(id);
      if (u && typeof u === "object") return u;
    } catch { /* 数据层异常按未知暗金处理 */ }
  }
  const raw = dataNs.UNIQUES;
  if (Array.isArray(raw)) {
    return raw.find((u) => u && typeof u === "object" && (u.id === id || u.uid === id)) || null;
  }
  if (raw && typeof raw === "object") {
    const u = raw[id];
    return u && typeof u === "object" ? u : null;
  }
  return null;
}

/** 条目 → 归一化 hook 列表：支持 hooks:[{on,effect,value}] 与直挂 {effect,value} 两种形状 */
function hooksOf(u) {
  const out = [];
  const list = u.hooks ?? u.effects;
  if (Array.isArray(list)) {
    for (const h of list) {
      if (h && typeof h === "object" && typeof h.effect === "string") out.push(h);
    }
  } else if (typeof u.effect === "string") {
    out.push({ on: u.on, effect: u.effect, value: u.value, chance: u.chance, dur: u.dur, threshold: u.threshold, maxStacks: u.maxStacks });
  }
  return out;
}

// on 触发点归一（data.js UNIQUES 契约：crit/onHit/onHurt/onKill/onHpLoss10/
// onDeath/passive；大小写不敏感，on 缺省按 effect 语义推导）
const ON_MAP = {
  hit: "strike", onhit: "strike", attack: "strike", onattack: "strike", strike: "strike",
  crit: "crit", oncrit: "crit",
  kill: "kill", onkill: "kill",
  hurt: "hurt", onhurt: "hurt", hploss: "hurt", onhploss: "hurt", damaged: "hurt",
  hptier: "hptier", onhpolss10: "hptier", hpolss10: "hptier", hpolss: "hptier",
  death: "death", ondeath: "death", lethal: "death",
  passive: "passive", static: "passive", always: "passive", equip: "passive",
};
const DEFAULT_TRIGGER = {
  chainLightning: "crit", lightningOnHit: "strike", lifesteal: "passive",
  berserkOnHpLoss: "hptier", partyCdrOnCrit: "crit", reflect: "passive", thorns: "passive",
  shieldOnCrit: "crit", burnOnHit: "strike", bleedTouch: "strike", execute: "passive",
  goldPct: "passive", goldOnKill: "kill", chillOnCrit: "crit", critDmg: "passive",
  hpCostOnCrit: "crit", cheatDeath: "death",
};

function refreshHooks() {
  const ids = equippedUniqueIds();
  const sig = ids.join(",");
  if (sig === hookSig) return;
  hookSig = sig;
  hookCache = [];
  for (const id of ids) {
    const u = resolveUnique(id);
    if (!u) continue;
    for (const raw of hooksOf(u)) {
      const effect = String(raw.effect);
      const onKey = String(raw.on ?? raw.trigger ?? "").toLowerCase().trim();
      hookCache.push({
        id,
        effect,
        trigger: ON_MAP[onKey] || DEFAULT_TRIGGER[effect] || "passive",
        value: Number(raw.value),
        chance: clamp01(upick(raw, ["chance", "proc", "rate"], 1)),
        dur: upick(raw, ["dur", "duration", "seconds"], 0),
        threshold: upick(raw, ["threshold", "belowHp", "hpPct"], 0),
        stack: Math.max(1, Math.round(upick(raw, ["stack", "maxStacks", "stacks"], 1))),
      });
    }
  }
}

/** 同 effect 的暗金 hook 数值求和（value 缺省给 def） */
function uniqSum(effect, def = 0) {
  let sum = 0;
  for (const h of hookCache) if (h.effect === effect) sum += pos(h.value, def);
  return sum;
}

// ---------------------------------------------------------------------------
// 词条乘区汇总（每次结算即时计算：遗物 22 项 + 天赋 8 项 + 羁绊 5 项的纯函数
//   遍历，每秒至多数次调用，成本可忽略）
// ---------------------------------------------------------------------------
function affixMods() {
  const out = gemMods(S?.equipped||{});
  const eq = (S && S.equipped) || {};
  for (const slot of SLOTS) {
    const it = eq[slot];
    const ax = it && Array.isArray(it.affixes) ? it.affixes : [];
    for (const a of ax) {
      if (!a || typeof a !== "object") continue;
      const k = String(a.key || "");
      const v = Number(a.value);
      if (k && Number.isFinite(v)) out[k] = (Number(out[k]) || 0) + v;
    }
  }
  return out;
}

function collectMods() {
  refreshHooks();
  return {
    relic: relicMods(S) || {},
    talent: talentMods(S) || {},
    bond: bondMods(S) || {},
    affix: affixMods(),
  };
}

/** 爆伤乘区加成（暴击伤害 ×(1+zone)；基础 1.5 由 data.rollDamage 承担） */
function critDmgZone(mods) {
  const v = (Number(mods.relic.critDmgPct) || 0) + (Number(mods.bond.critDmgPct) || 0) +
    (Number(mods.affix.critDmgPct) || 0) + uniqSum("critDmg", 0);
  return Math.min(CRIT_ZONE_MAX, Math.max(0, v));
}

/** 吸血比例（普攻/技能直接伤害结算；遗物+羁绊+副词条+暗金） */
function lifestealPct(mods) {
  const v = (Number(mods.relic.lifestealPct) || 0) + (Number(mods.bond.lifestealPct) || 0) +
    (Number(mods.affix.lifestealPct) || 0) + uniqSum("lifesteal", 0);
  return Math.min(1, Math.max(0, v));
}

/** 反伤比例（荆棘遗物/副词条 + 暗金 reflect/thorns + 圣火护盾增益 20%） */
function reflectPct(mods) {
  let v = (Number(mods.relic.thornsPct) || 0) + (Number(mods.affix.thornsPct) || 0) +
    uniqSum("reflect", 0) + uniqSum("thorns", 0);
  if (buffLeft("shield") > 0) v += pos(HERO_SKILL_MAP.shield && HERO_SKILL_MAP.shield.reflect, 0.2);
  return Math.min(REFLECT_MAX, Math.max(0, v));
}

/** 金币乘区（goldPct 词条/暗金）+ goldOnKill（击杀额外金币 = 怪物金币 × value） */
function goldZones(mods) {
  const pct = Math.max(0, (Number(mods.relic.goldPct) || 0) + (Number(mods.talent.goldPct) || 0) +
    (Number(mods.affix.goldPct) || 0) + uniqSum("goldPct", 0));
  const onKillPct = Math.max(0, uniqSum("goldOnKill", 0));
  return { pct, onKillPct };
}

/** 掉落品质（dropLuck：遗物+天赋；onKill 掉落重掷用） */
function dropLuck(mods) {
  return Math.min(1, Math.max(0, (Number(mods.relic.dropLuck) || 0) + (Number(mods.talent.dropLuck) || 0)));
}

/** 技能冷却倍率（relic/副词条 cdrPct，封顶 60% 缩减） */
function cdrMul(mods) {
  const cdr = Math.max(0, (Number(mods.relic.cdrPct) || 0) + (Number(mods.affix.cdrPct) || 0));
  return 1 - Math.min(CDR_MAX, cdr);
}

/** DoT 增伤乘数：通用 dotDmgPct + 细分 poison/bleedDmgPct（副词条词汇） */
function dotMult(mods, kind) {
  const base = Math.max(0, Number(mods.relic.dotDmgPct) || 0);
  const sub = kind === "bleed"
    ? Math.max(0, Number(mods.affix.bleedDmgPct) || 0)
    : Math.max(0, Number(mods.affix.poisonDmgPct) || 0);
  return Math.max(0.1, 1 + base + sub);
}

/** execute 斩杀：{bonus, threshold}（多件同效果：加成求和、血线取最高） */
function executeMod() {
  let bonus = 0;
  let thr = 0;
  let any = false;
  for (const h of hookCache) {
    if (h.effect !== "execute") continue;
    any = true;
    bonus += pos(h.value, 0.5);
    thr = Math.max(thr, pos(h.threshold, EXECUTE_THRESHOLD_DEF));
  }
  return any ? { bonus: Math.min(EXECUTE_BONUS_MAX, bonus), threshold: Math.min(0.9, thr) } : null;
}

// ---------------------------------------------------------------------------
// 战斗内派生值（不改英雄面板：warcry/berserk 只在本模块生效）
// ---------------------------------------------------------------------------
function buffLeft(id) {
  const b = heroBuffs.find((x) => x.id === id);
  return b ? b.t : 0;
}

function addBuff(id, dur) {
  const b = heroBuffs.find((x) => x.id === id);
  if (b) b.t = Math.max(b.t, dur);
  else heroBuffs.push({ id, t: dur });
}

/** 有效攻速（次/秒）= 面板攻速 × 战吼(1+20%) × 狂战档位(1+value×已损血档位) */
function effAspd() {
  let mul = Math.max(0.1, Number(S.hero.aspd) || 1);
  if (buffLeft("warcry") > 0) mul *= 1 + pos(HERO_SKILL_MAP.warcry && HERO_SKILL_MAP.warcry.aspdPct, 0.2);
  const bk = berserkInfo();
  if (bk.tier > 0) mul *= 1 + bk.pct;
  return Math.min(10, mul);
}

/**
 * berserkOnHpLoss（bloodOath，on:onHpLoss10）：每累计损失 10% maxHp 一个档位，
 * 攻速 +value×档位；治疗回落（击杀回满血）自然降档。多件求和。
 * 返回 {tier, pct}（tier=0 时 pct=0；HUD buff/调试口同源）。
 */
function berserkInfo() {
  const maxHp = Math.max(1, Number(S.hero.maxHp) || 1);
  const missing = Math.min(maxHp, Math.max(0, maxHp - (Number(S.hero.hpNow) || 0)));
  const tier = Math.floor(missing / (maxHp * HP_TIER_STEP));
  if (tier <= 0) return { tier: 0, pct: 0 };
  let pct = 0;
  for (const h of hookCache) if (h.effect === "berserkOnHpLoss") pct += pos(h.value, 0.12) * tier;
  return { tier: Math.min(10, tier), pct: Math.min(3, Math.max(0, pct)) };
}

/** 有效暴击率 = 面板暴击 + 战吼 10%（封顶含天赋 critCap 上限扩容） */
function effCrit(mods) {
  const capPts = CRIT_CAP + (Number(mods.talent.critCap) || 0) * 100;
  let crit = Math.max(0, Number(S.hero.critChance) || 0);
  if (buffLeft("warcry") > 0) crit += pos(HERO_SKILL_MAP.warcry && HERO_SKILL_MAP.warcry.critFlat, 0.1);
  return Math.min(capPts / 100, Math.max(0, crit));
}

/** 怪物有效防御（破甲期 def ×(1-30%)） */
function effMonDef(m) {
  const def = Math.max(0, Number(m.def) || 0);
  if (monDebuff.armorBreakT > 0) return def * (1 - Math.min(0.9, Math.max(0, monDebuff.armorBreakPct)));
  return def;
}

// ---------------------------------------------------------------------------
// DPS 统计（滚动 10 秒窗口）
// ---------------------------------------------------------------------------
function pushDps(n, src) {
  const v = Math.max(0, Number(n) || 0);
  if (v <= 0) return;
  dpsLog.push({ t: nowT, n: v, src: src === "skill" || src === "companion" || src === "dot" ? src : "attack" });
  dpsCumulative += v; // 累计口径与滚动窗口同源（同为 dealToMonster 入血口，不重复计数）
}

function pruneDps() {
  const cut = nowT - DPS_WINDOW;
  let i = 0;
  while (i < dpsLog.length && dpsLog[i].t < cut) i++;
  if (i > 0) dpsLog.splice(0, i);
}

function sampleDpsPeak(dt) {
  dpsSampleAcc += dt;
  if (dpsSampleAcc < 0.5) return;
  dpsSampleAcc = 0;
  let sum = 0;
  for (const e of dpsLog) sum += e.n;
  dpsPeak = Math.max(dpsPeak, sum / DPS_WINDOW);
}

function dpsWindow() {
  let total = 0;
  const sources = { attack: 0, skill: 0, companion: 0, dot: 0 };
  for (const e of dpsLog) {
    total += e.n;
    if (sources[e.src] !== undefined) sources[e.src] += e.n;
  }
  return {
    dps: total / DPS_WINDOW,
    total: total / DPS_WINDOW,
    peak: dpsPeak,
    cumulative: dpsCumulative, // 本场累计输出（伤害原值求和，非均值）
    sources: {
      attack: sources.attack / DPS_WINDOW,
      skill: sources.skill / DPS_WINDOW,
      companion: sources.companion / DPS_WINDOW,
      dot: sources.dot / DPS_WINDOW,
    },
  };
}

// ---------------------------------------------------------------------------
// 伤害入怪管线：唯一入血口（普攻/技能/闪电/反伤/DoT 全走这里）——
// 闪白、DPS 分桶、事件上抛、击杀检查一处收口
// ---------------------------------------------------------------------------
function dealToMonster(dmg, source, evt, extra) {
  if (phase !== "fight" || !monster) return 0;
  let v = Math.max(0, Math.round(Number(dmg) || 0));
  if (v <= 0) return 0;
  let finisher = false;
  if (evt === "hit" || evt === "crit" || (source === "companion" && evt!=="proc")) {
    chainTime = 2.4;
    chain++;
    monster.peak = Math.max(chain, monster.peak);
    finisher = chain % 10 === 0;
    if (finisher) v += Math.ceil(S.hero.atk * 2.4);
    if (monster.minions > 0) {
      monster.minions = finisher ? 0 : monster.minions - 1;
      if (!finisher) v = Math.ceil(v * .7);
    }
  }
  if(source==='companion'&&evt!=='rally'){
    const who=extra?.ally??unitIds.indexOf(extra?.id);
    v=Math.round(v*(owns(S,6)?1.4:1)*(weapon(S,who)?1.2:1)*(awakened(S,who)?1.35:1));
    if(who>=0){
      const path=trained(S.empire,who);
      v=Math.ceil(v*(1+rankOf(S.empire,who)*.1+(path===1?.25:0)));
      if(path===2)addBarrier(.025);
      if(path===3)gain(5);
    }
  }
  if(monster.fracture>0)v=Math.round(v*1.3);
  if(monster.data.isBoss)v=Math.round(v*bossAmp(S));
  if(evt==='harmony')monster.data.link=extra.link;
  monster.data.flashDmg=Math.max(v,monster.data.flashDmg||0);
  S.echo.power=Math.max(v,S.echo.power);
  monster.hpNow -= v;
  if (monster.data.isBoss && !monster.enraged && monster.hpNow > 0 && monster.hpNow <= monster.maxHp / 2) {
    // Once the warning is on screen, finish that move before changing the pattern.
    monster.lockFirst = swing % 3 === 2;
    monster.enraged = true;
    emit("ascend", { name: monster.data.name, move: bossArt() });
  }
  view.monster.flash = FLASH_TIME;
  pushDps(v, source);
  const dead = monster.hpNow <= 0;
  const full=!!(extra?.area||evt==='nova'||finisher||extra?.ultimate);
  const targets=full?ranks.length+1:1;
  if (evt) emit(evt, { x: MONSTER_X, y: GROUND_Y, dmg: v, source, attack: S.hero.atk, fatal: dead, finisher, targets, ...(extra || {}) });
  if(evt==='hit'||evt==='crit')gain(extra?.counter?8:4);
  cleave(v,source,evt,extra,full);
  if (dead) onKill();
  return v;
}

/** 治疗入英雄（含羁绊「不灭微火」溢出转护盾）；heal 来源统一上抛 lifesteal 飘字 */
function healHero(amount, mods, emitEvt = "lifesteal") {
  const maxHp = Math.max(1, Number(S.hero.maxHp) || 1);
  const before = Math.max(0, Number(S.hero.hpNow) || 0);
  if (amount <= 0) return { healed: 0, shieldAdded: 0 };
  const canHeal = before < maxHp;
  if (canHeal) S.hero.hpNow = Math.min(maxHp, before + amount);
  const healed = canHeal ? S.hero.hpNow - before : 0;
  // 溢出转护盾（不灭微火：上限 healShieldCapPct × maxHp，总护盾共享 SHIELD_CAP_PCT）
  const overflow = amount - healed;
  let shieldAdded = 0;
  if (overflow > 0 && mods && mods.bond && mods.bond.overflowShield) {
    const cap = maxHp * Math.max(0, Number(mods.bond.healShieldCapPct) || 0);
    if (cap > 0) {
      const next = Math.min(maxHp * SHIELD_CAP_PCT, heroShieldHp + Math.min(overflow, cap));
      shieldAdded = Math.max(0, next - heroShieldHp);
      heroShieldHp = next;
    }
  }
  if (emitEvt && (Math.round(healed) > 0 || (emitEvt !== "lifesteal" && Math.round(shieldAdded) > 0))) {
    emit(emitEvt, { x: HERO_X, y: GROUND_Y, amount: Math.round(healed), shield: Math.round(shieldAdded) });
  }
  return { healed: Math.round(healed), shieldAdded: Math.round(shieldAdded) };
}

// ---------------------------------------------------------------------------
// 暗金 hook 结算（普攻/技能直击后调用；berserkOnHpLoss 走 berserkInfo 档位
// 模型——按已损生命档位实时推导，受伤叠档、治疗回落，无需事件挂点）
// ---------------------------------------------------------------------------
function onStrikeHooks(dmg, mods) {
  const atk = Math.max(1, Number(S.hero.atk) || 0);
  let burnDps = 0, burnDur = 0, burnHit = false;
  let bleedPerLayer = 0, bleedStack = 1, bleedDur = 0, bleedHit = false;
  for (const h of hookCache) {
    if (h.trigger !== "strike" || Math.random() > h.chance) continue;
    switch (h.effect) {
      case "chainLightning":
      case "lightningOnHit": {
        // 单体战斗：闪电链目标坍缩为全额单体真伤（与伙伴 chainNova「单体全额」同约定）
        const d = Math.max(1, Math.round(atk * pos(h.value, 1)));
        dealToMonster(d, "attack", "lightning", { name: h.id });
        break;
      }
      case "burnOnHit":
        burnDps += atk * pos(h.value, 0.2);
        burnDur = Math.max(burnDur, pos(h.dur, 4));
        burnHit = true;
        break;
      case "bleedTouch":
        // 叠层流血：每层每秒 value × 攻击力，至多 stack 层（层共享持续时间）
        bleedPerLayer += atk * pos(h.value, 0.08);
        bleedStack = Math.max(bleedStack, Math.max(1, h.stack || 1));
        bleedDur = Math.max(bleedDur, pos(h.dur, BLEED_DUR_DEF));
        bleedHit = true;
        break;
      default:
        break; // 其余 effect 不在直击触发点（trigger 归一已分流）
    }
  }
  if (burnHit) applyBurn(burnDps, burnDur, mods);
  if (bleedHit) applyBleedStack(bleedPerLayer, bleedStack, bleedDur, mods);
}

function onCritHooks(mods) {
  const atk = Math.max(1, Number(S.hero.atk) || 0);
  for (const h of hookCache) {
    if (h.trigger !== "crit" || Math.random() > h.chance) continue;
    switch (h.effect) {
      case "chainLightning":
      case "lightningOnHit": {
        // 暴击闪电链（thunderDawn）：value × 攻击力真实伤害
        const d = Math.max(1, Math.round(atk * pos(h.value, 1)));
        dealToMonster(d, "attack", "lightning", { name: h.id });
        break;
      }
      case "shieldOnCrit": {
        const add = Math.max(1, Number(S.hero.maxHp) || 1) * pos(h.value, 0.05);
        const cap = Math.max(1, Number(S.hero.maxHp) || 1) * SHIELD_CAP_PCT;
        heroShieldHp = Math.min(cap, heroShieldHp + add);
        break;
      }
      case "hpCostOnCrit": {
        // 暴击自损 value × maxHp（不致死：至少留 1 血）
        const cost = Math.max(1, Math.round(Math.max(1, Number(S.hero.maxHp) || 1) * pos(h.value, 0.02)));
        S.hero.hpNow = Math.max(1, (Number(S.hero.hpNow) || 0) - cost);
        break;
      }
      case "chillOnCrit": {
        const slow = Math.min(0.9, pos(h.value, 0.3));
        if (monDebuff.chillT <= 0) emit("chill", { x: MONSTER_X, y: GROUND_Y });
        monDebuff.chillPct = Math.max(monDebuff.chillPct, slow);
        monDebuff.chillT = Math.max(monDebuff.chillT, pos(h.dur, 3));
        break;
      }
      case "partyCdrOnCrit":
        // M4 伙伴实装前先记录：全队伙伴技能 CD -value 秒的信用累计 + 触发次数
        uniqueRuntime.partyCdrCredit += pos(h.value, 0.6);
        uniqueRuntime.partyCdrProcs += 1;
        break;
      default:
        break;
    }
  }
}

/**
 * 免死判定（英雄 hpNow≤0 时调用）：cheatDeath（phoenixFeather，on:onDeath）
 * 原地满血复活 value 次/场；次数在每只怪入场时重置（spawnMonster），每场
 * Boss 战限 1 次由 value=1 + 按场重置自然满足。次数耗尽返回 false → heroDown。
 */
function tryCheatDeath() {
  if (cheatCharges <= 0) return false;
  const h = hookCache.find((x) => x.effect === "cheatDeath");
  if (!h) return false;
  cheatCharges -= 1;
  S.hero.hpNow = Math.max(1, Number(S.hero.maxHp) || 1); // 原地满血复活
  emit("cheatDeath", { x: HERO_X, y: GROUND_Y, hp: S.hero.hpNow, left: cheatCharges });
  return true;
}

// ---------------------------------------------------------------------------
// DoT（灼烧/叠层流血）：每 1 秒结算一跳，小数伤害累积防吞；可击杀（onKill 收口）
// ---------------------------------------------------------------------------
/** 点燃（cinderHeart，on:onHit）：每秒 value×攻，持续 dur 秒；重复命中取最高 dps、刷新时长 */
function applyBurn(dps, dur, mods) {
  const val = Math.max(0, Number(dps) || 0) * dotMult(mods, "burn");
  if (val <= 0 || !(dur > 0)) return;
  const d = monDebuff.burn;
  const fresh = d.t <= 0;
  const increased = val > d.dps;
  d.dps = Math.max(d.dps, val);
  d.t = Math.max(d.t, dur);
  if (fresh || increased) emit("dotApply", { x: MONSTER_X, y: GROUND_Y, kind: "burn", dur: Math.round(d.t) });
}

/** 叠层流血（executionerScythe，on:onHit）：每层每秒 perLayer，至多 stack 层；命中 +1 层并刷新层时长 */
function applyBleedStack(perLayer, stack, dur, mods) {
  const layer = Math.max(0, Number(perLayer) || 0) * dotMult(mods, "bleed");
  if (layer <= 0 || !(dur > 0)) return;
  const d = monDebuff.bleed;
  const fresh = d.t <= 0;
  d.layers = Math.min(Math.max(1, stack), d.layers + 1);
  d.perLayer = Math.max(d.perLayer, layer); // 多件同效果：单层取最高
  d.stack = Math.max(d.stack, Math.max(1, stack));
  d.dps = d.layers * d.perLayer;
  d.t = Math.max(d.t, dur);
  if (fresh || d.layers > 1) emit("dotApply", { x: MONSTER_X, y: GROUND_Y, kind: "bleed", dur: Math.round(d.t), layers: d.layers });
}

function tickMonDebuffs(dt) {
  if (monDebuff.armorBreakT > 0) monDebuff.armorBreakT = Math.max(0, monDebuff.armorBreakT - dt);
  if (monDebuff.chillT > 0) {
    monDebuff.chillT = Math.max(0, monDebuff.chillT - dt);
    if (monDebuff.chillT <= 0) monDebuff.chillPct = 0;
  }
  {
    const b = monDebuff.burn;
    if (b.t > 0) {
      b.t = Math.max(0, b.t - dt);
      if (b.t <= 0) { b.dps = 0; b.acc = 0; }
    }
  }
  {
    const d = monDebuff.bleed;
    if (d.t > 0) {
      d.t = Math.max(0, d.t - dt);
      if (d.t <= 0) { d.dps = 0; d.acc = 0; d.layers = 0; d.perLayer = 0; }
    }
  }
}

function tickDots(dt) {
  dotAcc += dt;
  while (dotAcc >= DOT_TICK) {
    dotAcc -= DOT_TICK;
    for (const kind of ["burn", "bleed"]) {
      const d = monDebuff[kind];
      if (d.t <= 0 || d.dps <= 0) continue;
      d.acc += d.dps * DOT_TICK;
      const dmg = Math.floor(d.acc);
      if (dmg > 0) {
        d.acc -= dmg;
        dealToMonster(dmg, "dot", "dotTick", { kind });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 怪物生成：index = killsOnFloor（0..9），Boss 层 index 0 即 Boss。
// 精英由 data.monsterFor 统一产出（isElite/tags/hp×2/gold×3），此处只消费。
// ---------------------------------------------------------------------------
function spawnMonster() {
  attempted = false;
  const idx = Math.max(0, Math.min(BALANCE.MONSTERS_PER_FLOOR - 1, Math.floor(S.killsOnFloor) || 0));
  formation(S);
  night.deck=deck(S);
  night.link=linked(S);
  if(lineup(S)[0]%3===2||owns(S,10))addBarrier(.12);
  const data = weave(S,monsterFor(S.floor, idx));
  muster(data,idx);
  if(data.war||data.lord)musterTime=.14;

  // ---- HUD tags 契约：精英/剧毒/高甲（精英与 isElite 来自 data 层）----
  const tags = Array.isArray(data.tags) ? data.tags.filter((t) => typeof t === "string" && t) : [];
  if (data.id === "mushroom" && !tags.includes("剧毒")) tags.push("剧毒");
  if (Number(data.def) >= HIGH_ARMOR_DEF && !tags.includes("高甲")) tags.push("高甲");
  monster = { ...encounter(), data, hpNow: data.hp, maxHp: Math.max(1, Number(data.hp) || 1), index: idx, tags, elite: !!data.isElite };

  // 新怪入场：减益/DoT 清空（不跨怪继承）；cheatDeath 免死次数按场重置
  refreshHooks();
  cheatCharges = 0;
  for (const h of hookCache) {
    if (h.effect === "cheatDeath") cheatCharges += Math.max(1, Math.round(pos(h.value, 1)));
  }
  monDebuff.armorBreakT = 0;
  monDebuff.armorBreakPct = 0;
  monDebuff.chillT = 0;
  monDebuff.chillPct = 0;
  monDebuff.burn = { t: 0, dps: 0, acc: 0 };
  monDebuff.bleed = { t: 0, dps: 0, acc: 0, layers: 0, perLayer: 0, stack: 1 };
  dotAcc = 0;

  view.monster.visible = true;
  view.monster.x = ENTER_X;
  view.monster.y = GROUND_Y;
  view.monster.sprite = data.sprite + "0";
  view.monster.flash = 0;
  view.monster.alpha = 1;

  heroTimer = 0.3;                              // 怪物到位后英雄很快出手
  monTimer = BALANCE.MONSTER_ATTACK_INTERVAL;
  bossTimer = 0;
  phase = "enter";

  if (data.isBoss) emit("bossSpawn", { x: MONSTER_X, y: GROUND_Y, name: data.name });
}

function advanceFloor() {
  const cleared=S.floor;
  S.floor=march(S);
  if(Math.ceil(cleared/35)!==Math.ceil(S.floor/35))computeDerived(S);
  S.frontier=Math.max(cleared+1,S.floor,S.frontier||1);
  S.killsOnFloor = 0;
  S.bestFloor = Math.max(S.bestFloor||1,S.frontier);
  if (S.floor >= 20) addChronicle(S, MILESTONE_TEXTS.floor20, "floor20");
  if (S.floor >= 50) addChronicle(S, MILESTONE_TEXTS.floor50, "floor50");
  emit("floorAdvance", { floor: S.floor });

  // M5 奇遇入队：非 Boss 层、第 2 层起推层时 28% 概率触发，上限 5 不卡挂机
  if (
    S.floor >= 2 &&
    S.floor % BALANCE.BOSS_EVERY !== 0 &&
    Array.isArray(S.pendingEvents) &&
    S.pendingEvents.length < 5 &&
    Array.isArray(EVENTS) &&
    EVENTS.length > 0 &&
    Math.random() < 0.28
  ) {
    const ev = EVENTS[Math.floor(Math.random() * EVENTS.length)];
    const uid = "ev-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
    S.pendingEvents.push({ id: uid, eventId: ev.id });
    emit("eventQueued", { eventId: ev.id, name: ev.name, count: S.pendingEvents.length });
  }
}

// ---------------------------------------------------------------------------
// 击杀结算：金币（goldPct 乘区 + goldOnKill 固定）/经验/升级/掉落（dropLuck
// 重掷）/智能过滤 → 英雄回满血 → 层数推进 → 下一只走入 → v2 统计入账
// ---------------------------------------------------------------------------
function onKill(m=monster.data,side=false) {
  gain(10);
  const prior=tier(S.echo);
  const seal=earnNight(S,m,BALANCE.BOSS_TIME_LIMIT-bossTimer,monster.breaks);
  if(seal!=null)emit('imprint',{name:boons[seal]+'界印'});
  credit(S,m,p=>emit('discovery',p),goal(S));
  study(S,m,p=>emit('learned',p));
  const victory=conquest(S,m,lineup(S));
  if(victory)emit('conquest',{i:victory.i,name:victory.name,spell:victory.spell});
  if(tier(S.echo)>prior)emit('bladeRise',{name:swords[tier(S.echo)]});
  computeDerived(S);
  const b=build(S);
  if(b.harvester)followers.shades=4;
  if(b.deathlord)followers.bones=Math.min(6,followers.bones+2);
  else if(b.lich)followers.bones=Math.min(3,followers.bones+1);
  if(b.glacier&&monDebuff.chillT>0){
    followers.ice=true;
    emit("shatter",{});
  }
  let first=false;
  const guaranteed=!!m.thief||(!side&&eventId==='cache');
  const mods = collectMods();
  const goldBefore = Number(S.gold) || 0;

  // 金币：怪物体表金币 ×(1+goldPct 乘区 + goldOnKill 暗金比例)（最低 1）
  const gz = goldZones(mods);
  const goldGain = Math.max(1, Math.round(Math.max(0, Number(m.gold) || 0) * (1 + gz.pct + gz.onKillPct)));

  // 金币 + 经验（升级逐级回满血，见 LEVEL_BONUS 约定）
  S.gold = goldBefore + goldGain;
  const lvBefore = S.hero.level;
  applyXp(S, m.xp); // 内部已 computeDerived
  if (S.hero.level > lvBefore) {
    // 升级钩子（M2 修复）：按新英雄等级推进技能解锁（skills.js 契约的运行时
    // 调用点；数字 0 记录原地升级为细化形态），新解锁逐个上抛供日志/音效。
    for (const id of syncHeroSkillUnlocks(S)) {
      const entry = HERO_SKILL_MAP[id];
      emit("skillUnlock", { x: HERO_X, y: GROUND_Y, skillId: id, name: entry ? entry.name : id });
    }
    for (let lv = lvBefore + 1; lv <= S.hero.level; lv++) {
      emit("levelup", { x: HERO_X, y: GROUND_Y, newLevel: lv });
    }
  }

  // 掉落：Boss 必掉（rollItem 内部保证至少史诗），小怪 12%。
  // dropLuck 词条（遗物/天赋）：低于稀有的掉落按概率整件重掷一次取优
  // （稀有以上权重随 luck 提升；Boss 件已 ≥ 史诗不参与重掷）。
  // 智能过滤（M2 实装）：state.lootFilter.autoSellBelow = 1|2|3 时，rarity
  // 低于档位的掉落立即变现（+value 金币、不入背包、不发 drop 事件）；
  // 达到档位及以上的保留入包（档位 1=普通以下全留，2=稀有以上保留，
  // 3=史诗以上保留）；null=关闭。装备页过滤栏 UI 直写该字段（ui.js 契约）。
  let item = null;
  if (guaranteed || eventId==='rift'||m.isBoss || Math.random() < BALANCE.DROP_CHANCE) {
    const trophy=m.isBoss&&Math.random()<.12;
    item = trophy||(m.isBoss&&S.dryBoss>=4)
      ? rollUniqueItem(S.floor,trophy)
      : rollItem(S.floor,m.isBoss||guaranteed,S.focusSet);
    if(m.isBoss)S.dryBoss=item.uniqueId?0:(S.dryBoss||0)+1;
    const luck = dropLuck(mods);
    if (luck > 0 && item.rarity < 2 && Math.random() < luck) {
      const rerolled = rollItem(S.floor, m.isBoss,S.focusSet);
      if (rerolled.rarity > item.rarity) item = rerolled;
    }
    const tier =
      S.lootFilter && typeof S.lootFilter === "object" ? Number(S.lootFilter.autoSellBelow) : 0;
    const rar = Math.min(3, Math.max(0, Math.floor(Number(item.rarity) || 0)));
    if(recycle(S,item)){
      item=null;
    }else if ((tier === 1 || tier === 2 || tier === 3) && rar < tier && !item.setId && !item.uniqueId) {
      const amount = Math.max(1, Math.floor(Number(item.value) || 0));
      const goldBeforeSell = Number(S.gold) || 0;
      S.gold = goldBeforeSell + amount;
      if (S.stats && typeof S.stats === "object") {
        S.stats.totalGold = (Number(S.stats.totalGold) || 0) + amount;
      }
      emit("autosell", { x: MONSTER_X, y: GROUND_Y, item, amount, from: goldBeforeSell });
      item = null; // 已变现：不入背包、不再走 drop 表现
    } else {
      S.inventory.push(item);
      first=discover(S,item);
    }
  }

  // 英雄每次击杀后回满血（护盾值保留）
  if(first)computeDerived(S);
  S.hero.hpNow = S.hero.maxHp;

  // 事件（先 kill 后 gold/drop，日志顺序自然；kill.gold 为实际入账供日志取数）
  if(m.thief){
    for(let i=0;i<2;i++){
      const bonus=rollItem(S.floor,true,S.focusSet);
      S.inventory.push(bonus);
      const fresh=discover(S,bonus);
      if(fresh)computeDerived(S);
      emit('drop',{item:bonus,first:fresh});
    }
    emit('plunder',{});
  }
  emit(side?"flankKill":"kill", { x: MONSTER_X, y: GROUND_Y, monster: m, gold: goldGain, peak: monster.peak, breaks: monster.breaks, seconds: BALANCE.BOSS_TIME_LIMIT - bossTimer });
  emit("gold", { amount: goldGain, from: goldBefore });
  if (item) emit("drop", { item,first });
  if(m.isBoss){
    const prize=bossBounty(S);
    if(prize){
      const bonus=uniqueItem(S.floor,prize);
      S.inventory.push(bonus);
      const fresh=discover(S,bonus);
      if(fresh)computeDerived(S);
      emit('drop',{item:bonus,first:fresh});
    }
  }

  // v2 统计（state.stats 契约字段；离线结算同口径）
  if (S.stats && typeof S.stats === "object") {
    S.stats.kills = (Number(S.stats.kills) || 0) + 1;
    if (m.isBoss) S.stats.bossKills = (Number(S.stats.bossKills) || 0) + 1;
    S.stats.totalGold = (Number(S.stats.totalGold) || 0) + goldGain;
  }
  S.bestFloor = Math.max(1, Math.floor(Number(S.bestFloor) || 1), S.floor);

  // M5 Boss 击杀奖励：编年史首杀记录 + 三选一遗物入队（或按自动偏好标签直接选取）
  if (m.isBoss) {
    addChronicle(S, MILESTONE_TEXTS.firstBoss, "firstBoss");
    const opts = rollRelicChoices(S);
    if (opts.length > 0) {
      const autoTag = typeof S.relicAutoTag === "string" && S.relicAutoTag ? S.relicAutoTag : null;
      if (autoTag) {
        const picked =
          opts.find((id) => {
            const r = RELICS.find((x) => x.id === id);
            return r && r.tag === autoTag;
          }) || opts[0];
        if (!Array.isArray(S.relics)) S.relics = [];
        if (!S.relics.includes(picked)) S.relics.push(picked);
        computeDerived(S);
        const rObj = RELICS.find((x) => x.id === picked);
        emit("relicAutoPick", { relicId: picked, name: rObj ? rObj.name : picked });
      } else {
        if (!Array.isArray(S.pendingRelics)) S.pendingRelics = [];
        if (S.pendingRelics.length < 10) {
          const rid = "roll-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
          S.pendingRelics.push({ id: rid, options: opts });
          emit("relicQueued", { options: opts, count: S.pendingRelics.length });
        }
      }
    }
  }

  // 层数推进：每层 10 只；停留本层开关打开则不推进（计数归零循环）
  S.killsOnFloor += 1;
  if(side)return;
  if(eventId==='cache'||eventId==='thief')eventId='';
  if(ranks.length){promote();return}
  eventId='';
  if (m.isBoss&&S.stayFloor)S.killsOnFloor=0;
  if (S.killsOnFloor >= BALANCE.MONSTERS_PER_FLOOR) {
    if (S.stayFloor) S.killsOnFloor = 0;
    else advanceFloor();
  } else if (m.isBoss && !S.stayFloor) {
    advanceFloor(); // Boss 层杀完 Boss 即便不足 10 只也进下一层
  }

  // 1 秒后下一只走入
  view.monster.visible = false;
  phase = "kill";
  phaseTimer = BALANCE.NEXT_MONSTER_DELAY;
}

// ---------------------------------------------------------------------------
// Boss 超时：退回上一层重刷
// ---------------------------------------------------------------------------
function bossFail() {
  resetSkills();
  clearFollowers();
  resetChain();
  stalled(S,false);
  emit("bossFail", { x: MONSTER_X, y: GROUND_Y });
  S.floor = Math.max(1, S.floor - 1);
  S.killsOnFloor = 0;
  view.monster.visible = false;
  phase = "kill";
  phaseTimer = BALANCE.NEXT_MONSTER_DELAY;
}

// ---------------------------------------------------------------------------
// 英雄阵亡：当前怪物血量回满，3 秒后满血复活
// ---------------------------------------------------------------------------
function heroDown() {
  resetSkills();
  resetChain();
  swing = 0;
  attempted = false;
  const {phoenixUsed,wallUsed}=monster;
  Object.assign(monster, encounter(),{phoenixUsed,wallUsed});
  clearFollowers();
  emit("down", {});
  sparks = blaze = 0;
  awake=0;
  for(const t of ranks)t.hp=t.data.hp;
  S.hero.hpNow = 0;
  heroPoisonT = 0;
  heroPoisonAcc = 0;
  phase = "heroDead";
  phaseTimer = BALANCE.HERO_REVIVE_DELAY;
  monster.hpNow = monster.data.hp; // 当前怪物血量回满
  view.hero.alpha = 0.4;           // 濒死残影
  view.monster.flash = 0;
  monTimer = BALANCE.MONSTER_ATTACK_INTERVAL;
}

function reviveHero() {
  S.hero.hpNow = S.hero.maxHp;
  view.hero.alpha = 1;
  phase = "fight";
  heroTimer = 0.4;
  monTimer = BALANCE.MONSTER_ATTACK_INTERVAL;
  emit("respawn", { x: HERO_X, y: GROUND_Y });
}

// ---------------------------------------------------------------------------
// 主勇者技能（M3）：冷却走表 + skillReady 战术判定 + 效果实现
// ---------------------------------------------------------------------------
// The button can override a tactical hold, never a cooldown or a phase lock.
function canCast(entry) {
  return phase === "fight" && monster?.hpNow > 0 && !casting &&
    !followUps.some(step=>step.from===entry.id) &&
    skillUnlocked(S, entry.id) && !(skillCd[entry.id] > 0) &&
    (entry.id === "crack" || !(buffLeft(entry.id) > 0));
}

export function castNow(id) {
  const entry = HERO_SKILLS.find(skill => skill.id === id);
  if (!entry || !canCast(entry)) return false;
  castSkill(entry);
  return true;
}

function tryCastSkills() {
  if(phase!=='fight')return;
  const hp = clamp01(S.hero.hpNow / S.hero.maxHp);
  const boss = !!monster.data.isBoss;
  let best,score=-1;
  for(let i=0;i<HERO_SKILLS.length;i++){
    const index=(nextOpener+i)%HERO_SKILLS.length;
    const entry=HERO_SKILLS[index];
    if(!canCast(entry)||!skillReady(entry,skillCd[entry.id],S,hp,boss))continue;
    const urgent=entry.id==='shield'&&(hp<.45||heroPoisonT>0||skillTactic(S,entry.id).mode==='belowHp');
    if(openerDelay>0&&!urgent)continue;
    const priority=urgent?10:i===0?2:1;
    if(priority>score){score=priority;best=index}
  }
  if(best==null)return;
  nextOpener=(best+1)%HERO_SKILLS.length;
  castSkill(HERO_SKILLS[best]);
}

function castSkill(entry) {
  openerDelay=1.8;
  followUps.push({from:entry.id,delay:.65});
  const mods = collectMods();
  skillCd[entry.id] = Math.max(0.5, (Number(entry.cd) || 1) * cdrMul(mods));
  if (entry.id === "crack") {
    // 裂地重斩：180% 攻击伤害（可暴击吃爆伤乘区）→ 命中后破甲 30% 5 秒
    const dmg = heroStrike(pos(entry.dmgMult, 1.8), "skill", { skillId: entry.id });
    if(phase==='fight'){
      monDebuff.armorBreakPct = Math.max(monDebuff.armorBreakPct, Math.min(0.9, pos(entry.armorBreak, 0.3)));
      monDebuff.armorBreakT = Math.max(monDebuff.armorBreakT, ARMOR_BREAK_DUR);
    }
    emit("skillCast", {
      x: MONSTER_X, y: GROUND_Y, skillId: entry.id, name: entry.name,
      dmg, crit: false,
    });
  } else if (entry.id === "shield") {
    // 圣火护盾：+15% maxHp 护盾（总量封顶 30% maxHp）+ 反伤 20% 6 秒
    const dur = pos(entry.dur, 6);
    const cap = Math.max(1, Number(S.hero.maxHp) || 1) * SHIELD_CAP_PCT;
    heroShieldHp = Math.min(cap, heroShieldHp + Math.max(1, Number(S.hero.maxHp) || 1) * pos(entry.shieldPct, 0.15));
    addBuff("shield", dur);
    emit("skillCast", {
      x: HERO_X, y: GROUND_Y, skillId: entry.id, name: entry.name,
      shield: Math.round(heroShieldHp), dur,
    });
  } else if (entry.id === "warcry") {
    // 战吼狂暴：全队攻速 +20%、暴击 +10% 8 秒（effAspd/effCrit 战斗内生效）
    const dur = pos(entry.dur, 8);
    addBuff("warcry", dur);
    emit("skillCast", { x: HERO_X, y: GROUND_Y, skillId: entry.id, name: entry.name, dur });
  }
}

// ---------------------------------------------------------------------------
// 直击结算：普攻/技能共用——暴击爆伤乘区、execute 斩杀、暗金 hooks、吸血
// A queued follow-up travels with the hero. It waits while the next wave
// enters. Once launched, additional hits belong only to the current target.
function selectFollowUp(from){
  return chooseMove(S,from,{
    poison:heroPoisonT>0, broken:monDebuff.armorBreakT>0,
    crowd:ranks.length>0, boss:!!monster.data.isBoss, hp:monster.hpNow/monster.maxHp
  });
}
function followUp(){
  if(phase!=='fight'||!followUps.length)return;
  const step=followUps[0];
  if(step.delay>0)return;
  followUps.shift();
  const {id,reason}=selectFollowUp(step.from);
  const counts=S.practice??={};
  const prev=counts[id]||0;
  const level=stars(counts[id]=prev+1);
  const raised=level>stars(prev);
  const growth=mastery(S);
  if(raised||growth.used%30===0)computeDerived(S);
  const boost=potency(counts[id]);
  const spirit=spiritTier(counts[id]);
  const hit=(mult,area=false)=>dealToMonster(Math.ceil(S.hero.atk*mult*boost),
    'skill','techniqueHit',{technique:id,area,resonant:boost>2});
  const heal=pct=>healHero(Math.ceil(S.hero.maxHp*pct*boost),collectMods()).healed;
  const info={id,from:step.from,name:byId[id].name,level,raised,reason,count:prev+1};
  if(spirit>spiritTier(prev))info.ascended=spirit;
  if(boost>2)info.resonant=true;
  if(raised)info.total=growth.total;
  if(growth.used%30===0)info.rank=growth.rank;
  switch(id){
    case 'sunder': hit(monDebuff.armorBreakT>0?3:1.65); break;
    case 'drain': info.heal=heal(.07); hit(1.35); break;
    case 'rift': hit(1.65,true); break;
    case 'rush':
      monster.freeze=Math.max(monster.freeze,1.2);
      hit(1.1,true);
      break;
    case 'grace':
      heroPoisonT=heroPoisonAcc=0;
      info.heal=heal(.12);
      break;
    case 'briar': addBuff('briar',5); break;
    case 'reap': hit(monster.hpNow<=monster.maxHp*.35?4.5:1.8); break;
    case 'pack':
      for(const delay of [.17,.34])monster.echoes.push({technique:id,source:'skill',delay,area:true,amount:Math.ceil(S.hero.atk*.7*boost)});
      hit(.7,true);
      break;
    case 'rewind':
      for(const e of HERO_SKILLS)skillCd[e.id]=Math.max(0,skillCd[e.id]-3*boost);
      gain(Math.round(15*boost));
      break;
  }
  emit('technique',info);
}

// ---------------------------------------------------------------------------
// Secondary hits never trigger the direct-hit hooks, and delayed hits belong
// to a single encounter. A lethal pulse cannot spill into the next enemy.
let followers;
function clearFollowers(){followers={shades:0,bones:0,ice:false,clock:0,time:0,grow:4,heal:.08,claws:0}}
function pulse(id,factor,count=1,source="skill"){
  if(phase!=="fight")return 0;
  const amount=Math.ceil(S.hero.atk*factor);
  for(let i=1;i<count;i++)monster.echoes.push({id,amount,source,delay:i*.135});
  return dealToMonster(amount,source,"proc",{proc:id});
}
function runBuild(dt){
  const b=build(S);
  if(!b.harvester)followers.shades=0;
  if(!b.lich&&!b.deathlord&&!(night.army>0))followers.bones=0;
  if(b.chronos&&(followers.time-=dt)<=0){
    followers.time=6;
    monster.freeze=Math.max(2,monster.freeze);
    emit('divine',{id:'chronos'});
  }
  if(b.worldtree&&(followers.grow-=dt)<=0){
    followers.grow=4;
    const pct=followers.heal;
    followers.heal=Math.min(.16,pct+.02);
    healHero(Math.ceil(S.hero.maxHp*pct),collectMods());
    addBarrier(pct);
    emit('divine',{id:'worldtree'});
  }
  if(followers.ice){
    followers.ice=false;
    if(b.glacier)pulse("ice",2);
  }
  if(phase!=="fight")return;
  if(followers.bones && (followers.clock-=dt)<=0){
    followers.clock=1.5;
    pulse("bones",.3,followers.bones,"companion");
  }
  for(const hit of monster.echoes){
    if(phase!=="fight")return;
    hit.delay-=dt;
    if(hit.delay<=0){
      if(hit.technique)dealToMonster(hit.amount,hit.source,"techniqueHit",{technique:hit.technique,area:true,echo:true});
      else dealToMonster(hit.amount,hit.source,"proc",{proc:hit.id,area:hit.area});
    }
  }
  monster.echoes=monster.echoes.filter(hit=>hit.delay>0);
  if(monster.poison){
    monster.poisonTime-=dt;
    if(monster.poisonTime<=0)monster.poison=0;
    else if((monster.poisonTick-=dt)<=0){
      monster.poisonTick=1;
      pulse("venom",.09*monster.poison,1,"dot");
    }
  }
}
function addBarrier(fraction){
  const hp=S.hero.maxHp;
  heroShieldHp=Math.min(hp*SHIELD_CAP_PCT,heroShieldHp+Math.ceil(fraction*hp));
  emit("barrier",{});
}
function onBuildHit(b,opts,crit,mods,damage){
  if(b.blood)healHero(Math.ceil(damage*.06),mods);
  if(b.lava)applyBurn(S.hero.atk*(b.lava>=2?.35:.15),3.1,mods);
  if(b.venom){
    monster.poison=Math.min(b.venom>=2?9:5,monster.poison+1);
    monster.poisonTime=4.1;
  }
  if(crit&&b.tempest)pulse("bolt",.45,3);
  if(crit&&b.bolt>=2)pulse("bolt",.65);
  if(opts.contact!=null){
    if(b.harvester&&followers.shades>0){followers.shades--;pulse("blood",.65)}
    if(b.raven===4)pulse("echo",.55);
    if(b.echo>=2)pulse("echo",.3);
    if(b.spin>=2)pulse("spin",.25);
  }
  if(opts.contact!=null&&phase==='fight'&&b.drake&&++followers.claws%3===0){
    emit('divine',{id:'drake'});
    dealToMonster(Math.ceil(2.6*S.hero.atk),'skill','proc',{proc:'lava',area:true});
  }
  if(!opts.ultimate||phase!=="fight")return;
  if(b.chaos){
    const school={knight:'lava',reaver:'ice',oracle:'echo',shade:'sun'}[S.job];
    if(school==='ice')monster.freeze=Math.max(1,monster.freeze);
    pulse(school,{lava:2,ice:1.2,echo:.85,sun:.9}[school],school==='echo'||school==='sun'?2:1);
    if(phase!=='fight')return;
  }
  if(b.wall>=2)addBarrier(.06);
  if(b.dawn===4){addBarrier(.1);pulse("sun",1.2)}
  if(b.ember===4||b.lava===3)pulse("lava",2,(b.ember===4&&b.lava===3)?2:1);
  if(b.winter===4||b.ice===3){
    monster.freeze=Math.max(monster.freeze,1);
    pulse("ice",(b.winter===4?1.6:0)+(b.ice===3?1.2:0));
  }
  if(b.sun>=2)pulse("sun",.8);
  if(b.sun===3)pulse("sun",.9,2);
  if(b.blood===3)healHero(Math.ceil(pulse("blood",1.8)*.06),mods);
  if(b.spin===3)pulse("spin",.55,3);
  if(b.bolt===3)pulse("bolt",.7,3);
  if(b.star>=2)pulse("star",1);
  if(b.star===3)pulse("star",.9,2);
  if(b.echo===3)pulse("echo",.85,2);
  if(b.venom===3)pulse("venom",.36*monster.poison);
  if(b.blade===3&&opts.execute)pulse("blade",1.2);
}

function heroStrike(mult, source, opts = {}) {
  if (phase !== "fight" || !monster) return 0;
  const m = monster.data;
  const mods = collectMods();
  const atk = Math.max(0, Number(S.hero.atk) || 0) * Math.max(0, mult);
  const b=build(S);
  const execute=opts.ultimate&&b.blade===3&&monster.hpNow<=monster.maxHp*.5;
  const r = rollDamage(atk, effMonDef(m), execute?1:effCrit(mods));
  const double=!!(b.infinity&&r.crit&&Math.random()<.5);
  if(double)r.damage*=2;
  if(hasMiracle(S.eternal,0)&&S.hero.hpNow<S.hero.maxHp*.4)r.damage*=1.5;
  if(r.crit&&hasMiracle(S.eternal,4))healHero(Math.ceil(S.hero.maxHp*.02),mods);
  if(opts.ultimate){
    if(hasMiracle(S.eternal,1))healHero(Math.ceil(S.hero.maxHp*.08),mods);
    if(hasMiracle(S.eternal,2))applyBurn(S.hero.atk*.6,4,mods);
    if(hasMiracle(S.eternal,3))monster.freeze=Math.max(monster.freeze,1.5);
    if(hasMiracle(S.eternal,5))gain(12);
    if(rank(S.eternal)>=6)r.damage+=S.hero.atk*2;
  }
  if(b.sun||b.star)r.damage*=b.sun?1.1:1.12;
  if(b.ember>=2)r.damage*=1.15;
  if(b.blood>=2&&S.hero.hpNow<S.hero.maxHp*.5)r.damage*=1.4;
  if(b.blade>=2&&r.crit)r.damage*=1.35;
  if(b.ice>=2&&monDebuff.chillT>0)r.damage*=1.25;
  if(b.ice||b.winter>=2||b.glacier){
    monDebuff.chillT=Math.max(2,monDebuff.chillT);
    monDebuff.chillPct=Math.max(monDebuff.chillPct,b.glacier?.3:b.winter>=2?.25:.2);
  } // critChance 0~1 小数
  let dmg = r.damage;
  if (r.crit) dmg = Math.max(1, Math.round(dmg * (1 + critDmgZone(mods))));
  // execute 低血斩杀：目标血线以下加成
  const ex = executeMod();
  if (ex && monster.maxHp > 0 && monster.hpNow / monster.maxHp <= ex.threshold) {
    dmg = Math.max(1, Math.round(dmg * (1 + ex.bonus)));
  }
  dmg = dealToMonster(dmg, source, r.crit ? "crit" : "hit", { ...opts, double, job: jobId(S.job) });
  if(phase==="fight")onBuildHit(b,{...opts,execute},r.crit,mods,dmg);
  // 命中/暴击 hook（击杀后不再追加：DoT 与 proc 对尸体无意义）
  if (phase === "fight") {
    onStrikeHooks(dmg, mods);
    if (r.crit) onCritHooks(mods);
    const ls = lifestealPct(mods);
    if (ls > 0) healHero(dmg * ls, mods);
  }
  return dmg;
}

// ---------------------------------------------------------------------------
// 攻击结算
// ---------------------------------------------------------------------------
function heroAttack() {
  if (!monster || phase !== "fight") return;
  const id=jobId(S.job), job=jobs[id];
  const ultimate = ++charge===4;
  let mult=(blaze>0?2:1)*(awake>0?1.65:1);
  if(ultimate){
    charge=0;
    mult*=job.power;
    if(id==="reaver")mult*=2-S.hero.hpNow/S.hero.maxHp;
    if(id==="shade" && monster.hpNow/monster.maxHp<=.35)mult*=2;
    if(id==="oracle"){
      monDebuff.chillT=Math.max(monDebuff.chillT,2);
      monDebuff.chillPct=Math.max(monDebuff.chillPct,.35);
      emit("chill",{x:MONSTER_X,y:GROUND_Y,oracle:true});
    }
    if(id==="knight"){
      const cap=Math.max(heroShieldHp,Math.floor(S.hero.maxHp*SHIELD_CAP_PCT));
      heroShieldHp=Math.min(cap,heroShieldHp+Math.ceil(S.hero.maxHp*.05));
    }
  }
  setHeroAnim("atk", Math.min(job.duration,.95/effAspd()));
  heroAnim.ultimate=ultimate;
  const contact=heroAnim.dur*job.contact/job.duration;
  heroStrike(mult, "attack", {ultimate,contact});
  // Fatal hits have no queued delay, so begin at contact before the target disappears.
  if(phase!=='fight')heroAnim.t=Math.max(0,heroAnim.dur-contact);
}

// Only one attempt per enemy swing. Charge survives target changes.
const GUARD_WINDOW = 0.4;
let swing = 0;
let chain = 0, chainTime = 0, charge = 0;
export function resetJobCharge(){
  resetSkills();
  awake=charge=0;
  if(heroAnim.name==="atk")heroAnim.name="idle";
}
const arts=Object.fromEntries(chapters.map(c=>[c.id,c.moves]));
function encounter() {
  return { echoes:[],freeze:0,poison:0,poisonTime:0,poisonTick:1,phoenixUsed:false,wallUsed:false,lockFirst:false, enraged:false, minions:0, pulses:0, delay:0, peak:0, breaks:0 };
}
function resetChain() { chain = chainTime = charge = 0; }
function enemyId(){
  const other=monster?.data.twin;
  return other!=null&&monster.enraged&&!monster.lockFirst?chapters[other].id:monster?.data.id;
}
function bossArt() {
  if(monster.data.lord){
    const r=rifts[monster.data.rift];
    return ultimates[monster.enraged&&!monster.lockFirst?r.b:r.a][0];
  }
  if(monster.data.secret)return ultimates[monster.data.land][0];
  const moves = arts[enemyId()];
  return moves?.[monster.enraged ? 1 : 0];
}
let attempted = false, sparks = 0, blaze = 0;

export function guardState() {
  const active = phase === "fight" && monster?.hpNow > 0;
  const interval = BALANCE.MONSTER_ATTACK_INTERVAL;
  return {
    rift:monster?.data.rift,lord:monster?.data.lord,war:monster?.data.war,side:monster?.data.side,
    land:monster?.data.land,secret:monster?.data.secret,
    zone:chapter(S?.floor||1).i,ranks,eventId,thief:monster?.data.thief||0,awake,casting,spiritJob,
    bones:followers?.bones||0,shades:followers?.shades||0,freeze:active?monster.freeze:0,poison:active?monster.poison:0,
    chill:active?monDebuff.chillT:0, charge, chain, chainTime, boss: monster?.data.isBoss, elite: monster?.elite,
    enraged: monster?.enraged, minions: active ? monster.minions : 0,
    wild:monster?.data.wild,enemy:enemyId(),twin:monster?.data.twin, move: active && monster.data.isBoss ? (monster.lockFirst&&!monster.data.secret&&!monster.data.lord ? arts[monster.data.id][0] : bossArt()) : "",
    active, attempted, sparks, blaze, warcry: buffLeft("warcry"),
    exposed: active && monster.data.isBoss && swing % 3 === 2,
    ready: active && !attempted && monTimer <= GUARD_WINDOW,
    progress: active ? 1 - monTimer / interval : 0,
    threshold: 1 - GUARD_WINDOW / interval,
  };
}

export function counter(style) {
  const g = guardState();
  if (!g.active || attempted || casting) return;
  attempted = true;
  if (!g.ready) {
    emit("early", {});
    return;
  }
  monTimer = BALANCE.MONSTER_ATTACK_INTERVAL;
  attempted = false;
  swing++;
  if (g.exposed) {
    monster.lockFirst = false;
    monster.breaks++;
    monster.minions = monster.pulses = 0;
  }
  const surge = ++sparks === 3;
  if (surge) {
    sparks = 0;
    blaze = 8;
  }
  const mend = style === "mend";
  if (mend) healHero(Math.ceil(S.hero.maxHp * 0.06), collectMods());
  setHeroAnim("atk", HERO_SWING_TIME);
  emit("counter", { surge, mend, exposed: g.exposed });
  heroStrike(mend ? 1 : 2.2, "attack", { counter: true });
  // A boss opens its guard every third swing. Never hit a replacement target.
  if (g.exposed && phase === "fight") {
    dealToMonster(Math.ceil(monster.maxHp * 0.05), "attack", "lightning", { breach: true });
  }
}

function sovereignStrike(land,base,second){
  const scale=second?1.25:1;
  const pulse=(n,mult)=>{
    monster.pulses=n;monster.delay=.32;monster.burn=Math.ceil(base*mult*scale);
  };
  const restore=f=>{monster.hpNow=Math.min(monster.maxHp,monster.hpNow+Math.ceil(monster.maxHp*f*scale))};
  switch(land){
    case 0:monster.minions=second?6:4;break;
    case 1:heroShieldHp=Math.floor(heroShieldHp*.4);pulse(4,.28);break;
    case 2:night.casts=night.casts.map(v=>Math.max(0,v)+1.6*scale);break;
    case 3:restore(.025);monster.minions=2;break;
    case 4:restore(.045);S.spirit=Math.max(0,S.spirit-20);break;
    case 5:monster.minions=3;return 1.65*scale;
    case 6:pulse(5,.32);break;
    case 7:heroShieldHp=0;pulse(3,.38);break;
    case 8:night.markTime=0;S.spirit=Math.max(0,S.spirit-45);return 1.45*scale;
    case 9:restore(.04);night.aides=night.aides.map(v=>Math.max(0,v)+2);break;
    case 10:heroShieldHp=0;return 2.05*scale;
    case 11:monster.minions=2;pulse(4,.31);break;
  }
  return scale;
}
function monsterAttack() {
  const special = monster.data.isBoss && swing % 3 === 2;
  swing++;
  attempted = false;
  if (!monster || phase !== "fight") return;
  const m = monster.data;
  const mods = collectMods();
  const r = rollDamage(m.atk, S.hero.def, 0); // 怪物不暴击
  // 羁绊「圣光庇护」：全队受伤减免（封顶 80%）
  const reduce = Math.min(0.8, Math.max(0, Number(mods.bond.dmgReducePct) || 0));
  const base = Math.max(1, Math.round(r.damage * (1 - reduce)));
  let factor = 1;
  emit("enemyStrike", {});
  if (special) {
    const second = monster.enraged && !monster.lockFirst;
    const id=enemyId();
    monster.lockFirst = false;
    const rift=m.lord&&rifts[m.rift];
    const land=rift?(second?rift.b:rift.a):m.land;
    if(rift||m.secret)factor=sovereignStrike(land,base,second);
    else if (!second && ['treant','boneLord','vampire'].includes(id)) {
      monster.minions = 3;
    } else if (['boneLord','treant','vampire'].includes(id)) {
      const heal = Math.min(monster.maxHp - monster.hpNow, base * 2, Math.ceil(monster.maxHp * .035));
      monster.hpNow += heal;
      factor = 1.3;
    } else if (second) {
      monster.pulses = 3;
      monster.delay = .32;
      monster.burn = Math.ceil(base * .27);
    } else {
      factor = second ? 1.85 : 1.4;
    }
    emit("bossArt", { id, move:rift||m.secret?ultimates[land][0]:arts[id][Number(second)], second });
  }
  receiveStrike(Math.ceil(base * factor), mods, m);
}

function receiveStrike(dmg, mods, m) {
  const b=build(S);
  dmg=Math.max(1,Math.round(dmg*(b.wall?.9:1)*(b.dawn>=2?.88:1)));
  // 护盾优先吸收（圣火护盾/暴击护盾/治疗溢出护盾共用池）
  const absorbed = Math.min(heroShieldHp, dmg);
  if (absorbed > 0) heroShieldHp -= absorbed;
  const toHp = dmg - absorbed;
  if (toHp > 0) {
    S.hero.hpNow -= toHp;
    view.hero.flash = FLASH_TIME;
    // A scored swing must reach its contact pose. The incoming flash still
    // plays over the attack, even when several rear enemies strike together.
    if(heroAnim.name!=='atk')setHeroAnim("hurt", HERO_HURT_TIME);
    emit("heroHurt", { x: HERO_X, y: GROUND_Y, dmg: toHp });
  }
  if (m.id === "mushroom") {
    heroPoisonT = Math.max(heroPoisonT, 3);
    emit("poison", { x: MONSTER_X, y: GROUND_Y }); // 毒蘑菇攻击时施加 3 秒中毒
  }
  if (S.hero.hpNow <= 0) {
    if(b.phoenix&&!monster.phoenixUsed){
      monster.phoenixUsed=true;
      S.hero.hpNow=S.hero.maxHp;
      pulse("phoenix",3);
      return;
    }
    if(b.wall===3&&!monster.wallUsed){
      monster.wallUsed=true;
      S.hero.hpNow=Math.ceil(S.hero.maxHp*.3);
      pulse("wall",1.6);
      return;
    }
    if (tryCheatDeath()) return;   // 免死：满血原地复活，继续战斗（次数耗尽则阵亡）
    heroDown();
    return;
  }
  // 反伤（英雄存活时结算）：护盾反伤/荆棘/暗金 reflect、thorns；可击杀怪物
  if(buffLeft('briar')>0){
    const scale=potency(S.practice.briar);
    dealToMonster(Math.ceil(S.hero.atk*.95*scale),'skill','techniqueHit',{technique:'briar',echo:true});
    if(phase!=='fight')return;
  }
  if(b.thorn){
    const amount=dmg*.25+S.hero.atk*((b.thorn>=2?.5:0)+(b.thorn===3?1.2:0));
    dealToMonster(Math.ceil(amount),"skill","proc",{proc:"thorn"});
  }
  const rp = reflectPct(mods);
  if (rp > 0) {
    const refl = Math.max(1, Math.round(dmg * rp));
    dealToMonster(refl, "attack", "reflect", { name: "reflect" });
  }
}

// ---------------------------------------------------------------------------
// 伙伴战斗模拟（M4）：小队成员独立计时/普攻/技能/羁绊联动，不占勇者动作轨
// ---------------------------------------------------------------------------
function syncCompanionView() {
  const active = S && S.party && Array.isArray(S.party.active) ? S.party.active : [];
  const out = [];
  for (const id of COMPANION_ORDER) {
    if (!active.includes(id)) continue;
    const cDef = COMPANIONS[id];
    const cs = compState[id];
    if (!cDef || !cs) continue;
    out.push({
      id,
      x: cDef.x,
      y: GROUND_Y,
      anim: { name: cs.anim.name, t: Math.max(0, cs.anim.t), dur: cs.anim.dur },
      clock: cs.clock,
      alpha: phase === "heroDead" ? 0.65 : 1,
    });
  }
  view.companions = out;
}

function setCompAnim(id, name) {
  const cs = compState[id];
  if (!cs) return;
  cs.anim.name = name;
  cs.anim.t = COMP_ACT_TIME;
  cs.anim.dur = COMP_ACT_TIME;
}

function rollCompanionHit(baseAtk, mult, mods) {
  const r = rollDamage(baseAtk * mult, effMonDef(monster.data), effCrit(mods));
  let dmg = r.damage;
  if (r.crit) dmg = Math.max(1, Math.round(dmg * (1 + critDmgZone(mods))));
  return { dmg, crit: r.crit };
}

function updateCompanionsFight(dt) {
  if (phase !== "fight" || !monster || !S || !S.party || !Array.isArray(S.party.active)) return;
  const active = COMPANION_ORDER.filter((id) => S.party.active.includes(id));
  if (!active.length) return;

  // 暗金 partyCdrOnCrit 信用：主勇者暴击直接扣减全队上阵伙伴的技能剩余冷却
  if (uniqueRuntime.partyCdrCredit > 0) {
    const credit = uniqueRuntime.partyCdrCredit;
    uniqueRuntime.partyCdrCredit = 0;
    for (const id of active) {
      const cds = compState[id].skillCds;
      for (const skId of Object.keys(cds)) {
        if (cds[skId] > 0) cds[skId] = Math.max(0, cds[skId] - credit);
      }
    }
  }

  const mods = collectMods();
  const cdr = cdrMul(mods);
  const warcryOn = buffLeft("warcry") > 0;
  const partyTalentMult = 1 + Math.max(0, Number(mods.talent.partyPct) || 0);
  const runAllMult = 1 + Math.max(0, Number(S.runBuffs && S.runBuffs.allPct) || 0);
  const cdOf = (id, skId) => {
    const entry = (COMPANION_SKILLS[id] || []).find((x) => x.id === skId);
    return Math.max(0.5, ((entry && entry.cd) || 6) * cdr);
  };

  for (const id of active) {
    if (phase !== "fight" || !monster) break;
    const cDef = COMPANIONS[id];
    const cs = compState[id];
    const lv = Math.max(1, Math.floor(Number((S.party.levels && S.party.levels[id]) || 1)));
    const powerMult = companionLevelMult(lv) * partyTalentMult * runAllMult;

    for (const sk of COMPANION_SKILLS[id] || []) {
      if ((cs.skillCds[sk.id] || 0) > 0) cs.skillCds[sk.id] = Math.max(0, cs.skillCds[sk.id] - dt);
    }

    if (id === "vera") {
      const baseAtk = Math.max(1, Number(S.hero.atk) || 1) * cDef.atkPct * powerMult;
      if ((cs.skillCds.chainNova || 0) <= 0) {
        cs.skillCds.chainNova = cdOf("vera", "chainNova");
        setCompAnim("vera", "cast");
        const hit = rollCompanionHit(baseAtk, 2.7, mods);
        dealToMonster(hit.dmg, "companion", "companionSkill", { id: "vera", skillId: "chainNova", crit: hit.crit, casterX: cDef.x });
      } else if ((cs.skillCds.arcaneBolt || 0) <= 0) {
        cs.skillCds.arcaneBolt = cdOf("vera", "arcaneBolt");
        setCompAnim("vera", "cast");
        const hit = rollCompanionHit(baseAtk, 1.3, mods);
        dealToMonster(hit.dmg, "companion", "companionSkill", { id: "vera", skillId: "arcaneBolt", crit: hit.crit, casterX: cDef.x });
      } else {
        cs.atkTimer -= dt;
        if (cs.atkTimer <= 0) {
          cs.atkTimer += 1 / Math.max(0.1, cDef.aspd * (warcryOn ? 1.2 : 1));
          setCompAnim("vera", "cast");
          const hit = rollCompanionHit(baseAtk, 1.0, mods);
          dealToMonster(hit.dmg, "companion", "companionAtk", { id: "vera", crit: hit.crit, casterX: cDef.x });
        }
      }
    } else if (id === "irene") {
      const maxHp = Math.max(1, Number(S.hero.maxHp) || 1);
      const hpNow = Math.max(0, Number(S.hero.hpNow) || 0);
      const canOverflow = !!(mods.bond && mods.bond.overflowShield && heroShieldHp < maxHp * SHIELD_CAP_PCT);
      if ((cs.skillCds.purify || 0) <= 0 && heroPoisonT > 0) {
        cs.skillCds.purify = cdOf("irene", "purify");
        setCompAnim("irene", "cast");
        heroPoisonT = 0;
        heroPoisonAcc = 0;
        const healAmt = Math.max(1, Math.round(maxHp * 0.04 * powerMult));
        healHero(healAmt, mods, "companionHeal");
        emit("companionSkill", { id: "irene", skillId: "purify", x: HERO_X, y: GROUND_Y, heal: healAmt });
      } else if ((cs.skillCds.healWave || 0) <= 0 && (hpNow < maxHp || canOverflow)) {
        cs.skillCds.healWave = cdOf("irene", "healWave");
        setCompAnim("irene", "cast");
        const healAmt = Math.max(1, Math.round(maxHp * 0.12 * powerMult));
        const res = healHero(healAmt, mods, "companionHeal");
        emit("companionSkill", { id: "irene", skillId: "healWave", x: HERO_X, y: GROUND_Y, heal: res.healed, shield: res.shieldAdded });
      } else if ((cs.skillCds.aegis || 0) <= 0 && heroShieldHp < maxHp * SHIELD_CAP_PCT) {
        cs.skillCds.aegis = cdOf("irene", "aegis");
        setCompAnim("irene", "cast");
        const cap = maxHp * SHIELD_CAP_PCT;
        const add = Math.max(1, Math.round(maxHp * 0.06 * powerMult));
        const next = Math.min(cap, heroShieldHp + add);
        const gained = Math.max(0, Math.round(next - heroShieldHp));
        heroShieldHp = next;
        if (gained > 0) emit("companionSkill", { id: "irene", skillId: "aegis", x: HERO_X, y: GROUND_Y, shield: gained });
      }
    } else if (id === "kai") {
      const baseAtk = Math.max(1, Number(S.hero.atk) || 1) * cDef.atkPct * powerMult;
      const monRatio = monster.maxHp > 0 ? monster.hpNow / monster.maxHp : 1;
      if ((cs.skillCds.execute || 0) <= 0 && monRatio < 0.2) {
        cs.skillCds.execute = cdOf("kai", "execute");
        setCompAnim("kai", "atk");
        const hit = rollCompanionHit(baseAtk, 3.0, mods);
        dealToMonster(hit.dmg, "companion", "companionSkill", { id: "kai", skillId: "execute", crit: hit.crit, casterX: cDef.x });
      } else if ((cs.skillCds.bleedingStrike || 0) <= 0) {
        cs.skillCds.bleedingStrike = cdOf("kai", "bleedingStrike");
        setCompAnim("kai", "atk");
        applyBleedStack(baseAtk * 0.25, 5, 5, mods);
        emit("companionSkill", { id: "kai", skillId: "bleedingStrike", x: MONSTER_X, y: GROUND_Y, casterX: cDef.x });
      } else if ((cs.skillCds.flurry || 0) <= 0) {
        cs.skillCds.flurry = cdOf("kai", "flurry");
        setCompAnim("kai", "atk");
        let total = 0;
        let anyCrit = false;
        for (let k = 0; k < 3; k++) {
          const hit = rollCompanionHit(baseAtk, 0.6, mods);
          total += hit.dmg;
          if (hit.crit) anyCrit = true;
        }
        dealToMonster(total, "companion", "companionSkill", { id: "kai", skillId: "flurry", crit: anyCrit, casterX: cDef.x });
      } else {
        cs.atkTimer -= dt;
        if (cs.atkTimer <= 0) {
          cs.atkTimer += 1 / Math.max(0.1, cDef.aspd * (warcryOn ? 1.2 : 1));
          setCompAnim("kai", "atk");
          const hit = rollCompanionHit(baseAtk, 1.0, mods);
          dealToMonster(hit.dmg, "companion", "companionAtk", { id: "kai", crit: hit.crit, casterX: cDef.x });
          if (phase === "fight") {
            if (mods.bond && mods.bond.burnOnHitPct > 0) {
              applyBurn(baseAtk * mods.bond.burnOnHitPct, 4, mods);
            }
            if (mods.bond && Array.isArray(mods.bond.bonds) && mods.bond.bonds.includes("ironVanguard")) {
              healHero(hit.dmg * 0.08, mods);
            }
          }
        }
      }
    }
  }
}

/** 奇遇「深渊应答」触发：立即在当前层迎战一位深渊之主 */
export function triggerBossRush() {
  resetSkills();
  casting=0;
  ranks=[];eventId='';
  if (!S) return false;
  const f = Math.max(1, Math.floor(Number(S.floor) || 1));
  const bossIdx = Math.max(0, Math.ceil(f / BALANCE.BOSS_EVERY) - 1) % BOSS_ROSTER.length;
  const bDef = BOSS_ROSTER[bossIdx];
  const base = monsterFor(f, 0);
  const data = {
    id: bDef.id,
    name: bDef.name,
    sprite: bDef.sprite,
    hp: Math.round(base.hp * (base.isBoss ? 1 : BALANCE.BOSS_HP_MULT)),
    atk: base.atk,
    def: base.def,
    gold: Math.round(base.gold * (base.isBoss ? 1 : BALANCE.BOSS_GOLD_MULT)),
    xp: Math.round(base.xp * (base.isBoss ? 1 : BALANCE.BOSS_XP_MULT)),
    isBoss: true,
    isElite: false,
    tags: [],
  };
  weave(S,data);
  night.deck=deck(S,true);
  night.link=linked(S,true);
  monster = { ...encounter(), data, hpNow: data.hp, maxHp: Math.max(1, data.hp), index: 0, tags: data.tags, elite: false };
  refreshHooks();
  cheatCharges = 0;
  for (const h of hookCache) {
    if (h.effect === "cheatDeath") cheatCharges += Math.max(1, Math.round(pos(h.value, 1)));
  }
  monDebuff.armorBreakT = 0;
  monDebuff.armorBreakPct = 0;
  monDebuff.chillT = 0;
  monDebuff.chillPct = 0;
  monDebuff.burn = { t: 0, dps: 0, acc: 0 };
  monDebuff.bleed = { t: 0, dps: 0, acc: 0, layers: 0, perLayer: 0, stack: 1 };
  dotAcc = 0;
  view.monster.visible = true;
  view.monster.x = ENTER_X;
  view.monster.y = GROUND_Y;
  view.monster.sprite = data.sprite + "0";
  view.monster.flash = 0;
  view.monster.alpha = 1;
  heroTimer = 0.3;
  monTimer = BALANCE.MONSTER_ATTACK_INTERVAL;
  bossTimer = 0;
  phase = "enter";
  emit("bossSpawn", { x: MONSTER_X, y: GROUND_Y, name: data.name });
  return true;
}

// ---------------------------------------------------------------------------
// 生命周期
// ---------------------------------------------------------------------------
let hostTimers,night;

function bookStrike(name,kind,color,base,extra){
  const h=S.hero;
  let mult=base;
  const mods=collectMods();
  switch(kind){
    case '斩杀':if(monster.hpNow<monster.maxHp/2)mult*=2;break;
    case '灼烧':applyBurn(h.atk*.72,3,mods);break;
    case '冻结':monster.freeze=Math.max(monster.freeze,1.3);break;
    case '迟滞':monTimer=Math.min(BALANCE.MONSTER_ATTACK_INTERVAL,monTimer+.65);break;
    case '治愈':healHero(Math.ceil(h.maxHp*.16),mods);break;
    case '护盾':addBarrier(.18);break;
    case '汲取':healHero(Math.ceil(h.maxHp*.09),mods);break;
    case '蓄能':gain(25);break;
    case '破军':monster.minions=0;if(monster.data.isBoss)mult*=1.65;break;
    case '崩解':monster.fracture=4;break;
    case '追击':for(let j=1;j<=2;j++)monster.echoes.push({id:'bolt',area:false,amount:Math.ceil(h.atk*base*.45),source:'skill',delay:.14*j});break;
  }
  const ally=extra.ally!=null,team=lineup(S),sync=synergy(team);
  const x=spells[ally?extra.ally+21:extra.scroll];
  let area=kind==='穿透'||kind==='灼烧'||sync===4;
  if(sync===0&&monster.freeze>0)mult*=1.5;
  if(sync===3&&monster.data.isBoss)mult*=1.4;
  if(!ally){
    if(team[0]%3===0)mult*=1.2;
    if(owns(S,1)&&x.slot===0)mult*=1.3;
    if(evo(S,x.i)===1)mult*=1.45;
    if(team.includes(x.i-21))mult*=1.35;
    if(sync===1||owns(S,4))healHero(Math.ceil(h.maxHp*(sync===1?.08:.04)),mods);
    if(sync===5)gain(20);
    if(x.i>=105){
      mult*=2;area=true;
      switch(x.i){
        case 105:night.army=5;followers.bones=6;monster.minions=0;break;
        case 106:monster.freeze=3;break;
        case 107:for(let j=1;j<=5;j++)monster.echoes.push({id:'bolt',amount:h.atk,source:'skill',delay:.09*j});break;
        case 108:addBarrier(.25);gain(50);break;
        case 109:monster.freeze=4;monTimer=BALANCE.MONSTER_ATTACK_INTERVAL;break;
        case 110:monster.fracture=7;mult*=1.5;break;
      }
    }
  }
  // The last cast leaves an element for four seconds. Consuming it does not
  // recursively roll more reactions from delayed hits.
  const reaction=night.markTime>0?pairing(night.mark,x.element):-1;
  night.mark=x.element;night.markTime=reaction<0?4:0;
  if(reaction>=0){
    S.atlas.mixes[reaction]++;
    name=reactions[reaction][1];mult*=owns(S,9)?2.4:1.6;
    area||=[0,6,8,10].includes(reaction);
    switch(reaction){
      case 1:for(const delay of [.12,.24])monster.echoes.push({id:'bolt',amount:h.atk*1.3,source:'skill',delay});break;
      case 2:case 10:monster.fracture=4;break;
      case 3:case 6:applyBurn(h.atk*1.6,4,mods);break;
      case 4:gain(35);break;
      case 5:healHero(Math.ceil(h.maxHp*.14),mods);break;
      case 7:monster.freeze=Math.max(2,monster.freeze);break;
      case 8:monster.minions=0;break;
      case 9:addBarrier(.22);break;
      case 11:night.casts=night.casts.map(n=>n-2);break;
    }
  }
  dealToMonster(Math.ceil(h.atk*mult),ally?'companion':'skill',ally?'assist':'grimoire',
    {...extra,reaction,unit:{spell:name,color},area});
}
export function spellState(){
  return night?.casts.map((cd,i)=>({id:night.deck[i]??-1,cd:Math.max(0,Math.ceil(cd))}))||[];
}
// The combat clock owns the strike. Visuals only consume the emitted event.
let musterTime=0,echoTime=0,brigade=0;
// Each rift's accumulated resource shapes the next engagement. A retry
// can't redeem it twice, and these opening effects do not award kills.
function enterRift(i,z){
 const {x,n,p}=z;
 const echo=(id,count,power)=>{
  for(let j=0;j<count;j++)monster.echoes.push({id,source:'skill',area:true,
   delay:.55+.18*j,amount:Math.ceil(S.hero.atk*power)});
 };
 switch(i){
  case 0:night.army=3;followers.bones=Math.max(followers.bones,x);break;
  case 1:if(p)echo('thorn',Math.min(3,p),.7);break;
  case 2:if(x)monster.freeze=.72;else applyBurn(S.hero.atk*.52,2,collectMods());break;
  case 3:if(n%8<4)addBarrier(x*.025);else gain(4+p*2);break;
  case 4:if(p&&x===0)monster.fracture=3;else gain(x*3);break;
  case 5:if(x)echo('echo',x,1.15);break;
  case 6:if(p)echo('bolt',Math.ceil(p/2),1.35);break;
  case 7:monster.freeze=x*.22;break;
  case 8:if(n%4===3)echo('blood',2,1.4);break;
  case 9:addBarrier(x*.027);break;
  case 10:if(x)echo('bolt',x,.47);break;
  case 11:if(x){night.casts=night.casts.map(t=>t-x*.55);gain(x*5)}break;
 }
}
function callEmpire(dt){
 const e=S.empire,m=monster.data;
 if(!e)return;
 if(m.rift>=0&&!m.arrived){
  m.arrived=true;enterRift(m.rift,e.zones[m.rift]);
 }
 if(m.war||m.lord){
  musterTime-=dt;
  if(musterTime<=0){
   musterTime=1.65;
   const groups=crews(S);
   for(let j=0;j<4;j++){
    const index=brigade++%4,units=groups[index];
    if(!units.length)continue;
    const f=e.fronts[index];
    const rate=units.reduce((total,i)=>total+.68+rankOf(e,i)*.16,0)+Math.log2(1+f.wins)*.1;
    e.sorties++;
    dealToMonster(S.hero.atk*rate,'companion','rally',{area:true,index,units,
      unit:{spell:'第 '+(index+1)+' 军 · 合围',color:'#ffcf78'}});
    break;
   }
  }
 }
 if(phase!=='fight')return;
 echoTime-=dt;
 if(echoTime>0)return;
 const ids=inherited(e);
 if(!ids.length)return;
 const mix=synthesis(ids),gear=regnant(e),tier=gear<0?0:relicGrade(strength(e,gear));
 const mods=collectMods(),atk=S.hero.atk;
 const skill=mix>=0?rifts[mix].spell:powers[ids[0]][0];
 const color=mix>=0?rifts[mix].color:'#ffce85';
 echoTime=tier>=3?2.8:3.8;
 let amount=1+ids.length*.38+(mix>=0?1.3:0)+tier*.18,area=false;
 for(const n of ids){
  switch(n){
   case 0:night.army=4;followers.bones=Math.min(6,followers.bones+2);amount+=followers.bones*.16;break;
   case 1:applyBurn(atk*.82,3,mods);break;
   case 2:monster.freeze=Math.max(monster.freeze,.95);break;
   case 3:healHero(Math.ceil(S.hero.maxHp*.09),mods);break;
   case 4:healHero(Math.ceil(atk*.63),mods);break;
   case 5:addBarrier(.13);break;
   case 6:area=true;amount+=.85;break;
   case 7:for(const delay of [.15,.3])monster.echoes.push({id:'bolt',area:false,amount:atk,source:'skill',delay});break;
   case 8:monster.fracture=Math.max(monster.fracture||0,1.7);break;
   case 9:monster.echoes.push({id:'echo',area:true,amount:atk*2,source:'skill',delay:.35});break;
   case 10:area=true;amount+=.4*Math.min(4,ranks.length);break;
   case 11:gain(32);break;
  }
 }
 if(tier>=2){
  if(gear%3===0)area=true;
  if(gear%3===1)addBarrier(.08);
  if(gear%3===2)monster.echoes.push({id:'star',area:true,amount:atk*1.6,source:'skill',delay:.24});
 }
 dealToMonster(atk*amount,'skill','inherit',{mix,ids,area,unit:{spell:skill,color}});
}
function callNight(dt){
  const a=S.echo,b=S.tome,n=night,i=n.link;
  monster.fracture=Math.max(0,(monster.fracture||0)-dt);
  n.storm-=dt;n.blade-=dt;n.gap-=dt;
  for(let j=0;j<3;j++){n.casts[j]-=dt;n.aides[j]-=dt}
  const boss=monster.data.isBoss;
  const window=boss&&swing%3===2&&monTimer<=BALANCE.MONSTER_ATTACK_INTERVAL*.44;
  if(i>=0&&n.storm<=0&&(i!==0||!boss||window||n.storm<-5)){
    const [name,,z,,,color]=bonds[i],rank=bondLevel(a,i);
    n.storm=7.5;n.gap=.38;a.calls[i]++;
    let mult=4+.28*rank;
    if(i===0){
      monster.freeze=Math.max(1.8,monster.freeze);
      if(window){
        swing++;attempted=false;monster.lockFirst=false;monster.breaks++;
        monTimer=BALANCE.MONSTER_ATTACK_INTERVAL;mult+=3;
      }
    }
    if(i===1)applyBurn(S.hero.atk*1.5,4,collectMods());
    if(i===2){gain(35);if(monster.hpNow<monster.maxHp*.45)mult*=2}
    if(i===3){addBarrier(.22);healHero(Math.ceil(S.hero.maxHp*.18),collectMods())}
    if(i===4){monster.minions=0;if(boss)mult*=1.8}
    dealToMonster(Math.ceil(S.hero.atk*mult),'skill','harmony',{area:true,link:i,
      unit:{spell:name+(window&&i===0?' · 打断':''),color,z,tier:4}});
    return;
  }
  if(n.gap>0)return;
  const k=tier(a);
  if(k&&n.blade<=0){
    n.blade=8-k*.45;n.gap=.32;a.strikes++;
    if(stance(S)===2)addBarrier(.14);
    dealToMonster(Math.ceil(S.hero.atk*(1+k*.85)),'skill','ancestral',
      {area:k>=2,unit:{spell:swords[k],color:'#ffe996'}});
    return;
  }
  for(let slot=0;slot<3;slot++){
    const x=spells[n.deck[slot]];
    if(x&&n.casts[slot]<=0){
      n.casts[slot]=cooldown(S,x);n.gap=.24;b.casts[x.i]++;
      bookStrike(x.name,x.kind,x.tone,[2.4,1.65,1.1][slot]+grade(b.pages[x.i])*.34,{scroll:x.i});
      return;
    }
    const who=unitIds.indexOf(S.party.active[slot]);
    if(who>=3&&n.aides[slot]<=0){
      const [,name,,,,kind]=allies[who];
      n.aides[slot]=4.5;n.gap=.25;
      bookStrike(name,kind,spells[who+21].tone,1.65+.19*level(S,who),{ally:who});
      return;
    }
  }
}
function callLegion(dt){
  const e=S.eternal;
  if(!e||phase!=='fight')return;
  for(const key of ['souls','pets']){
    const timer=hostTimers[key];
    if((timer.left-=dt)>0)continue;
    const squadIds=squad(e,key);
    if(!squadIds.length){timer.left=.65;continue}
    const skill=unitSkill(e,key,squadIds[timer.turn++%squadIds.length]);
    const {z,tier,boss,area,amount}=skill;
    timer.left=(boss?9:4)/squadIds.length;
    const mods=collectMods();
    let damage=S.hero.atk*amount;
    if(z===0&&monster.hpNow<monster.maxHp*.4)damage*=1.8;
    if(z===1||z===4)healHero(Math.ceil(S.hero.maxHp*(boss ? .055:.017)*tier),mods);
    if(z===2)applyBurn(S.hero.atk*.22*tier,3,mods);
    if(z===3)monster.freeze=Math.max(monster.freeze,(boss ? .62:.21)*tier);
    if(z===5)gain(5*tier);
    if(z===6)damage*=monster.data.isBoss?2:1.2;
    if(z===7){monster.minions=0;gain(20);damage*=1.5}
    dealToMonster(Math.ceil(damage),'companion','legion',{unit:skill,area});
    // Stagger simultaneous hits. A replacement target gets its own frame.
    break;
  }
}

export function init(state, h) {
  night={caravan:0,markTime:0,blade:2.15,link:-1,storm:1.25,deck:[],casts:[.75,1.78,3.1],aides:[.55,1.6,2.65],gap:0};
  hostTimers={pets:{left:1.1,turn:0},souls:{left:2.3,turn:0}};
  resetSkills();
  clearFollowers();
  musterTime=brigade=0;echoTime=.45;
  ranks=[];eventId=spiritJob='';awake=casting=readyTime=0;
  S = state || null;
  hooks = h || null;
  phase = "idle";
  resetChain();
  monster = null;
  attempted = false;
  sparks = blaze = 0;
  heroTimer = monTimer = phaseTimer = bossTimer = 0;
  heroClock = monClock = nowT = 0;
  heroAnim.name = "idle";
  heroAnim.t = 0;
  heroAnim.dur = 0;
  heroShieldHp = 0;
  heroBuffs = [];
  heroPoisonT = 0;
  heroPoisonAcc = 0;
  cheatCharges = 0;
  dotAcc = 0;
  dpsLog = [];
  dpsPeak = 0;
  dpsSampleAcc = 0;
  dpsCumulative = 0;
  hookCache = [];
  hookSig = "";
  uniqueRuntime.partyCdrCredit = 0;
  uniqueRuntime.partyCdrProcs = 0;
  monDebuff.armorBreakT = 0;
  monDebuff.armorBreakPct = 0;
  monDebuff.chillT = 0;
  monDebuff.chillPct = 0;
  monDebuff.burn = { t: 0, dps: 0, acc: 0 };
  monDebuff.bleed = { t: 0, dps: 0, acc: 0, layers: 0, perLayer: 0, stack: 1 };
  for (const s of HERO_SKILLS) skillCd[s.id] = 0; // 技能冷却清零（键随 HERO_SKILLS 增减自适应）
  for (const id of COMPANION_ORDER) {
    compState[id].atkTimer = 0.4;
    compState[id].skillCds = {};
    compState[id].anim = { name: "idle", t: 0, dur: COMP_ACT_TIME };
    compState[id].clock = id === "vera" ? 0 : id === "irene" ? 0.15 : 0.3;
  }

  view.hero.x = HERO_X;
  view.hero.y = GROUND_Y;
  view.hero.sprite = "hero_idle0";
  view.hero.flash = 0;
  view.hero.alpha = 1;
  view.hero.anim.name = "idle";
  view.hero.anim.t = 0;
  view.hero.anim.dur = 0;
  view.hero.clock = 0;
  view.companions = [];
  view.monster.x = ENTER_X;
  view.monster.y = GROUND_Y;
  view.monster.sprite = "slime0";
  view.monster.flash = 0;
  view.monster.alpha = 1;
  view.monster.visible = false;
  view.monsterHp = view.monsterMaxHp = 0;
  view.monsterName = "";
  view.bossTimeLeft = 0;
  view.phase = "idle";

  if(S)S.frontier=Math.max(S.floor,S.frontier||1);
  if (S) spawnMonster(); // 载入即开战（含读档续层：index = killsOnFloor）
  syncCompanionView();

  // 展示字段立刻与运行时对齐（首次渲染在首个 update 之前）
  view.monsterHp = monster ? Math.max(0, monster.hpNow) : 0;
  view.monsterMaxHp = monster ? monster.data.hp : 0;
  view.monsterName = monster ? monster.data.name : "";
  view.phase = phase;
}

export function update(dt) {
  if (!S || !monster) return;
  dt = Math.max(0, Math.min(0.5, Number(dt) || 0)); // 后台回来/掉帧兜底

  if(S.eternal){
    const e=S.eternal, prior=rank(e);
    night.markTime-=dt;
    if(night.army>0)night.army-=dt;
    night.caravan+=dt;
    if(night.caravan>=1){dispatch(S,night.caravan,p=>emit('learned',p));night.caravan=0}
    e.time+=dt;
    if(rank(e)>prior){
      if(S.hero.hpNow>0)computeDerived(S);
      emit('discovery',{key:'realm',i:rank(e),name:realms[rank(e)]});
    }
  }
  if(casting>0){
    casting=Math.max(0,casting-dt);
    if(casting===0)releaseSpirit();
    return;
  }
  for(const t of ranks)t.flash=Math.max(0,t.flash-dt);
  if(phase==='fight'){
    awake=Math.max(0,awake-dt);
    readyTime=S.spirit>=100&&S.autoSpirit&&!awake?readyTime+dt:0;
    if(readyTime>=.55&&awaken())return;
  }
  // ---- 墙钟与计时 ----
  nowT += dt;
  openerDelay=Math.max(0,openerDelay-dt);
  // Travel counts towards the wind-up, but never deals damage on a dead wave.
  if(followUps.length)followUps[0].delay-=dt;
  blaze = Math.max(0, blaze - dt);
  for (let i = heroBuffs.length - 1; i >= 0; i--) {
    heroBuffs[i].t -= dt;
    if (heroBuffs[i].t <= 0) heroBuffs.splice(i, 1);
  }
  if (heroPoisonT > 0 && phase === "fight") {
    heroPoisonT = Math.max(0, heroPoisonT - dt);
    heroPoisonAcc += dt * Math.max(1, Number(S.hero.maxHp) || 1) * 0.015;
    const pDmg = Math.floor(heroPoisonAcc);
    if (pDmg > 0) {
      heroPoisonAcc -= pDmg;
      const next = Math.max(1, (Number(S.hero.hpNow) || 1) - pDmg);
      S.hero.hpNow = next;
    }
    if (heroPoisonT <= 0) heroPoisonAcc = 0;
  }
  // 技能冷却走表（cdrPct 缩减在施放时折算进 cdMax）
  for (const s of HERO_SKILLS) {
    if (skillCd[s.id] > 0) skillCd[s.id] = Math.max(0, skillCd[s.id] - dt);
  }
  tickMonDebuffs(dt); // 破甲/缓速/DoT 剩余时间
  pruneDps();
  sampleDpsPeak(dt);

  // ---- 动画与闪白计时 ----
  if (heroAnim.name !== "idle") {
    heroAnim.t -= dt;
    if (heroAnim.t <= 0) heroAnim.name = "idle";
  }
  for (const id of COMPANION_ORDER) {
    const cs = compState[id];
    cs.clock += dt;
    if (cs.anim.name !== "idle") {
      cs.anim.t -= dt;
      if (cs.anim.t <= 0) cs.anim.name = "idle";
    }
  }
  heroClock += dt;
  monClock += dt;
  // 动画计时同步给 main（前摇/挥砍/收招 3 帧与 4 帧待机由表现层按此选帧）
  view.hero.clock = heroClock;
  view.hero.flash = Math.max(0, view.hero.flash - dt);
  view.monster.flash = Math.max(0, view.monster.flash - dt);

  // 英雄精灵帧：hurt > atk > idle
  if (heroAnim.name === "hurt") view.hero.sprite = "hero_hurt";
  else if (heroAnim.name === "atk") view.hero.sprite = heroAnim.t > HERO_SWING_TIME / 2 ? "hero_atk0" : "hero_atk1";
  else view.hero.sprite = Math.floor(heroClock / HERO_IDLE_FRAME_SEC) % 2 ? "hero_idle1" : "hero_idle0";

  // 怪物精灵帧：走入时碎步快切，站定时待机慢切
  if (view.monster.visible) {
    const per = phase === "enter" ? MON_WALK_FRAME_SEC : MON_IDLE_FRAME_SEC;
    view.monster.sprite = monster.data.sprite + (Math.floor(monClock / per) % 2 ? "1" : "0");
  }

  // ---- 阶段推进 ----
  switch (phase) {
    case "enter": {
      view.monster.x -= WALK_SPEED * dt;
      if (view.monster.x <= MONSTER_X) {
        view.monster.x = MONSTER_X;
        swing = 0;
        attempted = false;
        phase = "fight";
        heroTimer = 0.3;
        monTimer = BALANCE.MONSTER_ATTACK_INTERVAL;
        if (monster.data.isBoss) bossTimer = BALANCE.BOSS_TIME_LIMIT; // 倒计时从接战起算
      }
      break;
    }
    case "fight": {
      if ((chainTime -= dt) <= 0) resetChain();
      if (monster.pulses && (monster.delay -= dt) <= 0) {
        monster.pulses--;
        monster.delay += .32;
        receiveStrike(monster.burn, collectMods(), monster.data);
        if (phase !== "fight") break;
      }
      if (monster.data.isBoss) {
        bossTimer -= dt;
        if (bossTimer <= 0) {
          bossFail();
          break;
        }
      }
      flank(dt);
      if(phase!=='fight')break;
      callEmpire(dt);
      if(phase!=='fight')break;
      callNight(dt);
      if(phase!=='fight')break;
      callLegion(dt);
      if(phase!=='fight')break;
      runBuild(dt);
      if(phase!=="fight")break;
      tickDots(dt);             // 灼烧/流血每秒跳（可击杀切阶段）
      followUp();
      tryCastSkills();
      updateCompanionsFight(dt); // 伙伴攻击与技能（M4）
      heroTimer -= dt;
      if (phase === "fight" && heroTimer <= 0) {
        heroAttack();
        heroTimer += 1 / Math.max(0.1, effAspd()); // 有效攻速 = 面板 ×战吼 ×狂战
      }
      if (phase === "fight") {
        // heroAttack 可能击杀并切换阶段，怪物不再出手
        const chillMul = monDebuff.chillT > 0 ? Math.max(0.1, 1 - monDebuff.chillPct) : 1;
        if(monster.freeze>0)monster.freeze=Math.max(0,monster.freeze-dt);
        else monTimer -= dt * chillMul; // chillOnCrit：怪物攻速缓（累积变慢）
        if (monTimer <= 0) {
          monsterAttack();
          monTimer += BALANCE.MONSTER_ATTACK_INTERVAL;
        }
      }
      break;
    }
    case "kill":
      phaseTimer -= dt;
      if (phaseTimer <= 0) spawnMonster();
      break;
    case "heroDead": {
      // Boss 倒计时按墙钟走：英雄阵亡期间同样计时，防止「死亡循环」拖住 Boss 战
      if (monster.data.isBoss) {
        bossTimer -= dt;
        if (bossTimer <= 0) {
          S.hero.hpNow = S.hero.maxHp;
          view.hero.alpha = 1;
          bossFail();
          break;
        }
      }
      phaseTimer -= dt;
      if (phaseTimer <= 0) reviveHero();
      break;
    }
  }

  // ---- 展示字段同步 ----
  syncCompanionView();
  // Present the first pose on the same frame as the attack event.
  Object.assign(view.hero.anim,heroAnim);
  view.hero.anim.t = Math.max(0,heroAnim.t);
  view.monsterHp = Math.max(0, monster.hpNow);
  view.monsterMaxHp = monster.data.hp;
  view.monsterName = monster.data.name;
  view.bossTimeLeft = monster.data.isBoss && (phase === "fight" || phase === "heroDead") ? Math.max(0, bossTimer) : 0;
  view.phase = phase;
}

// ---------------------------------------------------------------------------
// HUD 数据接口（M1）：无参实时快照，供 window.__GAME.combat.getHudState()
// 消费（ui/验收/调试）。只读，不修改任何战斗/存档状态；未 init（S=null）时
// 返回空闲结构（无怪、英雄空血、技能全未解锁）。结构见文件头注释。
// ---------------------------------------------------------------------------

export function getHudState() {
  // ---- monster（无怪 = 战斗未 init / 首帧前：空闲结构）----
  let mon;
  if (S && monster) {
    const maxHp = Math.max(1, Number(monster.data.hp) || 1);
    const hpNow = Math.max(0, Number(monster.hpNow) || 0);
    const isBoss = !!monster.data.isBoss;
    const inBossFight = isBoss && (phase === "fight" || phase === "heroDead"); // 与 view.bossTimeLeft 同语义
    mon = {
      name: String(monster.data.name || ""),
      hpPct: clamp01(hpNow / maxHp),
      maxHp,
      tags: Array.isArray(monster.tags) ? monster.tags.slice() : [],
      isBoss,
      bossTimerPct: inBossFight ? clamp01(bossTimer / Math.max(1, BALANCE.BOSS_TIME_LIMIT)) : null,
    };
  } else {
    mon = { name: "", hpPct: 0, maxHp: 0, tags: [], isBoss: false, bossTimerPct: null };
  }

  // ---- heroes（主勇者恒第 0 位；伙伴展示位见下）----
  const heroMaxHp = S && S.hero ? Math.max(1, Number(S.hero.maxHp) || 1) : 1;
  const heroHpNow = S && S.hero ? Math.max(0, Number(S.hero.hpNow) || 0) : 0;
  const buffs = heroBuffs.map((b) => String(b && b.id)).filter(Boolean);
  if (berserkInfo().tier > 0) buffs.push("berserk"); // HUD 增益 id（档位数走 debug 口）
  if (heroPoisonT > 0) buffs.push("poison");
  const heroes = [{
    role: "hero",
    hpPct: S && S.hero ? clamp01(heroHpNow / heroMaxHp) : 0,
    shieldPct: clamp01(heroShieldHp / heroMaxHp), // 圣火护盾/暴击护盾/溢出护盾实时值
    buffs,
  }];
  // 伙伴展示位：M4 才把伙伴接进战斗模拟，本里程碑按满血上报（契约字段就位，
  // HUD 可先行渲染队伍栏）。仅上报已上阵成员，顺序固定 vera/irene/kai。
  if (S && S.party && Array.isArray(S.party.active)) {
    for (const id of COMPANION_ORDER) {
      if (S.party.active.includes(id)) heroes.push({ role: id, hpPct: 1, shieldPct: 0, buffs: [] });
    }
  }

  // ---- skills（3 个主勇者技能全量常驻，含未解锁：ready=false / cdPct=0）----
  refreshHooks();
  const hudMods = { relic: {}, talent: {}, bond: {}, affix: {} };
  try {
    hudMods.relic = relicMods(S) || {};
    hudMods.talent = talentMods(S) || {};
    hudMods.affix = affixMods();
  } catch { /* 词条层异常按零词条处理 */ }
  const cdr = cdrMul(hudMods);
  const skills = HERO_SKILLS.map((entry) => {
    const cdLeft = Math.max(0, Number(skillCd[entry.id]) || 0);
    const cdMax = Math.max(0.001, (Number(entry.cd) || 1) * cdr);
    const t = skillTactic(S, entry.id); // skills.js 归一化；auto 形态带 threshold:undefined 键
    const tactic = { mode: t.mode };    // HUD 契约整理：仅 belowHp 带 threshold（0~1，已钳制）
    if (t.mode === "belowHp") tactic.threshold = clamp01(t.threshold);
    const unlocked = skillUnlocked(S, entry.id);
    return {
      id: entry.id,
      name: entry.name,
      cd: cdLeft,
      cdMax,
      cdPct: clamp01(cdLeft / cdMax), // 1 = 刚释放（满冷却）→ 0 = 转好
      unlocked,
      ready: unlocked && cdLeft <= 0,
      castable: canCast(entry),
      active: entry.id === 'crack' ? (phase === 'fight' ? monDebuff.armorBreakT : 0) : buffLeft(entry.id),
      tactic,
    };
  });

  // ---- pending 队列长度（HUD 待处理角标）----
  const pendingRelics = S && Array.isArray(S.pendingRelics) ? S.pendingRelics.length : 0;
  const pendingEvents = S && Array.isArray(S.pendingEvents) ? S.pendingEvents.length : 0;

  // ---- dps：滚动 10 秒窗口真实统计（dps 为 total 别名，ui 两种读法都成立）----
  const dps = dpsWindow();

  const first=followUps[0];
  const next=first&&phase==='fight'&&monster ? {from:first.from,...selectFollowUp(first.from)} : null;
  return { monster: mon, heroes, skills, next, pendingRelics, pendingEvents, dps };
}

// ---------------------------------------------------------------------------
// 机制调试口（验收/调试；非 UI 契约）：暗金 hooks 装载、partyCdrOnCrit 信用
// 累计（M4 伙伴实装前的记录）、DoT/破甲/缓速/狂战/护盾运行时快照。
// ---------------------------------------------------------------------------
export function getMechanicsDebug() {
  return {
    uniques: equippedUniqueIds(),
    hooks: hookCache.map((h) => ({ id: h.id, effect: h.effect, on: h.trigger, value: h.value, chance: h.chance, stack: h.stack })),
    partyCdrCredit: Math.round(uniqueRuntime.partyCdrCredit * 100) / 100,
    partyCdrProcs: uniqueRuntime.partyCdrProcs,
    dps: dpsWindow(),
    shield: Math.round(heroShieldHp),
    buffs: heroBuffs.map((b) => ({ id: b.id, t: Math.round(b.t * 10) / 10 })),
    berserk: berserkInfo(), // {tier, pct}：已损血档位与攻速加成
    monDebuff: {
      armorBreakT: Math.round(monDebuff.armorBreakT * 10) / 10,
      chillT: Math.round(monDebuff.chillT * 10) / 10,
      chillPct: monDebuff.chillPct,
      burn: { t: Math.round(monDebuff.burn.t * 10) / 10, dps: Math.round(monDebuff.burn.dps * 10) / 10 },
      bleed: {
        t: Math.round(monDebuff.bleed.t * 10) / 10,
        dps: Math.round(monDebuff.bleed.dps * 10) / 10,
        layers: monDebuff.bleed.layers,
      },
    },
    cheatCharges,
    skillCd: { ...skillCd },
  };
}
