/* Simulation à pas fixe. Les unités du terrain sont les verges et les secondes. */
(() => {
'use strict';
const G = globalThis.FD = globalThis.FD || {};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(seed) {
  return () => {
    seed=(seed+0x6D2B79F5)|0;
    let z=Math.imul(seed ^ (seed>>>15),1|seed);
    z^=z+Math.imul(z^(z>>>7),61|z);
    return ((z^(z>>>14))>>>0)/4294967296;
  };
}
// Les six appels se lisent dans le même ordre pour chaque front.
// Les positions sont exprimées en verges relativement au centre.
const fronts=[
  {name:'3–4 Odd',note:'3 DL · 4 LB · 4 DB',dl:3,lb:4,
   pos:[[-3.25,1],[0,.85],[3.25,1],[-6,2],[6,2],[-1.95,4.2],[1.95,4.2],[-18,4.5],[18,4.5],[-9,11],[9,11]],
   rush:[[3,0,1,2,4],[0,5,1,6,2,4],[0,1,2,3,4,5],[7,0,1,2,4],[3,0,1,2,10],[3,0,5,6,2,4]]},
  {name:'4–3 Over',note:'4 DL · 3 LB · 4 DB',dl:4,lb:3,
   pos:[[-4.65,1],[-1.1,1],[2.5,1],[5.55,1],[-4.5,4.4],[.45,4.5],[7.8,2.8],[-18,5.5],[18,4.6],[-10,11.6],[6.3,9.4]],
   rush:[[4,0,1,2,3],[0,1,4,5,2,3],[0,1,2,3,4,5],[7,0,1,2,3],[0,1,2,3,10],[0,1,4,5,2,3]]},
  {name:'Nickel 4–2',note:'4 DL · 2 LB · 5 DB',dl:4,lb:2,
   pos:[[-5,1],[-1.7,1],[1.7,1],[5,1],[-2.7,4.8],[2.7,4.8],[10,3.4],[-18,4.6],[18,4.6],[-8,11.5],[8,11.5]],
   rush:[[0,1,2,3,5],[0,1,4,5,2,3],[0,1,2,3,4,5],[7,0,1,2,3],[0,1,2,3,10],[0,1,4,5,2,3]]},
  {name:'Nickel 3–3',note:'3 DL · 3 LB · 5 DB',dl:3,lb:3,
   pos:[[-4,1],[0,1],[4,1],[-5.6,4.8],[0,4.8],[5.6,4.8],[-11,3.1],[-19,5],[19,5],[-7.3,11],[9.8,10]],
   rush:[[3,0,1,2,5],[0,1,2,3,4,5],[0,1,2,3,4,5],[7,0,1,2,5],[3,0,1,2,10],[0,1,2,3,4,5]]},
  {name:'Nickel Mug',note:'Double A gap · 5 DB',dl:4,lb:2,
   pos:[[-5.9,.92],[-3.36,.95],[3.36,.95],[5.9,.92],[-1.12,1.45],[1.12,1.45],[-10.5,3.3],[-18,4.1],[18,4.1],[-7,9.8],[6.5,10.6]],
   rush:[[4,0,1,2,3],[0,1,4,5,2,3],[0,1,2,3,4,5],[7,0,1,2,3],[0,1,2,3,10],[0,1,4,5,2,3]]},
  {name:'Big Nickel',note:'3 safeties · 5 DB',dl:4,lb:2,
   pos:[[-4.8,1],[-1.4,.9],[2,1],[5.7,1],[-3.2,4.2],[3.2,4.2],[-9.8,6.6],[-19,3.2],[19,3.2],[0,12.6],[9.8,6.6]],
   rush:[[0,1,2,3,5],[0,1,4,5,2,3],[0,1,2,3,4,5],[7,0,1,2,3],[0,1,2,3,10],[0,1,4,5,2,3]]}
];
const plays=[
  {name:'OLB Blitz',note:'Pression extérieure',gaps:[-6.8,-2.7,0,2.7,6.8]},
  {name:'DBL A Gap',note:'Entre les gardes',gaps:[-4.7,-2.75,-.86,.86,2.75,4.7]},
  {name:'Cover 0',note:'Homme à homme',gaps:[-6,-3,-1.3,1.3,3,6]},
  {name:'CB Blitz',note:'Coin du côté gauche',gaps:[-6.3,-3.7,-1.5,1.55,4.2]},
  {name:'SS Blitz',note:'Sûreté du côté droit',gaps:[-4.4,-1.6,1.3,3.7,6.5]},
  {name:'LB Cross',note:'Secondeurs croisés',gaps:[-5.4,-3.15,1.55,-1.55,3.15,5.4]}
];
const dnums=[97,91,96,55,52,45,58,24,21,31,26],onums=[73,67,62,76,78,12,28,86,11,18,84];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function setup(form,play,seed) {
  const rnd=rng(seed),between=(a,b)=>a+(b-a)*rnd(),side=rnd()<.5?-1:1;
  const F=fronts[form], scheme=plays[play], ids=F.rush[play].slice().sort((a,b)=>F.pos[a][0]-F.pos[b][0]);
  // Le duo intérieur échange ses couloirs sur LB Cross.
  const pair=form===0?[5,6]:form===3?[3,4]:[4,5];
  if(play===1||play===5){
    const inside=ids.filter(i=>!pair.includes(i));
    ids.splice(0,6,...inside.slice(0,2),...pair,...inside.slice(2));
  }
  function player(i,x,y,role,spd){
    return {i,x,y,x0:x,y0:y,vx:0,vy:0,role,speed:spd*between(.91,1.09),power:between(.85,1.19),lag:between(.04,.21),
      def:i>=11,num:i>=11?dnums[i-11]:onums[i],stance:0,dir:i>=11?-1:1,step:rnd()*6.28,eng:-1,freed:0,lock:0};
  }
  const depth=rnd()<.74?between(3.65,4.7):2.75;
  const setupO=[[-3.85,-1.05],[-1.92,-.9],[0,-.75],[1.92,-.9],[3.85,-1.05],[0,-depth],
    [depth<3?-.45*side:2.85*side,-depth-(depth<3?3.1:1.65)],[5.95*side,-1.55],[-between(17.4,20.4)*side,-.83],
    [between(17.4,20.4)*side,-.83],[-between(9.7,12.3)*side,-2.05]];
  const off=setupO.map(([x,y],i)=>player(i,x,y,i<5?'OL':i===5?'QB':i===6?'RB':i===7?'TE':'WR',i<5?4.65:i===5?5.25:i===7?7.2:8.05));
  const zero=play===2;
  const outside=[off[8],off[9]].sort((a,b)=>a.x-b.x);
  const base=F.dl+F.lb===7;
  const assignments={6:base?off[6]:off[10],7:outside[0],8:outside[1],9:base?off[10]:off[6],10:off[7]};
  const def=F.pos.map(([x,y],i)=>{
    const role=i<F.dl?'DL':i<F.dl+F.lb?'LB':'DB';
    const n=ids.indexOf(i);
    if(n>=0 && i>=3 && y>3.9 && y<8) y-=play===1?1.85:1;
    if(i===7||i===8)y+=between(-.8,.8);
    if(n>=0 && y>8){y=6.2;x=x*.86}
    if(play===3&&i===7){x=-9.25;y=1.75}
    if(play===3&&i===6&&x< -8){x=-12;y=5.5}
    if(play===3&&i===9){x=-16;y=8}
    if(play===4&&i===10){x=8.4;y=4.4}
    if(play===4&&i===9){x=.4;y=12}
    if((play===1||play===5)&&pair.includes(i)){
      const depth=play===1?3.28:form===4?1.65:4.6;
      x=(i===pair[0]?-1:1)*(play===1?1.27:form===4?1.16:2.18);y=depth;
    }
    if(zero&&n>=0&&role==='LB'&&y>2.7)y=2.37;
    if(zero&&n<0){
      const r=assignments[i];
      x=r.x0*.92;y=r.i===6?6.95:r.i===7?5.45:r.i===10?3.9:between(2.5,3.8);
    }
    const p=player(i+11,x+between(-.19,.19),y+between(-.12,.12),role,role==='DL'?6.2:role==='LB'?7.58:8.45);
    p.rush=n>=0;p.gap=p.rush?scheme.gaps[n]:null;
    if(play===5&&role==='LB'&&n>=0&&n>=2&&n<=3){
      if(x>=0)p.lag+=.19;
    }
    if(zero&&n<0){p.mark=assignments[i];p.shade=between(.2,.7);p.depth=between(.5,1.25)}
    return p;
  });
  return {off,def,side,all:[...off,...def]};
}
function simulate(form,play,seed,spot=25,hurry=false){
  const {off,def,all}=setup(form,play,seed);
  const rand=rng(seed^0x518dbd2b),b=(a,z)=>a+(z-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
  const qb=off[5],rb=off[6],rush=def.filter(p=>p.rush),cover=def.filter(p=>!p.rush);
  const run=!hurry&&rand()<.265, sweep=rand()<.36,way=rand()<.5?-1:1;
  const blockRB=!run&&rand()<.47, blockTE=rand()<.29;
  const blocking=off.filter(p=>p.i<5 || p===rb&&blockRB || p.i===7&&blockTE);
  const receivers=off.filter(p=>p.i>=6&&!blocking.includes(p)&&(!run||p!==rb));
  const pocketX=b(-1.9,1.9), pocketY=Math.max(-spot+.1,-b(5.7,8.15));
  const exchange=qb.y0< -2?.53:.69;
  const mesh={x:way*(sweep?1.64:.8),y:Math.min(-3.4,qb.y0-.47)};
  const lane=way*(sweep?b(6.8,10.3):b(1.3,4.6));
  const launch=hurry?b(.78,1.06):b(1.13,2.11);
  const readPass=hurry||rand()<[.66,.67,.72,.69,.66,.64][play];
  const margin=b(-.02,.04),fumbleOdds=[.12,.17,.18,.14,.16,.17][play]+margin;
  const zero=play===2;
  const step=1/60;
  const ball={x:0,y:-.65,z:.4};
  let t=0,handler=qb,throwTo=null,flight=null,loose=null,tackle=null,finish=null,ending=0;
  const frames=[],hits=[];
  let passInfo=null;
  const routes=['go','in','out','slant','cross','hook','post'];
  for (const r of receivers) {
    r.route=r===rb?'flat':pick(routes); r.cut=b(3.2,9.8);
    if(Math.abs(r.x)>16 && r.route==='out')r.route='in';
  }
  const pool=receivers.slice();
  if(!zero)for(const d of [...cover].sort((a,b)=>Math.abs(b.x)-Math.abs(a.x))){
    if(!pool.length)break;
    pool.sort((a,b)=>Math.abs(a.x-d.x)-Math.abs(b.x-d.x));
    d.mark=pool.shift();
    d.shade=b(-.5,1.8);d.depth=b(1,2.7);
  }
  function steer(p,x,y,v=p.speed,acc=20){
    const dx=x-p.x,dy=y-p.y,n=Math.hypot(dx,dy)||.01;
    const f=Math.min(v/n,6);
    const ax=dx*f-p.vx,ay=dy*f-p.vy,k=Math.min(1,acc*step/(Math.hypot(ax,ay)||1));
    p.vx+=ax*k;p.vy+=ay*k;
  }
  function route(p){
    const s=Math.sign(p.x0),k=p.cut, z=p.y0+Math.max(0,t-p.lag)*p.speed;
    let x=p.x0,y=z;
    if(p.route==='flat'){x=12*s;y=-1+Math.max(0,t-1.7)*5}
    else if(z>k || p.route==='slant'&&z>2){
      const a=z-k;
      if(p.route==='out'){x+=s*a;y=k+.5}
      if(p.route==='hook'){y=k-Math.min(1.8,a*.55);x-=s*.9}
      if(p.route==='slant'){x-=s*(z-2)*.79;y=2+(z-2)*.58}
      if(p.route==='in'||p.route==='cross'){x-=s*a;y=k+a*(p.route==='cross'?.34:.04)}
      if(p.route==='post'){x-=s*a*.69;y=k+.72*a}
    }
    steer(p,clamp(x,-24.6,24.6),Math.min(y,106-spot),p.speed);
  }
  function release(l,d){
    l.eng=d.eng=-1;d.freed=t+.46;l.freed=t+.26;
    d.vx+=Math.sign(d.x-l.x||way)*1.4;d.vy-=1.45;
  }
  function block(){
    const free=new Set(rush.filter(d=>d.eng===-1&&d.freed<t-.01));
    for(const l of blocking){
      if(l.eng>=0){
        const d=all[l.eng];
        if(t>l.lock||dist(l,d)>1.98||flight||loose||finish)release(l,d);
        else continue;
      }
      if(t<l.lag)continue;
      let nearest=Infinity,op;
      for(const r of free){
        const test=dist(l,r)+Math.abs(r.x-l.x)*.38+(r.y<-3?1:0);
        if(test<nearest){op=r;nearest=test}
      }
      if(!op){steer(l,.95*l.x0,l.y0-1,3);continue}
      free.delete(op);
      const ox=op.x+.13*op.vx, oy=op.y+.14*op.vy;
      steer(l,ox*.94+handler.x*.06,Math.min(l===rb?-.9:run?1.2:-.75,oy-.95),l.speed);
      if(t>l.freed&&dist(op,l)<1.6&&op.y>l.y-.46&&Math.abs(l.x-op.x)<1.39){
        op.eng=l.i;l.eng=op.i;
        const leverage=l.power/op.power;
        l.lock=t+(l===rb||l.i===7?b(.25,.84):b(.5,1.73))*leverage;
        if(hits.length<12)hits.push({x:l.x,y:l.y+.55,t});
      }
    }
    for (const l of blocking) if(l.eng!==-1) {
      const d=all[l.eng], leverage=(d.power-l.power)*2.5;
      const vx=clamp((handler.x-l.x)*.2,-.97,.97)+Math.sin(5*t+l.i)*.42;
      const vy=clamp((run?.18:-.65)-leverage,-2,.82);
      l.vx=vx;l.vy=vy;d.vx=vx+(l.x-d.x)*3;d.vy=vy+(l.y+1.17-d.y)*4;
      l.stance=d.stance=1;
    }
  }
  // Le QB choisit parmi les tracés. La balle peut être déviée, trop longue ou interceptée.
  function pass(pressure){
    const routes=receivers.filter(r=>r.i>=8 || r.y>0);
    const ranked=routes.map(r=>{
      const defenders=cover.slice().sort((a,b)=>dist(a,r)-dist(b,r));
      const d=cover.find(a=>a.mark===r)||defenders[0];
      const separation=Math.min(5,dist(defenders[0],r));
      const rank=separation*.29+rand()*2+(r.i>=8?.32:0);
      return {d,r,rank};
    }).sort((a,b)=>b.rank-a.rank);
    const {d,r}=ranked[0];
    const dur=clamp(dist(qb,r)/26+.24,.62,1.26);
    const tx=clamp(r.x+r.vx*dur*.82,-24.4,24.4),ty=clamp(r.y+r.vy*dur*.82,1.1,105-spot);
    const reach=Math.hypot(tx-d.x,ty-d.y)<d.speed*dur+1.25;
    const bad=!reach||rand()<(pressure<2.25?.39:.25);
    let x=tx,y=ty;
    if(bad){
      x+=Math.sign(tx||1)*b(1.95,4.2); y+=b(1.8,4.7);
    }else{
      const k=Math.hypot(qb.x-tx,qb.y-ty)||1;
      x+=(qb.x-tx)/k*b(.7,1.28);y+=(qb.y-ty)/k*b(.5,1.35);
    }
    x=clamp(x,-26.9,26.9);y=clamp(y,.7,106-spot);
    throwTo={d,r,x,y,tx,ty,dur,bad,pick:!bad&&rand()<(zero?.39:.32)};
    flight={x:qb.x,y:qb.y,t};handler=null;qb.stance=2;
    passInfo={start:t,release:{x:qb.x,y:qb.y},target:r.i,cover:d.i,x,y,arrival:t+dur,reason:''};
    for(const rusher of rush) if(rusher.eng!==-1)release(all[rusher.eng],rusher);
  }
  function settle(type,who,x,y,tackler=null){
    const stop=Math.round(y);
    let delta=type==='INC'?0:type==='INT'?Math.max(0,stop):Math.min(-1,stop);
    const safety=delta+spot<=0&&['SACK','TFL'].includes(type);
    const touchback=type==='INT'&&stop+spot>=100;
    delta=clamp(delta,-spot,99-spot);
    finish={type,touchback,pass:passInfo?.reason||'',id:who.i,num:who.num,delta,safety,time:t,by:tackler?.i??who.i};
    ending=t+(type==='INC'?.92:.76);
  }
  function contact(d){
    const q=handler,force=Math.hypot(q.vx-d.vx,q.vy-d.vy);
    hits.push({x:q.x,y:q.y,t,big:true});
    tackle={d,q,x:q.x,y:q.y,t,vx:clamp(d.vx*.28,-1.6,1.6),vy:clamp(d.vy*.3,-1.7,.3)};
    if(rand()<fumbleOdds+clamp((force-6)*.014,-.04,.1)&&spot+q.y>2.3){
      loose={t,x:q.x,y:q.y,vx:way*b(3.5,7.8),vy:b(-2.35,2.2),by:d};
      handler=null;
      for(const l of blocking)if(l.eng!==-1)release(l,all[l.eng]);
    }else settle(run?'TFL':'SACK',d,q.x,q.y);
  }
  function physics(){
    for(const p of all){
      const speed=Math.hypot(p.vx,p.vy);
      if(speed>1.3)p.step+=step*(6+speed*1.66);
      if(Math.abs(p.vy)>1.25)p.dir=Math.sign(p.vy);
      if(p.mark&&!run&&!flight&&t<.85)p.dir=-1;
      p.x=clamp(p.x+p.vx*step,-25.8,25.8);
      p.y=clamp(p.y+p.vy*step,-spot-8,107-spot);
    }
    for(let i=0;i<all.length;i++){
      const a=all[i];
      if(a.stance===3)continue;
      for(let j=0;j<i;j++){
        const b=all[j];
        if(b.stance===3||a.eng===j||Math.abs(a.x-b.x)>1.45||Math.abs(a.y-b.y)>1.45)continue;
        const dx=a.x-b.x,dy=a.y-b.y,h=Math.hypot(dx,dy)||.05;
        const size=a.def!==b.def?.94:a.role==='OL'&&b.role==='OL'?1.47:1.15;
        if(h>=size)continue;
        const k=.49*(size-h)/h;
        a.x+=dx*k;a.y+=dy*k;b.x-=dx*k;b.y-=dy*k;
      }
    }
  }
  function record(){
    frames.push({t,ball:{...ball},carrier:handler?.i??-1,air:!!flight,loose:!!loose,
      players:all.map(p=>({i:p.i,x:p.x,y:p.y,step:p.step,dir:p.dir,vx:p.vx,vy:p.vy,num:p.num,stance:p.stance,def:p.def,mark:p.mark?.i??-1}))});
  }
  record();
  for(let k=1;k<=720;k++){
    t=k*step;
    for(const p of all)p.stance=0;
    if(!finish&&!loose&&!flight){
      if(run&&t>=exchange)handler=rb;
      if(run){
        if(t<exchange){steer(qb,mesh.x,mesh.y,6);steer(rb,mesh.x,mesh.y,7.7)}
        else{
          steer(qb,-way*5.3,-5.5,3.45);
          const cut=lane+Math.sin(t*7)*.6;
          const aim=sweep&&Math.abs(rb.x)<Math.abs(lane)*.64?-3.2:-.97;
          steer(rb,cut,aim,rb.speed,23);
          if(rb.y> -1.25)rb.vy=Math.min(rb.vy,.32);
        }
      }else{
        let avoid=0;
        for(const d of rush)if(d.eng<0&&dist(d,qb)<4.5)avoid+=Math.sign(qb.x-d.x)*.72;
        steer(qb,pocketX+Math.sin(t*3)*.42+clamp(avoid,-2.8,2.8),pocketY+(t>1.8?.85:0),5.2,18);
        qb.dir=1;
      }
      for(const r of receivers)if(t>r.lag)route(r);
      let pressure=99;
      for(const d of def){
        if(t<d.lag)continue;
        if(d.rush||run&&t>exchange+.08+d.lag){
          const target=run&&t<exchange?mesh:handler;
          const crossing=play===5&&d.role==='LB'&&d.gap*d.x0<0;
          const inside=t>1.28||d.y<(crossing?-1.3:-.45)||d.freed>0||run&&t>exchange;
          const gap=d.gap??d.x;
          const tx=inside?target.x+(target.vx||0)*.15:gap;
          const ty=inside?target.y+(target.vy||0)*.12:-2.15;
          if(d.eng<0)steer(d,tx,ty,d.speed*(t>3.4?1.22:1),23);
          if(d.eng<0)pressure=Math.min(pressure,dist(d,handler));
        }else if(d.mark){
          const r=d.mark;
          steer(d,clamp(r.x+.26*r.vx-Math.sign(r.x)*d.shade,-25,25),Math.max(1.35,r.y+d.depth),d.speed,17);
        }else steer(d,d.x0+qb.x*.65,d.y0+Math.sin(t)*.7,3.8);
      }
      block();physics();qb.dir=1;
      if(!run&&readPass&&t>launch-.22&&pressure>1.28){
        qb.stance=4;
        if(t>=launch||pressure<2.05)pass(pressure);
      }
      if(!flight&&t>(run?exchange+.08:.46)){
        const closest=def.filter(d=>d.eng<0).sort((a,b)=>dist(a,handler)-dist(b,handler))[0];
        if(closest&&dist(closest,handler)<1.35) contact(closest);
      }
      const snap=clamp(t/.18,0,1);
      ball.x=(handler||qb).x*snap;ball.y=-.65+((handler||qb).y+.65)*snap;ball.z=.7;
    }else{
      for(const p of all){
        if(finish){p.vx*=.915;p.vy*=.915;continue}
        if(flight){
          const h=throwTo;
          if(p===qb&&t-flight.t<.28)p.stance=2;
          if(p===h.d){
            steer(p,h.bad?h.tx:h.x,h.bad?h.ty:h.y,p.speed*1.13,32);
            if(!h.bad&&t>flight.t+h.dur-.24)p.stance=2;
          }
          else if(p===h.r){
            steer(p,h.tx,h.ty,p.speed,24);
            if(t>flight.t+h.dur-.26)p.stance=2;
          }
          else if(zero&&p.mark){
            const r=p.mark;steer(p,r.x+.22*r.vx,r.y+.8,p.speed,22);
          }
          else if(p.def&&p.y>0)steer(p,h.x,h.y,p.speed*.7);
          else if(receivers.includes(p))route(p);
          else{p.vx*=.89;p.vy*=.89}
        }
        if(loose)steer(p,ball.x+loose.vx*.1,ball.y+loose.vy*.1,p.speed*(p.def?1.07:.57));
      }
      if(tackle){
        const {q,d,x,y,vx,vy,t:t0}=tackle;
        const f=1-Math.exp(-5*(t-t0));
        for(const p of [q,d]){
          p.stance=3;p.x=x+vx*f*.46+(p===q?.34:-.34);p.y=y+vy*f*.53+(p===q?-.31:.31);
          p.vx=0;p.vy=0;
        }
      }
      physics();
      if(flight){
        const h=throwTo,u=clamp((t-flight.t)/h.dur,0,1);
        ball.x=flight.x+(h.x-flight.x)*u;ball.y=flight.y+(h.y-flight.y)*u;ball.z=1+3.9*Math.sin(Math.PI*u);
        if(u>=1){
          const c=cover.slice().sort((a,b)=>dist(a,ball)-dist(b,ball))[0];
          const close=dist(c,ball)<1.56;
          flight=null;
          if(h.pick&&close&&Math.abs(ball.x)<26.4){
            handler=c;ball.x=c.x;ball.y=c.y;passInfo.reason='INT';
            settle('INT',c,c.x,c.y);hits.push({x:c.x,y:c.y,t,big:true});
          }else{
            passInfo.reason=close?'PBU':dist(h.r,ball)<1.5?'DROP':'MISS';
            settle('INC',close?c:h.r,ball.x,ball.y);
            if(close)hits.push({x:c.x,y:c.y,t,big:true});
          }
        }
      }else if(finish?.type==='INC'){
        const age=t-finish.time,tip=finish.pass==='PBU';
        ball.x=passInfo.x+Math.sign(passInfo.x||1)*Math.min(1,age*2.25)*(tip?2.35:1.2);
        ball.y=passInfo.y+(tip?-2:1.7)*Math.min(1,age*2.35);
        ball.z=Math.max(.08,1-age*3.65)+Math.abs(Math.sin(age*10))*Math.max(0,(tip?1.56:.86)-age*1.85);
        const p=all[finish.id];if(age<.18)p.stance=2;
      }else if(loose){
        const age=t-loose.t,f=(1-Math.exp(-1.55*age))/1.55;
        ball.x=loose.x+f*loose.vx;ball.y=Math.min(-1,loose.y+f*loose.vy);
        ball.z=Math.abs(Math.sin(age*8))*Math.max(0,1.55-age*1.65);
        let d=def.filter(d=>d!==loose.by).sort((a,b)=>dist(a,ball)-dist(b,ball))[0];
        if(age>.44&&dist(d,ball)<1.42){
          handler=d;settle('FUMBLE',d,ball.x,ball.y,loose.by);loose=null;
        }
      }else if(handler){
        ball.x=handler.x;ball.y=handler.y;ball.z=handler.stance===3?.2:.85;
        if(finish.type==='INT')handler.stance=2;
      }
    }
    record();
    if(finish&&t>=ending)break;
  }
  if(!finish)throw Error('Simulation incomplète '+[form,play,seed,spot]);
  return {frames,hits,finish,run,passInfo,hurry,duration:frames.at(-1).t,seed,form,play,spot};
}
Object.assign(G,{clamp,rng,fronts,plays,setup,simulate});
})();
