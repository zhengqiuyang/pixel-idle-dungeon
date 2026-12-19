import {chapters,chapter} from './chapters.js';

import {lands,tints,current,worldOf,goals,advanceZone,pairing,owns} from './atlas.js';

const stars=[
 ['sol','曜','日轮骑士','护盾','光','拂晓圣锤'],['bone','伊芙','招魂师','崩解','暗','骸骨敕令'],
 ['forge','戈林','铸火匠','破军','钢','裂砧'],['cinder','焰舞','熔火舞姬','灼烧','火','流火回旋'],
 ['winter','雪弥','霜语者','冻结','冰','冰晶棺'],['hunt','白羽','雪原猎手','追击','风','猎风箭'],
 ['leaf','露露','花灵','治愈','风','森之息'],['oak','格鲁','菌木守卫','迟滞','毒','寄生荆棘'],
 ['rose','绯萝','红蔷薇','汲取','血','血棘绽放'],['scythe','镰','月蚀使','斩杀','暗','殷红帷幕'],
 ['bastion','罗兰','狮盾卫士','护盾','钢','百战壁垒'],['regent','塞拉','流亡女王','蓄能','光','王之敕令'],
 ['wyrm','翎','龙语猎手','穿透','风','风龙息'],['pyre','雷德','焚翼龙骑','灼烧','火','红莲坠'],
 ['gear','缇娜','机械师','追击','雷','超频连射'],['brass','黄铜','蒸汽机兵','破军','钢','过载重拳'],
 ['iris','奥莉','深渊之眼','崩解','暗','虚妄之瞳'],['tide','鲨齿','潮汐猎人','迟滞','水','捕鲸索'],
 ['sand','沙漏','时空术士','蓄能','时','逆转时针'],['glass','银镜','镜中剑客','追击','时','镜像剑阵'],
 ['storm','芙蕾雅','雷翼战姬','穿透','雷','天穹雷枪'],['rune','渡鸦','独眼神王','护盾','光','圣域'],
 ['north','星野','星海领航员','冻结','水','潮汐星环'],['lyra','莉拉','行星歌者','治愈','时','银河颂歌']
];
export const allies=[
 ['vera','薇拉','秘法使',0,21,'灼烧'],['irene','艾琳','圣愈者',0,23,'治愈'],['kai','凯','影刃',0,25,'斩杀'],
 ['wight','莫尔','亡誓骑士',5,2,'护盾'],['ranger','芙蕾','绿林猎手',10,3,'穿透'],['smith','奥恩','熔炉卫士',15,7,'灼烧'],
 ['frost','希瓦','冰冠女巫',20,10,'冻结'],['countess','莉薇','血月伯爵',25,12,'汲取'],['lance','莱恩','圣翼枪骑',30,16,'蓄能'],
 ['void','诺克斯','占星师',35,19,'崩解'],['engineer','米娅','机弩师',55,28,'破军'],['ronin','凛','雷切剑客',75,22,'追击'],
 ...stars.map(([id,name,job,kind],i)=>[id,name,job,-1,i,kind])
];
export const slots=['强攻','牵制','守御'];
export const unitIds=allies.map(r=>r[0]);
const book=[
 ['葬魂斩','斩杀'],['幽魂锁','迟滞'],['白骨壁垒','护盾'],
 ['翠矢齐发','穿透'],['荆棘牢笼','破军'],['古树回春','治愈'],
 ['熔岩喷涌','灼烧'],['炎枪破阵','崩解'],['涅槃之火','汲取'],
 ['冰棱风暴','穿透'],['永冻锁链','冻结'],['冰晶守护','护盾'],
 ['绯月收割','汲取'],['蝠群夜袭','迟滞'],['献血圣杯','治愈'],
 ['天罚剑雨','穿透'],['圣裁长枪','破军'],['黎明祝祷','蓄能'],
 ['星核爆裂','追击'],['虚空吞噬','崩解'],['日蚀结界','护盾']
];
export const perks={斩杀:'半血以下双倍伤害',灼烧:'追加 3 秒燃烧',冻结:'冻结 1.3 秒',迟滞:'推迟敌人下一击',
 治愈:'恢复 16% 生命',护盾:'获得 18% 护盾',汲取:'吸取 9% 生命',蓄能:'觉醒能量 +25',穿透:'全体受击',
 破军:'清除护卫，首领增伤',崩解:'目标后续 4 秒承伤 +30%',追击:'追加两次追击'};
