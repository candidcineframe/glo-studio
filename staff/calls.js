/* Staff link: voice calls between two people of the same company (Vasanth: both companies). Server half: setup-staff-calls.sql, staff-ice.
   The voice goes from phone to phone, locked on the way (WebRTC); the server only passes on how the two phones reach each other. Nothing is recorded.
   What a web app on a phone cannot do, so the screens say it: ring for long while it is closed (it gets alerts, five at most), and go on
   hearing this person when the iPhone locks or another app is in front (the phone switches the microphone off until they come back).
   So the screen is kept on during a call, and the other side is told when somebody can't be heard.
   Draws in its own box (#call) above everything, so the rest of the app can be used during a call. window.SLDEMO.calls answers in the test copy. */
window.SLCALLS=(H,M)=>{
const{both,within,CO,S,ui,L,V,own,co,esc,ic,nm,say,draw}=H,CFG=window.GLO_CONFIG||{},demo=window.SLDEMO&&SLDEMO.calls,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const box=document.createElement('div');box.id='call';box.hidden=true;document.querySelector('#root').append(box);
/* c = the call that is on this phone now. st: calling, ringing (somebody calls me), joining, talking, over */
let c=null,off=!demo&&!CFG.supabaseUrl,misses=0;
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
function ring(kind){clearInterval(ringT);ringT=0;try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}if(!kind)return;
 const go=kind==='in'?()=>{[0,.4].forEach(d=>{tone(660,d,.18,.2);tone(880,d+.18,.18,.2)});try{navigator.vibrate&&navigator.vibrate([400,200,400])}catch(e){}}:()=>tone(425,0,1,.05);go();ringT=setInterval(go,kind==='in'?2200:3500)}
const beep=()=>{tone(425,0,.18,.08);tone(425,.3,.18,.08)};

/* ---------- the line between the two phones ---------- */
let ice=null,iceAt=0;const STUN=[{urls:'stun:stun.cloudflare.com:3478'}];
async function helpers(){if(ice&&Date.now()-iceAt<3*36e5)return ice;try{const r=await fetch(CFG.supabaseUrl+'/functions/v1/staff-ice',{method:'POST',signal:AbortSignal.timeout(6000),headers:{apikey:CFG.supabaseKey,'content-type':'application/json'},body:JSON.stringify({token:S.tok})}),j=await r.json();if(r.ok&&j.iceServers){ice=j.iceServers;iceAt=Date.now();return ice}}catch(e){}return STUN}
const player=new Audio();player.autoplay=true;player.setAttribute('playsinline','');
/* on.up() connected, on.weak() line lost for the moment, on.far(x) what the other phone says about itself, on.mic(ok) our own microphone was switched off or on by the phone */
async function realLine(on,mic){const pc=new RTCPeerConnection({iceServers:await helpers(),bundlePolicy:'max-bundle'}),snd=pc.addTrack(mic.getAudioTracks()[0],mic),dc=pc.createDataChannel('say',{negotiated:true,id:1});let shut=false,stream=mic;
 const watch=t=>{t.onmute=()=>!shut&&on.mic(false);t.onunmute=()=>!shut&&on.mic(true);t.onended=()=>!shut&&on.mic(false)};watch(mic.getAudioTracks()[0]);
 pc.ontrack=e=>{player.srcObject=e.streams[0]||new MediaStream([e.track]);player.play().catch(()=>{})};
 pc.onconnectionstatechange=()=>{if(shut)return;const s=pc.connectionState;if(s==='connected'){on.up();try{const p=snd.getParameters();if(p.encodings&&p.encodings[0]){p.encodings[0].maxBitrate=28000;snd.setParameters(p).catch(()=>{})}}catch(e){}}else if(s==='disconnected'||s==='failed')on.weak(s==='failed')};
 dc.onmessage=e=>{try{on.far(JSON.parse(e.data))}catch(x){}};dc.onopen=()=>on.far({open:1});
 /* the whole "how to reach me" text at once: wait until the addresses are in, 2.5 seconds at most */
 const full=()=>new Promise(ok=>{if(pc.iceGatheringState==='complete')return ok(pc.localDescription.sdp);const t=setTimeout(end,2500);function end(){clearTimeout(t);pc.removeEventListener('icegatheringstatechange',see);ok(pc.localDescription.sdp)}function see(){if(pc.iceGatheringState==='complete')end()}pc.addEventListener('icegatheringstatechange',see)});
 return{async offer(again){await pc.setLocalDescription(await pc.createOffer({iceRestart:!!again}));return full()},async answer(sdp){await pc.setRemoteDescription({type:'offer',sdp});await pc.setLocalDescription(await pc.createAnswer());return full()},accept:sdp=>pc.setRemoteDescription({type:'answer',sdp}),
  mute(m){stream.getAudioTracks().forEach(t=>{t.enabled=!m})},tell(x){try{dc.readyState==='open'&&dc.send(JSON.stringify(x))}catch(e){}},
  /* back in front: the phone may have ended the microphone for good, then take it again */
  async back(m){const t=stream.getAudioTracks()[0];if(t&&t.readyState==='live')return!t.muted;const n=await navigator.mediaDevices.getUserMedia(SOUND);if(shut){n.getTracks().forEach(x=>x.stop());return false}stream=n;watch(n.getAudioTracks()[0]);n.getAudioTracks()[0].enabled=!m;await snd.replaceTrack(n.getAudioTracks()[0]);return true},
  close(){shut=true;stream.getTracks().forEach(t=>t.stop());player.srcObject=null;pc.close()}}}
