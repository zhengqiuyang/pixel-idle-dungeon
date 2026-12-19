import { saveGame } from './state.js';
import { chapters } from './chapters.js';
import { sfx } from './audio.js';
import { realms,gates,changes,plans,miracles,patrons,contracts,stages,jobs,families,counts,tabs,
  glory,rank,stage,petRank,heroSteps,goalThreshold,unlocked,sizes,volume,census,power,squad,region,
  label,track,unitSkill } from './eternity.js';

function el(tag,cls,content){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(content!=null)node.textContent=content;
  return node;
}
function btn(name,fn,cls=''){
  const b=el('button',cls,name);
  b.type='button';b.onclick=fn;
  return b;
}
const fmt=n=>n.toLocaleString('zh-CN');
const show=(node,value)=>{if(node.textContent!==value)node.textContent=value};
const toggle=(button,on)=>button.setAttribute('aria-pressed',String(on));
const chNames='守墓人 夜鸦使 亡者之王 森语者 古林之灵 逐风者 月桂守望 苍翠行者 树海领主 苍鹿王 炉心使 炎铠统领 熔岩猎人 狱火魔女 铸魂者 霜刃 寒星贤者 冰原斥候 雪境游侠 北境王 玫瑰夫人 血月公爵 断罪者 黑蔷薇 夜宴领主 曙光使者 破晓骑士 天穹统领 圣翼 天命之子 星轨术士 虚空之手 灵界旅人 末日先知 群星之主'.split(' ');
const honors='初访者 寻迹人 巡林客 游侠 精英 猎手 破晓者 镇守使 征服者 裁决者 守护神 不朽者 统御者 永恒之主'.split(' ');
const wings=['圣羽','魔翼','冰翎','夜羽'],weapons=['长剑','战斧','魔典','双刃'];
const companionEffects=['残血追击','恢复生命','燃烧全场','冻结敌军','汲取生命','积攒觉醒','首领增伤','清除护卫'];
function title(key,i){
  if(key==='title')return i>=98?['千王斩','永恒之主'][i-98]:families[Math.floor(i/14)]+honors[i%14];
  if(key==='wings')return realms[3+Math.floor(i/4)]+'·'+wings[i%4];
  if(key==='skin')return families[Math.floor(i/12)]+['','辉','极'][Math.floor(i%12/4)]+weapons[i%4];
  if(key==='champion')return chNames[i];
  return label(key,i);
}
export function art(key,i,tier=1){
  const a=el('span','et-art');
  let image='treasures',id=0,n=6,rows=6,angle=0;
  switch(key){
    case 'egg':id=19;break;
    case 'pets':case 'shiny':
      image=i<25?'familiars':'familiars2';id=i%25;n=rows=5;angle=key==='shiny'?124:0;break;
    case 'souls':image=i<4?'kings':'kings2';id=i%4*4+Math.max(0,tier-1);n=rows=4;break;
    case 'champion':image='champions';id=i;break;
    case 'wings':case 'skin':case 'realm':
      image='regalia';n=rows=4;id=i%4+({wings:0,skin:8,realm:12})[key];
      angle=Math.floor(i/4)*(key==='wings'?47:31);break;
    case 'wild':
      image='../eclipse/beasts';n=4;rows=2;
      id=chapters[region(key,i)].mobs[Math.floor(i%16/4)];angle=[0,52,127,212][i%4];break;
    case 'title':id=30+i%6;angle=Math.floor(i/6)*29;break;
    case 'odd':id=24+i%8;angle=region(key,i)*42;break;
    case 'relic':id=15+i%8;angle=region(key,i)*42;break;
    case 'artifact':id=i%15===14?[8,14,18,21,6,16,13][region(key,i)]:i%15;angle=region(key,i)*42;break;
  }
  const y=Math.floor(id/n);
  a.style.backgroundImage='url('+new URL('../assets/eternal/'+image+'.webp',import.meta.url).href+')';
  a.style.backgroundSize=n*100+'% '+rows*100+'%';
  a.style.backgroundPosition=id%n*100/(n-1)+'% '+y*100/(rows-1)+'%';
  a.style.setProperty('--tint',angle+'deg');
  a.ariaHidden='true';
  return a;
}
function description(e,key,i){
  const z=region(key,i);
  const value=e[key]?.[i]||0;
  switch(key){
    case 'souls':{
      const spell=unitSkill(e,key,i),next=contracts[spell.tier];
      const home=i===7?'集齐七章首领后，每次击败首领增加一片。':'第 '+(i+1)*5+' 层首杀获得 10 片，再战每次 2 至 5 片。';
      return [next?value+' / '+next+' 碎片 · '+stages[spell.tier]:fmt(value)+' 碎片 · 已神临',
        spell.spell+' · '+companionEffects[i]+'。'+home];
    }
    case 'pets':case 'shiny':{
      const next=[1,3,10,30,100][petRank(e.pets[i])];
      return [chapters[z].name+' · '+companionEffects[z],
        key==='shiny'?'孵化时有机会变异。每孵化同种 25 次必出一次。异色将强化本体，自动随行。':
        '在本章发现灵卵，击杀孵化。已孵化 '+e.pets[i]+' 次'+(next?'，达到 '+next+' 次进阶。':'，已满阶。')];
    }
    case 'wild':return [chapters[z].name+' · 击败 '+fmt(value)+' 次','在这里猎杀对应的生灵。闪光、异色和远古形态会掉落更多金币。'];
    case 'title':return [i===98?'击败 1,000 名首领':i===99?'突破永恒':chapters[Math.floor(i/14)].name+' · 击败 '+fmt(goalThreshold(i))+' 名敌人','佩戴后在战场境界栏展示。'];
    case 'wings':return [realms[3+Math.floor(i/4)]+' 境界','解锁后可以跨职业幻化羽翼，卸下则跟随职业。'];
    case 'skin':return [chapters[Math.floor(i/12)].name,'在该章击败 '+fmt([10,200,2000][Math.floor(i%12/4)])+' 名敌人，幻化角色身边的浮游兵装。'];
    case 'champion':return [patrons[Math.floor(i/5)]+' · '+heroSteps[i%5]+' 碎片','首领魂契达到要求后英灵自动归队，常驻增加 3% 攻击和生命。'];
    case 'artifact':
      if(i%15===14)return [chapters[z].name+' · 传世神器',miracles[z][1]+'。首次获得后永久激活，可直接追踪。'];
      // Ordinary artifacts share the chapter pity counter with curios.
    default:return [chapters[z].name+' · 获得 '+fmt(value)+' 次',
      '每 80 次击杀保底一件宝物。追踪时只掉落同类，累计四次重复后下一件必得目标。'+(key==='artifact'?'首件永久增加 2% 攻击和生命。':'首件永久增加 1% 攻击和生命。')];
  }
}
const badgeName=(key,i,e)=>{
  if(key==='souls')return stages[stage(e.souls[i])-1]||'未契约';
  if(key==='pets')return '★'.repeat(petRank(e.pets[i]))||'未孵化';
  if(key==='shiny')return e.shiny[i]?'异色':'未孵化';
  return unlocked(e,key,i)?'已收录':'未收录';
};