const masters=['秘法雷鸣','圣莲净界','残月刃','亡誓战旗','风矢贯星','地心熔锤','绝零时刻','鲜血之誓','圣翼号令','引力坍缩','连弩阵地','惊雷三闪'];
export const affinity=[...'雷光暗暗风火冰血光时钢雷',...stars.map(x=>x[4])];
const secrets=['亡灵天灾','极昼冰河','万剑归宗','神机千变','时间停止','世界终焉'];
const domain=[
 '镇魂剑 葬钟 黄泉引渡 冥府之门','炎刃 炉火禁锢 熔金甲 火山觉醒','冰河刺 寒潮 霜花 极星坠',
 '毒孢 落叶风 兰露 神木牢笼','饮血剑 猩红烙印 月下复苏 血海','破阵戟 攻城锤 盾墙 皇城圣光',
 '逆鳞 龙威 风翼 龙焰天陨','电弧 电磁锁 铜墙 雷暴弹幕','黑潮 深渊凝视 海雾 末日漩涡',
 '时针刃 静止 秒针回拨 星轨重叠','雷锤 众神枷锁 英灵阵 神罚','流星雨 星海引力 星云庇护 群星坠落'
];
const kinds=['穿透 灼烧 斩杀 追击 汲取 破军','迟滞 冻结 崩解','治愈 护盾 蓄能'].map(v=>v.split(' '));
const glyphs=[0,6,1,4,8,12,10,13,18,19,16,21,26,27,28,31,32,35,34,33,9,41,36,37,20,22,23,15,40,42,38,43,44,46,45,47,50,49,48,52,14,3,2,51,55,54,53,52,7,17,33,41,49,55];
export const spells=book.concat(allies.map((a,i)=>[masters[i]||stars[i-12][5],a[5]]),
  domain.flatMap((row,z)=>row.split(' ').map((name,j)=>{
    const slot=j<3?j:z%3;
    return [name,kinds[slot][(z+j)%kinds[slot].length],slot,lands[z][3+(j%2)]];
  })),secrets.map((name,j)=>[name,['穿透','冻结','追击','蓄能','迟滞','崩解'][j],[0,1,0,2,1,0][j],'暗冰钢雷时时'[j]]))
  .map(([name,kind,slot,element],i)=>{
    element??=i<21?'暗暗钢风毒风火火火冰冰冰血暗血光钢光时暗光'[i]:affinity[i-21];
    slot??=i<21?i%3:i<33?[0,2,0,2,0,0,1,2,2,1,1,0][i-21]:Math.max(0,kinds.findIndex(row=>row.includes(kind)));
    return {i,name,kind,element,slot,tone:tints[element],icon:i<21?i:i<33?allies[i-21][4]:i<57?glyphs[4*worldOf(i)+(i%2?0:1)]:glyphs[i-57]};
  });
export const lesson=i=>i<21?chapters[Math.floor(i/3)].name+(i%3===2?' · 首领':' · 狩猎'):i<57?allies[i-21][1]+' · 默契 60':
 i<105?lands[worldOf(i)][0]+' · '+((i-57)%4===3?'击败界主':'每 8 敌一卷，追踪优先'):
 [lands[worldOf(i)][0],lands[worldOf(i)+1][0]].join(' ＋ ')+' · 两界各胜一次';
