/* "My jobs": what one GLO DIGITAL person has to do, late and due today first. A page for the GLO Photo app only (embed.js, tab 'mine');
   in a normal browser it does not exist. Reads the same orders as the Jobs page and uses the same buttons (Accept, Start, Ready …), so nothing is stored twice.
   Loaded after app.js, before photo-up.js. */
window.MINE=(()=>{
const X=window.GLOAPP,{S,esc}=X;
const L=(en,ta)=>X.lang()==='ta'?ta:en;
const open={later:false,ready:false};   // the folded parts, as the person left them
/* the owner and the accountant are never given a job, and Candid Cine Frame people don't use the Photo app */
const may=()=>{const m=X.me();return!!window.EMBED&&!!m&&m.co!=='ccf'&&!['owner','accountant','ccf'].includes(m.role)};
const own=o=>o.assignee===X.me().id,isMine=o=>own(o)||(o.helpers||[]).includes(X.me().id);
/* which part of the page an open job belongs to */
function part(o){if(o.status==='ready')return'ready';if(o.status==='selection')return'wait';if(X.urgency(o)==='late')return'late';
  if(!o.due||X.dkey(o.due)<=X.todayK())return'today';return['approval','supplier'].includes(o.status)?'wait':'later'}
function groups(){const G={late:[],today:[],wait:[],later:[],ready:[]};for(const o of X.openOrders().filter(isMine))G[part(o)].push(o);
  for(const k in G)G[k].sort((a,b)=>String(a.due||'').localeCompare(String(b.due||'')));return G}
/* for the number on the tab of the Photo app: late and for today */
const due=()=>{if(!may())return 0;const G=groups();return G.late.length+G.today.length};

const when=(o,p)=>p==='ready'?L('Ready since ','தயாரானது ')+X.fmtDT(o.readyTs):o.status==='selection'?L('The customer is still choosing','வாடிக்கையாளர் இன்னும் தேர்வு செய்யவில்லை'):!o.due?L('No time set','நேரம் குறிக்கப்படவில்லை'):
  p==='late'?L('Late, was due ','தாமதம், முடிக்க வேண்டிய நேரம் ')+X.fmtDT(o.due):L('Due ','முடிக்க வேண்டிய நேரம் ')+X.fmtDT(o.due);
const ST={new:['New','புதியது'],progress:['In progress','நடக்கிறது'],approval:['Waiting approval','ஒப்புதலுக்காக காத்திருக்கிறது'],selection:['Waiting selection','தேர்வுக்காக காத்திருக்கிறது'],supplier:['At supplier','சப்ளையரிடம்'],ready:['Ready','தயார்']};
/* the photos of this order that are already in Google Drive */
function photos(o){const u=(o.ups||{}).finished;if(!u||!u.n)return'';const ok=u.st==='ok';return`<div class="sm">${L(u.n+' photos uploaded',u.n+' படங்கள் upload ஆனது')} · <b>${ok?L('confirmed','உறுதி செய்யப்பட்டது'):L('look at them and confirm','பார்த்து உறுதி செய்யவும்')}</b></div>`}
function card(o,p){
  const n=X.jobActs(o)[0],up=window.PHUP&&PHUP.may(o)&&!o.ccf,by=own(o)?'':X.sname(o.assignee),wait=X.extOpen(o),id=esc(o.id);
  return`<article class="job mj s-${o.status} ${X.urgency(o)}"><button class="mjo" data-a="order" data-id="${id}"><span class="top"><b>${esc(o.no)}</b><span class="pill p-${o.status}">${L(...ST[o.status])}</span></span>
  <span class="due">${esc(when(o,p))}</span><span>${(o.lines||[]).map(l=>esc(l.name)+(l.qty>1?' ×'+l.qty:'')).join(', ')}</span><span class="sm mut">${o.walkin?L('Walk-in','நேரில் வந்தவர்'):esc(o.name||o.phone||'')}</span></button>
  ${by?`<div class="sm"><b>${L('You help ','நீங்கள் உதவுவது: ')}${esc(by)}</b></div>`:''}${o.details?`<div class="sm"><b>${L('Note','குறிப்பு')}:</b> ${esc(o.details)}</div>`:''}${wait.length&&p!=='ready'?`<div class="sm">${L('Not here yet','இன்னும் வரவில்லை')}: ${wait.map(x=>esc(x.what)).join(', ')}</div>`:''}${photos(o)}
  <div class="row mjb">${n?`<button class="btn sm pri" data-a="${n[0]==='oacc'?'oacc':'st'}" data-id="${id}" data-s="${n[0]}">${esc(n[1])}</button>`:''}<button class="btn sm" data-mj="chat" data-id="${id}" aria-label="Chat ${esc(o.no)}">${L('Chat','அரட்டை')}</button>${up?`<button class="btn sm" data-ph="start" data-id="${id}" data-k="">${L('Upload photos','படங்களை upload செய்')}</button>`:''}</div></article>`}
const list=(l,p)=>`<div class="jobs">${l.map(o=>card(o,p)).join('')}</div>`;
const sec=(t,l,p)=>l.length?`<h2 class="mjh">${t} <span class="mut">${l.length}</span></h2>${list(l,p)}`:'';
const fold=(t,l,p)=>l.length?`<details class="mjd" data-mjd="${p}"${open[p]?' open':''}><summary>${t} <span class="mut">${l.length}</span></summary>${list(l,p)}</details>`:'';
function view(){if(!may())return'';const G=groups(),n=G.late.length+G.today.length+G.wait.length+G.later.length;
  const done=S.orders.filter(o=>o.readyTs&&o.status!=='cancelled'&&X.dkey(o.readyTs)===X.todayK()&&isMine(o)).length;
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">${L('My jobs','என் வேலைகள்')}</h1><span class="sp"></span>${done?`<span class="mut">${L('Finished today','இன்று முடித்தது')}: ${done}</span>`:''}<button class="btn sm" data-mj="all">${L('All jobs','எல்லா வேலைகளும்')}</button></div>
  ${sec(L('Late','தாமதம்'),G.late,'late')}${sec(L('For today','இன்றைக்கு'),G.today,'today')}
  ${n?(G.late.length+G.today.length?'':`<p class="mut">${L('Nothing more for today.','இன்றைக்கு வேறு வேலை இல்லை.')}</p>`):`<div class="empty">${L('No jobs for you right now. A new one shows here by itself.','இப்போது உங்களுக்கு வேலை இல்லை. புதியது வந்தால் இங்கே தானாகத் தெரியும்.')}</div>`}
  ${(t=>t?`<div class="mjd">${t}</div>`:'')(X.myTaskBlock())}
  ${sec(L('Waiting for somebody','மற்றவருக்காக காத்திருக்கிறது'),G.wait,'wait')}
  ${fold(L('Later','பிறகு'),G.later,'later')}${fold(L('Ready, waiting for the customer','தயார், வாடிக்கையாளர் வர வேண்டும்'),G.ready,'ready')}`}
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.mjd;if(k)open[k]=e.target.open},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-mj]');if(!b)return;
  if(b.dataset.mj==='all')return X.goTab('jobs');
  /* orders have no chat of their own: the GLO DIGITAL team chat opens with the order number already typed */
  const o=S.orders.find(x=>x.id===b.dataset.id);if(o&&window.CCF)CCF.writeTo('all~gd',o.no+': ')});
const css=document.createElement('style');css.textContent=`.mjo{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:6px;border-radius:8px;overflow-wrap:anywhere}.mjo:focus-visible{outline:2px solid var(--ink);outline-offset:3px}.mjo:hover .top b{text-decoration:underline}
.mjb{margin-top:auto}.mjb .btn{min-height:44px}.mjh{font-size:18px;margin:18px 0 8px}.mjd{margin-top:18px}.mjd summary{cursor:pointer;font-weight:700;font-size:18px;min-height:44px;display:flex;align-items:center;gap:6px}.mjd summary::before{content:"▸"}.mjd[open] summary::before{content:"▾"}`;document.head.appendChild(css);
return{may,view,due,groups}})();
