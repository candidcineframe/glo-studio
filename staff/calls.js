/* Staff link: voice calls between two people of the same company (Vasanth: both companies). Server half: setup-staff-calls.sql, staff-ice.
   The voice goes from phone to phone, locked on the way (WebRTC); the server only passes on how the two phones reach each other. Nothing is recorded.
   What a web app on a phone cannot do, so the screens say it: ring for long while it is closed (it gets alerts, five at most), and go on
   hearing this person when the iPhone locks or another app is in front (the phone switches the microphone off until they come back).
   So the screen is kept on during a call, and the other side is told when somebody can't be heard.
   More calls at once (four at most): one is in front, the others on hold. Every call is one line between two phones. Joining them happens on the phone
   that joins: it mixes the voices and sends each person everybody else (wire). So when that phone leaves, the joined call is over for all.
   Speaker or ear: Android goes by the microphone in use, iPhone by the output of a player; neither is promised to a web app, so the button says it when it can't.
   Draws in its own box (#call) above everything, so the rest of the app can be used during a call. window.SLDEMO.calls answers in the test copy. */
window.SLCALLS=(H,M)=>{
const{both,within,CO,S,ui,L,V,own,co,esc,ic,nm,say,draw}=H,CFG=window.GLO_CONFIG||{},demo=window.SLDEMO&&SLDEMO.calls,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const box=document.createElement('div');box.id='call';box.hidden=true;document.querySelector('#root').append(box);
/* c = the call in front. st: calling, ringing (somebody calls me), joining, talking, over. calls = all of this phone: held = on hold, grp = joined together */
let c=null,calls=[],off=!demo&&!CFG.supabaseUrl,misses=0,small=false,adding=false,muted=false,quiet=false,flash='';
/* more = the server knows a second call (setup-staff-calls.sql, second version); without it everything is as before: one call */
let more=false;const MAX=4,live=k=>calls.includes(k)&&k.st!=='over',lives=()=>calls.filter(live),team=()=>lives().filter(k=>k.grp);
const drop=k=>{clearTimeout(k.gone);calls=calls.filter(x=>x!==k);if(c===k)c=null},name=k=>within(k.co,()=>nm(k.who)),note=t=>{flash=t;clearTimeout(note.t);note.t=setTimeout(()=>{flash='';paint()},4500);paint()};
/* the owner's switch, one per company, off at first; undefined = not asked yet */
const sw={};
async function srv(act,arg){
 if(S.noSignal)throw Object.assign(new Error('no signal'),{net:true});if(demo)return demo.rpc(S.tok,act,arg||{});
 const k=new AbortController(),t=setTimeout(()=>k.abort(),12000);
 try{const r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/staff_call',{method:'POST',signal:k.signal,cache:'no-store',headers:{apikey:CFG.supabaseKey,'content-type':'application/json'},body:JSON.stringify({p_token:S.tok,p_act:act,p_arg:arg||{}})});
  if(r.status===404){off=true;draw();return{ok:false,error:'off'}}if(!r.ok)throw 0;return await r.json()}
 catch(e){throw Object.assign(new Error('no signal'),{net:true})}finally{clearTimeout(t)}}

/* ---------- sounds of the phone ---------- */
let ac=null,ringT=0;addEventListener('pointerdown',()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume()}catch(e){}});
function tone(f,at,len,vol){try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.setValueAtTime(vol,t+len-.03);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+len)}catch(e){}}
let ringK='';function ring(kind){if(ringK===(kind||''))return;ringK=kind||'';clearInterval(ringT);ringT=0;try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}if(!kind)return;
 const go=kind==='in'?()=>{[0,.4].forEach(d=>{tone(660,d,.18,.2);tone(880,d+.18,.18,.2)});try{navigator.vibrate&&navigator.vibrate([400,200,400])}catch(e){}}:kind==='wait'?()=>{tone(660,0,.12,.05);tone(660,.2,.12,.05)}:()=>tone(425,0,1,.05);go();ringT=setInterval(go,kind==='in'?2200:3500)}
const bells=()=>ring(c&&c.st==='ringing'?'in':calls.some(k=>k!==c&&k.st==='ringing')?'wait':c&&c.st==='calling'&&!c.wait?'out':'');
const beep=()=>{tone(425,0,.18,.08);tone(425,.3,.18,.08)};

