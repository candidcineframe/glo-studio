/* Claude talks with the customer (27 Dec 2026): the bar below the order screen, listening, speaking, and carrying out what Claude answers through window.IPAD.talk. HANDOVER.md, rule 36.
   Nothing here runs unless window.IPADTALK is there: {ask(messages,menu) -> text, speak?(text,lang) -> promise, hush?(), SR? and voice? (talk-voice.js: Microsoft's ears and voice), langs?, on?}. On the live iPad it comes from talk-live.js; while on is false nobody sees anything. langs: the languages it talks in, all three without it. Touching works all the time; without an answer from Claude the customer simply goes on by touch.
   Listening uses the browser's own speech recognition where it has one; typing (and the microphone key of the iPad's keyboard) always works. */
{
const X=window.IPADTALK,I=window.IPAD&&window.IPAD.talk,K=window.TALKCORE;
if(X&&I&&K&&!window.IPADCTR){
const W={
en:{go:'Talk to me',ask:'What would you like today?',mic:'Please speak',hear:'I am listening…',think:'One moment…',talk:'Touch to interrupt',type:'Or type here',send:'Send',end:'Close',fail:'Sorry, please touch what you need, or call our staff.',again:'Sorry, could you say it again?',nomic:'I can\'t hear you on this screen. Please type, or use the microphone key of the keyboard.',nolang:'I can\'t hear this language here. Please type.',mute:'Voice is on',loud:'Voice is off',long:'I have called our staff. They will help you.',rep:'Say it again',there:'Yes, I am listening.',else:'Anything else?',pay:'Your amount is displayed here. Cash or card?',yes:'Yes, please.',deaf:'I can\'t hear you now. Please speak a little louder, or type here.',still:'No sound? Turn the volume up and touch "Say it again".'},
ta:{go:'என்னோடு பேசுங்கள்',ask:'வணக்கம்.',then:'சொல்லுங்கோ.',mic:'பேசுங்கள்',hear:'கேட்கிறேன்…',think:'ஒரு நிமிடம்…',talk:'நிறுத்தத் தொடுங்கள்',type:'அல்லது இங்கே எழுதுங்கள்',send:'அனுப்பு',end:'மூடு',fail:'இப்போது பதில் சொல்ல முடியவில்லை. வேண்டியதைத் தொடுங்கள், அல்லது எங்கள் ஊழியரைக் கூப்பிடுங்கள்.',again:'மன்னிக்கவும், விளங்கவில்லை. இன்னொரு முறை சொல்ல முடியுமா?',nomic:'இந்தத் திரையில் எனக்குக் கேட்கவில்லை. இங்கே எழுதுங்கள்.',nolang:'இங்கே தமிழ் பேச்சு எனக்குக் கேட்காது. இங்கே எழுதுங்கள்.',mute:'குரல் இருக்கிறது',loud:'குரல் இல்லை',long:'எங்கள் ஊழியர் உங்களுக்கு உதவுவார். கூப்பிட்டிருக்கிறேன்.',rep:'மீண்டும் சொல்லுங்கள்',there:'சொல்லுங்கள், கேட்கிறேன்.',else:'வேறு ஏதாவது வேண்டுமா?',pay:'உங்கள் தொகை இங்கே காட்டப்படுகிறது. காசா, கார்டா?',yes:'சொல்லுங்கள்.',deaf:'இப்போது எனக்குக் கேட்கவில்லை. கொஞ்சம் சத்தமாகப் பேசுங்கள், அல்லது இங்கே எழுதுங்கள்.'},
si:{go:'මා සමඟ කතා කරන්න',ask:'ඔබට මොන වගේ සේවාවක්ද ඕනේ?',mic:'කතා කරන්න',hear:'මම අහගෙන ඉන්නවා…',think:'පොඩ්ඩක් ඉන්න…',talk:'නවත්වන්න ස්පර්ශ කරන්න',type:'නැත්නම් මෙතැන ලියන්න',send:'යවන්න',end:'වහන්න',fail:'දැන් උත්තර දෙන්න බැහැ. ඕන දේ ස්පර්ශ කරන්න, නැත්නම් අපේ සේවකයෙකුට කතා කරන්න.',again:'සමාවෙන්න, තේරුණේ නැහැ. ආයෙත් කියන්න පුළුවන්ද?',nomic:'මේ තිරයේ මට ඇහෙන්නේ නැහැ. මෙතැන ලියන්න.',nolang:'මෙතැන සිංහල කතාව මට ඇහෙන්නේ නැහැ. මෙතැන ලියන්න.',mute:'හඬ තියෙනවා',loud:'හඬ නැහැ',long:'අපේ සේවකයෙක් ඔබට උදව් කරයි. මම කතා කළා.',rep:'ආයෙත් කියන්න',there:'කියන්න, මම අහගෙන ඉන්නවා.',else:'තව මොනවා හරි ඕනෑද?',pay:'ඔබේ මුදල මෙහි පෙන්වා ඇත. මුදල්ද, කාඩ්ද?',yes:'කියන්න.',deaf:'දැන් මට ඇහෙන්නේ නැහැ. ටිකක් හයියෙන් කතා කරන්න, නැත්නම් මෙතැන ලියන්න.'}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,HEAR={en:['en-IN'],ta:['ta-LK','ta-IN'],si:['si-LK']},MAX=40;       /* MAX answers in one talk, so nobody can run up the cost */
const LS=X.langs||['en','ta','si'],may=()=>X.on!==false&&LS.includes(I.lang);
let on=false,mode='',say='',heard='',hint='',mute=false,H=[],n=0,seen='',gen=0,rec=null,dead=!SR&&!X.SR,deaf={},quiet=0,misses=0,menu=null,chose=false,hi='';      /* hi: the greeting this customer heard */
const w=k=>W[I.lang][k]||W.en[k],esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const box=document.createElement('div');box.id='talk';document.body.append(box);
const LANG=[['en','English'],['ta','தமிழ்'],['si','සිංහල']].filter(x=>LS.includes(x[0])),MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6-3.5a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.94V22h2v-2.56a8 8 0 0 0 7-7.94Z"/></svg>';
/* the voice button says how it IS (gold: on, red: off), not what a touch would do */
const SPK='<path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3Z"/>',svg=x=>`<svg viewBox="0 0 24 24" aria-hidden="true">${x}</svg>`,LINE='fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"';
const ICON={on:svg(SPK+`<path ${LINE} d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>`),off:svg(SPK+`<path ${LINE} d="m16 9 6 6m0-6-6 6"/>`),rep:svg(`<path ${LINE} d="M19 12a7 7 0 1 1-2-5l2 2m0-5v5h-5"/>`),end:svg(`<path ${LINE} d="m6 6 12 12M18 6 6 18"/>`)};
function draw(){const st=window.IPAD.step;const was=box.hidden;document.body.classList.toggle('hastalk',may());box.hidden=!may()||['join','sleep','wait'].includes(st)||(!on&&st==='done');if(box.hidden){if(!was)setTimeout(()=>fit());return}
  box.className=on?'on '+mode:'';
  if(!on){box.innerHTML=`<button class="tgo" data-t="go">${MIC}<span>${LANG.map(([k])=>`<b>${esc(W[k].go)}</b>`).join('')}</span></button>`;return}
  const lab=mode==='hear'?w('hear'):mode==='think'||mode==='open'?w('think'):mode==='talk'?w('talk'):w('mic');
  if(!box.querySelector('.tb'))box.innerHTML=`<button class="tm" data-t="mic">${MIC}<small></small></button><div class="tb"><small class="who">Claude, AI assistant</small><p class="th"></p><p class="ts" aria-live="polite"></p><div class="tlg"></div><form><input enterkeyhint="send" autocomplete="off" maxlength="300"><button class="go"></button></form></div><div class="tx"><button data-t="mute"><i class="son">${ICON.on}</i><i class="soff">${ICON.off}</i><span></span></button><button data-t="rep">${ICON.rep}<span></span></button><button data-t="end">${ICON.end}<span></span></button></div>`;
  const q=s=>box.querySelector(s),set=(s,t)=>{const e=q(s);if(e.textContent!==t)e.textContent=t};
  q('.tm').disabled=mode==='think';q('.tm').classList.toggle('no',dead||!!deaf[I.lang]);set('.tm small',lab);set('.th',hint||(heard?'“'+heard+'”':''));q('.th').classList.toggle('hi',!!hint);set('.ts',mode==='think'?'…':say);
  q('input').placeholder=w('type');q('input').setAttribute('aria-label',w('type'));set('form .go',w('send'));q('[data-t=mute]').classList.toggle('off',mute);q('[data-t=mute]').setAttribute('aria-pressed',String(!mute));set('[data-t=rep] span',w('rep'));set('[data-t=mute] span',w(mute?'loud':'mute'));set('[data-t=end] span',w('end'));
  const l=chose||LANG.length<2?'':LANG.map(([k,t])=>`<button data-t="lang" data-v="${k}">${t}</button>`).join('');box.classList.toggle('lg',!!l);if(q('.tlg').innerHTML!==l)q('.tlg').innerHTML=l}
/* the order screen above is made for the whole iPad: with the bar it is drawn a little smaller instead of being cut off */
const fit=()=>{const a=document.querySelector('#app'),z=Math.max(innerWidth<700?1:.8,Math.min(1,(innerHeight-(box.hidden?0:box.offsetHeight)-a.offsetTop)/innerHeight)).toFixed(3);if(a.style.zoom!==z)a.style.zoom=z};new ResizeObserver(fit).observe(box);addEventListener('resize',fit);
const set=m=>{mode=m;if(!lone)window.IPAD.touched=Date.now();draw()};

/* ---------- speaking: the page's own way first (test copy: a Claude voice), then a voice of the iPad for this language; without one the words stay on the screen ---------- */
/* what the sound and the microphone did, as step codes with the tenths of a second since the step before; never a word anybody said. talk-live.js takes them along with its half-minute look */
let l0=0;const log=c=>{if(!X.log)return;const n=Date.now();X.log(c+(l0?Math.min(999,Math.round((n-l0)/100)):0));l0=n};
function hush(){try{X.hush&&X.hush()}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
/* the best voice the iPad has for the language: a downloaded one (Premium, Enhanced, Siri) sounds more like a person */
const voice=l=>{try{const V=speechSynthesis.getVoices(),nice=A=>A.find(v=>/premium|enhanced|siri|natural/i.test(v.name+' '+v.voiceURI))||A[0];return nice(V.filter(v=>v.lang.replace('_','-').startsWith(l==='en'?'en-IN':l)))||nice(V.filter(v=>v.lang.startsWith(l)))||null}catch(e){return null}};
async function speak(t,l){if(mute||!t)return;t=K.aloud(t,l);const g=gen;
  /* for Tamil and Sinhala a voice of the device made for that language comes first: the other one reads them like a foreigner */
  if(X.speak&&(l==='en'||!voice(l))){sound('playback');log('V');try{if(await X.speak(t,l)!==false)return log('e')}catch(e){}if(g!==gen)return}
  const v=voice(l);if(!v&&l!=='en')return;                    /* the list of voices can still be empty on an iPad: English is spoken all the same, with the iPad's own choice */
  const left=micAt+400-Date.now();if(left>0){await hold(left);if(g!==gen)return}
  sound('playback');return aloud(t,v,g)}
/* The microphone puts the iPad into its call sound (a phone sign beside the volume), where the voice is silent or faint. So the page says each time which of the two it needs: 'playback' while speaking, 'auto' for listening. */
const sound=t=>{try{if(navigator.audioSession&&navigator.audioSession.type!==t)navigator.audioSession.type=t}catch(e){}};
let micAt=0,cur=null;      /* micAt: when the microphone was let go; cur: kept, or Safari may forget the sentence half way */
try{speechSynthesis.getVoices();speechSynthesis.addEventListener('voiceschanged',()=>speechSynthesis.getVoices())}catch(e){}
/* says one sentence; false when the iPad never began to speak, after a second try */
const aloud=(t,v,g)=>new Promise(ready=>{let done=ready,tries=0;const go=()=>{if(g!==gen)return done();let began=false;const u=cur=new SpeechSynthesisUtterance(t);if(v)u.voice=v;u.lang=v?v.lang:'en-IN';u.rate=.95;
  log('S');u.onstart=()=>{began=u.began=true;log('s')};u.onend=()=>{log('e');if(cur===u)done()};u.onerror=e=>{log('X'+String(e&&e.error||'').replace(/[^a-z-]/g,'')+'_');if(cur===u)done(began||g!==gen?undefined:false)};
  setTimeout(()=>{if(cur!==u||began)return;if(g!==gen)return done();log('N');if(tries++)return done(false);cur=null;speechSynthesis.cancel();setTimeout(go,150)},3000);
  try{speechSynthesis.resume();speechSynthesis.speak(u)}catch(e){done(false)}};go();
  /* Safari sometimes forgets to say that it has finished: then the customer would wait before a stuck screen */
  const see=setInterval(()=>{try{if(cur&&cur.began&&!speechSynthesis.speaking&&!speechSynthesis.pending){clearInterval(see);done()}}catch(e){}},600),end=setTimeout(()=>{clearInterval(see);done()},5000+t.length*100);const d0=done;done=x=>{clearInterval(see);clearTimeout(end);d0(x)}});
async function tell(t,l,then){lone=false;const g=++gen;stopHear();say=t;hint='';set('talk');const r=await speak(t,l||I.lang);if(g!==gen||!on)return;if(r===false)hint=w('still');quiet=no=nudged=0;if(then)then();set('');listen(true)}

/* ---------- listening ---------- */
function stopHear(){const r=rec;rec=null;if(r)micAt=Date.now();if(r)try{r.onresult=r.onend=r.onerror=null;r.abort()}catch(e){}}
function listen(auto){const R=X.voice&&X.SR||SR;if(!on||dead||deaf[I.lang]||mode==='think')return;if(!R){hint=w('nomic');return set('')}if(window.IPAD.step==='done'&&auto)return;if(document.activeElement===box.querySelector('input')&&auto)return;
  stopHear();const r=rec=new R(),l=I.lang,g=gen;let fin='',late='';r.lang=HEAR[l][0];r.maxAlternatives=3;r.interimResults=true;let alt=[];r.continuous=false;if(els)r.wait=5000;if(greet)r.wait=Math.max(1000,left());if(greet&&!r.own)setTimeout(()=>{if(r===rec&&!r.got&&on)goOn()},left()+20);
  /* newer iPads sometimes stop hearing without a word: then it goes on with what it has, instead of saying "listening" for ever */
  let dog;const watch=ms=>{clearTimeout(dog);dog=setTimeout(()=>{if(r!==rec)return;log('D');if(!late){stopHear();return nudge()}const f=r.onend;r.onend=null;f();try{r.abort()}catch(e){}},ms)};
  r.watch=watch;r.onresult=e=>{if(!late&&!r.own)log('h');r.got=true;lone=false;let a='',b='';for(const x of e.results)x.isFinal?a+=x[0].transcript+' ':b+=x[0].transcript;alt=e.results.length===1&&e.results[0].isFinal?[...e.results[0]].slice(1,3).map(x=>x.transcript):[];fin=a.trim();late=(a+b).trim();heard=K.clean(late).text;hint='';window.IPAD.touched=Date.now();draw();watch(4000)};
  r.onerror=e=>{log('E'+String(e.error||'').replace(/[^a-z-]/g,'')+'_');if(r!==rec)return;if(/not-allowed|service-not-allowed|audio-capture/.test(e.error)){if(!auto){dead=true;hint=w('nomic')}else no++}else if(e.error==='language-not-supported'){if(HEAR[l].length>1){HEAR[l].shift();r.onend=null;rec=null;return listen(auto)}deaf[l]=true;hint=w('nolang')}};
  /* our own recorder (talk-voice.js): "listening" only once the microphone is open, "one moment" while the sentence is written down */
  if(r.own){r.onopen=()=>{if(r!==rec)return;log('O');set('hear')};r.onvoice=()=>{if(r!==rec)return;lone=false;log('h');watch(18000)};r.onsent=()=>{if(r!==rec)return;log('u');watch(14000);set('think')}}
  r.onend=()=>{if(r!==rec||g!==gen)return;rec=null;micAt=Date.now();const t=fin||late;log(t?'t':'o');if(t){quiet=0;return hearIt(t,alt)}set('');if(!dead&&!deaf[l]&&auto)more()};
  try{sound('auto');r.start();log(auto?'M':'T');watch(r.own?13000:9000);if(!auto)heard='';set(r.own?'open':'hear')}catch(e){clearTimeout(dog);rec=null;set('');no++;if(auto)more()}}
/* listens again by itself: a few times while nobody speaks, and once more when the iPad refused the microphone right after the voice */
/* els: "Anything else?" was asked at check-out. No answer in five seconds means no: on to cash or card (Vasanth, 28 Dec 2026, 1:12 PM) */
/* greet: "வணக்கம்." was said. Ten full seconds without an answer: "சொல்லுங்கோ.", once (Vasanth, voice, 29 Dec 2026, 5:20 and 5:24 PM: "if there is a lot of gap"). Until then it only listens again, also when the microphone stops at once; refused, it says nothing more */
let greet=0;const GAP=10000,left=()=>greet?Math.max(0,GAP-(Date.now()-greet)):0;
const goOn=()=>{if(!greet)return false;if(no>1){greet=0;return false}if(left()>0){const g=gen;set('');setTimeout(()=>{if(on&&g===gen&&!rec&&mode==='')listen(true)},300);return true}greet=0;tell(w('then'));return true};
let els=false;const lastly=()=>els&&(els=false,settle('pay'),true);
/* still nothing heard: it says so and goes on listening by itself, nobody has to touch the microphone (Vasanth, voice, 29 Dec 2026, 5:23 PM). lone: these tries do not count as a customer, so the iPad still goes back to the start by itself when nobody is there */
let lone=false;function keep(){hint=w(no>1?'nomic':'deaf');lone=true;set('');const g=gen;setTimeout(()=>{if(on&&g===gen&&!rec&&mode==='')listen(true)},no>1?2000:400)}
let no=0,nudged=0;function more(){if(goOn()||lastly())return;if(no>1)return keep();if(++quiet<3)setTimeout(()=>{if(on&&!rec&&mode==='')listen(true)},no?900:300);else nudge()}
/* iPadOS 27 (WebKit bug 321436): after the first sentence the microphone is often deaf without a word, while the page believes it listens. What helps there: a short spoken sentence and a new recognizer right after it. So it speaks up once; still nothing: it says so and keeps trying (keep) */
async function wake(k){const g=++gen;stopHear();hint='';heard='';set('talk');await speak(w(k),I.lang);if(g!==gen||!on)return;set('');listen(true)}
function nudge(){if(!on||goOn()||lastly())return;if(I.pad){quiet=0;set('');return setTimeout(()=>{if(on&&!rec&&mode==='')listen(true)},300)}      /* they are typing the number: no "are you there" */
  if(nudged++)return keep();wake('there')}

/* ---------- one turn ---------- */
const hold=t=>new Promise(r=>setTimeout(r,t));
async function ask(){const A=X.ask(H,menu);return K.parse(await Promise.race([A,hold(45000).then(()=>{throw new Error('slow')})]))}
async function hearIt(raw,alt=[]){const c=K.clean(raw);if(!c.text)return;
  if(els&&NO.test(c.text.replace(/[.!,\s]+$/,'')))return void lastly();      /* "No": straight to cash or card, without asking Claude */
  const g=++gen;hush();stopHear();els=false;greet=0;heard=c.text;hint='';chose=true;menu=menu||I.menu();
  if(++n>MAX){I.do({a:'staff'});return tell(w('long'))}
  let extra='';if(c.phone){own=true;const good=I.phone(c.phone);own=false;if(good&&ONLYNO.test(c.text)&&H.length&&I.state().lines.length){mode='';return typed()}extra=good?'The phone number they said is typed in now.':'They said a number that is no phone number. Ask them to type it.'}
  if(!H.length)H.push({role:'user',content:K.prompt(menu,{langs:X.langs,rules:X.rules&&X.rules()})+'\n\nThe customer has just come to the iPad.'},{role:'assistant',content:JSON.stringify({lang:'en',do:[],say:hi,confirm:false})});
  const turn=(t,x)=>H.push({role:'user',content:K.state(I.state())+(x?'\n[NOTE] '+x:'')+(t?'\n[CUSTOMER] '+t:'')});
  const back=H.length;turn(c.text+(o=>o.length?` (perhaps: ${o.join(' / ')})`:'')(alt.map(x=>K.clean(x).text).filter(x=>x&&x!==c.text)),extra);set('think');
  let r=null,shut=false;try{r=await ask()}catch(e){shut=!!(e&&e.shut);if(g===gen&&on)console.warn('talk',e&&(e.code||e.message))}
  if(g!==gen||!on){H.length=Math.min(H.length,back);return}
  if(shut)return bye();                                    /* switched off, or the money for today is used up: no more questions to it */
  if(!r){H.length=back;misses++;heard=c.text;return tell(w(misses>1?'fail':'again'))}
  misses=0;let bad=await run(r);if(g!==gen||!on)return;
  /* something could not be done: Claude hears it before the customer hears anything wrong */
  if(bad.length){H.push({role:'assistant',content:JSON.stringify(r)});turn('','Not done: '+bad.join('; ')+'. Your last sentence was NOT said to the customer. Answer again, in line with the screen.');const r2=await ask().catch(()=>null);if(g!==gen||!on)return;if(!r2){H.length=back;return tell(w('fail'))}r=r2;bad=await run(r2);if(g!==gen||!on)return;if(bad.length){H.length=back;return tell(w('fail'))}}
  const s=I.state(),l=I.lang,f=K.fill(K.money(r.say,menu,s,l).say,s,l);seen=r.confirm?K.sign(s):r.do.some(x=>x.a==='pay')?'':seen;
  H.push({role:'assistant',content:JSON.stringify({...r,say:f})});if(H.length>42)H.splice(2,H.length-42+(H.length%2));
  els=ELSE.test(f)&&s.lines.length>0&&/^(typed|they have none)$/.test(s.phone);if(els){asked=true;seen=K.sign(s)}tell(f,l)}
/* the number is typed (or they have none) and something is in the order: straight on, without waiting for a word (Vasanth, 28 Dec 2026, 1:11 PM: "straight to getting the person's phone and proceed"). First once "Anything else?", then cash or card */
let asked=false;const ELSE=/(anything else|வேறு ஏதாவது|வேறு எதுவும்|තව මොනවා)[^?]{0,20}\?\s*$/i;
function settle(k){if(!on||mode==='think'||!H.length)return;const s=I.state();if(!s.lines.length||s.sent)return;gen++;hush();stopHear();heard=hint='';quiet=nudged=0;const t=w(k);if(k==='else')els=asked=true;seen=K.sign(s);
  H.push({role:'user',content:K.state(s)+'\n[NOTE] '+(k==='pay'&&asked?'They want nothing else.':s.phone==='typed'?'The phone number is typed now.':'They have no phone number.')},{role:'assistant',content:JSON.stringify({lang:I.lang,do:[],say:t,confirm:k==='pay'})});tell(t,I.lang)}
let own=false;const typed=()=>{if(!own)settle(asked?'pay':'else')};     /* own: Claude or the talk itself did it, not a touch */
const NO=/^(no|nope|nah|nothing|no,? thanks?|no,? thank you|nothing else|no,? (that'?s|that is) (all|it)|that'?s (all|it)|that is (all|it)|only that|illa|illai|இல்லை|வேண்டாம்|නෑ|නැහැ|එපා)$/i,ONLYNO=/^[\s,.!]*((my|the|phone|number|is|it'?s|yes|ok|okay|and|sure|typed)[\s,.!]*|\(number typed\)[\s,.!]*)+$/i;
async function run(r){if(r.gap&&X.gap)X.gap(r.gap);const bad=[];if(r.lang&&LS.includes(r.lang))I.setLang(r.lang);
  for(const x of r.do){if(x.a==='restart'){window.IPAD.reset();return bad}
    if(x.a==='pay'&&seen!==K.sign(I.state())){bad.push('pay: the order changed or was not confirmed yet. Say "Your amount is displayed here. Cash or card?" with confirm true, and wait for their answer');continue}
    own=true;const e=await I.do(x).finally(()=>own=false);if(e)bad.push(x.a+': '+e)}return bad}

/* the ten seconds count from the end of the greeting */
function hello(){const g=gen+1;greet=0;tell(w('ask'),0,()=>{if(g===gen&&W[I.lang].then)greet=Date.now()})}
function start(){if(!may())return;on=true;lone=false;I.on=true;H=[];n=0;els=asked=false;greet=0;seen='';misses=quiet=0;heard=hint='';chose=false;menu=I.menu();hi=K.hello(Date.now());tell(hi,'en')}
async function bye(){const t=w('fail'),g=++gen;say=t;heard=hint='';set('talk');await Promise.all([speak(t,I.lang),hold(6000)]);if(g===gen&&on)end()}
function end(){on=false;gen++;stopHear();hush();sound('auto');I.on=false;mode='';say=heard=hint='';box.innerHTML='';draw()}
box.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b||b.disabled)return;const a=b.dataset.t;lone=false;window.IPAD.touched=Date.now();if(X.unlock)X.unlock();
  if(a==='go')start();else if(a==='end')end();
  else if(a==='mute'){mute=!mute;if(mute){hush();if(mode==='talk'){gen++;set('');listen(true)}}draw()}
  else if(a==='rep'){if(mode==='think'||!say)return;mute=false;gen++;hush();tell(say)}
  else if(a==='lang'){chose=true;I.setLang(b.dataset.v);hush();heard=b.textContent;if(!H.length){hello()}}
  else if(a==='mic'){if(mode==='hear'&&rec&&rec.got){rec.stop();if(!rec.own)rec.watch(1500);return}const refused=no>1;gen++;hush();quiet=no=0;nudged=1;hint='';set('');if(dead||deaf[I.lang]){hint=w(dead?'nomic':'nolang');draw();box.querySelector('input').focus();return}if(refused){stopHear();listen(false)}else wake('yes')}});
box.addEventListener('submit',e=>{e.preventDefault();const i=box.querySelector('input'),v=i.value.trim();if(!v||mode==='think')return;i.value='';i.blur();hearIt(v)});
box.addEventListener('focusin',e=>{if(e.target.tagName==='INPUT'){stopHear();if(mode==='talk'){gen++;hush()}if(mode!=='think')set('')}});
box.addEventListener('input',()=>window.IPAD.touched=Date.now());
/* the next customer starts from nothing */
addEventListener('ipadphone',typed);addEventListener('ipadmore',()=>{els=false;seen='';quiet=0});addEventListener('ipadreset',()=>{if(on)end()});addEventListener('ipaddraw',()=>{if(on&&!LS.includes(I.lang))end();else draw()});
/* the owner switched it on or off */
addEventListener('ipadtalk',()=>{if(on&&X.on===false)end();else draw()});
/* while Claude thinks or speaks nobody has to touch the screen */
setInterval(()=>{if(on&&(mode==='think'||mode==='talk'))window.IPAD.touched=Date.now()},2000);
draw();
}}
