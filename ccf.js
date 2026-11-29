/* Candid Cine Frame (GLO STUDIO Pvt Ltd) — events, workflow, drives, commissions, quotations.
   Runs inside GLO Studio (app.js). Data lives under co/ccf/ in the same database. */
window.CCF=(()=>{
let G=null;               // helpers from app.js
const B='co/ccf/';
const C={settings:null,team:[],quotes:[],jobs:[],money:[],drives:[],aus:[],pay:{},loaded:false};
const ui={tab:'jobs',jf:'active',q:'',dq:'',month:null,who:null};
let started=false;

/* ---------- defaults ---------- */
const DEF={name:'CANDID CINE FRAME',legal:'GLO STUDIO (Pvt) Ltd',tag:'Photography · Videography',address:'118A, Galle Road, Wellawatte, Colombo 06',phone:'+94 77 300 0873',whatsapp:'',email:'',jobFloor:720,quoteFloor:0,
  advance:{type:'fixed',amt:50000,pct:50},extraSheet:1000,balanceDays:14,videoDays:60,albumDays:60,selectionRemind:14,
  rates:{full:15000,half:7500,p30:7500,p100:10000,sheet:400,sheetMini:300,editSilver:5000,editGold:10000,selection:5000},
  packages:[],notes:''};
const set=()=>{const s=C.settings||{};return{...DEF,...s,advance:{...DEF.advance,...(s.advance||{})},rates:{...DEF.rates,...(s.rates||{})},packages:s.packages||[]}};
const team=()=>(C.team||[]).filter(t=>t.active!==false);
const tname=id=>{if(!id)return'';const t=(C.team||[]).find(x=>x.id===id);return t?t.name:id};
const me=()=>G.me();
const mgr=()=>{const m=me();return m&&(m.role==='owner'||m.role==='accountant')};
const restricted=()=>{const m=me();return!!(m&&m.co==='ccf')&&!mgr()};

/* ---------- data ---------- */
function apply(coll,id,data){
  if(coll==='cfg'){if(id==='settings')C.settings=data;if(id==='team')C.team=data?data.list||[]:[];return}
  if(coll.startsWith('pay/')){const sid=coll.slice(4);const a=C.pay[sid]=C.pay[sid]||[];const i=a.findIndex(x=>x.id===id);if(data===null){if(i>=0)a.splice(i,1)}else if(i>=0)a[i]={...data,id};else a.push({...data,id});return}
  const a=C[coll];if(!a)return;const i=a.findIndex(x=>x.id===id);
  if(data===null){if(i>=0)a.splice(i,1)}else if(i>=0)a[i]={...data,id};else a.push({...data,id});
}
function put(coll,id,data){const d=data===null?null:JSON.parse(JSON.stringify(data));if(d)delete d.id;apply(coll,id,d);G.schedule();G.writeRaw(B+coll+'/'+id,d)}
function sub(coll,cb){G.Store.subscribe(B+coll,null,cb)}
function start(api){
  G=api;if(started)return;started=true;
  sub('cfg',L=>{for(const d of L){if(d.id==='settings')C.settings=d;if(d.id==='team')C.team=d.list||[]}C.loaded=true;subPay();G.schedule()});
  for(const c of ['jobs','drives'])sub(c,L=>{C[c]=L;G.schedule()});
  if(!G.restrictedSid()){for(const c of ['quotes','money','aus'])sub(c,L=>{C[c]=L;G.schedule()})}
  if(!G.restrictedSid())fetch('data/ccf-import-721-730.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{C.imp=d;G.schedule()}).catch(()=>{});
  setTimeout(()=>{if(!C.loaded){C.loaded=true;G.schedule()}},6000);
}
const paySubbed=new Set();
function subPay(){
  const rs=G.restrictedSid();const ids=rs?[rs]:(C.team||[]).map(t=>t.id);
  for(const id of ids){if(paySubbed.has(id))continue;paySubbed.add(id);sub('pay/'+id,L=>{C.pay[id]=L;G.schedule()})}
}

/* ---------- small helpers ---------- */
const esc=s=>G.esc(s),rs=n=>G.rs(n),num=n=>G.num(n);
const addD=(d,n)=>{const x=new Date(String(d).length===10?d+'T00:00':d);x.setDate(x.getDate()+n);return G.dkey(x)};
const today=()=>G.todayK();
const ddmmyyyy=d=>d?d.slice(8,10)+d.slice(5,7)+d.slice(0,4):'';
const evDates=j=>(j.events||[]).map(e=>e.date).filter(Boolean).sort();
const firstDate=j=>evDates(j)[0]||'';
const lastDate=j=>{const a=evDates(j);return a[a.length-1]||''};
const jobLabel=j=>`${j.no?j.no+' · ':''}${j.title||j.client||'Job'}`;
const money=j=>C.money.find(m=>m.id===j.id);
const moneyPaid=m=>m?G.sum(m.pays||[],p=>p.amt):0;
function extraSheets(j){const d=(j.steps||{}).design;if(!d||!j.albumSheets)return 0;return Math.max(0,num(d.sheets)-num(j.albumSheets))}
function moneyTotal(j,m){m=m||money(j);if(!m)return 0;return num(m.total)+G.sum(m.extras||[],x=>x.amt)+extraSheets(j)*num(set().extraSheet)}
const nextJobNo=()=>Math.max(num(set().jobFloor),0,...C.jobs.map(j=>num(j.no)))+1;
const nextQuoteNo=()=>Math.max(num(set().quoteFloor),0,...C.quotes.map(q=>num(q.seq)))+1;
const pkgById=id=>set().packages.find(p=>p.id===id);

/* ---------- workflow ---------- */
const STEPS={
  shot:{l:'Event done',t:'event',who:'Owner'},
  backup:{l:'Backup',t:'event'},
  backup2:{l:'2nd backup',t:'event'},
  received:{l:'Photos received',t:'photo'},
  notified:{l:'Sent for selection',t:'photo'},
  selected:{l:'Customer selected',t:'photo'},
  edited:{l:'Photos edited',t:'photo'},
  pdeliver:{l:'Photos delivered',t:'photo'},
  design:{l:'Album designed',t:'album'},
  preview:{l:'Album preview sent',t:'album'},
  confirmed:{l:'Customer confirmed',t:'album'},
  printing:{l:'Sent to print',t:'album'},
  albumDone:{l:'Album delivered',t:'album'},
  vedit:{l:'Video edited',t:'video'},
  vpreview:{l:'Video preview sent',t:'video'},
  vfinal:{l:'Corrections done & exported',t:'video'},
  vdelivered:{l:'Video delivered',t:'video'}};
function tracks(j){
  if(j.kind==='out')return[['Album',['received','selected','design','preview','confirmed','printing','albumDone']]];
  const T=[['Event',['shot','backup','backup2']]];
  if(j.photo!==false)T.push(['Photos',j.album?['notified','selected','edited','design','preview','confirmed','printing','albumDone']:['notified','selected','edited','pdeliver']]);
  if(j.video)T.push(['Video',['vedit','vpreview','vfinal','vdelivered']]);
  return T;
}
const done=(j,k)=>!!(j.steps&&j.steps[k]);
const nextOf=(j,list)=>list.find(k=>!done(j,k));
function allDone(j){return tracks(j).every(([,L])=>L.every(k=>done(j,k)))}
function videoDue(j){const d=lastDate(j);return j.video&&d?addD(d,set().videoDays):''}
function albumDue(j){const s=(j.steps||{}).selected;return j.album&&s?addD(G.dkey(s.ts),set().albumDays):''}
function flags(j){
  const f=[];if(j.status!=='active')return f;const t=today();
  if(j.imported){const w=[];const n0=(j.steps||{}).notified;if(n0&&!done(j,'selected'))w.push(['wait','Waiting selection since '+G.fmtDY(G.dkey(n0.ts))]);const p0=(j.steps||{}).preview;if(p0&&!done(j,'confirmed'))w.push(['wait','Waiting confirmation since '+G.fmtDY(G.dkey(p0.ts))]);if(!w.length)w.push(['soon','Imported – check steps']);return w}
  const vd=videoDue(j);if(vd&&!done(j,'vdelivered')&&vd<t)f.push(['late','Video late']);
  const ad=albumDue(j);if(ad&&!done(j,'albumDone')&&ad<t)f.push(['late','Album late']);
  if(j.kind!=='out'&&lastDate(j)&&lastDate(j)<t&&!done(j,'backup'))f.push(['late','No backup']);
  if(done(j,'backup')&&!done(j,'backup2')&&j.kind!=='out')f.push(['soon','Only 1 copy']);
  const n=(j.steps||{}).notified;if(n&&!done(j,'selected')&&(Date.now()-new Date(n.ts))/864e5>set().selectionRemind)f.push(['wait','Waiting selection '+Math.floor((Date.now()-new Date(n.ts))/864e5)+' days']);
  const pr=(j.steps||{}).preview;if(pr&&!done(j,'confirmed')&&(Date.now()-new Date(pr.ts))/864e5>set().selectionRemind)f.push(['wait','Waiting confirmation']);
  if(j.hold)f.push(['wait','Messages on hold']);
  return f;
}
function stage(j){
  if(j.status==='cancelled')return'Cancelled';if(j.status==='done'||allDone(j))return'Completed';
  const t=today();if(j.kind!=='out'&&firstDate(j)>=t&&!done(j,'shot'))return'Upcoming';
  const n=tracks(j).map(([,L])=>nextOf(j,L)).filter(Boolean)[0];return n?'Next: '+STEPS[n].l:'In progress';
}

/* ---------- messages ---------- */
function msgFor(j,k,x){
  const s=set(),hi=`*${s.name}*\nHello${j.client?' '+j.client.split(/[ &]/)[0]:''},`,ref=`\nJob ${j.no}${j.title?' – '+j.title:''}`;
  const T={
    backup:`${hi} your photos and videos from the event are now safely backed up.${ref}\nWe'll send your photos for selection soon.`,
    received:`${hi} we have received your photos for the album.${ref}`,
    notified:`${hi} your photos are ready for selection 📸${ref}\n${x.link?'Link: '+x.link+'\n':''}Please send us your selection so we can start your album.`,
    selected:`${hi} thank you, we received your photo selection.${ref}${albumDue(j)?`\nYour album design will be ready by ${G.fmtDY(albumDue(j))}.`:''}`,
    edited:`${hi} your photos have been edited.${ref}`,
    pdeliver:`${hi} your edited photos are ready 🎉${ref}\n${x.link?'Download: '+x.link:''}`,
    design:`${hi} your album design is complete.${ref}`,
    preview:`${hi} your album design is ready for your review.${ref}\n${x.link?'Preview: '+x.link+'\n':''}Please check every page and reply with any changes or "confirmed".`,
    confirmed:`${hi} thank you for confirming your album.${ref}\nIt will now go for printing.`,
    printing:`${hi} your album has been sent for printing.${ref}`,
    albumDone:`${hi} your album is ready 🎉${ref}${balanceText(j)}`,
    vedit:`${hi} your video edit is complete.${ref}`,
    vpreview:`${hi} your video preview is ready 🎬${ref}\n${x.link?'Watch: '+x.link+'\n':''}Please send any corrections within 7 days (one round of corrections is included).`,
    vfinal:`${hi} your video corrections are done and the final film is being exported.${ref}`,
    vdelivered:`${hi} your final video is ready 🎉${ref}\n${x.link?'Download: '+x.link:''}${balanceText(j)}`};
  return T[k]?T[k]+`\n\n${s.name} · ${s.phone}`:'';
}
function balanceText(j){if(restricted())return'';const m=money(j);if(!m)return'';const b=moneyTotal(j,m)-moneyPaid(m);return b>0?`\nBalance to pay: *${rs(b)}*`:''}
function sendMsg(j,k,text){
  if(!text||!j.phone)return;
  if(j.hold){put('jobs',j.id,{...j,msgq:[...(j.msgq||[]),{ts:G.nowISO(),step:k,text}]});G.toast('Message kept on hold');return}
  G.modal(`<h2>Tell the customer</h2><pre class="msg">${esc(text)}</pre><div class="row"><a class="btn ok" href="${esc(G.waLink(j.phone,text))}" target="_blank" rel="noopener">Send on WhatsApp</a><button class="btn" data-ca="copy" data-t="${esc(text)}">Copy text</button><button class="btn" data-a="close">Not now</button></div>`);
}

/* ---------- views ---------- */
function tabs(){
  const L=[['jobs','Jobs'],['cal','Calendar']];
  if(mgr())L.push(['quotes','Quotations'],['money','Payments']);
  L.push(['drives','Drives'],['pay',mgr()?'Commissions':'My pay']);
  if(mgr())L.push(['aus','Austriya'],['set','Settings']);
  return L;
}
function view(){
  if(!C.loaded)return'<p class="mut">Loading Candid Cine Frame…</p>';
  if(!C.settings&&!C.jobs.length)return mgr()?`<div class="empty"><img src="assets/ccf-logo.jpg" alt="Candid Cine Frame" style="max-width:260px;border-radius:12px"><h2>Set up Candid Cine Frame</h2><p class="mut">Loads the 2026–27 packages, commission rates, team, your drives (01–05, WD), jobs 689–720 from the file-management sheet, the old jobs waiting for selection or confirmation, and the Austriya ledger.</p><button class="btn pri big" data-ca="seed">Load CCF starter data</button></div>`:'<div class="empty">Candid Cine Frame is not set up yet. Ask the owner.</div>';
  if(!tabs().find(t=>t[0]===ui.tab))ui.tab='jobs';
  return({jobs:vJobs,cal:vCal,quotes:vQuotes,money:vMoney,drives:vDrives,pay:vPay,aus:vAus,set:vSet})[ui.tab]();
}
function strip(){
  const A=C.jobs.filter(j=>j.status==='active');let late=0,wait=0,soon=0,one=0;
  for(const j of A)for(const[f]of flags(j)){if(f==='late')late++;else if(f==='wait')wait++;}
  const t=today(),wk=addD(t,7);soon=A.filter(j=>evDates(j).some(d=>d>=t&&d<=wk)).length;one=A.filter(j=>done(j,'backup')&&!done(j,'backup2')).length;
  return`<button class="chip c-red" data-ca="jf" data-v="late">● ${late} late</button><button class="chip c-amb" data-ca="jf" data-v="week">● ${soon} event${soon===1?'':'s'} this week</button><button class="chip c-gry" data-ca="jf" data-v="waiting">${wait} waiting on customer</button>${one?`<button class="chip c-gold" data-ca="jf" data-v="onecopy">${one} with only 1 backup</button>`:''}`;
}
const JF=[['active','Active'],['upcoming','Upcoming'],['week','This week'],['backup','Needs backup'],['onecopy','1 backup only'],['waiting','Waiting on customer'],['photo','Photos & albums'],['video','Video'],['late','Late'],['imported','Old / imported'],['done','Completed'],['all','All']];
function vJobs(){
  const t=today(),wk=addD(t,7),q=ui.q.trim().toLowerCase();
  let L=C.jobs.slice();
  const F={active:j=>j.status==='active'&&!allDone(j),upcoming:j=>j.status==='active'&&firstDate(j)>=t,week:j=>j.status==='active'&&evDates(j).some(d=>d>=t&&d<=wk),backup:j=>j.status==='active'&&j.kind!=='out'&&lastDate(j)&&lastDate(j)<=t&&!done(j,'backup'),onecopy:j=>j.status==='active'&&done(j,'backup')&&!done(j,'backup2'),waiting:j=>flags(j).some(f=>f[0]==='wait'),
    photo:j=>j.status==='active'&&tracks(j).some(([n,Lx])=>n!=='Video'&&n!=='Event'&&nextOf(j,Lx)),video:j=>j.status==='active'&&j.video&&!done(j,'vdelivered'),late:j=>flags(j).some(f=>f[0]==='late'),imported:j=>j.imported&&j.status==='active',done:j=>j.status==='done'||allDone(j),all:()=>true}[ui.jf]||(()=>true);
  if(q)L=L.filter(j=>[j.no,j.title,j.client,j.phone,(j.events||[]).map(e=>e.venue+' '+e.name).join(' ')].join(' ').toLowerCase().includes(q));else L=L.filter(F);
  L.sort((a,b)=>ui.jf==='upcoming'||ui.jf==='week'?firstDate(a).localeCompare(firstDate(b)):(firstDate(b)||'').localeCompare(firstDate(a)||''));
  const imp=mgr()&&C.imp&&C.jobs.length&&C.imp.jobs.some(x=>!C.jobs.some(j=>num(j.no)===num(x.no)));
  return`${imp?`<div class="card" style="background:var(--golds);margin-bottom:12px"><div class="row"><b>Ready to import ${esc(C.imp.label)}</b><span class="sp"></span><button class="btn pri" data-ca="import">Import now</button></div><div class="sm mut">Adds the jobs with their prices and payments so far, the photo-only and video packages (PO Pack 01–03, VO Pack 04), and sets the next job number to ${num(C.imp.jobFloor)+1}. Jobs that already exist are skipped.</div></div>`:''}<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Jobs</h1><span class="sp"></span><input id="cq" type="search" placeholder="Job no., name, phone, venue" value="${esc(ui.q)}" style="flex:0 1 280px" aria-label="Search jobs">${mgr()?'<button class="btn pri" data-ca="newjob" data-v="event">New event job</button>':''}<button class="btn" data-ca="newjob" data-v="out">New album-only job</button></div>
  <div class="sub">${JF.map(f=>`<button class="tab${ui.jf===f[0]?' on':''}" data-ca="jf" data-v="${f[0]}">${f[1]}</button>`).join('')}</div>
  ${L.length?`<div class="jobs">${L.slice(0,150).map(card).join('')}</div>${L.length>150?'<p class="mut sm">Showing 150. Search to find others.</p>':''}`:'<div class="empty">No jobs here.</div>'}`;
}
function card(j){
  const fl=flags(j),u=fl.some(f=>f[0]==='late')?'late':fl.some(f=>f[0]==='soon')?'soon':'';
  const tr=tracks(j);
  return`<article class="job ${u}"><div class="top"><b>${esc(j.no||'')}${j.kind==='out'?' · Album only':''}</b><span class="pill">${esc(stage(j))}</span></div>
  <div style="font-weight:700">${esc(j.title||j.client||'')}</div>
  <div class="sm mut">${(j.events||[]).map(e=>`${G.fmtD(e.date)} ${esc(e.name||'')}${e.venue?' · '+esc(e.venue):''}`).join('<br>')||'—'}</div>
  ${tr.map(([n,Lx])=>`<div class="stps" title="${esc(n)}"><span>${esc(n)}</span>${Lx.map(k=>`<i class="${done(j,k)?'d':nextOf(j,Lx)===k?'n':''}" title="${esc(STEPS[k].l)}"></i>`).join('')}</div>`).join('')}
  ${fl.length?`<div class="sm">${fl.map(f=>`<span class="pill ${f[0]==='late'?'p-cancelled':f[0]==='soon'?'p-supplier':''}">${esc(f[1])}</span>`).join(' ')}</div>`:''}
  <div class="row">${tr.map(([,Lx])=>nextOf(j,Lx)).filter(Boolean).slice(0,2).map(k=>`<button class="btn sm ok" data-ca="step" data-id="${esc(j.id)}" data-k="${k}">${esc(STEPS[k].l)} ✓</button>`).join('')}<button class="lnk" data-ca="job" data-id="${esc(j.id)}">Open</button></div></article>`;
}

/* ---------- job detail ---------- */
function jobModal(id){
  const j=C.jobs.find(x=>x.id===id);if(!j)return;const m=money(j),s=set();
  const vd=videoDue(j),ad=albumDue(j);
  G.modal(`<div class="row"><h2 style="margin:0">${esc(jobLabel(j))}</h2><span class="pill">${esc(stage(j))}</span><span class="sp"></span>${mgr()?`<button class="btn sm" data-ca="editjob" data-id="${esc(j.id)}">Edit job</button>`:''}</div>
  <div class="sm">${esc(j.client||'')} ${j.phone?'· '+esc(j.phone):''} ${j.email?'· '+esc(j.email):''}${j.kind==='out'?` · client of ${esc({ccf:'CCF',boss:'Vasanth',raju:'Harishanth'}[j.clientOf]||'CCF')}`:''}</div>
  <div class="sm mut">${j.pkg&&pkgById(j.pkg)?esc(pkgById(j.pkg).name)+' · ':''}${j.photo!==false?'Photo':''}${j.video?' + Video':''}${j.album?` · Album ${j.albumSheets?j.albumSheets+' sheets':''}`:''}${j.frames?` · ${j.frames} frame${j.frames>1?'s':''}`:''}${j.quoteNo?' · from '+esc(j.quoteNo):''}</div>
  ${vd||ad?`<div class="sm"><b>Due:</b> ${vd?'video '+G.fmtDY(vd)+(done(j,'vdelivered')?' ✓':''):''}${vd&&ad?' · ':''}${ad?'album '+G.fmtDY(ad)+(done(j,'albumDone')?' ✓':''):''}</div>`:''}
  ${j.notes?`<div class="sm"><b>Notes:</b> ${esc(j.notes)}</div>`:''}
  ${j.kind!=='out'?`<h3>Events &amp; crew</h3>${(j.events||[]).map(e=>`<div class="card" style="margin-bottom:8px"><div class="row"><b>${G.fmtDY(e.date)} · ${esc(e.name||'')}</b><span class="sm mut">${esc(e.time||'')} ${e.venue?'· '+esc(e.venue):''}</span><span class="sp"></span>${calLink(j,e)}</div><div class="sm">${(e.crew||[]).map(c=>`${esc(tname(c.who)||c.name)} <span class="mut">(${esc(c.role||'')}${mgr()||c.who===(me()&&me().id)?' · '+crewPayLabel(c):''})</span>`).join(', ')||'<span style="color:var(--amb)">No crew assigned yet</span>'}</div></div>`).join('')}`:''}
  <h3>Workflow</h3>${tracks(j).map(([n,Lx])=>`<div class="wf"><b>${esc(n)}</b>${Lx.map(k=>{const st=(j.steps||{})[k];return`<div class="row sm${st?'':' mut'}"><span style="width:22px">${st?'✓':'○'}</span><span style="flex:1">${esc(STEPS[k].l)}${st?` — ${esc(tname(st.by))}, ${G.fmtD(G.dkey(st.ts))}${stepInfo(k,st)}`:''}</span>${st?(mgr()?`<button class="lnk" data-ca="undo" data-id="${esc(j.id)}" data-k="${k}">Undo</button>`:''):`<button class="btn sm" data-ca="step" data-id="${esc(j.id)}" data-k="${k}">Tick</button>`}</div>`}).join('')}</div>`).join('')}
  ${j.kind!=='out'||(j.drives||[]).length?`<h3>Drives</h3>${(j.drives||[]).map((d,i)=>`<div class="row sm"><span>💾 <b>${esc(driveName(d.drive))}</b>${d.folder?' · '+esc(d.folder):''}${d.photoGB?' · photos '+d.photoGB+' GB':''}${d.videoGB?' · video '+d.videoGB+' GB':''}${d.gb&&!d.photoGB&&!d.videoGB?' · '+d.gb+' GB':''}</span><span class="sp"></span><button class="lnk" data-ca="rmdrive" data-id="${esc(j.id)}" data-v="${i}">Remove</button></div>`).join('')||'<p class="sm" style="color:var(--amb)">Not on any drive yet.</p>'}<button class="btn sm" data-ca="adddrive" data-id="${esc(j.id)}">+ Add drive copy</button>`:''}
  <h3>Customer messages</h3><label class="ck"><input type="checkbox" data-ch="hold" data-id="${esc(j.id)}" ${j.hold?'checked':''}> <b>Hold all messages</b> for this job (nothing is sent until you release it)</label>
  ${(j.msgq||[]).length?`<div class="card">${j.msgq.length} message${j.msgq.length>1?'s':''} on hold. <button class="btn sm pri" data-ca="release" data-id="${esc(j.id)}">Send held messages</button></div>`:''}
  ${mgr()&&m?`<h3>Money</h3><div class="sm">Package ${rs(m.total)}${(m.extras||[]).length?' + extras '+rs(G.sum(m.extras,x=>x.amt)):''}${extraSheets(j)?` + ${extraSheets(j)} extra sheets × ${rs(s.extraSheet)}`:''} = <b>${rs(moneyTotal(j,m))}</b> · paid ${rs(moneyPaid(m))} · <b style="color:var(--gold)">balance ${rs(moneyTotal(j,m)-moneyPaid(m))}</b></div><button class="btn sm" data-ca="pay" data-id="${esc(j.id)}">Add payment</button>`:''}
  <label style="margin-top:12px">Notes<textarea data-ch="notes" data-id="${esc(j.id)}">${esc(j.notes||'')}</textarea></label>
  <div class="row end">${mgr()&&j.status==='active'?`<button class="btn" data-ca="jstatus" data-id="${esc(j.id)}" data-v="done">Mark completed</button><button class="btn dang" data-ca="jstatus" data-id="${esc(j.id)}" data-v="cancelled">Cancel job</button>`:''}${mgr()&&j.status!=='active'?`<button class="btn" data-ca="jstatus" data-id="${esc(j.id)}" data-v="active">Re-open</button>`:''}<button class="btn" data-a="close">Close</button></div>`);
  G.setModalLive(true);ui.open=id;
}
function stepInfo(k,st){const b=[];if(st.drive)b.push(driveName(st.drive));if(st.sheets)b.push(st.sheets+' sheets');if(st.level)b.push(st.level);if(st.count)b.push(st.count+' photos');if(st.ref)b.push('ref '+st.ref);if(st.link)b.push(`<a href="${esc(st.link)}" target="_blank" rel="noopener">link</a>`);if(st.amt&&(mgr()||(me()&&st.by===me().id)))b.push(rs(st.amt));return b.length?' · '+b.map(x=>x.startsWith('<a')?x:esc(x)).join(' · '):''}
function crewPayLabel(c){const r=set().rates;const L={full:'full event',half:'half event',p30:'30 photos',p100:'100 photos',none:'no pay',custom:'custom'}[c.pay||'full'];return L+(c.pay!=='none'?' '+rs(crewAmt(c)):'')+(num(c.transport)?' + transport '+rs(c.transport):'')}
function crewAmt(c){const r=set().rates;if(c.pay==='custom')return num(c.amt);if(c.pay==='none')return 0;return num(r[c.pay||'full'])}
function calLink(j,e){
  const emails=(e.crew||[]).map(c=>(C.team.find(t=>t.id===c.who)||{}).email).filter(Boolean);
  const d=(e.date||'').replace(/-/g,'');if(!d)return'';const tm=(e.time||'').match(/(\d{1,2})[:.](\d{2})/);
  const dates=tm?`${d}T${G.pad(tm[1])}${tm[2]}00/${d}T${G.pad(Math.min(23,+tm[1]+4))}${tm[2]}00`:`${d}/${addD(e.date,1).replace(/-/g,'')}`;
  const u=`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('CCF '+j.no+' – '+(e.name||'')+' – '+(j.title||j.client||''))}&dates=${dates}&ctz=Asia/Colombo&location=${encodeURIComponent(e.venue||'')}&details=${encodeURIComponent('Job '+j.no+'\nClient: '+(j.client||'')+' '+(j.phone||'')+'\nCrew: '+(e.crew||[]).map(c=>tname(c.who)||c.name).join(', '))}${emails.length?'&add='+encodeURIComponent(emails.join(',')):''}`;
  return`<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">📅 Calendar invite</a>`;
}
const driveName=id=>(C.drives.find(d=>d.id===id)||{}).name||id||'—';
const driveOpts=sel=>C.drives.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(d=>`<option value="${esc(d.id)}"${sel===d.id?' selected':''}>${esc(d.name)}</option>`).join('');
const teamOpts=(sel,blank)=>`${blank?'<option value="">—</option>':''}${team().map(t=>`<option value="${esc(t.id)}"${sel===t.id?' selected':''}>${esc(t.name)}${t.role==='freelancer'?' (freelancer)':''}</option>`).join('')}`;

/* ---------- ticking a step ---------- */
function stepModal(id,k){
  const j=C.jobs.find(x=>x.id===id);if(!j)return;const r=set().rates,mid=me()?me().id:'';
  const f=[];
  if(k==='backup'||k==='backup2'){const ev=(j.events||[])[0]||{};f.push(`<label>Drive<select id="sd">${driveOpts()}</select></label><label>Folder name<input id="sf" value="${esc(ddmmyyyy(firstDate(j))+' '+(ev.name||'')+' '+(j.title||'').replace(/^.*?–\s*/,''))}"></label><label>Photo size (GB)<input id="sp" inputmode="decimal"></label><label>Video size (GB)<input id="sv" inputmode="decimal"></label>`)}
  if(['notified','preview','vpreview','vdelivered','pdeliver'].includes(k))f.push(`<label style="grid-column:1/-1">Link for the customer (Google Drive, gallery…)<input id="sl" placeholder="https://"></label>`);
  if(k==='selected')f.push(`<label>Photos selected (optional)<input id="sc" inputmode="numeric"></label><label>Selection done by<select id="sb">${teamOpts(mid,true)}</select></label><label>Selection pay (Rs.)<input id="sa" inputmode="decimal" value="${j.kind==='out'?0:r.selection}"></label>`);
  if(k==='edited')f.push(`<label>Edited by<select id="sb">${teamOpts(mid)}</select></label><label>Editing level<select id="sx"><option>Silver</option><option>Gold</option></select></label><label>Editing pay (Rs.)<input id="sa" inputmode="decimal" value="${r.editSilver}"></label>`);
  if(k==='design')f.push(`<label>Designed by<select id="sb">${teamOpts(mid)}</select></label><label>Number of sheets<input id="ss" inputmode="numeric" value="${esc(j.albumSheets||'')}"></label><label>Album size<select id="sm"><option value="">Normal (12×28, 10×26…)</option><option value="mini">Mini (8×6 etc.)</option></select></label><label>Design pay (Rs.)<input id="sa" inputmode="decimal"></label>${j.albumSheets?`<p class="sm mut" style="grid-column:1/-1">Package includes ${j.albumSheets} sheets. Extra sheets are added to the customer's balance at ${rs(set().extraSheet)} each.</p>`:''}`);
  if(['vedit','vfinal'].includes(k))f.push(`<label>Done by<select id="sb">${teamOpts(mid)}</select></label>`);
  if(k==='printing')f.push(`<label>Austriya ref (e.g. G-61180)<input id="sr"></label>${mgr()?'<label>Print cost (Rs.)<input id="sk" inputmode="decimal"></label>':''}`);
  if(k==='shot')f.push(`<p class="sm" style="grid-column:1/-1">Crew pay for this job: ${(j.events||[]).flatMap(e=>(e.crew||[]).filter(c=>c.who&&C.team.find(t=>t.id===c.who&&t.role!=='owner')).map(c=>`${esc(tname(c.who))} ${esc(e.name||'')} ${crewPayLabel(c)}`)).join('; ')||'no paid crew assigned'}. This is added to each person's commission.</p>`);
  G.modal(`<h2>${esc(STEPS[k].l)} · ${esc(jobLabel(j))}</h2><div class="g2">${f.join('')}</div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="stgo">Save</button></div>`);
  const calc=()=>{const sh=$q('#ss'),a=$q('#sa');if(k==='design'&&sh&&a)a.value=num(sh.value)*($q('#sm').value==='mini'?r.sheetMini:r.sheet);if(k==='edited'&&a)a.value=$q('#sx').value==='Gold'?r.editGold:r.editSilver};
  if(k==='design'||k==='edited'){calc();['#ss','#sm','#sx'].forEach(s=>{const e=$q(s);if(e)e.oninput=e.onchange=calc})}
  $q('#stgo').onclick=()=>{
    const st={ts:G.nowISO(),by:mid};const v=s=>{const e=$q(s);return e?e.value.trim():''};
    if(v('#sb'))st.by=v('#sb');if(v('#sl'))st.link=v('#sl');if(v('#sc'))st.count=num(v('#sc'));if(v('#sx'))st.level=v('#sx');if(v('#ss'))st.sheets=num(v('#ss'));if(v('#sm'))st.mini=true;if(v('#sr'))st.ref=v('#sr');if(v('#sk'))st.cost=num(v('#sk'));
    if($q('#sa'))st.amt=num(v('#sa'));
    let nj={...j,steps:{...(j.steps||{}),[k]:st},log:[...(j.log||[]),{ts:st.ts,by:mid,s:k}]};
    if(k==='backup'||k==='backup2'){st.drive=v('#sd');nj.drives=[...(j.drives||[]),{drive:v('#sd'),folder:v('#sf'),photoGB:num(v('#sp'))||null,videoGB:num(v('#sv'))||null,ts:st.ts}]}
    if(allDoneAfter(nj))nj.status='done';
    put('jobs',j.id,nj);G.closeModal();
    const text=msgFor(nj,k,st);if(text&&nj.phone)setTimeout(()=>sendMsg(C.jobs.find(x=>x.id===j.id)||nj,k,text),150);else G.toast('Saved');
  };
}
const allDoneAfter=j=>tracks(j).every(([,L])=>L.every(k=>j.steps&&j.steps[k]));
const $q=s=>document.querySelector(s);

/* ---------- create / edit job ---------- */
function jobForm(id,kind,fromQuote){
  const j=id?C.jobs.find(x=>x.id===id):{kind:kind||'event',photo:true,video:kind!=='out',album:true,events:kind==='out'?[]:[{id:G.uid(),date:'',name:'',venue:'',time:'',crew:[]}],status:'active',clientOf:'ccf'};
  let E=JSON.parse(JSON.stringify(j.events||[]));
  const drawE=()=>{$q('#evs').innerHTML=E.map((e,i)=>`<div class="card" style="margin-bottom:8px"><div class="g3"><label>Date<input type="date" data-ev="${i}" data-f="date" value="${esc(e.date)}"></label><label>Event<input data-ev="${i}" data-f="name" value="${esc(e.name)}" placeholder="Wedding, Reception, Mehendi…"></label><label>Time<input data-ev="${i}" data-f="time" value="${esc(e.time||'')}" placeholder="9.00 am"></label><label style="grid-column:1/-1">Venue<input data-ev="${i}" data-f="venue" value="${esc(e.venue||'')}"></label></div>
    <b class="sm">Crew</b>${(e.crew||[]).map((c,k)=>`<div class="row" style="flex-wrap:nowrap;margin-top:4px"><select data-cr="${i}.${k}" data-f="who" style="flex:1"><option value="">Freelancer (type name) →</option>${teamOpts(c.who)}</select><input data-cr="${i}.${k}" data-f="name" value="${esc(c.name||'')}" placeholder="Name" style="flex:1"><select data-cr="${i}.${k}" data-f="role">${['Photo','Video','Candid','Drone','Assistant'].map(x=>`<option${c.role===x?' selected':''}>${x}</option>`).join('')}</select><select data-cr="${i}.${k}" data-f="pay">${[['full','Full event'],['half','Half event'],['p30','30 photos'],['p100','100 photos'],['custom','Custom Rs.'],['none','No pay']].map(x=>`<option value="${x[0]}"${(c.pay||'full')===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select><input data-cr="${i}.${k}" data-f="amt" inputmode="decimal" placeholder="Rs." value="${esc(c.amt||'')}" style="width:80px"><input data-cr="${i}.${k}" data-f="transport" inputmode="decimal" placeholder="Transport" value="${esc(c.transport||'')}" style="width:90px"><button class="btn sm" data-ca="rmcrew" data-v="${i}.${k}" aria-label="Remove">×</button></div>`).join('')}
    <div class="row" style="margin-top:6px"><button class="btn sm" data-ca="addcrew" data-v="${i}">+ Crew</button><span class="sp"></span><button class="lnk" data-ca="rmev" data-v="${i}">Remove event</button></div></div>`).join('')};
  const P=set().packages;
  G.modal(`<h2>${id?'Edit job '+esc(j.no):j.kind==='out'?'New album-only job':'New event job'}</h2>
  <div class="g2"><label style="grid-column:1/-1">Title<input id="jt" value="${esc(j.title||'')}" placeholder="Wedding – Arjun &amp; Barbora"></label>
  <label>Client name<input id="jc" value="${esc(j.client||'')}"></label><label>Phone (WhatsApp)<input id="jp" inputmode="tel" value="${esc(j.phone||'')}"></label><label>Email<input id="je" type="email" value="${esc(j.email||'')}"></label>
  ${j.kind==='out'?`<label>Client of<select id="jo">${[['ccf','Candid Cine Frame'],['boss','Vasanth'],['raju','Harishanth']].map(x=>`<option value="${x[0]}"${j.clientOf===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select></label>`:`<label>Package<select id="jk"><option value="">Custom</option>${P.map(p=>`<option value="${esc(p.id)}"${j.pkg===p.id?' selected':''}>${esc(p.name)} · ${rs(p.price)}</option>`).join('')}</select></label>`}
  ${j.kind!=='out'?`<label class="ck"><input type="checkbox" id="jph" ${j.photo!==false?'checked':''}> Photography</label><label class="ck"><input type="checkbox" id="jv" ${j.video?'checked':''}> Video</label>`:''}
  <label class="ck"><input type="checkbox" id="ja" ${j.album?'checked':''}> Album</label><label>Album sheets included<input id="js" inputmode="numeric" value="${esc(j.albumSheets||'')}"></label>
  ${j.kind!=='out'?`<label>Frames<input id="jf" inputmode="numeric" value="${esc(j.frames||'')}"></label>`:''}
  ${mgr()&&!id?`<label>Job number<input id="jn" inputmode="numeric" value="${nextJobNo()}"></label>`:''}</div>
  ${j.kind!=='out'?`<h3>Events</h3><div id="evs"></div><button class="btn sm" data-ca="addev">+ Add event</button>`:''}
  <label>Notes<textarea id="jx">${esc(j.notes||'')}</textarea></label>
  ${mgr()&&!id?`<h3>Price &amp; advance</h3><div class="g3"><label>Price (Rs.)<input id="jm" inputmode="decimal" value="${esc(fromQuote?fromQuote.total:'')}"></label><label>Advance paid now<input id="jaa" inputmode="decimal" value="${esc(fromQuote?advanceOf(fromQuote):'')}"></label><label>Method<select id="jam"><option>Bank transfer</option><option>Cash</option><option>Card</option></select></label></div>`:''}
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="jgo">${id?'Save':'Create job'}</button></div>`);
  if(j.kind!=='out')drawE();
  const pk=$q('#jk');if(pk)pk.onchange=()=>{const p=pkgById(pk.value);if(!p)return;$q('#jph').checked=p.photo!==false;$q('#jv').checked=!!p.video;$q('#ja').checked=!!p.album;$q('#js').value=p.sheets||'';if($q('#jf'))$q('#jf').value=p.frames||'';if($q('#jm')&&!$q('#jm').value)$q('#jm').value=p.price};
  const sh=$q('#sheet');
  sh.oninput=sh.onchange=e=>{const t=e.target;if(t.dataset.ev!=null){E[+t.dataset.ev][t.dataset.f]=t.value}if(t.dataset.cr){const[i,k]=t.dataset.cr.split('.').map(Number);E[i].crew[k][t.dataset.f]=t.value}};
  sh.onclick=e=>{const b=e.target.closest('[data-ca]');if(!b)return;const a=b.dataset.ca;if(!['addev','rmev','addcrew','rmcrew'].includes(a))return;e.stopPropagation();
    if(a==='addev')E.push({id:G.uid(),date:'',name:'',venue:'',time:'',crew:[]});if(a==='rmev')E.splice(+b.dataset.v,1);if(a==='addcrew')E[+b.dataset.v].crew.push({who:'',role:'Photo',pay:'full'});if(a==='rmcrew'){const[i,k]=b.dataset.v.split('.').map(Number);E[i].crew.splice(k,1)}drawE()};
  if(fromQuote){$q('#jt').value=fromQuote.title||'';$q('#jc').value=fromQuote.client||'';$q('#jp').value=fromQuote.phone||'';$q('#je').value=fromQuote.email||'';if(pk){pk.value=fromQuote.pkg||'';pk.onchange()}E=(fromQuote.events||[]).map(e=>({...e,id:G.uid(),crew:[]}));drawE();$q('#jm').value=fromQuote.total}
  $q('#jgo').onclick=()=>{
    const v=s=>{const e=$q(s);return e?e.value.trim():''};const ck=s=>{const e=$q(s);return e?e.checked:false};
    if(!v('#jt')&&!v('#jc'))return G.toast('Give the job a title or client name');
    const no=id?j.no:(num(v('#jn'))||nextJobNo());if(!id&&C.jobs.some(x=>num(x.no)===no))return G.toast('Job '+no+' already exists');
    const nj={...j,no,title:v('#jt'),client:v('#jc'),phone:v('#jp'),email:v('#je'),notes:v('#jx'),album:ck('#ja'),albumSheets:num(v('#js'))||null,events:j.kind==='out'?[]:E.filter(e=>e.date||e.name).map(e=>({...e,crew:(e.crew||[]).filter(c=>c.who||c.name)}))};
    if(j.kind==='out')nj.clientOf=v('#jo');else{nj.pkg=v('#jk');nj.photo=ck('#jph');nj.video=ck('#jv');nj.frames=num(v('#jf'))||null}
    if(id&&j.imported)nj.imported=false;
    if(!id){nj.ts=G.nowISO();nj.by=me().id;nj.steps={};nj.status='active';if(fromQuote)nj.quoteNo=fromQuote.no}
    const jid=id||G.uid();sh.oninput=sh.onchange=sh.onclick=null;put('jobs',jid,nj);
    if(!id&&mgr()&&(num(v('#jm'))||num(v('#jaa')))){const pays=num(v('#jaa'))?[{ts:G.nowISO(),amt:num(v('#jaa')),method:v('#jam'),by:me().id,note:'Advance'}]:[];put('money',jid,{total:num(v('#jm')),pays,extras:[],quoteNo:fromQuote?fromQuote.no:null})}
    if(fromQuote)put('quotes',fromQuote.id,{...fromQuote,status:'booked',jobId:jid,jobNo:no});
    G.closeModal();G.toast(id?'Saved':'Job '+no+' created');
  };
}

/* ---------- calendar ---------- */
function vCal(){
  const t=today(),from=addD(t,-30),to=addD(t,240);
  const E=C.jobs.filter(j=>j.status!=='cancelled').flatMap(j=>(j.events||[]).filter(e=>e.date>=from&&e.date<=to).map(e=>({j,e}))).sort((a,b)=>(a.e.date+(a.e.time||'')).localeCompare(b.e.date+(b.e.time||'')));
  const mine=me()&&restricted()?E.filter(x=>(x.e.crew||[]).some(c=>c.who===me().id)):E;
  let cur='';
  return`<h1>Calendar</h1><p class="sm mut">Last 30 days and the next 8 months. 📅 opens a Google Calendar invite with the crew's emails filled in.</p>${mine.map(({j,e})=>{const m=e.date.slice(0,7);const h=m!==cur?`<h2>${G.monL(m)}</h2>`:'';cur=m;return h+`<div class="card" style="margin-bottom:8px${e.date<t?';opacity:.6':''}"><div class="row"><b style="min-width:120px">${G.fmtD(e.date)}</b><b>${esc(j.no)} · ${esc(e.name||'')}</b><span class="mut sm">${esc(j.title||j.client||'')}</span><span class="sp"></span>${calLink(j,e)}<button class="lnk" data-ca="job" data-id="${esc(j.id)}">Open</button></div><div class="sm">${esc(e.time||'')} ${e.venue?'· '+esc(e.venue):''} · Crew: ${(e.crew||[]).map(c=>esc(tname(c.who)||c.name)).join(', ')||'<b style="color:var(--amb)">not assigned</b>'}</div></div>`}).join('')||'<div class="empty">No events.</div>'}`;
}

/* ---------- quotations ---------- */
function advanceOf(q){const a=q.advance||set().advance;return a.type==='pct'?Math.round(num(q.total)*num(a.pct)/100):Math.min(num(a.amt),num(q.total))}
function vQuotes(){
  const L=C.quotes.slice().sort((a,b)=>num(b.seq)-num(a.seq));
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Quotations</h1><span class="sp"></span><button class="btn pri" data-ca="newquote">New quotation</button></div>
  ${L.length?`<table class="stack"><thead><tr><th>No.</th><th>Date</th><th>Client</th><th>Event</th><th class="r">Total</th><th>Status</th><th></th></tr></thead><tbody>${L.map(q=>`<tr><td><b>${esc(q.no)}</b></td><td class="nw">${G.fmtD(G.dkey(q.ts))}</td><td>${esc(q.client)}<div class="sm mut">${esc(q.phone||'')}</div></td><td>${esc(q.title||'')}<div class="sm mut">${(q.events||[]).map(e=>G.fmtD(e.date)).join(', ')}</div></td><td class="r">${rs(q.total)}</td><td><span class="pill ${q.status==='booked'?'p-ready':q.status==='lost'?'p-cancelled':''}">${esc({draft:'Draft',sent:'Sent',booked:'Booked · job '+(q.jobNo||''),lost:'Lost'}[q.status]||q.status)}</span></td><td class="r nw"><button class="lnk" data-ca="qprint" data-id="${esc(q.id)}">PDF</button> <button class="lnk" data-ca="qwa" data-id="${esc(q.id)}">WhatsApp</button> ${q.status!=='booked'?`<button class="lnk" data-ca="qedit" data-id="${esc(q.id)}">Edit</button> <button class="lnk" data-ca="qbook" data-id="${esc(q.id)}">Advance paid → job</button> ${q.status!=='lost'?`<button class="lnk" data-ca="qlost" data-id="${esc(q.id)}">Lost</button>`:''}`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No quotations yet.</div>'}`;
}
function quoteForm(id){
  const q=id?C.quotes.find(x=>x.id===id):{events:[{date:'',name:'',venue:'',time:''}],items:[],advance:{...set().advance},disc:0,valid:14};
  let E=JSON.parse(JSON.stringify(q.events||[])),I=JSON.parse(JSON.stringify(q.items||[]));const P=set().packages;
  const draw=()=>{$q('#qe').innerHTML=E.map((e,i)=>`<div class="g3" style="margin-bottom:6px"><input type="date" data-qe="${i}" data-f="date" value="${esc(e.date)}" aria-label="Date"><input data-qe="${i}" data-f="name" value="${esc(e.name)}" placeholder="Event (Wedding, Reception…)"><input data-qe="${i}" data-f="venue" value="${esc(e.venue||'')}" placeholder="Venue"></div>`).join('');
    $q('#qi').innerHTML=I.map((x,i)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input data-qi="${i}" data-f="name" value="${esc(x.name)}" placeholder="Extra (drone, extra hours, extra crew, travel…)" style="flex:1"><input data-qi="${i}" data-f="amt" inputmode="decimal" value="${esc(x.amt)}" placeholder="Rs." style="width:120px"><button class="btn sm" data-ca="qrmi" data-v="${i}" aria-label="Remove">×</button></div>`).join('');tot()};
  const tot=()=>{const p=pkgById($q('#qk').value);const base=num($q('#qp').value);const t=base+G.sum(I,x=>x.amt)-num($q('#qd').value);const at=$q('#qat').value;const adv=at==='pct'?Math.round(t*num($q('#qav').value)/100):Math.min(num($q('#qav').value),t);$q('#qtot').innerHTML=`Total <b>${rs(t)}</b> · advance ${rs(adv)} · balance ${rs(t-adv)} (due ${set().balanceDays} days before the event)`};
  G.modal(`<h2>${id?'Edit '+esc(q.no):'New quotation'}</h2><div class="g2"><label>Client name<input id="qc" value="${esc(q.client||'')}"></label><label>Phone (WhatsApp)<input id="qph" inputmode="tel" value="${esc(q.phone||'')}"></label><label>Email<input id="qm" type="email" value="${esc(q.email||'')}"></label><label>Title<input id="qt" value="${esc(q.title||'')}" placeholder="Wedding – Arjun &amp; Barbora"></label>
  <label>Package<select id="qk"><option value="">Custom</option>${P.map(p=>`<option value="${esc(p.id)}"${q.pkg===p.id?' selected':''}>${esc(p.name)} · ${rs(p.price)}</option>`).join('')}</select></label><label>Package price (Rs.)<input id="qp" inputmode="decimal" value="${esc(q.price??'')}"></label></div>
  <h3>Events</h3><div id="qe"></div><button class="btn sm" data-ca="qadde">+ Event</button>
  <h3>Extras</h3><div id="qi"></div><button class="btn sm" data-ca="qaddi">+ Extra</button>
  <div class="g3" style="margin-top:10px"><label>Discount (Rs.)<input id="qd" inputmode="decimal" value="${esc(q.disc||'')}"></label><label>Advance<select id="qat"><option value="fixed"${(q.advance||{}).type!=='pct'?' selected':''}>Fixed amount</option><option value="pct"${(q.advance||{}).type==='pct'?' selected':''}>Percentage</option></select></label><label>Advance Rs. / %<input id="qav" inputmode="decimal" value="${esc((q.advance||{}).type==='pct'?q.advance.pct:(q.advance||{}).amt)}"></label></div>
  <label>Notes on the quotation<textarea id="qn">${esc(q.notes||'')}</textarea></label><div class="hint" id="qtot"></div>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="qgo">Save quotation</button></div>`);
  draw();
  const sh=$q('#sheet');
  $q('#qk').onchange=()=>{const p=pkgById($q('#qk').value);if(p)$q('#qp').value=p.price;tot()};
  $q('#qat').onchange=()=>{$q('#qav').value=$q('#qat').value==='pct'?set().advance.pct:set().advance.amt;tot()};
  sh.oninput=e=>{const t=e.target;if(t.dataset.qe!=null)E[+t.dataset.qe][t.dataset.f]=t.value;if(t.dataset.qi!=null)I[+t.dataset.qi][t.dataset.f]=t.dataset.f==='amt'?num(t.value):t.value;tot()};
  sh.onclick=e=>{const b=e.target.closest('[data-ca]');if(!b||!['qadde','qaddi','qrmi'].includes(b.dataset.ca))return;e.stopPropagation();if(b.dataset.ca==='qadde')E.push({date:'',name:'',venue:''});if(b.dataset.ca==='qaddi')I.push({name:'',amt:''});if(b.dataset.ca==='qrmi')I.splice(+b.dataset.v,1);draw()};
  $q('#qgo').onclick=()=>{const v=s=>$q(s).value.trim();if(!v('#qc'))return G.toast('Enter the client name');
    const price=num(v('#qp')),items=I.filter(x=>x.name||num(x.amt)).map(x=>({name:x.name,amt:num(x.amt)})),disc=num(v('#qd'));
    const seq=id?q.seq:nextQuoteNo();
    const ev0=E.find(e=>e.name);const nq={...q,seq,no:q.no||'Q-'+G.pad(seq,4),client:v('#qc'),phone:v('#qph'),email:v('#qm'),title:v('#qt')||((ev0?ev0.name:'Event')+' – '+v('#qc')),pkg:v('#qk'),price,items,disc,total:price+G.sum(items,x=>x.amt)-disc,
      advance:v('#qat')==='pct'?{type:'pct',pct:num(v('#qav'))}:{type:'fixed',amt:num(v('#qav'))},events:E.filter(e=>e.date||e.name),notes:v('#qn'),ts:q.ts||G.nowISO(),by:q.by||me().id,status:q.status||'draft'};
    sh.oninput=sh.onclick=null;put('quotes',id||G.uid(),nq);G.closeModal();G.toast('Quotation '+nq.no+' saved')};
}
function quoteHTML(q){
  const s=set(),p=pkgById(q.pkg),adv=advanceOf(q),fe=(q.events||[]).map(e=>e.date).filter(Boolean).sort()[0];
  return`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(q.no)} – ${esc(q.client)}</title><style>
  @page{size:A4;margin:16mm}body{font:11pt/1.5 Inter,Helvetica,Arial,sans-serif;color:#111;margin:0}h1{font:300 22pt Helvetica,Arial;letter-spacing:.3em;margin:0}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:10px}
  .top img{width:190px}.meta{text-align:right;font-size:10pt}table{width:100%;border-collapse:collapse;margin-top:14px}td,th{padding:7px 6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{font-size:9pt;text-transform:uppercase;letter-spacing:.08em;color:#555}.r{text-align:right}
  .tot td{font-weight:700;border-top:2px solid #111;font-size:12pt}.box{background:#f6f3ec;border-radius:8px;padding:10px 14px;margin-top:14px}.sm{font-size:9pt;color:#555}ul{margin:4px 0 0 18px;padding:0}</style></head><body>
  <div class="top"><img src="${location.href.replace(/[^/]*(\?.*)?(#.*)?$/,'')}assets/ccf-logo.jpg" alt="Candid Cine Frame"><div class="meta"><b style="font-size:14pt">QUOTATION</b><br>${esc(q.no)}<br>${G.fmtDY(G.dkey(q.ts))}<br>Valid for 14 days</div></div>
  <p><b>Prepared for:</b> ${esc(q.client)}${q.phone?' · '+esc(q.phone):''}${q.email?' · '+esc(q.email):''}<br><b>${esc(q.title||'')}</b></p>
  ${(q.events||[]).length?`<table><thead><tr><th>Date</th><th>Event</th><th>Venue</th></tr></thead><tbody>${q.events.map(e=>`<tr><td>${G.fmtDY(e.date)}</td><td>${esc(e.name||'')}</td><td>${esc(e.venue||'')}</td></tr>`).join('')}</tbody></table>`:''}
  <table><thead><tr><th>Description</th><th class="r">Amount (LKR)</th></tr></thead><tbody>
  <tr><td><b>${esc(p?p.name:'Package')}</b>${p&&p.includes?`<ul>${p.includes.split('\n').filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</td><td class="r">${num(q.price).toLocaleString('en-LK')}</td></tr>
  ${(q.items||[]).map(x=>`<tr><td>${esc(x.name)}</td><td class="r">${num(x.amt).toLocaleString('en-LK')}</td></tr>`).join('')}
  ${num(q.disc)?`<tr><td>Discount</td><td class="r">− ${num(q.disc).toLocaleString('en-LK')}</td></tr>`:''}
  <tr class="tot"><td>Total</td><td class="r">LKR ${num(q.total).toLocaleString('en-LK')}</td></tr></tbody></table>
  <div class="box"><b>Payment</b><br>Advance to confirm the booking: <b>LKR ${adv.toLocaleString('en-LK')}</b>${q.advance&&q.advance.type==='pct'?` (${q.advance.pct}%)`:''}<br>Balance: <b>LKR ${(num(q.total)-adv).toLocaleString('en-LK')}</b>, to be paid ${s.balanceDays} days before the event${fe?` (by ${G.fmtDY(addD(fe,-s.balanceDays))})`:''}.<br>Extra album sheets beyond the package are charged at LKR ${num(s.extraSheet).toLocaleString('en-LK')} per sheet on delivery.</div>
  ${q.notes?`<p>${esc(q.notes).replace(/\n/g,'<br>')}</p>`:''}
  <p class="sm">${esc(s.notes||'Out-of-Colombo travel and accommodation are quoted separately. Delivery timelines depend on photo selection and music choices. Video: one round of corrections included.')}</p>
  <p class="sm" style="border-top:1px solid #ddd;padding-top:8px">${esc(s.name)} · ${esc(s.legal)} · ${esc(s.address)} · ${esc(s.phone)}</p>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
}
function printQuote(id){const q=C.quotes.find(x=>x.id===id);const w=window.open('','_blank');if(!w){G.toast('Allow pop-ups to make the PDF');return}w.document.write(quoteHTML(q));w.document.close();if(q.status==='draft')put('quotes',q.id,{...q,status:'sent'})}
function quoteWA(id){const q=C.quotes.find(x=>x.id===id),s=set(),adv=advanceOf(q);
  const t=`*${s.name}*\nHello ${q.client}, thank you for your enquiry 🙏\n\nQuotation *${q.no}*${q.title?' – '+q.title:''}\n${(q.events||[]).map(e=>`• ${G.fmtDY(e.date)} ${e.name||''}${e.venue?' @ '+e.venue:''}`).join('\n')}\n\nTotal: *${rs(q.total)}*\nAdvance to confirm: *${rs(adv)}*\n\nThe full quotation PDF is attached. Please let us know if you have any questions.\n${s.phone}`;
  if(!q.phone)return G.toast('No phone number on this quotation');if(q.status==='draft')put('quotes',q.id,{...q,status:'sent'});
  G.modal(`<h2>Send ${esc(q.no)}</h2><p class="sm mut">1. Tap "PDF" and save it. 2. Send this message and attach the PDF in WhatsApp.</p><pre class="msg">${esc(t)}</pre><div class="row"><button class="btn" data-ca="qprint" data-id="${esc(q.id)}">PDF</button><a class="btn ok" href="${esc(G.waLink(q.phone,t))}" target="_blank" rel="noopener">Open WhatsApp</a><button class="btn" data-a="close">Close</button></div>`)}

/* ---------- payments ---------- */
function vMoney(){
  const t=today(),bd=set().balanceDays;
  const rows=C.jobs.filter(j=>j.status!=='cancelled').map(j=>{const m=money(j);if(!m)return null;const tot=moneyTotal(j,m),pd=moneyPaid(m),bal=tot-pd;const due=firstDate(j)?addD(firstDate(j),-bd):'';return{j,m,tot,pd,bal,due}}).filter(Boolean).filter(r=>r.bal>0||ui.jf==='all');
  rows.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const mo=G.mkey(new Date()),inM=G.sum(C.money.flatMap(m=>m.pays||[]).filter(p=>G.mkey(p.ts)===mo),p=>p.amt);
  return`<h1>Payments</h1><div class="tiles"><div class="tile hot"><span>Customers still owe</span><b>${rs(G.sum(rows,r=>r.bal))}</b></div><div class="tile${rows.some(r=>r.due&&r.due<t)?' bad':''}"><span>Overdue balances</span><b>${rs(G.sum(rows.filter(r=>r.due&&r.due<t),r=>r.bal))}</b></div><div class="tile"><span>Received this month</span><b>${rs(inM)}</b></div></div>
  ${rows.length?`<table class="stack"><thead><tr><th>Job</th><th>First event</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th><th>Balance due</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr${r.due&&r.due<t?' class="warn"':''}><td><b>${esc(r.j.no)}</b> ${esc(r.j.title||r.j.client||'')}${extraSheets(r.j)?`<div class="sm mut">incl. ${extraSheets(r.j)} extra sheets</div>`:''}</td><td class="nw">${G.fmtD(firstDate(r.j))}</td><td class="r">${rs(r.tot)}</td><td class="r">${rs(r.pd)}</td><td class="r"><b>${rs(r.bal)}</b></td><td class="nw">${r.due?G.fmtD(r.due)+(r.due<t?' <b style="color:var(--red)">overdue</b>':''):'—'}</td><td class="r nw"><button class="btn sm" data-ca="pay" data-id="${esc(r.j.id)}">Add payment</button>${r.j.phone&&r.bal>0?` <a class="btn sm" href="${esc(G.waLink(r.j.phone,`*${set().name}*\nHello ${r.j.client||''}, a gentle reminder that the balance of *${rs(r.bal)}* for job ${r.j.no} is due${r.due?' by '+G.fmtDY(r.due):''}. Thank you!`))}" target="_blank" rel="noopener">Remind</a>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No balances to collect.</div>'}
  <p class="sm mut">Jobs without a price don't show here — open the job and add a payment to set its price.</p>`;
}
function payModal(id){
  const j=C.jobs.find(x=>x.id===id),m=money(j)||{total:0,pays:[],extras:[]};
  G.modal(`<h2>Payment · ${esc(jobLabel(j))}</h2><div class="g2"><label>Package / agreed price (Rs.)<input id="pt" inputmode="decimal" value="${esc(m.total||'')}"></label><label>Amount received now (Rs.)<input id="pa" inputmode="decimal"></label><label>Method<select id="pm"><option>Bank transfer</option><option>Cash</option><option>Card</option></select></label><label>Note<input id="pn" placeholder="Advance, balance, extra pages…"></label><label style="grid-column:1/-1">Add an extra charge (optional)<input id="pxn" placeholder="e.g. extra frame"></label><label>Extra amount (Rs.)<input id="pxa" inputmode="decimal"></label></div>
  ${(m.pays||[]).length?`<div class="sm">${m.pays.map(p=>`${G.fmtDT(p.ts)} · ${esc(p.method)} · ${rs(p.amt)}${p.note?' · '+esc(p.note):''}`).join('<br>')}</div>`:''}
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pgo">Save</button></div>`);
  $q('#pgo').onclick=()=>{const v=s=>$q(s).value.trim();const nm={...m,total:num(v('#pt')),pays:[...(m.pays||[])],extras:[...(m.extras||[])]};if(num(v('#pa')))nm.pays.push({ts:G.nowISO(),amt:num(v('#pa')),method:v('#pm'),note:v('#pn'),by:me().id});if(num(v('#pxa')))nm.extras.push({desc:v('#pxn'),amt:num(v('#pxa'))});put('money',j.id,nm);G.closeModal();G.toast('Saved')};
}

/* ---------- drives ---------- */
function vDrives(){
  const q=ui.dq.trim().toLowerCase();
  const on=id=>C.jobs.filter(j=>(j.drives||[]).some(d=>d.drive===id));
  const hits=q?C.jobs.filter(j=>[j.no,j.title,j.client].join(' ').toLowerCase().includes(q)||(j.drives||[]).some(d=>String(d.folder||'').toLowerCase().includes(q))):[];
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Drives</h1><span class="sp"></span><input id="dq" type="search" placeholder="Where is… job no. or name" value="${esc(ui.dq)}" style="flex:0 1 280px" aria-label="Find a job on the drives">${mgr()?'<button class="btn pri" data-ca="drive">Add drive</button>':''}</div>
  ${q?`<div class="card" style="margin-bottom:14px"><b>Found ${hits.length}</b>${hits.map(j=>`<div class="sm" style="margin-top:6px"><button class="lnk" data-ca="job" data-id="${esc(j.id)}">${esc(jobLabel(j))}</button> → ${(j.drives||[]).map(d=>`<b>${esc(driveName(d.drive))}</b>${d.folder?' ('+esc(d.folder)+')':''}`).join(', ')||'<span style="color:var(--red)">not on any drive</span>'}</div>`).join('')}</div>`:''}
  <div class="att">${C.drives.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(d=>{const L=on(d.id),used=num(d.usedTB),cap=num(d.sizeTB);return`<div class="card"><div class="row"><b style="font-size:16px">💾 ${esc(d.name)}</b><span class="sp"></span>${mgr()?`<button class="lnk" data-ca="drive" data-id="${esc(d.id)}">Edit</button>`:''}</div>
  ${cap?`<div class="sm mut">${used?used+' TB used · ':''}${d.freeGB?'<b>'+d.freeGB+' GB free</b> · ':''}${cap} TB</div><div style="background:var(--line);border-radius:4px;height:8px;margin:6px 0"><div class="bar" style="height:8px;width:${Math.min(100,used/cap*100)}%;${used/cap>.85?'background:var(--red)':''}"></div></div>`:''}
  <div class="sm">${L.length} job${L.length===1?'':'s'}${d.updated?` · checked ${G.fmtD(d.updated)}`:''}</div>
  <details><summary class="sm">Show jobs${d.other?' & other folders':''}</summary><div class="sm">${L.map(j=>`${esc(j.no)} ${esc(j.title||j.client||'')}`).join('<br>')}${d.other?`<br><span class="mut">Also: ${esc(d.other)}</span>`:''}</div></details></div>`}).join('')}</div>`;
}
function driveModal(id){
  const d=id?C.drives.find(x=>x.id===id):{};
  G.modal(`<h2>${id?'Edit drive':'Add drive'}</h2><div class="g2"><label style="grid-column:1/-1">Name<input id="dn" value="${esc(d.name||'')}" placeholder="06 – WD 22"></label><label>Size (TB)<input id="ds" inputmode="decimal" value="${esc(d.sizeTB||'')}"></label><label>Used (TB)<input id="du" inputmode="decimal" value="${esc(d.usedTB||'')}"></label><label>Free (GB)<input id="df" inputmode="decimal" value="${esc(d.freeGB||'')}"></label><label>Where it's kept<input id="dl" value="${esc(d.place||'')}"></label><label style="grid-column:1/-1">Other folders on this drive<input id="do" value="${esc(d.other||'')}" placeholder="Audio, Design and PSD, LUTs…"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="dgo">Save</button></div>`);
  $q('#dgo').onclick=()=>{const v=s=>$q(s).value.trim();if(!v('#dn'))return;put('drives',id||'d'+G.uid(),{...d,name:v('#dn'),sizeTB:num(v('#ds'))||null,usedTB:num(v('#du'))||null,freeGB:num(v('#df'))||null,place:v('#dl'),other:v('#do'),updated:today()});G.closeModal()};
}
function addDriveModal(jid){const j=C.jobs.find(x=>x.id===jid);
  G.modal(`<h2>Add drive copy · ${esc(jobLabel(j))}</h2><div class="g2"><label>Drive<select id="sd">${driveOpts()}</select></label><label>Folder name<input id="sf" value="${esc(ddmmyyyy(firstDate(j))+' '+((j.events||[])[0]||{}).name||'')}"></label><label>Photo size (GB)<input id="sp" inputmode="decimal"></label><label>Video size (GB)<input id="sv" inputmode="decimal"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="sgo">Add</button></div>`);
  $q('#sgo').onclick=()=>{const v=s=>$q(s).value.trim();const dr=[...(j.drives||[]),{drive:v('#sd'),folder:v('#sf'),photoGB:num(v('#sp'))||null,videoGB:num(v('#sv'))||null,ts:G.nowISO()}];const st={...(j.steps||{})};const by=me().id;if(!st.backup)st.backup={ts:G.nowISO(),by,drive:v('#sd')};else if(!st.backup2&&new Set(dr.map(x=>x.drive)).size>=2)st.backup2={ts:G.nowISO(),by,drive:v('#sd')};put('jobs',j.id,{...j,drives:dr,steps:st});setTimeout(()=>jobModal(j.id),120)}}

/* ---------- commissions ---------- */
function earnings(sid){
  const E=[];
  for(const j of C.jobs){if(j.status==='cancelled')continue;
    for(const e of j.events||[])for(const c of e.crew||[])if(c.who===sid&&done(j,'shot')){const a=crewAmt(c)+num(c.transport);if(a)E.push({date:e.date,job:j,desc:`${e.name||'Event'}${c.pay&&c.pay!=='full'?' ('+{half:'half',p30:'30 photos',p100:'100 photos',custom:'custom',none:''}[c.pay]+')':''}${num(c.transport)?' + transport':''}`,amt:a})}
    for(const k of ['selected','edited','design','vedit','vfinal']){const st=(j.steps||{})[k];if(st&&st.by===sid&&num(st.amt))E.push({date:G.dkey(st.ts),job:j,desc:STEPS[k].l+(st.sheets?` ${st.sheets} sheets`:'')+(st.level?' '+st.level:''),amt:num(st.amt)})}}
  for(const p of C.pay[sid]||[])if(p.type==='earn')E.push({date:p.date,desc:p.desc,amt:num(p.amt),manual:p.id});
  return E.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
function vPay(){
  const people=restricted()?team().filter(t=>t.id===me().id):team().filter(t=>t.role!=='owner');
  if(!ui.who||!people.find(p=>p.id===ui.who))ui.who=(people[0]||{}).id;
  const sid=ui.who;if(!sid)return'<div class="empty">No team members yet.</div>';
  const E=earnings(sid),P=(C.pay[sid]||[]).filter(p=>p.type==='paid').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const earned=G.sum(E,e=>e.amt),paid=G.sum(P,p=>p.amt);
  const months=[...new Set([...E.map(e=>String(e.date).slice(0,7)),...P.map(p=>String(p.date).slice(0,7))])].sort().reverse();
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">${restricted()?'My pay':'Commissions'}</h1><span class="sp"></span>${!restricted()?`<select id="pw" aria-label="Person">${people.map(p=>`<option value="${esc(p.id)}"${p.id===sid?' selected':''}>${esc(p.name)}</option>`).join('')}</select><button class="btn" data-ca="earn">Add work / opening balance</button><button class="btn pri" data-ca="paid">Record payment</button>`:''}</div>
  <div class="tiles"><div class="tile"><span>Earned (all time)</span><b>${rs(earned)}</b></div><div class="tile"><span>Paid</span><b>${rs(paid)}</b></div><div class="tile hot"><span>Balance to pay</span><b>${rs(earned-paid)}</b></div></div>
  <p class="sm mut">Commission is added automatically when an event is marked done (crew pay) and when someone ticks selection, editing or album design with an amount. Paid on the 15th, in parts if needed.</p>
  ${months.map(m=>{const e=E.filter(x=>String(x.date).startsWith(m)),p=P.filter(x=>String(x.date).startsWith(m));return`<h3>${G.monL(m)} · earned ${rs(G.sum(e,x=>x.amt))}${p.length?' · paid '+rs(G.sum(p,x=>x.amt)):''}</h3><table class="stack"><tbody>${e.map(x=>`<tr><td class="nw">${G.fmtD(x.date)}</td><td>${x.job?esc(x.job.no)+' ':''}${esc(x.job?x.job.title||x.job.client||'':'')} · ${esc(x.desc)}</td><td class="r">${rs(x.amt)}</td><td class="r">${x.manual&&!restricted()?`<button class="lnk" data-ca="rmpay" data-v="${esc(x.manual)}">Remove</button>`:''}</td></tr>`).join('')}${p.map(x=>`<tr class="mut"><td class="nw">${G.fmtD(x.date)}</td><td>Paid · ${esc(x.method||'')} ${esc(x.desc||'')}</td><td class="r">− ${rs(x.amt)}</td><td class="r">${!restricted()?`<button class="lnk" data-ca="rmpay" data-v="${esc(x.id)}">Remove</button>`:''}</td></tr>`).join('')}</tbody></table>`}).join('')||'<div class="empty">Nothing yet.</div>'}`;
}
function payEntry(type){const sid=ui.who;
  G.modal(`<h2>${type==='paid'?'Record payment to':'Add work for'} ${esc(tname(sid))}</h2><div class="g2"><label>Date<input id="ed" type="date" value="${today()}"></label><label>Amount (Rs.)<input id="ea" inputmode="decimal"></label>${type==='paid'?'<label>Method<select id="em"><option>Cash</option><option>Bank transfer</option></select></label><label>Paid by company<select id="ec"><option value="ccf">Candid Cine Frame</option><option value="gd">GLO DIGITAL</option></select></label>':''}<label style="grid-column:1/-1">Description<input id="ex" placeholder="${type==='paid'?'Part payment':'e.g. Opening balance up to Nov 2026 / Out album 12×28 – 24 sheets'}"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ego">Save</button></div>`);
  $q('#ego').onclick=()=>{const v=s=>{const e=$q(s);return e?e.value.trim():''};if(!num(v('#ea')))return G.toast('Enter the amount');const d={type,date:v('#ed'),amt:num(v('#ea')),desc:v('#ex'),method:v('#em'),paidBy:v('#ec'),by:me().id,ts:G.nowISO()};put('pay/'+sid,G.uid(),d);
    if(type==='paid'&&d.paidBy==='gd')G.toast('Saved. Also add it under GLO DIGITAL → Money → Between companies if GLO DIGITAL paid it.');G.closeModal()};
}

/* ---------- Austriya ---------- */
function vAus(){
  const L=C.aus.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.ts).localeCompare(String(b.ts)));let bal=0;
  const rows=L.map(x=>{bal+=num(x.debit)-num(x.credit);return{...x,bal}});
  const refs=new Set(L.map(x=>String(x.desc+' '+x.ref).toUpperCase()));
  const todo=C.jobs.filter(j=>{const p=(j.steps||{}).printing;return p&&p.ref&&![...refs].some(r=>r.includes(String(p.ref).toUpperCase()))});
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Austriya Printing</h1><span class="sp"></span><button class="btn" data-ca="aus" data-v="bill">Add album bill</button><button class="btn pri" data-ca="aus" data-v="pay">Record payment</button></div>
  <div class="tiles"><div class="tile hot"><span>We owe Austriya</span><b>${rs(bal)}</b></div><div class="tile"><span>Albums billed this month</span><b>${rs(G.sum(L.filter(x=>String(x.date).startsWith(G.mkey(new Date()))),x=>x.debit))}</b></div></div>
  ${todo.length?`<div class="card" style="background:var(--ambb);margin-bottom:12px"><b>Sent to print but not on the ledger yet:</b>${todo.map(j=>`<div class="row sm"><span>${esc(jobLabel(j))} · ref ${esc(j.steps.printing.ref)}${j.steps.printing.cost?' · '+rs(j.steps.printing.cost):''}</span><span class="sp"></span><button class="btn sm" data-ca="aus" data-v="bill" data-id="${esc(j.id)}">Add</button></div>`).join('')}</div>`:''}
  <table class="stack"><thead><tr><th>Date</th><th>Ref</th><th>Details</th><th>Job</th><th class="r">Bill</th><th class="r">Paid</th><th class="r">Balance</th><th></th></tr></thead><tbody>${rows.reverse().map(x=>`<tr><td class="nw">${G.fmtD(x.date)}</td><td>${esc(x.ref||'')}</td><td>${esc(x.desc||'')}</td><td>${x.job?esc((C.jobs.find(j=>j.id===x.job)||{}).no||''):''}</td><td class="r">${num(x.debit)?rs(x.debit):''}</td><td class="r">${num(x.credit)?rs(x.credit):''}</td><td class="r">${rs(x.bal)}</td><td><button class="lnk" data-ca="rmaus" data-id="${esc(x.id)}">Delete</button></td></tr>`).join('')}</tbody></table>`;
}
function ausModal(type,jid){const j=jid&&C.jobs.find(x=>x.id===jid),p=j&&j.steps.printing;
  G.modal(`<h2>${type==='pay'?'Payment to Austriya':'Album bill from Austriya'}</h2><div class="g2"><label>Date<input id="ad" type="date" value="${today()}"></label><label>Amount (Rs.)<input id="aa" inputmode="decimal" value="${esc(p&&p.cost||'')}"></label><label>${type==='pay'?'Cheque / transfer ref':'Invoice ref (P0…)'}<input id="ar"></label>${type!=='pay'?`<label>Job<select id="aj"><option value="">—</option>${C.jobs.slice().sort((a,b)=>num(b.no)-num(a.no)).map(x=>`<option value="${esc(x.id)}"${x.id===jid?' selected':''}>${esc(jobLabel(x))}</option>`).join('')}</select></label>`:''}<label style="grid-column:1/-1">Details<input id="ax" value="${esc(p?'Sales A/c – '+p.ref+' – '+(j.title||''):'')}"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ago">Save</button></div>`);
  $q('#ago').onclick=()=>{const v=s=>{const e=$q(s);return e?e.value.trim():''};const a=num(v('#aa'));if(!a)return;put('aus',G.uid(),{date:v('#ad'),ref:v('#ar'),desc:v('#ax'),job:v('#aj')||null,debit:type==='pay'?0:a,credit:type==='pay'?a:0,ts:G.nowISO(),by:me().id});G.closeModal()}}

/* ---------- settings ---------- */
function vSet(){const s=set();
  return`<h1>Candid Cine Frame settings</h1>
  <form id="ccfset" class="card"><div class="g2"><label>Business name<input name="name" value="${esc(s.name)}"></label><label>Company<input name="legal" value="${esc(s.legal)}"></label><label style="grid-column:1/-1">Address<input name="address" value="${esc(s.address)}"></label><label>Phone<input name="phone" value="${esc(s.phone)}"></label><label>Booking WhatsApp number<input name="whatsapp" value="${esc(s.whatsapp)}"></label>
  <label>Last job number used<input name="jobFloor" inputmode="numeric" value="${esc(s.jobFloor)}"></label><label>Default advance (Rs.)<input name="advAmt" inputmode="decimal" value="${esc(s.advance.amt)}"></label><label>…or percentage when chosen<input name="advPct" inputmode="decimal" value="${esc(s.advance.pct)}"></label><label>Extra album sheet price (Rs.)<input name="extraSheet" inputmode="decimal" value="${esc(s.extraSheet)}"></label>
  <label>Balance due (days before event)<input name="balanceDays" inputmode="numeric" value="${esc(s.balanceDays)}"></label><label>Video due (days after event)<input name="videoDays" inputmode="numeric" value="${esc(s.videoDays)}"></label><label>Album due (days after selection)<input name="albumDays" inputmode="numeric" value="${esc(s.albumDays)}"></label><label>Remind customer after (days)<input name="selectionRemind" inputmode="numeric" value="${esc(s.selectionRemind)}"></label></div>
  <h3>Commission rates (Rs.)</h3><div class="g3">${[['full','Full event'],['half','Half event'],['p30','Photo only – 30 photos'],['p100','Photo only – 100 photos'],['sheet','Album design per sheet'],['sheetMini','Mini album per sheet'],['editSilver','Photo editing – Silver'],['editGold','Photo editing – Gold'],['selection','Photo selection']].map(r=>`<label>${r[1]}<input name="r_${r[0]}" inputmode="decimal" value="${esc(s.rates[r[0]])}"></label>`).join('')}</div>
  <label>Small print on quotations<textarea name="notes">${esc(s.notes)}</textarea></label>
  <div class="row end"><button class="btn pri">Save settings</button></div></form>
  <h2>Packages</h2><table class="stack"><thead><tr><th>Name</th><th class="r">Price</th><th>Photo</th><th>Video</th><th>Album sheets</th><th>Frames</th><th>Included (one per line)</th><th></th></tr></thead><tbody>${s.packages.map((p,i)=>`<tr><td><input data-pk="${i}" data-f="name" value="${esc(p.name)}" aria-label="Name"></td><td style="width:110px"><input data-pk="${i}" data-f="price" inputmode="decimal" value="${esc(p.price)}" aria-label="Price"></td><td><input type="checkbox" data-pk="${i}" data-f="photo" ${p.photo!==false?'checked':''} aria-label="Photo"></td><td><input type="checkbox" data-pk="${i}" data-f="video" ${p.video?'checked':''} aria-label="Video"></td><td style="width:80px"><input data-pk="${i}" data-f="sheets" inputmode="numeric" value="${esc(p.sheets||'')}" aria-label="Sheets"></td><td style="width:70px"><input data-pk="${i}" data-f="frames" inputmode="numeric" value="${esc(p.frames||'')}" aria-label="Frames"></td><td><textarea data-pk="${i}" data-f="includes" rows="3" aria-label="Included">${esc(p.includes||'')}</textarea></td><td><button class="lnk" data-ca="rmpkg" data-v="${i}">Remove</button></td></tr>`).join('')}</tbody></table><button class="btn" data-ca="addpkg" style="margin-top:8px">Add package</button>
  <h2>Team</h2><p class="sm mut">Staff and freelancers. Email is used for calendar invites and for signing in from home (see the README). PIN lets them sign in on studio computers.</p>
  <table class="stack"><thead><tr><th>Name</th><th>Type</th><th>Email</th><th>Phone</th>${me().role==='owner'?'<th>PIN</th>':''}<th>Active</th></tr></thead><tbody>${(C.team||[]).map((t,i)=>`<tr><td><input data-tm="${i}" data-f="name" value="${esc(t.name)}" aria-label="Name"></td><td><select data-tm="${i}" data-f="role" aria-label="Type">${[['owner','Owner'],['staff','Staff'],['freelancer','Freelancer']].map(r=>`<option value="${r[0]}"${t.role===r[0]?' selected':''}>${r[1]}</option>`).join('')}</select></td><td><input data-tm="${i}" data-f="email" value="${esc(t.email||'')}" aria-label="Email"></td><td><input data-tm="${i}" data-f="phone" value="${esc(t.phone||'')}" aria-label="Phone"></td>${me().role==='owner'?`<td style="width:90px"><input data-tm="${i}" data-f="pin" inputmode="numeric" value="${esc(t.pin||'')}" aria-label="PIN"></td>`:''}<td><input type="checkbox" data-tm="${i}" data-f="active" ${t.active!==false?'checked':''} aria-label="Active"></td></tr>`).join('')}</tbody></table><button class="btn" data-ca="addtm" style="margin-top:8px">Add person</button>`;
}
const saveSet=ch=>put('cfg','settings',{...(C.settings||{}),...ch});

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ca]');if(!b||!G)return;const a=b.dataset.ca,id=b.dataset.id,v=b.dataset.v;
  const A={
    tab:()=>{ui.tab=v;G.render()},
    jf:()=>{ui.tab='jobs';ui.jf=v;ui.q='';G.render()},
    job:()=>jobModal(id),step:()=>stepModal(id,b.dataset.k),
    undo:()=>{const j=C.jobs.find(x=>x.id===id);if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}const st={...j.steps};delete st[b.dataset.k];put('jobs',id,{...j,steps:st,status:'active'});setTimeout(()=>jobModal(id),100)},
    newjob:()=>jobForm(null,v),editjob:()=>jobForm(id),
    jstatus:()=>{const j=C.jobs.find(x=>x.id===id);if(v==='cancelled'&&!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to cancel';return}put('jobs',id,{...j,status:v});G.closeModal()},
    adddrive:()=>addDriveModal(id),
    rmdrive:()=>{const j=C.jobs.find(x=>x.id===id);if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}const dr=(j.drives||[]).filter((_,i)=>i!==+v);put('jobs',id,{...j,drives:dr});setTimeout(()=>jobModal(id),100)},
    release:()=>{const j=C.jobs.find(x=>x.id===id);const Q=j.msgq||[];G.modal(`<h2>Held messages · ${esc(jobLabel(j))}</h2>${Q.map(m=>`<div class="card" style="margin-bottom:8px"><pre class="msg">${esc(m.text)}</pre><a class="btn ok sm" href="${esc(G.waLink(j.phone,m.text))}" target="_blank" rel="noopener">Send on WhatsApp</a></div>`).join('')}<div class="row end"><button class="btn" data-ca="clearq" data-id="${esc(j.id)}">All sent — clear the list</button></div>`)},
    clearq:()=>{const j=C.jobs.find(x=>x.id===id);put('jobs',id,{...j,msgq:[]});G.closeModal()},
    copy:async()=>{try{await navigator.clipboard.writeText(b.dataset.t);G.toast('Copied')}catch(x){G.toast('Select the text to copy')}},
    pay:()=>payModal(id),
    newquote:()=>quoteForm(),qedit:()=>quoteForm(id),qprint:()=>printQuote(id),qwa:()=>quoteWA(id),
    qbook:()=>{const q=C.quotes.find(x=>x.id===id);jobForm(null,'event',q)},
    qlost:()=>{const q=C.quotes.find(x=>x.id===id);put('quotes',id,{...q,status:'lost'})},
    drive:()=>driveModal(id),
    earn:()=>payEntry('earn'),paid:()=>payEntry('paid'),
    rmpay:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}put('pay/'+ui.who,v,null)},
    aus:()=>ausModal(v,id),
    rmaus:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}put('aus',id,null)},
    addpkg:()=>saveSet({packages:[...set().packages,{id:'p'+G.uid(),name:'New package',price:0,photo:true}]}),
    rmpkg:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}saveSet({packages:set().packages.filter((_,i)=>i!==+v)})},
    addtm:()=>put('cfg','team',{list:[...(C.team||[]),{id:'t'+G.uid(),name:'New person',role:'freelancer',active:true}]}),
    seed:seed,
    import:()=>{const d=C.imp;if(!d)return;let n=0;for(const x of d.jobs){if(C.jobs.some(j=>num(j.no)===num(x.no)))continue;put('jobs',x.id,x);const m=d.money.find(y=>y.id===x.id);if(m&&!money(x))put('money',x.id,m);n++}
      const s=set(),P=[...s.packages];for(const p of d.packages||[])if(!P.some(q=>q.id===p.id))P.push(p);saveSet({packages:P,jobFloor:Math.max(num(s.jobFloor),num(d.jobFloor))});G.toast(n+' jobs imported')}
  };
  if(A[a]){e.preventDefault();A[a]()}
});
document.addEventListener('input',e=>{const t=e.target;if(!G)return;
  if(t.id==='cq'){ui.q=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{G.render();const n=$q('#cq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},300)}
  if(t.id==='dq'){ui.dq=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{G.render();const n=$q('#dq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},300)}
});
document.addEventListener('change',e=>{const t=e.target;if(!G)return;
  if(t.id==='pw'){ui.who=t.value;G.render();return}
  if(t.dataset.ch==='hold'){const j=C.jobs.find(x=>x.id===t.dataset.id);put('jobs',j.id,{...j,hold:t.checked});G.toast(t.checked?'Messages on hold':'Messages will be sent again');return}
  if(t.dataset.ch==='notes'){const j=C.jobs.find(x=>x.id===t.dataset.id);put('jobs',j.id,{...j,notes:t.value.trim()});return}
  if(t.dataset.pk!=null){const i=+t.dataset.pk,f=t.dataset.f;const P=set().packages.map((p,k)=>k===i?{...p,[f]:t.type==='checkbox'?t.checked:['price','sheets','frames'].includes(f)?num(t.value):t.value,album:f==='sheets'?num(t.value)>0:p.album}:p);saveSet({packages:P});return}
  if(t.dataset.tm!=null){const i=+t.dataset.tm,f=t.dataset.f;put('cfg','team',{list:C.team.map((x,k)=>k===i?{...x,[f]:t.type==='checkbox'?t.checked:t.value.trim()}:x)});return}
});
document.addEventListener('submit',e=>{if(e.target.id!=='ccfset')return;e.preventDefault();const f=new FormData(e.target),g=k=>String(f.get(k)||'').trim();
  const r={};for(const k of Object.keys(DEF.rates))r[k]=num(g('r_'+k));
  saveSet({name:g('name'),legal:g('legal'),address:g('address'),phone:g('phone'),whatsapp:g('whatsapp'),jobFloor:num(g('jobFloor')),advance:{type:'fixed',amt:num(g('advAmt')),pct:num(g('advPct'))},extraSheet:num(g('extraSheet')),balanceDays:num(g('balanceDays')),videoDays:num(g('videoDays')),albumDays:num(g('albumDays')),selectionRemind:num(g('selectionRemind')),rates:r,notes:g('notes')});G.toast('Saved')});

/* ---------- starter data ---------- */
async function seed(e){
  if(C.jobs.length||C.settings){G.toast('CCF already has data');return}
  try{const d=await (await fetch('data/ccf-seed.json',{cache:'no-store'})).json();
    put('cfg','settings',d.settings);put('cfg','team',{list:d.team});
    for(const x of d.drives)put('drives',x.id,x);
    for(const x of d.jobs){const id=x.id;put('jobs',id,x)}
    for(const x of d.aus)put('aus',x.id,x);
    G.toast('Candid Cine Frame data loaded');}catch(x){G.toast('Could not load: '+x.message)}
}

/* ---------- public ---------- */
return{start,tabs,view,strip,ui,
  team:()=>team().filter(t=>t.role!=='freelancer'&&t.pin),
  member:id=>(C.team||[]).find(t=>t.id===id),
  memberByEmail:em=>(C.team||[]).find(t=>t.email&&t.email.toLowerCase()===String(em||'').toLowerCase()),
  loaded:()=>C.loaded,
  reopen:()=>{if(ui.open&&document.querySelector('#modal.on')&&document.querySelector('#sheet .wf'))jobModal(ui.open)}};
})();
