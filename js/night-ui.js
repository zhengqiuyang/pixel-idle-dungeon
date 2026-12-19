import {saveGame,computeDerived} from './state.js';
import {sfx} from './audio.js';
import {guardState,view,spellState} from './combat.js';
import {chapters} from './chapters.js';
import {art} from './eternal-ui.js';
import {stage,plans,census,volume,patrons,names} from './eternity.js';
import {swords,gates,tier,mastery,swordSkin,aspects,bonds,bondLevel,linked,missing,ingredients,
  realm,laws,boons,blessingText,cycle,goal} from './night.js';
import {spells,perks,deck,allies,formation,slots,unitIds,lesson,grade,level} from './scrolls.js';
import {paint as sprite} from './legion-art.js';
import {tile} from './night-art.js';
import {rifts,capitals,capLevel} from './empire.js';
import {openEmpire} from './empire-ui.js';
import {portrait} from './party-art.js';

import {picture,realmPages} from './realm-ui.js';
import {current,lands,status as worldStatus,reactions,worldOf} from './atlas.js';
import {presets,affinity,synergy,lineup,captain,cooldown,awakened,weapon,evo} from './scrolls.js';
const tabs=['深渊','万法之书','群星酒馆','共鸣','神兵','殿堂','战报','万界远征','远征队'];
const fmt=n=>n.toLocaleString('zh-CN');
const el=(tag,cls='',t='')=>{const d=document.createElement(tag);d.className=cls;d.textContent=t;return d};
const line=(...parts)=>{const d=el('div','n-row');d.append(...parts);return d};
const head=t=>el('h3','',t),text=t=>el('p','',t),note=t=>el('small','',t);
function button(t,click,on=false){
  const d=el('button','',t);
  d.type='button';d.onclick=click;d.setAttribute('aria-pressed',String(on));return d;
}
function icon(i,sheet='legacy',n=4){
  const d=el('span','n-ico');
  d.style.backgroundImage='url('+new URL('../assets/eternal/'+sheet+'.webp',import.meta.url).href+')';
  d.style.backgroundSize=n*100+'% '+n*100+'%';
  d.style.backgroundPosition=i%n*100/(n-1)+'% '+Math.floor(i/n)*100/(n-1)+'%';
  return d;
}
const glyph=i=>i>=33?picture('runes',spells[i].icon):icon(spells[i].icon,'spells',6);
let message='',expiry=0;
export function announce(value){message=value;expiry=performance.now()+2700}
export function mountNight(field,{state:s},modal,cityPane){
  const frame=field.querySelector('.stage-frame');
  const hud=el('div','n-hud'),left=el('div'),right=el('div'),enemy=el('b'),progress=el('i'),fill=el('i'),warn=el('small');
  const zone=el('b'),life=el('small'),status=el('div','n-status');
  progress.append(fill);right.append(enemy,progress,warn);left.append(zone,life);hud.append(left,right);
  frame.append(hud,status);
  const nav=el('nav','n-dock');
  for(const i of [7,1,2,8]){
    const b=button(tabs[i],()=>open(i));b.dataset.night=i;
    b.prepend(icon([13,14,8,9,5,15,15,13,12][i]));nav.append(b);
  }
  const empire=button('万界轮回',()=>openEmpire(s,modal,open,document.body.dataset.scene==='city'?2:0));
  empire.classList.add('ep-entry');nav.prepend(empire);
  const panel=button('管理',()=>{s.echo.focus=false;refresh();saveGame(s)});
  const home=button('回城',()=>document.querySelector('.map-open.home')?.click());
  const report=button('深渊',()=>open(0));report.dataset.night=0;
  nav.append(report,home,panel);field.append(nav);
  const tablet=el('aside','n-portrait');
  const deckRow=el('div','n-live');
  const live=slots.map((t,i)=>{
    const d=button('',()=>open(1)),name=el('b'),cd=note('');
    d.append(icon(14),name,cd);deckRow.append(d);return {d,name,cd};
  });
  const targetCard=button('',()=>open(4)),next=el('b'),detail=note(''),progressBar=el('i');
  targetCard.append(icon(0),next,detail,progressBar);
  const book=button('万物图鉴　›',()=>field.querySelector('[data-et="book"]').click());
  const party=button('万灵共鸣　›',()=>open(3));
  tablet.append(head('自动战技'),deckRow,head('神兵修行'),targetCard,line(book,party));
  field.append(tablet);
  function refresh(){
    const a=s.echo,e=s.eternal;
    document.body.classList.toggle('focused',a.focus);
    if(!a.focus)return;
    const g=guardState(),w=realm(s.floor);
    const put=(d,t)=>{if(d.textContent!==t)d.textContent=t};
    const land=g.land??current(s);
    const r=rifts[g.rift];
    put(zone,(r?.name||lands[land][0])+' · '+s.floor+' 层');
    put(life,chapters[w.z].name+'　生命 '+Math.ceil(s.hero.hpNow*100/s.hero.maxHp)+'%');
    right.hidden=!view.monster.visible;
    const pct=Math.max(0,Math.min(100,100*view.monsterHp/Math.max(1,view.monsterMaxHp)));
    fill.style.width=pct+'%';
    put(enemy,(g.lord?r.boss:g.secret?lands[land][1]:g.boss?(chapters.find(c=>c.id===g.enemy)?.boss||'首领'):g.thief?'宝藏哥布林':g.elite?'精英':'敌群')+'　'+
      (g.boss?(view.bossTimeLeft?Math.ceil(view.bossTimeLeft)+'s':'登场'):(g.ranks.length+1)+' 体'));
    put(warn,g.exposed?g.move+' · 蓄力':g.freeze?'冰封中':g.lord?'融合领主':g.war?'军团会战':g.secret?'界主':g.twin!=null?'双生首领':'');
    if(tablet.offsetWidth){
      spellState().forEach(({id,cd},i)=>{
        const item=live[i];
        if(item.id!==id){
          item.id=id;
          item.d.firstChild.replaceWith(id<0?icon(14):glyph(id));
          put(item.name,id<0?slots[i]:spells[id].name);
        }
        put(item.cd,id<0?'待习得':cd?cd+' 秒':'就绪');
      });
      const k=tier(a),req=gates[k+1]||40*(mastery(a)+1)**2;
      if(targetCard.dataset.id!==String(k)){targetCard.dataset.id=k;targetCard.firstChild.replaceWith(icon(k))}
      put(next,swords[k]+' · 精通 '+mastery(a));
      put(detail,'距'+(swords[k+1]||'下阶精通')+'还需 '+fmt(req-a.essence)+' 剑魂');
      progressBar.style.width=Math.min(100,a.essence/req*100)+'%';
    }
    const target=goal(s);
    const route=s.stayFloor?'停留本层':!s.pilot.enabled?'托管暂停':a.train?'回撤整备 · 剩 '+a.train+' 层':target?'寻找'+target.name:
      e.mode==='study'&&s.tome.teach>=0?'寻卷 · '+spells[s.tome.teach].name:plans[e.mode];
    const progress=r?s.empire.zones[g.rift].p:0;
    const task=g.lord?'掠夺 · '+r.spell:progress>=6?'下位首领 · '+r?.boss:r?.verb+' '+progress+'/6';
    put(status,performance.now()<expiry?message:r?(g.war?'军团集结':capitals[capLevel(s.empire)])+'　·　'+task:(s.atlas.pursue>=12&&s.pilot.enabled?'招募 · '+allies[s.atlas.pursue][1]:route)+'　·　'+(g.secret?'界主讨伐 · '+lands[land][1]:worldStatus(land,s.atlas.zones[land])));
  }
  function open(first,army=0){
    const a=s.echo,b=s.tome,e=s.eternal;
    const root=el('section','eternal n-hub'),menu=el('nav','n-menu'),body=el('div','n-page');
    let tab=first,chosen=deck(s).find(i=>i>=0)??0,kind=0,friend=Math.max(0,unitIds.indexOf(s.party.active[0])),room=0,signature;
    let replay=null;
    function commit(){
      computeDerived(s);saveGame(s);sfx.click();paint();refresh();
    }
    function setMode(mode){
      e.mode=mode;delete e.goal;delete e.returning;
      if(mode!=='study')b.teach=-1;
      s.pilot.enabled=true;s.stayFloor=false;a.train=0;
      commit();
    }
    function go(i){tab=i;replay=null;paint();root.closest('.modal-box')?.scrollTo(0,0)}
    const worlds=realmPages({s,army,body,button,el,line,head,note,text,commit,go,portrait,paint});
    [7,1,2,8,0,3,4,5,6].forEach(i=>{const d=button(tabs[i],()=>go(i));d.dataset.hub=i;menu.append(d)});
    root.append(menu,body);
    function focus(title,sub,img){
      const div=el('div','n-intro'),copy=el('div');
      copy.append(head(title),text(sub));div.append(img,copy);body.append(div);return div;
    }
    function abyss(){
      const {w,z,law,twin,name}=realm(s.floor);
      const rule=law<0?'通关第 35 层，开启变化的世界法则。':laws[law][0]+'法则 · '+laws[law][1]+(twin>=0?'。双生相位 · '+patrons[twin]:'');
      focus('第 '+(w+1)+' 重　'+name+'界',rule,icon(13));
      const path=el('div','n-path');
      chapters.forEach((c,i)=>{
        const f=w*35+(i+1)*5;
        const tile=el('div',i===z?'here':s.frontier>f?'won':'');
        const g=a.run===w&&a.gifts[i];
        tile.append(art('souls',i,Math.max(1,stage(e.souls[i]))),note(f+' 层'),el('b','',g?boons[g-1]:c.name.slice(0,2)));
        path.append(tile);
      });
      body.append(path,head('智能挂机 4.0　·　'+(s.pilot.enabled?plans[e.mode]:'暂停中')));
      const modes=line(button('智能调度 '+(s.atlas.auto?'开':'关'),()=>{s.atlas.auto=!s.atlas.auto;commit()},s.atlas.auto));
      for(const id of ['smart','push','forge','bond','book']){
        const d=button(plans[id],()=>setMode(id),id===e.mode&&s.pilot.enabled);
        d.dataset.strategy=id;modes.append(d);
      }
      body.append(modes,text(a.train?(a.reason?'生存不足':'输出不足')+'，退守修习 '+a.train+' 层后再战。':
        '神兵修行会回访首领。共鸣培养会根据所选组合寻找缺失收藏。每 35 层进入下一重，世界与敌人持续成长。'),
        head('本界赐福　·　优先偏好'));
      const choices=line();
      ['自适应',...boons].forEach((t,j)=>choices.append(button(t,()=>{a.route=j-1;commit()},a.route===j-1)));
      body.append(choices,note(a.route<0?'从第二重起，每章首胜自动获得一份赐福。本界可叠加，换界清空，永久成长保留。':blessingText[a.route]+'。后续首胜生效。'),
        head('永久界印　·　'+a.trials+' 枚'),
        line(...boons.map((t,i)=>note(t+' × '+a.seals[i]))),
        note('首次跨越第 35 层获得锋刃。此后每突破一个全新世界，保留本界最多的一种赐福作为永久界印，平票取最近一章。'));
    }
    function scrolls(){
      const equipped=deck(s);
      const bar=line();
      slots.forEach((slot,j)=>{
        const i=equipped[j],d=button(slot+' · '+(i>=0?spells[i].name:'待习得'),()=>{kind=j+1;chosen=i<0?j:i;paint()},i===chosen);
        if(i>=0)d.prepend(glyph(i));bar.append(d);
      });
      bar.classList.add('n-deck');
      body.append(bar);
      const elements=[...equipped.map(i=>spells[i]?.element),...lineup(s).map(i=>affinity[i])];
      const matches=reactions.filter(([pair])=>[...pair].every(e=>elements.includes(e)));
      body.append(note('元素联动　'+(matches.map(([p,n])=>p+' · '+n).join('　/　')||'搭配战技与伙伴，四秒内连续施放不同元素触发反应')));
      const filters=line();
      ['全部 '+b.pages.filter(Boolean).length+'/'+spells.length,...slots,'传授','异界','禁术','已得'].forEach((t,j)=>{
        filters.append(button(t,()=>{kind=j;chosen=j===4?21:j===5?57:j===6?105:j===7?Math.max(0,b.pages.findIndex(Boolean)):Math.max(0,j-1);paint()},j===kind));
      });
      body.append(filters);
      const grid=el('div','n-spells');
      for(const x of spells){
        const i=x.i;
        if(kind&&!(kind===7?b.pages[i]:kind===6?i>=105:kind===5?i>=57&&i<105:kind===4?i>=21&&i<57:x.slot===kind-1))continue;
        const item=button('',()=>{chosen=i;paint()},chosen===i);
        item.title=x.element+' · '+x.name;item.setAttribute('aria-label',x.name);item.dataset.spell=i;
        item.append(glyph(i),note(b.pages[i]?'★'+grade(b.pages[i]):'未得'));
        if(!b.pages[i])item.className='n-locked';
        if(i>=105)item.classList.add('n-arcane');
        if(equipped.includes(i))item.classList.add('n-equipped');
        grid.append(item);
      }
      const x=spells[chosen],own=b.pages[chosen],slot=x.slot,pin=b.pins[slot]===chosen;
      const info=el('div','n-info');
      info.append(glyph(chosen),head(x.name+' · '+x.element),text(slots[slot]+' · '+perks[x.kind]+'　'+cooldown(s,x).toFixed(1)+' 秒'),
        note(lesson(chosen)),text(own?'已获得 '+own+' 卷 · 下阶 '+2**grade(own)+' 卷 · 施放 '+b.casts[chosen]+' 次':
        chosen>=57?'追踪会自动切换世界':chosen>=21?'默契 '+b.favor[chosen-21]+' / 60':slot===2?'击败本章首领必得':'章内狩猎至多 18 次必出一卷，追踪优先获得'));
      if(chosen>=105)info.append(text('禁术 · 全体双倍伤害 · '+['召来六名骷髅并驱散护卫','冰封三秒','五道剑光追击','护盾与额外蓄能','时间凝固四秒','七秒崩解与额外重创'][chosen-105]));
      const combos=reactions.flatMap(([pair,name,desc],i)=>pair.includes(x.element)?[pair.replace(x.element,'')+' → '+name+' · '+desc+' ×'+s.atlas.mixes[i]]:[]);
      info.append(note(combos.join('　')));
      if(own>=4)info.append(button(evo(s,chosen)===1?'进化 · 强化 +45% ⇄':'进化 · 冷却 −30% ⇄',()=>{
        b.branch[chosen]=1-b.branch[chosen];commit();
      }));
      else if(own)info.append(note('收集 4 卷开启双分支进化'));
      if(own)info.append(button(pin?'解除固定 · 自动搭配':'固定到'+slots[slot]+'位',()=>{b.pins[slot]=pin?-1:chosen;commit()},pin));
      else if(chosen>=21&&chosen<57&&!s.party.unlocked[unitIds[chosen-21]])info.append(button('查看招募条件',()=>{friend=chosen-21;go(2)}));
      else info.append(button(b.teach===chosen?'取消追踪':'追踪获取',()=>{
        if(b.teach===chosen){setMode('smart');return}
        s.atlas.pursue=-1;b.teach=chosen;setMode('study');
      },b.teach===chosen));
      const split=el('div','n-split');split.append(grid,info);body.append(split,note('三类战技独立于原职业技能自动释放。重复卷轴自动升阶，调整从下组敌人起生效。'));
    }
    function team(){
      const lineup=line();
      for(let j=0;j<3;j++){
        const i=unitIds.indexOf(s.party.active[j]);
        const d=button(i>=0?(j?'':'队长 · ')+allies[i][1]:'空位',()=>{if(i>=0){friend=i;paint()}},i===friend);
        if(i>=0)d.prepend(portrait(i));lineup.append(d);
      }
      lineup.classList.add('n-deck');
      const rotate=button(b.rotate&&s.pilot.party&&s.pilot.enabled?'自动编队':'固定编队',()=>{
        b.rotate=!(b.rotate&&s.pilot.party&&s.pilot.enabled);
        if(b.rotate){s.pilot.enabled=s.pilot.party=true;formation(s)}
        commit();
      },b.rotate&&s.pilot.party&&s.pilot.enabled);
      body.append(lineup,line(rotate,button('初始伙伴签约',()=>cityPane('party')),note('出战每次 +3 默契，替补 +1。达到 60 传授战技。')));
      const teams=line(),members=s.party.active.map(id=>unitIds.indexOf(id)),current=synergy(members);
      presets.forEach(([title,ids],j)=>{
        const d=button(title,()=>{
          const lacks=ids.find(i=>!s.party.unlocked[unitIds[i]]);
          if(lacks!=null){friend=lacks;paint();return}
          s.party.active=ids.map(i=>unitIds[i]);b.rotate=false;friend=ids[0];commit();
        },current===j);
        d.title=ids.map(i=>allies[i][1]).join(' / ')+' · '+presets[j][3];teams.append(d);
      });
      body.append(teams,note(current>=0?presets[current][3]:'点选阵容可一键出战，缺少成员时显示招募条件。首位任队长，出战导师的传授战技伤害 +35%。'));
      const cards=el('div','n-team');
      allies.forEach(([id,name,,floor],i)=>{
        const d=button('',()=>{friend=i;paint()},friend===i);d.dataset.friend=i;
        const tag=s.party.active.includes(id)?'出战':s.party.unlocked[id]?'替补':i>=12?lands[worldOf(21+i)][0]:floor?floor+' 层':'酒馆';
        d.append(portrait(i),el('b','',name),note(tag));
        if(!s.party.unlocked[id])d.className='n-locked';
        cards.append(d);
      });
      const [id,name,job,floor,,trait]=allies[friend],active=s.party.active.includes(id);
      const desc=el('div','n-info');
      const x=spells[friend+21];
      desc.append(portrait(friend),head(job+' · '+name),text(affinity[friend]+'系 · '+trait+' · '+perks[trait]),note('队长 · '+captain(friend)),
        button('传授 '+x.name+' · 默契 '+b.favor[friend],()=>{chosen=21+friend;kind=4;go(1)}));
      for(const [title,ids,,buff] of presets)if(ids.includes(friend))desc.append(note(title+' · '+ids.map(i=>allies[i][1]).join(' / ')+' · '+buff));
      if(!s.party.unlocked[id]&&friend>=12){
        const z=worldOf(friend+21),tracking=s.atlas.pursue===friend;
        desc.append(text(lands[z][0]+' · '+(friend%2?'击败'+lands[z][1]:'消灭 8 名敌人')),
          button(tracking?'取消追踪':'追踪招募',()=>{s.atlas.pursue=tracking?-1:friend;setMode('smart')},tracking));
      }
      else if(!s.party.unlocked[id])desc.append(text(floor?'通关第 '+floor+' 层后自动加入。':'前往酒馆签约。'));
      else{
        desc.append(text('默契等级 '+level(s,friend)),note((weapon(s,friend)?'专武 +20%':'180 解锁专武')+' · '+(awakened(s,friend)?'觉醒 +35%':'600 伙伴觉醒')));
        if(active&&s.party.active[0]!==id)desc.append(button('任命队长',()=>{
          s.party.active=[id,...s.party.active.filter(v=>v!==id)];b.rotate=false;commit();
        }));
        const assign=pos=>{
          b.rotate=false;
          if(active)s.party.active=s.party.active.filter(v=>v!==id);
          else s.party.active.splice(pos,1,id);
          commit();
        };
        if(active||s.party.active.length<3)desc.append(button(active?'转为替补':'安排出战',()=>assign(s.party.active.length)));
        else for(const [j,who] of s.party.active.entries())desc.append(button('替换'+allies[unitIds.indexOf(who)][1],()=>assign(j)));
      }
      const split=el('div','n-split');split.append(cards,desc);body.append(split);
    }
    function links(){
      const target=goal(s);
      const selected=linked(s);
      focus('万灵共鸣　·　'+(selected<0?'等待契约':bonds[selected][0]),target?'自动追寻 '+target.name:'收录组合即可激活，无需占用出战位置。',icon(selected<0?8:selected+8));
      const list=el('div','n-links');
      bonds.forEach(([name,,,,desc],i)=>{
        const need=missing(e,i),item=el('div'),info=el('div');
        info.append(el('b','',name+'　'+(need?'缺 '+need.name:'Lv.'+bondLevel(a,i)+' · '+a.calls[i]+' 次')),note(ingredients(i)),text(desc));
        item.append(icon(8+i),info,button(a.chosen===i?'恢复自动':need?'追踪':'专修',()=>{
          const reset=a.chosen===i;a.chosen=reset?-1:i;setMode(reset?'smart':'bond');
        },a.chosen===i));
        list.append(item);
      });
      body.append(list);
    }
    function forge(){
      const k=tier(a),id=swordSkin(a);
      const stage=el('div','n-display'),d=el('div');
      d.append(note('传 世 神 兵　 /　精 通 '+mastery(a)),head(swords[k]),text('剑魂 '+fmt(a.essence)+(k<5?' / '+fmt(gates[k+1]):' · 精通无上限')),
        text('剑灵出击 '+fmt(a.strikes)+' 次　·　幻形 '+swords[id]));
      stage.append(icon(id),d);body.append(stage);
      const row=el('div','n-blades');
      swords.forEach((t,i)=>{
        const d=button('',()=>{a.style=i===a.style?-1:i;commit()},i===id);
        d.disabled=i>k;d.append(icon(i),note(i>k?fmt(gates[i]):t));row.append(d);
      });
      body.append(row,note('击杀、重复宝物和自动分解都能积攒剑魂。点击已解锁形态可固定外观，再点一次随境界进化。'));
      body.append(line(...aspects.map((t,i)=>button(t,()=>{a.aspect=i;commit()},i===a.aspect)),button('神兵修行',()=>setMode('forge'),e.mode==='forge')),
        text('毁灭提高攻击，守护提高生命并在剑灵出击时生成护盾。剑魂与外观跨轮回保留。'));
    }
    function hall(){
      const c=census(e),gallery=el('div','n-gallery');
      const entries=[
        ['万兽庭院','pets',e.pets,50],['诸王殿','souls',e.souls,8],['神兵厅','blade',gates.map(n=>a.essence>=n),6],
        ['英灵堂','team',unitIds.map(k=>s.party.unlocked[k]),allies.length],['藏书阁','scroll',b.pages,spells.length]];
      const [,which,all,total]=entries[room];
      const ids=all.flatMap((v,i)=>v?[i]:[]);
      const lights=Math.floor(c.total*7/volume);
      gallery.style.setProperty('--lights',.52+.068*lights);
      gallery.append(el('strong','',entries[room][0]),note('馆藏 '+ids.length+' / '+total+'　·　星灯 '+lights+' / 7'));
      const row=el('div','n-trophies');
      function exhibit(i){
        const canvas=el('canvas','n-exhibit');
        canvas.width=canvas.height=300;
        const boss=which==='souls';
        const file=boss?(i<4?'kings':'kings2'):(i<25?'familiars':'familiars2');
        const id=boss?i%4*4+Math.max(0,stage(all[i])-1):i%25;
        const ctx=canvas.getContext('2d');
        let attempts=0;
        function render(){
          if(!sprite(ctx,file,id,150,150,296,296)&&++attempts<60){
            setTimeout(()=>{if(canvas.isConnected)render()},200);
          }
        }
        render();
        return canvas;
      }
      ids.slice(-5).forEach(i=>{
        const item=which==='team'?portrait(i):which==='blade'?icon(i):which==='scroll'?glyph(i):exhibit(i);
        row.append(item);
      });
      gallery.append(row);
      const nav=line(...entries.map(([name],i)=>button(name,()=>{room=i;paint()},room===i)));
      body.append(gallery,nav);
      const shelf=el('div','n-shelf');
      for(const i of ids){
        const t=which==='team'?allies[i][1]:which==='blade'?swords[i]:which==='scroll'?spells[i].name:which==='pets'?names[i]:patrons[i];
        const d=button(t,()=>{
          if(which==='team'){friend=i;go(2)}
          else if(which==='scroll'){chosen=i;kind=0;go(1)}
          else if(which==='blade')go(4);
          else{
            field.querySelector('[data-et="realm"]').click();
            document.querySelector('[data-section="'+(which==='pets'?1:2)+'"]')?.click();
            document.querySelector('[data-entry="'+i+'"]')?.click();
          }
        });
        shelf.append(d);
      }
      if(!ids.length)shelf.append(note('首次收录后自动陈列于此。'));
      body.append(shelf);
    }
    function report(){
      const m=a.memory,c=census(e);
      focus('荣耀长廊　·　'+(cycle(a.peak)+1)+' 重世界','最高单击 '+fmt(a.power)+'　·　最高层 '+s.bestFloor+'　·　图鉴 '+c.total+'/'+volume,icon(15));
      if(m){
        const desc=m.away?'离线估算':'实战记录';
        const title='第 '+m.floor+' 层　'+patrons[realm(m.floor).z]+'　'+(m.seconds/1000).toFixed(2)+' 秒';
        body.append(head(title),text(desc+'　·　'+swords[m.sword]+(m.away?'':('　·　打断 '+m.breaks+' 次　·　最高一击 '+fmt(m.dmg)))));
        if(!m.away){
          const display=el('canvas','n-memory');
          display.width=820;display.height=240;
          const draw=()=>{
            const ctx=display.getContext('2d');
            ctx.clearRect(0,0,820,240);
            const f=Math.min(1,(performance.now()-replay)/1250);
            tile(ctx,m.link>=0?8+m.link:13,112,120,140);
            tile(ctx,m.sword,235+f*225,75+40*f,137,-f*.75);
            ctx.textAlign='right';ctx.fillStyle='#ffdd91';ctx.font='bold 39px Georgia';
            if(f>.55)ctx.fillText(fmt(m.dmg),760,134);
            if(f<1&&display.isConnected&&replay)requestAnimationFrame(draw);
          };
          body.append(button('关键一击示意　›',()=>{body.append(display);replay=performance.now();draw()}));
        }
      }else body.append(text('首次征服首领后，记录最高层的战斗。'));
      body.append(head('七王讨伐录'),line(...a.wins.map((v,i)=>note(patrons[i]+' × '+v))));
      if(a.recordAt)body.append(text('在线最高首领层 '+a.recordAt+'　·　同层最佳 '+(a.record/1000).toFixed(2)+' 秒'));
    }
    function stamp(){return [s.floor,tab,current(s),s.atlas.zones.map(z=>z.wins).join(),s.atlas.squads.map(q=>q.world).join(),unitIds.filter(id=>s.party.unlocked[id]).length,b.pages.filter(Boolean).length,s.party.active.join(),s.echo.train,tier(a),e.mode,e.souls.filter(Boolean).length].join('|')}
    function paint(){
      signature=stamp();
      Array.from(menu.children).forEach((v,i)=>v.setAttribute('aria-pressed',String(+v.dataset.hub===tab)));
      const prior=body.querySelector('.n-spells,.n-team');
      const y=prior?.scrollTop||0;
      body.replaceChildren();[abyss,scrolls,team,links,forge,hall,report,worlds.map,worlds.fleet][tab]();
      const list=body.querySelector('.n-spells,.n-team');
      if(list){
        list.scrollTop=y;
        const chosen=list.querySelector('[aria-pressed=true]');
        if(chosen&&(chosen.offsetTop<y||chosen.offsetTop+chosen.offsetHeight>y+list.clientHeight))list.scrollTop=chosen.offsetTop-list.clientHeight*.4;
      }
    }
    root.refresh=()=>{if(tab>=7)worlds.refresh();if(tab!==6&&signature!==stamp()&&!root.querySelector('select:focus')&&!root.querySelector('button:focus-visible'))paint()};
    modal('万界远征',root);paint();
  }
  refresh.open=open;refresh();return refresh;
}