function gallery(s,save,initial){
  const e=s.eternal,root=el('div','et-gallery'),nav=el('div','et-cats');
  const cards=el('div','et-grid'),inspect=el('div','et-inspect');
  let key=initial||'pets',i=0,last='',detailKey='';
  const picks=Object.keys(tabs);
  const buttons=picks.map(k=>{
    const b=btn(tabs[k],()=>{key=k;i=0;populate()});
    b.dataset.book=k;nav.append(b);return b;
  });
  function populate(){
    const n=key==='souls'?8:sizes[key];
    cards.replaceChildren();
    for(let j=0;j<n;j++){
      const card=btn(null,()=>{i=j;refresh(true)},'et-card');
      card.dataset.entry=j;
      card.append(art(key,j,stage(e.souls[j])),el('b','',title(key,j)),el('small'));
      cards.append(card);
    }
    cards.scrollTop=0;
    refresh(true);
    const selected=buttons[picks.indexOf(key)];
    nav.scrollLeft=Math.max(0,selected.offsetLeft-nav.offsetLeft-25);
  }
  function refresh(force=false){
    const sign=[key,i,e.kills,rank(e),e.mode,e.pet,e.chief,e.skin,e.wing,e.title,e.goal?.i].join('/');
    if(!force&&sign===last)return;
    last=sign;
    const c=census(e);
    buttons.forEach((b,j)=>{toggle(b,picks[j]===key);show(b,tabs[picks[j]]+' '+c[picks[j]]+'/'+sizes[picks[j]])});
    for(const [j,b] of [...cards.children].entries()){
      toggle(b,i===j);
      b.classList.toggle('veiled',!unlocked(e,key,j));
      const tag=badgeName(key,j,e);
      if(key==='souls'&&b.lastChild.textContent!==tag)b.firstChild.replaceWith(art(key,j,stage(e.souls[j])));
      show(b.lastChild,tag);
    }
    const detail=[key,i,e[key]?.[i],e.pet,e.chief,e.wing,e.skin,e.title,e.goal?.key,e.goal?.i,unlocked(e,key,i)].join('/');
    if(!force&&detail===detailKey)return;
    detailKey=detail;
    const [source,desc]=description(e,key,i);
    const info=el('div','et-details');
    info.append(el('strong','',title(key,i)),el('small','',source),el('p','',desc));
    const options=el('div','et-actions');
    const field={pets:'pet',shiny:'pet',souls:'chief',skin:'skin',wings:'wing',title:'title'}[key];
    if(field&&unlocked(e,key,i)){
      const on=e[field]===i,canFight=['pet','chief'].includes(field);
      options.append(btn(on?'恢复自动':canFight?'优先上阵':'佩戴',()=>{
        e[field]=on?-1:i;save();refresh(true);
      },'et-primary'));
    }
    if(counts[key]){
      const focused=e.goal?.i===i&&e.goal?.key===key;
      const current=e[key][i],target=key==='souls'?contracts[stage(current)]:
        key==='pets'?[1,3,10,30,100][petRank(current)]:current?null:1;
      if(target||focused)options.append(btn(focused?'取消追踪':'追踪获取',()=>{
        if(focused){delete e.goal;e.mode='smart'}
        else {s.tome.teach=-1;track(e,key,i,target);s.pilot.enabled=true;s.stayFloor=false}
        save();refresh(true);
      },'et-hunt'));
    }
    if(e.goal?.key===key&&e.goal.i===i)info.append(el('small','et-green','追踪中 · 清层后自动寻路'));
    if(key==='souls'){
      const strip=el('div','et-steps');
      contracts.forEach((n,k)=>{
        const cell=el('div',e.souls[i]>=n?'':'veiled');
        cell.append(art(key,i,k+1),el('small','',n+' 片'));
        strip.append(cell);
      });
      info.append(strip);
    }
    inspect.replaceChildren(art(key,i,key==='souls'?stage(e.souls[i]):1),info,options);
  }
  root.append(nav,cards,inspect);root.refresh=refresh;
  populate();return root;
}

