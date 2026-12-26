/* Customer iPad at the counter (26 Dec 2026). The customer types a phone number, taps services and sends the order; the counter takes the money and makes the bill.
   No staff sign-in here and nothing about any customer comes back from the server: it only knows kiosk_ipad() (setup-ipad.sql) and one key kept on this iPad.
   Languages: English and Tamil, all words in W. window.IPADAPI replaces the server in the test copy and the tests. */
{
const $=s=>document.querySelector(s),app=$('#app'),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),rs=n=>'Rs\u00a0'+Math.round(n).toLocaleString('en-US');
const kv={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const CFG=window.GLO_CONFIG||{},SLEEP=90,ASK=75,LEFT=20,BACK=25;               // seconds: start page to sleep, no touch, countdown, number page
const W={en:{hello:'Welcome',touch:'Touch the screen to start',order:'Order here',s1:'Your phone number',s2:'Choose what you need',s3:'Pay at the counter',num:'Your phone number',why:'For your order only. We send your bill and photos to this number.',next:'Next',nonum:'I don\'t have a number',back:'Back',bad:'Please check the number',help:'Call staff',coming:'We have called the staff. Someone will come to you.',now:'Someone is coming to you now.',popular:'Most asked',yours:'Your order',empty:'Touch a service to add it.',total:'Total',conf:'The staff confirm the price when you pay.',check:'Check my order',isok:'Is this right?',name:'Your name (you can leave this empty)',send:'Send my order',change:'Change',sending:'Sending…',yourno:'Your number',pay:'Please pay at the counter, cash or card.',tell:'Tell them this number.',finish:'Finish',ask:'Price at the counter',there:'Are you still there?',yes:'Yes, go on',again:'Start again',clear:'Clear everything and start again?',no:'No',net:'No internet at the moment. Please try again, or tell the staff.',net2:'No internet. Please tell the staff.',many:'Please tell the staff your order.',stop:'One moment please',stop2:'Our staff will help you at the counter.',take:'Our staff will go on with your order',take2:'Please go to the counter.',ok:'OK',other:'Other',copies:'copies or more',each:'each'},
ta:{hello:'வணக்கம்',touch:'தொடங்க திரையைத் தொடவும்',order:'இங்கே ஆர்டர் பண்ணலாம்',s1:'உங்கள் போன் நம்பர்',s2:'வேண்டியதைத் தொடுங்கள்',s3:'கவுண்டரில் பணம் கொடுங்கள்',num:'உங்கள் போன் நம்பர்',why:'உங்கள் ஆர்டருக்கு மட்டும்தான். பில்லையும் படங்களையும் இந்த நம்பருக்கு அனுப்புவோம்.',next:'அடுத்து',nonum:'என்னிடம் நம்பர் இல்லை',back:'பின்செல்',bad:'நம்பரை ஒருமுறை பாருங்கள்',help:'உதவி வேண்டும்',coming:'ஆளைக் கூப்பிட்டிருக்கிறோம். இப்போது வருவார்.',now:'ஒருவர் இப்போது உங்களிடம் வருகிறார்.',popular:'அதிகம் கேட்பவை',yours:'உங்கள் ஆர்டர்',empty:'வேண்டியதைத் தொடுங்கள்.',total:'மொத்தம்',conf:'பணம் கொடுக்கும்போது விலையை உறுதி செய்வோம்.',check:'ஆர்டரைப் பாருங்கள்',isok:'இது சரியா?',name:'உங்கள் பெயர் (விரும்பினால் மட்டும்)',send:'ஆர்டரை அனுப்புங்கள்',change:'மாற்று',sending:'அனுப்புகிறது…',yourno:'உங்கள் நம்பர்',pay:'கவுண்டரில் பணம் கொடுங்கள், காசு அல்லது கார்டு.',tell:'இந்த நம்பரைச் சொல்லுங்கள்.',finish:'முடிந்தது',ask:'விலை கவுண்டரில்',there:'இன்னும் இருக்கிறீர்களா?',yes:'ஆம், தொடரவும்',again:'முதலில் இருந்து',clear:'எல்லாவற்றையும் அழித்து முதலில் இருந்து தொடங்கவா?',no:'இல்லை',net:'இப்போது இணையம் இல்லை. மீண்டும் முயற்சிக்கவும், அல்லது ஊழியரிடம் கூறவும்.',net2:'இணையம் இல்லை. ஊழியரிடம் கூறவும்.',many:'உங்கள் ஆர்டரை ஊழியரிடம் கூறவும்.',stop:'ஒரு நிமிடம்',stop2:'எங்கள் ஊழியர் கவுண்டரில் உதவுவார்.',take:'எங்கள் ஊழியர் உங்கள் ஆர்டரைத் தொடர்வார்',take2:'கவுண்டருக்குச் செல்லவும்.',ok:'சரி',other:'மற்றவை',copies:'பிரதிகளுக்கு மேல்',each:'ஒன்றுக்கு'}};
const IC={id:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 16.5c.8-1.8 2-2.5 3.5-2.5s2.7.7 3.5 2.5M14 10h5M14 13h4"/>',print:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 17l5-5 4 4 3-3 6 6"/>',frame:'<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="7" y="7" width="10" height="10"/>',design:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="4"/>',copy:'<rect x="6" y="3" width="12" height="6"/><rect x="3" y="9" width="18" height="8" rx="2"/><rect x="7" y="14" width="10" height="7"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${IC[k]||IC.star}</svg>`;

let key=kv.get('gloIpad'),M=null,ver='',lang='en',step='start',grp='top',phone='',name='',cart=new Map(),help=0,over=null,note='',warn='',res=null,rid='',busy=false,touched=Date.now(),dead='',ctl=null,offline=0;
const t=k=>W[lang][k]||W.en[k];
async function call(act,arg){
  if(window.IPADAPI)return window.IPADAPI(act,arg);
  const c=new AbortController(),to=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch(CFG.supabaseUrl+'/rest/v1/rpc/kiosk_ipad',{method:'POST',signal:c.signal,headers:{'content-type':'application/json',apikey:CFG.supabaseKey},body:JSON.stringify({p_key:key||'',p_act:act,p_arg:arg||{}})});if(!r.ok)throw new Error('server '+r.status);return await r.json()}finally{clearTimeout(to)}
}

/* ---------- the price list, as a customer reads it ---------- */
/* "Print 4×6 (1–50 copies)" and "Print 4×6 (51+ copies)" are one thing for a customer: the price changes by itself from 51 */
function prepare(m){
  const L=m.items,base=n=>n.replace(/\s*\([^)]*\)\s*$/,'');
  for(const i of L){const g=/\((\d+)\+[^)]*\)\s*$/.exec(i.name);if(!g)continue;const low=L.find(x=>x!==i&&x.cat===i.cat&&base(x.name)===base(i.name));if(low){low.more={from:+g[1],id:i.id,price:i.price};i.part=true}}
  for(const i of L)i.v={en:words(i.name,i),ta:words(i.tn||i.name,i)};
  m.by=new Map(L.map(i=>[i.id,i]));m.show=L.filter(i=>!i.part);
  const g=(m.groups||[]).map(x=>({...x,L:m.show.filter(i=>i.cat===x.id).sort((a,b)=>(a.ord??999)-(b.ord??999))}));
  const rest=m.show.filter(i=>!g.some(x=>x.id===i.cat));
  m.g=g.filter(x=>x.L.length);m.topL=[...new Set([...rest.map(i=>i.id),...m.top])].map(id=>m.by.get(id)).filter(i=>i&&!i.part).slice(0,12);
  /* asked most first */
  m.topL.sort((a,b)=>(m.top.indexOf(a.id)+1||99)-(m.top.indexOf(b.id)+1||99));return m}
