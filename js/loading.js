import {source,available,load,parallel,background} from './resources.js';
import {current,goals} from './atlas.js';
import {squad,rank} from './eternity.js';
import {unitIds} from './scrolls.js';
import {activeRift} from './empire.js';
import {allyFrames,sheetOf} from './party-art.js';

// Resolve after offline settlement. An imported save can start in any realm,
// on a sovereign, with any job, party, transformed familiar or set of wings.
export function firstScene(s,debug=null,classic=[]){
  const land=current(s),zone=s.atlas.zones[land];
  const keys=new Set(['eclipse/title','eclipse/city','eclipse/citizens','eternal/legacy',
    'eclipse/move-'+s.job,'eclipse/wounds','eclipse/beasts',
    'eclipse/invocations','eclipse/embers','eclipse/spirits',...classic]);
  if(debug){
    const chapter=Math.floor(((debug.floor||s.floor)-1)/5)%7;
    keys.add('eclipse/'+(chapter===1||chapter>=4?'realms':chapter?'worlds':'cathedral'));
    for(const id of ['knight','journey','court','wyrm'])keys.add('eclipse/'+id);
  }else if(!classic.length)keys.add('atlas/realm'+Math.floor(land/4));
  if(s.floor%5===0||s.killsOnFloor===3)keys.add('eclipse/monarchs');
  if(s.floor%5===0&&zone.progress>=goals[land])keys.add('atlas/crowns');
  if(s.tome.pages.slice(0,33).some(Boolean))keys.add('eternal/spells');
  if(s.tome.pages.slice(33).some(Boolean))keys.add('atlas/runes');
  if(s.spirit>=100||s.killsOnFloor===3){keys.add('eclipse/awaken');keys.add('eclipse/ascended')}
  if(rank(s.eternal)>=2||s.eternal.skin>=0)keys.add('eternal/regalia');
  for(const i of squad(s.eternal,'pets'))keys.add('eternal/familiars'+(i<25?'':'2'));
  for(const i of squad(s.eternal,'souls'))keys.add('eternal/kings'+(i<4?'':'2'));
  // Automatic formation can change the active trio during combat.init.
  unitIds.forEach((id,i)=>{
    if(s.party.unlocked[id])keys.add(allyFrames[i].key);
  });
  const i=activeRift(s);
  if(!debug&&!classic.length&&i>=0){
    keys.add('orbit/fusion'+Math.floor(i/4));
    if(s.floor%5===0)keys.add('orbit/lords');
  }
  for(const id of s.party.active){
    const j=unitIds.indexOf(id);
    if(j>=3)for(let a=0;a<3;a++)keys.add('orbit/act'+sheetOf(j)+a);
    else if(j>=0){keys.add('eclipse/prepare');keys.add('eclipse/release')}
  }
  return [...keys];
}

export function meter(keys,onChange){
  const values=new Map(keys.map(key=>[key,0]));
  return (key,fraction)=>{
    const old=values.get(key);
    if(old==null||fraction<=old)return;
    values.set(key,Math.min(1,fraction));
    const parts=[...values.values()];
    // Reserve a final step for the real canvas and the interactive menu.
    onChange(Math.floor(100*parts.reduce((a,b)=>a+b,0)/(keys.length+1)),parts.filter(v=>v===1).length);
  };
}

function stage(key){
  if(key.startsWith('orbit/fusion'))return ['正在展开融合世界','融合战场'];
  if(key.startsWith('orbit/'))return ['正在集结远征军','军团'];
  if(/title|city|citizens/.test(key))return ['正在唤醒王城','王城'];
  if(/realm|cathedral|worlds|dungeon_base/.test(key))return ['正在展开世界地图','地图'];
  if(/move-|wounds|beasts|court|monarchs|crowns|crew|roster|sprites|kings|familiars/.test(key))return ['正在集结战斗角色','角色'];
  if(/invocations|embers|spirits|awaken|ascended/.test(key))return ['正在汇聚战场特效','特效'];
  return ['正在准备远征装备','装备'];
}

export async function prepare(s,debug,classic){
  const veil=document.getElementById('arrival');
  const retry=veil.querySelector('button'),label=veil.querySelector('[role=status]');
  const keys=firstScene(s,debug,classic);
  for(const key of keys)source(key);
  // Styles and the startup module graph account for the first 12%.
  show(12);
  let completed=-1;
  const progress=meter(keys,(percent,done)=>{
    show(12+Math.floor(.88*percent));
    if(done===completed)return;
    completed=done;
    veil.querySelector('.arrival-count').textContent=done+' / '+keys.length;
    const next=keys.find(k=>!available(k));
    label.textContent=next?stage(next)[0]:'正在绘制首帧';
  });
  while(true){
    label.textContent=completed>=0?'正在重试':'正在唤醒王城';
    const failures=[];
    await parallel(keys.filter(key=>!available(key)),6,async key=>{
      try{
        await load(key,n=>progress(key,n),true);
        progress(key,1);
      }catch{failures.push(key)}
    });
    if(!failures.length)break;
    label.textContent=stage(failures[0])[1]+'资源加载失败';
    retry.title=failures.join(', ');
    retry.hidden=false;
    await new Promise(resolve=>{retry.onclick=resolve});
    retry.hidden=true;
  }
}

function show(n){
  const bar=document.getElementById('arrival-meter');
  bar.setAttribute('aria-valuenow',n);
  bar.style.setProperty('--progress',n+'%');
  document.getElementById('arrival-value').textContent=n+'%';
}
export function reveal(){
  const veil=document.getElementById('arrival');
  show(100);
  veil.querySelector('[role=status]').textContent='远征就绪';
  // Let the completed meter paint before dissolving into the title.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    document.documentElement.removeAttribute('data-loading');
    veil.classList.add('depart');
    veil.inert=true;
    window.setTimeout(()=>veil.remove(),440);
    const priority=['atlas/realm0','atlas/realm1','atlas/realm2','atlas/crowns','eclipse/monarchs',
      'eclipse/court','eclipse/coil','eclipse/rush','eclipse/prepare','eclipse/release','eternal/roster','atlas/crew0','atlas/crew1'];
    priority.push('orbit/lords','orbit/relics','orbit/fusion0','orbit/fusion1','orbit/fusion2','orbit/empire');
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)priority.push('orbit/act'+i+j);
    for(const key of priority)source(key);
    background(priority);
  }));
}
