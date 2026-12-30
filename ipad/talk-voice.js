/* Better ears and voice for Claude on the iPad (28 Dec 2026): Microsoft Speech through the server function ipad-talk, in place of the iPad's own, which goes deaf after the first sentence (WebKit bug 321436). Claude still gives every answer. HANDOVER.md, rule 36.
   The iPad records one sentence, notices by the silence that it is finished, and sends it. Nothing is sent while nobody speaks, nothing is kept. X.voice comes from the server; while it is not true, talk.js uses the iPad's own. */
{
const X=window.IPADTALK,AC=window.AudioContext||window.webkitAudioContext,MD=navigator.mediaDevices;
if(X&&X.send&&AC&&MD&&MD.getUserMedia){
const RATE=16000,WAIT=8000,PAUSE=800,LONGEST=12000,BEFORE=400;      /* milliseconds: nobody speaks, the sentence is over, the longest sentence, kept from before the first loud sound */
/* when a sentence begins and ends, from the loudness alone; its own function, so tests/ipad-ear.mjs can try it with a quiet and a loud shop.
   The noise of the shop is what is there most of the time before somebody speaks, and is remembered for the next sentence. Before 28 Dec 2026, 1:15 PM it always began at "quiet": in a noisy shop the noise itself counted as speech and the end was not noticed (real iPad: 7 to 13 seconds, twice nothing but noise sent) */
let room=0;
const ear=(ms,wait=WAIT)=>{const was=room;let hist=[],noise=room||.004,top=0,loud=0,still=0,t=0,got=false;return{level:()=>[noise,top],step(q){t+=ms;
  if(!got){hist.push(q);if(hist.length*ms>1500)hist.shift();if(hist.length*ms>=250)noise=Math.min(.08,was?was*3:.08,Math.max(.002,[...hist].sort((a,b)=>a-b)[Math.floor(hist.length*.2)]));else return'';
    loud=q>Math.max(.008,noise*2.2)?loud+ms:Math.max(0,loud-ms);if(loud>=160){got=true;room=noise;t=0;top=q;return'voice'}if(t>=wait){room=noise;return'nobody'}return''}
  /* over = back at the noise of the shop, or much quieter than the customer was; a short clatter does not start the waiting again */
  top=Math.max(top*.999,q);still=q<Math.max(.006,noise*1.6,top*(t>5000?.4:.3))?still+ms:Math.max(0,still-2*ms);return still>=PAUSE||t>=LONGEST?'end':''}}};
X.ear=ear;
let ctx=null;const ready=async()=>{if(!ctx||ctx.state==='closed')ctx=new AC();if(ctx.state!=='running')await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,1500))]);return ctx};
/* Safari lets a page make sound only after a touch: talk.js calls this at every touch */
X.unlock=()=>{if(X.voice)ready().catch(()=>{})};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
/* the parts recorded, as one WAV file of 16,000 samples a second */
function wav(parts,rate){const n=parts.reduce((s,p)=>s+p.length,0),all=new Float32Array(n);let at=0;for(const p of parts){all.set(p,at);at+=p.length}
  const k=rate/RATE,m=Math.floor(n/k),v=new DataView(new ArrayBuffer(44+m*2)),str=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  str(0,'RIFF');v.setUint32(4,36+m*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,m*2,true);
  for(let i=0;i<m;i++){const a=Math.floor(i*k),b=Math.min(n,Math.max(a+1,Math.floor((i+1)*k)));let s=0;for(let j=a;j<b;j++)s+=all[j];v.setInt16(44+i*2,Math.max(-1,Math.min(1,s/(b-a)))*32767,true)}
  return new Uint8Array(v.buffer)}
