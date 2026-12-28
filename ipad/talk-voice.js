/* Better ears and voice for Claude on the iPad (28 Dec 2026): Microsoft Speech through the server function ipad-talk, in place of the iPad's own, which goes deaf after the first sentence (WebKit bug 321436). Claude still gives every answer. HANDOVER.md, rule 36.
   The iPad records one sentence, notices by the silence that it is finished, and sends it. Nothing is sent while nobody speaks, nothing is kept. X.voice comes from the server; while it is not true, talk.js uses the iPad's own. */
{
const X=window.IPADTALK,AC=window.AudioContext||window.webkitAudioContext,MD=navigator.mediaDevices;
if(X&&X.send&&AC&&MD&&MD.getUserMedia){
const RATE=16000,WAIT=8000,PAUSE=900,LONGEST=15000,BEFORE=400;      /* milliseconds: nobody speaks, the sentence is over, the longest sentence, kept from before the first loud sound */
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
    const src=c.createMediaStreamSource(s),p=c.createScriptProcessor(2048,1,1),ms=2048/c.sampleRate*1000;this.nodes=[src,p];src.connect(p);p.connect(c.destination);
    this.parts=[];this.rate=c.sampleRate;let floor=.004,top=0,loud=0,still=0,t=0,open=false;
    p.onaudioprocess=e=>{if(this.dead||this.over)return;if(!open){open=true;this.call('onopen')}
      const d=new Float32Array(e.inputBuffer.getChannelData(0));let q=0;for(const x of d)q+=x*x;q=Math.sqrt(q/d.length);t+=ms;this.parts.push(d);
      /* the shop's own noise: learned quickly when it gets quieter, slowly when it gets louder */
      floor=q<floor?floor*.8+q*.2:Math.min(.05,floor*(this.got?1.001:1.01));const line=Math.max(.01,floor*3);
      if(!this.got){loud=q>line?loud+ms:0;if(loud>=160){this.got=true;t=0;this.call('onvoice');return}
        while(this.parts.length*ms>BEFORE+loud)this.parts.shift();if(t>=WAIT){this.free();this.call('onend')}return}
      /* finished = quiet, or much quieter than the customer was: people talking behind them don't keep it waiting (real iPad, 28 Dec: twice the full 15 seconds) */
      top=Math.max(top*.995,q);still=q<Math.max(line*.7,top*.15)?still+ms:0;if(still>=PAUSE||t>=LONGEST)this.stop()}}
  async stop(){if(this.over||this.dead)return;this.over=true;this.free();if(!this.got)return this.call('onend');this.call('onsent');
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
