import { HERO_SKILLS, TACTIC_MODES, skillUnlocked, skillTactic, DEFAULT_BELOW_HP } from './skills.js';
import { initAudio, sfx } from './audio.js';
import { moves } from './techniques.js';
import { saveGame } from './state.js';

const labels = { auto:'自动', bossOnly:'首领', belowHp:'低血', manual:'手动' };
const rules = {
  auto:'冷却结束后施放', bossOnly:'仅在首领战中施放',
  belowHp:'生命降至阈值时施放', manual:'保留技能，等待指令'
};
const node = (tag,cls,text) => {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
};
const setText = (el,text) => { if (el.textContent !== text) el.textContent = text; };
const waitTime = (id,rec) => Math.max(rec.cd || 0,id === 'crack' ? 0 : rec.active || 0);
const seconds = cd => Math.ceil(cd) + 's';

export function skillArt(id) {
  const art = node('span','skill-art');
  art.dataset.skill = id;
  art.setAttribute('aria-hidden','true');
  return art;
}

export function mountSkills(dock,{state,actions},{openModal,closeModal,addLog}) {
  dock.replaceChildren();
  const row = node('div','hud-skills');
  row.id = 'hud-skills';
  row.setAttribute('role','group');
  row.setAttribute('aria-label','战斗技能');
  dock.append(row);
  let sheet;

  function configure(skill,origin) {
    initAudio();
    const {id,name,desc,unlockHeroLevel} = skill.entry;
    const wrap = node('div','skill-sheet');
    wrap.dataset.skill = id;
    const info = node('div','skill-summary');
    const details = node('div','');
    const time = node('b','');
    details.append(time,node('p','',desc));
    info.append(skillArt(id),details);
    wrap.append(info);
    const status = node('div','skill-cast-status');
    wrap.setAttribute('role','dialog');
    wrap.setAttribute('aria-label',name + '施放战术');
    const chain=moves.filter(m=>m.from===id).map(m=>m.name).join(' / ');
    wrap.append(status,node('small','','自动收招 · '+chain+'。可在连招图鉴指定其中一招。'));
    const finish = () => { closeModal(); origin.focus({preventScroll:true}); };
    if (skillUnlocked(state,id)) {
      const current = skillTactic(state,id);
      const choices = node('div','skill-choices');
      const hp = node('input','');
      hp.type = 'range';
      hp.min = 0;
      hp.max = 100;
      hp.value = Math.round(100 * (current.threshold ?? DEFAULT_BELOW_HP));
      const label = node('label','hp-limit');
      const percent = node('b','');
      const read = () => setText(percent,'生命 ≤ ' + hp.value + '%');
      hp.oninput = read;
      read();
      label.append(percent,hp);
      function apply(mode) {
        const tactic = {mode};
        if (mode === 'belowHp') tactic.threshold = Number(hp.value) / 100;
        state.skills[id] = {unlocked:1,tactic};
        saveGame(state);
        const text = mode === 'belowHp' ? percent.textContent : labels[mode];
        addLog(name + ' · ' + text);
        sfx.click();
        finish();
      }
      for (const mode of TACTIC_MODES) {
        const btn = node('button','');
        btn.type = 'button';
        btn.dataset.mode = mode;
        btn.setAttribute('aria-pressed',String(mode === current.mode));
        btn.append(node('b','',labels[mode]),node('span','',rules[mode]));
        btn.onclick = () => apply(mode);
        choices.append(btn);
      }
      const cast = node('button','skill-now','立即施放');
      cast.type = 'button';
      cast.onclick = () => { if (actions.castNow(id)) finish(); };
      wrap.append(choices,label,node('small','','调整阈值后选择「低血」即可生效。点图标或按 ' + skill.key + ' 可直接施放，保留当前战术。'),cast);
      sheet = {id,wrap,update(rec){
        setText(time,'冷却 ' + Number((rec.cdMax || skill.entry.cd).toFixed(1)) + ' 秒');
        const wait = waitTime(id,rec);
        setText(status,(rec.active > 0 ? '生效中 ' + seconds(rec.active) + '　·　' : '') +
          (wait > 0 ? '还需 ' + seconds(wait) : rec.castable ? '已就绪' : '等待施放时机'));
        cast.disabled = !rec.castable;
      }};
      sheet.update(skill.rec);
    } else {
      time.textContent = '冷却 ' + skill.entry.cd + ' 秒';
      status.textContent = '勇者达到 Lv.' + unlockHeroLevel + ' 后解锁';
    }
    openModal(name,wrap);
    wrap.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }

  function activate(skill,shortcut=false) {
    initAudio();
    if (actions.castNow(skill.entry.id)) return;
    if (!shortcut && !skillUnlocked(state,skill.entry.id)) {
      configure(skill,skill.cast);
      return;
    }
    sfx.early();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      skill.time.animate?.([{color:'#fff',transform:'scale(1.25)'},{transform:'scale(1)'}],220);
    }
  }

  const slots = HERO_SKILLS.map((entry,i)=>{
    const box = node('div','skill-slot');
    box.dataset.skill = entry.id;
    const key = String(i+1);
    const cast = node('button','hud-skill');
    cast.type = 'button';
    cast.dataset.skill = entry.id;
    cast.setAttribute('aria-keyshortcuts',key);
    cast.append(skillArt(entry.id),node('kbd','',key));
    const details = node('button','skill-options');
    details.type = 'button';
    details.setAttribute('aria-haspopup','dialog');
    details.title = '查看技能详情与施放战术';
    const mode = node('span','skill-mode');
    const time = node('strong','skill-time');
    const line = node('span','skill-line');
    line.append(mode,time);
    details.append(node('b','',entry.name),line);
    const meter = node('i','skill-progress');
    box.append(cast,details,meter);
    row.append(box);
    const skill = {entry,key,box,cast,details,mode,time,meter,rec:{}};
    cast.onclick = () => activate(skill);
    details.onclick = () => configure(skill,details);
    return skill;
  });

  return {
    shortcut(key) { activate(slots[Number(key)-1],true); },
    update(records) {
      if (sheet && !sheet.wrap.isConnected) sheet = null;
      for (const slot of slots) {
        const {entry,box,cast,details,mode,meter,time} = slot;
        const rec = records[entry.id] || {};
        const {unlocked=skillUnlocked(state,entry.id),cd=0,cdMax=entry.cd,active=0,castable} = rec;
        const prev = slot.rec;
        slot.rec = rec;
        const tactic = rec.tactic?.mode ? rec.tactic : skillTactic(state,entry.id);
        const wait = waitTime(entry.id,rec);
        const label = tactic.mode === 'belowHp' ? '≤' + Math.round(100*tactic.threshold) + '%' : labels[tactic.mode];
        const status = !unlocked ? 'Lv.' + entry.unlockHeroLevel + ' 解锁' :
          wait > 0 ? seconds(wait) : castable ? '就绪' : '待战';
        box.classList.toggle('locked',!unlocked);
        box.classList.toggle('ready',!!castable);
        box.classList.toggle('active',active>0);
        box.classList.toggle('cast-flash',cd>0 && cd>cdMax-.36);
        setText(mode,unlocked ? label : '');
        setText(time,status);
        const summary = entry.name + ' · ' + status + (unlocked ? ' · ' + label : '') +
          (active > 0 ? ' · 生效中 ' + seconds(active) : '');
        if (slot.summary !== summary) {
          slot.summary = summary;
          cast.title = summary + '　' + entry.desc + '　[' + slot.key + ']';
          cast.setAttribute('aria-label',summary + (castable ? '，立即施放' : unlocked ? '，暂不可用' : '，查看详情'));
          details.setAttribute('aria-label',summary + '，施放战术');
        }
        if (cd !== prev.cd || cdMax !== prev.cdMax || active !== prev.active) {
          const total = Math.max(.1,cdMax,entry.dur || 0);
          meter.style.transform = 'scaleX(' + Math.max(0,1-wait/total) + ')';
        }
        if (sheet?.id === entry.id) sheet.update(rec);
      }
    }
  };
}