const SOUND={audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}};
async function micOn(){if(demo)return null;try{return await navigator.mediaDevices.getUserMedia(SOUND)}catch(e){say(e&&e.name==='NotFoundError'?L('This phone or computer has no microphone.','இந்தக் கருவியில் மைக் இல்லை.'):L('The microphone is switched off for this app. Allow it in the phone settings, then call again.','இந்த ஆப்புக்கு மைக் அனுமதி இல்லை. போன் அமைப்பில் அனுமதித்து மீண்டும் அழைக்கவும்.'));return false}}

/* ---------- keeping the screen on ---------- */
let lamp=null;async function wake(on){try{if(on){if(!lamp&&navigator.wakeLock&&!document.hidden){lamp=await navigator.wakeLock.request('screen');lamp.addEventListener('release',()=>{lamp=null});if(!c)wake(false)}}else if(lamp){const l=lamp;lamp=null;await l.release()}}catch(e){}}

/* ---------- one call from start to end ---------- */
const ENDS={over:()=>L('Call ended','அழைப்பு முடிந்தது'),miss:()=>L('No answer','பதில் இல்லை'),no:()=>L('Cannot talk now','இப்போது பேச முடியாது'),drop:()=>L('The line was lost','இணைப்பு துண்டிக்கப்பட்டது'),never:()=>L('The two phones could not reach each other. Try on Wi-Fi, or call the normal way.','இரண்டு போன்களும் இணைய முடியவில்லை. Wi-Fi-இல் முயலவும், அல்லது சாதாரணமாக அழைக்கவும்.'),net:()=>L('No signal. Try again where there is internet.','சிக்னல் இல்லை. இன்டர்நெட் உள்ள இடத்தில் மீண்டும் முயலவும்.'),busy:()=>L('Already in another call','வேறு அழைப்பில் இருக்கிறார்'),nophone:()=>L('Has not opened this app on a phone yet','இன்னும் போனில் இந்த ஆப்பைத் திறக்கவில்லை'),self:()=>L('You are in a call on another phone','வேறு போனில் நீங்கள் அழைப்பில் இருக்கிறீர்கள்'),shut:()=>L('Calls are switched off','அழைப்பு நிறுத்தப்பட்டுள்ளது'),elsewhere:()=>L('Answered on another phone','வேறு போனில் எடுக்கப்பட்டது'),x:()=>L('That did not work. Try again.','வேலை செய்யவில்லை. மீண்டும் முயலவும்.')};
const live=k=>c===k&&k.st!=='over';
function finish(k,why,tell){if(!live(k))return;const was=k.st;k.st='over';k.why=why;clearTimeout(k.poll);clearTimeout(k.lost);ring();if(tell)srv(tell,{id:k.id}).catch(()=>setTimeout(()=>srv(tell,{id:k.id}).catch(()=>{}),4000));if(k.line)k.line.close();k.line=null;k.t1=Date.now();wake(false);if(was==='talking'||was==='calling')beep();paint();
 k.gone=setTimeout(()=>{if(c===k){c=null;paint()}SL.tick()},why==='never'||why==='nophone'?6000:why==='elsewhere'?1500:2600)}
