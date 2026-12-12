// Exécution locale avec Node.js, sans dépendance.
const assert=require('node:assert/strict');
require('../sim.js');
require('../rules.js');
const G=globalThis.FD;
const total=+(process.argv[2]||900);
const bag=[];
let different=new Set();
const types={INC:0,SACK:0,INT:0,FUMBLE:0,TFL:0};
let blocks=0;let plays=new Set(),passes=0,coverage=0;
for(let i=0;i<total;i++){
  const f=i%6,p=Math.floor(i/6)%6,seed=(i*2083191197)>>>0;
  const spot=i%13===0?1+i%10:i%7===0?87:25;
  plays.add(f+'-'+p);
  const result=G.simulate(f,p,seed,spot);
  const {finish:r,frames,run,hits}=result;
  assert.ok(r.type in types);
  types[r.type]++;
  const first=frames[0].players;
  const middle=frames[Math.floor(frames.length/2)].players;
  assert.equal(first.length,22);
  assert.equal(first.filter(p=>p.def).length,11);
  assert.ok(middle.every(a=>Number.isFinite(a.x+a.y)));
  assert.ok(middle.slice(8,11).some((a,j)=>a.y-first[8+j].y>.5));
  assert.ok(middle.slice(0,5).some((a,j)=>Math.abs(a.y-first[j].y)+Math.abs(a.x-first[j].x)>.03));
  assert.equal(first[r.id].def,r.type!=='INC'||r.pass==='PBU');
  assert.ok(run?['TFL','FUMBLE'].includes(r.type):['SACK','INT','FUMBLE','INC'].includes(r.type));
  assert.ok(spot+r.delta>=0&&spot+r.delta<100);
  if(!['INT','INC'].includes(r.type))assert.ok(r.delta<0);
  if(p===2){
    const assignments=first.filter(d=>d.def&&d.mark>=0);
    assert.equal(assignments.length,5);
    assert.deepEqual(assignments.map(d=>d.mark).sort((a,b)=>a-b),[6,7,8,9,10]);
    for(const d of assignments.filter(x=>x.mark>=8)){
      assert.ok(d.i>=11+G.fronts[f].dl+G.fronts[f].lb);
      assert.equal(middle[d.i].mark,d.mark);
      if(!run){
        const frame=frames[Math.floor(.79*60)].players;
        assert.ok(Math.hypot(frame[d.i].x-d.x,frame[d.i].y-d.y)>.1);
        coverage++;
      }
    }
  }
  if(result.passInfo){
    passes++;
    assert.ok(['INT','INC'].includes(r.type));
    assert.ok(frames.filter(f=>f.air).length>=34);
    assert.ok(frames.every(f=>f.carrier===-1||f.carrier===5||f.carrier>=11));
  }else assert.ok(!['INT','INC'].includes(r.type));
  if(r.type==='INC'){
    assert.equal(r.delta,0);assert.equal(frames.at(-1).carrier,-1);
    assert.ok(['PBU','MISS','DROP'].includes(r.pass));
  }
  if(r.type==='INT'||r.type==='FUMBLE')assert.equal(frames.at(-1).carrier,r.id);
  if(r.type==='SACK'||r.type==='TFL')assert.equal(frames.at(-1).players[run?6:5].stance,3);
  blocks+=hits.filter(h=>!h.big).length;
  different.add(middle.map(a=>a.x.toFixed(3)).join(','));
  if(spot===25)bag.push({...result,frames:[],hits:[]});
}
assert.equal(different.size,total);
assert.equal(plays.size,36);
assert.ok(passes>total*.28);
console.log('Combinaisons',plays.size,'Lancers',passes,'Marquages C0 des WR',coverage);
assert.ok(blocks>total);
assert.ok(Object.values(types).every(n=>n>0));
const sample=G.simulate(2,1,4321);
assert.deepEqual(sample.frames,G.simulate(2,1,4321).frames);
console.log('Jeux',total,types,'Contacts OL',blocks);
const stats={snaps:0,punts:0,drives:0,fg:0,score:0,safety:0};
let max=0,empty=0;
Math.random=G.rng(94187844);
// Les deux demies commencent par un envoi sans jeu, XP ou temps écoulé.
for(const receive of [false,true]){
  const g=G.fresh(receive);
  for(const half of [1,3]){
    const ko=half===1?receive:!receive;
    if(half===3){
      Object.assign(g,{phase:'result',q:2,clock:0,down:4,next:'punt',spot:6,line:35});
      G.advance(g);
      assert.equal(g.phase,'interval');assert.equal(g.next,'kickoff');
      G.advance(g);
    }
    assert.equal(g.phase,'kickoff');assert.equal(g.next,ko?'ko':'call');
    assert.equal(g.clock,900);assert.equal(g.q,half);
    assert.equal(g.down,1);assert.equal(g.stats.punts,0);assert.equal(g.stats.points,0);
    G.advance(g);
    assert.equal(g.phase,ko?'offense':'call');
    if(ko){
      assert.equal(g.report.clock0,900);assert.equal(g.report.q0,half);
      assert.ok(g.report.start>=25&&g.report.start<=33);
    }else{
      assert.equal(g.spot,25);assert.equal(g.line,35);assert.equal(g.clock,900);
    }
  }
}
// Un placement à la fin d’un quart ne déclenche jamais deux envois.
for(const q of [1,2,3,4]){
  const g=G.fresh(false);
  Object.assign(g,{q,clock:0,phase:'offense',next:'kickoff'});
  G.advance(g);
  if(q===4){assert.equal(g.phase,'final');continue}
  assert.equal(g.phase,'interval');
  G.advance(g);assert.equal(g.phase,'kickoff');
  G.advance(g);assert.equal(g.phase,q===2?'offense':'call');
}
for(let i=0;i<300;i++){
  let g=G.fresh(),n=0;
  const q=new Set(),seen=new Set();
  while(g.phase!=='final'){
    assert.ok(++n<500);
    q.add(g.q);
    const t=(4-g.q)*900+g.clock;
    if(g.phase==='call'){
      assert.ok(g.down>=1&&g.down<=3&&g.spot>=1&&g.spot<100&&g.line>g.spot);
      const x=bag[Math.floor(Math.random()*bag.length)];
      const d=g.down;
      const spot=g.spot;
      const s=x.finish;
      const delta=G.clamp(s.delta,-spot,99-spot);
      G.settleDefense(g,{...x,finish:{...s,delta,safety:spot+delta<=0&&s.type!=='FUMBLE'}});
      if(s.type==='INT'||s.type==='FUMBLE')assert.equal(g.next,'ko');
      if(g.next==='call'){assert.equal(g.down,d+1);assert.ok(g.spot<spot||s.type==='INC'&&g.spot===spot)}
    }else if(g.phase==='punt'){
      assert.equal(g.down,4);
      G.finishPunt(g);
      assert.ok(g.ourBall>0&&g.ourBall<100);
    }else{
      const before=g.score,phase=g.phase,upNext=g.next,punts=g.stats.punts;
      G.advance(g);
      if(phase==='kickoff'){
        assert.equal(g.stats.punts,punts);
        assert.equal(g.phase,upNext==='ko'?'offense':'call');
        if(g.phase==='call')assert.equal((4-g.q)*900+g.clock,t);
      }
      if(phase==='offense'&&upNext==='kickoff'&&g.phase!=='interval'&&g.phase!=='final'){
        assert.equal(g.phase,'kickoff');assert.equal(g.next,'call');
      }
      if(g.phase==='offense'){
        seen.add(g.report.kind);
        assert.ok(['punt','int','lost','miss','downs','fg','expired'].includes(g.report.kind));
        assert.equal(g.score-before,g.report.kind==='fg'?3:0);
        assert.equal(g.next,g.report.kind==='fg'?'kickoff':'call');
        assert.ok(g.report.text?.length);
      }
    }
    assert.ok(g.clock<=900&&g.clock>=0);
    assert.ok((4-g.q)*900+g.clock<=t);
    assert.equal(g.periods.reduce((a,b)=>a+b),g.score);
  }
  assert.equal(q.size,4);
  assert.equal(g.clock,0);assert.equal(g.q,4);
  assert.equal(g.stats.snaps,g.stats.TFL+g.stats.SACK+g.stats.FUMBLE+g.stats.INT+g.stats.INC);
  assert.equal(g.stats.throws,g.stats.INC+g.stats.INT);
  assert.equal(g.score,g.stats.fg*3+g.stats.safety*2);
  for(const k of Object.keys(stats))stats[k]+=k==='score'?g.score:g.stats[k];
  max=Math.max(max,g.score);empty+=Number(g.score===0);
}
console.log('Moyennes sur 300 matchs',Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,+(v/300).toFixed(2)])),{max,empty});
function onDefense(){const g=G.fresh(false);G.advance(g);return g}
let s=onDefense();
for(let i=1;i<=3;i++){
 G.settleDefense(s,{finish:{type:'SACK',delta:-5,safety:false,time:2.3}});
 assert.equal(s.spot,25-i*5);assert.equal(s.line-s.spot,10+i*5);
 G.advance(s);
}
assert.equal(s.phase,'punt');assert.equal(s.down,4);
s=onDefense();s.spot=3;
G.settleDefense(s,{finish:{type:'TFL',delta:-3,safety:true,time:2.5}});
assert.equal(s.score,2);assert.equal(s.next,'ko');
s=onDefense();
for(let d=1;d<=3;d++){
 const clock=s.clock;G.settleDefense(s,{finish:{type:'INC',delta:0,safety:false,time:2}});
 assert.equal(s.spot,25);assert.equal(s.down,d+1);assert.equal(s.clock,clock-4);
 G.advance(s);
}
assert.equal(s.phase,'punt');assert.equal(s.stats.throws,3);assert.equal(s.stats.loss,0);
let fast=0;
for(let i=0;i<144;i++){
 const p=G.simulate(i%6,Math.floor(i/6)%6,i*9131,25,true);if(p.passInfo)fast++;
}
console.log('Passes rapides',fast,'sur 144');
assert.ok(fast>134);
console.log('OK');
