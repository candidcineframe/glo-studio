/* WhatsApp of Candid Cine Frame, 0701 6000 29 (owner, voice, 2 Jan 2027): the tab WhatsApp. ONLY the owner, with his PIN typed on this device; the database decides (setup-ccf-whatsapp.sql), here it is only not shown.
   A new inquiry gets the planner link by itself and one reminder after 2 days (the server does both, each has a tick here). Everything else waits for the owner: a chat is "Answer" until he writes or presses
   "No answer needed", then it is green. Nothing of GLO DIGITAL's WhatsApp (wa.js) is used or shown. Look: the classes of chat.css. English only, it is the owner's page. */
window.CWA=(()=>{
'use strict';
let G=null,data=null,off=false,nopin=false,busy=false,first=true,known={},cur='',rows=[],open=true,more=false,q='',flt='all',fail='',loading=false,sending=false,seq=0;
const draft={},urls={},asked=new Set(),$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=()=>window.GLOAPP,can=()=>{const m=G&&G.me();return!!m&&!off&&!window.EMBED&&m.role==='owner'&&!G.restrictedSid()};
const I={search:'<path d="m21 21-4.3-4.3M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0"/>',back:'<path d="m15 18-6-6 6-6"/>',send:'<path d="m5 12 7-7 7 7M12 19V5"/>',tick:'<path d="m5 12 5 5L20 7"/>',file:'<path d="M14 3v5h5M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>'};
const ic=(n,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const list=()=>(data&&data.rows)||[],of=p=>list().find(c=>c.phone===p),unread=()=>can()?list().filter(c=>c.state==='wait').length:0;
const tel=p=>/^94\d{9}$/.test(p)?'0'+p.slice(2,4)+' '+p.slice(4,7)+' '+p.slice(7):'+'+p,nameOf=c=>c.name||tel(c.phone),dmy=d=>String(d||'').split('-').reverse().join('/');
const KIND={image:'Photo',sticker:'Photo',audio:'Voice message',video:'Video',document:'File',location:'Place',other:'Message of a kind that cannot be shown here'};
const TICK={sending:'Sending',sent:'Sent',delivered:'Delivered',read:'Read',failed:'Not sent'},ST={wait:'Answer',started:'On the planner',link:'Link sent',remind:'Reminded',done:'Replied'};
async function rpc(fn,args){if(window.CWA_DEMO)return window.CWA_DEMO(fn,args||{});const sb=G.Store.sb;if(!sb)throw{gone:1};const{data:d,error}=await sb.rpc(fn,args||{});if(error)throw/PGRST202|42883/.test(error.code||'')?{gone:1}:error;return d}
async function srv(op,args){if(window.CWA_DEMO)return window.CWA_DEMO(op,args);const{data:d,error}=await G.Store.sb.functions.invoke('ccf-whatsapp',{body:{op,args}});if(!error)return d;try{const j=await error.context.json();return{status:error.context.status,...j}}catch(e){return{status:0}}}
const seeing=()=>!document.hidden&&!!$('.cwa');
async function check(){
  if(busy||!G)return;if(!can()){if(!off)away();return}busy=true;const s=seq;
  try{const d=await rpc('cw_list');if(s!==seq||!can())return;const was=JSON.stringify(data),n=unread(),had=!!data,np=nopin;data=d;nopin=!d;fail='';
    const W=list().filter(c=>c.state==='wait'),fresh=W.filter(c=>!first&&known[c.phone]!==c.lastIn&&!(seeing()&&cur===c.phone));known=Object.fromEntries(W.map(c=>[c.phone,c.lastIn]));first=false;
    if(fresh.length)note(fresh[0]);if(np!==nopin){if(nopin){cur='';rows=[];seq++}if($('.cwa'))G.render();else G.schedule()}else if(n!==unread()||had!==!!d)G.schedule();else if(was!==JSON.stringify(d))drawList();if(cur&&seeing())await load()}
  catch(e){if(e&&e.gone){off=true;data=null;return}fail='x';drawList()}finally{busy=false}}
/* the notice names nobody and shows no words */
function note(c){try{const X=window.CCF&&CCF.x;if(X&&X.beep)X.beep()}catch(e){}if(document.hidden){try{if('Notification'in window&&Notification.permission==='granted')new Notification('Candid Cine Frame',{body:'A couple wrote on WhatsApp',icon:'assets/app/management-app/icon-192.png',tag:'cwa-'+c.phone})}catch(e){}}else G.toast('A couple wrote on WhatsApp',()=>show(c.phone))}
function away(){data=null;nopin=false;known={};first=true;cur='';rows=[];q='';flt='all';fail='';seq++;for(const o of[draft,urls])for(const k in o)delete o[k]}
async function load(before){const p=cur,s=seq;if(!p)return;let d;try{d=await rpc('cw_get',before?{p_phone:p,p_before:before}:{p_phone:p})}catch(e){if(p===cur&&s===seq&&loading){loading=false;fail='x';drawBox()}return}
  if(p!==cur||s!==seq)return;const w=loading,o=open;loading=false;if(!d){cur='';rows=[];redraw();return}
  const was=JSON.stringify(rows),M=new Map(rows.map(r=>[r.id,r]));for(const r of d.rows)M.set(r.id,r);if(before||!rows.length)more=d.rows.length>=60;rows=[...M.values()].sort((a,b)=>a.id-b.id);open=!!d.open;
  if(w||o!==open)redraw();else if(was!==JSON.stringify(rows))drawBox(!!before)}
/* ---------- the page ---------- */
const FL=[['all','All'],['wait','To answer'],['link','Link sent'],['started','On the planner']],fits=(c,f)=>f==='all'||(f==='link'?c.state==='link'||c.state==='remind':f==='started'?!!c.start:c.state===f);
const filters=()=>`<div class="cfl" role="group" id="cwfl">${FL.map(([k,l])=>`<button type="button" data-cwa="flt" data-v="${k}" aria-pressed="${flt===k}">${l}${k==='all'?'':' '+list().filter(c=>fits(c,k)).length}</button>`).join('')}</div>`;
const state=c=>`<span class="cwst ${c.state}">${c.state==='done'?ic('tick',14):''}${ST[c.state]}</span>`;
const face=c=>{const w=nameOf(c).trim(),x=/^[\d+]/.test(w)?'#':[...w][0].toUpperCase();return`<span class="cav p${+c.phone.slice(-1)%4}" aria-hidden="true">${esc(x)}</span>`};
const when=t=>!t?'':G.dkey(t)===G.todayK()?A().fmtT(t):G.fmtD(t);
function rowsHtml(){const s=q.trim().toLowerCase(),d=s.replace(/\D/g,''),L=list().filter(c=>fits(c,flt)&&(!s||nameOf(c).toLowerCase().includes(s)||d.length>2&&(c.phone+' '+tel(c.phone).replace(/\D/g,'')).includes(d)));
  return(fail&&data?'<p class="cnone" role="status">No connection. This list may be old.</p>':'')+(L.map(c=>`<button type="button" class="chi${c.phone===cur?' on':''}${c.state==='wait'?' new':''}" data-cwa="open" data-v="${esc(c.phone)}"><i class="cdot"></i>${face(c)}<span class="cm"><span class="cr cr1"><b>${esc(nameOf(c))}</b>${c.booked?'<span class="ctag">Has a job</span>':''}<time>${esc(when(c.at))}</time></span><span class="cr cl2"><span class="cp" data-typed>${esc(KIND[c.text]||c.text||'')}</span>${state(c)}</span></span></button>`).join('')||`<p class="cnone">${s||flt!=='all'?'Nothing found.':data?'No couple has written yet.':'Loading…'}</p>`)}
const link=s=>esc(s).replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
function fileHtml(m){if(!m.file&&!m.wait)return KIND[m.kind]&&m.kind!=='location'?`<i>${KIND[m.kind]}</i>`:'';
  if(m.kind==='image'||m.kind==='sticker')return`<img class="cimg cwi" alt="Photo" data-fid="${m.id}"${urls[m.id]?` src="${esc(urls[m.id])}"`:''} data-cwa="file" data-v="${m.id}">`;
  return`<button type="button" class="cfile" data-cwa="file" data-v="${m.id}">${ic('file',22)}<span class="cm" data-typed><b>${esc(m.fname||KIND[m.kind]||'File')}</b><small>Open</small></span></button>`}
function boxHtml(){if(loading)return'<p class="cnone" role="status">Loading…</p>';if(fail&&!rows.length)return'<p class="cnone" role="status">No connection. Please try again.</p>';let day='';
  return(more?'<button type="button" class="cold" data-cwa="older">Show older messages</button>':'')+rows.map(m=>{const k=G.dkey(m.at),d=k!==day?`<div class="cday"><b>${esc(k===G.todayK()?'Today':G.fmtD(m.at))}</b></div>`:'';day=k;const bad=m.status==='failed',un=/^No answer/.test(m.err||'');
    return d+`<div class="cmw${m.out?' mine':''}"><div class="msgb${m.out?' mine':''}">${fileHtml(m)}${m.body?`<span class="ctx"><span data-typed style="white-space:pre-wrap">${link(m.body)}</span></span>`:''}</div><div class="cft waf${bad?' bad':''}">${m.auto?'Sent by itself · ':''}${esc(A().fmtT(m.at))}${m.out&&TICK[m.status]?' · '+(bad&&un?'Not certain that it was sent':TICK[m.status]):''}${bad&&m.err&&!un?'. '+esc(m.err):''}</div></div>`}).join('')}
function conv(){const c=of(cur);if(!c)return'<p class="cnone">Choose a couple</p>';const s=c.start;
  return`<div class="cch"><span class="cbk"><button type="button" class="cib" data-cwa="back" aria-label="Back" title="Back">${ic('back')}</button></span>${face(c)}<span class="cm"><b>${esc(nameOf(c))}</b><small>${esc(tel(c.phone))} · WhatsApp</small></span>${state(c)}</div>
  ${s||c.state==='wait'?`<div class="cwbar">${s?`<span><b>On the planner:</b> ${esc([s.names,dmy(s.day),s.venue].filter(Boolean).join(' · '))}</span><button type="button" class="lnk" data-cwa="plan">Open the request</button>`:''}<span class="sp"></span>${c.state==='wait'?'<button type="button" class="btn sm" data-cwa="done">No answer needed</button>':''}</div>`:''}
  <div class="chatbox cbx" id="cwbox" tabindex="0" aria-label="${esc(nameOf(c))}">${boxHtml()}</div>
  <div class="cin">${loading?'':open?`<div class="cinr"><textarea id="cwmsg" rows="1" maxlength="4000" placeholder="Write to the couple" aria-label="Write to the couple">${esc(draft[cur]||'')}</textarea><button type="button" class="csnd" data-cwa="send" aria-label="Send" title="Send">${ic('send')}</button></div>`
   :`<p class="wah">More than 24 hours since they wrote, so WhatsApp does not allow a typed message. Call them, or write from your other phone.</p><div class="row"><a class="btn" href="tel:+${esc(c.phone)}">Call ${esc(tel(c.phone))}</a></div>`}</div>`}
const ticks=()=>data?`<div class="cwset"><label><input type="checkbox" data-cwo="auto"${data.auto?' checked':''}> Send the planner link to new inquiries</label><label><input type="checkbox" data-cwo="remind"${data.remind?' checked':''}> One reminder after 2 days</label></div>`:'';
function view(){setTimeout(()=>{const b=$('#cwbox');if(b)b.scrollTop=b.scrollHeight;grow();pics()},0);
  const pin=nopin?'<p class="wah">Type your PIN to see the couples. It is asked again after 18 hours.</p><button type="button" class="btn pri wanm" data-cwa="pin">Type PIN</button>':'';
  return`<div class="cx main wa cwa${cur?' conv':''}"><aside aria-label="WhatsApp"><div class="clh"><h1>WhatsApp</h1></div><div class="clt">${pin||`${ticks()}<label class="cq">${ic('search',16)}<input id="cwq" type="search" autocomplete="off" placeholder="Search a name or number" aria-label="Search a name or number" value="${esc(q)}"></label>${filters()}`}</div><div class="clist" id="cwlist">${pin?'':rowsHtml()}</div></aside><section>${conv()}</section></div>`}
function drawList(){const l=$('#cwlist');if(l&&!nopin){const y=l.scrollTop;l.innerHTML=rowsHtml();l.scrollTop=y}const f=$('#cwfl');if(f)f.outerHTML=filters()}
function drawBox(older){const b=$('#cwbox');if(!b)return;const down=b.scrollHeight-b.scrollTop-b.clientHeight<80,h=b.scrollHeight,y=b.scrollTop;b.innerHTML=boxHtml();b.scrollTop=older?b.scrollHeight-h+y:down?b.scrollHeight:y;pics()}
function redraw(){const x=$('.cwa');if(!x)return;x.classList.toggle('conv',!!cur);x.querySelector('section').innerHTML=conv();drawList();const b=$('#cwbox');if(b)b.scrollTop=b.scrollHeight;grow();pics()}
const grow=()=>{const e=$('#cwmsg');if(e&&e.value){e.style.height='auto';e.style.height=Math.min(e.scrollHeight+2,140)+'px'}};
async function fileUrl(id){const s=seq,r=await srv('file',{id}).catch(()=>null);if(s!==seq)return'';if(!r||r.status!==200){G.toast(r&&r.status===404?'This file is no longer at WhatsApp.':'No connection. Please try again.');return''}return r.url}
async function pics(){for(const e of document.querySelectorAll('.cwi:not([src])')){const id=e.dataset.fid;if(asked.has(id))continue;asked.add(id);const u=await fileUrl(+id);asked.delete(id);if(u){urls[id]=u;setTimeout(()=>{delete urls[id]},24e4);for(const x of document.querySelectorAll('.cwi'))if(x.dataset.fid===id)x.src=u}}}
/* ---------- doing ---------- */
function pick(p){cur=p;rows=[];more=false;loading=!!p;fail='';const c=of(p);open=!!(c&&c.lastIn&&Date.now()-Date.parse(c.lastIn)<864e5);seq++;redraw();load()}
function show(p){if(!A().inCCF())A().side('ccf');window.CCF.ui.tab='cwa';pick(p);G.render()}
async function send(){const p=cur,e=$('#cwmsg'),text=e?e.value.trim():'';if(sending||!p||!text)return;sending=true;const b=$('[data-cwa="send"]');if(b)b.disabled=true;
  let r;try{r=await srv('send',{phone:p,body:text})}catch(x){r={status:0}}sending=false;
  /* the words stay in the box unless they went, or may have gone */
  if(r.status===200||r.error==='unsure'||!r.status){delete draft[p];const x=$('#cwmsg');if(x&&cur===p){x.value='';x.style.height=''}}const y=$('[data-cwa="send"]');if(y)y.disabled=false;
  if(r.status!==200)G.toast(r.status===403?'Type your PIN again.':r.status===409?'More than 24 hours since they wrote.':r.status&&r.error!=='unsure'?'The message was not sent.':'Not certain that it was sent. Look at the chat before sending again.');
  await check();if(cur===p){redraw()}}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-cwa]');if(!b||!G)return;const a=b.dataset.cwa,v=b.dataset.v;e.preventDefault();
  if(a==='open')pick(v);if(a==='back'){cur='';rows=[];seq++;redraw()}if(a==='flt'){flt=v;drawList()}if(a==='older'&&rows.length)load(rows[0].id);if(a==='send')send();
  if(a==='file'){const w=urls[v]||await fileUrl(+v);if(w)window.open(w,'_blank','noopener')}
  if(a==='plan'){window.CCF.ui.tab='home';G.render()}
  if(a==='pin')G.pinAgain(()=>check());
  if(a==='done'){const p=cur;let ok=false;try{ok=await rpc('cw_done',{p_phone:p})}catch(x){}if(!ok)G.toast('Could not save. Please try again.');await check();redraw()}});
document.addEventListener('change',async e=>{const k=e.target.dataset&&e.target.dataset.cwo;if(!k||!G)return;const on=e.target.checked;let d=null;try{d=await rpc('cw_opts',{p_set:{[k]:on}})}catch(x){}if(d&&data){data.auto=d.auto;data.remind=d.remind;G.toast(on?'Switched on':'Switched off')}else{e.target.checked=!on;G.toast('Could not save. Please try again.')}});
document.addEventListener('input',e=>{if(e.target.id==='cwq'){q=e.target.value;drawList()}if(e.target.id==='cwmsg'){draft[cur]=e.target.value;e.target.style.height='auto';grow()}});
document.addEventListener('keydown',e=>{if(e.target.id==='cwmsg'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();send()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
function start(api){if(G)return;G=api;setTimeout(check,4000);setInterval(check,15000)}
return{start,tab:()=>can()&&(data||nopin)?['cwa','WhatsApp'+(unread()?' ('+unread()+')':'')]:null,unread,view,away,check,show};
})();