export const grade=n=>n?1+Math.floor(Math.log2(n)):0;
export const level=(s,i)=>1+Math.floor(Math.sqrt(s.tome.favor[i]/60));
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const int=n=>Number.isSafeInteger(n)&&n>0?n:0;
export function library(a={}){
  const pages=list(spells.length,i=>int(a?.pages?.[i]));
  return {pages,branch:list(spells.length,i=>a?.branch?.[i]===1?1:0),favor:list(allies.length,i=>int(a?.favor?.[i])),dry:list(7,i=>int(a?.dry?.[i])%18),
    pins:list(3,k=>{const i=a?.pins?.[k];return Number.isInteger(i)&&pages[i]&&spells[i]?.slot===k?i:-1}),
    teach:Number.isInteger(a?.teach)&&spells[a.teach]?a.teach:-1,
    casts:list(spells.length,i=>int(a?.casts?.[i])),rotate:a?.rotate!==false};
}
export function recruit(s,cleared=0){
  for(const [id,,,floor] of allies.slice(3,12)){
    if(cleared===floor||s.bestFloor>floor||floor<=35&&(s.eternal.souls[floor/5-1]>=10||s.echo.wins[floor/5-1])){
      s.party.unlocked[id]=true;
      s.party.levels[id]=level(s,unitIds.indexOf(id));
    }
  }
}
export const presets=[
 ['碎冰阵',[6,10,11],'冰钢','碎冰追击 · 对冻结目标增伤 50%'],
 ['血月盟',[7,1,3],'血光','每次战技回复 8% 生命'],
 ['时雷阵',[0,11,9],'时雷','战技冷却 −25%'],
 ['蒸汽团',[14,26,27],'雷钢','破军 · 对首领增伤 40%'],
 ['毒蔷薇',[18,19,20],'风毒','战技穿透全场'],
 ['星海诗篇',[32,34,35],'时水','战技额外蓄能 20']
];
export const lineup=s=>s.party.active.map(id=>unitIds.indexOf(id));
export const synergy=team=>presets.findIndex(([,ids])=>ids.every(i=>team.includes(i)));
export const captain=i=>['战技伤害 +20%','战技冷却 −12%','开战护盾 12%'][i%3];
export const awakened=(s,i)=>s.tome.favor[i]>=600;
export const weapon=(s,i)=>s.tome.favor[i]>=180;
export const evo=(s,i)=>s.tome.pages[i]>=4?s.tome.branch[i]?2:1:0;
export const cooldown=(s,x,team=lineup(s))=>[5,7,10][x.slot]*(synergy(team)===2?.75:1)*(team[0]%3===1?.88:1)*(owns(s,7)?.85:1)*(evo(s,x.i)===2?.7:1);
export function formation(s){
  const {active,unlocked}=s.party;
  if(!s.tome.rotate||!s.pilot.enabled||!s.pilot.party)return;
  const boss=s.floor%5===0,defense=s.echo.train&&s.echo.reason===1;
  const a=s.atlas,w=current(s),t=s.tome.teach;
  const mentor=t>=21&&t<57?t-21:-1;
  const fits=i=>lands[w].slice(3,5).includes(affinity[i]);
  const available=presets.filter(([,ids])=>ids.every(i=>unlocked[unitIds[i]]));
  const preferred=available.find(([,ids])=>ids.filter(fits).length>=2);
  const locals=[12+w*2,13+w*2].filter(i=>unlocked[unitIds[i]]);
  const picks=!a.auto?[]:defense?[7,1,3,6]:preferred?preferred[1]:locals.length?[...locals,...affinity.flatMap((_,i)=>fits(i)?[i]:[])]:[];
  const priority=[mentor,...picks,...(defense?[1,3,6]:boss?[6,11,10,2,8,3,1]:[4,9,5,0,7,8,1]),...unitIds.keys()];
  const roster=[...new Set(priority)].map(i=>unitIds[i]).filter(id=>id&&unlocked[id]).slice(0,3);
  if(active.join()!==roster.join())s.party.active=roster;
}
export function deck(s,boss=s.floor%5===0){
  const b=s.tome,defend=s.echo.train&&s.echo.reason===1;
  const team=lineup(s),elements=team.map(i=>affinity[i]),w=current(s);
  const pinned=b.pins.map(i=>spells[i]?.element).filter(Boolean);
  const tact=s.pilot.enabled&&s.atlas.auto;
  return b.pins.map((pin,k)=>{
    if(pin>=0)return pin;
    let top=0,id=-1;
    for(const x of spells){
      if(k!==x.slot||!b.pages[x.i])continue;
      const combo=tact&&[...pinned,...elements].some(e=>pairing(e,x.element)>=0);
      const score=(combo?4:0)+(tact&&lands[w].slice(3,5).includes(x.element)?2:0)+(x.i>=105?3:0)+
        (team.includes(x.i-21)?2:0)+grade(b.pages[x.i])+(x.i>=21?1:0)+(defend?['护盾','治愈','冻结']:boss?
        ['崩解','斩杀','破军','追击']:['穿透','蓄能','灼烧']).includes(x.kind)*3;
      if(score>top){top=score;id=x.i}
    }
    if(id>=0)pinned.push(spells[id].element);
    return id;
  });
}
// Reserve explicit captains before filling vacancies. The main formation
// always owns its members, including when it switches for the next boss.
export const missions=['寻卷','采矿','开拓','修行'];
export function crews(s){
  const used=new Set(lineup(s)),qs=s.atlas.squads;
  const free=i=>i>=0&&!used.has(i)&&s.party.unlocked[unitIds[i]];
  const groups=qs.map(q=>{
    if(q.pause)return [];
    return [q.pinned,...q.mates].filter(i=>{
      if(!free(i))return false;
      used.add(i);return true;
    });
  });
  // Spread scouts around before assigning a second or third member.
  for(let slot=0;slot<3;slot++)qs.forEach((q,j)=>{
    const team=groups[j];
    if(q.pause||team.length>slot)return;
    const score=i=>Number(lands[q.world].slice(3,5).includes(affinity[i]))*4+
      Number(team.some(k=>pairing(affinity[k],affinity[i])>=0))*2+Number(awakened(s,i));
    let best=-1,value=-1;
    unitIds.forEach((_,i)=>{if(free(i)&&score(i)>value){value=score(i);best=i}});
    if(best>=0){team.push(best);used.add(best)}
  });
  return groups;
}
export function pace(s,q,team){
  if(!team.length)return 0;
  const home=team.filter(i=>lands[q.world].slice(3,5).includes(affinity[i])).length;
  const match=team.some(i=>pairing(affinity[team[0]],affinity[i])>=0);
  return (.6+team.length*.24+home*.14+(match?.3:0)+team.filter(i=>weapon(s,i)).length*.05+team.filter(i=>trained(s.empire,i)===3).length*.2)*(owns(s,11)?1.25:1);
}
import {passage,sortie,trained,apprentice} from './empire.js';
export function dispatch(s,seconds,notify=()=>{}){
  if(!(seconds>0))return;
  passage(s,seconds,allies);
  const groups=crews(s),b=s.tome;
  s.atlas.squads.forEach((q,j)=>{
    const team=groups[j];
    if(!team.length)return;
    q.ticks+=seconds*pace(s,q,team);
    const runs=Math.floor((q.ticks+1e-9)/60);
    if(!runs)return;
    q.ticks=Math.max(0,q.ticks-runs*60);
    for(let n=0;n<runs;n++){
      const z=q.world,p=s.atlas.zones[z];
      q.trips++;
      sortie(s,team,j);
      if(q.job===0){
        const base=57+z*4,t=b.teach;
        const id=t>=base&&t<base+3?t:[base,base+1,base+2].sort((a,c)=>b.pages[a]-b.pages[c])[0];
        if(!b.pages[id]++)notify({name:spells[id].name,i:id});
        finishStudy(s,id);
      }else if(q.job===1)s.forge.ore+=3+team.length;
      else if(q.job===2)p.progress=Math.min(goals[z],p.progress+team.length);
      else s.echo.essence+=18+team.length*6;
      if(q.follow&&s.atlas.auto&&s.pilot.enabled){
        // Only change destination after the current commission is settled.
        if(q.job===0){
          const t=b.teach;
          const cost=z=>b.pages.slice(57+z*4,60+z*4).reduce((v,n)=>v+Math.min(n,4),0);
          const best=lands.map((_,i)=>i).sort((a,b)=>cost(a)-cost(b))[0];
          q.world=t>=57&&t<105&&(t-57)%4!==3?worldOf(t):cost(best)<12?best:current(s);
        }else if(q.job===2){
          const need=i=>s.atlas.zones[i].progress<goals[i];
          const target=current(s);
          const next=lands.findIndex((_,i)=>need(i));
          q.world=need(target)||next<0?target:next;
        }else q.world=current(s);
      }
    }
    for(const i of team){
      const was=b.favor[i];
      b.favor[i]+=runs*(q.job===3?12:4);
      const earned=Number(was<60&&b.favor[i]>=60)+Math.floor(b.favor[i]/300)-Math.floor(was/300);
      if(earned){
        if(!b.pages[21+i])notify({name:spells[21+i].name,i:21+i});
        b.pages[21+i]+=earned;finishStudy(s,21+i);
      }
      if(i>=3)s.party.levels[unitIds[i]]=level(s,i);
    }
  });
}
function finishStudy(s,i){
  if(s.tome.teach!==i)return;
  s.tome.teach=-1;
  if(s.eternal.mode==='study'){s.eternal.mode='smart';s.eternal.returning=true}
}
function conquer(s,m,learn,notify){
  const a=s.atlas,i=m.land,p=a.zones[i],base=57+i*4,t=s.tome.teach;
  const aligned=lineup(s).some(j=>lands[i].slice(3,5).includes(affinity[j]));
  advanceZone(i,p,m.path,aligned,i===11?crews(s).filter(x=>x.length).length:0);
  const join=j=>{
    const [id,name]=allies[j];
    if(!s.party.unlocked[id]){s.party.unlocked[id]=true;s.party.levels[id]=1;notify({name,joined:true})}
    if(a.pursue===j)a.pursue=-1;
  };
  if(p.kills>=8)join(12+i*2);
  if(p.kills%8===0)learn(t>=base&&t<base+3?t:base+(p.kills/8-1)%3);
  if(!m.secret)return;
  p.wins++;p.progress=p.x=p.y=0;
  learn(base+3);
  join(13+i*2);
  if(p.wins<=a.zones[i^1].wins)learn(105+Math.floor(i/2));
  if(p.wins===1&&a.relics.length<2&&!owns(s,i))a.relics.push(i);
  if(a.lock<0&&s.pilot.enabled&&a.auto){
    const least=Math.min(...a.zones.map(z=>z.wins));
    for(let n=1;n<=12;n++){
      const j=(i+n)%12;
      if(a.zones[j].wins===least){a.cursor=j;break}
    }
  }
  notify({name:lands[i][1],victory:true});
}
export function study(s,m,notify=()=>{}){
  const b=s.tome,z=chapter(s.floor).i;
  if(!b)return;
  const learn=i=>{
    if(!b.pages[i]++)notify({i,name:spells[i].name});
    finishStudy(s,i);
  };
  if(m.land!=null)conquer(s,m,learn,notify);
  if(m.isBoss){learn(z*3+2);recruit(s,s.floor)}
  else if(++b.dry[z]>=18||s.eternal.zone[z]===3||Math.random()<.035){
    b.dry[z]=0;
    const base=z*3;
    learn(b.teach===base||b.teach===base+1?b.teach:base+Number(b.pages[base]>b.pages[base+1]));
  }
  for(let i=0;i<allies.length;i++){
    const id=unitIds[i];
    if(!s.party.unlocked[id])continue;
    const before=b.favor[i];
    if(s.party.active.includes(id))apprentice(s.empire,i,m.isBoss?6:1);
    b.favor[i]+=s.party.active.includes(id)?(m.isBoss?10:3):1;
    if(before<60&&b.favor[i]>=60||Math.floor(before/300)<Math.floor(b.favor[i]/300))learn(i+21);
    if(i>=3)s.party.levels[id]=level(s,i);
  }
}
export function studyRoute(s,front){
  const i=s.tome.teach;
  if(i<0||i>=21)return front;
  const z=Math.floor(i/3);
  return Math.min(front,z*5+(i%3===2?5:1+s.eternal.zone[z]%4));
}
export function supportRate(s){
  const team=s.party.active.reduce((v,id)=>{
    const i=unitIds.indexOf(id);
    return v+(i<3?.36:.47+level(s,i)*.035);
  },0);
  const ids=lineup(s),cast=deck(s),elements=[...ids.map(i=>affinity[i]),...cast.map(i=>spells[i]?.element)];
  const combo=elements.some(a=>elements.some(b=>pairing(a,b)>=0));
  return team*(owns(s,6)?1.4:1)+(combo?.6:0)+(synergy(ids)>=0?.5:0)+
    cast.reduce((v,id)=>v+(id<0?0:(2.4+.27*grade(s.tome.pages[id])+(evo(s,id)===1?1:0)+(id>=105?3:0))/cooldown(s,spells[id],ids)),0);
}
