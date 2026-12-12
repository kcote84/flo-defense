(() => {
'use strict';
const $=id=>document.getElementById(id);
const G=window.FD,{clock,clamp,sound}=G;
const field=G.makeField($('pitch')),slot='flo-match-1',pref='flo-sound',bestKey='flo-record-1';
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const icon=id=>'<svg aria-hidden="true"><use href="#ic-'+id+'"/></svg>';
const teamSpot=(s,owner)=>G.fieldName(s,owner);
const fmt=n=>n.toLocaleString('fr-CA');
const ordinal=n=>n+(n===1?'er':'e');
const count=(n,one,many=one+'s')=>n+' '+(n>1?many:one);
const looseText={INC:'Incomplète !',SACK:'Sack !',TFL:'Plaqué pour perte !',INT:'Interception !',FUMBLE:'Échappé !'};
const reports={punt:'Punt de KO',int:'Passe interceptée',lost:'Ballon échappé',miss:'Placement raté',downs:'Raté au 4e essai',fg:'Placement réussi',expired:'Temps écoulé'};
const arraySeed=()=>{const buf=new Uint32Array(1);crypto.getRandomValues(buf);return buf[0]};
let g=load(slot,null),audio=load(pref,true);
if(!g||!g.stats||g.q<1||g.q>4||!G.fronts[g.form]||!G.plays[g.play]||g.phase==='punt'){g=G.fresh()}
if(!Number.isInteger(g.seed))g.seed=arraySeed();
// Les parties antérieures débutaient toujours en défense.
if(g.receiveFirst==null){
  g.receiveFirst=false;
  if((g.phase==='interval'&&g.q===3)||(g.phase==='offense'&&g.report?.kind==='fg'))g.next='kickoff';
}
g.stats.INC??=0;g.stats.dry??=0;g.stats.throws??=g.stats.INT;
g.stage=g.phase==='call'&&[1,2,3].includes(g.stage)?g.stage:1;
let active=null,lastSim=null,staticFrame=null,paused=false,prev=performance.now(),painted=0,wall=0;
const persist=()=>store(slot,g);
let updateReady=false,reloading=false;
function applyUpdate(){
  if(!updateReady||reloading||active||paused||document.hidden)return;
  reloading=true;
  location.reload();
}
const numbers=(stats)=>'<div class="statrow">'+stats.map(([key,value])=>'<div class="stat"><span>'+key+'</span><b>'+value+'</b></div>').join('')+'</div>';
function defenseStats(){
  const s=g.stats;
  return numbers([['Sacks',s.SACK],['TFL',s.TFL],['Échappés',s.FUMBLE],['INT',s.INT],['Pertes',s.loss+' v'],['XP',fmt(s.points)]]);
}
function situation(text,spot,owner='ROU',line=null){
  $('situation').textContent=text;$('where').textContent=spot==null?'':teamSpot(spot,owner);
  $('strip').hidden=spot==null;
  $('strip').querySelector('i').style.left=(owner==='FLO'?100-spot:spot)+'%';
  $('strip').querySelector('b').hidden=line==null;
  if(line!==null)$('strip').querySelector('b').style.left=line+'%';
}
function downText(){
  return ordinal(g.down)+' et '+(g.line===100?'but':Math.max(1,g.line-g.spot));
}
function score(){
  $('quarter').textContent=ordinal(g.q)+' quart';
  $('time').textContent=clock(g.clock);
  $('floPts').textContent=g.score;
  $('numbers').innerHTML=defenseStats();
  situation(downText(),g.spot,'ROU',g.line);
}
function soundUI(){
  $('sound').innerHTML=icon(audio?'sound':'mute');
  $('sound').setAttribute('aria-label',audio?'Couper le son':'Activer le son');
  $('sound').setAttribute('aria-pressed',audio);
  G.toggle(audio);
}
function mini(canvas,f){
  const ctx=canvas.getContext('2d');
  const w=canvas.width=520,h=canvas.height=244;
  ctx.imageSmoothingEnabled=false;
  for(let i=0;i<4;i++){
    ctx.fillStyle=i%2?'#287c56':'#27875b';ctx.fillRect(0,i*61,w,61);
    ctx.fillStyle='#99ddb766';ctx.fillRect(0,i*61,w,2);
    for(let j=1;j<5;j++)for(let x of [16,221,289,494])ctx.fillRect(x,61*i+j*12.2,12,2);
  }
  const rnd=G.rng(82);
  for(let i=0;i<660;i++){ctx.fillStyle=rnd()>.5?'#ace99824':'#153f372b';ctx.fillRect(w*rnd(),h*rnd(),3,2)}
  ctx.fillStyle='#6bcaff';ctx.fillRect(0,h-23,w,4);
  for(const [i,[x,y]] of f.pos.entries()){
    const px=260+Math.sign(x)*Math.pow(Math.abs(x)/19,.77)*222,py=201-y*13.75;
    const size=i<f.dl?37:41;
    ctx.fillStyle='#07273473';ctx.beginPath();ctx.ellipse(px+2,py+13,18,7,0,0,7);ctx.fill();
    ctx.drawImage(G.sprite(true,-1,0,0,i%3),Math.round(px-size/2),Math.round(py-size*.73),size,Math.round(size*26/22));
  }
}
function playArt(index){
  const {def}=G.setup(g.form,index,g.seed);
  const arrows=[],players=[];
  const xp=x=>120+Math.sign(x)*Math.pow(Math.abs(x)/20,.74)*105;
  for(const d of def){
    const x=xp(d.x),y=76-4.84*d.y;
    if(d.rush){
      const u=xp(d.gap);
      arrows.push('<path d="M'+x+' '+y+' Q'+x+' 84 '+u+' 99" stroke="#ffd23b" fill="none" stroke-width="3.5"/><path d="M'+(u-5)+' 96 l5 11 5 -11Z" fill="#ffdd48"/>');
    }else if(d.mark){
      arrows.push('<path d="M'+x+' '+y+' L'+xp(d.mark.x)+' 92" stroke="#94d3ff" fill="none" stroke-width="2" stroke-dasharray="4 4"/>');
    }
    players.push('<path d="M'+(x-4.4)+' '+(y-4.4)+'l8.8 8.8m0-8.8-8.8 8.8" stroke="'+(d.rush?'#fff8e4':'#a8dfff')+'" stroke-width="3.7" stroke-linecap="round"/>');
  }
  return '<svg viewBox="0 0 240 116" class="scheme" aria-hidden="true"><path d="M6 80H234" stroke="#ecddff" stroke-opacity=".5" stroke-dasharray="5 4"/>'+arrows.join('')+players.join('')+'</svg>';
}
function choose(step){
  if(g.phase!=='call'||active||paused)return;
  sound('call');g.stage=step;render();
}
function buildCalls(){
  $('fronts').innerHTML=G.fronts.map((f,i)=>'<button type="button" data-i="'+i+'" aria-label="'+f.name+', '+f.note+'"><canvas class="mini" aria-hidden="true"></canvas><span class="choiceLine"><span><strong>'+f.name+'</strong><small>'+f.note+'</small></span>'+icon('next')+'</span></button>').join('');
  [...$('fronts').children].forEach((b,i)=>mini(b.querySelector('canvas'),G.fronts[i]));
  $('plays').innerHTML=G.plays.map((p,i)=>'<button type="button" data-i="'+i+'" aria-label="'+p.name+', '+p.note+', '+p.gaps.length+' en pression"><span class="sketch"></span><span class="choiceLine"><span><strong>'+p.name+'</strong><small>'+p.note+'</small></span><em>'+icon('bolt')+p.gaps.length+'</em></span></button>').join('');
  for(const [id,key,n] of [['fronts','form',1],['plays','play',2]]){
    $(id).addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||g.phase!=='call'||active||paused||g.stage!==n)return;
      G.start();g[key]=+b.dataset.i;choose(n+1);
    });
  }
  $('back').onclick=()=>choose(1);
  $('edit').onclick=()=>choose(2);
}
function view(mode){
  const pick=mode==='select';
  $('shell').dataset.phase=g.phase;
  $('kickoff').hidden=mode!=='kickoff';
  $('pick').hidden=!pick;
  $('gameview').hidden=pick||mode==='kickoff';
  $('prebar').hidden=mode!=='ready';
  $('gameview').dataset.view=mode;
  $('shell').dataset.step=pick?g.stage:3;
  if(pick){
    const first=g.stage===1;
    $('fronts').hidden=!first;$('plays').hidden=first;$('back').hidden=first;
    $('path').textContent=first?'Livre de jeux':G.fronts[g.form].name;
    $('prompt').textContent=first?'Choisis ta formation':'Choisis ton blitz';
    $('picktip').textContent=first?'Six formations. Aucune intention de jouer doux.':'Jaune · Pression   /   Bleu · Couverture';
    if(!first)[...$('plays').children].forEach((b,i)=>b.querySelector('.sketch').innerHTML=playArt(i));
  }
  if(mode==='ready'){
    $('chosenForm').textContent=G.fronts[g.form].name+' · '+G.plays[g.play].gaps.length+' en pression';
    $('chosenPlay').textContent=G.plays[g.play].name;
  }
  if(window.scrollY>0)window.scrollTo(0,0);
}
function action(name,kind='next',replay=false,disabled=false){
  $('go').innerHTML=icon(kind)+'<span>'+name+'</span>';
  $('go').disabled=disabled;$('replay').hidden=!replay;
}
function content(html=''){
  $('report').hidden=!html;$('report').innerHTML=html;
}
function banner(html='',kind='big'){
  $('banner').hidden=!html;$('banner').className=kind;$('banner').innerHTML=html;
}
function slug(text=''){
  $('slug').hidden=!text;$('slug').textContent=text;
}
function title(a,b,c=''){
  return '<div><div class="eyebrow">'+a+'</div><h2>'+b+'</h2>'+(c?'<h3>'+c+'</h3>':'')+'</div>';
}
function flag(main,detail){
  banner('<div class="flag"><b>'+main+'</b><i>'+detail+'</i></div>','hit');
}
function summary(eyebrow,label,text,detail=''){
  content('<div class="info"><div class="eyebrow">'+eyebrow+'</div><h2>'+label+'</h2><p>'+text+'</p></div>'+detail);
}
const metrics=list=>'<div class="detail">'+numbers(list)+'</div>';
function nextLabel(){
  if(g.clock===0)return g.q===4?'Bilan du match':g.q===2?'Mi-temps':'Fin du quart';
  if(g.next==='kickoff')return 'Kickoff';
  return g.next==='punt'?'Voir le punt':g.next==='ko'?'Simuler l’attaque':'Prochain essai';
}
function periods(){
  return '<div class="periods">'+['Équipe','Q1','Q2','Q3','Q4','Tot.','Flo',...g.periods,g.score,'Rouges',0,0,0,0,0].map(t=>'<span>'+t+'</span>').join('')+'</div>';
}
const quips={
 SACK:['Le quart vient de faire connaissance avec le gazon. Il en reste sur sa grille.','La ligne offensive a regardé passer le blitz. Excellentes places, d’ailleurs.','Le quart a demandé deux secondes de plus. Flo a refusé.','Le quart cherche son protège-dents. Son garde cherche encore qui bloquer.','Le ballon a reculé. La confiance du quart aussi.','Son premier choix était couvert. Son deuxième, c’était le sol.'],
 TFL:['Le porteur a vu le trou. Il y avait déjà un mauve dedans.','Le porteur a changé de direction. Le problème l’a suivi.','La course est étouffée derrière la ligne. Le porteur va demander les directions.','Les Rouges voulaient établir la course. Ils ont établi un recul.'],
 INT:['Une belle lecture du nº %n. Pour une fois, la passe arrive dans les bonnes mains.','Le nº %n connaissait le tracé avant le receveur.','Les Rouges viennent de trouver leur meilleur receveur. Il porte le nº %n en mauve.'],
 FUMBLE:['Le nº %n ramasse le ballon. Flo hésite à le rendre à KO.','Le nº %n récupère l’échappé. KO cherche déjà une longue passe.','Le nº %n se jette sur le ballon. Les Rouges se jettent des regards.']
};
function penaltyText(){
  const r=g.last;
  if(r.safety)return 'Le porteur est plaqué dans sa zone des buts. Deux points pour Flo et un coup de pied de sûreté des Rouges.';
  if(r.type==='INC'){
    if(r.pass==='PBU')return 'Le nº '+r.num+' dévie la passe. Zéro verge et le chrono s’arrête.';
    if(r.pass==='DROP')return 'Le receveur avait le ballon. Pendant environ un quart de seconde.';
    return 'La passe a trouvé du gazon. Aucun gain, le chrono s’arrête.';
  }
  if(g.next==='punt')return 'Les Rouges sont rendus au quatrième essai. C’est l’heure du dégagement.';
  const list=quips[r.type];
  return list[(g.stats[r.type]-1)%list.length].replace('%n',r.num);
}
function showResult(){
  const r=g.last;
  if(r.rev===2){
    if(!lastSim||lastSim.seed!==r.seed)lastSim=G.simulate(r.form,r.play,r.seed,r.spot,r.hurry);
    staticFrame=lastSim.frames.at(-1);
  }
  const headline=r.safety?'Sûreté !':looseText[r.type];
  const detail=r.type==='INC'?(r.pass==='PBU'?'Déviée · 0 verge':r.pass==='DROP'?'Relâchée · 0 verge':'Trop longue · 0 verge'):r.safety?'+2 points pour Flo':r.type==='INT'?'Nº '+r.num+' • Ballon à Flo':'Nº '+r.num+' • Perte de '+count(r.lost,'verge');
  flag(headline,detail);
  if(!['INT','INC'].includes(r.type))$('banner').classList.add('top');
  const label=g.clock===0?'Fin du '+ordinal(g.q)+' quart':g.next==='ko'?'À KO de jouer':downText();
  if(g.next==='ko')situation(r.safety?'Coup de pied de sûreté':'Revirement',g.ourBall,'FLO');
  let msg=penaltyText();
  if(g.clock===0&&g.q%2===0)msg=g.q===2?(g.receiveFirst?'C’est la mi-temps. Les Rouges recevront le ballon au retour.':'C’est la mi-temps. KO va recevoir le ballon au retour.'):'Plus une seconde au cadran. La défensive a fini son quart de travail.';
  summary((g.warning?'Avertissement de 2 min · ':'')+G.fronts[r.form].name+' · '+G.plays[r.play].name,label,msg,
    metrics([['Jeu',r.time.toFixed(1).replace('.',',')+' s'],['Pertes',g.stats.loss+' v'],['Défense','+'+r.value+' XP']]));
  action(nextLabel(),'next',r.rev===2);
  $('status').textContent=headline+' '+detail+' '+label;
}
function coachQuote(text){
  return '<div class="narrator"><img id="coach" alt="Coach KO" src="assets/ko.png"><p class="quote">'+text+'</p></div>';
}
function showOffense(){
  const m=g.report,fg=m.kind==='fg';
  const again=g.clock===0?'Fin du '+ordinal(g.q)+' quart':'Prochaine série · '+teamSpot(g.spot);
  banner(title('L’attaque de KO',fg?'+3 points':'0 point',m.comment||count(m.plays,'jeu')+' en '+clock(m.time)));
  situation('Série de KO',m.start,'FLO');
  const vals=metrics([['Jeux',m.plays],['Verges',(m.gain>0?'+':'')+m.gain],['Temps',clock(m.time)]]);
  content('<div class="info"><div class="eyebrow">'+(m.cut?'Changement de quart · ':'')+again+'</div><h2>'+reports[m.kind]+'</h2></div>'+coachQuote(m.text)+vals);
  action(g.clock===0||fg?nextLabel():'Retour en défense');
  $('status').textContent=reports[m.kind]+' '+m.text;
}
function showInterval(){
  const half=g.q===3;
  banner(title(half?'Pause du vestiaire':'On change de côté',half?'Mi-temps':ordinal(g.q)+' quart',g.score+' – 0'));
  const kick=g.next==='kickoff',receive=half&&!g.receiveFirst;
  situation(kick?(receive?'KO reçoit le ballon':'Les Rouges reçoivent le ballon'):'Changement de quart',null);
  const message=kick?(receive?'Les Rouges bottent le ballon à Flo. KO dit qu’il a fait des ajustements.':'Flo botte le ballon aux Rouges. À ta défense de jouer !')
    :'La série reprend au même endroit. '+(g.next==='ko'?'KO récupère le ballon.':g.next==='punt'?'Les Rouges vont dégager.':'Au tour de la défense.');
  summary('Fin du '+ordinal(g.q-1)+' quart',half?'Respire un peu':'On continue',message,
    '<div class="detail">'+periods()+'</div>');
  action(nextLabel());
}
function showFinal(){
  const s=g.stats,best=Math.max(s.points,load(bestKey,0));store(bestKey,best);
  banner(title('Fin du match',g.score>0?'Victoire !':'Match nul','Flo '+g.score+' – 0 Rouges'));
  $('quarter').textContent='Final';situation('4 quarts terminés',null);
  const note=s.fg===0?'KO n’a pas marqué un seul point. Il demande une prolongation de contrat.':s.fg===1?'Un placement. KO appelle ça une performance collective.':'Le botteur a marqué tous les points de l’attaque. KO a déjà préparé son discours.';
  summary('Record local · '+fmt(best)+' XP',fmt(s.points)+' XP',note,
    '<div class="detail">'+periods()+'</div>'+metrics([['Sacks',s.SACK],['TFL',s.TFL],['INT',s.INT],['Échappés',s.FUMBLE]]));
  action('Rejouer','replay');
}
function paint(){
  if($('gameview').hidden)return;
  if(active?.kind==='sim'||active?.kind==='replay'){
    const snap=active.snap;const a=snap.frames[Math.min(Math.floor(active.time*60),snap.frames.length-1)];
    field.draw(g,a,wall,snap);
  }else if(active?.kind==='punt')field.punt(g,active.time/active.duration);
  else if(g.phase==='puntResult')field.punt(g,1);
  else field.draw(g,staticFrame,wall,staticFrame?lastSim:null);
}
function render(){
  score();slug();banner();staticFrame=null;
  if(g.phase==='kickoff'){
    view('kickoff');content();
    $('status').textContent=$('kickoff').textContent;
    active={kind:'kickoff',time:0,speed:1,duration:1.25};
    persist();return;
  }
  if(g.phase!=='call')view(g.phase==='result'||g.phase==='puntResult'?'still':'info');
  if(g.phase==='call'){
    view(g.stage===3?'ready':'select');content();action('Lancer le jeu','play');
    $('status').textContent=downText()+', ballon '+teamSpot(g.spot);
  }else if(g.phase==='result')showResult();
  else if(g.phase==='puntResult'){
    const a=g.punt;
    situation('Ballon à Flo',a.received,'FLO');
    flag('Punt !',a.distance+' verges');
    const msg=a.touch?'Le ballon a traversé la ligne des buts. KO repart de sa ligne de 20.':'Retour de '+count(a.back,'verge')+'. La défensive envoie KO au travail.';
    summary('4e essai · Dégagement','Ballon à Flo',g.clock===0&&g.q%2===0?'Le ballon est retombé après le coup de sifflet.':msg,
      metrics([['Départ',teamSpot(a.received,'FLO')],['Punts',g.stats.punts],['Défense','+150 XP']]));
    action(nextLabel());
  }else if(g.phase==='offense')showOffense();
  else if(g.phase==='interval')showInterval();
  else if(g.phase==='final')showFinal();
  persist();applyUpdate();
  if(!$('gameview').hidden){field.resize();paint()}
}
function waitForPlay(replay){
  const snap=replay?lastSim:G.simulate(g.form,g.play,g.seed,g.spot,g.stats.dry>=2);
  if(!replay)lastSim=snap;
  const speed=replay ? .36 : .83;
  view('live');
  active={kind:replay?'replay':'sim',time:0,duration:snap.duration,speed,snap,hit:false,block:0};
  banner();slug(replay?'Reprise · Ralenti':'En jeu');
  if(replay){situation(ordinal(g.last.down)+' et '+Math.max(1,g.line-g.last.spot),g.last.spot,'ROU',g.line)}
  summary(G.fronts[snap.form].name+' · '+G.plays[snap.play].name,replay?'Reprise':'Blitz !',
    replay?'Les mêmes 22 joueurs, au ralenti.':'Les mauves se lancent à la poursuite du porteur du ballon.',
    metrics([['Pression',G.fronts[snap.form].rush[snap.play].length],['Couverture',11-G.fronts[snap.form].rush[snap.play].length]]));
  action(replay?'Fin de reprise':'Jeu en cours',replay?'next':'bolt',false,!replay);
  sound('snap');field.resize();paint();
}
function playPunt(){
  view('live');
  active={kind:'punt',time:0,speed:1,duration:2.45,kicked:false};
  staticFrame=null;banner();slug('4e essai · Punt');
  situation(downText(),g.spot,'ROU',g.line);
  summary('Les Rouges dégagent','Punt !','KO sort sa feuille de jeux. On espère que le botteur s’est réchauffé.');
  action('Dégagement','ball',false,true);
}
function playOffense(){
  view('info');
  const {q0,clock0,start}=g.report;
  active={kind:'ko',time:0,speed:1,duration:2.65};
  staticFrame=null;slug();banner(title('Attaque de Flo','KO réfléchit…','Ça peut être long.'));
  $('quarter').textContent=ordinal(q0)+' quart';$('time').textContent=clock(clock0);
  situation('Attaque de Flo',start,'FLO');
  content(coachQuote('J’ai un jeu qui va marcher cette fois.')+'<div class="liveDots"><i></i><i></i><i></i></div>');
  action('Voir le résultat');
}
function finishActive(){
  const a=active;active=null;
  if(!a)return;
  if(a.kind==='kickoff'){advance();return}
  if(a.kind==='sim'){
    G.settleDefense(g,a.snap);
    if(['FUMBLE','INT'].includes(g.last.type)||g.last.safety)sound('turn');
  }else if(a.kind==='punt'){G.finishPunt(g)}
  else if(a.kind==='ko'){sound(g.report.kind==='fg'?'turn':'ko')}
  render();
}
function newMatch(){
  g=G.fresh();g.seed=arraySeed();lastSim=null;staticFrame=null;active=null;render();
}
function next(){
  if(paused)return;
  G.start();
  if(active){if(['replay','ko'].includes(active.kind))finishActive();return}
  if(g.phase==='call'){if(g.stage===3)waitForPlay(false);return}
  sound('call');
  if(g.phase==='final'){newMatch();return}
  advance();
}
function advance(){
  if(g.next==='call'&&g.clock!==0)g.seed=arraySeed();
  G.advance(g);
  if(g.phase==='call')g.stage=1;
  if(g.phase==='punt')playPunt();
  else if(g.phase==='offense'){persist();playOffense();field.resize();paint()}
  else{if(g.phase==='final')sound('win');render()}
}
function animate(now){
  const dt=Math.min(.065,(now-prev)/1000);prev=now;
  if(!paused&&!document.hidden){
    wall+=dt;
    const a=active;
    if(a){
      a.time+=dt*a.speed;
      const ratio=clamp(a.time/a.duration,0,1);
      if(a.kind==='sim'||a.kind==='replay'){
        const t=a.time;
        if(a.kind==='sim')$('time').textContent=clock(Math.max(0,g.clock-Math.floor(t)));
        while(a.block<a.snap.hits.length&&a.snap.hits[a.block].t<=t){
          if(!a.snap.hits[a.block].big&&a.block<4)sound('block');
          a.block++;
        }
        if(a.snap.passInfo&&t>=a.snap.passInfo.start&&!a.thrown){
          a.thrown=true;sound('pass');slug(a.kind==='replay'?'Reprise · Passe':'Passe !');
        }
        if(t>=a.snap.finish.time&&!a.hit){
          a.hit=true;const inc=a.snap.finish.type==='INC';sound(inc?'incomplete':'hit');
          slug((a.kind==='replay'?'Reprise · ':'')+(inc&&a.snap.finish.pass==='PBU'?'Passe déviée !':looseText[a.snap.finish.type]));
        }
      }else if(a.kind==='ko'){
        let s=g.report.clock0-Math.floor(g.report.time*ratio);
        const q=g.report.q0+(s<0?1:0);if(s<0)s+=900;
        $('time').textContent=clock(Math.max(0,s));$('quarter').textContent=ordinal(q)+' quart';
      }else if(a.kind==='punt'){
        if(!a.kicked&&ratio>.2){sound('punt');a.kicked=true}
        $('time').textContent=clock(Math.max(0,g.clock-Math.floor(g.punt.seconds*ratio)));
      }
      if(ratio===1){finishActive()}
      else if(a.kind!=='ko'&&a.kind!=='kickoff'&&now-painted>=1000/65){painted=now;paint()}
    }else if(g.phase==='call'&&g.stage===3&&now-painted>72){painted=now;paint()}
  }
  requestAnimationFrame(animate);
}
const dlg=$('dialog');
function menuPage(page){
  const btn=(action,s,primary=false)=>'<button type="button" data-menu="'+action+'" class="'+(primary?'gold':'ghost')+'">'+s+'</button>';
  const s=g.stats;
  let html;
  if(page==='rules'){
    html='<h2>Comment jouer</h2><p>Tu diriges les mauves. Choisis ta formation, ton blitz, puis lance le jeu. Les flèches jaunes montrent les couloirs de pression. La ligne bleue indique la mêlée et la jaune, le premier essai.</p><p><b>OLB Blitz</b> attaque le flanc. <b>DBL A Gap</b> vise les deux côtés du centre. En <b>Cover 0</b>, six attaquent et cinq couvrent en homme à homme. <b>CB Blitz</b> et <b>SS Blitz</b> envoient un demi de coin ou un demi de sûreté. <b>LB Cross</b> croise les secondeurs.</p><p>Les lancers des Rouges finissent au sol ou dans les mains des mauves. Une passe incomplète arrête le cadran, consomme un essai et vaut 65 XP.</p><p>Un TFL est un plaqué pour perte sur une course. Une INT ou un échappé donne le ballon à KO. Au quatrième essai, les Rouges dégagent. Une sûreté vaut 2 points, un placement 3. Ici, personne ne marque de touché.</p><p>Quatre quarts de 15 minutes. Le temps entre les essais et les séries de KO est accéléré. Un tirage au sort détermine qui reçoit le premier botté d’envoi. L’autre équipe reçoit celui de la deuxième demie.</p><p>XP de défense · 100 par sack, 110 par TFL, 260 par échappé, 300 par INT. Bonus de 10 par verge perdue, 150 par punt et 200 par sûreté.</p>'+btn('menu','Retour',true);
  }else if(page==='confirm'){
    html='<h2>Recommencer ?</h2><p>La partie en cours sera remplacée. Ton meilleur pointage restera sur cet appareil.</p>'+btn('new','Nouvelle partie',true)+btn('menu','Annuler');
  }else{
    html='<div><div class="eyebrow">Flo Defense · Match local</div><h2>'+(g.phase==='final'?'Fin du match':'Pause')+'</h2></div>'+periods()+
      '<div>'+[['Jeux défensifs',s.snaps],['Passes tentées',s.throws],['Incomplètes / INT',s.INC+' / '+s.INT],['Sacks / TFL',s.SACK+' / '+s.TFL],['Interceptions / Échappés',s.INT+' / '+s.FUMBLE],['Verges perdues',s.loss],['Punts forcés',s.punts],['Sûretés',s.safety],['Placements de KO',s.fg],['Revirements de KO',s.koGive],['XP de défense',fmt(s.points)],['Record local',fmt(load(bestKey,0))]].map(([l,v])=>'<div class="statline"><span>'+l+'</span><strong>'+v+'</strong></div>').join('')+'</div>'+
      btn('resume',g.phase==='final'?'Fermer':'Reprendre',true)+btn('rules','Comment jouer')+btn('confirm','Recommencer');
  }
  $('menu').innerHTML=html;dlg.scrollTop=0;
}
function pause(){
  if(paused)return;
  paused=true;G.toggle(false);menuPage('menu');dlg.showModal();
}
function resume(){dlg.close();paused=false;G.toggle(audio);prev=performance.now();queueMicrotask(applyUpdate)}
dlg.addEventListener('cancel',e=>{e.preventDefault();resume()});
dlg.addEventListener('click',e=>{
  const k=e.target.closest('button')?.dataset.menu;if(!k)return;
  if(k==='resume')resume();else if(k==='new'){resume();newMatch()}else menuPage(k);
});
$('pause').addEventListener('click',pause);
$('sound').addEventListener('click',()=>{audio=!audio;store(pref,audio);soundUI();G.start();sound('call')});
$('go').addEventListener('click',next);
$('replay').addEventListener('click',()=>{if(!active&&!paused&&g.phase==='result'){G.start();waitForPlay(true)}});
document.addEventListener('visibilitychange',()=>{prev=performance.now();if(document.hidden&&active)pause()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!paused){e.preventDefault();pause()}
  if(e.code==='Space'&&!paused&&!e.repeat&&e.target===document.body){e.preventDefault();next()}
});
new ResizeObserver(()=>{field.resize();paint()}).observe($('pitch'));
document.fonts.ready.then(()=>paint());
buildCalls();soundUI();render();
requestAnimationFrame(animate);
if('serviceWorker' in navigator&&location.protocol==='https:'){
  const sw=navigator.serviceWorker;
  let controller=typeof floWorkerAtOpen==='undefined'?sw.controller:floWorkerAtOpen;
  let checking=false;
  function changed(){
    if(sw.controller&&sw.controller!==controller){
      // La première installation n’a aucune ancienne version à remplacer.
      if(controller)updateReady=true;
      controller=sw.controller;
    }
    applyUpdate();
  }
  async function check(){
    changed();
    if(checking||reloading||document.hidden||!navigator.onLine)return;
    checking=true;
    try{
      const reg=await sw.register('./sw.js',{updateViaCache:'none'});
      if(reg.active&&!reg.installing&&!reg.waiting)await reg.update();
    }catch{
      // En cas de coupure, la partie continue avec la version locale.
    }finally{checking=false}
  }
  sw.addEventListener('controllerchange',changed);
  window.addEventListener('online',check);
  window.addEventListener('pageshow',e=>{if(e.persisted)check()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
  check();
}
})();
