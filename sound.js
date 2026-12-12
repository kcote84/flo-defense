(() => {
'use strict';
let ctx,master,enabled=true,buffer;
function start(){
  if(!enabled)return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    if(!ctx){
      ctx=new AC();master=ctx.createGain();master.gain.value=.42;master.connect(ctx.destination);
      buffer=ctx.createBuffer(1,Math.ceil(2*ctx.sampleRate),ctx.sampleRate);
      const data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{ctx=null}
}
function sound(name){
  if(!ctx||!enabled||ctx.state!=='running')return;
  const now=ctx.currentTime;
  const wave=(hz,end,h,vol=.2,type='sine',delay=0)=>{
    const at=now+delay,g=ctx.createGain();
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.012);
    g.gain.exponentialRampToValueAtTime(.0001,at+h);
    g.connect(master);
    if(type==='noise'){
      const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=buffer;f.type='bandpass';f.frequency.value=hz;
      n.connect(f);f.connect(g);n.start(at);n.stop(at+h);return;
    }
    const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(end,at+h);
    o.connect(g);o.start(at);o.stop(at+h);
  };
  if(name==='call'){wave(630,910,.09,.085,'square');wave(940,1290,.08,.06,'square',.042)}
  if(name==='snap'){wave(250,66,.2,.3);wave(800,400,1.6,.16,'noise')}
  if(name==='block'){wave(160,54,.13,.22,'triangle');wave(550,200,.15,.09,'noise')}
  if(name==='hit'){wave(149,33,.38,.7);wave(800,700,.38,.46,'noise');wave(1370,1720,.49,.14,'sine',.25);wave(930,300,1.4,.24,'noise',.12)}
  if(name==='pass'){wave(1700,420,.42,.17,'noise');wave(1250,430,.35,.055,'triangle')}
  if(name==='incomplete'){wave(810,300,.21,.24,'noise');wave(1450,1390,.26,.067,'sine',.13)}
  if(name==='punt'){wave(360,73,.33,.31);wave(1880,220,.7,.15,'noise')}
  if(name==='turn'||name==='win'){[261,329,392,523,659].forEach((v,i)=>wave(v,v*1.005,.41,.13,'triangle',i*.095));wave(900,200,1.72,.32,'noise')}
  if(name==='ko'){[312,277,247,180].forEach((v,i)=>wave(v,v*.88,.34,.12,'triangle',i*.16))}
}
function toggle(v){enabled=v;if(master)master.gain.value=v?.42:0}
Object.assign(window.FD,{sound,start,toggle});
})();