function destiny(s,open){
  const e=s.eternal,root=el('div','et-ranks');
  const banner=el('div','et-banner');
  const path=el('div','et-path'),army=el('div','et-team');
  const note=el('p','et-help','在线或离线每秒获得 1 点历练，击杀 +2，首领额外 +15。每 10 件重复宝物再加 1% 攻击和生命。真神起，绝技追加 200% 攻击伤害。轮回保留。');
  const loadout=btn('管理军团',()=>open(1),'et-primary');
  const sub=el('div','et-sub');
  sub.append(el('b','','出战阵容'),el('span','','优先上阵指定成员，其余按成长自动补位'),loadout);
  root.append(banner,path,note,sub,army);
  let last='';
  root.refresh=()=>{
    const current=rank(e),points=glory(e),next=gates[current+1];
    const sign=[current,points].join('/');
    if(last===sign)return;
    last=sign;
    const copy=el('div','et-rank-copy');
    const bar=el('progress');
    bar.max=(next||points)-gates[current]||1;bar.value=next?points-gates[current]:bar.max;
    copy.append(el('strong','',realms[current]+' · '+changes[current]),bar,
      el('span','',next?'历练 '+fmt(points)+' / '+fmt(next)+'　下阶解锁 '+changes[current+1]:'已达永恒 · '+fmt(points)+' 历练'));
    const benefit=el('div','et-benefit');
    benefit.append(el('strong','','+'+power(e)+'%'),el('span','','攻击与生命'));
    banner.replaceChildren(art('realm',jobs.indexOf(s.job)),copy,benefit);
    const armyKey=squad(e,'pets').join('-')+'/'+squad(e,'souls').map(id=>id+':'+stage(e.souls[id])).join('-');
    if(path.dataset.rank===String(current)&&army.dataset.lineup===armyKey)return;
    path.dataset.rank=current;army.dataset.lineup=armyKey;
    path.replaceChildren();
    realms.forEach((name,i)=>{
      const seal=el('div',i>current?'veiled':i===current?'now':'');
      seal.append(art('realm',i),el('b','',name),el('small','',changes[i]));
      seal.title=fmt(gates[i])+' 历练';
      path.append(seal);
    });
    army.replaceChildren();
    for(const key of ['pets','souls']){
      const team=squad(e,key);
      for(let slot=0;slot<3;slot++){
        const i=team[slot],member=btn('',()=>open(key==='pets'?1:2),'et-member');
        if(i!=null){
          const skill=unitSkill(e,key,i);
          member.append(art(key==='pets'&&e.shiny[i]?'shiny':key,i,skill.tier),
            el('b','',title(key,i)),el('small','',key==='pets'?companionEffects[skill.z]:skill.spell));
        }else{
          const need=(key==='pets'?[0,2,5]:[0,3,6])[slot];
          member.append(el('strong','','＋'),el('b','',key==='pets'?'幻宠':'首领'),el('small','',current<need?realms[need]+'解锁':'等待召唤'));
        }
        army.append(member);
      }
    }
  };
  root.refresh();return root;
}