const gone=e=>{if(/^(off|limit|setup)$/.test(e))X.voice=false};      /* used up or not set up: from now on the iPad's own */
/* has the shape of the browser's SpeechRecognition, plus onopen (the microphone is really open), onvoice (somebody speaks) and onsent (the sentence is on its way) */
X.SR=class{
  constructor(){this.lang='en-IN';this.own=true}
  start(){this.run().catch(e=>{this.free();if(this.dead)return;this.call('onerror',{error:/NotAllowed|Security/.test(e&&e.name)?'not-allowed':/NotFound/.test(e&&e.name)?'audio-capture':'network'});this.call('onend')})}
  call(f,e){if(!this.dead&&this[f])this[f](e||{})}
  async run(){const c=await ready(),s=await MD.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});this.stream=s;if(this.dead)return this.free();
    if(c.state!=='running')await c.resume();if(this.dead)return this.free();
    const src=c.createMediaStreamSource(s),p=c.createScriptProcessor(2048,1,1),ms=2048/c.sampleRate*1000,hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=120;      /* the hum of fans is not speech */
    this.nodes=[src,hp,p];src.connect(hp);hp.connect(p);p.connect(c.destination);
    this.parts=[];this.rate=c.sampleRate;let open=false;const E=this.E=ear(ms,this.wait);
    p.onaudioprocess=e=>{if(this.dead||this.over)return;if(!open){open=true;this.call('onopen')}
      const d=new Float32Array(e.inputBuffer.getChannelData(0));let q=0;for(const x of d)q+=x*x;q=Math.sqrt(q/d.length);this.parts.push(d);
      const w=E.step(q);if(w==='voice'){this.got=true;this.call('onvoice')}else if(w==='nobody'){this.free();this.call('onend')}else if(w==='end')this.stop();else if(!this.got)while(this.parts.length*ms>BEFORE+300)this.parts.shift()}}
  async stop(){if(this.over||this.dead)return;this.over=true;this.free();if(!this.got)return this.call('onend');this.call('onsent');if(X.log&&this.E)X.log('q'+this.E.level().map(v=>Math.round(v*1000)).join('_'));
    try{const r=await X.send({act:'hear',lang:this.lang,wav:b64(wav(this.parts,this.rate))},12000);this.parts=[];if(this.dead)return;
      if(r&&r.error){gone(r.error);this.call('onerror',{error:'network'})}else if(r&&r.text){const x=[r.text,...(r.alt||[])].map(t=>({transcript:t}));x.isFinal=true;this.call('onresult',{results:[x]})}}
    catch(e){this.call('onerror',{error:'network'})}this.call('onend')}
  abort(){this.dead=true;this.parts=[];this.free()}
  /* lets the microphone go, so the iPad leaves its call sound and the voice comes at normal strength */
  free(){for(const n of this.nodes||[])try{n.onaudioprocess=null;n.disconnect()}catch(e){}this.nodes=null;if(this.stream)for(const t of this.stream.getTracks())t.stop();this.stream=null}
};
/* ---------- the voice ---------- */
const kept=new Map();let now=null,turn=0;      /* kept: sentences said before, so the greeting is not paid for each time */
X.hush=()=>{turn++;const n=now;now=null;if(n){n.done();try{n.src.stop()}catch(e){}}};
/* resolves when the sentence is over; false = not possible, talk.js then takes the iPad's own voice */
X.speak=async(t,l)=>{if(!X.voice)return false;X.hush();const my=turn,k=l+'|'+t;let a=kept.get(k);
  if(!a){const r=await X.send({act:'voice',lang:l,text:t},9000).catch(()=>null);if(!r||!r.mp3){gone(r&&r.error||'');return my===turn?false:undefined}
    const s=atob(r.mp3),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const c=await ready();a=await c.decodeAudioData(u.buffer);kept.set(k,a);if(kept.size>30)kept.delete(kept.keys().next().value)}
  if(my!==turn)return;const c=await ready();if(my!==turn)return;if(c.state!=='running')return false;
  await new Promise(done=>{const src=c.createBufferSource();src.buffer=a;src.connect(c.destination);const end=setTimeout(done,a.duration*1000+1500);now={src,done:()=>{clearTimeout(end);done()}};src.onended=now.done;X.log&&X.log('v0');src.start()});if(my===turn)now=null};
}}
