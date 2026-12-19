import assert from 'node:assert/strict';
import { newGame, computeDerived, exportSaveString, importSaveString } from '../js/state.js';
import { skillTactic, skillReady, HERO_SKILL_MAP, syncHeroSkillUnlocks } from '../js/skills.js';
import * as combat from '../js/combat.js';

const state = newGame();
state.floor = 17;
state.upgrades.hp = 1000;
computeDerived(state);
state.hero.hpNow = state.hero.maxHp;
const casts = [];
combat.init(state,{onEvent(type,p) {
  if (type === 'skillCast') casts.push(p.skillId);
}});
function enter() {
  for (let i=0; i<300 && !combat.guardState().active; i++) combat.update(1/60);
  assert(combat.guardState().active);
}
enter();
assert.equal(combat.castNow('shield'),false);
assert.equal(combat.castNow('unknown'),false);
state.hero.level = 12;
syncHeroSkillUnlocks(state);
state.skills.crack.tactic = 'manual';
state.skills.shield.tactic = {mode:'belowHp',threshold:.35};
state.skills.warcry.tactic = 'bossOnly';
const saved = importSaveString(exportSaveString(state));
syncHeroSkillUnlocks(saved);
assert.equal(skillTactic(saved,'crack').mode,'manual');
assert.equal(skillTactic(saved,'shield').threshold,.35);
assert.equal(skillReady(HERO_SKILL_MAP.shield,0,saved,.35,false),true);
assert.equal(skillReady(HERO_SKILL_MAP.shield,0,saved,.36,false),false);
assert.equal(skillReady(HERO_SKILL_MAP.warcry,0,saved,1,true),true);
assert.equal(skillReady(HERO_SKILL_MAP.crack,0,saved,.01,true),false);
combat.update(.1);
assert.deepEqual(casts,[]);
assert(combat.castNow('crack'));
assert(!combat.castNow('crack'));
assert(combat.castNow('warcry'));
assert.equal(skillTactic(state,'warcry').mode,'bossOnly');
state.hero.hpNow = Math.ceil(state.hero.maxHp*.2);
combat.update(.05);
assert.deepEqual(casts,['crack','warcry','shield']);
for (const rec of combat.getHudState().skills) {
  assert(rec.cd>0 && rec.active>0 && !rec.castable);
}
assert(!combat.castNow('shield'));
combat.init(saved,{});
assert(!combat.castNow('crack'));
enter();
saved.spirit = 100;
assert(combat.awaken());
assert(!combat.castNow('crack'));
console.log('Manual cast, persisted tactics, low-HP threshold, cooldowns and cast locks passed');