function words(n,i){
  let sub=(/\(([^)]*)\)\s*$/.exec(n)||[])[1]||'',big=n.replace(/\s*\([^)]*\)\s*$/,'');if(i.more)sub='';
  const z=/\s*(\d+)\s*[×x]\s*(\d+)(\s*in\b)?/i.exec(big);
  if(z&&/^(print|frame|sitting)$/.test(i.kind)){const s=`${z[1]} × ${z[2]} in`,r=big.replace(z[0],' ').replace(/\s+/g,' ').replace(/^\s|\s$|\s*\+\s*image/gi,'').trim();return{big:s,sub:[r,/image/i.test(n)?'+ image':''].filter(Boolean).join(' '),full:n}}
  if(z&&i.kind==='photo'){sub=[`${z[1]} × ${z[2]}${z[3]?' in':' mm'}`,sub].filter(Boolean).join(' · ');big=big.replace(z[0],' ').replace(/\s+/g,' ').trim()}
  return{big,sub,full:n}}
const nm=i=>i.v[lang];
const priceOf=(i,q)=>i.price==null?null:i.more&&q>=i.more.from?i.more.price:i.price;
const lines=()=>[...cart].map(([id,q])=>{const i=M.by.get(id);return{i,q,p:priceOf(i,q)}}).filter(x=>x.i);
const sendLines=()=>lines().map(({i,q})=>({id:i.more&&q>=i.more.from?i.more.id:i.id,qty:q}));
const total=()=>lines().reduce((s,l)=>s+(l.p||0)*l.q,0),asks=()=>lines().some(l=>l.p==null);