/* ---------- the line between the two phones ---------- */
let ice=null,iceAt=0;const STUN=[{urls:'stun:stun.cloudflare.com:3478'}];
async function helpers(){if(ice&&Date.now()-iceAt<3*36e5)return ice;try{const r=await fetch(CFG.supabaseUrl+'/functions/v1/staff-ice',{method:'POST',signal:AbortSignal.timeout(6000),headers:{apikey:CFG.supabaseKey,'content-type':'application/json'},body:JSON.stringify({token:S.tok})}),j=await r.json();if(r.ok&&j.iceServers){ice=j.iceServers;iceAt=Date.now();return ice}}catch(e){}return STUN}
/* on.up() connected, on.weak() line lost for the moment, on.far(x) what the other phone says about itself */
async function realLine(on){const pc=new RTCPeerConnection({iceServers:await helpers(),bundlePolicy:'max-bundle'}),t0=mic&&mic.getAudioTracks()[0];if(!t0){pc.close();throw 0}const snd=pc.addTrack(t0,mic),dc=pc.createDataChannel('say',{negotiated:true,id:1}),el=new Audio();let shut=false,now=t0;el.autoplay=true;el.setAttribute('playsinline','');
 const o={el,src:null,dest:null,stream:null,send(x){if(shut||now===x)return;now=x;snd.replaceTrack(x).catch(e=>console.warn('call',e))}};
 pc.ontrack=e=>{o.stream=e.streams[0]||new MediaStream([e.track]);o.src=null;el.srcObject=o.stream;el.play().catch(()=>{});wire()};
 pc.onconnectionstatechange=()=>{if(shut)return;const s=pc.connectionState;if(s==='connected'){on.up();try{const p=snd.getParameters();if(p.encodings&&p.encodings[0]){p.encodings[0].maxBitrate=28000;snd.setParameters(p).catch(()=>{})}}catch(e){}}else if(s==='disconnected'||s==='failed')on.weak(s==='failed')};
 dc.onmessage=e=>{try{on.far(JSON.parse(e.data))}catch(x){}};dc.onopen=()=>on.far({open:1});
 /* the whole "how to reach me" text at once: wait until the addresses are in, 2.5 seconds at most */
 const full=()=>new Promise(ok=>{if(pc.iceGatheringState==='complete')return ok(pc.localDescription.sdp);const t=setTimeout(end,2500);function end(){clearTimeout(t);pc.removeEventListener('icegatheringstatechange',see);ok(pc.localDescription.sdp)}function see(){if(pc.iceGatheringState==='complete')end()}pc.addEventListener('icegatheringstatechange',see)});
 return Object.assign(o,{async offer(again){await pc.setLocalDescription(await pc.createOffer({iceRestart:!!again}));return full()},async answer(sdp){await pc.setRemoteDescription({type:'offer',sdp});await pc.setLocalDescription(await pc.createAnswer());return full()},accept:sdp=>pc.setRemoteDescription({type:'answer',sdp}),
  tell(x){try{dc.readyState==='open'&&dc.send(JSON.stringify(x))}catch(e){}},close(){shut=true;try{o.src&&o.src.disconnect()}catch(e){}el.srcObject=null;pc.close()}})}

/* ---------- one microphone for all calls ---------- */
const SOUND={echoCancellation:true,noiseSuppression:true,autoGainControl:true};let mic=null,micSrc=null,micId='';
const grab=id=>navigator.mediaDevices.getUserMedia({audio:id?{...SOUND,deviceId:{exact:id}}:SOUND}),stopMic=s=>s&&s.getTracks().forEach(t=>t.stop());
function setMic(s){const old=mic,t=s.getAudioTracks()[0];mic=s;micSrc=null;t.enabled=!muted;const q=v=>{if(mic!==s)return;quiet=v;tellQuiet();paint()};t.onmute=()=>q(true);t.onunmute=()=>q(false);t.onended=()=>q(true);wire();if(old&&old!==s)stopMic(old)}
const micLive=()=>mic&&mic.getAudioTracks()[0].readyState==='live',tellQuiet=()=>lives().forEach(k=>k.line&&k.line.tell({quiet:quiet||muted?1:0}));
/* the phone may have ended the microphone for good, then take it again */
async function micBack(){if(demo||!mic)return;if(!micLive()){const s=await grab(micId).catch(()=>grab());if(!lives().length)return stopMic(s);setMic(s)}quiet=!!mic&&mic.getAudioTracks()[0].muted}
function micOff(){if(lives().length)return;stopMic(mic);mic=micSrc=null;micId='';muted=quiet=false;spk=true;sink='';relay.pause();relay.srcObject=null}
async function micOn(){if(demo||micLive())return true;try{const s=await grab();if(micLive()){stopMic(s);return true}setMic(s);return true}catch(e){say(e&&e.name==='NotFoundError'?L('This phone or computer has no microphone.','இந்தக் கருவியில் மைக் இல்லை.'):L('The microphone is switched off for this app. Allow it in the phone settings, then call again.','இந்த ஆப்புக்கு மைக் அனுமதி இல்லை. போன் அமைப்பில் அனுமதித்து மீண்டும் அழைக்கவும்.'));return false}}
/* who hears whom. One call: the microphone goes straight out. Joined: each gets the microphone and all the others. On hold: nothing goes out, nothing is heard */
const relay=new Audio();relay.setAttribute('playsinline','');let relayTo=null;
function wire(){if(demo||!mic)return;const T=lives().filter(k=>k.line),g=T.filter(k=>k.grp&&!k.held),mix=g.length>1,t=mic.getAudioTracks()[0];let bad=false;
 try{if(micSrc)micSrc.disconnect();T.forEach(k=>k.line.src&&k.line.src.disconnect());
  if(mix||sink){ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{});micSrc=micSrc||ac.createMediaStreamSource(mic);T.forEach(k=>{if(k.line.stream&&!k.line.src)k.line.src=ac.createMediaStreamSource(k.line.stream)})}
  if(mix)g.forEach(k=>{const d=k.line.dest=k.line.dest||ac.createMediaStreamDestination();micSrc.connect(d);g.forEach(o=>{if(o!==k&&o.line.src)o.line.src.connect(d)})});
  if(sink){relayTo=relayTo||ac.createMediaStreamDestination();T.forEach(k=>!k.held&&k.line.src&&k.line.src.connect(relayTo))}}catch(e){console.warn('call',e);bad=true}
 T.forEach(k=>{k.line.el.muted=!!k.held||!!sink&&!bad;k.line.send(k.held?null:mix&&k.grp&&!bad?k.line.dest.stream.getAudioTracks()[0]:t)})}

