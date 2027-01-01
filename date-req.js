/* Candid Cine Frame: wedding-date requests from the client link (owner request 24 Dec 2026).
   A couple asks for a date on candidcineframe.com/plan/. The owner answers here: Dashboard → Needs you.
   Day with no job: Free / Not free. With no answer after 1 hour the couple is told the date "looks free", and it stays here for a real answer.
   Each request also rings on the owner's phone and can be answered there: staff/dates.js, setup-date-alert.sql.
   No booking is automatic: when a couple chooses a package it comes here, and only the owner's "Confirm booking" makes the job.
   The couple then sees how to pay the advance, and "reserved" once a payment on the job is received (a slip has to be confirmed on the job first).
   Day with a job: never booked online (owner's rule). The couple sees "we would like to talk to you"; the owner sees the job and their
   number, and can say Not free or, after talking to them, open booking for that one couple. Gold and Platinum stay closed on that day.
   The server (sql/setup-date-check.sql and setup-date-lock.sql in ccf-client-portal) enforces all of this and gives only the owner a list. */
window.DATEREQ=(()=>{
const X=()=>window.GLOAPP;
const esc=s=>X().esc(s);
let L=[],known=null,busy=false;
const day=d=>new Date(d+'T00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const at=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'numeric',minute:'2-digit',hour12:true});
const names=r=>[r.bride,r.groom].filter(Boolean).join(' & ')||r.phone;
const key=r=>r.id+(r.status==='requested'?'+':'');
async function load(){
  const St=X()&&X().Store;if(busy||!St||St.mode!=='supabase'||!St.sb||!St.session)return;busy=true;
  try{const {data,error}=await St.sb.rpc('ccf_date_list');if(error)throw error;
    const N=data||[],same=JSON.stringify(N)===JSON.stringify(L);
    if(known&&'Notification' in window&&Notification.permission==='granted')for(const r of N)if(r.status!=='free'&&!known.has(key(r)))try{new Notification(r.status==='requested'?'Booking to confirm':r.jobs.length?'Couple to talk to':'Wedding date to confirm',{body:names(r)+' · '+day(r.date)+(r.jobs.length?' · this day already has a job':'')})}catch(e){}
    known=new Set(N.map(key));L=N;if(!same)X().schedule()}
  catch(e){console.warn('ccf_date_list',e)}
  busy=false}
const SAID={free:'Sent ✓ The couple sees it on their link',taken:'Sent ✓ The couple sees it on their link',talk:'OK ✓ Booking is closed. The couple sees that you will talk to them',open:'Booking is open for this couple ✓',confirm:'Confirmed ✓ The job is made. The couple now sees how to pay the advance'};
const NO={booked:'Not changed: this couple is already confirmed','no request':'Not changed: they have not chosen a package yet','price missing':'Not changed: a price is missing. Open Confirm booking again','only wedding':'Not changed: Gold and Platinum are closed on a day with a job','day has a job':'Not changed: this day now has a job. Talk to the couple first','day has no job':'Not changed: this day has no job now. You can answer Free'};
async function answer(id,a,prices){
  try{const {data,error}=await X().Store.sb.rpc('ccf_date_answer',{p_id:id,p_answer:a,...(prices?{p_prices:prices}:{})});if(error)throw error;
    X().toast(data&&data.ok?SAID[a]:NO[data&&data.error]||'Not changed'+(data&&data.error?': '+data.error:''))}
  catch(e){X().toast('Not saved: '+(e&&e.message||e))}
  load()}
const only=j=>/gold|platinum/i.test(j.pkg||'');
const jobs=r=>r.jobs.map(j=>['#'+j.no,j.client,j.pkg].filter(Boolean).join(' ')).join(', ');
const wa=r=>{let n=String(r.phone).replace(/\D/g,'').replace(/^00/,'');if(/^0\d{9}$/.test(n))n='94'+n.slice(1);
  return`<a class="btn sm" href="https://wa.me/${n}" target="_blank" rel="noopener">WhatsApp</a>`};
/* the deliberate step: open booking on a day that already has a job */
function openAsk(id){const r=L.find(x=>x.id===id);if(!r)return;const p=r.jobs.some(only);
  X().modal(`<h3>Open booking for ${esc(names(r))}?</h3><p><b>${esc(day(r.date))}</b> already has a job: ${esc(jobs(r))}.</p>
  ${p?'<p style="color:var(--red,#b3261e)"><b>That couple has Gold or Platinum, which promises them the only wedding that day.</b></p>':''}
  <p>Do this only after you have talked to them. Only this couple can then book. Gold and Platinum stay closed to them on this day.</p>
  <div class="row end" style="gap:8px"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-dr="open" data-id="${esc(id)}">Yes, open booking</button></div>`)}
/* the owner's personal yes: makes the job and asks the couple for the advance */
const rs=n=>'Rs '+Number(n||0).toLocaleString('en-US');
const want=r=>[r.want.pkg,...(r.want.extras||[]).map(x=>x.desc+(x.qty>1?' × '+x.qty:''))].join(', ')+' · '+rs(r.want.total)+((r.want.ask||[]).length?' + price to give: '+r.want.ask.join(', '):'');
function yesAsk(id){const r=L.find(x=>x.id===id);if(!r||!r.want)return;
  X().modal(`<h3>Confirm booking for ${esc(names(r))}?</h3><p><b>${esc(day(r.date))}</b><br>${esc(want(r))}<br>${esc([r.phone,r.venue].filter(Boolean).join(' · '))}</p>
  ${r.want.note?`<p style="white-space:pre-line">Their note: ${esc(r.want.note)}</p>`:''}
  ${(r.want.ask||[]).map(x=>`<label>Your price for ${esc(x)} (Rs.)<input data-drp="${esc(x)}" inputmode="numeric" placeholder="Type a price"></label><label class="row sm" style="gap:8px;margin:4px 0 12px"><input type="checkbox" data-drn="${esc(x)}" style="width:auto"> Not included</label>`).join('')}
  ${(r.want.ask||[]).length?'<p>The couple sees this total before they pay, so talk to them about these prices first. If they gave another date, add it to the job after this, so that day is kept too.</p>':''}
  ${r.jobs.length?`<p style="color:var(--red,#b3261e)"><b>This day already has a job: ${esc(jobs(r))}.</b></p>`:''}
  <p>This makes the job and holds the day. The couple then sees how to pay the advance on their link. When you accept the advance, the same link opens their wedding page.</p>
  <div class="row end" style="gap:8px"><button class="btn" data-a="close">Cancel</button><button class="btn pri" data-dr="confirm" data-id="${esc(id)}">Yes, confirm booking</button></div>`)}
const b=(t,r,a,c)=>`<button class="btn sm ${c}" data-dr="${a}" data-id="${esc(r.id)}">${t}</button>`;
/* up = this customer waits for the owner's answer: the item comes to the top of Home (dash.js, ccf.js) */
function needs(){return L.map(r=>{const it=need1(r);if(!(r.opened&&r.status==='free'))it.up='date'+key(r);return it})}
function need1(r){const w=r.status==='waiting',busy=r.jobs.length>0,who=[r.phone,r.venue].filter(Boolean).join(' · '),d=day(r.date),n=names(r);
  if(r.status==='requested'){const no=busy&&r.want.only;return{icon:'💍',title:`${d}: ${n} would like to book`,detail:[want(r),busy?'This day already has a job: '+jobs(r):'Nothing else that day',who,r.want.note?'Note: '+r.want.note:'',no?'Gold and Platinum are closed on a day with a job':''].filter(Boolean).join(' · '),
    btn:wa(r)+' '+b('Not free',r,'taken','')+' '+(no?'':b('Confirm booking…',r,'yesask','pri'))}}
  if(r.opened&&r.status==='free')return{icon:'🔓',title:`${d}: booking is open for ${n}`,detail:[busy?'Also that day: '+jobs(r):'',who,'no package chosen yet'].filter(Boolean).join(' · '),btn:b('Close booking',r,'talk','')};
  if(busy)return{icon:'📞',title:`${d}: talk to ${n}`,detail:['This day already has a job: '+jobs(r),who,w?'they are told you will contact them at '+at(r.replyBy):'they are told you will contact them'].join(' · '),
    btn:wa(r)+' '+b('Not free',r,'taken','')+' '+b('Open booking…',r,'openask','')};
  if(w||r.status==='talk')return{icon:'📅',title:`${d}: are you free? ${n}`,detail:['Nothing booked that day',who,w?'the app says it looks free at '+at(r.replyBy):'they are waiting for you'].join(' · '),btn:b('Say yes, free',r,'free','pri')+' '+b('Not free',r,'taken','')};
  return{icon:'📅',title:`${d}: the app told ${n} it looks free`,detail:['Nothing booked that day',who].join(' · '),btn:b('Say yes, free',r,'free','pri')+' '+b('Not free',r,'taken','')}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dr]');if(!t||!t.dataset.id)return;const a=t.dataset.dr;if(a==='openask')return openAsk(t.dataset.id);if(a==='yesask')return yesAsk(t.dataset.id);const P={};if(a==='confirm')for(const i of document.querySelectorAll('[data-drp]')){const n=i.dataset.drp,no=[...document.querySelectorAll('[data-drn]')].some(x=>x.dataset.drn===n&&x.checked),v=i.value.replace(/[\s,]|Rs\.?/gi,'');
    if(no?v:!/^\d{1,8}$/.test(v)||!+v){X().toast(no?n+': clear the price, or take off the Not included tick':'Type a price for '+n+', or tick Not included');return}P[n]=no?0:+v}
  t.disabled=true;if(a==='open'||a==='confirm')X().closeModal();answer(t.dataset.id,a,Object.keys(P).length?P:null)});
