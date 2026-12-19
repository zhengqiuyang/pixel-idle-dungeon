import {forms} from './chapters.js';
import {saveGame} from './state.js';
import { guardState, counter, awaken } from "./combat.js";
import { BALANCE, monsterFor } from "./data.js";

export function mountGuard(state) {
  const byId = id => document.getElementById(id);
  const panel = byId("guard"), stance = byId("stance"), button = byId("parry");
  const cue = byId("cue"), charge = byId("charge"), verdict = byId("verdict");
  const signal = document.createElement("div");
  signal.id = "signal";
  byId("stage-frame").appendChild(signal);
  const route = byId("hud-route"), needle = panel.querySelector(".track b");
  const text = (el, value) => { if (el.textContent !== value) el.textContent = value; };
  let mend = false, floor, enraged;
  function renderStance() {
    stance.innerHTML = mend ? "✚ 回春 ⇄<small>1 倍反击 · 回血 6%</small>" : "⚔ 破势 ⇄<small>2.2 倍反击</small>";
    stance.title = "点击切换架势。反击成功可免疫本次攻击，三次后普攻倍率翻倍 8 秒。";
  }
  charge.title = "勇者和伙伴每十次直击追加勇者攻击力 240% 的伤害，并清除护卫。";
  renderStance();
  const bar=document.createElement('div');
  bar.id='spirit';
  const cast=document.createElement('button'),mode=document.createElement('button');
  mode.onclick=()=>{state.autoSpirit=!state.autoSpirit;saveGame(state)};
  cast.onclick=awaken;
  bar.append(cast,mode);
  byId('stage-frame').append(bar);
  stance.onclick = () => { mend = !mend; renderStance(); };
  const strike = () => {
    if (byId("modal-overlay").classList.contains("hidden")) counter(mend ? "mend" : "strike");
  };
  button.onclick = strike;
  document.addEventListener("keydown", e => {
    if (document.body.dataset.scene!=="battle" || e.code !== "Space" || e.ctrlKey || e.altKey || e.metaKey ||
        e.target.matches("input,textarea,select,[contenteditable]") ||
        !byId("modal-overlay").classList.contains("hidden")) return;
    if (e.target.matches("button:focus-visible") && e.target !== button) return;
    e.preventDefault();
    if (!e.repeat) strike();
  });
  panel.style.setProperty("--edge", guardState().threshold * 100 + "%");
  return {
    update() {
      const g = guardState();
      const job=forms[g.awake||g.casting?g.spiritJob:state.job];
      bar.style.setProperty('--tone',job[3]);
      bar.style.setProperty('--fill',(g.awake?g.awake/7*100:state.spirit)+'%');
      bar.classList.toggle('charged',state.spirit>=100);
      cast.disabled=!g.active||!!g.casting||!!g.awake||state.spirit<100;
      cast.title=job[0]+' · '+job[2];
      text(cast,g.casting?job[1]:g.awake?job[0]+' '+Math.ceil(g.awake)+'s':state.spirit>=100?job[1]+' ✦':'觉醒 '+Math.floor(state.spirit)+'%');
      text(mode,state.autoSpirit?'自动':'手动');
      if (floor !== state.floor || enraged !== g.enraged) {
        enraged = g.enraged;
        floor = state.floor;
        const boss = Math.ceil(floor / BALANCE.BOSS_EVERY) * BALANCE.BOSS_EVERY;
        route.textContent = "♛  " + monsterFor(boss, 0).name + " · " +
          (boss === floor ? (enraged ? "Ⅱ 狂暴" : "Ⅰ 首领战") : "距首领 " + (boss - floor) + " 层");
      }
      needle.style.left = g.progress * 100 + "%";
      panel.classList.toggle("ready", g.ready);
      panel.classList.toggle("spent", !!g.attempted);
      signal.hidden = !!g.casting||(!g.ready && !(g.exposed && !g.attempted));
      text(signal, g.exposed ? (g.ready ? "破绽！" : "即将露出破绽") : "！");
      panel.classList.toggle("exposed", !!g.exposed);
      const auto=state.pilot.enabled&&state.pilot.counter;
      text(cue, auto ? (g.exposed?'锁定首领破绽':'自动反击 · '+(state.hero.hpNow<state.hero.maxHp*.45?'回春':'破势')) : !g.active ? "自动远征中" : g.attempted ? "本次已失手" :
        g.exposed ? (g.ready ? "破绽！立即反击" : "破绽 · 额外削血 5%") : g.ready ? "现在反击！" : "指针进金区时反击");
      text(charge, (g.blaze ? "普攻×2 " + Math.ceil(g.blaze) + "s " : "反击 ") +
        "◆".repeat(g.sparks) + "◇".repeat(3 - g.sparks));
    },
    flash(label, kind) {
      verdict.textContent = label;
      verdict.className = kind;
      verdict.getAnimations().forEach(a => a.cancel());
      verdict.animate([{opacity:1,transform:"translateY(6px)"},{opacity:1,offset:.55},
        {opacity:0,transform:"translateY(-18px)"}], 740);
    },
  };
}
