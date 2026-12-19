import {saveGame,computeDerived} from './state.js';
import {rifts,activeRift,openRift,capitals,campaigns,capLevel,milestones,titles,hours,powers,inherited,synthesis,regnant,forge,strength,relicGrade,grades,strategies,orders,trained,rankOf,classes,cleanName} from './empire.js';
import {lands} from './atlas.js';
import {allies,crews,missions} from './scrolls.js';
import {drawAlly,pose,portrait} from './party-art.js';
import {source,artURL} from './resources.js';
import {cels} from '../assets/orbit/cels.js';
import {backdrop} from './realm-art.js';
import {still,pool,sparks,streak} from './vfx.js';
import {sfx} from './audio.js';

const dom=(tag,cls='',value='')=>{const d=document.createElement(tag);d.className=cls;d.textContent=value;return d};
const div=cls=>dom('div',cls);
const line=(...kids)=>{const d=div('ep-line');d.append(...kids);return d};
const note=t=>dom('span','ep-note',t);
const heading=t=>dom('h3','',t);
const fmt=n=>Math.floor(n).toLocaleString('zh-CN');
const flag=(el,on)=>el.setAttribute('aria-pressed',String(!!on));
function button(t,fn,on,cls=''){
 const d=dom('button',cls,t);d.type='button';d.onclick=fn;
 if(on!=null)flag(d,on);
 return d;
}
function select(title,pairs,current,change){
 const d=dom('select');d.setAttribute('aria-label',title);
 for(const [i,n] of pairs){const opt=dom('option','',n);opt.value=i;d.append(opt)}
 d.value=current;d.onchange=()=>change(Number(d.value));return d;
}
function scene(el,i,city=false){
 const key=city?'empire':'fusion'+Math.floor(i/4);
 el.style.backgroundImage='url("'+artURL('orbit/'+key)+'")';
 el.style.backgroundSize='201% 202%';el.style.backgroundPosition=(i%2?'100%':'0')+' '+(i%4>1?'100%':'0');
}
function trophy(i,key='lords'){
 const c=dom('canvas','ep-lord');c.width=384;c.height=384;
 const src=source('orbit/'+key),[l,t,w,h]=cels[key][i],scale=(key==='lords'?370:307)/Math.max(w,h);
 const paint=()=>c.getContext('2d').drawImage(src,l,t,w,h,(384-w*scale)/2,(key==='lords'?378:342)-h*scale,w*scale,h*scale);
 if(src.naturalWidth)paint();else src.addEventListener('load',paint,{once:true});
 return c;
}
function bar(f){
 const b=div('ep-bar'),v=dom('i');v.style.width=Math.min(100,100*f)+'%';b.append(v);return b;
}
function journal(log,base=0){
 const d=div('ep-log');
 if(!log.length)d.append(note('远征途中每积累 15 分钟会遇见一次奇遇，战果自动入库。'));
 for(const row of log.slice().reverse()){
   const mm=Math.max(0,Math.floor((row.time-Math.floor(base))/60));
   const time=[Math.floor(mm/60),mm%60].map(n=>String(n).padStart(2,'0')).join('∶');
   const item=line(dom('time','',time),dom('span','',row.msg));
   if(row.kind===4)item.classList.add('ep-gold');
   d.append(item);
 }
 return d;
}
export function awayStories(a){
 const block=div('ep-homecoming');
 scene(block,[0,0,1,1,2,2,3][a.level],true);
 block.append(heading(capitals[a.level]+'　·　远征归来'),line('奇遇 '+a.events+' 次','领主 '+a.falls+' 位','星砂 +'+fmt(a.sand)));
 if(a.city!==a.level)block.append(note(capitals[a.city]+' → '+capitals[a.level]));
 if(a.entries.length)block.append(journal(a.entries,a.from));
 return block;
}

