/* Price page visits (owner, 29 Dec 2026): how many people opened www.candidcineframe.com/plan/, how long they stayed, and one link per new
   customer, so the owner sees if that customer opened it. Candid Cine Frame, Quotations. Owner only: the server refuses everybody else.
   Server: setup-plan-visits.sql. The page itself: repo ccf-client-portal, site/plan/index.html. Nothing is sent from here: WhatsApp opens
   with the words and the owner presses send. */
window.PVIS=(()=>{
'use strict';
let G=null,D=null,err='',busy=false,last=0,all=false,open=null;
const PAGE='https://www.candidcineframe.com/plan/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const can=()=>{const m=G&&!window.EMBED&&G.me();return!!m&&m.role==='owner'};
const url=c=>PAGE+'?k='+c,msg=c=>`Hello, thank you for your interest in Candid Cine Frame.\n\nHere are our packages and prices. You can also check your wedding date and see your own quotation on this page:\n${url(c)}`;
const time=s=>s<60?Math.max(1,Math.round(s))+' sec':s<3570?Math.round(s/60)+' min':Math.floor(Math.round(s/60)/60)+' h '+Math.round(s/60)%60+' min';
const sum=L=>L.reduce((a,v)=>a+v.s,0),times=n=>n===1?'once':n===2?'twice':n+' times',nice=t=>G.fmtDT(t);
async function call(act,arg,more){const a={act,arg:arg??null,more:more??null};if(window.CCF_DEMO)return window.CCF_DEMO('ccf_plan_desk',a);
  const sb=G.Store.sb;if(!sb)throw new Error('no connection');const{data,error}=await sb.rpc('ccf_plan_desk',a);if(error)throw error;return data}
async function load(){if(busy||!can())return;busy=true;last=Date.now();const who=G.me().id;
  try{const d=await call('list');if(!can()||G.me().id!==who)return;const was=JSON.stringify(D)+err;if(d&&d.links){D=d;err=''}else err='pin';if(was!==JSON.stringify(D)+err){G.schedule();if(open)show()}}
  catch(e){if(!err){err=/PGRST202|could not find/i.test((e&&e.code||'')+(e&&e.message||''))?'none':'net';G.schedule()}}finally{busy=false}}
async function act(a,arg,more){try{const d=await call(a,arg,more);if(!d||d.error)throw new Error(d&&d.error==='name needed'?'Type a name first':d&&d.error==='owner only'?'Sign in with the owner’s PIN first':'Not saved');D=d;err='';last=Date.now();G.schedule();return d}
  catch(e){console.warn('ccf_plan_desk',e);const m=String(e&&e.message||'');G.toast(/^(Type|Sign|Not)/.test(m)?m:/fetch|network|load failed|no connection/i.test(m)?'Not saved. Check the internet and try again':'Not saved. The server answered: '+(m||'no reason given').slice(0,140));return null}}
const of=c=>D.visits.filter(v=>v.k===c),days=n=>{const t=Date.now()-n*864e5;return D.visits.filter(v=>Date.parse(v.at)>t)};
const link=c=>D.links.find(l=>l.code===c);
function state(l){const V=of(l.code);return V.length?`Opened ${times(V.length)} · ${time(sum(V))} in all · last ${nice(V[0].at)}`:l.gone?'Removed, never opened':'Not opened yet'}
function row(l){const n=of(l.code).length;return`<div class="vrow pvr"><button class="pvn" data-pv="visits" data-k="${l.code}"><b data-typed>${esc(l.name)}</b><span class="sm mut">${state(l)}</span></button>${l.gone?`<button class="btn sm" data-pv="back" data-k="${l.code}">Put back</button>`:`<button class="btn sm${n?'':' pri'}" data-pv="wa" data-k="${l.code}">WhatsApp</button><button class="btn sm" data-pv="copy" data-k="${l.code}">Copy link</button><button class="lnk" data-pv="edit" data-k="${l.code}">Change</button>`}</div>`}
const tile=(k,l,n)=>`<button class="tile pvt" data-pv="list" data-k="${k}"><span>${l}</span><b>${n}</b></button>`;
function card(){if(!can())return'';if(Date.now()-last>55000)setTimeout(load);
  const top=b=>`<div class="card pvis" style="margin-bottom:16px"><div class="row"><h2 style="margin:0">Price page visits</h2><span class="sp"></span>${b}</div>`;
  if(err==='none')return'';
  if(!D)return top('')+`<p class="sm mut" style="margin:8px 0 0">${err==='pin'?'Sign in with the owner’s PIN to see this.':err?'No connection. This shows when the internet is back.':'Loading…'}</p></div>`;
  const L=D.links.filter(l=>!l.gone),gone=D.links.filter(l=>l.gone),W=days(7),M=days(30),f=L=>L.filter(v=>v.first).length;
  if(!D.on)return top('<button class="btn pri" data-pv="on">Turn on</button>')+`<p class="sm mut" style="margin:8px 0 0">Counting is off. When it is on, you see here how many people opened candidcineframe.com/plan/ and how long they stayed, and you can make a separate link for each new customer. The page then carries a small note that visits are counted.${D.since?' What was counted before is kept.':''}</p></div>`;
  return top('<button class="btn pri" data-pv="new">+ New customer link</button>')+`
  <div class="tiles pvts">${tile('7','Visits, last 7 days',W.length)}${tile('30','Visits, last 30 days',M.length)}${tile('f','New visitors, last 30 days',f(M))}${tile('t','Average time, last 30 days',M.length?time(sum(M)/M.length):'–')}</div>
  <h3 style="margin:0 0 4px">Customers</h3>
  ${L.length?(all?L:L.slice(0,6)).map(row).join(''):'<p class="sm mut" style="margin:4px 0">No links yet. Make one for the next customer who asks.</p>'}${all&&gone.length?`<h3 style="margin:14px 0 4px">Removed links</h3>${gone.map(row).join('')}`:''}
  <div class="row" style="margin-top:8px">${L.length>6||gone.length?`<button class="lnk" data-pv="all">${all?'Show fewer':L.length>6?'Show all '+L.length:'Show removed links'}</button>`:''}<span class="sp"></span><a class="lnk" href="${PAGE}?check=1" target="_blank" rel="noopener">Open the page without counting</a><button class="lnk" data-pv="off">Turn off</button></div>${err?'<p class="sm mut">No connection. These are the last numbers.</p>':''}</div>`}
/* the visits behind a number or a customer */
function show(){const k=open,l=link(k);if(!l&&k.length>2)return;const V=l?of(k):k==='7'?days(7):k==='f'?days(30).filter(v=>v.first):days(30);
  const h=l?`<span data-typed>${esc(l.name)}</span>`:k==='7'?'Visits, last 7 days':k==='f'?'New visitors, last 30 days':'Visits, last 30 days';
  G.modal(`<div class="pvm"><h2>${h}</h2><p class="sm mut">${V.length?`${V.length} visit${V.length>1?'s':''} · ${time(sum(V))} in all`:l&&!l.gone?'Not opened yet. A visit shows here after 5 seconds on the page.':'No visits.'}${l?` · link made ${nice(l.made)}`:''}</p>
  <div class="mll">${V.slice(0,200).map(v=>{const c=!l&&v.k&&link(v.k);return`<div class="vrow"><span>${nice(v.at)}</span>${c?`<button class="lnk" data-pv="visits" data-k="${v.k}" data-typed>${esc(c.name)}</button>`:!l&&v.first?'<span class="sm mut">first visit</span>':''}<span class="sp"></span><b>${time(v.s)}</b></div>`}).join('')}</div>${V.length>200?'<p class="sm mut">The newest 200 are shown.</p>':''}
  ${l?'<p class="sm mut">This is the link, not the person: if they pass it on to family, those visits count here too. If you open it yourself, that counts as well.</p>':''}</div>`)}
function nameBox(l){G.modal(`<h2>${l?'Change this link':'New customer link'}</h2><label>Customer’s name<input id="pvname" maxlength="80" value="${l?esc(l.name):''}" placeholder="e.g. Nila, wedding in June" autocomplete="off"></label><p class="sm mut">Only you see this name. It is not on the page or in the link.</p>
  <div class="row end" style="gap:8px">${l?`<button class="btn" data-pv="remove" data-k="${l.code}">Remove link</button>`:''}<button class="btn pri" data-pv="${l?'save':'make'}"${l?` data-k="${l.code}"`:''}>${l?'Save':'Make the link'}</button></div>`);setTimeout(()=>{const i=document.querySelector('#pvname');if(i)i.focus()},60)}
function made(c){open=null;G.modal(`<h2>The link is ready</h2><p>For <b data-typed>${esc(link(c).name)}</b></p><p class="card" style="white-space:pre-line;overflow-wrap:anywhere">${esc(msg(c))}</p><p class="sm mut">WhatsApp opens with these words. You choose the customer and press send.</p><div class="row end" style="gap:8px"><button class="btn" data-pv="copy" data-k="${c}">Copy link only</button><button class="btn pri" data-pv="wa" data-k="${c}">Open WhatsApp</button></div>`)}
/* the customer's one link, made from their quotation: the same link later becomes their request and their wedding page */
const quoteBtn=q=>can()?`<button class="lnk" data-ca="qlink" data-id="${esc(q.id)}">${q.link?'Their link':'Make their link'}</button>`:'';
async function forQuote(q,save){if(!can())return;if(!D)await load();if(!D)return G.toast('No connection. Please try again');if(q.link&&link(q.link))return made(q.link);
  const d=await act('make',[q.client||'Customer',q.no].filter(Boolean).join(' · '));if(d){save(d.new);made(d.new)}}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pv]');
  if(!b){if(e.target.closest&&e.target.closest('[data-a="close"]')||e.target.id==='modal')open=null;return}
  if(!can())return;e.preventDefault();const a=b.dataset.pv,k=b.dataset.k,v=(document.querySelector('#pvname')||{}).value;
  if(a==='list'||a==='visits'){open=k;return show()}
  if(a==='all'){all=!all;return G.schedule()}
  if(a==='new')return nameBox();if(a==='edit')return nameBox(link(k));
  if(a==='wa')return void window.open('https://wa.me/?text='+encodeURIComponent(msg(k)),'_blank','noopener');
  if(a==='copy'){try{await navigator.clipboard.writeText(url(k));G.toast('Link copied')}catch(x){G.modal(`<h2>Copy this link</h2><input readonly value="${esc(url(k))}" aria-label="Link">`)}return}
  b.disabled=true;
  if(a==='make'){const d=await act('make',v);if(d)return made(d.new)}
  if(a==='save'&&await act('name',k,v))G.closeModal();
  if(a==='remove'&&await act('remove',k)){G.closeModal();G.toast('Removed. The page still opens for them, but it is no longer counted for this customer')}
  if(a==='back')await act('back',k);
  if(a==='on'&&await act('on'))G.toast('Counting is on');
  if(a==='off'&&await act('off'))G.toast('Counting is off');
  b.disabled=false});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pvname'){const b=document.querySelector('[data-pv="make"],[data-pv="save"]');if(b)b.click()}if(e.key==='Escape')open=null});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('.pvis'))load()});
function start(api){if(G)return;G=api;setInterval(()=>{if(!document.hidden&&document.querySelector('.pvis'))load()},60000)}
/* nobody signed in: names and numbers go at once */
function away(){D=null;err='';last=0;all=false;open=null}
return{start,card,away,load,quoteBtn,forQuote};
})();