/* ---------- screens ---------- */
const head=x=>`<header><img src="../assets/glo-mark.svg" alt="GLO DIGITAL">${x||''}<span class="sp"></span>${phone&&step!=='phone'?`<span class="ph">${esc(show(phone))}</span>`:''}<button data-a="lang">${lang==='en'?'தமிழ்':'English'}</button><button data-a="help">${t('help')}</button><button data-a="again">${t('again')}</button></header>${note?`<div class="note" role="status">${esc(note)}</div>`:''}`;
const show=p=>p.startsWith('+')?p.replace(/^(\+\d{2})(\d{0,3})(\d{0,3})(\d*)/,(_,...g)=>g.slice(0,4).filter(Boolean).join(' ')):p.replace(/^(\d{3})(\d{0,3})(\d*)/,(_,a,b,c)=>[a,b,c].filter(Boolean).join(' '));
const qty=(id,q)=>`<div class="q"><button data-a="less" data-id="${esc(id)}" aria-label="−1">−</button><b>${q}</b><button data-a="more" data-id="${esc(id)}" aria-label="+1">+</button></div>`;
const line=({i,q,p})=>`<div class="ln"><div class="nm">${esc(nm(i).full.replace(/\s*\((1–\d+)[^)]*\)\s*$/,''))}</div>${qty(i.id,q)}<div class="amt">${p==null?t('ask'):rs(p*q)}</div></div>`;
const card=i=>{const w=nm(i),q=cart.get(i.id)||0;return`<div class="it${q?' in':''}"><button data-a="add" data-id="${esc(i.id)}"><span${/\S{13}/.test(w.big)?' class="long"':''}>${esc(w.big)}</span>${w.sub?`<small>${esc(w.sub)}</small>`:''}${i.more?`<small>${i.more.from} ${t('copies')}: ${rs(i.more.price)} ${t('each')}</small>`:''}<span class="pr">${i.price==null?t('ask'):rs(i.price)}</span></button>${q?qty(i.id,q):''}</div>`};
function groupView(){
  if(grp==='top')return`<h2>${t('popular')}</h2><div class="grid">${M.topL.map(card).join('')}</div>`;
  const g=M.g.find(x=>x.id===grp)||M.g[0],by=new Map();
  for(const i of g.L){const k=/^(frame|print|sitting)$/.test(i.kind)&&/^\d/.test(nm(i).big)?nm(i).sub:'';by.set(k,[...(by.get(k)||[]),i])}
  const S=[...by].map(([k,L])=>[k&&L.length<3?'':k,L]).reduce((m,[k,L])=>m.set(k,[...(m.get(k)||[]),...L]),new Map()),many=S.size>1;
  return`<h2>${esc(lang==='ta'&&g.tn?g.tn:g.name)}</h2>${[...S].sort((a,b)=>(a[0]?0:1)-(b[0]?0:1)).map(([k,L])=>`${many?`<h3>${esc(k||t('other'))}</h3>`:''}<div class="grid">${L.map(card).join('')}</div>`).join('')}`}
