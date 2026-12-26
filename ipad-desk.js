/* Customer iPad, the staff side (26 Dec 2026). The iPad itself is ipad/ and setup-ipad.sql.
   Everybody signed in to GLO DIGITAL sees a small line under the status chips and the watch window (several people at once, also in a window of its own: #ipad).
   An iPad order (co/gd/ipad) is not a bill. "Open the bill" puts it into the normal new bill, so prices, discounts, who may bill and the payment stay as they always were.
   What staff press goes to co/gd/live/ipad, what the iPad shows comes back in co/gd/live/ipadnow. Off until the owner ticks it in Settings, Staff & counter. Loaded after app.js. */
window.IPADDESK=(()=>{
const X=window.GLOAPP;const {esc,toast,modal,closeModal,Store,S,num,rs,nowISO,todayK,fmtT,put,sname}=X;
const T=s=>window.GLOT(s),$=s=>document.querySelector(s),me=()=>X.me(),cfg=()=>X.set().ipad||{},on=()=>!!cfg().on,WIN=location.hash==='#ipad';
X.addTA({'Feedback discount':'கருத்து நன்றி தள்ளுபடி','taken off by itself':'தானாகக் கழிக்கப்பட்டது','remove':'நீக்கு','wants to pay by card':'கார்டில் கொடுக்க விரும்புகிறார்','wants to pay in cash':'காசாகக் கொடுக்க விரும்புகிறார்','Customer iPad':'வாடிக்கையாளர் iPad','Watch':'பார்','Sleeping, nobody there':'உறங்குகிறது, யாரும் இல்லை','Ready for a customer':'வாடிக்கையாளருக்குத் தயார்','Customer is typing the number':'வாடிக்கையாளர் எண்ணை உள்ளிடுகிறார்','Customer is choosing':'வாடிக்கையாளர் தேர்வு செய்கிறார்','Customer is checking the order':'வாடிக்கையாளர் ஆர்டரைச் சரிபார்க்கிறார்','Order sent':'ஆர்டர் அனுப்பப்பட்டது','Stopped by staff':'ஊழியரால் நிறுத்தப்பட்டது','Not connected':'இணைக்கப்படவில்லை',
'A customer is here':'வாடிக்கையாளர் வந்துள்ளார்','Nobody is here':'யாரும் இல்லை','Stop the iPad':'iPad-ஐ நிறுத்து','Continue':'தொடரவும்','Take over':'நான் தொடர்கிறேன்','I am coming':'நான் வருகிறேன்','The customer is asking for help':'வாடிக்கையாளர் உதவி கேட்கிறார்','Open the bill':'பில்லைத் திற','Remove':'நீக்கு','No number':'எண் இல்லை','On the iPad now':'இப்போது iPad-இல்','Nothing chosen yet':'இன்னும் எதுவும் தேர்வு செய்யவில்லை','Orders waiting for payment':'பணம் செலுத்தக் காத்திருக்கும் ஆர்டர்கள்','No orders waiting.':'காத்திருக்கும் ஆர்டர்கள் இல்லை.',
'Show words on the iPad':'iPad-இல் செய்தி காட்டு','Send':'அனுப்பு','Shown on the iPad':'iPad-இல் காட்டப்படுகிறது','Finish or clear the bill on the screen first':'முதலில் திரையில் உள்ள பில்லை முடிக்கவும் அல்லது அழிக்கவும்','Open in its own window':'தனி விண்டோவில் திற','Billed today':'இன்று பில் போட்டவை','iPad order':'iPad ஆர்டர்','Tap again to remove':'நீக்க மீண்டும் தொடவும்','Sound on':'ஒலி இயக்கு','details typed on the iPad':'விவரங்கள் iPad-இல் நிரப்பப்பட்டன','wants the form on WhatsApp':'WhatsApp-இல் படிவம் வேண்டும்'});
const live=id=>S.live.find(x=>x.id===id)||{},ctl=()=>live('ipad'),now=()=>live('ipadnow');
const waiting=()=>(S.ipad||[]).filter(x=>x.st==='new'&&x.day===todayK()).sort((a,b)=>num(a.no)-num(b.no));
const billed=()=>(S.ipad||[]).filter(x=>x.st==='billed'&&x.day===todayK()).sort((a,b)=>num(b.no)-num(a.no));
const mine=()=>{const m=me();return!!m&&on()&&(WIN||!X.inCCF())&&m.co!=='ccf'};
const old=()=>{const n=now();return!n.ts||Date.now()-Date.parse(n.ts)>5*6e4};      /* the iPad gives a sign of life every 2 minutes */
const STEP={sleep:'Sleeping, nobody there',start:'Ready for a customer',phone:'Customer is typing the number',shop:'Customer is choosing',check:'Customer is checking the order',done:'Order sent'};
const says=()=>ctl().st==='stop'?'Stopped by staff':old()?'Not connected':STEP[now().step]||STEP.start;
const lst=L=>(L||[]).map(l=>`${esc(l.name)}${l.note?' ('+esc(l.note)+')':''}${num(l.qty)>1?' ×'+num(l.qty):''}`).join(', '),sum=L=>(L||[]).reduce((s,l)=>s+num(l.price)*num(l.qty)+num(l.plus),0);
const tell=ch=>{const c={...ctl()};delete c.id;put('live','ipad',{st:'on',...c,...ch,by:me().id,ts:nowISO()})};

const DO={
 hello:()=>{tell({st:'on',hello:nowISO()})},rest:()=>{tell({st:'rest'})},stop:()=>{tell({st:'stop'})},go:()=>{tell({st:'on'})},helped:()=>{tell({helped:nowISO()})},
 take:()=>{const n=now(),L=n.lines||[];if(X.billOpen())return toast(T('Finish or clear the bill on the screen first'));tell({st:'on',take:nowISO()});fill({phone:n.phone,name:'',lines:L,lang:n.lang})},
 bill:id=>{const o=(S.ipad||[]).find(x=>x.id===id);if(!o||o.st!=='new')return;if(X.billOpen())return toast(T('Finish or clear the bill on the screen first'));fill(o)},
 drop:(id,b)=>{const o=(S.ipad||[]).find(x=>x.id===id);if(!o)return;if(!b.dataset.sure){b.dataset.sure=1;b.textContent=T('Tap again to remove');drop=id;return}drop='';const {id:_,...d}=o;delete d.app;put('ipad',id,{...d,st:'gone',by:me().id,doneTs:nowISO()})},
 say:(_,b)=>{const i=b.closest('form,.ipsay').querySelector('input'),t=i.value.trim();if(!t)return i.focus();tell({st:ctl().st==='stop'?'stop':'on',msg:{t:t.slice(0,200),ts:nowISO()}});i.value='';toast(T('Shown on the iPad'))},
 win:()=>{const w=window.open(location.pathname+'#ipad','gloipad','width=560,height=860');if(!w)toast('The browser blocked the window. Allow pop-ups for this page.');else closeModal()},
 watch:()=>{modal('<h2>'+T('Customer iPad')+'</h2><div id="ipwatch"></div>');draw()},sound:()=>{sound=true;X.beepOnce();draw()},
 code:async()=>{if(!X.isOwner())return;let c='';try{const {data,error}=await Store.sb.rpc('kiosk_ipad_code');if(error)throw error;c=String(data)}catch(e){console.warn('kiosk_ipad_code',e);return toast(/only the owner/.test(e.message||'')?'Sign in as the owner again (Switch user), then try once more':e.code==='PGRST202'?'The iPad part is not switched on in the database yet':'No code. Check the internet and try again')}
  const u=new URL('ipad/',location.href.split(/[?#]/)[0]).href;
  modal(`<h2>Connect the iPad</h2><p>1. On the iPad, open this address in Safari:</p><p><b style="overflow-wrap:anywhere">${esc(u)}</b></p><p>2. Tap Share, then Add to Home Screen. Open it from the Home Screen.</p><p>3. Type this code there:</p><p style="font-size:34px;font-weight:700;letter-spacing:.06em">${esc(c.slice(0,4))} ${esc(c.slice(4))}</p><p class="sm mut">It works once, for 24 hours. Never sign in to GLO Books on this iPad.</p><p>4. Keep customers inside: iPad Settings, Accessibility, Guided Access: on. Then open GLO order, press the top button three times and tap Start.</p><div class="row end"><button class="btn pri" data-a="close">Done</button></div>`)},
 off:async b=>{const x=$('[data-ip="off"]');if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Tap again to disconnect';return}try{const {error}=await Store.sb.rpc('kiosk_ipad_off');if(error)throw error;toast('Disconnected. A new code is needed to use an iPad again.')}catch(e){console.warn(e);toast('Not done. Check the internet and try again')}}};
let drop='',sound=false;
/* into the normal new bill; prices come from the price list, as if the counter had tapped the items */
function fill(o){closeModal();if(WIN){try{if(window.opener&&!window.opener.closed&&window.opener.IPADDESK){window.opener.IPADDESK.fill(o);window.opener.focus();return}}catch(e){}}
  X.goTab('counter');const miss=X.fillBill({phone:o.phone||'',name:o.name||'',walkin:!o.phone,lines:(o.lines||[]).map(l=>({id:l.iid,qty:num(l.qty),name:l.name,note:l.note||''})),ipad:o.id||'',app:o.app,pay:o.pay});
  if(miss.length)toast('Not in the price list any more: '+miss.join(', '));if($('#main')&&!document.querySelector('#bill'))toast(T('You are not set up to use the counter.'))}
function done(id,no){const o=(S.ipad||[]).find(x=>x.id===id);if(!o)return;const {id:_,...d}=o;delete d.app;put('ipad',id,{...d,st:'billed',bill:no,by:me().id,doneTs:nowISO()})}

/* opens WhatsApp with a ready message to the customer; a person presses send there */
const LG={ta:o=>`வணக்கம், GLO DIGITAL. உங்கள் iPad ஆர்டர் ${num(o.no)}. உங்கள் படங்களை இங்கே அனுப்புங்கள். நல்ல பிரிண்டுக்கு Document ஆக அனுப்புங்கள்.`,en:o=>`Hello from GLO DIGITAL. This is about your iPad order ${num(o.no)}. Please send your photos here. For the best print, send them as a Document.`};
const wa=o=>o.phone&&X.waLink?`<a class="btn sm" target="_blank" rel="noopener" href="${esc(X.waLink(o.phone,(LG[o.lang]||LG.en)(o)))}">WhatsApp</a>`:'';
/* ---------- what is drawn ---------- */
const help=()=>now().help&&!old()?`<div class="iphelp"><b>${T('The customer is asking for help')}</b><button class="btn dark" data-ip="helped">${T('I am coming')}</button></div>`:'';
const order=o=>`<div class="iporder"><span class="ipno">${num(o.no)}</span><div><b>${o.name?esc(o.name)+' · ':''}${esc(o.phone||T('No number'))}</b> <span class="sm mut">${fmtT(o.ts)}</span><div class="sm">${lst(o.lines)}</div>${o.app?`<div class="sm mut">${Object.entries(o.app).map(([k,a])=>`${k==='nic'?'NIC':'Passport'}: ${[(a.people||[]).length?T('details typed on the iPad')+(a.people.length>1?` (${a.people.length})`:''):'',a.via==='whatsapp'?T('wants the form on WhatsApp'):''].filter(Boolean).join(', ')}`).join(' · ')}</div>`:''}<b>${rs(num(o.total))}</b>${o.vch&&o.vch.amt?` · ${T('Feedback discount')} ${num(o.vch.pct)}%: − ${rs(num(o.vch.amt))}`:''}${o.pay?` · ${T(o.pay==='Card'?'wants to pay by card':'wants to pay in cash')}`:''}</div><div class="row">${wa(o)}<button class="btn sm" data-ip="drop" data-id="${esc(o.id)}"${drop===o.id?' data-sure="1"':''}>${T(drop===o.id?'Tap again to remove':'Remove')}</button>${me().role==='accountant'?'':`<button class="btn pri" data-ip="bill" data-id="${esc(o.id)}">${T('Open the bill')}</button>`}</div></div>`;
function bar(){const W=waiting(),n=now(),act=['phone','shop','check'].includes(n.step)&&!old();
  return`<div class="ipbar"><button class="chip ${act||W.length?'c-gold':'c-gry'}" data-ip="watch">${T('Customer iPad')}: ${T(says())}${W.length?` · ${W.length}`:''}</button>${help()}</div>${W.slice(0,3).map(order).join('')}${W.length>3?`<button class="lnk" data-ip="watch">+ ${W.length-3}</button>`:''}`}
function watch(){const n=now(),st=ctl().st||'on',act=['shop','check'].includes(n.step)&&!old()&&st!=='stop',W=waiting(),B=billed();
  return`<div class="ipst"><span class="dot${old()||st==='stop'?' off':''}"></span><b>${T(says())}</b></div>${help()}
  <div class="ipbtns"><button class="btn" data-ip="hello">${T('A customer is here')}</button><button class="btn" data-ip="rest">${T('Nobody is here')}</button>${st==='stop'?`<button class="btn dark" data-ip="go">${T('Continue')}</button>`:`<button class="btn" data-ip="stop">${T('Stop the iPad')}</button>`}</div>
  ${act?`<div class="card"><b>${T('On the iPad now')}</b> <span class="sm mut">${esc(n.phone||T('No number'))}</span>${(n.lines||[]).map(l=>`<div class="ln"><span>${esc(l.name)} ×${num(l.qty)}${l.note?`<br><small>${esc(l.note)}</small>`:''}</span><b>${rs(num(l.price)*num(l.qty)+num(l.plus))}</b></div>`).join('')||`<p class="mut">${T('Nothing chosen yet')}</p>`}<div class="row end" style="margin-top:8px"><b>${rs(sum(n.lines)-num((n.vch||{}).amt))}</b>${(n.vch||{}).amt?`<span class="sm mut">${T('Feedback discount')} − ${rs(num(n.vch.amt))}</span>`:''}${me().role==='accountant'?'':`<button class="btn sm pri" data-ip="take">${T('Take over')}</button>`}</div></div>`:''}
  <h3>${T('Orders waiting for payment')}</h3>${W.map(order).join('')||`<p class="mut">${T('No orders waiting.')}</p>`}
  ${B.length?`<details><summary>${T('Billed today')}: ${B.length}</summary>${B.map(o=>`<div class="ln"><span>${num(o.no)} · ${esc(o.name||o.phone||T('No number'))}</span>${wa(o)}${`<button class="lnk" data-ip="open" data-id="${esc(o.bill||'')}">${esc(o.bill||'')}</button>`}</div>`).join('')}</details>`:''}`}
DO.open=no=>{const o=S.orders.find(x=>x.no===no);if(o)X.orderModal(o.id);else toast(no)};
const say=()=>`<div class="ipsay"><label>${T('Show words on the iPad')}<input maxlength="200" placeholder="We are coming in 2 minutes"></label><button class="btn" data-ip="say">${T('Send')}</button></div>`;
const foot=()=>`<div class="row end">${WIN?(sound?'':`<button class="btn sm" data-ip="sound">${T('Sound on')}</button>`):`<button class="btn sm" data-ip="win">${T('Open in its own window')}</button>`}</div>`;
let lastBar=null,lastWatch=null,winBox=null,typing=false;      /* the own window keeps its box when the app draws again, with the words half typed */
document.addEventListener('focusin',e=>typing=!!(e.target.closest&&e.target.closest('.ipsay')));
function draw(){
  const strip=$('#strip');let b=$('#ipbar');
  if(!mine()){if(b)b.remove();lastBar=null;if(WIN&&me()&&!on()&&$('#main'))$('#main').textContent='The customer iPad is switched off in Settings.';return}
  if(!WIN&&strip){if(!b){b=document.createElement('div');b.id='ipbar';strip.after(b);lastBar=null}const h=bar();if(h!==lastBar){lastBar=h;b.innerHTML=h}}
  let w=$('#ipwatch');if(WIN&&$('#main')&&!w){document.body.classList.add('ipwin');w=winBox=winBox||Object.assign(document.createElement('div'),{id:'ipwatch'});$('#main').replaceChildren(w);if(typing)w.querySelector('.ipsay input').focus()}
  if(w){if(!w.firstChild){w.innerHTML='<div class="ipw"></div>'+say()+'<div class="ipf"></div>';lastWatch=null}const h=watch(),d=w.querySelector('details');if(h!==lastWatch){const open=d&&d.open;lastWatch=h;w.firstChild.innerHTML=h;if(open&&w.querySelector('details'))w.querySelector('details').open=true}const f=foot(),e=w.querySelector('.ipf');if(e.dataset.h!==f){e.dataset.h=f;e.innerHTML=f}}
}
/* a sound for a new order, a call for help and a customer who starts; never for one that was already there when the page opened */
let had=null;
function ring(){if(!mine()){had=null;return}const n=now(),k={o:waiting().map(x=>x.id),h:!!n.help&&!old(),a:['phone','shop','check'].includes(n.step)&&!old()};
  if(had){const fresh=waiting().find(x=>!had.o.includes(x.id));if(fresh){X.beepOnce();setTimeout(X.beepOnce,350);toast(`${T('iPad order')} ${fresh.no} · ${rs(num(fresh.total))}`)}else if(k.h&&!had.h){X.beepOnce();setTimeout(X.beepOnce,350);toast(T('The customer is asking for help'))}else if(k.a&&!had.a)X.beepOnce()}
  had=k}
setInterval(()=>{try{ring();draw()}catch(e){console.warn('ipad',e)}},700);
/* the app draws the page again after every change: put the line back in the same moment, so nothing jumps */
new MutationObserver(()=>{if(WIN?$('#main')&&!$('#ipwatch'):$('#strip')&&!$('#ipbar'))try{if(mine())draw()}catch(e){}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ip]');if(b&&me()&&DO[b.dataset.ip])DO[b.dataset.ip](b.dataset.id,b)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest&&e.target.closest('.ipsay')){e.preventDefault();DO.say('',e.target)}});

/* ---------- Settings, Staff & counter ---------- */
/* lines that only the counter should add; the owner changes this list */
const STAFFONLY=/EXT\+|service charge|design time|editing \/ creation|4-up|^envelope$|^Album 4x6 box type/i;
function setting(){if(!X.isOwner())return'';const h=cfg().hide||[],L=X.gdItems().filter(i=>!i.hidden&&(num(i.price)>0||i.variable));
  return`<h3>Customer iPad</h3><label class="ck"><input type="checkbox" data-ipon ${on()?'checked':''}> Customers can order on the iPad at the counter</label><p class="sm mut">The iPad shows services and prices only, never a customer's name, bills or balance. The counter still takes the money and makes the bill. The person who bills needs the Counter tick above.</p>
  ${on()?`<div class="row"><button class="btn pri" data-ip="code">Connect an iPad</button><button class="btn" data-ip="off">Disconnect every iPad</button></div><details><summary>Services on the iPad: ${L.length-L.filter(i=>h.includes(i.id)).length} of ${L.length}</summary><div class="g2">${L.map(i=>`<label class="ck"><input type="checkbox" data-iphide="${esc(i.id)}" ${h.includes(i.id)?'':'checked'}> ${esc(i.name)}</label>`).join('')}</div></details>`:''}`}
document.addEventListener('change',e=>{const i=e.target;if(!i||!i.matches||!X.isOwner())return;
  if(i.matches('[data-ipon]')){const c={...cfg(),on:i.checked};if(!c.hide)c.hide=X.gdItems().filter(x=>STAFFONLY.test(x.name)).map(x=>x.id);X.saveSet({ipad:c});toast('Saved');setTimeout(X.render,150)}
  if(i.matches('[data-iphide]')){const h=new Set(cfg().hide||[]);i.checked?h.delete(i.dataset.iphide):h.add(i.dataset.iphide);X.saveSet({ipad:{...cfg(),hide:[...h]}});toast('Saved')}});
return{setting,done,fill,on}})();
