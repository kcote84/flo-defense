/* Règles du match. La position est mesurée depuis la ligne de but de l'équipe en possession. */
(() => {
'use strict';
const G=globalThis.FD,{clamp}=G;
const roll=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
const one=list=>list[roll(0,list.length-1)];
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const fieldName=(spot,team='ROU')=>spot===50?'Milieu':(spot<50?team:team==='ROU'?'FLO':'ROU')+' '+Math.min(spot,100-spot);
const jokes={
  punt:[
    'KO a callé trop de longues passes. Le ciel est couvert, les receveurs aussi.',
    'KO voulait étirer le terrain. Il a surtout étiré la patience de Flo.',
    'Troisième et 12. KO a callé une passe de 3 verges. Il aimait le tracé.',
    'Le premier essai était juste là. KO a préféré garder le suspense.',
    'KO a vu une ouverture. C’était la porte du vestiaire.',
    'Le dégagement est encore notre plus long jeu de la série.',
    'KO a promis de laisser la défense respirer. Elle a eu le temps de prendre une gorgée.',
    'Le coordonnateur a perdu la page des passes courtes.',
    'Le receveur était tout seul. Sur le banc.',
    'KO a callé une bombe. Le ballon est rendu au stationnement.',
    'Le botteur de dégagement demande une augmentation pour temps supplémentaire.',
    'KO a regardé sa feuille à l’envers. Ça explique deux ou trois affaires.'
  ],
  int:[
    'Une passe sur les numéros. Pas ceux de la bonne équipe.',
    'Le quart a complété sa plus belle passe du match. Les Rouges le remercient.',
    'KO voulait une lecture rapide. Le demi de coin a lu plus vite.',
    'KO a callé une autre bombe. Les Rouges l’ont désamorcée.',
    'Le quart a visé le gars le plus démarqué. Petit problème de chandail.'
  ],
  lost:[
    'KO a demandé de partager le ballon. Consigne prise au pied de la lettre.',
    'Les gants collants sont restés dans la sécheuse.',
    'Le ballon avait hâte de revoir la défensive.',
    'On a échappé le ballon. Flo a échappé un mot qu’on peut pas écrire ici.'
  ],
  miss:[
    'Poteau. KO demande si ça vaut un point au Canada.',
    'KO avait la distance. Il manquait juste la direction.',
    'Le ballon a salué le poteau en passant.',
    'Le botteur a visé entre les deux. Les deux drapeaux de coin.'
  ],
  downs:[
    'Quatrième et un. KO a tenté une bombe. Bien sûr.',
    'KO a sorti son jeu secret. Il aurait dû le garder secret.',
    'Même le tableau indicateur savait que c’était une passe longue.',
    'KO a sorti son meilleur jeu. C’était celui de l’entraînement.'
  ],
  fg:[
    'Le botteur vient encore de sauver la job à KO.',
    'KO a enfin trouvé la zone des buts. Avec le pied.',
    'Trois points. Le botteur demande le salaire du quart.',
    'Le botteur marque. KO prend le crédit. Flo retourne travailler.',
    'On vient de marquer. Le botteur demande si ça compte comme une passe.',
    'Le plan de match de KO tenait sur un soulier.'
  ],
  expired:[
    'KO cherchait le jeu parfait. Le temps de le trouver, le cadran était à zéro.',
    'KO avait un plan pour les deux dernières minutes. Il lui en fallait trois.'
  ]
};
function openHalf(g){
  const receive=g.q===1?g.receiveFirst:!g.receiveFirst;
  g.spot=25;g.line=35;g.down=1;g.ourBall=receive?roll(25,33):0;
  g.phase='kickoff';g.next=receive?'ko':'call';
}
function fresh(receiveFirst=Math.random()<.5){
  const g={q:1,clock:900,score:0,periods:[0,0,0,0],form:0,play:0,
    receiveFirst,report:null,last:null,punt:null,warning:false,
    stats:{SACK:0,INT:0,FUMBLE:0,TFL:0,INC:0,dry:0,throws:0,loss:0,points:0,snaps:0,punts:0,drives:0,fg:0,safety:0,koGive:0},
    used:{},start:Date.now()};
  openHalf(g);return g;
}
function points(g,n){g.score+=n;g.periods[g.q-1]+=n}
function elapse(g,n,dead=false){
  const before=g.clock;g.clock=Math.max(0,before-n);
  if(!dead&&g.q%2===0&&before>120&&g.clock<120)g.clock=120;
  g.warning=g.q%2===0&&before>120&&g.clock<=120;
  return before-g.clock;
}
function settleDefense(g,snap){
  const r=snap.finish,stats=g.stats,spot=g.spot,down=g.down;
  const turnover=r.type==='FUMBLE'||r.type==='INT';
  const lost=turnover&&r.type==='INT'?0:Math.max(0,-r.delta);
  g.spot=clamp(spot+r.delta,0,99);
  stats[r.type]++;stats.loss+=lost;stats.snaps++;
  if(r.type==='INC'||r.type==='INT'){stats.throws++;stats.dry=0}else stats.dry++;
  const value=({SACK:100,TFL:110,INT:300,FUMBLE:260,INC:65}[r.type])+10*lost+(r.safety?200:0);
  stats.points+=value;
  if(r.safety){points(g,2);stats.safety++;g.ourBall=roll(28,46);g.next='ko'}
  else if(turnover){g.ourBall=r.touchback?20:clamp(100-g.spot,1,99);g.next='ko'}
  else {g.down++;g.next=g.down===4?'punt':'call'}
  const live=Math.max(3,Math.ceil(r.time+1.6));
  let used=elapse(g,live,true);const stop=g.warning;
  if(!turnover&&r.type!=='INC'&&!r.safety&&g.clock>0&&!stop){
    used+=elapse(g,g.q%2===0&&g.clock<=120?roll(10,19):roll(28,39));
  }
  g.phase='result';
  g.last={...r,rev:2,hurry:snap.hurry,spot,down,value,lost,used,form:snap.form,play:snap.play,seed:snap.seed};
}
function makePunt(g){
  const distance=roll(38,57),touch=g.spot+distance>=100;
  const back=touch?0:Math.min(roll(0,15),distance-20);
  const received=touch?20:100-g.spot-distance+back;
  const p={distance,touch,back,received,spot:g.spot,seconds:roll(7,12)};
  g.punt=p;g.phase='punt';return p;
}
function finishPunt(g){
  g.stats.punts++;g.stats.points+=150;g.ourBall=g.punt.received;
  elapse(g,g.punt.seconds,true);g.next='ko';g.phase='puntResult';
}
function joke(g,k){
  const a=jokes[k],remaining=a.map((_,i)=>i).filter(i=>!(g.used[k]||[]).includes(i));
  if(!remaining.length){const prev=g.used[k].at(-1);g.used[k]=[prev];return joke(g,k)}
  const n=one(remaining); (g.used[k]??=[]).push(n);return a[n];
}
function offense(g){
  const start=g.ourBall;
  const type=Math.random();
  let gain=roll(-8,11),plays=3,kind;
  if(type<.35){
    gain=roll(12,43);plays=roll(4,8);
  }else if(type>.85)gain=roll(-12,2);
  let dest=clamp(start+gain,1,98);
  const short=dest>=61;
  const prob=Math.random();
  kind=short?prob<.29?'fg':prob<.43?'miss':prob<.62?'downs':prob<.86?'int':'lost'
    :prob<.71?'punt':prob<.84?'int':prob<.92?'lost':'downs';
  if(kind==='downs'){plays++}
  if(kind==='int'||kind==='lost'){
    plays=roll(2,Math.max(3,plays));
    if(kind==='lost')dest=clamp(dest-roll(2,8),1,98);
  }
  if(short&&kind==='downs')dest=clamp(dest-roll(1,8),1,98);
  if(kind==='punt'){plays++}
  if(['miss','fg'].includes(kind))plays++;
  let duration=roll(25,39)*Math.max(0,plays-1)+roll(10,20);
  const capped=g.q%2===0&&duration>g.clock;
  if(capped){
    duration=g.clock;
    if(g.clock>=5&&start>=60){
      dest=clamp(start+roll(-1,2),60,98);kind=Math.random()<.42?'fg':'miss';plays=1;
      duration=roll(4,Math.min(7,g.clock));
    }else if(g.clock>12&&short&&g.clock>=(plays-1)*7&&kind==='fg'){
      duration=g.clock;
    }else{kind='expired';plays=Math.max(1,Math.min(plays,Math.ceil(g.clock/13)));dest=clamp(start+roll(-6,7),1,98)}
  }
  let newSpot=100-dest,comment='';
  if(kind==='punt'){
    const air=roll(38,53),ret=roll(0,12);
    newSpot=dest+air>=100?20:100-dest-air+ret;
    comment='Dégagement de '+air+' verges';
  }else if(kind==='int'){
    const pick=dest+roll(3,23);
    newSpot=pick>=100?20:100-pick+roll(0,22);
  }else if(kind==='lost'){newSpot+=roll(0,14)}
  else if(kind==='fg'){newSpot=roll(23,33);comment='Placement de '+(117-dest)+' verges'}
  else if(kind==='miss'){newSpot=Math.max(20,107-dest);comment='Tentative de '+(117-dest)+' verges'}
  const q0=g.q,clock0=g.clock,cut=duration>g.clock;
  if(cut){duration=Math.min(duration,g.clock+900);g.q++;g.clock+=900}
  elapse(g,duration,true);
  if(kind==='fg'){points(g,3);g.stats.fg++}
  if(kind==='int'||kind==='lost')g.stats.koGive++;
  g.stats.drives++;
  g.report={start,kind,comment,plays,gain:dest-start,time:duration,text:joke(g,kind),q0,clock0,cut};
  g.spot=clamp(newSpot,1,94);g.line=Math.min(100,g.spot+10);g.down=1;
  g.next=kind==='fg'?'kickoff':'call';g.phase='offense';return g.report;
}
function advance(g){
  if(g.clock===0){
    if(g.q===4){g.phase='final';return}
    g.phase='interval';g.q++;g.clock=900;g.warning=false;
    if(g.q===3)g.next='kickoff';
    return;
  }
  g.warning=false;
  if(g.phase==='interval'&&g.q===3)openHalf(g);
  else if(g.next==='kickoff'){g.phase='kickoff';g.next='call'}
  else if(g.next==='ko')offense(g);
  else if(g.next==='punt')makePunt(g);
  else{g.phase='call';g.next=null}
}
Object.assign(G,{clock,fieldName,fresh,settleDefense,makePunt,finishPunt,offense,advance});
})();
