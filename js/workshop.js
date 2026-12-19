import {myths,myth,gemText,gems,itemStats,yieldOre,cost,temper,socket,fuse,salvage,reroll} from './smithing.js';
import {AFFIXES,SLOT_NAMES,RARITY_NAMES,uniqueItem,rollItem} from './data.js';
import {discover} from './builds.js';
import {sfx} from './audio.js';

export function node(tag,cls='',txt){
  const el=document.createElement(tag);el.className=cls;
  if(txt!=null)el.textContent=txt;
  return el;
}
export function btn(text,fn,cls='btn',disabled=false){
  const el=node('button',cls,text);el.type='button';el.onclick=fn;el.disabled=disabled;return el;
}
export function jewel(i){
  const icon=node('i','jewel');
  icon.style.backgroundPosition=(i%4)*100/3+'% '+Math.floor(i/4)*100/3+'%';
  return icon;
}
export const itemName=it=>(it.locked?'◆ ':'')+it.name+(it.plus?' +'+it.plus:'');
export const quality=it=>myth(it)?'神话':it.uniqueId?'暗金':RARITY_NAMES[it.rarity];
const statLine=it=>Object.entries(itemStats(it)).map(([k,v])=>({atk:'攻击',hp:'生命',def:'防御',crit:'暴击%',aspd:'攻速%'}[k])+' +'+v).join('　');
const tierName=g=>gems[g%6][0]+'  '+['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][Math.floor(g/6)];
const fmt=n=>Math.floor(n).toLocaleString('zh-CN');

export function gift(s){
  if(s.forge.claimed)return;
  s.forge.claimed=true;
  s.forge.ore+=15;
  for(let i=0;i<6;i++)s.forge.stones[i]+=i?1:3;
  const starter=rollItem(1,false);
  Object.assign(starter,{slot:'weapon',name:'守城者之刃',rarity:1,stats:{atk:4},value:12,affixes:[{key:'critDmgPct',value:.07}]});
  delete starter.setId;delete starter.uniqueId;delete starter.uniqueDesc;
  s.inventory.push(starter);
  s.gold+=60;
}

export function workshop(s,tab,commit,obtain,equip){
  const f=s.forge;
  const root=node('section','workshop');
  const bag=()=>[...Object.values(s.equipped).filter(Boolean),...s.inventory.slice().reverse()];
  let chosen=bag()[0],gem=0,blueprint=0,op='upgrade',confirm=false;
  const stock=node('div','stock'),tabs=node('div','forge-tabs'),body=node('div','bench'),result=node('div','smith-result');
  root.append(stock,tabs,body,result);
  function stockLine(){
    const label='金币 '+fmt(s.gold)+'　·　精铁 '+fmt(f.ore)+'　·　神晶 '+fmt(f.shards);
    if(stock.textContent!==label)stock.textContent=label;
  }
  // Update counts during idle combat without replacing focused controls on every kill.
  const signature=()=>[s.inventory.length,s.stats.bossKills,f.ore,f.shards,chosen&&s.gold>=cost(chosen).gold].join('/');
  let last;
  root.refresh=()=>{
    stockLine();
    const sig=signature();
    if(last!==sig&&!confirm&&document.activeElement?.tagName!=='SELECT')render();
  };
  function done(label,sound='hammer'){
    result.textContent=label;
    confirm=false;
    if(sound){
      sfx[sound]();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        result.animate([{opacity:.15,transform:'translateY(8px)'},{opacity:1}],{duration:330});
        root.animate([{boxShadow:'inset 0 0 90px #ff9c3677'},{boxShadow:'none'}],{duration:420});
      }
    }
    commit();render();
  }
  function action(text,fn,blocked=false){
    const b=btn(text,fn,'btn btn-primary craft',blocked);body.append(b);return b;
  }
  function selectGear(){
    const all=bag();
    if(!all.includes(chosen))chosen=all[0];
    if(!chosen){
      body.append(node('p','hint','背包空空如也。出城远征，击败怪物可得装备。'));return false;
    }
    const pick=node('select','select-item');
    pick.setAttribute('aria-label','选择装备');
    for(const [i,it] of all.entries()){
      const e=node('option','',(s.equipped[it.slot]===it?'已穿':'背包')+' · '+SLOT_NAMES[it.slot]+' · '+quality(it)+'　'+itemName(it));
      e.value=i;e.selected=it===chosen;pick.append(e);
    }
    pick.onchange=()=>{chosen=all[Number(pick.value)];confirm=false;result.textContent='';render()};
    const line=node('div','work-line');
    const lock=btn(chosen.locked?'解锁':'锁定',()=>{chosen.locked=!chosen.locked;done(chosen.locked?'装备已锁定':'已解锁','click')});
    line.append(pick,lock);body.append(line);
    const card=node('div','work-card');
    const m=myth(chosen);
    card.append(jewel(m?.icon??({weapon:10,armor:9,head:11,trinket:12}[chosen.slot])));
    const detail=node('div');
    detail.append(node('strong',m?'myth-name':'',itemName(chosen)),node('p','',statLine(chosen)),
      node('small','',chosen.socket==null?'◇ 空宝石槽':tierName(chosen.socket)+' · '+gemText(chosen.socket)));
    card.append(detail);
    if(s.inventory.includes(chosen))card.append(btn('装备',()=>{equip(chosen.uid);done('已装备 '+chosen.name,'click')}));
    body.append(card);return true;
  }
  function smith(){
    if(!selectGear())return;
    const it=chosen;
    const tools=node('div','forge-tabs');
    for(const [id,label] of [['upgrade','强化'],['roll','洗练'],['melt','分解']]){
      const b=btn(label,()=>{op=id;confirm=false;render()},'btn');
      b.setAttribute('aria-pressed',String(id===op));tools.append(b);
    }
    body.append(tools);
    if(op==='upgrade'){
      const price=cost(it);
      if(it.plus>=20){body.append(node('p','','神铸已完成 · 主属性 +160%'));return}
      const preview={...it,plus:(it.plus||0)+1};
      body.append(node('p','','下一级　'+statLine(preview)),node('p','hint','成功率 '+price.chance+'%　·　失败不掉级，下一次提高 20 个百分点'));
      action('强化至 +'+preview.plus+'　·　'+price.gold+' 金币　'+price.ore+' 精铁',()=>{
        const ok=temper(s,it);
        if(ok!=null)done(ok?'强化成功　'+itemName(it):'火候不足 · 下次成功率 '+cost(it).chance+'%',ok?'hammer':'fail');
      },s.gold<price.gold||f.ore<price.ore);
    }else if(op==='roll'){
      body.append(node('p','hint','选择一条副词条，消耗 3 精铁，替换为另一种随机效果。'));
      if(!it.affixes?.length)body.append(node('p','','这件装备没有可洗练的副词条。'));
      for(const [i,a] of (it.affixes||[]).entries()){
        const def=AFFIXES.find(x=>x.key===a.key);
        action(def.name+' +'+Math.round(a.value*100)+'%　·　洗练',()=>{
          if(reroll(s,it,i,AFFIXES))done('获得新词条 · '+AFFIXES.find(x=>x.key===it.affixes[i].key).name,'inlay');
        },f.ore<3||it.locked);
      }
    }else{
      const disabled=it.locked||!s.inventory.includes(it);
      body.append(node('p','hint','分解会销毁装备并返还宝石。已穿戴或锁定的装备受保护。'));
      action(disabled?'请先解锁或换下装备':confirm?'确认销毁 '+itemName(it):'分解 · 获得 '+yieldOre(it)+' 精铁'+(myth(it)?' 和 5 神晶':''),()=>{
        if(!confirm){confirm=true;render();return}
        if(salvage(s,it))done('分解完成 · 获得 '+yieldOre(it)+' 精铁');
      },disabled);
      const rule=node('select','select-item');
      for(const [i,label] of ['关闭自动分解','自动分解普通','自动分解稀有及以下','自动分解史诗及以下'].entries()){
        const option=node('option','',label);option.value=i;option.selected=f.recycle===i;rule.append(option);
      }
      rule.onchange=()=>{f.recycle=Number(rule.value);done('已更新分解规则','click')};
      body.append(rule,node('small','hint','仅影响新掉落，优先于自动出售。套装、暗金、神话及加工过的装备均保留。'));
    }
  }
  function sockets(){
    const has=selectGear(),grid=node('div','facets');
    for(const [i,n] of f.stones.entries()){
      if(i>5&&!n&&i!==gem)continue;
      const b=btn('',()=>{gem=i;render()},'btn');
      b.title=tierName(i);b.dataset.gem=i;b.setAttribute('aria-pressed',String(gem===i));
      b.append(jewel(i%6),node('small','',Math.floor(i/6)+1+'级 ×'+n));grid.append(b);
    }
    body.append(grid,node('p','',tierName(gem)+' · '+gemText(gem)));
    const line=node('div','work-line');
    line.append(btn('镶嵌',()=>{if(socket(s,chosen,gem))done('镶嵌成功 · '+gemText(gem),'inlay')},'btn btn-primary',!has||!f.stones[gem]||chosen?.socket===gem),
      btn('取下',()=>{if(socket(s,chosen,null))done('宝石已返还','inlay')},'btn',!has||chosen?.socket==null),
      btn(gem>=24?'已满级':'三合一',()=>{if(fuse(s,gem)){gem+=6;done('合成成功 · '+tierName(gem),'inlay')}},'btn',gem>=24||f.stones[gem]<3));
    body.append(line,node('small','hint','替换会返还原宝石。每次击败首领获得 1 颗随机宝石。'));
  }
  function create(){
    const grid=node('div','artifacts');
    for(const [i,m] of myths.entries()){
      const b=btn('',()=>{blueprint=i;confirm=false;render()},'btn');
      b.title=m.name;b.setAttribute('aria-label',m.name);b.setAttribute('aria-pressed',String(i===blueprint));
      b.append(jewel(m.icon));grid.append(b);
    }
    const m=myths[blueprint];
    body.append(grid,node('strong','myth-name',m.name+' · '+SLOT_NAMES[m.slot]),node('p','',m.description),
      node('p','hint','首领额外掉落 5 精铁与 1 神晶，另有 2.5% 概率直接掉落神话。锻造按本轮最深层数计算。'));
    action(confirm?'确认锻造 '+m.name:'神铸 · 20 神晶',()=>{
      if(f.shards<20)return;
      if(!confirm){confirm=true;render();return}
      f.shards-=20;
      const it=uniqueItem(s.frontier,m);
      s.inventory.push(it);chosen=it;
      const first=discover(s,it);
      done('神铸成功 · '+it.name,null);obtain(it,first);
    },f.shards<20);
    if(chosen?.uniqueId===m.id&&s.inventory.includes(chosen)){
      body.append(btn('装备 '+m.name,()=>{equip(chosen.uid);done('已装备 '+m.name,'inlay')}));
    }
  }
  function render(){
    last=signature();
    stockLine();tabs.replaceChildren();body.replaceChildren();
    for(const [key,label] of [['smith','熔火铁匠铺'],['gems','星辉工坊'],['myth','神话锻造']]){
      const b=btn(label,()=>{tab=key;result.textContent='';confirm=false;render()});
      b.dataset.work=key;
      b.setAttribute('aria-pressed',String(tab===key));tabs.append(b);
    }
    if(!f.claimed){
      body.append(node('strong','','王城见面礼'),node('p','','守城者之刃、60 金币、15 精铁与六种宝石。'));
      action('领取锻造物资',()=>{gift(s);chosen=s.inventory.at(-1);done('物资已放入背包','inlay')});
    }else if(tab==='smith')smith();
    else if(tab==='gems')sockets();
    else create();
  }
  render();return root;
}
