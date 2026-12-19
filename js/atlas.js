// Each realm owns its expedition state. A monster keeps its origin even if the
// player selects a different portal while the wave is still in flight.
export const lands=[
 ['亡灵国度','葬钟巫王','安魂','光','暗','圣火净化','招魂借兵','聚集四魂会反扑。圣火净化残魂，招魂最多使四名亡者反戈。','魂灯'],
 ['熔火帝国','狱炉巨像','铸件','火','钢','守护炉车','超载冶炼','炉车积热铸件。超载翻倍产热，护甲耗尽则停炉修复。','炉心'],
 ['极寒废土','永冬之牙','里程','火','冰','添柴休整','穿越风雪','寒潮消耗篝火。火灭后敌人更强，添柴能恢复热量。','不灭薪火'],
 ['古神森林','千枝古神','古树','风','毒','追随萤火','深入荆棘','每六战遇到岔路。萤火引向灵树，荆棘捷径通往精英宝库。','古神种子'],
 ['血月王朝','猩红亲王','血契','血','光','白昼狩猎','月夜献祭','昼夜每六战轮换。白昼收集血瓶，入夜献祭换取血契。','赤月'],
 ['永恒王城','不朽狮王','城门','钢','雷','组装投石机','强攻外墙','筑造器械摧毁城防，强攻可直接破门，守军会反击。','王旗'],
 ['巨龙大陆','焚空之翼','龙蛋','冰','风','猎翼断尾','击碎龙角','击破双翼、龙尾和龙角孵化龙蛋。断翼压制攻击，断角破甲。','龙心'],
 ['机械神域','零号要塞','炮击','雷','钢','回收零件','架设炮塔','收集废铁建立最多三座炮塔。每座炮塔持续削弱敌军。','机核'],
 ['克苏鲁深渊','海底观测者','秘闻','水','暗','点灯静心','窥探禁典','窥探消耗理智，归零后畸变加剧。点灯能清醒并封存秘闻。','深海之眼'],
 ['时空裂隙','万劫守时人','回声','时','雷','记录残影','时间回溯','记录击杀，再回溯释放上一轮分身。分身同步攻击并积累回声。','沙漏'],
 ['诸神黄昏','天穹审判者','神权','光','雷','窃取雷霆','夺取圣盾','轮流挑战雷神与盾神。集齐一对神力夺取神权，单神祝福仍生效。','神格'],
 ['星海彼岸','吞星巨龙','星港','时','水','开辟航路','殖民星球','开拓航路后建立星港。每支出征的小队都能加快殖民。','星图']
];
export const ultimates=[
 ['亡者归来','召唤白骨护卫'],['熔金洪流','灼烧并破盾'],['封冻领域','延长战技冷却'],['噬魂藤蔓','抽取生命并召唤树卫'],
 ['绯夜饕宴','夺取觉醒能量，回复生命'],['王者号令','召来盾卫并重击'],['焚空龙息','连续喷吐五次'],
 ['脉冲火炮','消耗护盾并发射三枚炮弹'],['理智剥离','切断元素印记并消耗能量'],['昨日回溯','逆转部分伤势并延后援护'],
 ['坠天之槌','粉碎护盾并重击'],['星海塌缩','依次召来流星与星卫']
];
export const relicTraits=['剑魂 +30%','强攻伤害 +30%','敌人攻击 −12%','经验 +30%','战技吸血 4%','首领增伤 20%','伙伴伤害 +40%','战技冷却 −15%','金币 +45%','元素反应 +50%','开战护盾 12%','远征队效率 +25%'];
export const goals=[24,8,30,5,10,3,2,24,20,12,4,3];
export const tints={光:'#ffe583',暗:'#c097ff',火:'#ff9157',冰:'#83dcff',钢:'#ede7d4',风:'#a9ffb8',毒:'#a3ee53',血:'#ff7c98',雷:'#77bfff',水:'#68fadd',时:'#f0a6ff'};
export const reactions=[
 ['火冰','蒸汽爆破','穿透全场'],['雷水','连锁闪电','三段雷击'],['冰钢','碎冰','削甲 4 秒'],['火毒','瘴炎','持续燃烧'],
 ['光暗','日蚀','追充 35 能量'],['血暗','血潮','汲取 14% 生命'],['风火','火龙卷','全体灼烧'],['时雷','时停','冻结 2 秒'],
 ['钢雷','磁轨齐射','追击护卫'],['血光','赤色圣杯','护盾 22%'],['风毒','孢子风暴','全体易伤'],['时水','潮汐倒转','战技冷却 −2 秒']
];
export const pairing=(a,b)=>a&&b&&a!==b?reactions.findIndex(([pair])=>pair.includes(a)&&pair.includes(b)):-1;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const num=(n,max=1e12)=>Number.isSafeInteger(n)&&n>0?Math.min(n,max):0;
const pick=(n,max,d=-1)=>Number.isInteger(n)&&n>=0&&n<max?n:d;
export function atlas(raw){
  const a=raw||{},zones=list(lands.length,i=>{
    const p=a.zones?.[i]||{};
    return {kills:num(p.kills),wins:num(p.wins),progress:num(p.progress,goals[i]),route:pick(p.route,2),
      x:num(p.x,[4,5,8,0,12,11,6,9,10,4,1,4][i]),y:num(p.y,[4,3,0,100,0,3,2,3,4,4,1,7][i]),event:num(p.event,2)};
  });
  return {zones,lock:pick(a.lock,12),cursor:pick(a.cursor,12,0),pursue:pick(a.pursue,36),auto:a.auto!==false,
    relics:[...new Set((Array.isArray(a.relics)?a.relics:[]).filter(i=>pick(i,12)>=0&&zones[i].wins))].slice(0,2),
    squads:list(4,i=>{
      const q=a.squads?.[i];
      return {world:pick(q?.world,12,(i*3+1)%12),job:pick(q?.job,4,i),pinned:pick(q?.pinned,36),mates:list(2,k=>pick(q?.mates?.[k],36)),
        follow:q?.follow!==false,
        ticks:Number.isFinite(q?.ticks)?Math.max(0,Math.min(q.ticks,59.999)):0,trips:num(q?.trips),pause:!!q?.pause};
    }),mixes:list(reactions.length,i=>num(a.mixes?.[i]))};
}
export const worldOf=i=>i<33?-1:i<57?Math.floor((i-33)/2):i<105?Math.floor((i-57)/4):(i-105)*2;
export function current(s){
  const a=s.atlas,t=s.tome.teach;
  if(s.pilot.enabled){
    if(s.eternal.mode==='study'&&t>=57){
      const w=worldOf(t);
      return t>=105&&a.zones[w].wins>a.zones[w+1].wins?w+1:w;
    }
    if(a.pursue>=12)return Math.floor((a.pursue-12)/2);
  }
  return a.lock>=0?a.lock:a.cursor;
}
export const owns=(s,i)=>s.atlas.relics.includes(i);
export function route(i,p){
  if(p.route>=0)return p.route;
  return +[p.y<3,p.y<2&&p.x<3,p.x>=3,p.progress%2===1,p.kills%12>=6,p.y>=2||p.x>=7,
    !!(p.x&2),p.x>=3,p.x<=6,p.x>=4&&!p.y,!p.y,p.x>=4][i];
}
export function condition(i,p){
  const {x,y,kills:k}=p;
  return ['亡魂 '+x+' · 友军 '+y,'炉温 '+x+'/6 · 破损 '+y+'/3','篝火 '+x+'/8 · '+(k%10>=7?'暴雪':'晴夜'),
    '距岔路 '+(6-k%6)+' 战 · 宝库 '+y,(k%12>=6?'月夜':'白昼')+' · 血瓶 '+x,
    '城防 '+(12-x)+' · 器械 '+y,'翼尾角 '+[1,2,4].map(n=>x&n?'◆':'◇').join('')+' · 破坏 '+y+'/3',
    '废铁 '+x+' · 炮塔 '+y+'/3','理智 '+(10-x)+'/10 · 畸变 '+y,'记录 '+x+'/4 · 分身 '+y,
    '雷霆 '+x+' · 圣盾 '+y,'航路 '+x+'/4 · 驻军 '+y][i];
}
export function status(i,p){
  return p.progress>=goals[i]?'下位首领 · '+lands[i][1]:lands[i][2]+' '+p.progress+'/'+goals[i]+'　'+condition(i,p);
}
export const omens=['','流星雨 · 双倍金币','古老祭坛 · 目标加速'];
// Apply mechanics before the encounter is costed, both live and away.
export function invade(s,m){
  const i=current(s),p=s.atlas.zones[i],r=route(i,p),{x,y,kills:k}=p;
  m.land=i;m.path=r;
  const hp=[x>=3&&r?1.35:1-y*.04,1,(!x&&k)?1.25:1,k%6===5&&r?1.4:1,1,
    1.15-.05*y,x&4?.8:1,1-.08*y,1-.04*y,y?.72:1,x?.85:1,1-.03*y][i];
  const atk=[1,1+.05*y,x?.95:1.1,1,k%12>=6?1.15:1,r?1.16:1,x&1?.75:1,1,1+.12*y,1,y?.73:1,1][i];
  const treasure=i===3&&k%6===5&&r||i===4&&k%12>=6&&r;
  m.secret=!!(m.isBoss&&p.progress>=goals[i]);
  if(m.secret){m.name=lands[i][1];m.tags.push('界主')}
  // Returning sovereigns grow with the number of victories in this realm.
  const rank=m.secret?Math.log2(1+p.wins):0;
  m.hp=Math.max(1,Math.round(m.hp*Math.max(.5,hp)*(m.secret?1.24+.08*rank:1)));
  m.atk=Math.max(1,Math.round(m.atk*atk*(owns(s,2)?.88:1)));
  m.gold=Math.round(m.gold*(p.event===1?2:1)*(treasure?3:1)*(m.secret?4+rank:1)*(owns(s,8)?1.45:1));
  m.xp=Math.round(m.xp*(owns(s,3)?1.3:1));
}
// World routes have two manual stances and an adaptive default. Even a
// single fixed stance can eventually complete its objective.
export function advanceZone(i,p,r,match,squads){
  const k=++p.kills,boost=Number(match),before=p.progress;
  switch(i){
    case 0:
      p.x++;
      if(r&&p.y<4){p.x--;p.y++;p.progress++}
      else if(!r||p.x>=4){p.progress+=p.x+boost;p.x=0;if(!r)p.y=Math.max(0,p.y-1)}
      break;
    case 1:
      if(p.y===3){p.y=0;break}
      p.x+=1+r+boost;p.y=r?p.y+1:Math.max(0,p.y-1);
      if(p.x>=6){p.x-=6;p.progress++}break;
    case 2:
      if(!r||!p.x){p.x=Math.min(8,p.x+3+boost);p.progress++}
      else{p.x=Math.max(0,p.x-(k%10>=8?3:2));p.progress+=3+boost}break;
    case 3:
      if(k%6===0){p.progress+=1+r+boost;p.y+=r}break;
    case 4:
      if(k%12<6)p.x=Math.min(12,p.x+1+boost);
      else if(p.x){p.x--;p.progress+=1+r}break;
    case 5:
      if(!r&&p.y<3)p.y++;
      p.x+=1+r+boost+(k%3===0?p.y*2:0);
      if(p.x>=12){p.x=0;p.progress++;p.y=0}break;
    case 6:
      p.y+=1+boost;
      if(p.y>=3){p.y=0;p.x|=(r?[4,2,1]:[1,2,4]).find(bit=>!(p.x&bit))||0}
      if(p.x===7){p.progress++;p.x=0}break;
    case 7:
      if(p.x>=3&&p.y<3&&(r||p.x>=6)){p.x-=3;p.y++}
      else p.x=Math.min(9,p.x+2-r+boost);
      p.progress+=p.y;break;
    case 8:
      if(r&&p.x<10){p.x=Math.min(10,p.x+3);p.progress+=2+boost;if(p.x===10)p.y=Math.min(4,p.y+1)}
      else{p.x=Math.max(0,p.x-4);p.y=Math.max(0,p.y-1);p.progress++}break;
    case 9:
      if(p.y){p.y--;p.progress+=1+boost}
      else if(p.x>=4||r&&p.x){p.y=p.x;p.x=0}
      else p.x=Math.min(4,p.x+1+boost);break;
    case 10:
      if(k%3===0||boost&&k%2===0){
        if(p.x)p.y=1;else if(p.y)p.x=1;else if(r)p.y=1;else p.x=1;
        if(p.x&&p.y){p.progress++;p.x=p.y=0}
      }break;
    case 11:
      if(p.x<4)p.x=Math.min(4,p.x+1+boost);
      else p.y+=1+r+squads;
      if(p.y>=8){p.progress++;p.x=p.y=0}break;
  }
  if(p.event===2&&p.progress>before)p.progress++;
  p.progress=Math.min(goals[i],p.progress);
  if(k%12===0)p.event=1+Math.floor(Math.random()*2);
  else if(k%12===4)p.event=0;
}