/* ---------- speaker or ear ---------- */
let spk=true,sink='';const phone=ios||/Android/.test(navigator.userAgent),pref=v=>{try{if(v===undefined)return localStorage.getItem('slear')==='1';localStorage.setItem('slear',v?'1':'')}catch(e){return false}};
async function ways(){if(demo)return{demo:1};const d=await navigator.mediaDevices.enumerateDevices(),of=k=>d.filter(x=>x.kind===k&&x.label);
 if(ios){const o=of('audiooutput'),ear=o.find(x=>/receiver|earpiece/i.test(x.label))||(o.length===2&&o.some(x=>/speaker/i.test(x.label))?o.find(x=>!/speaker/i.test(x.label)&&x.deviceId!=='default'):null);return ear&&relay.setSinkId?{sink:ear.deviceId}:null}
 const i=of('audioinput'),f=r=>(i.find(x=>r.test(x.label))||{}).deviceId;if(f(/bluetooth|wired|usb/i))return{head:1};const ear=f(/earpiece/i),loud=f(/speakerphone/i);return ear&&loud?{ear,loud}:null}
const cant=()=>ios?L('This iPhone keeps the sound on the loudspeaker. Use earphones for a private talk.','இந்த iPhone ஒலியை ஸ்பீக்கரிலேயே வைக்கிறது. தனியாகப் பேச இயர்போன் பயன்படுத்தவும்.'):L('This phone chooses the sound itself. Use earphones for a private talk.','இந்த போன் ஒலியைத் தானே தேர்ந்தெடுக்கிறது. தனியாகப் பேச இயர்போன் பயன்படுத்தவும்.');
async function loud(v,still){let w=null;try{w=await ways()}catch(e){}if(!lives().length)return;if(w&&w.head)return still||note(L('The sound goes to your headset.','ஒலி உங்கள் ஹெட்செட்டில் வருகிறது.'));if(!w)return still||note(cant());
 try{if(w.sink){if(v)sink='';else{sink=w.sink;wire();relay.srcObject=relayTo.stream;await relay.setSinkId(sink);await relay.play();await new Promise(r=>setTimeout(r,400));if(ac.state!=='running')throw 0}if(v)relay.pause();wire()}
  else if(w.ear){const id=v?w.loud:w.ear;let s;try{s=await grab(id)}catch(e){stopMic(mic);s=await grab(id).catch(()=>grab())}if(!lives().length)return stopMic(s);micId=id;setMic(s)}
  spk=v;if(!still)pref(!v);paint()}catch(e){sink='';spk=true;relay.pause();wire();if(!still)note(cant());paint()}}

/* ---------- keeping the screen on ---------- */
let lamp=null;async function wake(on){try{if(on){if(!lamp&&navigator.wakeLock&&!document.hidden){lamp=await navigator.wakeLock.request('screen');lamp.addEventListener('release',()=>{lamp=null});if(!c)wake(false)}}else if(lamp){const l=lamp;lamp=null;await l.release()}}catch(e){}}

