import { saveGame } from './state.js';
import { moves,schools,styles,byId,stars,thresholds,mastery,spiritTier,spiritSteps,spiritNames } from './techniques.js';
import { skillArt } from './skillbar.js';
import { HERO_SKILL_MAP,skillUnlocked,skillTactic } from './skills.js';
import { sfx } from './audio.js';

const el=(tag,cls,text)=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text!=null)n.textContent=text;
  return n;
};
function button(cls,onClick,text){
  const b=el('button',cls,text);
  b.type='button';
  b.onclick=onClick;
  return b;
}
function text(n,value){if(n.textContent!==value)n.textContent=value}
const num=n=>n.toLocaleString('zh-CN');
const rating=n=>'★'.repeat(stars(n))+'☆'.repeat(3-stars(n));
function icon(id){
  const m=byId[id],e=el('span','move-art');
  e.style.backgroundPosition=(m.tile%3*50)+'% '+Math.floor(m.tile/3)*50+'%';
  e.style.setProperty('--tone',m.color);
  return e;
}

const settings=[
  ['counter','自动反击','优先打断首领，危急时回春'],
  ['gear','自动换装','旧装回包，套装与暗金只换同款，保护锻造件'],
  ['gold','自动强化','用预留以外的金币提升五项属性'],
  ['paths','职业加点','使用空闲点数，不重置现有流派'],
  ['party','招募上阵','首领首杀后存 500 金招募薇拉，补齐队伍'],
  ['choices','遗物与奇遇','按偏好选遗物，奇遇只选安全收益'],
  ['retreat','遇险回撤','连续阵亡两次后退层再战，尊重停留设置'],
  ['embers','使用灵魂余烬','开启小队托管时，招募并持续升级伙伴']
];
function controls(s,save){
  const body=el('div','pilot-settings'),p=s.pilot;
  const toggle=button('pilot-switch',()=>{p.enabled=!p.enabled;render();save()});
  const reserve=el('input');
  reserve.type='number';reserve.min='0';reserve.step='1';reserve.value=p.reserve;
  reserve.onchange=()=>{
    p.reserve=Math.min(1e15,Math.floor(Math.max(0,Number(reserve.value)||0)));
    reserve.value=p.reserve;
    save();
  };
  const header=el('div','pilot-master');
  const label=el('label',null,'预留金币 ');
  label.append(reserve);
  header.append(toggle,label);
  const restore=button('pilot-restore',()=>{
    p.enabled=true;
    for(const k of schools)s.skills[k]={unlocked:Number(skillUnlocked(s,k)),tactic:'auto'};
    s.autoSpirit=true;
    render();save();
  },'一键开启托管、全部自动起手与自动觉醒');
  const choices=el('div','pilot-styles');
  const note=el('p','pilot-note');
  for(const [id,name] of Object.entries(styles)){
    const btn=button('',()=>{p.style=id;render();save()},name);
    btn.dataset.style=id;
    choices.append(btn);
  }
  const list=el('div','pilot-list');
  for(const [key,name,desc] of settings){
    const row=el('label');
    const copy=el('span');
    copy.append(el('b',null,name),el('small',null,desc));
    const input=el('input'); input.type='checkbox';input.checked=p[key];input.name=key;
    input.onchange=()=>{p[key]=input.checked;render();save()};
    row.append(copy,input);
    list.append(row);
  }
  function render(){
    restore.hidden=s.autoSpirit&&schools.every(k=>skillTactic(s,k).mode==='auto');
    toggle.textContent=p.enabled?'◆  全程托管中　暂停':'◇  托管已暂停　开启';
    toggle.setAttribute('aria-pressed',p.enabled);
    for(const b of choices.children)b.setAttribute('aria-pressed',b.dataset.style===p.style);
    note.textContent={
      balanced:'按敌人数、生命和异常状态自动接招。成长兼顾输出与生存。',
      assault:'优先堆攻击、攻速和暴击，单体集火，低血敌人优先处刑。',
      survive:'更早吸血或净化，优先强化生命、防御与生存天赋。',
      collect:'每次优先修习使用最少的收招，生命危急时仍然自救。'
    }[p.style];
    list.querySelector('[name=embers]').disabled=!p.party;
  }
  render();
  body.append(header,restore,choices,note,list,el('p','pilot-note','暂停后保留原有技能战术、自动接招和觉醒设置。手动出售、锻造、轮回仍由你决定。'));
  return body;
}

