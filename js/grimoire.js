import {trees,sets,spare,budget,counts,symbol} from './builds.js';
import {myth} from './smithing.js';
import {jewel} from './workshop.js';
import {jobs} from './jobs.js';
import {UNIQUES,ITEM_NAMES,SLOT_NAMES} from './data.js';
import {UNIQUE_FLAVOR} from './narrative.js';

export const bounds=[
 [0,0,260,309],[263,0,498,303],[500,0,738,298],[741,0,978,308],[979,0,1254,305],
 [0,310,327,609],[328,310,641,609],[642,308,939,609],[947,306,1245,609],
 [0,610,308,924],[311,611,629,921],[631,611,920,910],[927,610,1253,885],
 [0,925,312,1219],[315,921,642,1220],[643,912,908,1200],[910,891,1254,1254]
];
const slots=Object.keys(SLOT_NAMES);
function el(tag,cls,text){
  const n=document.createElement(tag);n.className=cls;
  if(text!=null)n.textContent=text;
  return n;
}
export function icon(i){
  const [x,y,r,b]=bounds[i];
  const span=el('span','treasure'),inner=el('span','treasure-cut');
  const w=r-x,h=b-y;
  inner.style.cssText='width:'+100*w/Math.max(w,h)+'%;height:'+100*h/Math.max(w,h)+'%;background-size:'+125400/w+'% '+125400/h+'%;background-position:'+100*x/(1254-w)+'% '+100*y/(1254-h)+'%';
  span.append(inner);span.setAttribute('aria-hidden','true');return span;
}
export function gearIcon(it,fallback){
  if(myth(it))return jewel(myth(it).icon);
  if(!it?.uniqueId&&!it?.setId&&it?.rarity!==3)return fallback;
  const art=icon(symbol(it));art.classList.add('loot-art');return art;
}
function button(text,fn){
  const btn=el('button','btn',text);btn.type='button';btn.onclick=fn;return btn;
}
export function skillTree(s,change){
  const root=el('div','discipline');
  const id=s.job;
  root.style.setProperty('--school',jobs[id].color);
  let available;
  root.refresh=()=>{if(available!==budget(s))render()};
  function render(){
    available=budget(s);
    const left=spare(s,id);
    const header=el('div','path-head');
    const reset=button('免费重置',()=>{change('reset');render()});
    reset.disabled=left===budget(s);
    header.append(el('strong','','可用点数  '+left+' / '+budget(s)),el('span','',budget(s)<5?'抵达第 '+budget(s)*3+' 层再获 1 点':'已取得全部技能点'),reset);
    const grid=el('div','paths');
    for(const [key,name,art,...steps] of trees[id]){
      const level=s.paths[key]||0;
      const col=el('section','path');
      col.classList.toggle('mastered',level===3);
      col.append(icon(art),el('h4','',name));
      steps.forEach((text,i)=>{
        const node=button('',()=>{change(key);render()});
        node.className='node';
        node.dataset.node=key+i;
        node.disabled=level!==i||left===0;
        node.classList.toggle('known',level>i);
        node.append(el('b','',['Ⅰ','Ⅱ','Ⅲ'][i]),el('span','',text),el('small','',level>i?'已点亮':level===i?(left?'＋ 点亮':'点数不足'):'需前置技能'));
        col.append(node);
      });
      grid.append(col);
    }
    root.replaceChildren(header,grid,el('p','hint','每个职业独立配点，可跨分支学习。最高层数每提升 3 层获得 1 点，最多 5 点。'));
  }
  render();return root;
}
export function setSummary(s,items=s.equipped){
  const wrap=el('div','set-lines');
  for(const [id,n] of Object.entries(counts(items))){
    if(!n)continue;
    const [name,art,two,four]=sets[id];
    const row=el('div','set-line');
    row.append(icon(art),el('strong','',name+'  '+n+'/4'),el('div',n>=2?'on':'','Ⅱ  '+two),el('div',n===4?'on':'','Ⅳ  '+four));
    wrap.append(row);
  }
  return wrap;
}
export function archive(s,focus,start){
  const root=el('div','archive');
  const buttons=el('div','book-tabs'),body=el('div','pages');
  let tab=start,last;
  const signature=()=>[s.collection.length,s.focusSet,s.dryBoss].join('/');
  root.refresh=()=>{if(last!==signature())render()};
  const has=k=>s.collection.includes(k);
  function render(){
    last=signature();
    buttons.replaceChildren();body.replaceChildren();
    for(const [key,name] of [['sets','套装'],['unique','暗金'],['myth','神话'],['legend','传说']]){
      const b=button(name,()=>{tab=key;render()});
      b.setAttribute('aria-pressed',String(key===tab));buttons.append(b);
    }
    const progress=el('p','hint','图鉴 '+s.collection.length+' / '+(UNIQUES.length+slots.length*5)+'　·　攻击与生命永久 +'+s.collection.length+'%　·　首领连续 '+s.dryBoss+' 场未出暗金，最多再打 '+(5-s.dryBoss)+' 场必出。');
    body.append(progress);
    if(tab==='sets'){
      body.append(el('p','hint','追踪后，战斗与离线掉落的套装只出该系列。换装激活效果，套装不参与自动出售与清包。'));
      const owned=counts(s.equipped);
      for(const [key,[name,art,two,four]] of Object.entries(sets)){
        const row=el('section','book-row');
        const ledger=el('div','ledger');
        const head=el('div','ledger-head');
        const chosen=s.focusSet===key;
        const track=button(chosen?'取消追踪':'追踪',()=>{focus(chosen?null:key);render()});
        track.setAttribute('aria-pressed',String(chosen));track.dataset.focus=key;
        head.append(el('strong','',name+' · 已穿 '+owned[key]+'/4'),track);
        const parts=el('div','parts');
        for(const slot of slots)parts.append(el('span',has(key+'-'+slot)?'on':'',SLOT_NAMES[slot]));
        ledger.append(head,parts,el('div',owned[key]>=2?'on':'','Ⅱ  '+two),el('div',owned[key]===4?'on':'','Ⅳ  '+four));
        row.append(icon(art),ledger);body.append(row);
      }
    }else{
      const items=tab!=='legend'?UNIQUES.map(u=>({...u,uniqueId:u.id})).filter(it=>!!myth(it)===(tab==='myth')):slots.map(slot=>({id:'legend-'+slot,slot,name:ITEM_NAMES[slot][3]}));
      for(const item of items){
        const row=el('section','book-row');
        row.classList.toggle('unknown',!has(item.id));
        const info=el('div','ledger');
        info.append(el('strong','',item.name+' · '+SLOT_NAMES[item.slot]),el('small','',has(item.id)?'已收录':'未收录'));
        if(item.uniqueId)info.append(el('div','',UNIQUE_FLAVOR[item.id]));
        row.append(gearIcon(item,icon(symbol(item))),info);body.append(row);
      }
    }
  }
  root.append(buttons,body);render();return root;
}