const V={
 sleep:()=>`<button class="mid sleep" style="border:0;border-radius:0;transform:none" data-a="wake"><img src="../assets/glo-digital-white.svg" alt="GLO DIGITAL"><h1>${W.en.touch}</h1><p>${W.ta.touch}</p></button>`,
 start:()=>`<div class="mid start"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL"><h1>${W.en.order}<br>${W.ta.order}</h1><div class="two"><button class="go" data-a="begin" data-v="en">English</button><button class="go" data-a="begin" data-v="ta">தமிழ்</button></div><div class="steps">${['s1','s2','s3'].map((k,n)=>`<span><b>${n+1}</b>${W.en[k]}</span>`).join('')}</div></div>`,
 phone:()=>`${head()}<div class="mid phone"><h1>${t('num')}</h1><div class="num${phone?'':' none'}" aria-live="polite">${phone?esc(show(phone)):'077 000 0000'}</div><p class="${warn?'warn':''}">${warn||t('why')}</p><div class="pad">${[1,2,3,4,5,6,7,8,9,'+',0,'⌫'].map(k=>`<button data-a="key" data-v="${k}"${k==='⌫'?' aria-label="Delete"':''}>${k}</button>`).join('')}</div><div class="acts"><button data-a="nonum">${t('nonum')}</button><button class="go" data-a="phoneok">${t('next')}</button></div></div>`,
 shop:()=>`${head()}<div class="shop"><nav>${[{id:'top',icon:'star',name:t('popular'),tn:t('popular')},...M.g].map(g=>`<button data-a="grp" data-v="${esc(g.id)}" class="${g.id===grp?'on':''}">${icon(g.icon)}<span>${esc(lang==='ta'&&g.tn?g.tn:g.name)}</span></button>`).join('')}</nav><section class="items">${groupView()}</section><aside><h2>${t('yours')}</h2><div class="ls">${lines().map(line).join('')||`<p class="none1">${t('empty')}</p>`}</div><div class="sum"><div class="t"><b>${t('total')}</b><span class="amt">${rs(total())}${asks()?' +':''}</span></div><p>${t('conf')}</p><button class="go" data-a="check"${cart.size?'':' disabled'}>${t('check')}</button></div></aside></div>`,
 check:()=>`${head()}<div class="check"><h1>${t('isok')}</h1><div class="ls">${lines().map(line).join('')}</div><div class="t"><span>${t('total')}</span><span class="amt">${rs(total())}${asks()?' +':''}</span></div><label>${t('name')}<input id="nm" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(name)}"></label>${warn?`<p class="warn">${warn}</p>`:''}<div class="acts"><button data-a="shop">${t('change')}</button><button class="go" data-a="send"${busy||!cart.size?' disabled':''}>${busy?t('sending'):t('send')}</button></div></div>`,
 done:()=>`<div class="mid done"><h1>${t('yourno')}</h1><div class="big">${esc(res.no)}</div><h1>${t('pay')}</h1><p>${t('tell')} ${t('total')}: <b>${rs(res.total)}${res.ask?' +':''}</b></p><button class="go" data-a="finish" style="min-width:300px">${t('finish')}</button></div>`,
 join:()=>`<div class="mid join"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL" style="height:110px"><h1>Connect this iPad</h1><p>Vasanth makes the code in GLO Books: Settings, Staff &amp; counter, Customer iPad.</p><div class="num${phone?'':' none'}">${phone||'0000 0000'}</div><p class="warn">${warn}</p><div class="pad">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k=>k===''?'<span></span>':`<button data-a="key" data-v="${k}">${k}</button>`).join('')}</div><div class="acts"><button class="go" data-a="joinok">Connect</button></div></div>`,
 wait:()=>`<div class="mid start"><img src="../assets/glo-digital.svg" alt="GLO DIGITAL"><h1>${W.en.stop}<br>${W.ta.stop}</h1><p>${dead||W.en.stop2}<br>${dead?'':W.ta.stop2}</p></div>`};
const OV={
 there:()=>`<h2>${t('there')}</h2><p class="big" id="cnt" style="font-size:90px">${LEFT}</p><div class="acts"><button data-a="reset">${t('again')}</button><button class="go" data-a="shut">${t('yes')}</button></div>`,
 clear:()=>`<h2>${t('clear')}</h2><div class="acts"><button data-a="shut">${t('no')}</button><button class="go" data-a="reset">${t('again')}</button></div>`,
 stop:()=>`<h2>${t('stop')}</h2><p>${t('stop2')}</p>`,take:()=>`<h2>${t('take')}</h2><p>${t('take2')}</p>`,
 msg:()=>`<h2>${esc(over.text)}</h2><button class="go" data-a="shut" style="min-width:240px">${t('ok')}</button>`};