// Draw a compact reconstruction from the saved lineup, not a video recording.
function tableau(node,i,team,paused=false){
 const c=dom('canvas','ep-battle');c.width=940;c.height=290;node.append(c);
 const ctx=c.getContext('2d'),bg=source('orbit/fusion'+Math.floor(i/4)),img=source('orbit/lords'),rect=cels.lords[i];
 const start=performance.now();
 function draw(now){
  if(!c.isConnected)return;
  const t=paused||still?.matches?0:(now-start)*.001;
  ctx.clearRect(0,0,940,290);
  if(bg.naturalWidth)backdrop(ctx,bg,i,0,-158,940,508);
  ctx.fillStyle='#09072060';ctx.fillRect(0,0,940,290);
  if(img.naturalWidth){
   const factor=202/Math.max(rect[2],rect[3]);
   ctx.drawImage(img,...rect,767-rect[2]*factor/2,244-rect[3]*factor+Math.sin(t*3)*4,rect[2]*factor,rect[3]*factor);
  }
  team.forEach((j,k)=>{
   const u=(t+1.9-.43*k)%2.7,x=89+k*141;
   pool(ctx,x,244,75,10,'#08081d',.92);
   drawAlly(ctx,j,x+Math.sin(Math.min(1,u/.64)*Math.PI)*42,242,143,pose(j,u));
   if(u>.18&&u<.53){
     const a=(u-.18)/.35;
     streak(ctx,x+(724-x)*a,178-54*Math.sin(a*Math.PI),-109,17,6,rifts[i].color,.96);
   }
   if(u>=.53)sparks(ctx,730,156,u-.53,rifts[i].color,17,1.4,k,true);
  });
  if((!paused&&!still?.matches)||((!img.naturalWidth||!bg.naturalWidth)&&now-start<5000))requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
}
export function openEmpire(s,modal,open,page=0){
 const e=s.empire,root=div('ep-root'),nav=div('ep-tabs'),body=div('ep-body');
 const labels=['融合世界','能力掠夺','帝国王城','军团会战','传世神器','挂机军令'];
 let selected=Math.max(0,activeRift(s)),squad=0,friend=crews(s)[0][0]??Math.max(0,allies.findIndex(([id])=>s.party.unlocked[id])),artifact=Math.max(0,regnant(e)),tick,last='';
 root.append(nav,body);
 function commit(){computeDerived(s);saveGame(s);sfx.click();paint()}
 function go(i){page=i;paint();root.closest('.modal-box').scrollTop=0}
 labels.forEach((name,k)=>{const d=button(name,()=>go(k));d.dataset.empire=k;nav.append(d)});
 function worlds(){
  const i=selected,r=rifts[i],z=e.zones[i],current=activeRift(s),ready=openRift(s,i);
  const banner=div('ep-banner'),info=div('ep-info');
  scene(banner,i);banner.style.setProperty('--hue',r.color);
  const msg=note(''),progress=bar(z.p/6),action=button(e.route===i?'解除锁定':'锁定远征',()=>{
   e.route=e.route===i?-2:i;s.pilot.enabled=true;commit()
  },e.route===i);
  action.disabled=!ready;action.dataset.rift=i;
  info.append(note(lands[r.a][0]+'　×　'+lands[r.b][0]),heading(r.name),dom('p','',r.desc),progress,msg);
  banner.append(trophy(i),info,dom('b','ep-tag',r.boss));
  const auto=button('自动轮回',()=>{e.route=-2;s.pilot.enabled=true;s.atlas.lock=-1;s.atlas.pursue=-1;
    if(s.eternal.mode==='study'){s.eternal.mode='smart';s.tome.teach=-1}commit()},e.route===-2&&s.atlas.lock<0&&s.pilot.enabled&&s.eternal.mode!=='study'&&s.atlas.pursue<12);
  const path=select('世界命运',[[0,'命运 · 自动补全'],[1,'守护 · '+r.light],[2,'征伐 · '+r.dark]],e.path[i],v=>{e.path[i]=v;commit()});
  const cards=div('ep-worlds');
  for(const w of rifts){
    const b=button('',()=>{selected=w.i;paint()},w.i===i);
    b.dataset.fusion=w.i;scene(b,w.i);
    b.append(dom('b','',w.name),note((current===w.i?'出征中　':'')+(openRift(s,w.i)?'征服 '+e.wins[w.i]+'　'+(e.sigils[w.i]&1?'◆':'◇')+(e.sigils[w.i]&2?'◆':'◇'):'第 '+(6+w.i*5)+' 层')));
    cards.append(b);
  }
  const base=button('返回原界',()=>{e.route=-1;commit()},e.route===-1);
  body.append(banner,line(action,auto,base,path),cards,
   note('第 6 层开启首个裂隙，每 5 层再开一个。征服两位原界界主也能提前开启对应世界。原界委托继续推进，下一组敌人走新路线。'),
   note('首次守护使生命 +4%，首次征伐使攻击 +2.5%。两种命运可以并存。锁定原界或寻卷时暂停自动轮回。'));
  tick=()=>{progress.firstChild.style.width=z.p/6*100+'%';msg.textContent=!ready?'尚未开启 · 到达第 '+(6+i*5)+' 层或征服两个原界':z.p===6?'下一位首领 · '+r.boss:r.verb+'　'+z.p+' / 6　·　掠夺 '+r.spell};
 }
 function spells(){
  const ids=inherited(e),mix=synthesis(ids),r=rifts[mix],banner=div('ep-banner'),info=div('ep-info');
  scene(banner,mix>=0?mix:selected);if(r)banner.append(trophy(mix));
  info.append(note(e.pinned.length?'手动组合':'自动继承'),heading(r?.spell||'万界权能'),
   dom('p','',ids.length?ids.map(i=>powers[i][0]).join('　×　'):'讨伐界主或融合领主，永久夺取其权能。'),
   note(r?'每次发动同时触发两项能力和融合伤害。':'至多选择两项。点击下方已解锁的配方，直接启用融合。'));
  banner.append(info);
  const grid=div('ep-grid');
  powers.forEach(([name,desc],i)=>{
    const b=button('',()=>{e.pinned=e.pinned.includes(i)?e.pinned.filter(k=>k!==i):[...e.pinned.slice(-1),i];commit()},ids.includes(i));
    b.dataset.power=i;b.disabled=!e.souls[i];
    b.append(dom('b','',name+'　'+(e.souls[i]?'×'+fmt(e.souls[i]):'◇')),note(desc),note(lands[i][0]));grid.append(b)
  });
  const formulas=div('ep-grid');
  for(const w of rifts){
    const b=button('',()=>{e.pinned=[w.a,w.b];commit()},mix===w.i);
    b.dataset.formula=w.i;b.disabled=!(e.souls[w.a]&&e.souls[w.b]);
    b.append(dom('b','',w.spell),note(powers[w.a][0]+' × '+powers[w.b][0]));formulas.append(b);
  }
  body.append(banner,line(heading('已掠夺 '+e.souls.filter(Boolean).length+' / 12'),button('恢复自动',()=>{e.pinned=[];commit()},!e.pinned.length),note('重复获得继续提高永久攻击')),grid,heading('融合谱系'),formulas)
 }

 function city(){
  const lv=capLevel(e),next=milestones[lv+1],banner=div('ep-banner ep-capital'),info=div('ep-info');
  scene(banner,[0,0,1,1,2,2,3][lv],true);
  const progress=bar(next?e.fame/next:1),name=note('');
  info.append(note(titles[lv]+'　/　帝国 '+(lv+1)+' 阶'),heading(capitals[lv]),progress,name,
    dom('p','','离线收益上限 '+hours(e)+' 小时　·　生命 +'+(lv*8.5)+'%'));
  banner.append(info);
  const stats=div('ep-grid'),sand=note('');
  for(const [label,n] of [['领主讨伐',e.falls],['命运印记',e.sigils.reduce((v,n)=>v+(n&1)+(n>>1),0)+' / 24'],['军团合围',e.sorties],['旅途奇遇',e.events]]){
    stats.append(line(note(label),dom('b','',n)));
  }
  const build=button('扩建王城　−100 星砂',()=>{if(e.bank<100||capLevel(e)>=6)return;e.bank-=100;e.fame+=50;commit()});
  body.append(banner,stats);
  if(next)body.append(line(build,note('声望 +50，攻克据点和征服世界也能自动晋升。'),sand));
  const a=e.last;
  if(a){
   const r=rifts[a.i];
   body.append(heading('最近一战　·　'+r.boss),note('第 '+a.floor+' 层　/　'+(a.side===1?r.light:r.dark)+'　/　'+(a.away?'离线估算':'在线征服')+' · 阵容复演'));
   tableau(body,a.i,a.team.map(j=>j-1));
  }
  body.append(heading('帝国纪事'),note('按累计远征时长记录，保留最近 24 条。'),journal(e.log));
  tick=()=>{
    name.textContent='声望 '+fmt(e.fame)+(next?' / '+fmt(next)+'　·　下一阶 '+capitals[lv+1]:'　·　神域已建成');
    sand.textContent='国库 '+fmt(e.bank)+' 星砂';build.disabled=e.bank<100;
    progress.firstChild.style.width=(next?Math.min(100,100*e.fame/next):100)+'%';
  };
 }
 function legion(){
  const groups=crews(s),q=s.atlas.squads[squad],front=e.fronts[squad],team=groups[squad];
  const grid=div('ep-worlds');
  groups.forEach((group,j)=>{
   const f=e.fronts[j],a=s.atlas.squads[j],b=button('',()=>{squad=j;friend=group[0]??friend;paint()},squad===j);
   scene(b,(a.world+j)%12);b.dataset.army=j;
   b.append(dom('b','','第 '+(j+1)+' 军　·　'+missions[a.job]),note(a.pause?'休整':!group.length?'等待新兵':lands[a.world][0]+' · '+f.wins+' 座据点'),bar(f.stage/5));grid.append(b);
  });
  const stats=note(''),[campaign,bonus,prize]=campaigns[q.job];
  body.append(grid,line(heading(campaign+'　/　第 '+(squad+1)+' 军'),stats,button('调整编队',()=>open(8,squad))),
    note(bonus+'，全队每关战损减少 1 点。'+prize+'。'));
  if(team.length){
   tableau(body,selected,team);
   body.append(note('增援演练　·　'+team.map(j=>allies[j][1]).join(' ／ ')+'　·　融合会战与领主战中，四军轮流出击。'));
  }else body.append(note(q.pause?'此军休整中，调整编队即可恢复。':'优先保留主队战力。招募更多伙伴后将自动编入空闲军团。'));
  body.append(note('每趟远征推进一关，五关后攻克据点。战损达 12 时撤回重整，伙伴仍获得经验。'));
  const list=allies.flatMap(([id,name],j)=>s.party.unlocked[id]?[[j,name]]:[]);
  if(list.length){
   const progress=bar(0),xp=note(''),row=div('ep-student');
   const buttons=div('ep-info'),pic=portrait(friend);
   buttons.append(line(heading('伙伴转职'),select('伙伴',list,friend,v=>{friend=v;paint()}),select('转职',[[0,'自动转职'],...classes.map((n,k)=>[k+1,n])],e.jobs[friend],v=>{e.jobs[friend]=v;commit()})),
    progress,xp,note('征伐提高输出，守誓提供护盾并减轻战损，秘法加速远征。可提前指定，经验足够时生效。'));
   row.append(pic,buttons);body.append(row);
   tick=()=>{
    const rank=rankOf(e,friend),need=[80,420,1800][rank],n=e.xp[friend];
    xp.textContent=(rank?classes[trained(e,friend)-1]+' '+rank+' 阶':'见习')+'　·　传承 '+fmt(n)+(need?' / '+need:'　已满阶');
    progress.firstChild.style.width=(need?n*100/need:100)+'%';
    stats.textContent='推进 '+front.stage+'/5　战损 '+front.damage+'/12　重整 '+front.rescues+' 次　星砂 +'+fmt(front.loot);
   };
  }
 }
 function treasury(){
  const i=artifact,r=rifts[i],n=strength(e,i),tier=relicGrade(n),auto=regnant(e),cost=80+20*n;
  const banner=div('ep-banner'),info=div('ep-info');scene(banner,i);
  info.append(note(grades[tier]+'　/　'+r.name),heading(e.names[i]||r.item),
   dom('p','','太古 · 攻击每阶 +8%　／　法则 · '+['范围横扫','额外护盾','星落追击'][i%3]+'　／　创世 · 权能冷却降至 2.8 秒'),
   bar(n/10),note(n?'铸力 '+fmt(n)+'　·　3 点升法则，10 点升创世':'击败 '+r.boss+' 取得。重复掉落自动熔铸。'));
  const emblem=trophy(i,'relics');
  emblem.classList.add('ep-emblem');
  banner.style.setProperty('--hue',r.color);banner.append(emblem,info);
  const upgrade=button(n>=10?'创世已成':'熔铸　−'+cost,()=>{if(forge(s,i))commit()}),pick=button('装备',()=>{e.chosen=i;commit()},i===auto),stat=note('');
  pick.disabled=!tier;
  body.append(banner,line(pick,button('自动择优',()=>{e.chosen=-1;commit()},e.chosen<0),upgrade,stat));
  if(tier===3){
   const input=dom('input');input.placeholder=r.item;input.maxLength=16;input.value=e.names[i];input.setAttribute('aria-label','神器名称');
   body.append(line(input,button('刻名',()=>{e.names[i]=cleanName(input.value);commit()}),note('可随时更改，留空恢复原名。')));
  }
  const grid=div('ep-worlds');
  for(const w of rifts){
   const b=button('',()=>{artifact=w.i;paint()},i===w.i);
   const k=strength(e,w.i);scene(b,w.i);b.dataset.relic=w.i;
   const icon=trophy(w.i,'relics');
   icon.className='ep-thumb';b.append(icon,dom('b','',e.names[w.i]||w.item),note((auto===w.i?'已装备　':'')+grades[relicGrade(k)]+(k?'　+'+fmt(k):'')));grid.append(b);
  }
  body.append(grid);
  tick=()=>{stat.textContent='星砂 '+fmt(e.bank);upgrade.disabled=!tier||n>=10||e.bank<cost};
 }
 function command(){
  const grid=div('ep-grid'),queue=line();
  const resume=()=>{
    s.pilot.enabled=true;e.route=-2;s.atlas.auto=true;s.atlas.lock=-1;s.atlas.pursue=-1;s.tome.teach=-1;
    if(s.eternal.mode==='study')s.eternal.mode='smart';
  };
  strategies.forEach((name,i)=>{
   const cell=div('ep-order'),apply=button('',()=>{e.mode=i;resume();commit()},e.mode===i);
   apply.dataset.mode=i;apply.append(dom('b','',name),note(orders[i]));
   const add=button('＋ 排队',()=>{if(e.queue.length<7){e.queue.push(i);commit()}});
   add.dataset.enqueue=i;add.disabled=e.queue.length>=7;
   cell.append(apply,add);grid.append(cell);
  });
  e.queue.forEach((id,i)=>queue.append(button((i+1)+'　'+strategies[id]+'　×',()=>{e.queue.splice(i,1);commit()})));
  const timer=note('');
  body.append(line(heading('智能挂机 4.0　／　'+strategies[e.mode]),timer),
    note('选择军令将恢复自动轮回，解除原界锁定和寻卷。每征服一位融合领主执行下一条，队列用尽后保持末条。'),
    grid,heading('后续军令　'+e.queue.length+' / 7'),e.queue.length?queue:note('选择「＋ 排队」预订下一次征服后的策略。'),
    heading('旅途奇遇'),journal(e.stories));
  tick=()=>{timer.textContent='距离下次奇遇 '+Math.ceil((900-e.luck)/(e.mode===6?2:1))+' 秒'};
 }
 const stamp=()=>[e.falls,capLevel(e),e.events,e.fronts.map(f=>f.wins),e.souls.join(),activeRift(s),
   Math.floor((s.bestFloor-1)/5),page===3?crews(s).map(g=>g.join('.')).join('/'):null].join('|');
 function paint(){
  last=stamp();tick=null;
  [...nav.children].forEach((n,j)=>flag(n,j===page));
  body.replaceChildren();[worlds,spells,city,legion,treasury,command][page]();tick?.();
 }
 root.refresh=()=>{
  if(last!==stamp()&&!root.querySelector('input:focus, select:focus'))paint();else tick?.();
 };
 modal('万界轮回　·　永恒帝国',root);paint();
}
