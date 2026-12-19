// Persistent, additive upgrades. Keep base rolls untouched for saves and comparisons.
export const myths=[
 ['chronos','时间支配者','trinket',{crit:12,aspd:20},'每 6 秒让全场敌人停滞 2 秒，首次接战立即触发。'],
 ['drake','灭世龙心','armor',{def:10},'每三次普攻召来龙息，造成 260% 攻击的全场伤害。'],
 ['infinity','无尽之刃','weapon',{atk:19},'每次暴击有 50% 概率触发二重暴击，伤害再翻倍。'],
 ['deathlord','死亡君主','head',{hp:96},'每次击杀召来两名骷髅，最多六名，每名每 1.5 秒追击 30% 攻击。'],
 ['worldtree','世界树之种','trinket',{crit:10,aspd:23},'每 4 秒回复 8% 生命并获得等量护盾。每次生长增加 2%，最多 16%。'],
 ['chaos','混沌王冠','head',{hp:100},'每次职业绝技附带下一职业的终阶攻击。骑士、狂战、术师、双刃依次循环。'],
 ['ragnarok','众神黄昏','weapon',{atk:20},'觉醒时连携另外三种职业绝技，各追加 180% 攻击的全场伤害。']
].map(([id,name,slot,baseStats,description],i)=>({id,name,slot,baseStats,description,icon:8+i,hooks:[]}));
export const myth=it=>it?.uniqueId?myths.find(m=>m.id===it.uniqueId):null;
export const gems=[
 ['红宝石','暴击伤害','critDmgPct',9],
 ['蓝宝石','冷却缩减','cdrPct',5],
 ['绿宝石','攻速','aspd',6],
 ['黄宝石','金币收益','goldPct',15],
 ['紫水晶','吸血','lifestealPct',4],
 ['钻石','攻击与生命','all',5]
];
export const gemText=g=>gems[g%6][1]+' +'+gemValue(g)+'%';
const gemValue=g=>gems[g%6][3]*(1+Math.floor(g/6));
const num=(n,max=1e8)=>Math.min(max,Math.max(0,Math.floor(Number(n)||0)));
const validGem=g=>Number.isInteger(g)&&g>=0&&g<30;
export function cleanForge(raw){
  return {ore:num(raw?.ore),shards:num(raw?.shards),claimed:!!raw?.claimed,city:num(raw?.city,3),
    recycle:num(raw?.recycle,3),stones:Array.from({length:30},(_,i)=>num(raw?.stones?.[i]))};
}
export function craftFields(it){
  const f={};
  if(num(it.plus))f.plus=num(it.plus,20);
  if(num(it.pity))f.pity=num(it.pity,4);
  if(it.locked===true)f.locked=true;
  if(validGem(it.socket))f.socket=it.socket;
  return f;
}
export function itemStats(it){
  const st=it?.stats||{};
  if(!it?.plus)return st;
  return Object.fromEntries(Object.entries(st).map(([k,v])=>[k,Math.round(v*(1+it.plus*.08)*10)/10]));
}
export function gemMods(eq){
  const mods={};
  for(const item of Object.values(eq)){
    const g=item?.socket;
    if(!validGem(g))continue;
    const key=gems[g%6][2];
    mods[key]=(mods[key]||0)+gemValue(g)/100;
  }
  return mods;
}
export const protectedItem=it=>!!(it.locked||it.setId||it.uniqueId||it.plus||it.pity||it.socket!=null);
export const yieldOre=it=>[2,4,8,16][it.rarity]+(it.plus||0)*2;
export function recycle(s,it){
  if(!s.forge||s.forge.recycle<=it.rarity||protectedItem(it))return false;
  s.forge.ore+=yieldOre(it);
  if(s.echo)s.echo.essence+=yieldOre(it);
  return true;
}
export function cost(it){
  const n=it.plus||0;
  return {gold:10*(n+1)**2,ore:1+Math.floor(n/3),chance:Math.min(100,Math.max(30,125-n*5)+(it.pity||0)*20)};
}
export function temper(s,it){
  const c=cost(it);
  if(it.plus>=20||s.gold<c.gold||s.forge.ore<c.ore)return null;
  s.gold-=c.gold;s.forge.ore-=c.ore;
  if(Math.random()*100>=c.chance){it.pity=(it.pity||0)+1;return false}
  it.plus=(it.plus||0)+1;delete it.pity;return true;
}
export function salvage(s,it){
  const i=s.inventory.indexOf(it);
  if(i===-1||it.locked)return false;
  s.inventory.splice(i,1);
  s.forge.ore+=yieldOre(it);
  if(it.socket!=null)s.forge.stones[it.socket]++;
  if(myth(it))s.forge.shards+=5;
  return true;
}
export function socket(s,it,g){
  const bag=s.forge.stones;
  if(g!==null){
    if(!validGem(g)||!bag[g]||it.socket===g)return false;
    bag[g]--;
  }
  if(it.socket!=null)bag[it.socket]++;
  if(g===null)delete it.socket;
  else it.socket=g;
  return true;
}
export function fuse(s,g){
  const bag=s.forge.stones;
  if(!validGem(g)||g>=24||bag[g]<3)return false;
  bag[g]-=3;bag[g+6]++;return true;
}
export function reroll(s,it,index,pool){
  if(it.locked||!it.affixes?.[index]||it.uniqueId||s.forge.ore<3)return false;
  const candidates=pool.filter(a=>!it.affixes.some(old=>a.key===old.key));
  if(!candidates.length)return false;
  const a=candidates[Math.floor(Math.random()*candidates.length)];
  s.forge.ore-=3;
  it.affixes[index]={key:a.key,value:Math.round(100*(a.min+Math.random()*(a.max-a.min)))/100};
  return true;
}
export function bossBounty(s){
  const f=s.forge;
  f.ore+=5;f.shards++;
  f.stones[Math.floor(Math.random()*6)]++;
  return Math.random()<.025?myths[Math.floor(Math.random()*myths.length)]:null;
}