/* ---------- one call from start to end ---------- */
const ENDS={over:()=>L('Call ended','அழைப்பு முடிந்தது'),miss:()=>L('No answer','பதில் இல்லை'),no:()=>L('Cannot talk now','இப்போது பேச முடியாது'),drop:()=>L('The line was lost','இணைப்பு துண்டிக்கப்பட்டது'),never:()=>L('The two phones could not reach each other. Try on Wi-Fi, or call the normal way.','இரண்டு போன்களும் இணைய முடியவில்லை. Wi-Fi-இல் முயலவும், அல்லது சாதாரணமாக அழைக்கவும்.'),net:()=>L('No signal. Try again where there is internet.','சிக்னல் இல்லை. இன்டர்நெட் உள்ள இடத்தில் மீண்டும் முயலவும்.'),full:()=>L('Four calls at once is the most','ஒரே நேரத்தில் நான்கு அழைப்புகள் மட்டும்'),busy:()=>L('Already in another call','வேறு அழைப்பில் இருக்கிறார்'),nophone:()=>L('Has not opened this app on a phone yet','இன்னும் போனில் இந்த ஆப்பைத் திறக்கவில்லை'),self:()=>L('You are in a call on another phone','வேறு போனில் நீங்கள் அழைப்பில் இருக்கிறீர்கள்'),shut:()=>L('Calls are switched off','அழைப்பு நிறுத்தப்பட்டுள்ளது'),elsewhere:()=>L('Answered on another phone','வேறு போனில் எடுக்கப்பட்டது'),x:()=>L('That did not work. Try again.','வேலை செய்யவில்லை. மீண்டும் முயலவும்.')};
/* what the other phone must know about this one */
const tellAll=k=>{if(!k.line)return;const w=k.grp?team().filter(x=>x!==k).map(name):[];k.line.tell({quiet:quiet||muted?1:0,hold:k.held?1:0,with:w})};
/* k comes to the front, with everybody joined to it; the rest goes on hold */
function front(k){c=k;lives().forEach(x=>{x.held=x.st!=='ringing'&&x!==k&&!(k.grp&&x.grp)});wire();lives().forEach(tellAll);paint()}
/* one call is gone: a joined pair of one is a normal call again, and what was on hold comes back */
function next(k,old){drop(k);const g=team();if(g.length===1)g[0].grp=false;const l=lives(),n=l.find(x=>x.st!=='ringing'&&!x.held)||l.find(x=>x.st!=='ringing')||l[0];if(c&&live(c)){wire();lives().forEach(tellAll);paint()}else if(n)front(n);else{c=old||null;micOff();paint()}}
function finish(k,why,tell){if(!live(k))return;const was=k.st;k.st='over';k.why=why;clearTimeout(k.poll);clearTimeout(k.lost);if(tell)srv(tell,{id:k.id}).catch(()=>setTimeout(()=>srv(tell,{id:k.id}).catch(()=>{}),4000));if(k.line)k.line.close();k.line=null;k.t1=Date.now();adding=false;
 if(lives().length){next(k);if(why!=='elsewhere')note(name(k)+': '+(was==='ringing'?L('missed call','தவறிய அழைப்பு'):ENDS[why]()));setTimeout(()=>SL.tick(),2600);return}
 if(c!==k){if(c)drop(c);c=k}flash='';wake(false);micOff();ring();if(was==='talking'||was==='calling')beep();paint();
 k.gone=setTimeout(()=>{drop(k);paint();SL.tick()},why==='never'||why==='nophone'?6000:why==='elsewhere'?1500:2600)}
const events=k=>({up(){if(!live(k))return;clearTimeout(k.lost);k.lost=0;k.weak=false;const first=k.st!=='talking';if(first){k.st='talking';k.t0=k.t0||Date.now()}wire();tellAll(k);wake(true);paint();if(first&&phone&&spk&&pref()&&lives().length===1)loud(false,true)},
 weak(){if(!live(k)||k.weak)return;k.weak=true;paint();mend(k,0);k.lost=k.lost||setTimeout(()=>finish(k,k.t0?'drop':'never','end'),30000)},
 far(x){if(!live(k)||!x)return;if(x.open)return tellAll(k);if(x.bye)return finish(k,'over');if('quiet'in x)k.farQuiet=x.quiet;if('hold'in x)k.farHold=x.hold;if(Array.isArray(x.with))k.farWith=x.with.slice(0,MAX).map(n=>String(n).slice(0,40));paint()}});