/* Quotations: every quotation that came through a customer's link, and one press for "not booking" (owner, 30 Dec 2026: "if they're not booking, then we have to
   cancel it and move on"). It closes the quotation, the link and a held day together. Everything is kept and can be brought back. Nobody is messaged. */
let Q=null,qAt=0,showClosed=false;
const ST={waiting:'Asked for the date',free:'Date is free, no package yet',talk:'To talk to',taken:'Told: not free',requested:'Wants to book',confirmed:'Confirmed, advance to come',paid:'Slip sent, check the bank',booked:'Booked',closed:'Not booking'};
async function loadQ(){const St=X()&&X().Store;qAt=Date.now();if(!St||St.mode!=='supabase'||!St.sb||!St.session)return;
  try{const{data,error}=await St.sb.rpc('ccf_link_list');if(error)throw error;const same=JSON.stringify(data)===JSON.stringify(Q);Q=data||[];if(!same)X().schedule()}catch(e){console.warn('ccf_link_list',e)}}
function card(){const m=X()&&X().me&&X().me();if(!m||m.role!=='owner'||window.EMBED)return'';if(Date.now()-qAt>30000)setTimeout(loadQ);if(!Q||!Q.length)return'';
  const O=Q.filter(r=>r.status!=='closed'),Z=Q.filter(r=>r.status==='closed'),row=r=>{const paid=['paid','booked'].includes(r.status);return`<div class="vrow lqr" style="flex-wrap:wrap;gap:6px 10px"><span style="flex:1;min-width:190px"><b data-typed>${esc(names(r))}</b> <span class="pill ${r.status==='booked'?'p-ready':r.status==='closed'?'p-cancelled':''}">${ST[r.status]||esc(r.status)}</span><br><span class="sm mut">${esc([day(r.date),r.pkg,r.total?rs(r.total):'',r.no?'job '+r.no:''].filter(Boolean).join(' · '))}</span></span>
    ${r.status==='closed'?`<button class="btn sm" data-lq="back" data-id="${esc(r.id)}">Bring back</button>`:wa(r)+(paid?'':` <button class="btn sm" data-lq="close" data-id="${esc(r.id)}">Not booking</button>`)}</div>`};
  return`<div class="card linkq" style="margin-bottom:16px"><h2 style="margin:0 0 6px">From the customers’ links</h2>${O.map(row).join('')||'<p class="sm mut" style="margin:4px 0">Nothing open.</p>'}${showClosed&&Z.length?`<h3 style="margin:14px 0 4px">Not booking</h3>${Z.map(row).join('')}`:''}${Z.length?`<div class="row" style="margin-top:6px"><button class="lnk" data-lq="more">${showClosed?'Hide closed ones':'Show '+Z.length+' closed'}</button></div>`:''}</div>`}
