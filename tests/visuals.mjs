import assert from 'node:assert/strict';
import {jobs} from '../js/jobs.js';
import {newGame,computeDerived} from '../js/state.js';
import * as combat from '../js/combat.js';
import {advanceHits,clearHits,queueHit,drawHits} from '../js/impact.js';
import {advanceCues,cue,resetCues,receipt,collect} from '../js/cinema.js';
import {drawArts} from '../js/arts.js';

const labels=[],stack=[];
const c=new Proxy({
  globalAlpha:1,save(){stack.push(this.globalAlpha)},
  restore(){assert.ok(stack.length);this.globalAlpha=stack.pop()},
  measureText(text){return {width:String(text).length*13}},
  fillText(text,x,y){labels.push([text,x,y])}
},{
  get:(obj,k)=>obj[k]??((...args)=>{
    assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),String(k));
    return {addColorStop(){}};
  }),
  set(obj,k,v){
    if(k==='globalAlpha')assert.ok(v>=0&&v<=1);
    obj[k]=v;
    return true;
  }
});

const saved=Math.random;
try{
  Math.random=()=>.74;
  for(const id of Object.keys(jobs)){
    const s=newGame();
    s.job=id;s.floor=s.frontier=s.bestFloor=17;
    s.upgrades.hp=5000;s.upgrades.atk=50;s.autoSpirit=false;
    computeDerived(s);s.hero.hpNow=s.hero.maxHp;
    const events=[];
    combat.init(s,{onEvent:(type,p)=>events.push({type,...p})});
    // Backline volleys during the wind-up must not cancel the scored swing.
    for(let i=0;i<480&&!events.some(e=>e.ultimate);i++)combat.update(1/60);
    const fin=events.find(e=>e.ultimate);
    assert.ok(fin,id);
    assert.equal(fin.targets,3);
    const flanks=events.filter(e=>e.type==='splash'&&e.full);
    assert.equal(flanks.length,2);
    assert.ok(flanks.every(e=>e.dmg===fin.dmg&&e.delay===fin.contact));
    for(let n=0;n<fin.contact*60;n++)combat.update(1/60);
    assert.equal(combat.view.hero.anim.name,'atk',id);
    assert.equal(combat.view.hero.anim.ultimate,true);

    for(const fps of [30,60,144]){
      clearHits();resetCues();labels.length=0;
      queueHit(fin.type,fin);
      let count=0;
      const g={chill:0,spiritJob:id};
      for(let n=1;n<=Math.ceil(fps*1.4);n++){
        advanceCues(1/fps);
        advanceHits(1/fps,h=>{
          count++;
          assert.ok(n/fps>=fin.contact-1e-6&&n/fps<=fin.contact+1/fps+1e-6);
          assert.equal(h.targets,3);
          cue('art-'+id);cue('signature');cue('touch-'+id);
        });
        if(n===fps)cue('unleash');
        const dur=jobs[id].duration;
        const a={name:'atk',dur,t:Math.max(0,dur-n/fps),ultimate:true};
        for(const back of [true,false])drawArts(c,s,220,g,a,back);
        drawHits(c);
        assert.equal(stack.length,0);
        assert.equal(c.globalAlpha,1);
      }
      assert.equal(count,1);
      assert.ok(labels.some(([t])=>t==='×3'));
      assert.ok(labels.some(([t])=>t===jobs[id].art));
    }
  }
}finally{Math.random=saved}

resetCues();labels.length=0;
collect(10);collect(32);
receipt(c);
assert.equal(labels.length,0);
advanceCues(.31);receipt(c);
assert.deepEqual(labels.map(row=>row[0]),['+42']);
console.log('Four job contacts, area counts, render state, 30/60/144 Hz timing and merged rewards passed');