/* the line was lost: the one who called asks for a new way every 6 seconds */
async function mend(k,n){if(!live(k)||!k.weak||k.dir!=='out'||n>4)return;try{const sdp=await k.line.offer(true);const r=await srv('again',{id:k.id,sdp});if(!r.ok&&r.error==='gone')return finish(k,'drop')}catch(e){}setTimeout(()=>mend(k,n+1),6000)}
async function look(k){if(!live(k))return;let r=null;try{r=await srv('poll',{id:k.id,n:k.n||0,an:k.an||0});k.deaf=0}catch(e){k.deaf=(k.deaf||0)+1}
 if(!live(k))return;
 if(r){if(!r.ok)return finish(k,r.error==='gone'?(k.t0?'over':'elsewhere'):'x');
  if(['miss','no','end'].includes(r.st))return finish(k,r.st==='end'?'over':k.dir==='in'?'over':r.st);
  try{if(k.dir==='out'&&r.sdp&&r.an>(k.an||0)){k.an=r.an;if(k.st==='calling'){k.st='joining';k.lost=setTimeout(()=>finish(k,'never','end'),30000);paint()}await k.line.accept(r.sdp)}
   else if(k.dir==='in'&&r.sdp&&k.line&&r.n>k.n){k.n=r.n;const sdp=await k.line.answer(r.sdp);await srv('again',{id:k.id,n:r.n,sdp})}}catch(e){console.warn('call',e)}
 }else if(k.st==='calling'&&k.deaf>5)return finish(k,'net');
 if(live(k))k.poll=setTimeout(()=>look(k),k.st==='talking'&&!k.weak?4000:1000)}
/* another person can be called while all others are talking; not by somebody who was joined in by another phone, voices would go round */
const guest=()=>lives().some(k=>k.farWith&&k.farWith.length),canAdd=()=>more&&lives().length<MAX&&!guest()&&lives().every(k=>k.st==='talking'),canJoin=()=>{const l=lives();return l.length>1&&!guest()&&l.every(k=>k.st==='talking')&&!l.every(k=>k.grp)};
async function call(ch,w){adding=false;small=false;const L0=lives();if(L0.some(k=>k.ch===ch)||L0.length&&!canAdd())return paint();if(!S.online){return say(ENDS.net())}M.leaveThread();if(c&&c.st==='over')drop(c);
 w=w||co();const k={id:SL.uid().replace(/[^a-z0-9]/gi,''),ch,co:w,who:within(w,()=>ch.split('~').slice(1).find(x=>x!==V().me.cid)),dir:'out',st:'calling',an:0,wait:true};calls.push(k);front(k);
 if(!await micOn()){next(k);return}if(!live(k))return micOff();
 try{const l=await(demo?demo.line(events(k),k):realLine(events(k)));if(!live(k))return l.close();k.line=l;const sdp=await l.offer();if(!live(k))return;const r=await srv('start',{id:k.id,ch,co:k.co,sdp,keep:lives().filter(x=>x!==k).map(x=>x.id)});if(!live(k)){srv('end',{id:k.id}).catch(()=>{});return}if(!r.ok)return finish(k,ENDS[r.error]?r.error:'x');k.wait=false;k.noAlerts=r.alerts===false;k.busy=!!r.talking;wake(true);paint();look(k)}
 catch(e){finish(k,e&&e.net?'net':'x')}}
/* how: '' = the others go on hold, 'end' = the others are ended */
async function answer(k,how){if(!live(k)||k.st!=='ringing')return;clearTimeout(k.poll);k.st='joining';small=adding=false;const rest=lives().filter(x=>x!==k);front(k);if(how==='end')rest.forEach(hangOne);
 if(!await micOn()){if(live(k)){k.st='ringing';watchRing(k);paint()}return}if(!live(k))return micOff();
 try{const o=await srv('take',{id:k.id});if(!live(k))return;if(!o.ok)return finish(k,'over');
  const l=await(demo?demo.line(events(k),k):realLine(events(k)));if(!live(k))return l.close();k.line=l;k.n=1;const sdp=await k.line.answer(o.sdp);if(!live(k))return;const r=await srv('answer',{id:k.id,sdp});if(!r.ok)return finish(k,'elsewhere');k.lost=k.t0?0:setTimeout(()=>finish(k,'never','end'),30000);clearTimeout(k.poll);look(k)}
 catch(e){finish(k,e&&e.net?'net':'x','end')}}