const events=k=>({up(){if(!live(k))return;clearTimeout(k.lost);k.lost=0;k.weak=false;ring();if(k.st!=='talking'){k.st='talking';k.t0=k.t0||Date.now()}k.line.mute(k.muted);wake(true);paint()},
 weak(){if(!live(k)||k.weak)return;k.weak=true;paint();mend(k,0);k.lost=k.lost||setTimeout(()=>finish(k,k.t0?'drop':'never','end'),30000)},
 far(x){if(!live(k))return;if(x.open){k.line.tell({quiet:!!k.quiet||k.muted?1:0});return}if(x.bye)return finish(k,'over');if('quiet'in x){k.farQuiet=x.quiet;paint()}},
 mic(ok){if(!live(k))return;k.quiet=!ok;k.line.tell({quiet:k.quiet||k.muted?1:0});paint()}});
/* the line was lost: the one who called asks for a new way every 6 seconds */
async function mend(k,n){if(!live(k)||!k.weak||k.dir!=='out'||n>4)return;try{const sdp=await k.line.offer(true);const r=await srv('again',{id:k.id,sdp});if(!r.ok&&r.error==='gone')return finish(k,'drop')}catch(e){}setTimeout(()=>mend(k,n+1),6000)}
async function look(k){if(!live(k))return;let r=null;try{r=await srv('poll',{id:k.id,n:k.n||0,an:k.an||0});k.deaf=0}catch(e){k.deaf=(k.deaf||0)+1}
 if(!live(k))return;
 if(r){if(!r.ok)return finish(k,r.error==='gone'?(k.t0?'over':'elsewhere'):'x');
  if(['miss','no','end'].includes(r.st))return finish(k,r.st==='end'?'over':k.dir==='in'?'over':r.st);
  try{if(k.dir==='out'&&r.sdp&&r.an>(k.an||0)){k.an=r.an;if(k.st==='calling'){k.st='joining';ring();k.lost=setTimeout(()=>finish(k,'never','end'),30000);paint()}await k.line.accept(r.sdp)}
   else if(k.dir==='in'&&r.sdp&&k.line&&r.n>k.n){k.n=r.n;const sdp=await k.line.answer(r.sdp);await srv('again',{id:k.id,n:r.n,sdp})}}catch(e){console.warn('call',e)}
 }else if(k.st==='calling'&&k.deaf>5)return finish(k,'net');
 if(live(k))k.poll=setTimeout(()=>look(k),k.st==='talking'&&!k.weak?4000:1000)}
async function call(ch){if(c&&c.st!=='over')return big();if(!S.online){return say(ENDS.net())}M.leaveThread();if(c)clearTimeout(c.gone);
 const who=ch.split('~').slice(1).find(x=>x!==V().me.cid),k=c={id:SL.uid().replace(/[^a-z0-9]/gi,''),ch,co:co(),who,dir:'out',st:'calling',muted:false,small:false,an:0,wait:true};paint();
 const mic=await micOn();if(mic===false){if(c===k){c=null;paint()}return}if(!live(k)){if(mic)mic.getTracks().forEach(t=>t.stop());return}
 try{const l=await(demo?demo.line(events(k),k):realLine(events(k),mic));if(!live(k))return l.close();k.line=l;const sdp=await l.offer();if(!live(k))return;const r=await srv('start',{id:k.id,ch,co:k.co,sdp});if(!live(k)){srv('end',{id:k.id}).catch(()=>{});return}if(!r.ok)return finish(k,ENDS[r.error]?r.error:'x');k.wait=false;k.noAlerts=r.alerts===false;ring('out');wake(true);paint();look(k)}
 catch(e){if(mic&&!k.line)mic.getTracks().forEach(t=>t.stop());finish(k,e.net?'net':'x')}}
async function answer(){const k=c;if(!k||k.st!=='ringing')return;ring();k.st='joining';paint();const mic=await micOn();if(mic===false){if(live(k)){k.st='ringing';paint();ring('in')}return}if(!live(k)){if(mic)mic.getTracks().forEach(t=>t.stop());return}
 try{const o=await srv('take',{id:k.id});if(!live(k)){if(mic)mic.getTracks().forEach(t=>t.stop());return}if(!o.ok){if(mic)mic.getTracks().forEach(t=>t.stop());return finish(k,'over')}
  k.line=await(demo?demo.line(events(k),k):realLine(events(k),mic));if(!live(k)){k.line.close();return}k.n=1;const sdp=await k.line.answer(o.sdp);if(!live(k))return;const r=await srv('answer',{id:k.id,sdp});if(!r.ok)return finish(k,'elsewhere');k.lost=k.t0?0:setTimeout(()=>finish(k,'never','end'),30000);clearTimeout(k.poll);look(k)}
 catch(e){if(mic&&!k.line)mic.getTracks().forEach(t=>t.stop());finish(k,e.net?'net':'x','end')}}