function objectives(s,save){
  const e=s.eternal,root=el('div','et-routes'),grid=el('div','et-plans');
  const note=el('div','et-status');
  const desc={
    smart:'优先前进，定期回访魂契最弱的首领再返回前线。',
    push:'尝试挑战已抵达的最高层。可按指定楼层自动轮回。',
    book:'前往已开放区域中缺少生灵、幻宠和神器最多的章节。',
    artifact:'优先探索神器空缺最多的章节。图鉴中可指定单件神器。',
    soul:'挑战碎片最少的已开放首领。可在首领图鉴指定对象。',
    gold:'反复清理前线附近的普通层，避开首领战。',
    bond:'追寻已指定共鸣的缺失材料，集齐后推层修习。',
    forge:'讨伐最近已通过的首领积攒剑魂，定期冲层。',
    study:'从战技库指定卷轴可自动前往产出地。'
  };
  const icons=[16,0,12,11,20,6,14,4,18];
  const buttons=Object.keys(plans).map((mode,i)=>{
    const b=btn('',()=>{
      e.mode=mode;delete e.goal;delete e.returning;
      if(mode!=='study')s.tome.teach=-1;
      s.pilot.enabled=true;s.stayFloor=false;save();refresh();
    });
    b.dataset.plan=mode;
    const copy=el('div');
    copy.append(el('b','',plans[mode]),el('span','',desc[mode]));
    b.append(art('artifact',icons[i]),copy);
    grid.append(b);
    return b;
  });
  const box=el('div','et-loop');
  const threshold=el('input');
  threshold.type='number';threshold.min=10;threshold.max=999;threshold.value=e.prestige||40;
  threshold.setAttribute('aria-label','轮回楼层');
  const auto=btn('',()=>{
    if(e.prestige)e.prestige=0;
    else{
      threshold.value=Math.min(999,Math.max(10,Math.floor(Number(threshold.value)||40)));
      e.prestige=Number(threshold.value);
    }
    save();refresh();
  });
  box.append(el('b','','达到'),threshold,el('span','','层'),auto);
  const muted=btn('',()=>{e.small=!e.small;save();refresh()});
  box.append(muted);
  function refresh(){
    buttons.forEach(b=>toggle(b,e.mode===b.dataset.plan));
    show(note,!s.pilot.enabled?'托管已暂停':s.stayFloor?'当前停层中':e.goal?'追踪 '+title(e.goal.key,e.goal.i)+' · '+e[e.goal.key][e.goal.i]+' / '+e.goal.target:
      plans[e.mode]+' · 第 '+s.floor+' 层　最远 '+s.frontier+' 层');
    show(auto,e.prestige?'关闭自动轮回':'开启自动轮回');
    threshold.disabled=!!e.prestige;
    show(muted,e.small?'恢复完整演出':'精简军团演出');toggle(muted,e.small);
  }
  root.append(note,grid,el('p','et-help','选择路线将启用托管、取消指定追踪和停层，清层后生效。离线按战力估算逐怪推进，初始上限 24 小时，帝国晋升最高 72 小时。'),
    box,el('p','et-help','自动轮回仅在在线、已托管的极限推层中执行。轮回会重置等级、金币、属性强化和本轮遗物，保留装备与永久成长，获得灵魂余烬。'));
  root.refresh=refresh;refresh();return root;
}