async function close(w,on){const N={paid:'Not closed: this couple has paid. Cancel the job itself first',booked:'Not closed: this quotation is already a job',gone:'Not found. Please open the page again'};
  try{const{data,error}=await X().Store.sb.rpc('ccf_link_cancel',{p_req:w.req||null,p_quote:w.quote||null,p_on:on});if(error)throw error;
    X().toast(!data||!data.ok?N[data&&data.error]||'Not changed':on?`Closed ✓ ${w.name||'The quotation'} is not booking`+(data.req?'. Their link is closed and the day is free':''):data.busy?'Brought back, but the day now has another job. Their link says we would like to talk':'Brought back ✓')}
  catch(e){X().toast('Not saved: '+(e&&e.message||e))}load();loadQ()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-lq]');if(!t)return;const a=t.dataset.lq;if(a==='more'){showClosed=!showClosed;return X().schedule()}
  if(a==='close'&&!t.dataset.c){t.dataset.c=1;t.textContent='Tap again: not booking';return}const r=(Q||[]).find(x=>x.id===t.dataset.id);if(!r)return;t.disabled=true;close({req:r.id,name:names(r)},a==='close')});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
(function hook(){if(window.DASH&&DASH.source&&X()){DASH.source('ccf',needs);load();setInterval(()=>{if(!document.hidden||('Notification' in window&&Notification.permission==='granted'))load()},60000)}else setTimeout(hook,500)})();
return{load,needs,card,close};
})();