/* somebody calls: asked every 5 seconds while the app is in front, and at once when an alert comes in */
let asking=false;async function check(){if(off||asking||!S.tok||!S.open||!V()||c&&c.st!=='over'||document.hidden)return;asking=true;
 try{const w=co(),r=await srv('ring',{co:w});misses=0;if(r.ok){const x=r.sw||{[w]:!!r.on};if(Object.keys(x).some(q=>sw[q]!==x[q])){Object.assign(sw,x);draw()}}if(r.ok&&r.call&&(!c||c.st==='over')&&!(c&&c.id===r.call.id)){if(c)clearTimeout(c.gone);
   if(own()&&!S.views[r.call.co]){await SL.load();if(!S.views[r.call.co])return}
   M.leaveThread();const k=c={id:r.call.id,ch:r.call.ch,co:r.call.co,who:r.call.from,dir:'in',st:'ringing',muted:false,small:false,n:0};ring('in');paint();k.poll=setTimeout(function see(){if(!live(k)||k.st!=='ringing')return;srv('ring').then(x=>{if(live(k)&&k.st==='ringing'&&x.ok&&!(x.call&&x.call.id===k.id))finish(k,'miss')}).catch(()=>{}).finally(()=>{if(live(k)&&k.st==='ringing')k.poll=setTimeout(see,1500)})},1500)}}
 catch(e){misses++}finally{asking=false}}
let beat=0;setInterval(()=>{beat++;if(beat%4===0||!misses&&!(sw[co()]===false&&!Object.values(sw).some(Boolean)))check()},5000);
document.addEventListener('visibilitychange',async()=>{const k=c;if(!k||k.st==='over'){if(!document.hidden)check();return}if(!k.line)return;
 if(document.hidden){if(ios)k.line.tell({quiet:1});return}
 wake(true);try{k.quiet=!await k.line.back(k.muted)}catch(e){k.quiet=true}if(live(k)){k.line.tell({quiet:k.quiet||k.muted?1:0});paint()}});
addEventListener('pagehide',()=>{if(c&&c.line&&c.st!=='over')c.line.tell({bye:1})});
const hang=()=>{const k=c;if(!k)return;if(k.st==='over'){clearTimeout(k.gone);c=null;return paint()}if(k.line)k.line.tell({bye:1});if(k.st==='ringing')finish(k,'over','no');else if(k.wait)finish(k,'over');else{const l=k.line;k.line=null;if(l)setTimeout(()=>l.close(),200);finish(k,'over','end')}};
const big=()=>{if(c){c.small=false;paint()}};

