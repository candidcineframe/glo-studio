/* Couples' messages inside the management app (Candid Cine Frame only): the Couples tab, the number of unread messages, a pop-up when a couple
   writes, and the couples' messages page (couple-desk.html) opened on top of the app. Only reads couple_desk_list; reading and answering happen in
   couple-desk.html. Nothing here sends anything to a couple or changes the database.
   Who: the owner, accounts and the Candid Cine Frame team on a studio device. GLO DIGITAL staff see nothing of it. */
window.COUPLES=(()=>{
'use strict';
let G=null,list=null,err='',first=true,known={},busy=false,timer=0;
const $=s=>document.querySelector(s),LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const X=()=>window.CCF&&window.CCF.x,jobs=()=>(X()&&X().C.jobs)||[];
function can(){if(!G||window.EMBED)return false;const m=G.me();if(!m||G.restrictedSid())return false;if(m.role==='owner'||m.role==='accountant')return true;return(m.co==='ccf'||m.role==='ccf')&&(X().team()||[]).some(t=>t.id===m.id&&t.role!=='freelancer')}
const unreadRows=()=>(list||[]).filter(c=>+c.unread>0),unread=()=>unreadRows().reduce((a,c)=>a+(+c.unread),0),of=code=>(list||[]).find(c=>c.code===code);
const jobOf=c=>jobs().find(j=>j.couple&&j.couple.code===c.code);
async function call(){if(window.CCF_DEMO)return window.CCF_DEMO('couple_desk_list',{});const sb=G.Store.sb;if(!sb)return[];const{data,error}=await sb.rpc('couple_desk_list');if(error)throw error;return data||[]}
async function check(){
  if(busy)return;if(!can()){list=null;known={};first=true;shut();return}
  busy=true;const who=G.me().id;
  try{const L=await call();if(!can()||G.me().id!==who)return;const was=JSON.stringify(list);list=L;err='';
    const fresh=unreadRows().filter(c=>!first&&known[c.code]!==c.last);known=Object.fromEntries(L.map(c=>[c.code,c.last]));first=false;
    if(fresh.length&&!$('#cpldesk')){if(document.hidden)note(fresh[0]);if(X().beep)X().beep()}
    pop();if(was!==JSON.stringify(L))G.schedule()}
  catch(e){if(!list&&!err){err='x';G.schedule()}}finally{busy=false}}
/* the notice of the phone or computer names the couple only, never the message */
function note(c){try{if('Notification'in window&&Notification.permission==='granted')new Notification('Candid Cine Frame',{body:'New message from '+(c.client||'a couple'),icon:'assets/app/management-app/icon-192.png',tag:'couple-'+c.code})}catch(e){}}
const laterKey=()=>'gloCplLater|'+G.me().id;
function pop(){
  const R=can()?unreadRows():[],el=$('#cplpop'),key=R.map(c=>c.code+c.last).sort().join();
  if(!R.length||$('#cpldesk')||LS.get(laterKey())===key){if(el)el.remove();return}
  if(el&&el.dataset.k===key)return;const n=unread(),d=el||document.createElement('div');d.id='cplpop';d.dataset.k=key;d.setAttribute('role','status');
  d.innerHTML=`<div class="cp-box"><h2>${n} new message${n>1?'s':''} from ${R.length>1?R.length+' couples':'a couple'}</h2><div class="cp-list" data-typed>${R.slice(0,3).map(c=>`<button class="cplrow" data-cpl="open" data-code="${esc(c.code)}"><b>${esc(c.client||'Couple')}${c.no?' · '+esc(c.no):''}</b><span>${esc(c.text||'')}</span></button>`).join('')}</div>${R.length>3?`<p class="sm mut">and ${R.length-3} more</p>`:''}<div class="row end"><button class="btn" data-cpl="later">Later</button><button class="btn pri" data-cpl="open" data-code="${R.length===1?esc(R[0].code):''}">Open</button></div></div>`;
  if(!el)document.body.appendChild(d)}
/* the messages page on top of the app; outside #app, so a redraw of the app never closes it */
function open(code){
  if(!can())return;desk(true);const e=$('#cplpop');if(e)e.remove();
  LS.set('ccf-desk-name',String(G.me().name||'').slice(0,40));/* the person who is signed in answers, not the last one on this computer */
  const d=document.createElement('div');d.id='cpldesk';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Couples’ messages');
  d.innerHTML=`<div class="cplbar"><button class="btn" data-cpl="close">Close</button><b>Couples’ messages</b></div><iframe title="Couples’ messages" src="couple-desk.html${code?'#c='+encodeURIComponent(code):''}"></iframe>`;
  document.body.appendChild(d);document.body.style.overflow='hidden';d.querySelector('button').focus()}
function desk(quiet){const d=$('#cpldesk');if(!d)return;d.remove();document.body.style.overflow='';if(!quiet)check()}
/* nobody is signed in, or somebody who may not read them: everything closes at once (ccf.js away()) */
function shut(){desk(true);const e=$('#cplpop');if(e)e.remove()}
function away(){shut();list=null;known={};first=true;err=''}
const dt=a=>{try{return G.fmtDT(a)}catch(e){return''}};
function view(){
  if(!list)return`<h2 style="margin-top:0">Couples’ messages</h2><p class="mut">${err?'No connection. The messages show here when the internet is back.':'Loading the couples’ messages…'}</p>`;
  const L=list.slice().sort((a,b)=>(+b.unread>0)-(+a.unread>0)||String(b.last||'').localeCompare(String(a.last||''))||String(a.date||'').localeCompare(String(b.date||'')));
  const ask='Notification'in window&&Notification.permission==='default'?'<button class="btn sm" data-cpl="notify">Turn on alerts</button>':'';
  return`<div class="row"><h2 style="margin:0">Couples’ messages</h2><span class="sp"></span>${ask}<button class="btn sm" data-cpl="open" data-code="">Open full page</button></div><p class="sm mut">Couples write from their private planner page. Tap a couple to read and answer. A new message also pops up while this app is open.</p>
  ${L.length?`<div class="cpllist" data-typed>${L.map(c=>{const j=jobOf(c),n=+c.unread;return`<div class="card cplc${n?' new':''}"><button class="cplrow" data-cpl="open" data-code="${esc(c.code)}"><b>${esc(c.client||'Couple')}${c.no?' · '+esc(c.no):''}</b>${n?`<em>${n} new</em>`:''}<span>${esc(c.text||'No messages yet')}</span><small>${c.last?esc(dt(c.last)):c.date?'Event '+esc(c.date.split('-').reverse().join('/')):''}</small></button>${j?`<button class="lnk" data-ca="job" data-id="${esc(j.id)}">Open job</button>`:''}</div>`}).join('')}</div>`:'<div class="empty">No couples yet. A couple shows here when their private page is made on the job.</div>'}`}
/* the button on the job, beside "What they added" */
const jobBtn=code=>{if(!can())return'';const c=of(code),n=c?+c.unread:0;return`<button class="btn sm" data-cpl="open" data-code="${esc(code)}">Messages${n?` (${n} new)`:''}</button>`};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cpl]');if(!b)return;e.preventDefault();const a=b.dataset.cpl;
  if(a==='open')open(b.dataset.code);if(a==='close')desk();
  if(a==='later'){LS.set(laterKey(),unreadRows().map(c=>c.code+c.last).sort().join());const x=$('#cplpop');if(x)x.remove()}
  if(a==='notify')Notification.requestPermission().then(p=>{G.toast(p==='granted'?'Alerts are on while the app is open':'Alerts were not allowed');G.schedule()})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#cpldesk')){e.stopPropagation();desk()}},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
function start(api){if(G)return;G=api;setTimeout(check,3500);timer=setInterval(check,20000)}
return{start,tab:()=>can()?['couples','Couples'+(unread()?' ('+unread()+')':'')]:null,unread,view,jobBtn,open,away,check};
})();