function collection(s,save,selected){
  const panel=el('div','movelist');
  const summary=el('div','move-mastery');
  const grid=el('div','move-grid');
  const detail=el('div','move-detail');
  const rows=[];
  let id=selected||'sunder',signature='';
  const fixed=button('move-pin',()=>{
    const from=byId[id].from;
    if(s.pilot.fixed[from]===id)delete s.pilot.fixed[from];
    else s.pilot.fixed[from]=id;
    save();refresh();
  });
  for(const from of schools){
    const opener=HERO_SKILL_MAP[from];
    const origin=el('div','move-origin');
    const desc=el('small');
    origin.append(skillArt(from),el('b',null,opener.name),desc);
    grid.append(origin);
    for(const m of moves.filter(move=>move.from===from)){
      const card=button('move-card',()=>{id=m.id;refresh()});
      const title=el('b',null,m.name),rank=el('small');
      card.style.setProperty('--tone',m.color);
      card.dataset.move=m.id;
      card.append(icon(m.id),title,rank);
      grid.append(card);
      rows.push({m,card,rank,desc,opener});
    }
  }
  function refresh(){
    const {used,total,bonus,known,rank,spirits}=mastery(s);
    const key=[id,used,bonus,s.hero.level,...schools.map(k=>s.pilot.fixed[k])].join('/');
    if(key===signature)return;
    signature=key;
    summary.replaceChildren(el('b',null,'已收录 '+known+' / 9'),el('span',null,'★ '+total+' / 27'),
      el('span',null,spirits?'战魂 '+spirits+'/9':'战意 '+rank+' 阶'),el('strong',null,'攻击与生命 +'+bonus+'%'));
    for(const row of rows){
      const {m,card,rank,desc,opener}=row,n=s.practice[m.id]||0;
      text(desc,skillUnlocked(s,m.from)?(s.pilot.fixed[m.from]?'指定收招':'自动应变'):'Lv.'+opener.unlockHeroLevel+' 解锁');
      card.classList.toggle('unseen',!n);
      card.classList.toggle('fixed',s.pilot.fixed[m.from]===m.id);
      card.setAttribute('aria-pressed',id===m.id);
      const tier=spiritTier(n);
      card.dataset.spirit=tier;
      text(rank,n?tier?spiritNames[tier]+' · '+num(n):rating(n)+'  '+num(n)+' 次':'未收录');
    }
    const m=byId[id],count=s.practice[id]||0,level=stars(count);
    const copy=el('div'),tier=spiritTier(count);
    const soul=tier?spiritNames[tier]+' · 每 '+(6-tier)+' 次效果翻倍'+(tier<3?' · '+spiritSteps[tier]+' 次进化':' · 已满阶')
      :num(count)+' / 100 次 · 满星效果 +50%，百次唤醒战魂';
    copy.append(el('b',null,HERO_SKILL_MAP[m.from].name+' → '+m.name),
      el('p',null,m.desc),el('small',null,level===3?soul:num(count)+' / '+thresholds[level]+' 次 · '+['首次施展即收录','升至二星，效果提高 20%','升至三星，效果提高 50%'][level]));
    fixed.textContent=s.pilot.fixed[m.from]===id?'恢复应变':'指定收招';
    fixed.setAttribute('aria-pressed',s.pilot.fixed[m.from]===id);
    detail.replaceChildren(icon(id),copy,fixed);
  }
  panel.append(summary,grid,detail,el('p','pilot-note','每颗星、每件装备藏品各加 1% 攻击与生命，每修习 30 次另加 8%。轮回保留。9 星展开光翼，18 星进化，27 星获得光冠。每招修习 100 次唤醒战魂。离线托管每 30 秒修习一次。'));
  panel.refresh=refresh;
  refresh();
  return panel;
}

function report(pilot){
  const panel=el('div','journey');
  const summary=el('div','journey-summary'),grid=el('div','journey-grid'),log=el('div','journey-log');
  panel.append(summary,grid,el('h4',null,'最近的远征记录'),log);
  let signature='';
  panel.refresh=()=>{
    const {start,now,history,seconds}=pilot.report();
    const key=[Math.floor(seconds),now.used,now.kills,history[0]?.detail].join('/');
    if(signature===key)return;
    signature=key;
    summary.textContent='本次出征 '+Math.floor(seconds/60)+' 分 '+Math.floor(seconds%60)+' 秒　·　含归来时结算的离线收益';
    grid.replaceChildren();
    for(const [kind,name] of Object.entries({floor:'最远层数',level:'勇者等级',archive:'万物图鉴',dps:'普攻预估秒伤',hp:'生命上限',collection:'装备藏品',known:'连招收录',used:'累计修习',bonus:'连招与装备加成'})){
      const n=el('div'),suffix=kind==='bonus'?'%':'';
      n.append(el('small',null,name),el('span',null,num(start[kind])+suffix+' → '),el('b',null,num(now[kind])+suffix));
      grid.append(n);
    }
    const delta=el('div','journey-gains','击杀 '+num(now.kills-start.kills)+'　 首领 '+num(now.boss-start.boss)+'　 金币 +'+num(now.gold-start.gold));
    grid.append(delta);
    log.replaceChildren();
    for(const row of history){
      const line=el('div');
      line.append(el('small',null,row.floor+' 层'),el('b',null,row.label),el('span',null,row.detail));
      log.append(line);
    }
    if(!history.length)log.append(el('p','pilot-note','托管决策、招式升星和新藏品会记录在这里。'));
  };
  panel.refresh();
  return panel;
}