export function mountEternal(battlefield,{state:s,pilot},openModal){
  const rail=battlefield.querySelector('.pilot-rail');
  const frame=battlefield.querySelector('.stage-frame');
  function save(){saveGame(s);sfx.click()}
  function display(first){
    const root=el('div','eternal'),nav=el('nav','et-nav');
    let content;
    function open(n){
      for(const [j,b] of [...nav.children].entries())toggle(b,j===n);
      content=n===0?destiny(s,open):n===4?objectives(s,save):gallery(s,save,['','pets','souls','artifact'][n]);
      root.replaceChildren(nav,content);
      root.refresh=()=>content.refresh?.();
    }
    ['境界','幻宠','首领','图鉴','挂机'].forEach((name,i)=>{
      const button=btn(name,()=>open(i));
      button.dataset.section=i;nav.append(button);
    });
    open(first);openModal('永恒征途 · 万灵觉醒',root);
  }
  function entry(key,page,img){
    const b=btn('',()=>display(page),'pilot-tab et-open');
    const txt=el('span'),head=el('b'),sub=el('small'),icon=el('div','et-medal');
    icon.append(img);txt.append(head,sub);b.append(icon,txt);
    b.dataset.et=key;rail.append(b);
    return {head,sub,icon};
  }
  const level=entry('realm',0,art('realm',0));
  const archive=entry('book',3,art('artifact',12));
  const route=entry('auto',4,art('artifact',10));
  const zoom=btn('沉浸',()=>{
    if(!s.echo)return;
    s.echo.focus=true;save();
    document.body.classList.add('focused');window.scrollTo(0,0);
  },'map-open et-zoom');
  document.querySelector('.chapter-title').append(zoom);
  const notice=el('div','et-note');notice.setAttribute('role','status');frame.append(notice);
  let signature='',announcement;
  return ()=>{
    const e=s.eternal,r=rank(e),p=glory(e);
    const key=[e.kills,r,s.job,e.egg,e.title,s.pilot.enabled,s.stayFloor,e.mode,e.goal?.i,e.goal?.key].join('|');
    if(signature!==key){
      signature=key;
      const c=census(e);
      show(level.head,realms[r]+' · 境界');
      level.icon.replaceChildren(art('realm',jobs.indexOf(s.job)));
      show(archive.head,'万物图鉴');
      show(archive.sub,c.total+' / '+volume+' ›');
      const pet=squad(e,'pets')[0];
      if(pet!=null)archive.icon.replaceChildren(art('pets',pet));
      show(route.head,s.stayFloor?'停留本层':s.pilot.enabled?plans[e.mode]:'托管暂停');
      show(route.sub,e.goal?title(e.goal.key,e.goal.i):e.egg>=0?'灵卵 · 剩 '+e.hatch+' 击':'挂机目标 ›');
    }
    const compact=v=>v>=1e4?Math.floor(v/1000)/10+'万':String(v);
    show(level.sub,e.title>=0?title('title',e.title):r===9?'满阶 · 军团 ›':compact(p)+' / '+compact(gates[r+1]));
    const {recent,seconds}=pilot.report();
    if(!recent||seconds-recent.at>2.4){
      if(announcement){announcement=null;notice.replaceChildren()}
    }else if(announcement!==recent){
      announcement=recent;
      const item=el('div','et-popup');
      const text=el('div');
      const {key:k,i,name}=recent;
      const summary=k==='realm'?'境界突破':k==='egg'?'孵化中':k==='done'?'完成':k==='souls'?'魂契 · '+stages[stage(e.souls[i])-1]:recent.new?'新收录 · '+tabs[k]:'进化';
      text.append(el('small','',summary),el('b','',name));
      if(i!=null)item.append(art(k,i,k==='souls'?stage(e.souls[i]):1));
      item.append(text);notice.replaceChildren(item);
    }
  };
}