let drawn='';
function draw(){
  const s=!key?'join':dead||!M?'wait':step,it=$('.items'),nv=$('.shop nav'),ls=$('aside .ls'),a=it&&it.scrollTop,b=nv&&[nv.scrollLeft,nv.scrollTop],same=drawn===s+'|'+grp,foc=document.activeElement&&document.activeElement.id==='nm';
  if(foc)name=$('#nm').value;
  document.documentElement.lang=lang;app.innerHTML=V[s]()+(over&&s!=='join'?`<div class="over" role="dialog" aria-modal="true"><div>${OV[over.k]()}</div></div>`:'');
  if(b&&$('.shop nav'))[$('.shop nav').scrollLeft,$('.shop nav').scrollTop]=b;if(same&&a&&$('.items'))$('.items').scrollTop=a;if($('aside .ls')&&ls)$('aside .ls').scrollTop=1e6;
  if(foc&&$('#nm')){$('#nm').focus();const v=$('#nm').value.length;$('#nm').setSelectionRange(v,v)}
  drawn=s+'|'+grp;window.IPAD.step=s}
const go=s=>{if(s!==step)say(s==='start'||s==='sleep'?'':s);step=s;warn='';over=null;touched=Date.now();draw();beat()};
function reset(s){phone='';name='';cart.clear();grp='top';help=0;note='';warn='';res=null;rid='';busy=false;lang='en';go(s||'start')}
const newRid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
/* a Sri Lankan number has 10 numbers from 0; a visitor's number starts with + */
const phoneOk=p=>p[0]==='+'?/^\+\d{9,15}$/.test(p):/^0\d{9}$/.test(p);

const A={
 wake:()=>{go('start');say('hello',['ta','en'])},begin:v=>{lang=v;go('phone')},lang:()=>{if($('#nm'))name=$('#nm').value;lang=lang==='en'?'ta':'en';if(note)note=t('coming');warn='';draw()},
 key:v=>{warn='';if(v==='⌫')phone=phone.slice(0,-1);else if(v==='+'){if(!phone)phone='+'}else if(!key)phone=(phone+v).slice(0,8);else if(phone.length<(phone[0]==='+'?16:phone[0]==='0'?10:11))phone+=v;draw()},
 phoneok:()=>{if(/^7\d{8}$/.test(phone))phone='0'+phone;if(/^94\d{9}$/.test(phone))phone='+'+phone;if(!phoneOk(phone)){warn=t('bad');return draw()}go('shop')},nonum:()=>{phone='';go('shop')},
 grp:v=>{grp=v;draw()},add:(_,id)=>{cart.set(id,Math.min(500,(cart.get(id)||0)+1));draw()},more:(_,id)=>A.add(_,id),less:(_,id)=>{const q=(cart.get(id)||0)-1;q>0?cart.set(id,q):cart.delete(id);if(step==='check'&&!cart.size)return go('shop');draw()},
 check:()=>cart.size&&go('check'),shop:()=>{name=$('#nm')?$('#nm').value:name;go('shop')},help:()=>{help=Date.now();note=t('coming');draw();say('help');beat()},again:()=>{if(step==='phone'&&!phone)return reset();if($('#nm'))name=$('#nm').value;over={k:'clear'};draw()},
 shut:()=>{over=null;draw()},reset:()=>reset(),finish:()=>reset(),
 send:async()=>{if(busy||!cart.size)return;name=$('#nm').value.trim();busy=true;warn='';rid=rid||newRid();draw();
  let r;try{r=await call('order',{rid,phone,name,lang,lines:sendLines()})}catch(e){r={error:'net'}}busy=false;
  if(step!=='check')return;
  if(r.error){warn=r.error==='net'?t('net'):r.error==='stop'?t('stop2'):t('many');return draw()}
  res={...r,ask:asks()};go('done');chime()},
 joinok:async()=>{warn='';let r;try{r=await call('join',{code:phone})}catch(e){r={error:'net'}}
  if(!r.key){warn=r.error==='wait'?'Too many tries. Wait 15 minutes.':r.error==='net'?'No internet':'Wrong code, or it was used already';phone='';return draw()}key=r.key;kv.set('gloIpad',key);reset();load()}};
document.addEventListener('click',e=>{touched=Date.now();const b=e.target.closest('[data-a]');if(b&&!b.disabled&&A[b.dataset.a])A[b.dataset.a](b.dataset.v,b.dataset.id);awake()});
document.addEventListener('input',()=>touched=Date.now());for(const x of['touchstart','scroll'])document.addEventListener(x,()=>touched=Date.now(),{passive:true,capture:true});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
function chime(){try{const c=chime.c||(chime.c=new(window.AudioContext||window.webkitAudioContext)()),o=c.createOscillator(),g=c.createGain();o.frequency.value=660;g.gain.setValueAtTime(.12,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.5);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.5)}catch(e){}}
/* Spoken lines: real recordings of a person, never a computer voice. A file is ipad/voice/<language>-<line>.mp3 and counts only when it is named in VOICE. Without a file the iPad stays quiet.
   Lines: hello, phone, shop, check, done, help, there, stop. Safari plays sound only after the first touch of the day. */