/* ---------- screen ---------- */
const clock=k=>{const s=Math.floor(((k.t1||Date.now())-k.t0)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const line=k=>k.st==='over'?ENDS[k.why]()+(k.t0&&k.why!=='elsewhere'?', '+clock(k):''):k.st==='ringing'?L('is calling you','உங்களை அழைக்கிறார்'):k.st==='calling'?L('Calling…','அழைக்கிறது…'):k.st==='joining'?L('Connecting…','இணைகிறது…'):k.weak?L('Weak signal, trying again…','சிக்னல் குறைவு, மீண்டும் முயல்கிறது…'):clock(k);
const hint=k=>k.st==='over'?'':k.st==='calling'&&k.noAlerts?L('Alerts are off on their phone. They see this only if the app is open.','அவர் போனில் அறிவிப்பு இல்லை. ஆப் திறந்திருந்தால் மட்டும் தெரியும்.'):k.st!=='talking'?'':demo?L('Test copy: you hear a sample sound, not a real person.','சோதனைப் பிரதி: இது மாதிரி ஒலி, உண்மையான ஆள் இல்லை.'):k.quiet?L('Your phone switched the microphone off. Tap Mute twice, or open this app again.','போன் உங்கள் மைக்கை நிறுத்தியது. ஒலி நிறுத்து-ஐ இருமுறை தொடவும், அல்லது ஆப்பை மீண்டும் திறக்கவும்.'):k.farQuiet?L('You can’t hear them now: muted, or their screen is off.','அவர் குரல் இப்போது வராது: மைக் நிறுத்தம், அல்லது அவர் திரை அணைந்துள்ளது.'):ios?L('Keep this app open. If the screen locks, they can’t hear you.','இந்த ஆப்பைத் திறந்தே வைக்கவும். திரை பூட்டினால் அவருக்கு உங்கள் குரல் கேட்காது.'):'';
const round=(a,i,t,cl='',x='')=>`<button type="button" data-c="${a}" class="${cl}" ${x}><i>${ic(i)}</i><span>${t}</span></button>`;
let html='';
/* Vasanth's phone holds both companies: the names and faces are those of the call's own company */
function paint(){const k=c;if(!k||!V()){if(!box.hidden){box.hidden=true;box.innerHTML=html=''}return}within(k.co,()=>show(k))}
function show(k){const n=nm(k.who)+(both()?' ('+CO[k.co][0]+')':''),h=k.small?`<button type="button" class="cbar" data-c="big">${ic('phone','s20')}<b>${esc(n)}</b><span class="ct">${esc(line(k))}</span><span>${L('Open','திற')}</span></button>`:
 `<div class="cfull" role="dialog" aria-modal="true" aria-label="${L('Voice call','குரல் அழைப்பு')}"><div class="cwho">${M.face(k.who,'xl')}<h1 class="h1">${esc(n)}</h1><p class="ct" role="status">${esc(line(k))}</p><p class="sub">${esc(hint(k))}</p></div>${k.st==='over'?`<div class="cbtn">${round('hang','cross',L('Close','மூடு'))}</div>`:k.st==='ringing'?`<div class="cbtn">${round('hang','hang',L('Decline','மறு'),'red')}${round('answer','phone',L('Answer','எடு'),'go')}</div>`:`<div class="cbtn">${round('mute','micoff',L('Mute','ஒலி நிறுத்து'),'',`aria-pressed="${k.muted}"`)}${round('small','chat',L('Chat','அரட்டை'))}${round('hang','hang',L('End','முடி'),'red')}</div>`}<p class="sub cnote">${L('Calls are never recorded','அழைப்புகள் பதிவு செய்யப்படுவதில்லை')}</p></div>`;
 if(h!==html){box.innerHTML=html=h;box.className=k.small?'small':''}box.hidden=false}
setInterval(()=>{if(c&&c.st==='talking')paint()},500);
box.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b||!c)return;e.stopPropagation();const a=b.dataset.c;
 if(a==='hang')hang();if(a==='answer')answer();if(a==='big')big();if(a==='small'){if(own())SL.use(c.co);c.small=true;ui.sheet='';if(ui.screen!=='thread')ui.back=ui.screen==='shoot'?'shoot':'';ui.thread=c.ch;ui.screen='thread';paint();draw()}
 if(a==='mute'){c.muted=!c.muted;if(c.line){c.line.mute(c.muted);c.line.back(c.muted).then(ok=>{if(c&&c.line){c.quiet=!ok;c.line.tell({quiet:c.quiet||c.muted?1:0});paint()}}).catch(()=>{});}paint()}});
/* the line a call leaves in the chat, in the reader's language */
const LOG=/^📞 (Missed call|Voice call, (\d+:\d\d))$/,log=(m,mine)=>{const x=LOG.exec(m.text||'');return x?{text:x[2]?L('Voice call, ','குரல் அழைப்பு, ')+x[2]:mine?L('No answer','பதில் இல்லை'):L('Missed call','தவறிய அழைப்பு'),done:!!x[2]}:null};
const button=ch=>off||!sw[co()]||!ch.startsWith('dm~')?'':`<button type="button" data-a="call" data-v="${esc(ch)}" aria-label="${L('Voice call','குரல் அழைப்பு')}">${ic('phone')}</button>`;
/* only the owner sees this, in the sheet behind their own name */
const me=()=>off||!own()||sw[co()]===undefined?'':`<b>${L('Voice calls','குரல் அழைப்பு')}, ${co()==='ccf'?'Candid Cine Frame':'GLO DIGITAL'}</b><div class="picks">${H.pk(L('On','இயங்கும்'),sw[co()],'callsw','data-v="1"')}${H.pk(L('Off','நிறுத்தம்'),!sw[co()],'callsw','data-v=""')}</div>`;
async function flip(b){const w=co(),v=!!b.dataset.v;try{const r=await srv('switch',{co:w,on:v});if(!r.ok)return say(ENDS.x());sw[w]=v;draw()}catch(e){say(ENDS.net())}}
return{A:{call:b=>call(b.dataset.v),callsw:flip},button,me,check,log,paint,get on(){return!!c&&c.st!=='over'},locked(){if(c&&c.st!=='over')hang();clearTimeout(c&&c.gone);c=null;paint()}}};