const join=()=>{if(!canJoin())return;lives().forEach(k=>{k.grp=true;k.held=false});front(c);wake(true)};
function watchRing(k){k.poll=setTimeout(function see(){if(!live(k)||k.st!=='ringing')return;srv('ring').then(x=>{if(live(k)&&k.st==='ringing'&&x.ok&&!(x.call&&x.call.id===k.id))finish(k,'miss')}).catch(()=>{}).finally(()=>{if(live(k)&&k.st==='ringing')k.poll=setTimeout(see,1500)})},1500)}
/* somebody calls: asked every 5 seconds while the app is in front, and at once when an alert comes in */
let asking=false;async function check(){if(off||asking||!S.tok||!S.open||!V()||document.hidden||lives().length&&(!more||!lives().every(k=>k.st==='talking')))return;asking=true;
 try{const w=co(),r=await srv('ring',{co:w});misses=0;if(r.ok){more=!!r.more;const x=r.sw||{[w]:!!r.on};if(Object.keys(x).some(q=>sw[q]!==x[q])){Object.assign(sw,x);draw()}}if(r.ok&&r.call&&!calls.some(k=>k.id===r.call.id)&&(more||!lives().length)){
   if(own()&&!S.views[r.call.co]){await SL.load();if(!S.views[r.call.co])return}
   const k={id:r.call.id,ch:r.call.ch,co:r.call.co,who:r.call.from,dir:'in',st:'ringing',n:0};small=adding=false;if(!lives().length){if(c)drop(c);M.leaveThread();c=k}calls.push(k);paint();watchRing(k)}}
 catch(e){misses++}finally{asking=false}}
let beat=0;setInterval(()=>{beat++;if(beat%4===0||!misses&&!(sw[co()]===false&&!Object.values(sw).some(Boolean)))check()},5000);
document.addEventListener('visibilitychange',async()=>{if(!lives().length){if(!document.hidden)check();return}if(!lives().some(k=>k.line))return;
 if(document.hidden){if(ios)lives().forEach(k=>k.line&&k.line.tell({quiet:1}));return}
 wake(true);if(ac&&ac.state!=='running')ac.resume().catch(()=>{});try{await micBack()}catch(e){quiet=true}tellQuiet();paint()});
addEventListener('pagehide',()=>lives().forEach(k=>k.line&&k.line.tell({bye:1})));
function hangOne(k){if(!live(k))return;if(k.line)k.line.tell({bye:1});if(k.st==='ringing')finish(k,'over','no');else if(k.wait)finish(k,'over');else{const l=k.line;k.line=null;if(l)setTimeout(()=>l.close(),200);finish(k,'over','end')}}
/* the red button: the call in front, with everybody joined to it */
const hang=()=>{if(!c)return;if(c.st==='over'){drop(c);return paint()}(c.grp?team():[c]).forEach(hangOne)};
const big=()=>{small=false;paint()};

