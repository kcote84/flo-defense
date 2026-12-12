/* Vue du terrain. Le même rendu lit les positions de la simulation et de la reprise. */
(() => {
'use strict';
const G=globalThis.FD, {clamp,rng}=G, PI=Math.PI;
const cache=new Map();
function sprite(def,dir,pose,cycle,skin){
  const key=[def,dir,pose,cycle,skin].join('-');
  if(cache.has(key))return cache.get(key);
  const s=document.createElement('canvas');s.width=22;s.height=26;
  const c=s.getContext('2d'),ink='#150f29',team=def?'#6320b2':'#db2736',dark=def?'#351375':'#8b1731',
    light=def?'#9b58ec':'#ff6a54',stripe=def?'#ffcc28':'#f4f5f6',
    pants=def?'#eee6ff':'#aa2230',shadow=def?'#958ab3':'#641626',jersey=def?'#712dc0':'#fbf4f3',
    jdark=def?'#461482':'#c2c0d5',face=['#b46238','#e29d61','#7e4734'][skin];
  const R=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const border=(x,y,w,h,col)=>{R(x-1,y-1,w+2,h+2,ink);R(x,y,w,h,col)};
  const up=dir<0, fore=pose===1, jump=pose===2,throwing=pose===4;
  const stride=cycle===1?2:cycle===2?-2:0;
  for(const side of [-1,1]){
    const dy=side*stride, x=side<0?5:12;
    const y=17+dy;
    border(x+(cycle?0:side),y,5,5,shadow);
    R(x+1+(cycle?0:side),y+2,3,2,team);
    R(x+(cycle?0:side),y,4,2,pants);
    const footX=x+(cycle?0:side)+(side<0?-1:0);
    R(footX,y+4,6,2,ink);R(footX+1,y+4,3,1,'#605879');
  }
  border(5,14,12,5,pants);R(5,16,12,2,shadow);
  R(6,15,3,3,pants);R(13,15,3,3,pants);R(10,17,2,3,ink);
  R(5,15,1,3,stripe);R(16,15,1,3,stripe);
  for(const side of [-1,1]){
    const dx=side<0?2:16,dy=side*stride;
    let y=jump?2:throwing&&side>0?3:fore?(up?15:4):11-dy;
    const armX=dx+(fore?(side<0?1:-1):0)+(jump?side:0);
    border(armX,y,4,5,face);R(armX,y+2,4,2,'#68364a');
    const gy=jump||fore&&!up?y-1:y+3;
    border(armX,gy,4,3,def?stripe:team);
    R(armX,gy,3,1,'#fff3dc');
  }
  border(4,9,14,7,jersey);R(4,14,14,2,jdark);
  R(5,15,12,1,dark);R(8,15,5,1,'#f0c16e');
  for(const x of [3,15]){
    border(x,9,4,4,jdark);R(x,9,4,2,jersey);R(x,11,4,1,def?stripe:team);
    R(x,9,2,1,def?light:'#fff');
  }
  R(8,10,2,4,stripe);R(12,10,2,4,stripe);
  if(!def){R(8,10,2,4,team);R(12,10,2,4,team)}
  const hy=up&&fore?2:0;
  R(7,hy,8,1,ink);R(5,hy+1,12,2,ink);R(4,hy+3,14,6,ink);
  R(5,hy+8,12,2,ink);R(7,hy+10,8,1,ink);
  R(7,1+hy,8,8,team);R(6,2+hy,10,6,team);R(5,3+hy,12,5,dark);
  R(6,3+hy,10,4,team);R(7,2+hy,5,1,light);R(6,3+hy,3,1,light);
  R(7,2+hy,2,1,'#ffe9e1');R(10,1+hy,2,up?4:7,stripe);
  if(up){
    R(5,5+hy,12,2,ink);R(6,7+hy,10,2,face);
    R(8,6+hy,1,1,'#fff');R(13,6+hy,1,1,'#fff');
    R(6,7+hy,1,3,'#deddea');R(15,7+hy,1,3,'#deddea');
    R(6,9+hy,10,1,'#b9aeca');R(9,10+hy,4,1,'#fff4ed');
  } else {
    R(6,7+hy,10,2,dark);R(8,8+hy,6,1,stripe);
    R(7,9+hy,8,1,ink);R(9,10+hy,4,1,face);
  }
  if(throwing){border(16,2,4,4,'#92381e');R(17,3,2,2,'#fff1c3')}
  cache.set(key,s);return s;
}
function makeField(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  let W=0,H=0,dpr=1,los=25,camera=0,zoom=1,scale=1,sy=1,base=1,shift=0;
  const env=rng(63718), speckles=Array.from({length:2900},()=>[env(),env(),env()]);
  const spectators=Array.from({length:860},()=>[env(),env(),env(),env()]);
  const fill=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  const oval=(x,y,rx,ry,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,PI*2);ctx.fill()};
  function path(points,col,width=0){
    ctx.beginPath();for(let i=0;i<points.length;i++){let [x,y]=points[i];if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)}
    if(width){ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()}else{ctx.closePath();ctx.fillStyle=col;ctx.fill()}
  }
  function txt(str,x,y,size,color,face='Board',angle=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 '+size+'px '+face+',Arial,sans-serif';ctx.fillStyle=color;ctx.fillText(str,0,0);ctx.restore();
  }
  function resize(){
    const r=canvas.getBoundingClientRect();
    W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));
    dpr=Math.min(2.35,devicePixelRatio||1);
    canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;
  }
  const Y=y=>base-(y-camera)*sy;
  const unit=y=>scale*(.914+.133*Y(y)/H);
  const X=(x,y)=>W*.5+(x-shift)*unit(y);
  const pt=(x,y)=>[X(x,y),Y(y)];
  function bar(x1,x2,y,h,col){
    const a=pt(x1,y),b=pt(x2,y);
    if(a[1]<-h||a[1]>H+h)return;
    fill(col,a[0],a[1]-h/2,b[0]-a[0],h);
  }
  function stripe(x0,x1,col){const y1=camera+base/sy,y2=y1-H/sy;path([pt(x0,y1),pt(x1,y1),pt(x1,y2),pt(x0,y2)],col)}
  function stadium(time){
    const high=H*.075;
    fill('#2c2453',0,0,W,H);
    for(let i=0;i<spectators.length;i++){
      const [a,b,c,d]=spectators[i];
      const top=i<530;
      const edge=Math.max(.094,Math.abs(shift*scale/W)+.062);
      const x=top?a*W:(i%2===0?a*edge:1-a*edge)*W;
      const y=top?b*high:b*H;
      const color=c<.17?'#ffcb38':c<.31?'#e3cdeb':c<.68?'#7339b8':'#47307c';
      const s=W*.0074,dy=Math.floor(Math.sin(time*4+d*32)*s*.25);
      fill(color,x,y+dy,s,s);fill(c<.6?'#cf9376':'#6d4664',x+s*.17,y+dy-s*.55,s*.64,s*.64);
    }
    fill('#14122c',0,high*.58,W,high*.55);
    const panel=high*.48;
    for(let i=0;i<9;i++){
      const w=W/9,x=w*i;
      fill(i%2?'#502290':'#25183c',x+1,high*.62,w-2,panel);
      if(i%3===1)txt('FLO',x+w*.5,high*.83,panel*.88,'#ffdb41');
      else for(let j=1;j<6;j++){
        const sx=x+j*w/6,cy=high*.85,sg=i<4?1:-1;
        path([[sx-sg*panel*.26,cy-panel*.32],[sx+sg*panel*.07,cy],[sx-sg*panel*.26,cy+panel*.32]],'#d9b3ff',panel*.17);
      }
    }
    fill('#f7ce45',0,high*1.1,W,Math.max(1,H*.004));
  }
  function turf(line,time,down,punting){
    stadium(time);
    const near=26.6667;
    stripe(-near-1.2,near+1.2,'#1e2543');stripe(-near-1,near+1,'#477867');
    stripe(-near-.52,near+.52,'#ecf0d5');
    stripe(-near,near,'#26774e');
    for(let z=-15;z<=110;z+=5){
      const y=z-los;
      if(Y(y)<0||Y(y+5)>H)continue;
      let col=z<0?'#8e283e':z>=100?'#482380':z%10===0?'#288456':'#2e915d';
      path([pt(-near,y),pt(near,y),pt(near,y+5),pt(-near,y+5)],col);
    }
    for(const [fx,fy,a] of speckles){
      const y=((fy*H+camera*sy)%H+H)%H;
      const x=(fx-.5)*53.3*scale*(.914+.133*y/H)+W/2-shift*scale;
      fill(a>.4?'#dbffac19':'#05271d25',x,y,W*.0035,W*.00165);
    }
    if(Math.abs(Y(50-los)-H/2)<H*.7){
      let y=50-los;const x=X(0,y),u=unit(y);
      ctx.save();ctx.globalAlpha=.33;
      oval(x,Y(y),u*5,u*5,'#472077');
      path([[-.7,-4.4],[3.5,-4.4],[.4,-.7],[3.1,-.7],[-3.4,5],[ -1.5,1],[-3.6,1]].map(([a,b])=>[x+a*u,Y(y)+b*u]),'#fad840');
      ctx.restore();
    }
    for(let z=0;z<=100;z++){
      let y=z-los;if(Y(y)<-22||Y(y)>H+22)continue;
      if(z%5===0)bar(-near,near,y,z%10===0?Math.max(1.4,scale*.21):Math.max(.85,scale*.11),z===0||z===100?'#fffbe6':'#e3fbde99');
      else for(let x of [-25.5,-3.1,3.1,25.5])bar(x-.41,x+.41,y,Math.max(.84,scale*.115),'#fdffeaad');
      if(z%10===0&&z&&z<100){
        for(let s of [-1,1]){
          const xx=X(s*19.2,y),yy=Y(y),u=unit(y);
          txt(''+Math.min(z,100-z),xx,yy,u*3.5,'#edf9dfc9','Board',-s*PI*.5);
          if(z!==50){
            let dy=z<50?1:-1;
            path([[xx-u*.43,yy+dy*u*1.94],[xx+u*.43,yy+dy*u*1.94],[xx,yy+dy*u*2.49]],'#edf9dfbd');
          }
        }
      }
    }
    for(const y0 of [-5,105])if(Y(y0-los)>-30&&Y(y0-los)<H+30){
      const y=y0-los;
      txt(y0<0?'R O U G E S':'F L O   D E F E N S E',X(0,y),Y(y),unit(y)*5.9,'#ffffffbb');
    }
    if(!punting){
      for(const [y,col] of [[line-los,'#ffdc2e'],[0,'#4fb8ff']]){
        bar(-near,near,y,Math.max(2.9,scale*.48),'#1f283b58');bar(-near,near,y,Math.max(1.7,scale*.26),col);
      }
      const xx=X(-25.96,0),yy=Y(0),s=clamp(1.95*scale,12,25);
      fill('#fc8c20',xx-s*.49,yy-s*1.4,s*1.05,s*1.4);fill('#191428',xx-s*.41,yy-s*1.3,s*.9,s*1.08);
      txt(String(down),xx+.5,yy-.82*s,s,'#fffceb');
      const tx=X(-26,line-los),ty=Y(line-los);
      path([[tx-s*.4,ty-s*.56],[tx+s*.66,ty],[tx-s*.4,ty+s*.56]],'#ffde30');
    }
    if(zoom<1.18){
      for(let k=0;k<7;k++)for(const sign of [-1,1]){
        const y=(k*5)-12+camera,xx=X(sign*28.28,y),yy=Y(y);
        const u=unit(y)*1.72;
        const snap=sprite(sign<0,k%2?1:-1,0,0,k%3);
        ctx.drawImage(snap,xx-u*.5,yy-u*.8,u,u*1.18);
      }
    }
    const gradient=ctx.createLinearGradient(0,0,0,H);
    gradient.addColorStop(0,'#03162248');gradient.addColorStop(.22,'#00103000');gradient.addColorStop(.78,'#07122a00');gradient.addColorStop(1,'#0511263b');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
  }
  function arrows(ps,time){
    for(const p of ps)if(p.mark){
      ctx.save();ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.lineDashOffset=-time*11;
      path([pt(p.x,p.y),pt(p.mark.x,p.mark.y)],'#abedff',Math.max(1.5,scale*.18));
      ctx.restore();
    }
    for(const p of ps)if(p.rush){
      const [x,y]=pt(p.x,p.y),[a,b]=pt(p.gap,-3.35);
      const u=unit(0),c=x*.43+a*.57,cy=b-(b-y)*.36;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(c,cy,a,b);
      ctx.strokeStyle='#3f3034a1';ctx.lineWidth=Math.max(3.5,u*.47);ctx.stroke();
      ctx.strokeStyle='#ffdd43';ctx.lineWidth=Math.max(1.75,u*.24);ctx.stroke();
      const an=Math.atan2(b-cy,a-c);
      ctx.save();ctx.translate(a,b);ctx.rotate(an);
      path([[.49*u,0],[-.51*u,.52*u],[-.51*u,-.52*u]],'#ffdf34');ctx.restore();
    }
  }
  function body(p,time,staticPose,special,age=0){
    const u=unit(p.y), [x,y]=pt(p.x,p.y);
    if(x< -45||x>W+45||y< -35||y>H+40)return;
    const moving=!staticPose&&Math.hypot(p.vx,p.vy)>1.3,cycle=moving?(Math.sin(p.step)>.18?1:Math.sin(p.step)<-.18?2:0):0;
    const l=p.stance===3;
    const lean=p.stance===4?.25:moving?clamp(p.vx/31,-.24,.24):0;
    const scaleP=staticPose?(p.role==='OL'||p.role==='DL'?2.32:3.02):p.stance===1?2.46:2.81;
    const w=u*scaleP*clamp(.18+.8*sy/scale,.73,1.13),h=w*26/22;
    const lift=staticPose?Math.sin(time*4.1+p.i*1.73)*u*.099:p.stance===2?u*.66:p.stance===1?Math.sin(time*25)*u*.11:cycle?u*.21:0;
    if(moving&&p.stance===0&&Math.hypot(p.vx,p.vy)>5.6){
      const dust=.5+.5*Math.sin(p.step);
      oval(x-p.vx*u*.22,y+u*.64+p.vy*u*.18,u*.23,u*.12,'#d4ed9a7a');
      oval(x-p.vx*u*(.27+.07*dust),y+u*.61+p.vy*u*.27,u*.12,u*.10,'#c9eb784d');
    }
    oval(x+u*.22,y+u*.6,l?w*.69:w*.5,h*.24,'#0c222d61');
    oval(x,y+u*.67,w*.39,h*.15,'#08203177');
    if(special){
      ctx.beginPath();ctx.ellipse(x,y+u*.38,u*1.43,u*.69,0,0,PI*2);
      ctx.strokeStyle='#ffdf47';ctx.lineWidth=clamp(u*.22,1.55,3);ctx.stroke();
    }
    const tex=sprite(p.def,p.dir,p.stance,cycle,p.num%3);
    ctx.save();ctx.translate(Math.round(x*dpr)/dpr,Math.round((y-h*.21-lift)*dpr)/dpr);
    if(l){
      const f=1-Math.max(0,1-age*4.2)**2;
      ctx.translate(0,h*(.22*f-.12*Math.sin(f*PI)));ctx.rotate((p.def?-1:1)*1.3*f);
    }
    else if(lean)ctx.rotate(lean);
    ctx.drawImage(tex,-w*.5,-h*.5,w,h);ctx.restore();
  }
  function football(x,y,z,angle,caught,air=false){
    const [a,b]=pt(x,y),u=unit(y),sz=Math.max(air?6.7:2.9,(air?.92:caught?.47:.64)*u);
    if(z>1.1)oval(a,b,sz,sz*.6,'#0b203e7a');
    ctx.save();ctx.translate(a+(caught?u*.55:0),b-z*u*.91);ctx.rotate(angle);
    if(air){oval(0,0,sz*1.42,sz*.99,'#fff9cc')}
    oval(0,0,sz*1.24,sz*.8,'#2c1422');oval(0,0,sz,sz*.62,'#ba5628');
    fill('#f9ebbd',-sz*.47,-sz*.21,sz*.89,sz*.26);ctx.restore();
  }
  function spiral(snap,frame){
    if(!frame.air||!snap.passInfo)return;
    const u=unit(frame.ball.y);
    const idx=Math.round(frame.t*60);
    for(let j=12;j>0;j--){
      const f=snap.frames[idx-j],h=snap.frames[idx-j+1];if(!f?.air||!h?.air)continue;
      const pr=b=>[X(b.x,b.y),Y(b.y)-b.z*unit(b.y)*.91];
      ctx.globalAlpha=.84-j*.064;
      path([pr(f.ball),pr(h.ball)],'#ffee8b',Math.max(1.4,u*(.67-j*.046)));
    }
    ctx.globalAlpha=1;
    const r=frame.players[snap.passInfo.target],cx=X(r.x,r.y),cy=Y(r.y);
    ctx.beginPath();ctx.ellipse(cx,cy+u*.58,u*1.6,u*.9,0,0,2*PI);ctx.strokeStyle='#fff3b3';ctx.lineWidth=Math.max(1.3,u*.17);ctx.stroke();
  }
  function particles(hits,t){
    for(const h of hits||[]){
      const age=t-h.t;if(age<0||age>.42)continue;
      const r=rng(Math.floor(h.x*31415)),u=scale*(h.big?1:.48);
      ctx.globalAlpha=1-age/.42;
      for(let i=0;i<(h.big?25:9);i++){
        const an=r()*PI*2,f=age*(4+r()*9)*u;
        const x=X(h.x,h.y)+f*Math.cos(an),y=Y(h.y)+f*Math.sin(an)-u*.7;
        const w=(.22+r()*.35)*u;fill(i%3===0?'#e6f487':h.big?'#ffda42':'#f9f8cf',x,y,w,w);
      }
      ctx.globalAlpha=1;
    }
  }
  function setView(spot,focus,z=1,lateral=0){
    los=spot;zoom=z;scale=W/60*zoom;sy=H/32*zoom;base=H*.618;
    camera=focus;shift=lateral;
  }
  function draw(game,frame,now,snap){
    if(!W)resize();
    const t=frame?.t??0;
    ctx.save();
    const shock=snap?.finish.time;
    if(frame){
      const f=clamp(t/.95,0,1);const follow=f*f*(3-2*f);
      const a=frame.ball;
      const airborne=snap.passInfo?clamp((t-snap.passInfo.start)/.42,0,1):0;
      const focus=(a.y+1.35)*.82*follow+airborne*(a.y*.16+1.1);
      const z=1+.36*follow-.22*airborne;
      setView(snap.spot,focus,z,clamp(a.x*.66,-10,10)*follow);
      if(snap.finish.type!=='INC'&&t>shock&&t<shock+.2&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const shake=(1-(t-shock)*5)*W*.007;
        ctx.translate(Math.cos(t*111)*shake,Math.sin(t*85)*shake);
      }
    }else setView(game.spot,0);
    const players=frame?.players || G.setup(game.form,game.play,game.seed).all;
    turf(game.line,now,frame?(game.last?.down||game.down):game.down,false);
    if(!frame)arrows(players,now);
    const sorted=players.slice().sort((a,b)=>b.y-a.y);
    const air=frame?.air;
    if(air)spiral(snap,frame);
    for(const p of sorted){
      const special=frame?t>=shock?snap.finish.type!=='INC'&&p.i===snap.finish.id:p.i===frame.carrier:p.i===5;
      body(p,frame?t:now,!frame,special,t-(snap?.hits.find(h=>h.big)?.t??0));
    }
    if(frame){
      const a=frame.ball;
      if(frame.players[5].stance!==4||frame.carrier!==5)football(a.x,a.y,a.z,t*14,frame.carrier>=0,air);
      particles(snap.hits,t);
    }else football(0,-.08,.08,PI*.45,false);
    ctx.restore();
  }
  function punt(game,f){
    const p=game.punt,t=clamp((f-.2)/.64,0,1),z=Math.sin(t*PI);
    const travel=clamp(t*p.distance-10*(1-t),-10,103-p.spot);
    const goal=travel-clamp((f-.84)/.16,0,1)*p.back;
    setView(p.spot,goal*.86,.96+.05*z);
    turf(0,f*4,4,true);
    for(let i=0;i<7;i++){
      const x=(i-3)*2.55;
      body({i,def:false,x,y:-1+f*14,step:f*44,num:53,dir:1,vx:0,vy:4},f,false,false);
      body({i,def:true,x,y:1+f*(i%2===0?13:-7),step:f*42,num:54,dir:-1,vx:0,vy:4},f,false,false);
    }
    body({i:8,x:0,y:-10,num:12,def:false,dir:1,step:f*21,stance:Math.abs(f-.2)<.15?2:0,vx:0,vy:0},f,false,false);
    if(!p.touch)body({i:9,x:3,y:p.distance-Math.max(0,(f-.84)/.16)*p.back,num:23,def:true,dir:-1,step:f*42,vx:0,vy:f>.84?-4:0},f,false,true);
    football(t*3,f<.2?-.75-f*45:goal,1+5*z,25*f,f>.84&&!p.touch);
  }
  resize();return {draw,punt,resize};
}
Object.assign(G,{makeField,sprite});
})();
