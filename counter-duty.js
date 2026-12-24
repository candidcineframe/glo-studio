/* Hand Over Counter (24 Dec 2026). The counter person gives the counter to somebody who is here; that person bills and gets the customer alerts
   until it is taken back, or until they go to lunch, take a break or go home. Who has it: counterPerson() and dutyNow() in app.js, and the same
   rule on the server (setup-counter-duty.sql), which also keeps the log. Nothing shows until the owner switches it on in Settings → Staff & counter.
   Loaded after app.js; also runs inside the GLO Photo app (embed.js). */
window.DUTY=(()=>{
const X=window.GLOAPP;const {esc,toast,modal,closeModal,Store,S,sname,num,rs,nowISO,todayK,fmtT,todayK:today}=X;
const T=s=>window.GLOT(s),$=s=>document.querySelector(s),me=()=>X.me(),on=()=>!!X.set().handOver;
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
X.addTA({'Hand over counter':'கவுண்டரை ஒப்படை','Take the counter':'கவுண்டரை எடு','Who takes the counter?':'கவுண்டரை யார் எடுப்பார்?','Take the counter back?':'கவுண்டரை மீண்டும் எடுக்கிறீர்களா?',
'The counter is yours now':'கவுண்டர் இப்போது உங்களிடம்','You make the bills, take the payments and get the customer alerts until it is taken back.':'கவுண்டர் திரும்ப எடுக்கப்படும் வரை நீங்கள் பில் போட்டு, பணம் வாங்கி, வாடிக்கையாளர் அறிவிப்புகளைப் பெறுவீர்கள்.',
'Open the counter':'கவுண்டரைத் திற','Take it back':'மீண்டும் எடு','Not yet':'இன்னும் இல்லை','Cash in the drawer now (Rs.)':'Drawer-இல் இப்போது உள்ள பணம் (ரூ.)','Leave empty if you did not count it.':'எண்ணவில்லை என்றால் காலியாக விடுங்கள்.',
'At lunch':'மதிய உணவில்','On a break':'இடைவேளையில்','Not here':'இங்கு இல்லை','Available':'இருக்கிறார்','Nobody else is here now.':'இப்போது வேறு யாரும் இல்லை.','Who had the counter':'கவுண்டர் யாரிடம் இருந்தது',
'You have the counter. Hand it over first?':'கவுண்டர் உங்களிடம் உள்ளது. முதலில் ஒப்படைக்கிறீர்களா?','No, go on':'இல்லை, தொடரவும்','For the counter':'கவுண்டருக்கு','Finish or clear the bill on the screen first':'முதலில் திரையில் உள்ள பில்லை முடிக்கவும் அல்லது அழிக்கவும்',
'New online order':'புதிய online order','New booking':'புதிய முன்பதிவு','Form received':'படிவம் வந்துவிட்டது','Late':'தாமதம்','Due soon':'விரைவில் முடிக்க வேண்டும்','Payment waiting for your OK':'பணம் உங்கள் சரிபார்ப்புக்காக','Ready to collect':'வாங்கிச் செல்லத் தயார்'});
const SAY={login:'Type your PIN again, then try once more.',off:'Hand over is not switched on. Ask Vasanth.',away:'That person is not clocked in, or is at lunch.',person:'That person can\'t have the counter.','not yours':'Somebody else has the counter now.'};

/* ---------- give and take ---------- */
const mayTake=()=>{const m=me(),d=S.live.find(x=>x.id==='duty'),cp=X.counterPerson();return on()&&m&&m.role!=='owner'&&m.role!=='accountant'&&X.working(m.id)&&cp!==m.id&&cp!=='owner'&&(!cp||X.counterOrder().includes(m.id)||!!d&&d.by===m.id&&d.day===today())};
const mayGive=()=>{const m=me();return on()&&m&&(m.role==='owner'||X.counterPerson()===m.id)};
function btn(){return(mayGive()?`<button class="btn sm" data-duty="give">🔁 ${T('Hand over counter')}</button>`:'')+(mayTake()?`<button class="btn sm dark" data-duty="take">🔁 ${T('Take the counter')}</button>`:'')}
const people=()=>X.staff().filter(s=>s.active!==false&&s.co!=='ccf'&&!['owner','accountant'].includes(s.role)&&s.id!==me().id&&s.id!==X.counterPerson());
const where=id=>{const l=X.attState(id).last;return X.working(id)?'Available':l==='lunch'?'At lunch':l==='brk'?'On a break':'Not here'};
const cashBox=()=>`<label>${T('Cash in the drawer now (Rs.)')}<input id="dutycash" inputmode="decimal"></label><p class="sm mut">${T('Leave empty if you did not count it.')}</p>`;
function give(after){if(!mayGive())return;if(X.billOpen())return toast(T('Finish or clear the bill on the screen first'));
  const L=people().map(s=>({s,w:where(s.id)})).sort((a,b)=>(a.w!=='Available')-(b.w!=='Available'));
  /* the cash comes first: tapping a name hands over at once */
  modal(`<h2>🔁 ${T('Who takes the counter?')}</h2>${L.some(x=>x.w==='Available')?cashBox():`<p>${T('Nobody else is here now.')}</p>`}<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-bottom:12px">${L.map(x=>`<button class="btn big" data-duty="to" data-id="${esc(x.s.id)}"${x.w==='Available'?'':' disabled'}><span>${esc(x.s.name)}<br><small class="mut">${T(x.w)}</small></span></button>`).join('')}</div><div class="row end"><button class="btn" data-a="close">${T('Close')}</button></div>`);give.after=after||null}
function take(){modal(`<h2>🔁 ${T('Take the counter back?')}</h2>${cashBox()}<div class="row end"><button class="btn" data-a="close">${T('Not yet')}</button><button class="btn pri" data-duty="mine">${T('Take it back')}</button></div>`)}
async function hand(to,b){const c=$('#dutycash'),v=c&&c.value.trim(),cash=v?num(v):null,exp=Math.round(num(X.drawerOf(today()).expected)*100)/100;if(b)b.disabled=true;
  let r;try{
    if(Store.mode==='supabase'){const {data,error}=await Store.sb.rpc('counter_hand',{p_to:to,p_cash:cash,p_expected:exp});if(error)throw error;r=data}
    else{await X.put('live','duty',{to,by:me().id,from:X.counterPerson(),ts:nowISO(),day:today()});r={ok:true}}
  }catch(e){console.warn('counter_hand',e);r={ok:false,error:navigator.onLine===false||/fetch|network/i.test(e.message||'')?'net':'other'}}
  if(!r.ok){if(b)b.disabled=false;return toast(r.error==='net'?'No internet. The counter was not handed over.':SAY[r.error]||'The counter was not handed over. Try again.')}
  const go=to!==me().id&&give.after;give.after=null;closeModal();toast(to===me().id?'🔁 '+T('The counter is yours now'):`🔁 ${sname(to)} has the counter now`);if(go)setTimeout(go,300)}

/* ---------- what each person is told ---------- */
const quiet=()=>$('#modal').classList.contains('on')||X.editing();
let had=null;
function tell(){try{const m=me();if(!on()||!m||X.inCCF()){had=null;return}const d=X.dutyNow(),cp=X.counterPerson();
  if(had===m.id&&cp&&cp!==m.id&&!(d&&d.by===m.id))toast(`🔁 ${sname(cp)} has the counter now`);had=cp;
  if(!d||quiet())return;
  if(d.to===m.id&&d.by!==m.id&&get('gloDuty')!==d.ts){put('gloDuty',d.ts);X.beepOnce();
    modal(`<h2 data-tab="counter">🧾 ${T('The counter is yours now')}</h2><p><b>${esc(sname(d.by))}</b> · ${fmtT(d.ts)}</p><p>${T('You make the bills, take the payments and get the customer alerts until it is taken back.')}</p><div class="row end"><button class="btn" data-a="close">OK</button><button class="btn pri" data-duty="open">${T('Open the counter')}</button></div>`);return}
  if(d.by===m.id&&d.to!==m.id&&m.role!=='owner'){const e=X.attState(m.id).ev.slice(-1)[0];
    if(e&&['in','back','brkback'].includes(e.type)&&e.ts>d.ts&&get('gloDutyBack')!==e.ts){put('gloDutyBack',e.ts);take()}}}catch(e){console.warn('duty',e)}}

/* ---------- customer alerts for whoever has the counter ---------- */
function alerts(){const now=Date.now(),L=[],who=o=>o.name||o.phone||'';
  for(const o of X.openOrders()){const u=X.urgency(o),w=o.web,add=(k,t,x)=>L.push({k:k+o.id+(x||''),t,o});
    if(w&&o.status==='new'&&now-Date.parse(o.ts)<2*864e5)add('w',w.kind==='booking'?'📅 New booking':'🌐 New online order');
    if(o.app&&o.app.recvTs&&o.app.result!=='success'&&now-Date.parse(o.app.recvTs)<864e5)add('f','📝 Form received',o.app.recvTs);
    if(u==='late')add('l','⏰ Late',o.due);else if(u==='soon')add('s','⏳ Due soon',o.due);
    (o.pays||[]).forEach((p,i)=>{if(p.pending)add('p','💵 Payment waiting for your OK','|'+i+p.ts)});
    if(o.status==='ready'&&o.readyTs&&now-Date.parse(o.readyTs)<864e5)add('r','✓ Ready to collect',o.readyTs)}
  return L.map(x=>({...x,text:`${x.o.no}${who(x.o)?' · '+who(x.o):''}`}))}
const seenKey=()=>'gloCtr|'+me().id+'|'+today(),seen=()=>new Set((get(seenKey())||'').split(',').filter(Boolean));
const see=L=>put(seenKey(),[...new Set([...seen(),...L])].slice(-600).join(','));
const lab=t=>t.replace(/^(\S+ )(.*)$/,(m,i,w)=>i+T(w));
let showing='',beeped='';
function draw(){let el=$('#ctralert');const m=me();
  if(!on()||!m||m.role==='owner'||X.inCCF()||X.counterPerson()!==m.id){if(el)el.remove();showing='';return}
  const s=seen(),L=alerts().filter(x=>!s.has(x.k));if(!L.length){if(el)el.remove();showing='';return}
  const key=L.map(x=>x.k).join();if(key===showing&&el)return;showing=key;
  if(!el){el=document.createElement('div');el.id='ctralert';el.setAttribute('role','status');el.style.cssText='position:fixed;left:18px;bottom:18px;z-index:230;width:min(360px,calc(100vw - 36px));background:var(--bg,#fff);border:2px solid var(--gold,#b8892d);border-radius:14px;box-shadow:0 8px 30px rgb(0 0 0/.25);padding:12px 14px';document.body.appendChild(el);const n=el;new ResizeObserver(()=>document.documentElement.style.setProperty('--al',n.offsetHeight+'px')).observe(n)}   // --al: chat.css keeps this much free on the Chat tab
  const by={};for(const x of L)(by[x.t]=by[x.t]||[]).push(x);
  /* few: one line each; many, for example right after a hand over: one line for each kind */
  const rows=L.length<=4?L.map(x=>`<button class="lnk" style="display:block;text-align:left;padding:6px 0" data-duty="order" data-id="${esc(x.o.id)}" data-k="${esc(x.k)}"><b>${esc(lab(x.t))}</b> ${esc(x.text)}</button>`)
    :Object.entries(by).map(([t,A])=>`<div style="padding:4px 0"><b>${esc(lab(t))}: ${A.length}</b> <span class="sm mut">${esc(A.slice(0,4).map(x=>x.o.no).join(', '))}${A.length>4?' …':''}</span></div>`);
  el.innerHTML=`<div class="row"><b>🔔 ${T('For the counter')}</b><span class="sp"></span><button class="btn sm pri" data-duty="seen">OK</button></div>${rows.join('')}`;
  el.dataset.text=(L.length<=4?L.slice(-1)[0].t+' '+L.slice(-1)[0].text:Object.entries(by).map(([t,A])=>`${t}: ${A.length}`).join(' · ')).slice(0,160);
  const last=L.map(x=>x.k).filter(k=>!beeped.includes(k));beeped=key;if(last.length)X.beepOnce()}

/* ---------- the log ---------- */
const WHY={handed:l=>'Handed over by '+sname(l.by),taken:()=>'Took it',clock:()=>'By itself (clock-in, lunch, break or going home)',owner:()=>'Owner took over or gave back'};
async function history(day){day=day||today();modal(`<h2>🔁 ${T('Who had the counter')}</h2><label>Day<input type="date" id="dutyday" value="${day}" max="${today()}"></label><div id="dutylog"><p class="mut">…</p></div><div class="row end"><button class="btn" data-a="close">${T('Close')}</button></div>`);
  $('#dutyday').onchange=e=>e.target.value&&history(e.target.value);let L=[];
  try{if(Store.mode==='supabase'){const {data,error}=await Store.sb.rpc('counter_history',{p_day:day});if(error)throw error;L=data||[]}}catch(e){console.warn('counter_history',e);const b=$('#dutylog');if(b)b.innerHTML='<p>The log could not be read. Check the internet and try again.</p>';return}
  const b=$('#dutylog');if(!b)return;
  b.innerHTML=L.length?`<table class="stack"><thead><tr><th>From</th><th>Who</th><th>How</th><th class="r">Cash counted</th></tr></thead><tbody>${L.map(l=>`<tr><td class="nw">${fmtT(l.ts)}</td><td><b>${esc(l.holder?sname(l.holder):'Nobody')}</b></td><td>${esc((WHY[l.why]||(()=>l.why))(l))}</td><td class="r">${['handed','taken'].includes(l.why)?(l.cash==null?'<span class="mut">not counted</span>':rs(l.cash)+(l.expected!=null&&num(l.cash)!==num(l.expected)?`<div class="sm" style="color:var(--red)">${rs(num(l.cash)-num(l.expected))} against ${rs(l.expected)}</div>`:'')):''}</td></tr>`).join('')}</tbody></table>`:'<p class="mut">Nothing on this day.</p>'}
const setting=()=>`<h3>🔁 Hand Over Counter</h3><label class="ck"><input type="checkbox" data-dutyon ${on()?'checked':''} ${X.isOwner()?'':'disabled'}> The counter person can hand the counter to anyone who is here (billing, payments and customer alerts go with it)</label><button class="btn sm" data-duty="log">${T('Who had the counter')}</button>`;

document.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches('[data-dutyon]')&&X.isOwner()){X.saveSet({handOver:e.target.checked});toast('Saved')}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-duty]');if(!b)return;e.preventDefault();const a=b.dataset.duty,id=b.dataset.id;
  if(a==='give')give();else if(a==='take')take();else if(a==='to')hand(id,b);else if(a==='mine')hand(me().id,b);else if(a==='log')history();
  else if(a==='open'){closeModal();X.openCounter()}
  else if(a==='seen'){see(alerts().map(x=>x.k));draw()}
  else if(a==='order'){see([b.dataset.k]);draw();X.orderModal(id)}
  else if(a==='goon'){const f=goOn;goOn=null;closeModal();if(f)setTimeout(f,50)}});
/* lunch, break or going home while holding the counter: ask first, once */
let goOn=null,asked=null;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a="clock"]');if(!b||!['lunch','brk','out'].includes(b.dataset.v))return;const m=me();
  if(!on()||!m||m.role==='owner'||b.dataset.id&&b.dataset.id!==m.id||X.counterPerson()!==m.id||asked===b||!people().some(s=>X.working(s.id)))return;
  e.preventDefault();e.stopImmediatePropagation();const {id,v}=b.dataset;goOn=()=>{asked=null;X.clock(id||m.id,v)};
  modal(`<h2>🔁 ${T('You have the counter. Hand it over first?')}</h2><div class="row end"><button class="btn" data-duty="goon">${T('No, go on')}</button><button class="btn pri" id="dutyfirst">${T('Hand over counter')}</button></div>`);$('#dutyfirst').onclick=()=>give(goOn)},true);
setInterval(()=>{tell();try{draw()}catch(e){console.warn('counter alerts',e)}},4000);
return{btn,setting,history,give,take,on,alerts}})();