import {awayStories} from './empire-ui.js';
export function homecoming(summary){
  const {start,book,realm,floor,atk,firsts,bosses}=summary;
  const block=el('section','et-return');
  const headline=el('div','et-welcome');
  for(const [name,a,b] of [['最远层数',start.floor,floor],['攻击力',fmt(start.atk),fmt(atk)],['万物图鉴',start.book.total,book.total],['境界',realms[start.realm],realm]]){
    const d=el('div');
    d.append(el('small','',name),el('b','',a+' → '+b));headline.append(d);
  }
  const row=el('div','et-prizes');
  firsts.forEach(({key,i,name,count},n)=>{
    const card=el('div');
    card.style.animationDelay=n*.105+'s';
    card.append(art(key,i,key==='souls'?stage(count):1),el('small','',name));
    row.append(card);
  });
  if(summary.empire)block.append(awayStories(summary.empire));
  if(summary.night){
    const a=start.night,b=summary.night;
    block.append(el('p','et-help','剑魂 +'+(b.essence-a.essence)+'　·　神兵精通 '+a.level+' → '+b.level+
      '　·　界印 +'+(b.seals-a.seals)+'　·　新战技 '+(b.pages-a.pages)+'　·　新共鸣 '+(b.bonds-a.bonds)));
    block.append(el('p','et-help','界主讨伐 '+(b.crowns-a.crowns)+' 次　·　小队远征 '+(b.trips-a.trips)+' 次'));
    if(summary.record)block.append(el('b','','离线最高首领　'+summary.record.floor+' 层 · 估算用时 '+(summary.record.ms/1000).toFixed(1)+' 秒'));
  }
  block.append(headline,el('b','','讨伐首领 '+bosses+' 次　·　新增收藏 '+(book.total-start.book.total)),row);
  return block;
}
