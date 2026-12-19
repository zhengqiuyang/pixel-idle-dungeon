import {btn,node,jewel,workshop} from './workshop.js';
import {capLevel,capitals} from './empire.js';
import {openModal,openCityPane,refreshUI,addLog} from './ui.js';
import {computeDerived,saveGame} from './state.js';
import {walk,citizen} from './motion.js';
import {myth} from './smithing.js';
import {jobs} from './jobs.js';
import {sfx,setMuted,initAudio,quietMusic} from './audio.js';
import {actor} from './eclipse.js';
import {view} from './combat.js';

const {sin,cos,PI}=Math;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=v=>Math.max(0,Math.min(1,v));
const weather=['晴','细雨','落雪'];
function light(c,x,y,r,color,intensity){
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=intensity;
  c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function sparks(c,x,y,count,r,t){
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<count;i++){
    const p=(i*.618+t*(.1+.049*(i%5)))%1;
    const a=x+r*(sin(i*34.9)+p*.6)+sin(t*1.7+i)*p*23;
    const b=y-r*1.8*p;
    c.globalAlpha=sin(p*PI)*.84;
    c.fillStyle=i%3?'#ff7526':'#ffdc7d';
    c.fillRect(a,b,1+i%3,3+i%4);
  }
  c.restore();
}
function lighting(c,t){
  const f=clamp(1-(t%13)*3);
  if(!f)return;
  c.save();c.strokeStyle='#ffdcc2';c.lineWidth=1.5;c.shadowBlur=14;c.shadowColor='#fb7344';
  c.globalAlpha=f;c.beginPath();c.moveTo(820,0);
  for(let i=0;i<18;i++)c.lineTo(820-i*5+sin(i*5)*10,12*i);
  c.stroke();light(c,755,80,350,'#ff9d69',f*.6);
  c.restore();
}
// Each restoration changes the skyline permanently. Strings follow a catenary-like arc.
function districts(c,t,level){
  if(!level)return;
  c.save();
  for(const [x,y,span,style] of [[295,297,241,1],[795,359,225,2]]){
    if(level<style)continue;
    c.strokeStyle='#341f26';c.lineWidth=2;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+span/2,y+51,x+span,y);c.stroke();
    for(let i=1;i<9;i++){
      const p=i/9;
      c.save();c.translate(x+span*p,y+102*p*(1-p));c.rotate(.1*sin(t*2+i));
      if(style===1){
        c.fillStyle='#78372a';c.fillRect(-6,0,12,19);
        c.fillStyle='#ffc866';c.fillRect(-5,3,10,13);
        c.fillStyle='#fff6b3';c.fillRect(-2,4,4,10);
        light(c,0,10,28,'#ff9421',.56+.18*cos(t*4+i));
      }else{
        c.fillStyle=['#bd5744','#3bacbd','#efad48'][i%3];c.beginPath();
        c.moveTo(-9,0);c.lineTo(9,0);c.lineTo(5*sin(i+t*3),20);c.closePath();c.fill();
      }
      c.restore();
    }
  }
  if(level===3){
    c.globalCompositeOperation='lighter';
    const beacon=c.createLinearGradient(0,0,0,130);
    beacon.addColorStop(0,'#ffb03a16');beacon.addColorStop(1,'#ffce72b0');
    c.fillStyle=beacon;
    for(let i=-1;i<=1;i++){
      const a=690+i*82+17*sin(t+i);
      c.beginPath();c.moveTo(690,133);c.lineTo(a-13,0);c.lineTo(a+13,0);c.fill();
    }
    light(c,690,125,90,'#ff9e32',.6+.15*sin(t*3));
    sparks(c,690,132,29,49,t);
  }
  c.restore();
}
function plaza(c,t,s,rain,hero){
  const night=.5-.5*cos(t*PI/56);
  c.fillStyle='rgba(6,10,53,'+(.05+.45*night)+')';c.fillRect(0,0,1280,720);
  light(c,698,80,340,'#ffb664',.29*(1-night));
  const windows=[[133,420],[425,399],[670,245],[487,295],[873,407],[65,563],[1218,576],[390,317],[772,408],[538,370],[1110,285],[690,114]];
  for(let i=0;i<6+s.forge.city*2;i++){
    const [x,y]=windows[i];
    light(c,x,y,i===0?103:52,i===4?'#42eaff':'#ff9e34',(.48+.12*sin(8*t+i))*(.48+night));
  }
  districts(c,t,s.forge.city);
  // Smoke rises above the foundry. Portal filaments orbit the stone arch.
  for(let i=0;i<12;i++){
    const q=(t*.26+i/12)%1;
    light(c,135-34*q+9*sin(i+q),183-q*137,9+q*38,'#bac3de',.105*(1-q));
  }
  c.save();c.translate(1152,339);c.scale(.64,1);c.globalCompositeOperation='lighter';
  for(let i=0;i<5;i++){
    const a=t*2.25+2*i;
    c.beginPath();c.arc(0,0,30+11*i,a,a+1.85);
    c.lineWidth=1+i%3;c.strokeStyle=i%2?'#885bff99':'#da78fdaa';c.stroke();
  }
  c.restore();
  const smith=t*3.8%4;
  citizen(c,0,t,180,482,96,1);
  if(smith>3)sparks(c,209,437,16,22,t*4);
  const walkers=[[1,307,543,56],[2,897,518,68],[3,641,477,61],[1,983,597,74],[3,355,613,82],[2,512,516,64]];
  walkers.slice(0,3+s.forge.city).forEach(([row,x,y,h],i)=>{
    const p=t*(.29+.035*i)+i*7;
    const offset=sin(p)*[116,125,154,138,151,72][i];
    citizen(c,row,t+i,x+offset,y+7*sin(p),h,cos(p)>0?1:-1);
  });
  for(let j=0;j<4;j++)light(c,648+9*cos(j*4+t*6),520-j*8,58-j*8,'#fd6c18',.44+.13*sin(t*13+j*21));
  sparks(c,651,521,29,42,t*1.8);
  for(let i=0;i<17;i++)light(c,648+sin(i*48+t*2)*9,546+i*5,13+7*cos(i+t),'#ff9014',.15);
  c.save();c.fillStyle='#09091ac2';c.beginPath();c.ellipse(hero.x,hero.y,37,7,0,0,2*PI);c.fill();c.restore();
  if(hero.walking){
    c.strokeStyle='#ffe19da6';c.lineWidth=1.5;
    c.beginPath();c.ellipse(hero.tx,hero.ty,17+3*sin(t*10),6,0,0,2*PI);c.stroke();
  }
  c.save();c.globalAlpha=rain===1?.24:.14;c.translate(0,hero.y);c.scale(1,-.48);
  walk(c,s.job,t,hero.x,0,119,hero.dir,hero.walking);
  c.restore();
  walk(c,s.job,t,hero.x,hero.y,119,hero.dir,hero.walking);
  for(const [i,key] of s.party.active.entries()){
    c.save();c.translate(770+i*72,571+i%2*19);c.scale(-.8,.8);
    actor(c,key,0,0,t,{minion:true},0,0,Infinity);c.restore();
  }
  if(rain){
    if(rain===1){
      c.strokeStyle='#c1edff69';c.lineWidth=1.1;
      for(let i=0;i<46;i++){
        const p=(t*1.88+.618*i)%1;
        c.globalAlpha=1-p;c.beginPath();
        c.ellipse(108+i*389%1060,497+i*101%141,20*p,6*p,0,0,PI*2);c.stroke();
      }
      c.globalAlpha=1;
    }
    c.fillStyle=rain===1?'#08122938':'#a0b4ff19';c.fillRect(0,0,1280,720);
    c.strokeStyle=rain===1?'#b8deff70':'#ffffffbc';c.lineWidth=1.45;c.beginPath();
    for(let i=0;i<290;i++){
      const x=(i*593+1700+sin(i)*39+(rain===1?-t*100:sin(t+i)*27))%1320;
      const y=(i*137+t*(rain===1?721+i%9*26:45+i%5*10))%747;
      c.moveTo((x+1320)%1320,y);c.lineTo((x+1320)%1320+(rain===1?-3:0),y+(rain===1?16:2));
    }
    c.stroke();
  }
}
export function mountCrown(s,actions,afterStart){
  let scene='title',weatherOverride=-1,started=false,t=0,clock=0,toastTimer;
  const hero={x:496,y:587,dir:1,tx:496,ty:587,walking:false};
  const layer=node('section','crown');
  const stage=node('div','kingdom'),canvas=node('canvas'),c=canvas.getContext('2d');
  canvas.width=1280;canvas.height=720;stage.append(canvas);layer.append(stage);
  document.body.append(layer);
  const app=document.getElementById('app');
  const commit=()=>{
    computeDerived(s);
    if(view.phase==='heroDead')s.hero.hpNow=0;
    if(!saveGame(s))addLog('存档写入失败，请导出备份。');
    refreshUI();
  };
  function obtain(it,first){
    const item=myth(it);
    if(!item)return;
    clearTimeout(toastTimer);
    document.querySelector('.myth-reveal')?.remove();
    const cover=btn('',()=>cover.remove(),'myth-reveal');
    cover.append(node('span','','✦　神 话 降 临　✦'),jewel(item.icon),node('strong','',item.name),node('p','',item.description),node('small','',(first?'图鉴首次收录　·　':'')+'已放入背包　点击继续'));
    document.body.append(cover);sfx.divinity();
    toastTimer=setTimeout(()=>cover.remove(),3800);
  }
  function forge(tab='smith'){
    sfx.hammer();
    openModal('熔火工坊',workshop(s,tab,commit,obtain,uid=>actions.equipItem(uid)));
  }
  function setScene(mode){
    scene=mode;document.body.dataset.scene=mode;
    layer.hidden=mode==='battle';app.inert=!layer.hidden;
    if(mode==='title'){
      menu.querySelector('p').textContent=jobs[s.job].name+'　·　Lv.'+s.hero.level+'　·　第 '+s.floor+' 层';
      menu.querySelector('.quick-start').textContent=s.seenIntro?'继续远征':'直接出征';
    }
    if(mode==='city'){hero.tx=496;hero.ty=587}
  }
  const toggle=btn('',()=>{initAudio();s.muted=!s.muted;setMuted(s.muted);saveGame(s);sfx.click()},'city-sound');
  layer.append(toggle);
  const menu=node('section','royal-menu');
  const begin=mode=>{
    initAudio();sfx.gates();setScene(mode);
    if(!started){
      started=true;actions.markIntroSeen();afterStart();
    }
  };
  menu.append(node('div','seal'),node('div','kicker','E M B E R　 A B Y S S'),node('h1','','余烬深渊'),node('h2','','万 界 轮 回'),
    btn('进入王城',()=>begin('city'),'enter-city'),
    btn('',()=>begin('battle'),'quick-start'),node('p'));
  layer.append(menu);
  const cityHead=node('div','city-head'),resources=node('div','city-stock');
  const cityName=node('strong');
  cityHead.append(cityName,resources);
  const weatherBtn=btn('',()=>{weatherOverride=weatherOverride===-1?1:weatherOverride===1?2:weatherOverride===2?0:-1;sfx.click()},'sky');
  const pins=node('div','locations');
  stage.append(pins);
  function restore(){
    const p=node('section','council');
    const level=s.forge.city;
    p.append(node('h3','','王城复苏　'+level+'/3'),node('p','','远征击杀 '+s.stats.kills+'　·　首领 '+s.stats.bossKills+'　·　收藏 '+s.collection.length+' 件'));
    for(const [i,label] of ['点亮酒馆街灯','重开市集商路','重燃王庭灯塔'].entries()){
      const row=node('div','work-line');
      const price=[8,18,35][i];
      const need=[0,2,5][i];
      row.append(node('span','',label+'　·　'+need+' 次首领击杀'),btn(i<level?'已重建':price+' 精铁',()=>{
        if(s.forge.ore<price||s.forge.city!==i)return;
        s.forge.ore-=price;s.forge.city++;s.forge.shards+=2;commit();sfx.inlay();restore();
      },'btn',i!==level||s.forge.ore<price||s.stats.bossKills<need));p.append(row);
    }
    p.append(node('p','hint','每次重建增添灯火和行人，奖励 2 枚神晶。重建进度跨轮回保留。'));
    openModal('王庭议事厅',p);
  }
  const visits=[
    ['smith','熔火铁匠铺',13,39,()=>forge()],
    ['tavern','群星酒馆',32,31,()=>openCityPane('tavern')],
    ['castle','王庭议事厅',53,21,restore],
    ['gems','星辉工坊',71,36,()=>forge('gems')],
    ['hall','收藏殿堂',54,49,()=>openCityPane('hall')],
    ['gate','深渊之门',89,27,()=>begin('battle')]
  ];
  for(const [id,name,x,y,fn] of visits){
    const b=btn(name,()=>{
      hero.tx=x*12.8;hero.ty=535;sfx.click();fn();
    },'place');
    b.dataset.place=id;b.style.left=x+'%';b.style.top=y+'%';pins.append(b);
  }
  canvas.onclick=e=>{
    if(scene!=='city')return;
    const box=canvas.getBoundingClientRect();
    hero.tx=87+clamp((1280*(e.clientX-box.left)/box.width-87)/1106)*1106;
    hero.ty=515+clamp((720*(e.clientY-box.top)/box.height-515)/134)*134;
  };
  const dock=node('nav','city-dock');
  dock.append(btn('标题',()=>setScene('title')),btn('永恒帝国',()=>document.querySelector('.ep-entry').click()),btn('职业圣殿',()=>openCityPane('job')),btn('藏珍图鉴',()=>document.querySelector('.book-open').click()),btn('神话锻造',()=>forge('myth')),btn('出城远征　›',()=>begin('battle'),'btn btn-primary'));
  const profile=node('section','city-profile'),portrait=node('canvas');
  portrait.width=200;portrait.height=180;
  const mini=portrait.getContext('2d'),info=node('div'),job=node('strong'),life=node('meter'),report=node('small');
  life.setAttribute('aria-label','远征生命值');
  info.append(job,life,report);profile.append(portrait,info);
  const notify=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  const notice=btn('✦　铁匠铺有一份见面礼待领取　›',()=>forge(),'city-notice');
  layer.append(cityHead,weatherBtn,profile,notice,dock);
  const back=btn('回城',()=>{sfx.gates();setScene('city')},'map-open home');
  document.querySelector('.chapter-title').append(back);
  setScene('title');
  return {
    forge,obtain,get scene(){return scene},
    update(dt){
      if(scene==='battle')return;
      clock+=dt;
      if(clock<.032)return;
      if(!reduce.matches)t+=clock;
      const tick=clock;clock=0;
      c.clearRect(0,0,1280,720);
      if(toggle.dataset.muted!==String(s.muted)){
        toggle.dataset.muted=s.muted;
        toggle.textContent=s.muted?'开启声音':'声音开启';
      }
      quietMusic(scene);
      if(scene==='title'){
        sparks(c,350,732,137,510,t*.55);
        light(c,537,128,226,'#ff550f',.17+.09*sin(t*1.6));
        if(!reduce.matches)lighting(c,t);
        return;
      }
      const rain=weatherOverride<0?[0,1,0,2][Math.floor(t/29)%4]:weatherOverride;
      const showProfile=profile.offsetWidth>0;
      notify(weatherBtn,(weatherOverride<0?'自动 · ':'')+weather[rain]+' ⇄');
      notify(cityName,capitals[capLevel(s.empire)]+'　·　王城 '+['Ⅰ','Ⅱ','Ⅲ','Ⅳ'][s.forge.city]);
      notify(resources,'第 '+s.floor+' 层　·　金币 '+Math.floor(s.gold).toLocaleString('zh-CN')+'　·　精铁 '+s.forge.ore+'　·　神晶 '+s.forge.shards);
      if(notice.hidden!==s.forge.claimed)notice.hidden=s.forge.claimed;
      if(showProfile){
        mini.clearRect(0,0,200,180);
        walk(mini,s.job,t,95,166,152,1,false);
        notify(job,jobs[s.job].name+'　Lv.'+s.hero.level);
        if(life.max!==s.hero.maxHp)life.max=s.hero.maxHp;
        if(life.value!==s.hero.hpNow)life.value=s.hero.hpNow;
        notify(report,(view.phase==='heroDead'?'休整中':'远征中')+'　·　累计击杀 '+s.stats.kills);
      }
      const dx=hero.tx-hero.x,dy=hero.ty-hero.y,d=Math.hypot(dx,dy);
      hero.walking=d>2;
      if(hero.walking){
        const u=reduce.matches?1:Math.min(1,tick*335/d);
        hero.x+=dx*u;hero.y+=dy*u;
        if(Math.abs(dx)>1)hero.dir=Math.sign(dx);
      }
      plaza(c,t,s,rain,hero);
    }
  };
}
