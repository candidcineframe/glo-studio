/* Say or type the order at the counter, and the bill is filled in (27 Dec 2026, Vasanth: "start the Claude billing support"). HANDOVER.md, rule 35.
   Claude reads it through the server function bill-help. No key, no internet or no answer in 15 seconds: the free reader in bill-words.js takes over, so it never stops.
   Phone number, NIC number and name are taken out before anything is sent. The lines go into the normal new bill (aiFill in app.js); a person checks it and presses Bill.
   Off until the owner ticks it in Settings, Staff & counter. Loaded after app.js and bill-words.js. */
window.BILLAI=(()=>{
const X=window.GLOAPP;const {esc,rs,toast}=X;const T=s=>window.GLOT(s),$=s=>document.querySelector(s),W=window.BILLWORDS;
X.addTA({'Say or type the order':'ஆர்டரைச் சொல்லவும் அல்லது எழுதவும்','To speak, tap the box and press the microphone on the keyboard.':'பேச, பெட்டியைத் தொட்டு, கீபோர்டில் உள்ள மைக்கை அழுத்தவும்.','Fill the bill':'பில்லை நிரப்பு','An order is started in the pictures. Press Cash or Card there first, or Start again.':'படங்களில் ஒரு ஆர்டர் தொடங்கியுள்ளது. முதலில் அங்கே காசு அல்லது கார்டு அழுத்தவும், அல்லது முதலில் இருந்து.','Speak':'பேசவும்','Stop':'நிறுத்து','Listening. Say the order, then press Stop.':'கேட்கிறது. ஆர்டரைச் சொல்லி, பிறகு நிறுத்து அழுத்தவும்.','Reading the order':'ஆர்டரைப் படிக்கிறது','Claude filled in the bill. Check it, then press Bill.':'Claude பில்லை நிரப்பியது. சரிபார்த்து, பிறகு பில் அழுத்தவும்.','Filled in without Claude. Check it well, then press Bill.':'Claude இல்லாமல் நிரப்பப்பட்டது. நன்றாகச் சரிபார்த்து, பிறகு பில் அழுத்தவும்.','Which one?':'எது?','Not done, please do it in the bill:':'செய்யப்படவில்லை, பில்லில் நீங்கள் செய்யவும்:','Undo':'திரும்பப் பெறு','Close':'மூடு','taken off':'நீக்கப்பட்டது','type the price':'விலையை எழுதவும்','Phone number':'போன் நம்பர்','Name':'பெயர்','Discount':'தள்ளுபடி','Paying now':'இப்போது செலுத்துவது','each':'ஒன்று','The bill was changed after that. Please change it in the bill.':'அதன் பிறகு பில் மாற்றப்பட்டது. பில்லிலேயே மாற்றவும்.','Nothing was understood. Try other words, or tap the items.':'எதுவும் புரியவில்லை. வேறு வார்த்தைகளில் சொல்லவும், அல்லது பொருட்களைத் தொடவும்.','The microphone does not work here. Please type the order.':'இங்கே மைக்ரோஃபோன் வேலை செய்யவில்லை. ஆர்டரை எழுதவும்.','Language you speak':'பேசும் மொழி'});
let txt='',busy=0,res=null,run=0,rec=null,heard='',say='';
try{say=localStorage.getItem('gloSay')||''}catch(e){}
const cfg=()=>X.set().billHelp||{},on=()=>!!cfg().on,items=()=>X.gdItems().filter(i=>!i.hidden&&(X.num(i.price)>0||i.variable||i.allowFree));
const sold=()=>{const n={},from=Date.now()-45*864e5;for(const o of X.S.orders||[])if(o.status!=='cancelled'&&Date.parse(o.ts)>from)for(const l of o.lines||[])if(l.iid)n[l.iid]=(n[l.iid]||0)+1;return n};

/* ---------- reading ---------- */
/* the test copy and the tests put their own reader and microphone here */
async function claude(text,bill){if(window.BILLAI_ASK)return window.BILLAI_ASK(text,bill,items());
  const sb=X.Store.sb;if(!sb)throw new Error('no server');const{data,error}=await sb.functions.invoke('bill-help',{body:{text,bill}});if(error)throw error;if(!data||!data.ok)throw new Error((data&&data.error)||'no answer');return data.result}
const late=ms=>new Promise((_,no)=>setTimeout(()=>no(new Error('late')),ms));
async function go(){const raw=txt.trim().slice(0,500);if(!raw||busy)return;const P=window.CPICS,at=P?P.begun():{};
  if(at.items)return toast(T('An order is started in the pictures. Press Cash or Card there first, or Start again.'));stopMic();const id=++run;busy=id;res=null;draw();
  const p=W.privat(raw);if(at.phone&&!p.phone&&!p.walkin)p.phone=at.phone;let r={lines:[],ask:[],left:[]},by='claude';
  if(p.text)try{r=await Promise.race([claude(p.text,X.billLines()),late(window.BILLAI_WAIT||15000)])}catch(e){console.warn('bill-help',e&&e.message);by='free';r=W.read(p.text,items(),sold())}
  if(id!==run)return;busy=0;
  /* few or many copies have their own item and price: another number can mean the other item */
  const lines=(r.lines||[]).flatMap(l=>{const id=l.op==='remove'?l.id:W.tier(l.id,l.qty,items());return id===l.id?[l]:l.op==='set'?[{...l,op:'remove'},{...l,id,op:'add'}]:[{...l,id}]}),any=lines.length||p.phone||p.name||p.walkin||r.pay||r.disc||r.paid;
  if(any&&P&&P.framed())P.toBill(false);
  const f=any?X.aiFill({...r,lines,phone:p.phone,name:p.name,walkin:p.walkin}):{did:[],miss:[]};
  if(any&&P&&at.phone)P.taken();
  res={by,any:!!any,did:f.did,ask:r.ask||[],left:[...(r.left||[]),...f.miss],x:{phone:p.phone,name:p.name,walkin:p.walkin&&!p.phone,pay:r.pay,disc:r.disc,paid:r.paid}};
  if(any||res.ask.length){txt='';const i=$('#baiq');if(i)i.value=''}draw()}
function pick(k,id){const a=res&&res.ask[k];if(!a)return;const f=X.aiFill({lines:[{id:W.tier(id,a.qty,items()),op:'add',qty:a.qty,price:0,note:''}],more:res.any});res.ask.splice(k,1);res.did.push(...f.did);res.left.push(...f.miss);res.any=true;draw()}
function forget(){run++;busy=0;res=null;stopMic();draw()}

/* ---------- speaking ---------- */
const SR=()=>window.SpeechRecognition||window.webkitSpeechRecognition,mic=()=>!!(window.BILLAI_MIC||SR());
const word=t=>{heard=t;txt=t;const i=$('#baiq');if(i)i.value=t};
function stopMic(){if(!rec)return;const r=rec;rec=null;try{r.stop()}catch(e){}draw()}
function noMic(){rec=null;draw();toast(T('The microphone does not work here. Please type the order.'))}
function start(){if(rec)return stopMic();const old=txt.trim(),at=run,put=t=>run===at&&word([old,t].filter(Boolean).join(', '));
  if(window.BILLAI_MIC){const h=window.BILLAI_MIC(put,ok=>{if(rec===h){rec=null;ok?draw():noMic()}});rec=h;draw();return}
  const r=new(SR())();r.lang=(say||(X.lang()==='ta'?'ta':'en'))==='ta'?'ta-LK':'en-IN';r.continuous=true;r.interimResults=true;
  r.onresult=e=>{put([...e.results].map(x=>x[0].transcript.trim()).join(' '))};r.onend=()=>{if(rec===r){rec=null;draw()}};r.onerror=e=>{if(rec===r&&!/no-speech|aborted/.test(e.error))noMic()};
  rec=r;try{r.start();draw()}catch(e){noMic()}}

/* ---------- drawing ---------- */
function out(){
  if(busy)return`<div class="bair" role="status"><b>${T('Reading the order')} …</b> <button class="btn sm" data-ba="stop">${T('Cancel')}</button></div>`;
  if(rec)return`<p class="bain">${T('Listening. Say the order, then press Stop.')}</p>`;
  if(!res)return'';const x=res.x,nothing=!res.any&&!res.ask.length;
  const more=[x.phone&&`${T('Phone number')} ${x.phone}`,x.name&&`${T('Name')} ${x.name}`,x.walkin&&T('No number'),x.pay&&T(x.pay),x.paid&&`${T('Paying now')} ${rs(x.paid)}`,x.disc&&`${T('Discount')} ${x.disc}%`].filter(Boolean);
  return`<div class="baic" role="status"><b>${nothing?T('Nothing was understood. Try other words, or tap the items.'):res.any?T(res.by==='claude'?'Claude filled in the bill. Check it, then press Bill.':'Filled in without Claude. Check it well, then press Bill.'):''}</b>
  ${res.did.length?`<ul>${res.did.map(d=>`<li>${d.op==='remove'?`<span>${esc(d.name)}</span><em>${T('taken off')}</em>`:`<span>${d.qty} × ${esc(d.name)}</span><em${d.open?' class="no"':''}>${d.open?T('type the price'):rs(d.price)+(d.qty>1?' '+T('each'):'')}</em>`}</li>`).join('')}</ul>`:''}
  ${more.length?`<p>${esc(more.join(' · '))}</p>`:''}
  ${res.ask.map((a,k)=>`<div class="baia"><p><b>${T('Which one?')}</b> ${esc(a.said)}${a.qty>1?` × ${a.qty}`:''}</p><div class="row">${a.ids.map(id=>{const i=items().find(y=>y.id===id);return i?`<button class="btn" data-ba="pick" data-k="${k}" data-id="${esc(id)}">${esc(X.lang()==='ta'&&i.tn?i.tn:i.name)}${i.variable?'':` <small>${rs(i.price)}</small>`}</button>`:''}).join('')}</div></div>`).join('')}
  ${res.left.length?`<p class="no"><b>${T('Not done, please do it in the bill:')}</b> ${esc(res.left.join(' · '))}</p>`:''}
  <div class="row end">${res.any?`<button class="btn sm" data-ba="undo">${T('Undo')}</button>`:''}<button class="btn sm" data-ba="close">${T('Close')}</button></div></div>`}
function inner(){const ta=(say||(X.lang()==='ta'?'ta':'en'))==='ta';
  return`<label for="baiq">${T('Say or type the order')}</label><div class="baiq"><input id="baiq" autocomplete="off" maxlength="500" enterkeyhint="go" placeholder="2 India visa, print 8x12, card, 077 123 4567" value="${esc(txt)}">
  ${mic()?`<button class="btn${rec?' on':''}" data-ba="mic" aria-pressed="${!!rec}">🎤 ${T(rec?'Stop':'Speak')}</button>`:''}<button class="btn pri" data-ba="go"${busy?' disabled':''}>${T('Fill the bill')}</button></div>
  ${mic()&&!window.BILLAI_MIC?`<div class="bail"><span>${T('Language you speak')}</span><div class="lang" role="group" aria-label="${T('Language you speak')}">${[['en','English'],['ta','தமிழ்']].map(([k,n])=>`<button data-ba="say" data-v="${k}" class="${(k==='ta')===ta?'on':''}" aria-pressed="${(k==='ta')===ta}">${n}</button>`).join('')}</div></div>`:''}${!mic()&&navigator.maxTouchPoints>0?`<p class="bain">${T('To speak, tap the box and press the microphone on the keyboard.')}</p>`:''}<div id="baio">${out()}</div>`}
const box=()=>on()?`<div class="bai" id="bai">${inner()}</div>`:'';
function draw(){const b=$('#bai');if(!b)return;const f=document.activeElement&&document.activeElement.id==='baiq',c=f&&$('#baiq').selectionStart;b.innerHTML=inner();if(f){const i=$('#baiq');i.focus();i.setSelectionRange(c,c)}}

const DO={go,mic:start,stop:forget,close:forget,pick:b=>pick(+b.dataset.k,b.dataset.id),say:b=>{say=b.dataset.v;try{localStorage.setItem('gloSay',say)}catch(e){}stopMic();draw()},undo:()=>{if(X.aiBack()){res=null;draw()}else toast(T('The bill was changed after that. Please change it in the bill.'))}};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ba],[data-a]');if(!t)return;if(t.dataset.ba)return DO[t.dataset.ba]&&DO[t.dataset.ba](t);
  /* the bill is made or cleared, or somebody else signs in: what was heard belongs to the old one */
  if(/^(bill|clear|newbill|logout|signout)$/.test(t.dataset.a))setTimeout(()=>{if(!X.billOpen()||!X.me()){txt='';forget()}},0)});
document.addEventListener('input',e=>{if(e.target.id==='baiq')txt=e.target.value});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='baiq'&&!e.isComposing){e.preventDefault();go()}});

/* ---------- Settings, Staff & counter ---------- */
function setting(){if(!X.isOwner())return'';
  return`<h3>Say or type the order</h3><label class="ck"><input type="checkbox" data-baon ${on()?'checked':''}> Claude fills in the bill at the counter, staff check it and press Bill</label><p class="sm mut">Prices always come from your price list. Phone numbers, NIC numbers and names are not sent to Claude. When Claude is not connected or does not answer, the app reads the order by itself. Claude costs money for each order on your Claude developer account; without its key nothing is charged. When staff speak, the browser (Google or Apple) turns the voice into text.</p>`}
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-baon]')&&X.isOwner()){X.saveSet({billHelp:{...cfg(),on:e.target.checked}});toast('Saved')}});
return{box,setting,draw}})();
if(document.querySelector('.pos,#cpslot'))window.GLOAPP.render();
