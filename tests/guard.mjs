import assert from "node:assert/strict";
import { newGame, computeDerived } from "../js/state.js";
import * as combat from "../js/combat.js";

const state = newGame();
state.floor = 5;
computeDerived(state);
const events = [];
combat.init(state, { onEvent: (type, data) => events.push({ type, data }) });
function advanceUntil(check) {
  for (let i = 0; i < 600; i++) {
    combat.update(1/60);
    if (check(combat.guardState())) return;
  }
  assert.fail("Combat state timeout");
}
advanceUntil(g => g.active);
const max = combat.view.monsterMaxHp;
combat.counter("strike");
assert(combat.guardState().attempted);
advanceUntil(g => !g.attempted);
assert(state.hero.hpNow < state.hero.maxHp);
const hurt = state.hero.hpNow;
advanceUntil(g => g.ready);
combat.counter("mend");
assert(state.hero.hpNow > hurt);
assert(combat.guardState().exposed);
advanceUntil(g => g.ready);
combat.counter("strike");
assert.equal(events.find(e => e.type === "lightning").data.dmg, Math.ceil(max * .05));
advanceUntil(g => g.ready);
combat.counter("strike");
assert.equal(combat.guardState().blaze, 8);
assert.equal(combat.guardState().sparks, 0);
advanceUntil(g => !g.blaze);
console.log("Boss, healing, miss, charge and expiry passed");
