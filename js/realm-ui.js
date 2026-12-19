import {lands,current,condition,goals,route,omens,ultimates,relicTraits,owns,tints} from './atlas.js';
import {pose,drawAlly} from './party-art.js';
import {still} from './vfx.js';
import {unitIds,allies,missions,crews,pace} from './scrolls.js';
import {file,sheets,rect} from '../assets/atlas/frames.js';

export function picture(key,id,cls='n-ico'){
  const d=document.createElement('span'),{x,y}=sheets[key];
  const [left,top,w,h]=rect(key,id,key==='runes'?3:key.startsWith('realm')?4:0);
  d.className=cls;d.style.backgroundImage='url('+file(key)+')';
  d.style.backgroundSize=x.at(-1)*100/w+'% '+y.at(-1)*100/h+'%';
  d.style.backgroundPosition=left*100/(x.at(-1)-w)+'% '+top*100/(y.at(-1)-h)+'%';
  return d;
}
const scene=i=>picture('realm'+Math.floor(i/4),i%4,'w-scene');
export function realmPages({s,army=0,body,button,el,line,head,note,text,commit,go,portrait,paint}){
  const a=s.atlas;
  let selected=current(s),q=army,tick;
  const row=(...parts)=>{const d=line(...parts);d.classList.add('w-actions');return d};
  function map(){
    const i=selected,[name,boss,target,u,v,path1,path2,hint,item]=lands[i],p=a.zones[i],now=current(s);
    const banner=el('div','w-banner'),intro=el('div','w-info'),prog=el('div','w-progress'),bar=el('i');
    const label=el('div','w-kicker',(now===i?'正在远征':'世界 '+String(i+1).padStart(2,'0'))+'　 /　'+u+' · '+v+' 系加速');
    const aim=el('b'),title=head(name),subtitle=note(''),bossTag=el('div','w-boss',boss);
    banner.style.setProperty('--tint',tints[u]);
    prog.append(bar);
    intro.append(label,title,text(hint),prog,aim,subtitle);
    banner.append(scene(i),picture('crowns',i,'w-king'),intro,bossTag);
    const progress=note('');
    const lock=button(a.lock===i?'恢复自动巡游':'锁定此界',()=>{
      s.empire.route=-2;a.lock=a.lock===i?-1:i;a.pursue=-1;
      if(a.lock<0)a.auto=true;
      if(s.tome.teach>=57){s.tome.teach=-1;s.eternal.mode='smart'}
      s.pilot.enabled=true;commit();
    },a.lock===i);
    lock.dataset.travel=i;
    const mode=button('智能挂机 4.0',()=>{
      s.empire.route=-2;a.auto=true;a.lock=-1;a.pursue=-1;s.tome.rotate=true;s.tome.teach=-1;
      s.pilot.enabled=s.pilot.party=s.pilot.retreat=true;
      s.eternal.mode='smart';delete s.eternal.goal;delete s.eternal.returning;s.stayFloor=false;
      commit();
    },s.pilot.enabled&&a.auto&&a.lock<0&&s.tome.rotate&&!s.stayFloor&&s.eternal.mode==='smart');
    const paths=row(...['自动战术',path1,path2].map((t,j)=>button(t,()=>{p.route=j-1;commit()},p.route===j-1)));
    paths.append(lock,mode);
    const grid=el('div','w-grid');
    lands.forEach(([n],j)=>{
      const z=a.zones[j],d=button('',()=>{selected=j;paint()},j===selected);
      d.dataset.world=j;
      d.append(scene(j),el('b','',n),note((j===now?'出征中　':'')+(z.wins?'♛ '+z.wins:z.progress+' / '+goals[j])));
      grid.append(d);
    });
    const charms=row();
    const set=button((owns(s,i)?'卸下':p.wins?'携带':'击败界主解锁')+' · '+item,()=>{
      if(!p.wins)return;
      a.relics=owns(s,i)?a.relics.filter(n=>n!==i):[...a.relics.slice(-1),i];commit();
    },owns(s,i));
    set.disabled=!p.wins;
    charms.append(set,note(relicTraits[i]),note('随行圣物 '+(a.relics.map(j=>lands[j][8]).join(' / ')||'暂无')+'　·　至多两件，满位替换最早一件'));
    body.append(banner,paths,progress,grid,charms,note('目标完成后，下一位首领变为界主。自动巡游优先前往胜场最少的世界。指定世界从下一组敌人起生效。'));
    tick=()=>{
      const r=route(i,p);
      const known=s.tome.pages.slice(57+i*4,61+i*4).filter(Boolean).length;
      const [scout,lord]=allies.slice(12+i*2,14+i*2);
      progress.textContent='世界战技 '+known+' / 4　 ·　'+scout[1]+(s.party.unlocked[scout[0]]?' ✓':' · 击杀 '+p.kills+'/8')+'　 ·　'+lord[1]+(s.party.unlocked[lord[0]]?' ✓':' · 征服界主')+'　 ·　距下一卷 '+(8-p.kills%8)+' 敌';
      bar.style.width=100*p.progress/goals[i]+'%';
      aim.textContent=p.progress>=goals[i]?'界主 · '+ultimates[i].join('　'):target+' '+p.progress+' / '+goals[i]+'　·　'+condition(i,p);
      subtitle.textContent=(p.route<0?'自动 · ':'')+[path1,path2][r]+'　 /　'+(omens[p.event]||'已征服 '+p.wins+' 次');
    };tick();
  }
  function select(label,options,value,change){
    const d=el('select');d.setAttribute('aria-label',label);
    for(const [k,v] of options){
      const opt=el('option','',v);opt.value=k;d.append(opt);
    }
    d.value=value;d.onchange=()=>{change(+d.value);commit()};return d;
  }
  function fleet(){
    const groups=crews(s),nav=el('div','w-squads'),watch=[];
    a.squads.forEach((order,j)=>{
      const team=groups[j],card=button('',()=>{q=j;paint()},j===q),meter=el('div','w-progress'),bar=el('i'),stat=note('');
      card.dataset.squad=j;
      const icon=el('div','w-party');
      team.forEach(i=>icon.append(portrait(i)));
      meter.append(bar);
      card.append(scene(order.world),el('b','','第 '+(j+1)+' 队　·　'+missions[order.job]),icon,stat,meter);
      nav.append(card);watch.push({order,stat,bar,team});
    });
    const order=a.squads[q],team=groups[q],i=order.world;
    const stage=el('div','w-watch'),hero=el('div','w-units'),enemy=picture('crowns',i,'w-foe');
    for(const n of team)hero.append(portrait(n));
    const start=performance.now(),previous=[];
    function animate(now){
      if(!hero.isConnected||still?.matches)return;
      team.forEach((id,j)=>{
        const action=pose(id,((now-start)*.001+j)%3);
        if(previous[j]===action)return;
        previous[j]=action;
        const ctx=hero.children[j].getContext('2d');
        ctx.clearRect(0,0,256,256);
        drawAlly(ctx,id,128,252,action===1?212:244,action);
      });
      requestAnimationFrame(animate);
    }
    if(team.length)requestAnimationFrame(animate);
    const timer=note(''),meter=el('div','w-progress'),remaining=el('i');
    meter.append(remaining);
    stage.append(scene(i),hero,enemy,el('b','',lands[i][0]+'　/　'+lands[i][1]),timer,meter);
    const assignments=row(...['队长','队员 Ⅰ','队员 Ⅱ'].map((role,k)=>select('指定'+role,
      [[-1,'自动 · '+role],...allies.flatMap(([id,n],j)=>s.party.unlocked[id]?[[j,n+(s.party.active.includes(id)?' · 主队':'')]]:[])],
      k?order.mates[k-1]:order.pinned,v=>{
        if(v>=0)for(const other of a.squads){
          if(other.pinned===v)other.pinned=-1;
          other.mates=other.mates.map(n=>n===v?-1:n);
        }
        if(k)order.mates[k-1]=v;else order.pinned=v;
      })));
    const controls=row(select('远征目的地',lands.map(([n],i)=>[i,n]),i,v=>{order.world=v;order.follow=false}),
      select('委托类型',missions.map((n,i)=>[i,n]),order.job,v=>order.job=v),
      button(order.follow?'智能派遣':'固定目的地',()=>{order.follow=!order.follow;commit()},order.follow),
      button(order.pause?'继续远征':'暂停本队',()=>{order.pause=!order.pause;commit()},order.pause),
      button('群星酒馆',()=>go(2)));
    const gain=['当地普通卷轴 × 1','矿石 × '+(3+team.length),'目标进度 +'+team.length,'剑魂 +'+(18+6*team.length)][order.job];
    body.append(nav,stage,controls,head('第 '+(q+1)+' 队　·　'+(team.map(n=>allies[n][1]).join(' / ')||'等待出发')),
      assignments,text('每趟奖励　'+gain+'　·　每人默契 +'+(order.job===3?12:4)),
      note('主队优先，空闲伙伴自动补位，可指定三名成员。每趟需 60 点进度，同系、元素搭配和专武加速。智能派遣会在返航后优先补卷、开拓未完成的世界。远征独立于主队托管，离线也能完成。'));
    tick=()=>{
      for(const {order:o,stat,bar,team:g} of watch){
        stat.textContent=o.pause?'暂停':!g.length?'等待替补':lands[o.world][0]+' · '+o.trips+' 趟';
        bar.style.width=o.ticks/60*100+'%';
      }
      remaining.style.width=100-order.ticks/60*100+'%';
      const speed=pace(s,order,team);
      timer.textContent=!speed?order.pause?'已暂停':'暂无可用伙伴':speed.toFixed(2)+' 倍速　·　约 '+Math.ceil((60-order.ticks)/speed)+' 秒后返航';
    };tick();
  }
  return {map,fleet,refresh:()=>tick?.()};
}