/* ---------- screen ---------- */
const clock=k=>{const s=Math.floor(((k.t1||Date.now())-(k.grp?Math.min(...team().map(x=>x.t0||Date.now())):k.t0))/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const line=k=>k.st==='over'?ENDS[k.why]()+(k.t0&&k.why!=='elsewhere'?', '+clock(k):''):k.st==='ringing'?L('is calling you','உங்களை அழைக்கிறார்'):k.st==='calling'?L('Calling…','அழைக்கிறது…'):k.st==='joining'?L('Connecting…','இணைகிறது…'):k.weak?L('Weak signal, trying again…','சிக்னல் குறைவு, மீண்டும் முயல்கிறது…'):k.farHold?L('On hold','காத்திருப்பில்'):clock(k);
const hint=k=>k.st==='over'?'':k.st==='calling'&&k.busy?L('They are in another call. They can see that you are calling.','அவர் வேறு அழைப்பில் இருக்கிறார். நீங்கள் அழைப்பது அவருக்குத் தெரியும்.'):k.st==='calling'&&k.noAlerts?L('Alerts are off on their phone. They see this only if the app is open.','அவர் போனில் அறிவிப்பு இல்லை. ஆப் திறந்திருந்தால் மட்டும் தெரியும்.'):k.st!=='talking'?'':demo?L('Test copy: you hear a sample sound, not a real person.','சோதனைப் பிரதி: இது மாதிரி ஒலி, உண்மையான ஆள் இல்லை.'):quiet?L('Your phone switched the microphone off. Tap Mute twice, or open this app again.','போன் உங்கள் மைக்கை நிறுத்தியது. ஒலி நிறுத்து-ஐ இருமுறை தொடவும், அல்லது ஆப்பை மீண்டும் திறக்கவும்.'):k.farHold?L('They are talking to somebody else. Please wait.','அவர் வேறொருவருடன் பேசுகிறார். காத்திருக்கவும்.'):k.farQuiet&&!k.grp?L('You can’t hear them now: muted, or their screen is off.','அவர் குரல் இப்போது வராது: மைக் நிறுத்தம், அல்லது அவர் திரை அணைந்துள்ளது.'):ios?L('Keep this app open. If the screen locks, they can’t hear you.','இந்த ஆப்பைத் திறந்தே வைக்கவும். திரை பூட்டினால் அவருக்கு உங்கள் குரல் கேட்காது.'):'';
const round=(a,i,t,cl='',x='')=>`<button type="button" data-c="${a}" class="${cl}" ${x}><i>${ic(i)}</i><span>${t}</span></button>`;
let html='';
/* Vasanth's phone holds both companies: the names and faces are those of the call's own company */
const mark=k=>both()?` <em class="of ${k.co}">${CO[k.co][0]}</em>`:'';
function paint(){bells();const k=c;if(!k||!V()){if(!box.hidden){box.hidden=true;box.innerHTML=html=''}return}within(k.co,()=>show(k))}
const small1=(a,i,t,id='',cl='')=>`<button type="button" data-c="${a}" data-id="${id}" class="${cl}">${ic(i,'s22')}<span>${t}</span></button>`;
function show(k){const g=k.grp?team():[k],many=g.length>1,n=many?g.map(x=>esc(name(x))).join(', '):esc(nm(k.who)+(both()?' ('+CO[k.co][0]+')':'')),on=k.st!=='over'&&k.st!=='ringing',wait=calls.filter(x=>x!==k&&x.st==='ringing'),held=lives().filter(x=>x.held),
 rows=wait.map(x=>`<div class="cother ask" role="alert"><b>${esc(name(x))}${mark(x)}</b><span>${L('is calling you','உங்களை அழைக்கிறார்')}</span><div>${small1('no','hang',L('Decline','மறு'),x.id,'red')}${small1('swapin','phone',L('Hold and answer','நிறுத்தி வைத்து எடு'),x.id,'go')}${small1('endin','phone',L('End and answer','முடித்து எடு'),x.id)}</div></div>`).join('')
  +(wait.length?'':[held.filter(x=>x.grp),...held.filter(x=>!x.grp).map(x=>[x])].filter(u=>u.length).map((u,i,a)=>`<div class="cother"><b>${u.map(x=>esc(name(x))+mark(x)).join(', ')}</b><span>${L('on hold','காத்திருப்பில்')}</span><div>${k.st==='talking'?small1('swap','swap',L('Change over','மாற்று'),u[0].id)+(i===a.length-1&&canJoin()?small1('join','people',a.length>1?L('Join all','அனைவரையும் இணை'):L('Join','இணை'),'','go'):''):''}</div></div>`).join(''))
  +(many&&!wait.length?`<div class="cother list">${g.map(x=>`<p><b>${esc(name(x))}${mark(x)}</b><span>${x.weak?L('weak signal','சிக்னல் குறைவு'):x.farHold?L('on hold','காத்திருப்பில்'):x.farQuiet?L('muted','ஒலி நிறுத்தம்'):''}</span><button type="button" data-c="out" data-id="${x.id}" aria-label="${L('End for ','முடி: ')}${esc(name(x))}">${ic('cross')}</button></p>`).join('')}</div>`:'');
 const pick=()=>{const L1=(own()?Object.keys(CO).filter(w=>S.views[w]&&sw[w]):[co()]).map(w=>within(w,()=>{const me=V().me.cid;return V().people.map(p=>({p,id:p.role==='owner'?V().boss:p.id})).filter(x=>x.id!==me).map(x=>({ch:'dm~'+[me,x.id].sort().join('~'),w,h:`${M.face(x.id)}<b>${esc(nm(x.id))}${mark({co:w})}</b>`}))})).flat().filter((x,i,a)=>a.findIndex(y=>y.ch===x.ch)===i&&!lives().some(y=>y.ch===x.ch));
  return`<div class="cfull" role="dialog" aria-modal="true" aria-label="${L('Add a person','ஒருவரைச் சேர்')}"><div class="cpick"><h1 class="h1">${L('Who do you want to add?','யாரைச் சேர்க்க வேண்டும்?')}</h1><p class="sub">${L('The others wait on hold until you join them.','நீங்கள் இணைக்கும் வரை மற்றவர்கள் காத்திருப்பார்கள்.')}</p>${L1.map(x=>`<button type="button" data-c="pick" data-ch="${esc(x.ch)}" data-w="${x.w}">${x.h}</button>`).join('')}</div><div class="cbtn">${round('noadd','back',L('Back','பின்'))}</div></div>`};
 const h=small?`<button type="button" class="cbar" data-c="big">${ic('phone','s20')}<b>${n}</b><span class="ct">${esc(line(k))}</span><span>${L('Open','திற')}</span></button>`:adding&&canAdd()?pick():
 `<div class="cfull" role="dialog" aria-modal="true" aria-label="${L('Voice call','குரல் அழைப்பு')}"><div class="cwho ${rows?'less':''}">${many?`<div class="cface">${g.map(x=>within(x.co,()=>M.face(x.who))).join('')}</div>`:M.face(k.who,'xl')}<h1 class="h1">${n}</h1><p class="ct" role="status">${esc(line(k))}</p><p class="sub">${esc(flash||hint(k)||(k.farWith&&k.farWith.length?L('Also in this call: ','இந்த அழைப்பில் மேலும்: ')+k.farWith.join(', '):''))}</p></div>${rows}${k.st==='over'?`<div class="cbtn">${round('hang','cross',L('Close','மூடு'))}</div>`:k.st==='ringing'?`<div class="cbtn">${round('hang','hang',L('Decline','மறு'),'red')}${round('answer','phone',L('Answer','எடு'),'go')}</div>`:`<div class="cbtn many">${round('mute','micoff',L('Mute','ஒலி நிறுத்து'),'',`aria-pressed="${muted}"`)}${phone||demo?round('spk','spk',L('Speaker','ஸ்பீக்கர்'),'',`aria-pressed="${spk}"`):''}${canAdd()?round('add','add',L('Add','சேர்')):''}${round('small','chat',L('Chat','அரட்டை'))}${round('hang','hang',many?L('End all','எல்லாம் முடி'):L('End','முடி'),'red')}</div>`}<p class="sub cnote">${L('Calls are never recorded','அழைப்புகள் பதிவு செய்யப்படுவதில்லை')}</p></div>`;
 if(h!==html){const y=box.querySelector('.cpick'),t=y&&y.scrollTop;box.innerHTML=html=h;box.className=small?'small':'';const z=t&&box.querySelector('.cpick');if(z)z.scrollTop=t}box.hidden=false}
setInterval(()=>{if(lives().some(k=>k.st==='talking'))paint()},500);
box.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b||!c)return;e.stopPropagation();const a=b.dataset.c;
const k=calls.find(x=>x.id===b.dataset.id);
 if(a==='hang')hang();if(a==='answer')answer(c,'');if(a==='big')big();if(a==='small'){if(own())SL.use(c.co);small=true;ui.sheet='';if(ui.screen!=='thread')ui.back=ui.screen==='shoot'?'shoot':'';ui.thread=c.ch;ui.screen='thread';paint();draw()}
 if(a==='mute'){muted=!muted;if(mic)mic.getAudioTracks()[0].enabled=!muted;micBack().catch(()=>{}).then(()=>{tellQuiet();paint()});paint()}
 if(a==='spk')loud(!spk);if(a==='add'){adding=true;paint()}if(a==='noadd'){adding=false;paint()}if(a==='pick')call(b.dataset.ch,b.dataset.w);
 if(a==='join')join();
 if(k){if(a==='swap'&&k.held)front(k);if(a==='no'||a==='out')hangOne(k);if(a==='swapin')answer(k,'');if(a==='endin')answer(k,'end')}});