const VOICE=window.IPADVOICE||[];let spoken=null;
function say(k,L){const Q=(L||[lang]).map(l=>l+'-'+k).filter(f=>VOICE.includes(f));if(spoken)spoken.pause();if(!Q.length)return false;const a=spoken=spoken||new Audio();let n=0;const next=()=>{if(n<Q.length){a.src='voice/'+Q[n++]+'.mp3';const p=a.play();if(p)p.catch(()=>{})}};a.onended=next;next();return true}
/* keep the screen on; the iPad's own Auto-Lock setting should be Never as well */
let wl=null;async function awake(){try{if(!wl&&navigator.wakeLock&&document.visibilityState==='visible'){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null)}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){awake();beat()}});

/* ---------- nobody touches it: ask, clear, sleep ---------- */
setInterval(()=>{const s=(Date.now()-touched)/1000;if(!key||dead)return;
  if(step==='start'&&s>SLEEP&&!help)return go('sleep');
  if(step==='done'&&s>BACK)return reset();
  if(['phone','shop','check'].includes(step)&&!busy&&(!over||['there','clear','msg'].includes(over.k))){
    if(s>ASK+LEFT)return reset();if(s>ASK){if(!over||over.k!=='there'){over={k:'there'};draw();say('there')}const c=$('#cnt');if(c)c.textContent=Math.max(1,Math.ceil(ASK+LEFT-s))}}
  if(help&&Date.now()-help>180000){help=0;note='';draw()}},500);

/* ---------- the staff screen: what they see, what they press ---------- */
let beating=false,againBeat=false;
async function beat(){if(!key)return;if(beating){againBeat=true;return}beating=true;
  try{const r=await call('state',{step,phone:['shop','check'].includes(step)?phone:'',lines:M?sendLines():[],lang,help:!!help});offline=0;
    if(r.error==='key'){key=null;kv.set('gloIpad',null);M=null;phone='';return draw()}
    if(r.error==='off'){if(!dead){dead='This iPad is switched off in GLO Books.';draw()}return}
    if(dead){dead='';draw()}
    if((!M||(r.v&&r.v!==ver&&['start','sleep'].includes(step)))&&!load.on){ver=r.v;await load()}
    follow(r)}
  catch(e){if(++offline===3&&['start','sleep'].includes(step)&&!dead){dead=W.en.net2;draw()}else if(offline>3&&!M&&!dead){dead=W.en.net2;draw()}}
  finally{beating=false;if(againBeat){againBeat=false;setTimeout(beat,50)}}}
function follow(r){const was=ctl;ctl=r;const fresh=k=>was&&r[k]&&r[k]!==was[k];
  if(r.st==='stop'){if(!over||over.k!=='stop'){over={k:'stop'};const n=step;if(step==='sleep')step='start';draw();if(n!=='sleep')say('stop')}touched=Date.now();return}
  if(over&&over.k==='stop'){over=null;touched=Date.now();draw()}
  if(fresh('take')&&['shop','check','phone'].includes(step)){over={k:'take'};draw();setTimeout(()=>{if(over&&over.k==='take')reset()},8000);return}
  if(fresh('hello')&&['sleep','start','done'].includes(step)){reset();if(!say('hello',['ta','en']))chime()}
  if(r.st==='rest'&&(!was||was.st!=='rest')&&['start','done'].includes(step))return reset('sleep');
  if(fresh('helped')&&help){note=t('now');help=0;draw();setTimeout(()=>{if(note===W.en.now||note===W.ta.now){note='';draw()}},15000)}
  if(r.msg&&was&&(!was.msg||was.msg.ts!==r.msg.ts)){if(step==='sleep')step='start';over={k:'msg',text:String(r.msg.t).slice(0,200)};touched=Date.now();draw();chime()}}
async function load(){load.on=true;try{const m=await call('menu');if(!m.error){M=prepare(m);for(const id of[...cart.keys()])if(!M.by.has(id))cart.delete(id);draw()}}finally{load.on=false}}
window.IPAD={step,reset,set touched(v){touched=v},get touched(){return touched}};
draw();beat();setInterval(beat,2500);
}
