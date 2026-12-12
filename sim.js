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
const fronts=[
  {name:'3–4',note:'3 joueurs de ligne · 4 secondeurs',
   pos:[[-3.25,1],[0,.85],[3.25,1],[-6,2],[6,2],[-1.95,4.2],[1.95,4.2],[-17,4.5],[17,4.5],[-9,11],[9,11]],
   rush:[[3,0,1,2,4],[0,5,1,6,2,4],[3,0,5,1,6,2,4,9]]},
  {name:'4–3',note:'4 joueurs de ligne · 3 secondeurs',
   pos:[[-4.65,1],[-1.55,1],[1.55,1],[4.65,1],[-5,4.8],[0,4.7],[5,4.8],[-17,4.6],[17,4.6],[-8,11.6],[8,11.6]],
   rush:[[4,0,1,2,3],[0,1,5,2,6,3],[4,0,1,5,2,3,6,10]]},
  {name:'Nickel',note:'5 arrières défensifs · Plus de vitesse',
   pos:[[-4.8,1],[-1.7,1],[1.7,1],[4.8,1],[-2.7,4.8],[2.7,4.8],[10,3.4],[-17,4.6],[18,4.6],[-8,11.5],[8,11.5]],
   rush:[[0,1,2,3,6],[0,1,4,5,2,3],[0,4,1,2,5,3,6,9]]}
];
const plays=[
  {name:'La pince',note:'5 en pression · Par les côtés',gaps:[-6.7,-2.5,0,2.5,6.7]},
  {name:'Plein centre',note:'6 en pression · Entre les gardes',gaps:[-4,-2.4,-.8,.8,2.4,4]},
  {name:'Tout le monde',note:'8 en pression · Même le stagiaire',gaps:[-7.2,-5,-2.65,-.85,.85,2.65,5,7.2]}
];
const dnums=[97,91,96,55,52,45,58,24,21,31,26],onums=[73,67,62,76,78,12,28,86,11,18,84];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function setup(form,play,seed) {
  const rnd=rng(seed),between=(a,b)=>a+(b-a)*rnd(),side=rnd()<.5?-1:1;
  const F=fronts[form], scheme=plays[play], ids=F.rush[play].slice().sort((a,b)=>F.pos[a][0]-F.pos[b][0]);
  function player(i,x,y,role,spd){
    return {i,x,y,x0:x,y0:y,vx:0,vy:0,role,speed:spd*between(.91,1.09),power:between(.85,1.19),lag:between(.04,.21),
      def:i>=11,num:i>=11?dnums[i-11]:onums[i],stance:0,dir:i>=11?-1:1,step:rnd()*6.28,eng:-1,freed:0,lock:0};
  }
  const depth=rnd()<.74?between(3.35,4.65):2.35;
  const setupO=[[-3.85,-1.05],[-1.92,-.9],[0,-.75],[1.92,-.9],[3.85,-1.05],[0,-depth],
    [depth<2?-.45*side:2.85*side,-depth-(depth<2?4:1.65)],[5.95*side,-1.55],[-between(17.4,20.4)*side,-.83],
    [between(17.4,20.4)*side,-.83],[-between(9.7,12.3)*side,-2.05]];
  const off=setupO.map(([x,y],i)=>player(i,x,y,i<5?'OL':i===5?'QB':i===6?'RB':i===7?'TE':'WR',i<5?4.65:i===5?5.25:i===7?7.2:8.05));
  const def=F.pos.map(([x,y],i)=>{
    const n=ids.indexOf(i);
    if(n>=0 && i>=3 && y>3.9 && y<8) y-=play===1?1.85:1;
    if(i>=7 && i<=8) y+=between(-.8,.8);
    if(n>=0 && y>8){y=6.8;x=x*.86}
    const p=player(i+11,x+between(-.19,.19),y+between(-.12,.12),i<(form===0?3:4)?'DL':i<(form===2?6:7)?'LB':'DB',i<4?6.05:i<7?7.5:8.15);
    p.rush=n>=0;p.gap=p.rush?scheme.gaps[n]:null;return p;
  });
  return {off,def,side,all:[...off,...def]};
}
function simulate(form,play,seed,spot=25){
  const {off,def,all}=setup(form,play,seed);
  const rand=rng(seed^0x518dbd2b),b=(a,z)=>a+(z-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
  const qb=off[5],rb=off[6],rush=def.filter(p=>p.rush),cover=def.filter(p=>!p.rush);
  const run=rand()<.29, sweep=rand()<.36,way=rand()<.5?-1:1;
  const blockRB=!run&&rand()<.47, blockTE=rand()<.29;
  const blocking=off.filter(p=>p.i<5 || p===rb&&blockRB || p.i===7&&blockTE);
  const receivers=off.filter(p=>p.i>=6&&!blocking.includes(p)&&(!run||p!==rb));
  const pocketX=b(-1.9,1.9), pocketY=Math.max(-spot+.1,-b(5.7,8.15));
  const exchange=qb.y0< -2?.53:.69;
  const mesh={x:way*(sweep?1.64:.8),y:Math.min(-3.4,qb.y0-.47)};
  const lane=way*(sweep?b(6.8,10.3):b(1.3,4.6));
  const launch=b(1.39,2.38)+(play===2?-.14:0),readPass=rand()<[.31,.22,.14][play];
  const margin=b(-.02,.04),fumbleOdds=[.105,.14,.18][play]+margin;
  const step=1/60;
  const ball={x:0,y:-.65,z:.4};
  let t=0,handler=qb,throwTo=null,flight=null,loose=null,tackle=null,finish=null,ending=0;
  const frames=[],hits=[];
  const routes=['go','in','out','slant','cross','hook','post'];
  for (const r of receivers) {
    r.route=r===rb?'flat':pick(routes); r.cut=b(3.2,9.8);
    if(Math.abs(r.x)>16 && r.route==='out')r.route='in';
  }
  const pool=receivers.slice();
  for(const d of [...cover].sort((a,b)=>Math.abs(b.x)-Math.abs(a.x))){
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
  function pass(){
    let choices=[];
    for(const d of cover){
      const r=d.mark;if(!r||r.y<.1||Math.abs(d.x)>23)continue;
      const range=dist(qb,d),tau=clamp(range/24,.42,1.16);
      const tx=clamp(r.x+r.vx*tau,-24,24),ty=Math.min(r.y+r.vy*tau,99-spot);
      const dx=tx-d.x,dy=ty-d.y,dd=Math.hypot(dx,dy);
      if(dd>d.speed*(tau+.05)||ty<.5)continue;
      const l=Math.hypot(qb.x-tx,qb.y-ty)||1;
      const lead=Math.min(.95,dd*.15);
      choices.push({d,r,x:tx+(qb.x-tx)/l*lead,y:ty+(qb.y-ty)/l*lead,dur:tau});
    }
    if(!choices.length)return;
    throwTo=pick(choices);
    flight={x:qb.x,y:qb.y,t};handler=null; qb.stance=2;
    for (const d of rush) if(d.eng!==-1)release(all[d.eng],d);
  }
  function settle(type,who,x,y,tackler=null){
    const stop=Math.round(y);
    let delta=type==='INT'?Math.max(0,stop):Math.min(-1,stop);
    const safety=delta+spot<=0 && type!=='FUMBLE';
    delta=clamp(delta,-spot,99-spot);
    finish={type,id:who.i,num:who.num,delta,safety,time:t,by:tackler?.i??who.i};
    ending=t+.76;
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
      players:all.map(p=>({i:p.i,x:p.x,y:p.y,step:p.step,dir:p.dir,vx:p.vx,vy:p.vy,num:p.num,stance:p.stance,def:p.def}))});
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
          const inside=t>1.28||d.y<-.45||d.freed>0||run&&t>exchange;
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
      if(!run&&readPass&&t>launch-.26&& (t>=launch||pressure<2.1)&&pressure>1.08)pass();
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
          if(p===throwTo.d)steer(p,throwTo.x,throwTo.y,p.speed*1.15,32);
          else if(p===throwTo.r)steer(p,throwTo.x,throwTo.y-.2,p.speed,17);
          else if(p.def&&p.y>0)steer(p,throwTo.x,throwTo.y,p.speed*.7);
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
          const catchers=def.slice().sort((a,b)=>dist(a,ball)-dist(b,ball));
          const c=catchers[0];
          if(dist(c,ball)<1.39){
            handler=c;flight=null;ball.x=c.x;ball.y=c.y;settle('INT',c,c.x,c.y);hits.push({x:c.x,y:c.y,t,big:true});
          }
        }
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
    if(k%2===0)record();
    if(finish&&t>=ending)break;
  }
  if(!finish)throw Error('Simulation incomplète '+[form,play,seed,spot]);
  return {frames,hits,finish,run,duration:frames.at(-1).t,seed,form,play,spot};
}
Object.assign(G,{clamp,rng,fronts,plays,setup,simulate});
})();