/* the line a call leaves in the chat, in the reader's language */
const LOG=/^📞 (Missed call|Voice call, (\d+:\d\d))$/,log=(m,mine)=>{const x=LOG.exec(m.text||'');return x?{text:x[2]?L('Voice call, ','குரல் அழைப்பு, ')+x[2]:mine?L('No answer','பதில் இல்லை'):L('Missed call','தவறிய அழைப்பு'),done:!!x[2]}:null};
const button=ch=>off||!sw[co()]||!ch.startsWith('dm~')?'':`<button type="button" data-a="call" data-v="${esc(ch)}" aria-label="${L('Voice call','குரல் அழைப்பு')}">${ic('phone')}</button>`;
/* only the owner sees this, in the sheet behind their own name */
const me=()=>off||!own()||sw[co()]===undefined?'':`<b>${L('Voice calls','குரல் அழைப்பு')}, ${co()==='ccf'?'Candid Cine Frame':'GLO DIGITAL'}</b><div class="picks">${H.pk(L('On','இயங்கும்'),sw[co()],'callsw','data-v="1"')}${H.pk(L('Off','நிறுத்தம்'),!sw[co()],'callsw','data-v=""')}</div>`;
async function flip(b){const w=co(),v=!!b.dataset.v;try{const r=await srv('switch',{co:w,on:v});if(!r.ok)return say(ENDS.x());sw[w]=v;draw()}catch(e){say(ENDS.net())}}
return{A:{call:b=>call(b.dataset.v),callsw:flip},button,me,check,log,paint,get on(){return lives().length>0},locked(){lives().forEach(hangOne);if(c)drop(c);paint()}}};