export function mountPilot(stage,dock,{state:s,pilot},openModal){
  const tabs=['托管策略','连招图鉴','远征战报'];
  function save(){
    saveGame(s);sfx.click();
    syncGuard();
  }
  function syncGuard(){
    stage.classList.toggle('on-watch',s.pilot.enabled&&s.pilot.counter);
  }
  function show(tab){
    const wrap=el('div','pilot-book'),nav=el('div','pilot-nav');
    const pages=[()=>controls(s,save),()=>collection(s,save,pilot.report().lastMove?.id),()=>report(pilot)];
    function display(index){
      const content=pages[index]();
      for(const [i,b] of [...nav.children].entries())b.setAttribute('aria-pressed',index===i);
      wrap.replaceChildren(nav,content);
      wrap.refresh=()=>content.refresh?.();
    }
    tabs.forEach((label,i)=>nav.append(button('',()=>display(i),label)));
    display(tab);
    openModal('远征指挥',wrap);
  }
  const rail=el('div','pilot-rail');
  const cards=tabs.map((title,i)=>{
    const b=button('pilot-tab',()=>show(i));
    b.title=title;
    b.dataset.pilot=String(i);
    const heading=el('b'),sub=el('small'),group=el('span');
    group.append(heading,sub);
    b.append(group);
    rail.append(b);
    return {b,heading,sub};
  });
  const glow=el('i','watch-light');
  cards[0].b.prepend(glow);
  const token=el('div','move-token');
  cards[1].b.prepend(token);
  const bar=el('i','rank-fill');
  cards[2].b.append(bar);
  stage.querySelector('.pilot-rail')?.remove();
  dock.after(rail);
  const badge=el('div','mastery-badge');
  badge.setAttribute('role','status');
  stage.querySelector('.stage-frame').append(badge);
  let lastId,lastBadge,linked;
  function renderBadge(move,seconds){
    if(!move||seconds-move.at>2.35){
      if(lastBadge){badge.replaceChildren();lastBadge=null}
      return;
    }
    if(lastBadge===move)return;
    lastBadge=move;
    const {id,name,raised,level,rank,total,known,bonus}=move;
    const panel=el('div','mastery-toast'),copy=el('div');
    panel.style.setProperty('--tone',byId[id].color);
    const title=move.ascended?name+' · '+spiritNames[move.ascended]:raised?name+' '+'★'.repeat(level):'战意升至 '+rank+' 阶';
    const evolution=raised&&({9:'光翼觉醒',18:'光翼进化',27:'光冠加冕'})[total];
    const label=move.ascended?'战魂进化':evolution||(raised?(level===1?'收录 '+known+'/9':'连招升星'):'修习 '+move.used+' 次');
    copy.append(el('b',null,title),el('small',null,label+' · 攻击与生命 +'+bonus+'%'));
    panel.append(icon(id),copy);
    badge.replaceChildren(panel);
  }
  return {update(next){
    syncGuard();
    const {now,lastMove,seconds,milestone}=pilot.report();
    renderBadge(milestone,seconds);
    const channel=next?.from||(lastMove&&seconds-lastMove.at<.8?lastMove.from:null);
    if(channel!==linked){
      linked=channel;
      for(const slot of dock.querySelectorAll('.skill-slot'))slot.classList.toggle('linking',slot.dataset.skill===linked);
    }
    const p=s.pilot;
    text(cards[0].heading,p.enabled?'全程托管':'托管暂停');
    text(cards[0].sub,styles[p.style]+' · 策略 ›');
    glow.classList.toggle('lit',p.enabled);
    const current=next||lastMove, id=current?.id||'sunder';
    if(lastId!==id){
      lastId=id;
      token.replaceChildren(icon(id));
    }
    token.classList.toggle('unseen',!s.practice[id]);
    const recent=lastMove&&seconds-lastMove.at<2.6;
    text(cards[1].heading,(next?'将接 ':recent&&lastMove.raised?(lastMove.level===1?'收录 ':'升星 '):'')+(current?byId[id].name:'连招图鉴'));
    text(cards[1].sub,(current?rating(s.practice[id]):'')+' '+(current&&(next||recent)?current.resonant?'战魂共鸣':current.reason:'图鉴 '+now.known+'/9')+' ›');
    cards[1].b.classList.toggle('gained',!!(recent&&lastMove.raised));
    text(cards[2].heading,'战意 '+now.rank+' 阶');
    text(cards[2].sub,'+'+now.bonus+'% · 战报 ›');
    bar.style.transform='scaleX('+(now.used%30)/30+')';
  }};
}
