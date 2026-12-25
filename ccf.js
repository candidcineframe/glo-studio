/* Candid Cine Frame (GLO STUDIO Pvt Ltd) — events, workflow, drives, commissions, quotations.
   Runs inside GLO Studio (app.js). Data lives under co/ccf/ in the same database. */
window.CCF=(()=>{
let G=null;               // helpers from app.js
const B='co/ccf/';
const C={reads:[],settings:null,team:[],quotes:[],jobs:[],money:[],drives:[],aus:[],pay:{},exp:[],chat:[],presence:[],todo:[],mail:[],oldorders:[],voice:[],notice:[],imports:[],loaded:false};
const ui={tab:'home',more:false,srch:false,ch:'',ptab:'cust',pdate:null,jf:'active',q:'',dq:'',month:null,who:null};
let started=false;

/* ---------- defaults ---------- */
const DEF={name:'CANDID CINE FRAME',legal:'GLO STUDIO (Pvt) Ltd',tag:'Photography · Videography',address:'118A, Galle Road, Wellawatte, Colombo 06',phone:'+94 77 300 0873',whatsapp:'',email:'',jobFloor:720,quoteFloor:0,
  advance:{type:'fixed',amt:50000,pct:50},extraSheet:1000,balanceDays:14,videoDays:60,albumDays:60,selectionRemind:14,
  rates:{full:15000,half:7500,p30:7500,p100:10000,sheet:400,sheetMini:300,editSilver:5000,editGold:10000,selection:5000},
  packages:[],notes:'',invoiceFloor:221,invoiceBank:''};
const ALBUMS=[['Album 12×28 + binding (15 sheets)',52500],['Album box (12×28)',5000],['Album extra page 12×28',2500],['Album 10×24 + binding (15 sheets)',48000],['Album box (10×24)',5000],['Album extra page 10×24',2200],['Album 8×20 + binding (15 sheets)',40000],['Album box (8×20)',5000],['Album extra page 8×20',1800],['Mini album 5×12 + binding (15 sheets)',15000],['Mini album extra page 5×12',1000],['Book album + binding (20 sheets)',50000],['Book album extra page',2000]];
const albumList=()=>set().albumPrices||ALBUMS;
const set=()=>{const s=C.settings||{};return{...DEF,...s,advance:{...DEF.advance,...(s.advance||{})},rates:{...DEF.rates,...(s.rates||{})},packages:s.packages||[]}};
const team=()=>(C.team||[]).filter(t=>t.active!==false);
const tname=id=>{if(!id)return'';if(id==='client')return'Client (gallery)';const t=(C.team||[]).find(x=>x.id===id);return t?t.name:id};
const me=()=>G.me();
const mgr=()=>{const m=me();return m&&(m.role==='owner'||m.role==='accountant')};
const chkNames=(o='Owner')=>[o,...(set().stepCheckers||['prakash','harishanth']).map(i=>tname(i)).filter(x=>x&&x!=='—')].join(', ');
const canChk=()=>{const m=me();return !!m&&(mgr()||(set().stepCheckers||['prakash','harishanth']).includes(m.id))};
const toChkPay=j=>{const m=C.money&&C.money.find(x=>x.id===j.id);return m?(m.pays||[]).filter(p=>p&&p.chk).length:0};
const toChk=j=>Object.values(j.steps||{}).filter(s=>s&&s.chk).length+toChkPay(j);
const ctr=()=>!mgr()&&!!(window.GLOAPP&&GLOAPP.isCounterNow&&GLOAPP.isCounterNow());const bk=()=>mgr()||ctr();
const ctrInto=m=>m==='Cash'?'gdcash':m==='Card'?'gd':'ccf';
const restricted=()=>{const m=me();return!!(m&&m.co==='ccf')&&!mgr()};

/* ---------- data ---------- */
function apply(coll,id,data){
  if(coll==='cfg'){if(id==='settings')C.settings=data;if(id==='team')C.team=data?data.list||[]:[];if(id==='dash')C.dash=data?data.list||[]:[];if(window.WIN){if(id==='look')WIN.got('ccf',data&&data.list||[]);if(id==='window')WIN.got('ccf',null,data&&data.list||[])}return}
  if(coll.startsWith('pay/')){const sid=coll.slice(4);const a=C.pay[sid]=C.pay[sid]||[];const i=a.findIndex(x=>x.id===id);if(data===null){if(i>=0)a.splice(i,1)}else if(i>=0)a[i]={...data,id};else a.push({...data,id});return}
  const a=C[coll];if(!a)return;const i=a.findIndex(x=>x.id===id);
  if(data===null){if(i>=0)a.splice(i,1)}else if(i>=0)a[i]={...data,id};else a.push({...data,id});
}
function put(coll,id,data){const d=data===null?null:JSON.parse(JSON.stringify(data));if(d)delete d.id;const pv=(coll.startsWith('pay/')?C.pay[coll.slice(4)]:C[coll]);const was=Array.isArray(pv)?pv.find(x=>x.id===id):null;const prev=was?JSON.parse(JSON.stringify(was)):null;apply(coll,id,d);if(window.LOGW)LOGW.put('ccf',coll,id,prev,d);if(window.MLOG){MLOG.local('ccf',coll,id,prev,d);if(coll==='exp'||coll==='aus')MLOG.tell(coll,prev,d)}G.schedule();G.writeRaw(B+coll+'/'+id,d,prev?(({id:_i,...r})=>r)(prev):undefined)}
function sub(coll,cb){G.Store.subscribe(B+coll,null,cb)}
function start(api){
  G=api;if(started)return;started=true;if(window.WIN)WIN.use('ccf',(id,list)=>{G.writeRaw(B+'cfg/'+id,{list});G.schedule()});
  sub('cfg',L=>{for(const d of L){if(d.id==='settings')C.settings=d;if(d.id==='team')C.team=d.list||[];if(d.id==='leave')C.leave=d.list||[];if(d.id==='dash')C.dash=d.list||[];if(d.id==='dashnote')C.dashnote=d.list||[];if(window.WIN&&d.id==='look')WIN.got('ccf',d.list||[]);if(window.WIN&&d.id==='window')WIN.got('ccf',null,d.list||[])}C.loaded=true;subPay();G.schedule()});
  for(const c of ['jobs','drives','chat','presence','reads'])sub(c,L=>{C[c]=L;if(c==='chat'){chatNotify();liveChat()}if(c==='chat'||c==='reads')popCheck();G.schedule()});
  if(!G.restrictedSid()){for(const c of ['quotes','money','aus','exp','todo','mail','oldorders'])sub(c,L=>{C[c]=L;G.schedule()})}
  setInterval(()=>presence('beat'),5*60000);if(G.restrictedSid())setTimeout(()=>presence('in'),3000);
  setTimeout(()=>{if(!C.loaded){C.loaded=true;G.schedule()}},6000);
  linkStart();if(window.COUPLES)COUPLES.start(G);
  if(window.GAL)GAL.start(G,galApi);
  if(window.SHARE)SHARE.start(G,{set,saveSet:ch=>saveSet(ch),put,sub,mgr});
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
function moneyTotal(j,m){m=m||money(j);if(!m)return 0;return num(m.total)-num(m.pkgDisc)+G.sum(m.extras||[],x=>x.amt)+extraSheets(j)*num(set().extraSheet)-num(m.disc)}
const canInv=()=>{const m=me();if(!m)return false;if(m.role==='owner')return true;return(set().invEditors||[]).includes(m.id)};
const fmtN=n=>num(n).toLocaleString('en-LK');
function invEdit(id){const j=C.jobs.find(x=>x.id===id);if(!j)return;if(!canInv()){G.toast('Only the owner (or someone he allows) can change prices');return}
  const m0=money(j)||{total:0,pays:[],extras:[]},p=pkgById(j.pkg);
  const L=[{pkg:true,desc:m0.pkgName||(p?p.name:(j.title||'Package')),qty:1,rate:num(m0.total)||'',disc:num(m0.pkgDisc)||''},...(m0.extras||[]).map(x=>({desc:x.desc||'',qty:x.qty!=null?num(x.qty):1,rate:x.rate!=null?num(x.rate):num(x.amt),disc:num(x.disc)||'',more:x.pkg?{pkg:x.pkg,incl:x.incl||''}:null}))];
  const PRE=[['Extra hour',num(set().extraHour)],['Transport',''],['Drone',''],['Extra photographer',''],['Extra videographer',''],['Extra frame',''],['Extra album sheets',num(set().extraSheet)],...(j.kind==='out'?ALBUM_ONLY:[]),['Other item','']];
  const lineT=x=>num(x.qty)*num(x.rate)-num(x.disc);
  const tot=()=>{L.forEach((x,i)=>{const e=$q('#ilt'+i);if(e)e.textContent=rs(lineT(x))});const sub=G.sum(L,lineT),xs=extraSheets(j)*num(set().extraSheet),d=num($q('#ivd').value),t=sub+xs-d;
    $q('#ivt').innerHTML=`Lines ${rs(sub)}${xs?` + ${extraSheets(j)} extra album sheets ${rs(xs)}`:''}${d?` − discount ${rs(d)}`:''} = <b>Total ${rs(t)}</b> · paid ${rs(moneyPaid(m0))} · balance <b>${rs(t-moneyPaid(m0))}</b>`};
  const draw=()=>{$q('#ivl').innerHTML=L.map((x,i)=>`<tr><td><input data-il="${i}" data-f="desc" value="${esc(x.desc)}" placeholder="Description"${x.pkg?' style="font-weight:700"':''}></td><td><input data-il="${i}" data-f="qty" inputmode="decimal" value="${esc(x.qty)}" style="width:64px"></td><td><input data-il="${i}" data-f="rate" inputmode="decimal" value="${esc(x.rate)}" style="width:110px" placeholder="0"></td><td><input data-il="${i}" data-f="disc" inputmode="decimal" value="${esc(x.disc)}" style="width:96px" placeholder="0"></td><td class="r nw" id="ilt${i}">${rs(lineT(x))}</td><td>${x.pkg?'':`<button class="btn sm" data-ca="ildel" data-v="${i}" aria-label="Remove line">×</button>`}</td></tr>`).join('');tot()};
  G.modal(`<h2>Invoice · ${esc(jobLabel(j))}</h2><p class="sm mut">Change anything for this client: description, quantity, rate, discount. Add or remove lines. Your saved packages stay the same.</p>
  <div style="overflow:auto"><table class="ivt"><thead><tr><th>Description</th><th>Qty</th><th>Rate (Rs.)</th><th>Discount (Rs.)</th><th class="r">Amount</th><th></th></tr></thead><tbody id="ivl"></tbody></table></div>
  <div class="row" style="flex-wrap:wrap;margin:8px 0">${PRE.map((x,i)=>`<button class="btn sm" data-ca="iladd" data-v="${i}">+ ${esc(x[0])}</button>`).join('')}<select id="ilalb" style="max-width:260px" aria-label="Add album"><option value="">+ Album / box / extra page…</option>${albumList().map((x,i)=>`<option value="${i}">${esc(x[0])} · ${rs(x[1])}</option>`).join('')}</select></div>
  <div class="g2"><label>Discount on the whole invoice (Rs.)<input id="ivd" inputmode="decimal" value="${esc(num(m0.disc)||'')}" placeholder="0"></label><label>Note on the invoice<input id="ivn" value="${esc(m0.invNote||'')}" placeholder="e.g. Special price for the family"></label></div>
  <div class="hint" id="ivt"></div>${j.album?`<label class="ck" style="margin:8px 0"><input type="checkbox" id="ivfin"${(m0.final)?' checked':''}> <b>Bill is final</b> – customer approved the design, final sheets confirmed (needed before sending to print)</label>`:''}<div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ivgo">Save invoice</button></div>`);
  draw();const sh=$q('#sheet');
  $q('#ilalb').onchange=e=>{const x=albumList()[+e.target.value];e.target.value='';if(!x)return;L.push({desc:x[0],qty:1,rate:x[1],disc:''});draw()};
  sh.oninput=e=>{const t=e.target;if(t.dataset.il!=null){L[+t.dataset.il][t.dataset.f]=t.value;tot()}if(t.id==='ivd')tot()};
  sh.onclick=e=>{const b=e.target.closest('[data-ca]');if(!b)return;const a=b.dataset.ca;if(a!=='iladd'&&a!=='ildel')return;e.stopPropagation();if(a==='iladd'){const x=PRE[+b.dataset.v];L.push({desc:x[0]==='Other item'?'':x[0],qty:1,rate:x[1]||'',disc:''})}else L.splice(+b.dataset.v,1);draw();const ins=document.querySelectorAll('#ivl input[data-f="desc"]');if(a==='iladd'&&ins.length)ins[ins.length-1].focus()};
  $q('#ivgo').onclick=()=>{const m=money(j)||m0,pk=L[0];const ex=L.slice(1).filter(x=>String(x.desc).trim()||num(x.rate)).map(x=>({desc:String(x.desc).trim()||'Extra',qty:num(x.qty)||1,rate:num(x.rate),disc:num(x.disc),amt:lineT({...x,qty:num(x.qty)||1}),...(x.more||{})}));
    const nmv={...m,pays:m.pays||[],total:num(pk.rate),pkgName:String(pk.desc).trim(),pkgDisc:num(pk.disc),extras:ex,disc:num($q('#ivd').value),invNote:$q('#ivn').value.trim(),edited:G.nowISO(),editedBy:me().id,...($q('#ivfin')?{final:$q('#ivfin').checked,...($q('#ivfin').checked&&!m.final?{finalTs:G.nowISO(),finalBy:me().id}:{})}:{})};
    const was=moneyTotal(j,m),now=moneyTotal(j,nmv);
    put('money',j.id,nmv);
    if(!(me()&&me().role==='owner')){const ch=[];
      if(was!==now)ch.push('total '+rs(was)+' \u2192 '+rs(now));
      if(num(m.total)!==num(pk.rate))ch.push('package '+rs(num(m.total))+' \u2192 '+rs(num(pk.rate)));
      if(num(m.disc)!==num($q('#ivd').value))ch.push('discount '+rs(num(m.disc))+' \u2192 '+rs(num($q('#ivd').value)));
      if((m.extras||[]).length!==ex.length)ch.push('extra lines '+(m.extras||[]).length+' \u2192 '+ex.length);
      if(nmv.final&&!m.final)ch.push('bill marked FINAL');
      if(ch.length)notifyOwner('\u270e '+me().name+' changed the bill for '+jobLabel(j)+': '+ch.join(' \u00b7 ')+'\nBalance now '+rs(now-moneyPaid(nmv)),true);}
    G.closeModal();G.toast('Invoice saved');setTimeout(()=>jobModal(j.id),100)}}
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
  qc:{l:'Received from printer · quality checked',t:'album'},
  albumDone:{l:'Album delivered',t:'album'},
  vedit:{l:'Video edited',t:'video'},
  vpreview:{l:'Video preview sent',t:'video'},
  vfinal:{l:'Corrections done & exported',t:'video'},
  vdelivered:{l:'Video delivered',t:'video'}};
function tracks(j){
  if(j.kind==='out')return[['Album',['received','selected','design','preview','confirmed','printing','qc','albumDone']]];
  const T=[['Event',['shot','backup','backup2']]];
  if(j.photo!==false)T.push(['Photos',j.album?['notified','selected','edited','design','preview','confirmed','printing','qc','albumDone']:['notified','selected','edited','pdeliver']]);
  if(j.video)T.push(['Video',['vedit','vpreview','vfinal','vdelivered']]);
  return T;
}
const done=(j,k)=>!!(j.steps&&j.steps[k]);
const nextOf=(j,list)=>list.find(k=>!done(j,k));
function allDone(j){return tracks(j).every(([,L])=>L.every(k=>done(j,k)))}
function videoDue(j){if(j.video&&j.vpromise)return j.vpromise;const d=lastDate(j);return j.video&&d?addD(d,set().videoDays):''}
function albumDue(j){if(j.album&&j.apromise)return j.apromise;const s=(j.steps||{}).selected;return j.album&&s?addD(G.dkey(s.ts),set().albumDays):''}
/* promised delivery dates (job.vpromise / job.apromise, YYYY-MM-DD). Rebuilt 15 Dec 2026: the 12 Dec commit called promiseCard() but never saved it, so CCF Home and Jobs stopped loading for the owner. */
function promises(){const t=today(),wk=addD(t,-7),R=[];
  for(const j of C.jobs){if(j.status==='cancelled')continue;
    if(j.video&&j.vpromise){const dn=done(j,'vdelivered'),dt=dn?G.dkey(j.steps.vdelivered.ts||t):'';if(!dn||dt>=wk)R.push({j,k:'Video',date:j.vpromise,note:j.vpromiseNote||'',dn})}
    if(j.album&&j.apromise){const dn=done(j,'albumDone'),dt=dn?G.dkey(j.steps.albumDone.ts||t):'';if(!dn||dt>=wk)R.push({j,k:'Album',date:j.apromise,note:j.apromiseNote||'',dn})}}
  return R.sort((a,b)=>(a.dn-b.dn)||a.date.localeCompare(b.date))}
function promiseTone(x){const t=today();if(x.dn)return['var(--grn)','✓ delivered'];if(x.date<t)return['var(--red)','late'];if(x.date<=addD(t,3))return['var(--amb)',x.date===t?'due today':x.date===addD(t,1)?'due tomorrow':'due in '+Math.round((new Date(x.date)-new Date(t))/864e5)+' days'];return['var(--mut)','due '+G.fmtD(x.date)]}
function promiseRows(){return promises().map(x=>{const [c,l]=promiseTone(x);return`<div class="row sm" data-ca="job" data-id="${esc(x.j.id)}" role="button" tabindex="0" title="Open the job" style="border-left:4px solid ${c};padding:4px 8px;margin:4px 0;cursor:pointer"><b style="width:62px">${G.fmtD(x.date)}</b><span style="flex:1">${esc(x.k)} · <button class="lnk" data-ca="job" data-id="${esc(x.j.id)}">${esc(jobLabel(x.j))}</button>${x.note?` <span class="mut">· ${esc(x.note)}</span>`:''}</span><b style="color:${c}">${esc(l)}</b>${(()=>{const k=x.k==='Video'?'vdelivered':'albumDone',st=x.j.steps||{},ln=x.k==='Video'&&!x.dn&&(st.vfinal||st.vpreview);return(ln?` <span style="color:var(--amb)">🔗 ${st.vfinal?'final':'preview'} link sent</span>`:'')+(x.dn?` <button class="lnk" data-ca="stepedit" data-id="${esc(x.j.id)}" data-k="${k}">Edit</button>`:` <button class="btn sm" data-ca="step" data-id="${esc(x.j.id)}" data-k="${k}">Mark done</button>`)})()}</div>`}).join('')}
function promiseCard(){const r=promiseRows();return r?`<div class="card" style="margin-bottom:12px"><h3 style="margin-top:0">⏰ Promised deliveries</h3>${r}</div>`:''}
function flags(j){
  const f=[];if(j.status!=='active')return f;const t=today();if(toChk(j))f.push(['soon','⚠ '+toChk(j)+' to confirm']);for(const[k,p,dk]of[['Video','vpromise','vdelivered'],['Album','apromise','albumDone']]){const d=j[p];if(!d||done(j,dk))continue;if(d<t)f.push(['late',k+' promised '+G.fmtD(d)+' – late']);else if(d<=addD(t,1))f.push(['soon',k+' due '+(d===t?'today':'tomorrow')])}
  if(j.imported){const w=[...f];const n0=(j.steps||{}).notified;if(n0&&!done(j,'selected'))w.push(['wait','Waiting selection since '+G.fmtDY(G.dkey(n0.ts))]);const p0=(j.steps||{}).preview;if(p0&&!done(j,'confirmed'))w.push(['wait','Waiting confirmation since '+G.fmtDY(G.dkey(p0.ts))]);if(!w.length)w.push(['soon','Imported – check steps']);return w}
  const vd=videoDue(j);if(vd&&!j.vpromise&&!done(j,'vdelivered')&&vd<t)f.push(['late','Video late']);
  const ad=albumDue(j);if(ad&&!j.apromise&&!done(j,'albumDone')&&ad<t)f.push(['late','Album late']);
  if(j.kind!=='out'&&lastDate(j)&&lastDate(j)<t&&!done(j,'backup'))f.push(['late','No backup']);
  if(done(j,'backup')&&!done(j,'backup2')&&j.kind!=='out')f.push(['soon','Only 1 copy']);
  {const bw=bkWhat(j);if(done(j,'backup')&&bw==='photo'&&j.video)f.push(['late','Video not backed up']);if(done(j,'backup')&&bw==='video'&&j.photo)f.push(['late','Photos not backed up'])}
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
function sendMsg(j,k,text,back){
  if(!text||!j.phone)return;
  if(j.hold){put('jobs',j.id,{...j,msgq:[...(j.msgq||[]),{ts:G.nowISO(),step:k,text}]});G.toast('Message kept on hold');return}
  G.modal(`<h2>Tell the customer</h2><pre class="msg">${esc(text)}</pre><div class="row"><a class="btn ok" href="${esc(G.waLink(j.phone,text))}" target="_blank" rel="noopener">Send on WhatsApp</a><button class="btn" data-ca="copy" data-t="${esc(text)}">Copy text</button>${back?`<button class="btn pri" data-ca="job" data-id="${esc(j.id)}">← Back to job</button>`:'<button class="btn" data-a="close">Not now</button>'}</div>`);
  if(back){const a=document.querySelector('#sheet a.btn.ok');if(a)a.addEventListener('click',()=>setTimeout(()=>jobModal(j.id),400))}
}


function planToday(sid){if(!sid)return'';const d=G.todayK(),ch='dm~'+[sid,'vasanth'].sort().join('~');const ask=C.chat.filter(x=>x.ch===ch&&x.plan&&G.dkey(x.ts)===d).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)))[0];if(!ask)return null;return C.chat.filter(x=>x.ch===ch&&x.from===sid&&x.ts>ask.ts&&G.dkey(x.ts)===d).sort((a,b)=>String(a.ts).localeCompare(String(b.ts))).map(x=>x.text).filter(Boolean).join(' · ')}
function planLine(sid){const p=planToday(sid);if(p===null)return'';return p?`<div class="sm" style="margin-top:4px;padding:6px 8px;border-radius:8px;background:var(--golds)">🗣 <b>Today's plan:</b> ${esc(p.slice(0,300))}</div>`:'<div class="sm" style="margin-top:4px;color:var(--amb)">🗣 Has not answered today\'s “what are you working on?” yet</div>'}
/* Working now (Candid Cine Frame team only — GLO Digital counter staff have their own page) */
const NOW_OWN={notified:'photo',received:'photo',edited:'photo',pdeliver:'photo',design:'album',preview:'album',printing:'album',qc:'album',albumDone:'album',vedit:'video',vpreview:'video',vfinal:'video',vdelivered:'video'};
const NOW_WAIT={selected:'customer selection',confirmed:'customer confirmation'};
function pbar(d,t){const p=t?Math.round(d*100/t):0;return`<div style="height:8px;background:#eee;border-radius:6px;margin:6px 0 2px;overflow:hidden"><div style="height:100%;width:${p}%;background:var(--goldf)"></div></div><div class="sm mut">${d} of ${t} done today${t?' · '+p+'%':''}</div>`}
function vNow(){const d=G.todayK(),now=Date.now();
  const P={};const get=id=>P[id]||(P[id]={now:[],next:[],done:[]});
  const jl=j=>`<b>${esc(String(j.no||''))}</b> ${esc(j.title||j.client||'')}`;
  for(const j of C.jobs){
    for(const e of(j.events||[]))for(const c of(e.crew||[]))if(c.who){if(e.date===d)get(c.who).now.push('📸 '+jl(j)+' · '+esc(e.name||'event')+' today');else if(e.date>d&&e.date<=G.dkey(new Date(now+7*864e5).toISOString()))get(c.who).next.push('📸 '+jl(j)+' · '+esc(e.name||'event')+' '+G.fmtD(e.date))}
    for(const l of(j.log||[]))if(l.by&&G.dkey(l.ts)===d&&STEPS[l.s])get(l.by).done.push({ts:l.ts,t:jl(j)+' · '+esc(STEPS[l.s].l)});
    if(j.status!=='active')continue;
    for(const[,Lx]of tracks(j)){const k=Lx.find(x=>!(j.steps||{})[x]);if(!k||NOW_WAIT[k])continue;const role=NOW_OWN[k];if(!role)continue;const who=(j.team||{})[role]||'_none';
      const prev=Lx[Lx.indexOf(k)-1],since=prev&&(j.steps||{})[prev]?Math.round((now-new Date(j.steps[prev].ts))/864e5):null;
      const line=jl(j)+' · '+esc(STEPS[k].l)+(since!=null?` <span class="${since>14?'':'mut'}" style="${since>14?'color:var(--red);font-weight:700':''}">· waiting ${since} d</span>`:'');
      if(who==='_none')get(who).now.push({s:since==null?-1:since,t:line+' · <span class="mut">'+role+'</span>'+(me()&&me().role!=='owner'?` <button class="btn sm" data-ca="takejob" data-id="${esc(j.id)}" data-k="${role}">I'll take it</button>`:'')});else(since!=null?get(who).now:get(who).next).push(line)}}
  for(const t of(C.todo||[]))if(!t.done)for(const m of team())if(m.name&&String(t.text).toLowerCase().includes(m.name.toLowerCase().split(' ')[0]))get(m.id).next.push('📝 '+esc(String(t.text).slice(0,90)));
  const sec=(ic,tt,L,col)=>`<div style="margin-top:8px"><div class="sm" style="font-weight:700;color:${col}">${ic} ${tt} (${L.length})</div>${L.length?L.slice(0,12).map(x=>`<div class="sm" style="padding:2px 0 2px 18px">${x}</div>`).join('')+(L.length>12?`<div class="sm mut" style="padding-left:18px">+${L.length-12} more</div>`:''):'<div class="sm mut" style="padding-left:18px">—</div>'}</div>`;
  const M=team().filter(m=>m.role!=='owner'&&(mgr()||(me()&&m.id===me().id))).map(m=>({m,...get(m.id)}));
  const tot=k=>M.reduce((n,r)=>n+r[k].length,0);
  const NA=get('_none').now.sort((a,b)=>b.s-a.s);
  return`<h2 style="margin-top:0">Candid Cine Frame · working now</h2><p class="sm mut">Only Candid Cine Frame jobs and team. GLO Digital counter staff are under GLO Digital → Team → Working now.</p>
  <div class="row" style="gap:10px;margin-bottom:12px;flex-wrap:wrap">${[['working on',tot('now'),'var(--gold)'],['up next',tot('next'),'var(--mut)'],['done today',tot('done'),'var(--grn)']].map(([l,n,c])=>`<div class="card" style="flex:1;min-width:120px;text-align:center"><div style="font-size:26px;font-weight:800;color:${c}">${n}</div><div class="sm mut">${l}</div></div>`).join('')}</div>
  ${NA.length?`<details class="card" style="border-left:5px solid var(--amb);margin-bottom:12px" open><summary><b>⏳ Waiting – anyone can take it (${NA.length})</b> <span class="sm mut">— press “I'll take it”, or open the job → Edit → Who does what</span></summary>${NA.slice(0,40).map(x=>`<div class="sm" style="padding:2px 0 2px 18px">${x.t}</div>`).join('')}${NA.length>40?`<div class="sm mut">+${NA.length-40} more</div>`:''}</details>`:''}<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px">${M.map(r=>{const dn=r.done.sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));const idle=!dn.length;
    return`<div class="card" style="border-left:5px solid ${idle?'var(--amb)':'var(--grn)'}"><div class="row"><b style="font-size:16px">${esc(r.m.name)}</b><span class="sp"></span><span class="sm mut">${esc(r.m.role||'')}</span></div>${planLine(r.m.id)}${pbar(dn.length,dn.length+r.now.length)}${idle?'<div class="sm" style="color:var(--amb);font-weight:700">Nothing ticked in the app today</div>':''}
    ${sec('●','Working on',r.now,'var(--gold)')}${sec('○','Up next',r.next,'var(--mut)')}${sec('✓','Done today',dn.map(x=>G.fmtDT(x.ts).split(' ').pop()+' · '+x.t),'var(--grn)')}</div>`}).join('')}</div>`;
}
/* ---------- views ---------- */
function tabs(){
  const n=unread();
  const L=[['home','Home'],['jobs','Jobs'],['cal','Calendar']];
  if(mgr())L.push(['quotes','Quotations'],['money','Payments']);
  L.push(['now','Working now']);L.push(['gal','Galleries'],['drives','Drives'],['chat','Chat'+(n?' ('+n+')':'')]);if(window.OFG&&OFG.on()&&GW.can('mail'))L.push(['mail','Email']);{const ct=window.COUPLES&&COUPLES.tab();if(ct)L.push(ct)}L.push(['pay',mgr()?'Commissions':'My pay']);if(window.IDEAS)L.push(['ideas','Ideas']);
  if(mgr())L.push(['team','Team'],['set','Settings']);
  return L;
}
function view(){
  if(!C.loaded)return'<p class="mut">Loading Candid Cine Frame…</p>';
  if(!C.settings&&!C.jobs.length)return mgr()?`<div class="empty"><img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame" style="max-width:260px;border-radius:12px"><h2>Set up Candid Cine Frame</h2><p class="mut">Loads the 2026–27 packages, commission rates, team, your drives (01–05, WD), jobs 689–720 from the file-management sheet, the old jobs waiting for selection or confirmation, and the Austriya ledger.</p><button class="btn pri big" data-ca="seed">Load CCF starter data</button></div>`:'<div class="empty">Candid Cine Frame is not set up yet. Ask the owner.</div>';
  if(!tabs().find(t=>t[0]===ui.tab.replace(/^aus$/,'money')))ui.tab='home';if(ui.tab==='aus'){ui.tab='money';ui.ptab='sup'}
  return({couples:()=>COUPLES.view(),ideas:()=>window.IDEAS?IDEAS.view():'',gal:()=>window.GAL?GAL.view():'',home:vHome,jobs:vJobs,cal:vCal,quotes:vQuotes,money:vMoney,drives:vDrives,chat:vChat,mail:()=>OFG.mailView(),pay:vPay,team:vTeamC,set:vSet,now:vNow})[ui.tab]();
}
function strip(){
  const A=C.jobs.filter(j=>j.status==='active');let late=0,wait=0,soon=0,one=0;
  for(const j of A)for(const[f]of flags(j)){if(f==='late')late++;else if(f==='wait')wait++;}
  const t=today(),wk=addD(t,7);soon=A.filter(j=>evDates(j).some(d=>d>=t&&d<=wk)).length;one=A.filter(j=>done(j,'backup')&&!done(j,'backup2')).length;
  return`<button class="chip ${late?'c-red':'c-gry'}" data-ca="jf" data-v="late">● ${late} late</button><button class="chip c-amb" data-ca="jf" data-v="week"><span>● ${soon}<span class="xl"> event${soon===1?'':'s'}</span> this week</span></button><button class="chip c-gry" data-ca="jf" data-v="waiting"><span>${wait} waiting<span class="xl"> on customer</span></span></button>${one?`<button class="chip c-gold" data-ca="jf" data-v="onecopy"><span>${one} with<span class="xl"> only</span> 1 backup</span></button>`:''}`;
}
const JF4=['active','week','waiting','late'];
const bkWhat=j=>((j.steps||{}).backup||{}).what||'both';
const JF=[['active','Active'],['upcoming','Upcoming'],['week','This week'],['backup','Needs backup'],['onecopy','1 backup only'],['waiting','Waiting on customer'],['photo','Photos & albums'],['video','Video'],['late','Late'],['imported','Old / imported'],['tochk','⚠ To confirm'],['done','Completed'],['all','All']];
function vJobs(){
  const t=today(),wk=addD(t,7),q=ui.q.trim().toLowerCase();
  let L=C.jobs.slice();
  const F={active:j=>j.status==='active'&&!allDone(j),upcoming:j=>j.status==='active'&&firstDate(j)>=t,week:j=>j.status==='active'&&evDates(j).some(d=>d>=t&&d<=wk),backup:j=>j.status==='active'&&j.kind!=='out'&&lastDate(j)&&lastDate(j)<=t&&!done(j,'backup'),onecopy:j=>j.status==='active'&&done(j,'backup')&&!done(j,'backup2'),waiting:j=>flags(j).some(f=>f[0]==='wait'),
    photo:j=>j.status==='active'&&tracks(j).some(([n,Lx])=>n!=='Video'&&n!=='Event'&&nextOf(j,Lx)),video:j=>j.status==='active'&&j.video&&!done(j,'vdelivered'),late:j=>flags(j).some(f=>f[0]==='late'),imported:j=>j.imported&&j.status==='active',tochk:j=>toChk(j)>0,done:j=>j.status==='done'||allDone(j),all:()=>true}[ui.jf]||(()=>true);
  if(q)L=L.filter(j=>[j.no,j.title,j.client,j.phone,(j.events||[]).map(e=>e.venue+' '+e.name).join(' ')].join(' ').toLowerCase().includes(q));else L=L.filter(F);
  L.sort((a,b)=>ui.jf==='upcoming'||ui.jf==='week'?firstDate(a).localeCompare(firstDate(b)):(firstDate(b)||'').localeCompare(firstDate(a)||''));
  const imp=pendingImports();
  return`${mgr()?promiseCard():''}<div class="jleg sm"><span><i style="background:var(--grn)"></i>Done</span><span><i style="background:var(--goldf)"></i>Next step (to do)</span><span><i style="background:var(--line)"></i>Not yet</span><span>· Tap <b>Mark: …</b> when a step is finished</span></div>${imp.length?`<div class="card" style="background:var(--golds);margin-bottom:12px">${imp.map(d=>`<div class="row"><b>Ready to import: ${esc(d.label)}</b><span class="sp"></span><button class="btn pri" data-ca="import" data-v="${esc(d.file)}">Import now</button></div>`).join('')}<div class="sm mut">Jobs, payments and bills that already exist are skipped.</div></div>`:''}<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Jobs</h1><span class="sp"></span>${ui.srch||ui.q?`<input id="cq" type="search" placeholder="Job no., name, phone, venue" value="${esc(ui.q)}" style="flex:0 1 260px" aria-label="Search jobs">`:`<button class="btn" data-ca="srch" aria-label="Search">🔍</button>`}<button class="btn" data-ca="aipaste">📋 Paste from AI</button><button class="btn pri" data-ca="newjob">+ New job</button></div>${aiPendingCard()}
  <div class="sub">${JF.filter(f=>JF4.includes(f[0])).map(f=>`<button class="tab${ui.jf===f[0]?' on':''}" data-ca="jf" data-v="${f[0]}">${f[1]}</button>`).join('')}<select id="jfmore" aria-label="More filters" style="min-height:36px;max-width:170px"><option value="">More…</option>${JF.filter(f=>!JF4.includes(f[0])).map(f=>`<option value="${f[0]}"${ui.jf===f[0]?' selected':''}>${f[1]}</option>`).join('')}</select></div>
  ${L.length?`<div class="jobs">${L.slice(0,150).map(card).join('')}</div>${L.length>150?'<p class="mut sm">Showing 150. Search to find others.</p>':''}`:'<div class="empty">No jobs here.</div>'}`;
}
function card(j){
  const fl=flags(j),u=fl.some(f=>f[0]==='late')?'late':fl.some(f=>f[0]==='soon')?'soon':'';
  const tr=tracks(j);
  return`<article class="job ${u}"><div class="top"><b>${esc(j.no||'')}${j.kind==='out'?' · Album only':''}</b><span class="pill">${esc(stage(j))}</span></div>
  <div style="font-weight:700">${esc(j.title||j.client||'')}</div>
  <div class="sm mut">${(j.events||[]).map(e=>`${G.fmtD(e.date)} ${esc(e.name||'')}${e.venue?' · '+esc(e.venue):''}`).join('<br>')||'—'}</div>
  ${tr.map(([n,Lx])=>`<div class="stps" title="${esc(n)}"><span>${esc(n)}</span>${Lx.map(k=>`<i class="${(j.steps||{})[k]&&j.steps[k].chk?'c':done(j,k)?'d':nextOf(j,Lx)===k?'n':''}" title="${esc(STEPS[k].l)}"></i>`).join('')}</div>`).join('')}
  ${fl.length?`<div class="sm">${fl.map(f=>`<span class="pill ${f[0]==='late'?'p-cancelled':f[0]==='soon'?'p-supplier':''}">${esc(f[1])}</span>`).join(' ')}</div>`:''}
  <div class="row">${(stage(j)==='Upcoming'?[]:tr.map(([,Lx])=>nextOf(j,Lx)).filter(Boolean).slice(0,2)).map(k=>`<button class="btn sm jb-next" data-ca="step" data-id="${esc(j.id)}" data-k="${k}">Mark: ${esc(STEPS[k].l)}</button>`).join('')}<button class="lnk" data-ca="job" data-id="${esc(j.id)}">Open</button></div></article>`;
}

/* ---------- job detail ---------- */
function jobModal(id){
  const j=C.jobs.find(x=>x.id===id);if(!j)return;const m=money(j),s=set();
  const vd=videoDue(j),ad=albumDue(j);
  G.modal(`<div class="row"><h2 style="margin:0">${esc(jobLabel(j))}</h2><span class="pill">${esc(stage(j))}</span><span class="sp"></span>${mgr()?`<button class="btn sm" data-ca="editjob" data-id="${esc(j.id)}">Edit job</button>`:''}</div>
  <div class="sm">${esc(j.client||'')} ${j.phone?'· '+esc(j.phone):''} ${j.email?'· '+esc(j.email):''}${j.kind==='out'?` · client of ${esc({ccf:'CCF',boss:'Vasanth',raju:'Harishanth'}[j.clientOf]||'CCF')}`:''}</div>
  <div class="sm mut">${j.pkg&&pkgById(j.pkg)?esc(pkgById(j.pkg).name)+' · ':''}${j.photo!==false?'Photo':''}${j.video?' + Video':''}${j.album?` · Album ${j.albumSheets?j.albumSheets+' sheets':''}`:''}${j.frames?` · ${j.frames} frame${j.frames>1?'s':''}`:''}${j.quoteNo?' · from '+esc(j.quoteNo):''}</div>
  ${vd||ad?`<div class="sm"><b>Due:</b> ${vd?'video '+G.fmtDY(vd)+(done(j,'vdelivered')?' ✓':''):''}${vd&&ad?' · ':''}${ad?'album '+G.fmtDY(ad)+(done(j,'albumDone')?' ✓':''):''}</div>`:''}
  ${(j.contacts||[]).length||j.wagroup?`<div class="sm cts">${(j.contacts||[]).map(c=>`<span class="ctc"><b>${esc(c.name||'')}</b>${c.role?' <span class="mut">'+esc(c.role)+'</span>':''}${c.phone?` <a href="${esc(G.waLink(c.phone,''))}" target="_blank" rel="noopener">${esc(c.phone)}</a>`:''}</span>`).join('')}${j.wagroup?`<span class="ctc">💬 ${/^https?:\/\//.test(j.wagroup)?`<a href="${esc(j.wagroup)}" target="_blank" rel="noopener">WhatsApp group</a>`:esc(j.wagroup)}</span>`:''}</div>`:''}
  ${j.notes?`<div class="sm" style="white-space:pre-line"><b>Notes:</b> ${esc(j.notes)}</div>`:''}
  ${j.kind!=='out'?`<div class="sm" style="margin-top:6px"><b>Invitation &amp; photos:</b> ${(j.files||[]).map((f,k)=>fileBtn(f,'📄 '+esc(f.name||'File '+(k+1)))+unBtn(j,'files',k)).join(' ')} <label class="lnk" style="cursor:pointer">+ Add<input type="file" id="jfadd" data-id="${esc(j.id)}" accept="image/*,application/pdf" multiple hidden></label></div>`:''}
  ${j.kind!=='out'?`<h3>Events &amp; crew</h3>${(j.events||[]).map((e,ei)=>`<div class="card" style="margin-bottom:8px${e.done?';border-color:var(--grn)':''}"><div class="row"><button class="btn sm${e.done?' isdone':''}" data-ca="evdone" data-id="${esc(j.id)}" data-v="${ei}" title="Event covered">${e.done?'✓ Done':'Mark done'}</button><b>${G.fmtDY(e.date)} · ${esc(e.name||'')}</b><span class="sm mut">${esc(e.time||'')} ${e.venue?'· '+esc(e.venue):''}</span>${e.map?` <a class="sm" href="${esc(e.map)}" target="_blank" rel="noopener">📍 Map</a>`:''}<span class="sp"></span>${calLink(j,e)}</div>${(e.places||[]).length?`<div class="sm">${e.places.map(pl=>`📍 <b>${esc(pl.label||'Place')}</b>: ${/^https?:\/\//.test(pl.map||'')?`<a href="${esc(pl.map)}" target="_blank" rel="noopener">Open map</a>`:esc(pl.map||'')}`).join('<br>')}</div>`:''}${e.incl?`<div class="sm mut">Included: ${esc(e.incl).replace(/\n+/g,' · ')}</div>`:''}<div class="sm">${(e.crew||[]).map(c=>`${esc(tname(c.who)||c.name)} <span class="mut">(${esc(c.role||'')}${mgr()||c.who===(me()&&me().id)?' · '+crewPayLabel(c):''})</span>`).join(', ')||'<span style="color:var(--amb)">No crew assigned yet</span>'}</div></div>`).join('')}`:''}
  ${toChk(j)?`<div style="background:var(--ambb);border:1px solid var(--amb);border-radius:10px;padding:8px 10px;margin:8px 0">⚠ <b>${toChk(j)} step(s) came from the old Workflow Tracker / QuickBooks</b>.${toChkPay(j)?` Includes ${toChkPay(j)} payment(s) from QuickBooks.`:''} ${esc(chkNames())}: please check and confirm.${canChk()?` <button class="btn sm" style="background:var(--goldf);color:var(--ong);border-color:transparent" data-ca="chkall" data-id="${esc(j.id)}">Confirm all</button>`:''}${j.trackerNote?`<div class="sm mut" style="margin-top:4px">${esc(j.trackerNote)}</div>`:''}${(money(j)||{}).qbNote?`<div class="sm mut" style="margin-top:4px">💰 ${esc(money(j).qbNote)}</div>`:''}</div>`:''}
  <h3>Workflow</h3>${tracks(j).map(([n,Lx])=>`<div class="wf"><b>${esc(n)}</b>${Lx.map(k=>{const st=(j.steps||{})[k];return`<div class="row sm${st?'':' mut'}"${st&&st.chk?' style="background:var(--ambb);border-left:4px solid var(--amb);padding-left:6px;border-radius:6px"':''}><span style="width:22px">${st?(st.chk?'⚠':'✓'):'○'}</span><span style="flex:1">${esc(STEPS[k].l)}${st&&st.chk?` <b style="color:var(--amb)">— from old tracker, please confirm</b>`:st?` — ${esc(tname(st.by))}, ${G.fmtD(G.dkey(st.ts))}${stepInfo(k,st)}`:''}</span>${st&&st.chk&&canChk()?`<button class="btn sm" style="background:var(--goldf);color:var(--ong);border-color:transparent" data-ca="chkok" data-id="${esc(j.id)}" data-k="${k}">Confirm</button> `:''}${st&&(mgr()||canChk()||(me()&&st.by===me().id))?`<button class="lnk" data-ca="stepedit" data-id="${esc(j.id)}" data-k="${k}">${STEPS[k].t==='video'&&!st.link?'Add link':'Edit'}</button> `:''}${st?(mgr()||st.chk&&canChk()?`<button class="lnk" data-ca="undo" data-id="${esc(j.id)}" data-k="${k}">Undo</button>`:''):`<button class="btn sm" data-ca="step" data-id="${esc(j.id)}" data-k="${k}">Tick</button>`}</div>`}).join('')}</div>`).join('')}
  ${j.kind!=='out'||(j.drives||[]).length?`<h3>Drives</h3>${(j.drives||[]).map((d,i)=>`<div class="row sm"><span>${d.kind==='selection'?'⭐':'💾'} <b>${esc(driveName(d.drive))}</b>${d.kind==='selection'?' <span class="sm mut">(photo selection only — not a backup)</span>':''}${d.folder?' · '+esc(d.folder):''}${d.url?` · <a href="${esc(d.url)}" target="_blank" rel="noopener">open</a>`:''}${d.photoGB?' · photos '+d.photoGB+' GB':''}${d.videoGB?' · video '+d.videoGB+' GB':''}${d.gb&&!d.photoGB&&!d.videoGB?' · '+d.gb+' GB':''}</span><span class="sp"></span><button class="lnk" data-ca="rmdrive" data-id="${esc(j.id)}" data-v="${i}">Remove</button></div>`).join('')||'<p class="sm" style="color:var(--amb)">Not on any drive yet.</p>'}<button class="btn sm" data-ca="adddrive" data-id="${esc(j.id)}">+ Add drive copy</button>`:''}
  ${!restricted()&&jobOld(j)&&!isOff(jobOld(j),j)?`<h3>Old order book</h3><p class="sm">${esc(jobOld(j).text)}${unBtn(j,'oldorders',jobOld(j).id)}</p>`:''}
  ${!restricted()&&jobMails(j).length?`<h3>Old emails (glostoryalbum)</h3>${mailList(jobMails(j),j)}`:''}
  ${restricted()?'':offList(j)}
  ${window.PHUP?PHUP.jobBlock(j):''}
  ${window.GAL?GAL.jobBlock(j):''}
  ${coupleBox(j)}
  <h3>Customer messages</h3><label class="ck"><input type="checkbox" data-ch="hold" data-id="${esc(j.id)}" ${j.hold?'checked':''}> <b>Hold all messages</b> for this job (nothing is sent until you release it)</label>
  ${(j.msgq||[]).length?`<div class="card">${j.msgq.length} message${j.msgq.length>1?'s':''} on hold. <button class="btn sm pri" data-ca="release" data-id="${esc(j.id)}">Send held messages</button></div>`:''}
  ${mgr()&&m?`<h3>Money ${canInv()?`<button class="btn sm" data-ca="invedit" data-id="${esc(j.id)}">✎ Edit invoice lines</button>`:''}</h3><div class="sm">Package ${rs(num(m.total)-num(m.pkgDisc))}${num(m.disc)?' · discount '+rs(m.disc):''}${(m.extras||[]).length?' + extras '+rs(G.sum(m.extras,x=>x.amt)):''}${extraSheets(j)?` + ${extraSheets(j)} extra sheets × ${rs(s.extraSheet)}`:''} = <b>${rs(moneyTotal(j,m))}</b> · paid ${rs(moneyPaid(m))} · <b style="color:var(--gold)">balance ${rs(moneyTotal(j,m)-moneyPaid(m))}</b></div>${paysList(j,m)}<div class="row"><button class="btn sm" data-ca="pay" data-id="${esc(j.id)}">Add payment</button><button class="btn sm" data-ca="invoice" data-id="${esc(j.id)}">🧾 Invoice PDF</button>${j.phone?`<button class="btn sm ok" data-ca="invwa" data-id="${esc(j.id)}">📲 Send invoice on WhatsApp</button>`:''}</div>`:''}
  <label style="margin-top:12px">Notes<textarea data-ch="notes" data-id="${esc(j.id)}">${esc(j.notes||'')}</textarea></label>
  ${gdBlock(j)}
  <h3>Team messages for this job</h3><div class="chatbox" id="jchat">${chatList('job~'+j.id)}</div>${quickBar('jmsg')}<div class="row" style="flex-wrap:nowrap"><input id="jmsg" placeholder="Write to the team about this job…" style="flex:1"><label class="ck sm"><input type="checkbox" id="jimp"> ⚠️</label><label class="btn" title="Send a screenshot or photo" style="cursor:pointer">📷<input type="file" accept="image/*" id="jimg" hidden></label><button class="btn pri" data-ca="jsend" data-id="${esc(j.id)}">Send</button></div>
  ${mgr()?`<div class="row"><button class="btn" data-ca="invoice" data-id="${esc(j.id)}">Invoice PDF</button></div>`:''}
  <div class="row end">${mgr()&&j.status==='active'?`<button class="btn" data-ca="jstatus" data-id="${esc(j.id)}" data-v="done">Mark completed</button><button class="btn dang" data-ca="jstatus" data-id="${esc(j.id)}" data-v="cancelled">Cancel job</button>`:''}${G.me()&&G.me().role==='owner'?`<button class="btn dang" data-ca="jdel" data-id="${esc(j.id)}" title="For test or wrong jobs. The number becomes free again.">Delete job</button>`:''}${mgr()&&j.status!=='active'?`<button class="btn" data-ca="jstatus" data-id="${esc(j.id)}" data-v="active">Re-open</button>`:''}<button class="btn" data-a="close">Close</button></div>`);
  G.setModalLive(true);ui.open=id;
}
function stepInfo(k,st){const b=[];if(st.drive)b.push(driveName(st.drive));if(st.sheets)b.push(st.sheets+' sheets');if(st.level)b.push(st.level);if(st.count)b.push(st.count+' photos');if(st.ref)b.push('ref '+st.ref);if(st.link)b.push(`<a href="${esc(st.link)}" target="_blank" rel="noopener">link</a>`);if(st.linkOk)b.push('✓ link checked');if(st.note)b.push(st.note);if(st.amt&&(mgr()||(me()&&st.by===me().id)))b.push(rs(st.amt));return b.length?' · '+b.map(x=>x.startsWith('<a')?x:esc(x)).join(' · '):''}
function crewPayLabel(c){const r=set().rates;const L={full:'full event',half:'half event',p30:'30 photos',p100:'100 photos',none:'no pay',custom:'custom'}[c.pay||'full'];return L+(c.pay!=='none'?' '+rs(crewAmt(c)):'')+(num(c.transport)?' + transport '+rs(c.transport):'')}
function crewAmt(c){const r=set().rates;if(c.pay==='custom')return num(c.amt);if(c.pay==='none')return 0;return num(r[c.pay||'full'])}
function calLink(j,e){
  const emails=(e.crew||[]).map(c=>(C.team.find(t=>t.id===c.who)||{}).email).filter(Boolean);
  const d=(e.date||'').replace(/-/g,'');if(!d)return'';const tm=(e.time||'').match(/(\d{1,2})[:.](\d{2})/);
  const dates=tm?`${d}T${G.pad(tm[1])}${tm[2]}00/${d}T${G.pad(Math.min(23,+tm[1]+4))}${tm[2]}00`:`${d}/${addD(e.date,1).replace(/-/g,'')}`;
  const u=`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('CCF '+j.no+' – '+(e.name||'')+' – '+(j.title||j.client||''))}&dates=${dates}&ctz=Asia/Colombo&location=${encodeURIComponent(e.venue||'')}&details=${encodeURIComponent('Job '+j.no+'\nClient: '+(j.client||'')+' '+(j.phone||'')+'\nCrew: '+(e.crew||[]).map(c=>tname(c.who)||c.name).join(', '))}${emails.length?'&add='+encodeURIComponent(emails.join(',')):''}`;
  return`<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">📅 Calendar invite</a>`;
}
const mailDate=m=>m.date||'';
function mailFind(q){return C.mail.filter(m=>[m.subject,m.to,m.from,m.job,m.date].join(' ').toLowerCase().includes(q)).sort((a,b)=>mailDate(b).localeCompare(mailDate(a)))}
function jobMails(j){return jobMailsAll(j).filter(m=>!isOff(m,j))}
function jobMailsAll(j){const no=String(j.no||'').replace(/\D/g,''),em=String(j.email||'').toLowerCase().trim();return C.mail.filter(m=>(no&&m.job===no)||(em&&String(m.to+' '+m.from).toLowerCase().includes(em))).sort((a,b)=>mailDate(b).localeCompare(mailDate(a)))}
/* Owner can take a wrong email, old order entry or file off a job (23 Dec 2026). Nothing is deleted: the record keeps off[jobId] (files move to job.filesOff) and Put back returns it. */
const isOwn=()=>{const m=G.me();return!!(m&&m.role==='owner')};
const isOff=(x,j)=>!!(x&&x.off&&x.off[j.id]);
const jobOld=j=>C.oldorders.find(o=>String(o.no)===String(j.no));
const unBtn=(j,k,v,back)=>isOwn()?` <button class="lnk" data-ca="${back?'relink':'unlink'}" data-id="${esc(j.id)}" data-k="${k}" data-v="${esc(v)}">${back?'Put back':'Remove'}</button>`:'';
function offList(j){if(!isOwn())return'';const o=jobOld(j),R=[...jobMailsAll(j).filter(m=>isOff(m,j)).map(m=>['✉️ '+(m.subject||'(no subject)'),'mail',m.id]),...(o&&isOff(o,j)?[['Old order book entry','oldorders',o.id]]:[]),...(j.filesOff||[]).map((f,i)=>['📄 '+(f.name||'File'),'files',i])];
  return R.length?`<details class="sm" style="margin-top:8px"><summary>Removed from this job (${R.length})</summary>${R.map(([t,k,v])=>`<div class="row sm" style="margin-top:4px"><span>${esc(t)}</span>${unBtn(j,k,v,true)}</div>`).join('')}</details>`:''}
function setLink(id,k,v,on){const j=C.jobs.find(x=>x.id===id);if(!j||!isOwn())return G.toast('Only the owner can do this');
  if(k==='files'){const from=on?'filesOff':'files',to=on?'files':'filesOff',L=[...(j[from]||[])],f=L.splice(+v,1)[0];if(!f)return;put('jobs',id,{...j,[from]:L,[to]:[...(j[to]||[]),f]})}
  else{const x=(C[k]||[]).find(y=>y.id===v);if(!x)return;const off={...(x.off||{})};if(on)delete off[id];else off[id]={by:me().id,ts:G.nowISO()};put(k,v,{...x,off})}
  if(window.LOGW)LOGW.add(on?'put back on job':'removed from job',(j.no||'')+' · '+({mail:'email',oldorders:'old order entry',files:'file'}[k]),'ccf');
  G.toast(on?'Put back':'Removed from this job');setTimeout(()=>jobModal(id),100)}
/* Google Drive folder whose photos are copied into the client gallery (tools/drive_import.py). Kept apart from the step links, which are sent to the client. */
const isDrv=u=>/^https:\/\/drive\.google\.com\/.*(folders\/|[?&]id=)[\w-]{10,}/.test(u||'');
const galDrv=j=>{const a=(j.galDrive||{}).link,b=((j.steps||{}).notified||{}).link;return a||(isDrv(b)?b:'')};
function drvRow(j){if(j.kind==='out'&&!j.photo&&!j.album)return'';const u=galDrv(j),can=canChk();if(!u&&!can)return'';
  return`<div class="row sm" style="margin-top:6px"><span>📁 <b>Google Drive photos:</b> ${u?`<a href="${esc(u)}" target="_blank" rel="noopener">folder linked, open</a> <span class="mut">· photos copy into the gallery by themselves, usually within a few hours</span>`:'<span style="color:var(--amb)">no folder linked yet</span>'}</span><span class="sp"></span>${can?`<button class="btn sm" data-ca="galdrv" data-id="${esc(j.id)}">${u?'Change':'+ Add Google Drive folder'}</button>`:''}</div>`}
function drvModal(id){const j=C.jobs.find(x=>x.id===id);if(!j||!canChk())return;
  G.modal(`<h2>Google Drive photos · ${esc(jobLabel(j))}</h2><p class="sm">Paste the link of the Drive folder with the client's photos. In Drive, share the folder as <b>Anyone with the link</b>. The photos are then copied into the client gallery. No message is sent to the client.</p>
  <label>Google Drive folder link<input id="gdl1" value="${esc(galDrv(j))}" placeholder="https://drive.google.com/drive/folders/…"></label>
  <div class="row end"><button class="btn" data-ca="job" data-id="${esc(id)}">Cancel</button><button class="btn pri" id="gdl1go">Save</button></div>`);
  $q('#gdl1go').onclick=()=>{const u=$q('#gdl1').value.trim(),jj=C.jobs.find(x=>x.id===id)||j;if(u&&!isDrv(u))return G.toast('This is not a Google Drive folder link. It should start with https://drive.google.com/drive/folders/');
    if(!u&&isDrv(((jj.steps||{}).notified||{}).link))return G.toast('This folder is on the step Sent for selection. Remove it there with Edit.');
    const n={...jj};if(u)n.galDrive={link:u,by:me().id,ts:G.nowISO()};else delete n.galDrive;put('jobs',id,n);G.toast(u?'Folder saved':'Folder removed');setTimeout(()=>jobModal(id),100)}}
function mailList(L,j){return L.map(m=>`<div class="sm" style="margin-top:4px"><span class="mut">${esc(m.date||'')}</span> · ${m.from==='glostoryalbum'?'to '+esc(m.to||''):'from '+esc(m.from||'')} · <b>${esc(m.subject||'(no subject)')}</b> <a href="https://mail.google.com/mail/u/?authuser=glostoryalbum@gmail.com#all/${esc(m.thread||m.id)}" target="_blank" rel="noopener">open</a>${j?unBtn(j,'mail',m.id):''}</div>`).join('')}
const driveName=id=>(C.drives.find(d=>d.id===id)||{}).name||id||'—';
const driveOpts=sel=>C.drives.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(d=>`<option value="${esc(d.id)}"${sel===d.id?' selected':''}>${esc(d.name)}</option>`).join('');
const teamOpts=(sel,blank)=>`${blank?'<option value="">—</option>':''}${team().map(t=>`<option value="${esc(t.id)}"${sel===t.id?' selected':''}>${esc(t.name)}${t.role==='freelancer'?' (freelancer)':''}</option>`).join('')}`;

/* Album-only price list (Harishanth, approved by Vasanth 4 Dec 2026). Photo selection included. */
const ALBUM_ONLY=[['Album 12×28 · 15 sheets + binding',52500],['Album 10×24 · 15 sheets + binding',48000],['Album 8×20 · 15 sheets + binding',40000],['Mini album 5×12 · 15 sheets + binding',15000],['Book album · 20 sheets + binding',50000],['Album box',5000],['Extra page 12×28',2500],['Extra page 10×24',2200],['Extra page 8×20',1800],['Extra page mini 5×12',1000],['Extra page book album',2000]];
/* ---------- ticking a step ---------- */
/* Edit a step that is already ticked (15 Dec): add or change the link, mark it checked, add a note — the tick, who and when stay. */
function stepEdit(id,k){const j=C.jobs.find(x=>x.id===id);if(!j)return;const st=(j.steps||{})[k];if(!st)return;
  if(!(mgr()||canChk()||(me()&&st.by===me().id)))return G.toast('Only '+chkNames('the owner')+' or the person who ticked it can change this');
  G.modal(`<h2>${esc(STEPS[k].l)} · ${esc(jobLabel(j))}</h2><p class="sm mut">Ticked by ${esc(tname(st.by))}, ${G.fmtD(G.dkey(st.ts))}. The tick stays — change only what you need.</p>
  <div class="g2"><label style="grid-column:1/-1">Link (Google Drive / preview)<input id="xl" value="${esc(st.link||'')}" placeholder="https://drive.google.com/…"></label>
  <label style="grid-column:1/-1;display:flex;gap:8px;align-items:center"><input type="checkbox" id="xk"${st.linkOk?' checked':''}> I opened the link and it works${st.linkOk?` <span class="sm mut">(checked by ${esc(tname(st.linkOk.by))}, ${G.fmtD(G.dkey(st.linkOk.ts))})</span>`:''}</label>
  <label style="grid-column:1/-1">Note<input id="xn" value="${esc(st.note||'')}" placeholder="e.g. corrections done, re-uploaded"></label></div>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="xgo">Save</button></div>`);
  $q('#xgo').onclick=()=>{const link=$q('#xl').value.trim(),ok=$q('#xk').checked,note=$q('#xn').value.trim();
    if(link&&!/^https?:\/\//.test(link))return G.toast('The link should start with https://');
    const nst={...st,editedBy:me().id,editedTs:G.nowISO()};if(link)nst.link=link;else delete nst.link;if(note)nst.note=note;else delete nst.note;
    if(!ok||!link)delete nst.linkOk;else if(!st.linkOk||link!==(st.link||''))nst.linkOk={by:me().id,ts:G.nowISO()};
    put('jobs',j.id,{...j,steps:{...j.steps,[k]:nst},log:[...(j.log||[]),{ts:G.nowISO(),by:me().id,s:k,edit:true}]});G.closeModal();G.toast('Saved');setTimeout(()=>jobModal(j.id),50)};
}
function stepModal(id,k){
  let j=C.jobs.find(x=>x.id===id);if(!j)return;if(window.PHUP&&PHUP.hold(j,k))return;
  if(k==='printing'&&!(money(j)||{}).final){G.modal(`<h2>🧾 Finalise the bill first · ${esc(jobLabel(j))}</h2><p>The customer has approved the design. Before sending to the printer, the bill must be made final with the <b>final number of sheets</b>.</p>${canInv()?`<div class="row end"><button class="btn" data-a="close">Later</button><button class="btn pri" data-ca="invedit" data-id="${esc(j.id)}">Open bill</button></div>`:'<p class="sm mut">Ask Vasanth to finalise the bill in the app.</p><div class="row end"><button class="btn" data-a="close">OK</button></div>'}`);return}const r=set().rates,mid=me()?me().id:'';
  const f=[];
  if(k==='backup'||k==='backup2'){const ev=(j.events||[])[0]||{};f.push(`<label>Drive<select id="sd">${driveOpts()}</select></label><label>Folder name<input id="sf" value="${esc(ddmmyyyy(firstDate(j))+' '+(ev.name||'')+' '+(j.title||'').replace(/^.*?–\s*/,''))}"></label><label>Photo size (GB)<input id="sp" inputmode="decimal"></label><label>Video size (GB)<input id="sv" inputmode="decimal"></label><label>What was backed up<select id="sw"><option value="both"${j.photo&&j.video?' selected':''}>Photos &amp; video</option><option value="photo"${j.photo&&!j.video?' selected':''}>Photos only (RAW &amp; JPG)</option><option value="video"${j.video&&!j.photo?' selected':''}>Video only</option></select></label>`)}
  /* 15 Dec: reuse a link already pasted on this job (e.g. the final video link) so Mark done doesn't ask again */
  const SJ=j.steps||{},LK={vdelivered:['vdelivered','vfinal','vpreview','vedit'],vfinal:['vfinal','vedit','vpreview'],vpreview:['vpreview','vedit'],pdeliver:['pdeliver','edited','preview','selected'],preview:['preview','edited','selected'],notified:['notified']},old=((LK[k]||[k]).map(x=>SJ[x]&&SJ[x].link).find(Boolean))||'';
  if(['notified','preview','vpreview','vdelivered','pdeliver','selected','edited','vedit','vfinal'].includes(k))f.push(`<label style="grid-column:1/-1">${k==='selected'?'Google Drive link of the selected photos (optional)':k==='edited'?'Google Drive link of the edited photos (optional)':'Link for the customer (optional — leave empty if not needed)'}<input id="sl" placeholder="https://" value="${esc(old)}">${old?'<span class="sm mut">Already saved on this job — just tap Save.</span>':''}</label>`);
  if(k==='selected')f.push(`<label>Photos selected (optional)<input id="sc" inputmode="numeric"></label><label>Selection done by<select id="sb">${teamOpts(mid,true)}</select></label><label>Selection pay (Rs.)<input id="sa" inputmode="decimal" value="${j.kind==='out'?0:r.selection}"></label>`);
  if(k==='edited')f.push(`<label>Edited by<select id="sb">${teamOpts(mid)}</select></label><label>Editing level<select id="sx"><option>Silver</option><option>Gold</option></select></label><label>Editing pay (Rs.)<input id="sa" inputmode="decimal" value="${r.editSilver}"></label>`);
  if(k==='design')f.push(`<label>Designed by<select id="sb">${teamOpts(mid)}</select></label><label>Number of sheets<input id="ss" inputmode="numeric" value="${esc(j.albumSheets||'')}"></label><label>Album size<select id="sm"><option value="">Normal (12×28, 10×26…)</option><option value="mini">Mini (8×6 etc.)</option></select></label><p class="sm mut" style="grid-column:1/-1">Design pay is entered when the album is <b>sent to print</b>, using the final sheet count.</p><p class="sm mut" style="grid-column:1/-1">The design pay is earned when the album is ticked <b>Sent to print</b>.</p>${j.albumSheets?`<p class="sm mut" style="grid-column:1/-1">Package includes ${j.albumSheets} sheets. Extra sheets are added to the customer's balance at ${rs(set().extraSheet)} each.</p>`:''}`);
  if(['vedit','vfinal'].includes(k))f.push(`<label>Done by<select id="sb">${teamOpts(mid)}</select></label>`);
  if(k==='printing'){const d0=(j.steps||{}).design||{};f.push(`<label>Austriya ref (e.g. G-61180)<input id="sr"></label>${mgr()?'<label>Print cost (Rs.)<input id="sk" inputmode="decimal"></label>':''}<label>Designed by<select id="sdb">${teamOpts(d0.by||mid)}</select></label><label>Final sheets<input id="ss" inputmode="numeric" value="${esc(String(d0.sheets||j.albumSheets||''))}"></label><label>Album size<select id="sm"><option value="">Normal</option><option value="mini"${d0.mini?' selected':''}>Mini</option></select></label>`)}
  if(k==='qc'){const d0=(j.steps||{}).design||{};f.push(`<p class="sm" style="grid-column:1/-1">Check every page: colours, order, spelling, binding, cover, box. Tick only if the album is perfect.</p><label>Designed by<select id="sdb">${teamOpts(d0.by||mid)}</select></label><label>Final sheets<input id="ss" inputmode="numeric" value="${esc(String(d0.sheets||j.albumSheets||''))}"></label><label>Album size<select id="sm"><option value="">Normal</option><option value="mini"${d0.mini?' selected':''}>Mini</option></select></label><label>Design pay (Rs.)<input id="sa" inputmode="decimal"></label>`)}
  if(k==='shot')f.push(`<p class="sm" style="grid-column:1/-1">Crew pay for this job: ${(j.events||[]).flatMap(e=>(e.crew||[]).filter(c=>c.who&&C.team.find(t=>t.id===c.who&&t.role!=='owner')).map(c=>`${esc(tname(c.who))} ${esc(e.name||'')} ${crewPayLabel(c)}`)).join('; ')||'no paid crew assigned'}. This is added to each person's commission.</p>`);
  if(!(me()&&me().role==='owner'))for(let i=0;i<f.length;i++)f[i]=f[i].replace('<input id="sa" ','<input id="sa" readonly title="Set automatically – only the owner can change it" style="background:#f3f3f3" ');
  G.modal(`<h2>${esc(STEPS[k].l)} · ${esc(jobLabel(j))}</h2><div class="g2">${f.join('')}</div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="stgo">Save</button></div>`);
  const calc=()=>{const sh=$q('#ss'),a=$q('#sa');if((k==='design'||k==='printing'||k==='qc')&&sh&&a)a.value=num(sh.value)*($q('#sm').value==='mini'?r.sheetMini:r.sheet);if(k==='edited'&&a)a.value=$q('#sx').value==='Gold'?r.editGold:r.editSilver};
  if(k==='design'||k==='edited'||k==='printing'||k==='qc'){calc();['#ss','#sm','#sx'].forEach(s=>{const e=$q(s);if(e)e.oninput=e.onchange=calc})}
  $q('#stgo').onclick=()=>{
    const st={ts:G.nowISO(),by:mid};const v=s=>{const e=$q(s);return e?e.value.trim():''};
    if(v('#sb'))st.by=v('#sb');if(v('#sl'))st.link=v('#sl');if(v('#sc'))st.count=num(v('#sc'));if(v('#sx'))st.level=v('#sx');if(v('#ss'))st.sheets=num(v('#ss'));if(v('#sm'))st.mini=true;if(v('#sr'))st.ref=v('#sr');if(v('#sk'))st.cost=num(v('#sk'));
    if($q('#sa'))st.amt=num(v('#sa'));
    if(k==='design')delete st.amt;
    if(k==='printing'||k==='qc'){delete st.sheets;delete st.mini;const amt=st.amt;delete st.amt;const d0=(j.steps||{}).design;if(d0){j={...j,steps:{...j.steps,design:{...d0,by:v('#sdb')||d0.by,sheets:num(v('#ss'))||d0.sheets,mini:v('#sm')==='mini'||undefined,...(k==='qc'?{amt}:{})}}}}}
    let nj={...j,steps:{...(j.steps||{}),[k]:st},log:[...(j.log||[]),{ts:st.ts,by:mid,s:k}]};
    if(k==='backup'||k==='backup2'){st.drive=v('#sd');st.what=v('#sw')||'both';nj.drives=[...(j.drives||[]),{drive:v('#sd'),folder:v('#sf'),what:st.what,photoGB:num(v('#sp'))||null,videoGB:num(v('#sv'))||null,ts:st.ts}]}
    if(allDoneAfter(nj))nj.status='done';
    put('jobs',j.id,nj);G.closeModal();
    const text=msgFor(nj,k,st);if(text&&nj.phone&&!nj.hold)setTimeout(()=>sendMsg(C.jobs.find(x=>x.id===j.id)||nj,k,text,true),150);else{if(text&&nj.phone)sendMsg(nj,k,text);G.toast(STEPS[k].l+' ✓');setTimeout(()=>jobModal(j.id),120)}
  };
}
const allDoneAfter=j=>tracks(j).every(([,L])=>L.every(k=>j.steps&&j.steps[k]));
const $q=s=>document.querySelector(s);

/* ---------- create / edit job ---------- */
function jobForm(id,kind,fromQuote,pre){
  const j=id?C.jobs.find(x=>x.id===id):{kind:kind||'event',photo:true,video:kind!=='out',album:true,events:kind==='out'?[]:[{id:G.uid(),date:'',name:'',venue:'',time:'',crew:[]}],status:'active',clientOf:'ccf'};
  let E=JSON.parse(JSON.stringify(j.events||[]));let CT=JSON.parse(JSON.stringify(j.contacts||[]));
  const drawC=()=>{const el=$q('#jcts');if(el)el.innerHTML=CT.map((c,k)=>`<div class="row" style="flex-wrap:wrap;margin-top:4px"><input data-ct="${k}" data-f="name" value="${esc(c.name||'')}" placeholder="Name" style="flex:2 1 160px"><input data-ct="${k}" data-f="role" list="ctrl" value="${esc(c.role||'')}" placeholder="Role (Bride, Sister…)" style="flex:1 1 140px"><input data-ct="${k}" data-f="phone" inputmode="tel" value="${esc(c.phone||'')}" placeholder="Phone" style="flex:1 1 130px"><button class="btn sm" data-ca="rmct" data-v="${k}" aria-label="Remove contact">×</button></div>`).join('')};
  const drawE=()=>{$q('#evs').innerHTML=E.map((e,i)=>`<div class="card" style="margin-bottom:8px"><div class="g3"><label>Date<input type="date" data-ev="${i}" data-f="date" value="${esc(e.date)}"></label><label>Event<input data-ev="${i}" data-f="name" value="${esc(e.name)}" placeholder="Wedding, Reception, Mehendi…"></label><label>Time<input data-ev="${i}" data-f="time" value="${esc(e.time||'')}" placeholder="9.00 am"></label><label style="grid-column:1/-1">Venue<input data-ev="${i}" data-f="venue" value="${esc(e.venue||'')}"></label><label style="grid-column:1/-1">Venue Google Maps link<input data-ev="${i}" data-f="map" value="${esc(e.map||'')}" placeholder="https://maps.app.goo.gl/…"></label>
    <div style="grid-column:1/-1"><b class="sm">Other places</b> <span class="sm mut">(bride's home for getting ready, groom's home, photo shoot…)</span>${(e.places||[]).map((pl,k)=>`<div class="row" style="flex-wrap:wrap;margin-top:4px"><input data-pl2="${i}.${k}" data-f="label" list="plcl" value="${esc(pl.label||'')}" placeholder="Bride's home – getting ready" style="flex:1 1 180px"><input data-pl2="${i}.${k}" data-f="map" value="${esc(pl.map||'')}" placeholder="Address or Google Maps link" style="flex:2 1 220px"><button class="btn sm" data-ca="rmpl" data-v="${i}.${k}" aria-label="Remove place">×</button></div>`).join('')}<button class="btn sm" data-ca="addpl" data-v="${i}" style="margin-top:4px">+ Place</button></div><label style="grid-column:1/-1">Included for this event <span class="sm mut">(one per line, e.g. Photo + video · 2 photographers · Drone)</span><textarea data-ev="${i}" data-f="incl" rows="2">${esc(e.incl||'')}</textarea></label></div>
    <b class="sm">Crew</b>${(e.crew||[]).map((c,k)=>`<div class="row crewr" style="flex-wrap:wrap;margin-top:6px;padding:6px 0;border-bottom:1px solid var(--line)"><select data-cr="${i}.${k}" data-f="who" style="flex:2 1 220px;min-width:200px"><option value="">Freelancer (type name) →</option>${teamOpts(c.who)}</select>${c.who?'':`<input data-cr="${i}.${k}" data-f="name" value="${esc(c.name||'')}" placeholder="Freelancer name" style="flex:1 1 160px;min-width:150px">`}<select data-cr="${i}.${k}" data-f="role" style="flex:1 1 110px;min-width:100px">${['Photo','Video','Candid','Drone','Assistant'].map(x=>`<option${c.role===x?' selected':''}>${x}</option>`).join('')}</select><select data-cr="${i}.${k}" data-f="pay" style="flex:1 1 130px;min-width:120px">${[['full','Full event'],['half','Half event'],['p30','30 photos'],['p100','100 photos'],['custom','Custom Rs.'],['none','No pay']].map(x=>`<option value="${x[0]}"${(c.pay||'full')===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select><input data-cr="${i}.${k}" data-f="amt" inputmode="decimal" placeholder="Rs." value="${esc(c.amt||'')}" style="width:80px"><input data-cr="${i}.${k}" data-f="transport" inputmode="decimal" placeholder="Transport" value="${esc(c.transport||'')}" style="width:90px"><button class="btn sm" data-ca="rmcrew" data-v="${i}.${k}" aria-label="Remove">×</button></div>`).join('')}
    <div class="row" style="margin-top:6px"><button class="btn sm" data-ca="addcrew" data-v="${i}">+ Crew</button><span class="sp"></span><button class="lnk" data-ca="rmev" data-v="${i}">Remove event</button></div></div>`).join('')};
  const P=set().packages;
  G.modal(`<h2>${id?'Edit job '+esc(j.no):j.kind==='out'?'New album-only job':'New event job'}</h2>
  <div class="g2"><label style="grid-column:1/-1">Title<input id="jt" value="${esc(j.title||'')}" placeholder="Wedding – Arjun &amp; Barbora"></label>
  <label>Main contact (client name)<input id="jc" value="${esc(j.client||'')}"></label><label>Main contact phone (WhatsApp)<input id="jp" inputmode="tel" value="${esc(j.phone||'')}"></label><label>Email<input id="je" type="email" value="${esc(j.email||'')}"></label>
  <label style="grid-column:1/-1">WhatsApp group <span class="sm mut">(group name, or paste its invite link)</span><input id="jwg" value="${esc(j.wagroup||'')}" placeholder="Dharanya weds Prem (Dec 6th 2026) · https://chat.whatsapp.com/…"></label>
  <div style="grid-column:1/-1"><b class="sm">Other contacts</b> <span class="sm mut">(bride, groom, sister, planner…)</span><div id="jcts"></div><button class="btn sm" data-ca="addct">+ Contact</button></div>
  ${j.kind==='out'?`<label>Client of<select id="jo">${[['ccf','Candid Cine Frame'],['boss','Vasanth'],['raju','Harishanth']].map(x=>`<option value="${x[0]}"${j.clientOf===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select></label>`:`<label>Package<select id="jk"><option value="">Custom</option>${P.map(p=>`<option value="${esc(p.id)}"${j.pkg===p.id?' selected':''}>${esc(p.name)} · ${rs(p.price)}</option>`).join('')}</select></label>`}
  ${j.kind!=='out'?`<label class="ck"><input type="checkbox" id="jph" ${j.photo!==false?'checked':''}> Photography</label><label class="ck"><input type="checkbox" id="jv" ${j.video?'checked':''}> Video</label>`:''}
  ${j.kind!=='out'?`<label style="grid-column:1/-1">What's included for this client <span class="sm mut">(one per line — change or add freely; your saved package stays the same)</span><textarea id="jin" rows="4">${esc(j.incl??(fromQuote&&fromQuote.incl)??((pkgById(j.pkg)||{}).includes||''))}</textarea></label>`:''}
  <label class="ck"><input type="checkbox" id="ja" ${j.album?'checked':''}> Album</label><label>Album sheets included<input id="js" inputmode="numeric" value="${esc(j.albumSheets||'')}"></label>
  ${j.kind!=='out'?`<label>Frames<input id="jf" inputmode="numeric" value="${esc(j.frames||'')}"></label>`:''}
  ${bk()&&!id?`<label>Job number<input id="jn" inputmode="numeric" value="${nextJobNo()}"></label>`:''}</div>
  <h3>Who does what</h3><div class="g3"><label>Photo editing / selection<select id="wp">${teamOpts((j.team||{}).photo,true)}</select></label><label>Album design<select id="wa">${teamOpts((j.team||{}).album,true)}</select></label>${j.kind!=='out'?`<label>Video editing<select id="wv">${teamOpts((j.team||{}).video,true)}</select></label>`:''}</div>
  ${j.kind!=='out'?`<h3>Events</h3><div id="evs"></div><button class="btn sm" data-ca="addev">+ Add event</button>`:''}
  <label>Notes<textarea id="jx">${esc(j.notes||'')}</textarea></label>
  ${bk()&&!id?`<h3>Price &amp; advance</h3>${ctr()?'<p class="sm mut" style="margin:0">Price comes from the package. For a special price, ask the owner.</p>':''}<div class="g3"><label>Price (Rs.)<input id="jm" inputmode="decimal" value="${esc(fromQuote?fromQuote.total:'')}"${ctr()&&!canInv()?' readonly':''}></label><label>Advance paid now<input id="jaa" inputmode="decimal" value="${esc(fromQuote?advanceOf(fromQuote):'')}"></label><label>Method<select id="jam"><option>Bank transfer</option><option>Cash</option><option>Card</option></select></label><label style="grid-column:1/-1">Advance proof (slip photo or transfer PDF)<input type="file" id="jap" accept="image/*,application/pdf"></label></div>`:''}
  ${j.kind!=='out'?`<label>Invitation / reference photos <span class="sm mut">(you can add more later)</span><input type="file" id="jfl" accept="image/*,application/pdf" multiple></label>`:''}
  <datalist id="ctrl">${['Bride','Groom','Mother of the bride','Father of the bride',"Groom's mother","Groom's father",'Sister','Brother','Wedding planner','Other'].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="plcl">${["Bride's home – getting ready","Groom's home – getting ready",'Photo shoot location','Reception','Homecoming'].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="jgo">${id?'Save':'Create job'}</button></div>`);
  if(j.kind!=='out')drawE();drawC();
  const pk=$q('#jk');if(pk)pk.onchange=()=>{const p=pkgById(pk.value);if(!p)return;if($q('#jin'))$q('#jin').value=p.includes||'';$q('#jph').checked=p.photo!==false;$q('#jv').checked=!!p.video;$q('#ja').checked=!!p.album;$q('#js').value=p.sheets||'';if($q('#jf'))$q('#jf').value=p.frames||'';if($q('#jm')&&!$q('#jm').value)$q('#jm').value=p.price};
  const sh=$q('#sheet');
  sh.oninput=sh.onchange=e=>{const t=e.target;if(t.dataset.ev!=null){E[+t.dataset.ev][t.dataset.f]=t.value}if(t.dataset.cr){const[i,k]=t.dataset.cr.split('.').map(Number);E[i].crew[k][t.dataset.f]=t.value;if(t.dataset.f==='who'&&e.type==='change')drawE()}if(t.dataset.ct!=null)CT[+t.dataset.ct][t.dataset.f]=t.value;if(t.dataset.pl2){const[i,k]=t.dataset.pl2.split('.').map(Number);E[i].places[k][t.dataset.f]=t.value}};
  sh.onclick=e=>{const b=e.target.closest('[data-ca]');if(!b)return;const a=b.dataset.ca;if(!['addev','rmev','addcrew','rmcrew','addct','rmct','addpl','rmpl'].includes(a))return;e.stopPropagation();
    if(a==='addct'){CT.push({name:'',role:'',phone:''});drawC();return}if(a==='rmct'){CT.splice(+b.dataset.v,1);drawC();return}
    if(a==='addpl'){const ev=E[+b.dataset.v];ev.places=[...(ev.places||[]),{label:'',map:''}];drawE();return}if(a==='rmpl'){const[i,k]=b.dataset.v.split('.').map(Number);E[i].places.splice(k,1);drawE();return}
    if(a==='addev')E.push({id:G.uid(),date:'',name:'',venue:'',time:'',crew:[]});if(a==='rmev')E.splice(+b.dataset.v,1);if(a==='addcrew')E[+b.dataset.v].crew.push({who:'',role:'Photo',pay:'full'});if(a==='rmcrew'){const[i,k]=b.dataset.v.split('.').map(Number);E[i].crew.splice(k,1)}drawE()};
  if(fromQuote){$q('#jt').value=fromQuote.title||'';$q('#jc').value=fromQuote.client||'';$q('#jp').value=fromQuote.phone||'';$q('#je').value=fromQuote.email||'';if(pk){pk.value=fromQuote.pkg||'';pk.onchange()}if($q('#jin')&&fromQuote.incl!=null)$q('#jin').value=fromQuote.incl;E=(fromQuote.events||[]).map(e=>({...e,id:G.uid(),crew:[]}));drawE();$q('#jm').value=fromQuote.total}
  if(pre){const sv=(k,v)=>{const e=$q(k);if(e&&v!=null&&v!=='')e.value=v};sv('#jt',pre.title);sv('#jc',pre.client);sv('#jp',pre.phone);sv('#je',pre.email);sv('#jx',pre.notes);
    if(pk&&pre.pkg){pk.value=pre.pkg;pk.onchange()}if(pre.events&&pre.events.length){E=pre.events.map(e=>({...e,id:G.uid(),crew:[]}));drawE()}if(pre.contacts&&pre.contacts.length){CT=pre.contacts;drawC()}
    if(pre.price&&$q('#jm')&&!(ctr()&&pre.pkg))$q('#jm').value=pre.price;sv('#jaa',pre.advance||'');if(pre.method&&$q('#jam'))$q('#jam').value=pre.method}
  if(!id&&!fromQuote&&!pre)draftWire('job',()=>({E,CT}),x=>{if(x.E){E=x.E;drawE()}if(x.CT){CT=x.CT;drawC()}const pk2=$q('#jk');if(pk2&&$q('#jm')){const v=$q('#jm').value;pk2.onchange&&0;$q('#jm').value=v}});
  $q('#jgo').onclick=async()=>{
    const v=s=>{const e=$q(s);return e?e.value.trim():''};const gb=$q('#jgo');const ck=s=>{const e=$q(s);return e?e.checked:false};
    if(!v('#jt')&&!v('#jc'))return G.toast('Give the job a title or client name');
    const no=id?j.no:(num(v('#jn'))||nextJobNo());if(!id&&C.jobs.some(x=>num(x.no)===no))return G.toast('Job '+no+' already exists');
    gb.disabled=true;gb.textContent='Saving…';const fl=[...(($q('#jfl')||{}).files||[])],ap=($q('#jap')&&$q('#jap').files[0])||null;const newFiles=[];for(const f of fl){const x=await saveFile(f);if(x)newFiles.push({...x,ts:G.nowISO()})}const apProof=ap?await saveFile(ap):null;
    const nj={...j,no,title:v('#jt'),client:v('#jc'),phone:v('#jp'),email:v('#je'),wagroup:v('#jwg'),contacts:CT.filter(c=>c.name||c.phone),files:[...(j.files||[]),...newFiles],notes:v('#jx'),...($q('#jin')?{incl:v('#jin')}:{}),album:ck('#ja'),albumSheets:num(v('#js'))||null,events:j.kind==='out'?[]:E.filter(e=>e.date||e.name).map(e=>({...e,crew:(e.crew||[]).filter(c=>c.who||c.name),places:(e.places||[]).filter(p=>p.label||p.map)}))};
    nj.team={photo:v('#wp'),album:v('#wa'),video:v('#wv')};
    if(j.kind==='out')nj.clientOf=v('#jo');else{nj.pkg=v('#jk');nj.photo=ck('#jph');nj.video=ck('#jv');nj.frames=num(v('#jf'))||null}
    if(id&&j.imported)nj.imported=false;
    if(!id){nj.ts=G.nowISO();nj.by=me().id;nj.steps={};nj.status='active';if(fromQuote)nj.quoteNo=fromQuote.no;if(pre&&me().role!=='owner')nj.ai={by:me().id,ts:G.nowISO(),ok:false}}
    const jid=id||G.uid();sh.oninput=sh.onchange=sh.onclick=null;put('jobs',jid,nj);
    if(ctr()&&!id&&!v('#jk'))return G.toast('Choose a package (or ask the owner for a custom price)');
    if(!id&&bk()&&(num(v('#jm'))||num(v('#jaa')))){const pays=num(v('#jaa'))?[{ts:G.nowISO(),amt:num(v('#jaa')),method:v('#jam'),by:me().id,note:'Advance',rno:nextRno(),...(ctr()?{into:ctrInto(v('#jam')),atCounter:true}:{}),...(apProof?{proof:apProof}:{})}]:[];const fromQ=fromQuote&&num(v('#jm'))===num(fromQuote.total);put('money',jid,fromQ?{total:num(fromQuote.price),pkgName:'',extras:(fromQuote.items||[]).map(x=>({desc:x.name,qty:num(x.qty)||1,rate:num(x.rate??x.amt),disc:0,amt:num(x.amt),...(x.pkg?{pkg:x.pkg,incl:x.incl||''}:{})})),disc:num(fromQuote.disc),pays,quoteNo:fromQuote.no}:{total:num(v('#jm')),pays,extras:[],quoteNo:fromQuote?fromQuote.no:null})}
    if(fromQuote)put('quotes',fromQuote.id,{...fromQuote,status:'booked',jobId:jid,jobNo:no});
    const adv=num(v('#jaa')),pr=num(v('#jm')),am=v('#jam');if(!id)draftClear('job');G.closeModal();G.toast(id?'Saved':'Job '+no+' created');
    if(!id&&pre&&me().role!=='owner'&&!ctr())notifyOwner(`🤖 ${me().name} created job ${no} (${nj.title||nj.client}) from AI paste — please check`);
    if(!id&&ctr()){notifyOwner(`📸 ${me().name} booked at the counter: ${nj.title||nj.client} · job ${no} · ${rs(pr)}${adv?' · advance '+rs(adv)+' '+am:''}`);
      if(adv)setTimeout(()=>G.modal(`<h2>Booking saved · job ${no}</h2><p>Advance ${rs(adv)} received. Give the customer a Candid Cine Frame receipt.</p><div class="row"><button class="btn pri" data-ca="rcpt" data-id="${esc(jid)}" data-v="0">Receipt PDF</button>${nj.phone?`<button class="btn ok" data-ca="rcptwa" data-id="${esc(jid)}" data-v="0">Send on WhatsApp</button>`:''}<button class="btn" data-a="close">Done</button></div>`),300)}
  };
}

/* ---------- calendar ---------- */
function vCal(){
  const t=today(),from=addD(t,-30),to=addD(t,240);
  const E=C.jobs.filter(j=>j.status!=='cancelled').flatMap(j=>(j.events||[]).filter(e=>e.date>=from&&e.date<=to).map(e=>({j,e}))).sort((a,b)=>(a.e.date+(a.e.time||'')).localeCompare(b.e.date+(b.e.time||'')));
  const mine=me()&&restricted()?E.filter(x=>(x.e.crew||[]).some(c=>c.who===me().id)):E;
  let cur='';
  return`<h1>Calendar</h1><p class="sm mut">Last 30 days and the next 8 months. 📅 opens a Google Calendar invite with the crew's emails filled in.</p>${mine.map(({j,e})=>{const m=e.date.slice(0,7);const h=m!==cur?`<h2>${G.monL(m)}</h2>`:'';cur=m;return h+`<div class="card" style="margin-bottom:8px${e.date<t?';opacity:.6':''}"><div class="row calr"><b style="min-width:120px">${G.fmtD(e.date)}</b><b>${esc(j.no)} · ${esc(e.name||'')}</b><span class="mut sm">${esc(j.title||j.client||'')}</span><span class="sp"></span>${calLink(j,e)}<button class="lnk" data-ca="job" data-id="${esc(j.id)}">Open</button></div><div class="sm">${esc(e.time||'')} ${e.venue?'· '+esc(e.venue):''} · Crew: ${(e.crew||[]).map(c=>esc(tname(c.who)||c.name)).join(', ')||'<b style="color:var(--amb)">not assigned</b>'}</div></div>`}).join('')||'<div class="empty">No events.</div>'}`;
}

/* ---------- quotations ---------- */
function advanceOf(q){const a=q.advance||set().advance;return a.type==='pct'?Math.round(num(q.total)*num(a.pct)/100):Math.min(num(a.amt),num(q.total))}
function vQuotes(){
  const L=C.quotes.slice().sort((a,b)=>num(b.seq)-num(a.seq));
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Quotations</h1><span class="sp"></span><button class="btn" data-ca="aipaste">📋 Paste from AI</button><button class="btn pri" data-ca="newquote">New quotation</button></div>${aiPendingCard()}
  ${L.length?`<table class="stack"><thead><tr><th>No.</th><th>Date</th><th>Client</th><th>Event</th><th class="r">Total</th><th>Status</th><th></th></tr></thead><tbody>${L.map(q=>`<tr><td><b>${esc(q.no)}</b></td><td class="nw">${G.fmtD(G.dkey(q.ts))}</td><td>${esc(q.client)}<div class="sm mut">${esc(q.phone||'')}</div></td><td>${esc(q.title||'')}<div class="sm mut">${(q.events||[]).map(e=>G.fmtD(e.date)).join(', ')}</div></td><td class="r">${rs(q.total)}</td><td><span class="pill ${q.status==='booked'?'p-ready':q.status==='lost'?'p-cancelled':''}">${esc({draft:'Draft',sent:'Sent',booked:'Booked · job '+(q.jobNo||''),lost:'Lost'}[q.status]||q.status)}</span></td><td class="r nw"><button class="lnk" data-ca="qprint" data-id="${esc(q.id)}">PDF</button> <button class="lnk" data-ca="qwa" data-id="${esc(q.id)}">WhatsApp</button> ${q.status!=='booked'?`<button class="lnk" data-ca="qedit" data-id="${esc(q.id)}">Edit</button> <button class="lnk" data-ca="qbook" data-id="${esc(q.id)}">Advance paid → job</button> ${q.status!=='lost'?`<button class="lnk" data-ca="qlost" data-id="${esc(q.id)}">Lost</button>`:''}`:''}${mgr()?` <button class="lnk" style="color:var(--red)" data-ca="qdel" data-id="${esc(q.id)}">Delete</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No quotations yet.</div>'}`;
}

/* ---------- AI copy / paste (bookings, quotations, payments) ---------- */
function aiPrompt(){const P=set().packages;
  return`You help Candid Cine Frame (Tamil Hindu wedding & event photography, Colombo) enter details into their studio software.
Read what I give you (WhatsApp chat, invitation, notes or a photo) and reply with ONLY one JSON object, no other text.

Choose "type":
- "booking"   = a confirmed booking (new job)
- "quotation" = a price quotation for a client
- "payment"   = money received for an existing booking

JSON fields (leave out anything you don't know, never invent):
{
  "type": "booking" | "quotation" | "payment",
  "title": "Wedding – Bride & Groom",
  "client": "main contact name",
  "phone": "07XXXXXXXX",
  "email": "",
  "package": "one of: ${P.map(p=>p.name).join(' | ')||'(custom)'}",
  "price": 0,
  "events": [{"date":"YYYY-MM-DD","name":"Wedding","time":"9.30 am","venue":"hall, address"}],
  "contacts": [{"name":"","role":"Bride / Groom / Sister…","phone":""}],
  "extras": [{"name":"Drone","qty":1,"rate":0}],
  "advance": 0,
  "method": "Cash" | "Card" | "Bank transfer",
  "jobNo": "for payments: the job number if known",
  "amount": 0,
  "notes": "anything else useful (rituals, special requests)"
}
Dates must be YYYY-MM-DD. Numbers without commas or "Rs".`}
function aiCopy(){const t=aiPrompt();try{navigator.clipboard.writeText(t);G.toast('Instructions copied. Paste them into ChatGPT or Claude, then add the chat or photo.')}catch(e){G.modal(`<h2>Copy these instructions</h2><textarea rows="14" style="width:100%">${esc(t)}</textarea><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}}
function aiParse(txt){txt=String(txt||'').replace(/```(json)?/gi,'');const a=txt.indexOf('{'),b=txt.lastIndexOf('}');if(a<0||b<a)return null;try{return JSON.parse(txt.slice(a,b+1))}catch(e){try{return JSON.parse(txt.slice(a,b+1).replace(/,\s*([}\]])/g,'$1').replace(/[“”]/g,'"'))}catch(e2){return null}}}
function aiPaste(){
  G.modal(`<h2>📋 Paste details from AI</h2><p class="sm mut">1. Tap <b>🤖 Copy instructions for AI</b> and paste them into ChatGPT / Claude with the WhatsApp chat or invitation photo.<br>2. Copy the AI's answer and paste it here.</p>
  <div class="row"><button class="btn" data-ca="aicopy">🤖 Copy instructions for AI</button></div>
  <textarea id="aitx" rows="10" style="width:100%;margin-top:8px" placeholder='{"type":"booking", ...}'></textarea>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="aigo">Fill the form</button></div>`);
  $q('#aigo').onclick=()=>{const d=aiParse($q('#aitx').value);if(!d)return G.toast('Could not read that. Paste the AI answer (the part with { … }).');aiOpen(d)}}
function aiFindPkg(name){if(!name)return'';const n=String(name).toLowerCase();const P=set().packages;const p=P.find(x=>x.name.toLowerCase()===n)||P.find(x=>n.includes(x.name.toLowerCase())||x.name.toLowerCase().includes(n));return p?p.id:''}
function aiFindJob(d){const dg=s=>String(s||'').replace(/\D/g,'').slice(-9);
  if(d.jobNo){const j=C.jobs.find(x=>String(x.no)===String(d.jobNo).replace(/\D/g,''));if(j)return j}
  if(d.phone){const j=C.jobs.find(x=>dg(x.phone)&&dg(x.phone)===dg(d.phone));if(j)return j}
  if(d.client){const n=String(d.client).toLowerCase();const L=C.jobs.filter(x=>String((x.client||'')+' '+(x.title||'')).toLowerCase().includes(n));if(L.length===1)return L[0]}
  return null}
function aiOpen(d){const t=String(d.type||'').toLowerCase();G.closeModal();
  const evs=(d.events||[]).map(e=>({date:e.date||'',name:e.name||'',time:e.time||'',venue:e.venue||''}));
  const extras=(d.extras||[]).map(x=>({name:x.name||'',qty:num(x.qty)||1,rate:num(x.rate),amt:(num(x.qty)||1)*num(x.rate)}));
  if(t==='quotation')return quoteForm(null,{client:d.client||'',phone:d.phone||'',email:d.email||'',title:d.title||'',pkg:aiFindPkg(d.package),price:num(d.price)||'',events:evs.length?evs:[{date:'',name:'',venue:'',time:''}],items:extras,notes:d.notes||''});
  if(t==='payment'){const j=aiFindJob(d);if(!j){G.toast('Booking not found. Pick it from the list.');return payJobPick()}return payModal(j.id,{amount:num(d.amount||d.advance),method:d.method||'',note:d.notes||''})}
  return jobForm(null,'event',null,{title:d.title||'',client:d.client||'',phone:d.phone||'',email:d.email||'',pkg:aiFindPkg(d.package),price:num(d.price),advance:num(d.advance),method:d.method||'',events:evs,contacts:(d.contacts||[]).map(c=>({name:c.name||'',role:c.role||'',phone:c.phone||''})),notes:d.notes||''})}
function aiPendingCard(){if(!mgr()||me().role!=='owner')return'';const J=C.jobs.filter(j=>j.ai&&!j.ai.ok),Q=C.quotes.filter(q=>q.ai&&!q.ai.ok);if(!J.length&&!Q.length)return'';
  return`<div class="appbox" style="border:2px solid var(--amb);margin-bottom:12px"><b>🤖 Entered from AI paste, please check</b>${J.map(j=>`<div class="row sm" style="margin-top:6px"><span style="flex:1">Job ${esc(j.no)} · ${esc(jobLabel(j))} · by ${esc(tname(j.ai.by))}</span><button class="btn sm" data-ca="job" data-id="${esc(j.id)}">Open</button><button class="btn sm ok" data-ca="aiok" data-id="${esc(j.id)}" data-v="jobs">Approve</button></div>`).join('')}${Q.map(q=>`<div class="row sm" style="margin-top:6px"><span style="flex:1">${esc(q.no)} · ${esc(q.client)} · by ${esc(tname(q.ai.by))}</span><button class="btn sm" data-ca="qedit" data-id="${esc(q.id)}">Open</button><button class="btn sm ok" data-ca="aiok" data-id="${esc(q.id)}" data-v="quotes">Approve</button></div>`).join('')}</div>`}


/* draft autosave for new bookings / quotations */
const drKey=k=>'ccfDraft|'+k+'|'+((me()||{}).id||'');
function draftSave(k,extra){try{const o={};document.querySelectorAll('#sheet [id]').forEach(e=>{if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)&&e.type!=='file')o[e.id]=e.type==='checkbox'?e.checked:e.value});localStorage.setItem(drKey(k),JSON.stringify({o,extra,ts:Date.now()}))}catch(e){}}
function draftGet(k){try{const d=JSON.parse(localStorage.getItem(drKey(k))||'null');return d&&Date.now()-d.ts<7*864e5?d:null}catch(e){return null}}
const draftClear=k=>{try{localStorage.removeItem(drKey(k))}catch(e){}};
function draftApply(d){for(const k in d.o){const e=document.getElementById(k);if(!e||e.type==='file')continue;if(e.type==='checkbox')e.checked=d.o[k];else e.value=d.o[k]}}
function draftWire(k,getExtra,restore){const sh=$q('#sheet');if(!sh)return;const d=draftGet(k);
  if(d){const bar=document.createElement('div');bar.className='appbox';bar.style.marginBottom='8px';bar.innerHTML=`<b>📝 Unsaved ${k==='job'?'booking':'quotation'} from ${G.fmtDT(new Date(d.ts).toISOString())}</b> <button class="btn sm pri" type="button" id="drok">Restore it</button> <button class="btn sm" type="button" id="drno">Start fresh</button>`;const h=sh.querySelector('h2');if(h)h.after(bar);else sh.prepend(bar);
    bar.querySelector('#drok').onclick=e=>{e.stopPropagation();draftApply(d);restore(d.extra||{});bar.remove()};bar.querySelector('#drno').onclick=e=>{e.stopPropagation();draftClear(k);bar.remove()}}
  let tm;const f=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(sh.dataset.dr===k&&$q(k==='job'?'#jgo':'#qgo'))draftSave(k,getExtra())},500)};if(sh._dr){sh.removeEventListener('input',sh._dr);sh.removeEventListener('change',sh._dr)}sh._dr=f;sh.dataset.dr=k;sh.addEventListener('input',f);sh.addEventListener('change',f)}
/* one-tap invoice on WhatsApp */
function invoiceWA(jid){const j=C.jobs.find(x=>x.id===jid),m=money(j),s=set();if(!j)return;if(!m)return G.toast('Add the price first');if(!j.phone)return G.toast('No phone number on this job');
  let mm=m;if(!mm.invoiceNo){mm={...m,invoiceNo:nextInv()};put('money',j.id,mm)}
  const p=pkgById(j.pkg),tot=moneyTotal(j,mm),pd=moneyPaid(mm),xs=extraSheets(j),L=[];
  L.push(`*${s.name}*`,`*Invoice ${mm.invoiceNo}* · Job ${j.no}`,`${j.title||j.client||''}`,'');
  L.push(`${mm.pkgName||(p?p.name:'Package')}: ${rs(num(mm.total))}`);if(num(mm.pkgDisc))L.push(`Package discount: − ${rs(mm.pkgDisc)}`);
  for(const x of mm.extras||[])L.push(`${x.desc}${num(x.qty)>1?' × '+num(x.qty):''}: ${rs(x.amt)}`);if(xs)L.push(`Extra album sheets × ${xs}: ${rs(xs*num(s.extraSheet))}`);if(num(mm.disc))L.push(`Discount: − ${rs(mm.disc)}`);
  L.push('',`*Total: ${rs(tot)}*`,`Paid: ${rs(pd)}`,`*Balance: ${rs(tot-pd)}*`+((tot-pd)>0&&firstDate(j)?` (due by ${G.fmtDY(addD(firstDate(j),-s.balanceDays))})`:''));
  if(s.bank)L.push('',`Bank: ${s.bank}`);L.push('',`Thank you 🙏`,s.phone||'');
  window.open(G.waLink(j.phone,L.join('\n')),'_blank','noopener');G.toast('Opening WhatsApp')}

function quoteForm(id,pre){
  const q=id?C.quotes.find(x=>x.id===id):{events:[{date:'',name:'',venue:'',time:''}],items:[],advance:{...set().advance},disc:0,valid:14,...(pre||{})};
  let E=JSON.parse(JSON.stringify(q.events||[])),I=JSON.parse(JSON.stringify(q.items||[]));const P=set().packages;
  const draw=()=>{$q('#qe').innerHTML=E.map((e,i)=>`<div class="g3" style="margin-bottom:6px"><input type="date" data-qe="${i}" data-f="date" value="${esc(e.date)}" aria-label="Date"><input data-qe="${i}" data-f="name" value="${esc(e.name)}" placeholder="Event (Wedding, Reception…)"><input data-qe="${i}" data-f="venue" value="${esc(e.venue||'')}" placeholder="Venue"><textarea data-qe="${i}" data-f="incl" rows="2" placeholder="Included for this event (one per line, e.g. Photo + video · Drone)" style="grid-column:1/-1">${esc(e.incl||'')}</textarea></div>`).join('');
    $q('#qi').innerHTML=I.map((x,i)=>`<div class="row" style="flex-wrap:nowrap;margin-bottom:6px"><input data-qi="${i}" data-f="name" value="${esc(x.name)}" placeholder="Extra (drone, extra hours, extra crew, travel…)" style="flex:1"><input data-qi="${i}" data-f="qty" inputmode="decimal" value="${esc(x.qty??1)}" placeholder="Qty" style="width:60px" aria-label="Quantity"><input data-qi="${i}" data-f="rate" inputmode="decimal" value="${esc(x.rate??x.amt??'')}" placeholder="Rate Rs." style="width:110px" aria-label="Rate"><span class="sm nw" style="min-width:90px;text-align:right">${rs(num(x.qty??1)*num(x.rate??x.amt))}</span><button class="btn sm" data-ca="qrmi" data-v="${i}" aria-label="Remove">×</button></div>`).join('');tot()};
  const tot=()=>{const p=pkgById($q('#qk').value);const base=num($q('#qp').value);const t=base+G.sum(I,x=>x.amt)-num($q('#qd').value);const at=$q('#qat').value;const adv=at==='pct'?Math.round(t*num($q('#qav').value)/100):Math.min(num($q('#qav').value),t);$q('#qtot').innerHTML=`Total <b>${rs(t)}</b> · advance ${rs(adv)} · balance ${rs(t-adv)} (due ${set().balanceDays} days before the event)`};
  G.modal(`<h2>${id?'Edit '+esc(q.no):'New quotation'}</h2><div class="g2"><label>Client name<input id="qc" value="${esc(q.client||'')}"></label><label>Phone (WhatsApp)<input id="qph" inputmode="tel" value="${esc(q.phone||'')}"></label><label>Email<input id="qm" type="email" value="${esc(q.email||'')}"></label><label>Title<input id="qt" value="${esc(q.title||'')}" placeholder="Wedding – Arjun &amp; Barbora"></label>
  <label>Package<select id="qk"><option value="">Custom</option>${P.map(p=>`<option value="${esc(p.id)}"${q.pkg===p.id?' selected':''}>${esc(p.name)} · ${rs(p.price)}</option>`).join('')}</select></label><label>Package price (Rs.)<input id="qp" inputmode="decimal" value="${esc(q.price??'')}"></label></div>
  <label>What's included for this client <span class="sm mut">(one per line — change or add freely; your saved package stays the same)</span><textarea id="qin" rows="5">${esc(q.incl??((pkgById(q.pkg)||{}).includes||''))}</textarea></label>
  <h3>Events</h3><div id="qe"></div><button class="btn sm" data-ca="qadde">+ Event</button>
  <h3>Extras</h3><div id="qi"></div><div class="row"><button class="btn sm" data-ca="qaddi">+ Extra</button><select id="qalb" style="max-width:260px" aria-label="Add album"><option value="">+ Album / box / extra page…</option>${albumList().map((x,i)=>`<option value="${i}">${esc(x[0])} · ${rs(x[1])}</option>`).join('')}</select></div>
  <div class="g3" style="margin-top:10px"><label>Discount (Rs.)<input id="qd" inputmode="decimal" value="${esc(q.disc||'')}"></label><label>Advance<select id="qat"><option value="fixed"${(q.advance||{}).type!=='pct'?' selected':''}>Fixed amount</option><option value="pct"${(q.advance||{}).type==='pct'?' selected':''}>Percentage</option></select></label><label>Advance Rs. / %<input id="qav" inputmode="decimal" value="${esc((q.advance||{}).type==='pct'?q.advance.pct:(q.advance||{}).amt)}"></label></div>
  <label>Notes on the quotation<textarea id="qn">${esc(q.notes||'')}</textarea></label><div class="hint" id="qtot"></div>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="qgo">Save quotation</button></div>`);
  draw();
  const sh=$q('#sheet');
  $q('#qk').onchange=()=>{const p=pkgById($q('#qk').value);if(p){$q('#qp').value=p.price;$q('#qin').value=p.includes||''}tot()};
  $q('#qalb').onchange=e=>{const x=albumList()[+e.target.value];e.target.value='';if(!x)return;I.push({name:x[0],qty:1,rate:x[1],amt:x[1]});draw();tot()};
  $q('#qat').onchange=()=>{$q('#qav').value=$q('#qat').value==='pct'?set().advance.pct:set().advance.amt;tot()};
  sh.oninput=e=>{const t=e.target;if(t.dataset.qe!=null)E[+t.dataset.qe][t.dataset.f]=t.value;if(t.dataset.qi!=null){const x=I[+t.dataset.qi];x[t.dataset.f]=t.dataset.f==='name'?t.value:t.value;if(x.qty==null)x.qty=1;if(x.rate==null)x.rate=x.amt;x.amt=num(x.qty)*num(x.rate);const sp=t.parentNode.querySelector('span.sm');if(sp)sp.textContent=rs(x.amt)}tot()};
  sh.onclick=e=>{const b=e.target.closest('[data-ca]');if(!b||!['qadde','qaddi','qrmi'].includes(b.dataset.ca))return;e.stopPropagation();if(b.dataset.ca==='qadde')E.push({date:'',name:'',venue:''});if(b.dataset.ca==='qaddi')I.push({name:'',amt:''});if(b.dataset.ca==='qrmi')I.splice(+b.dataset.v,1);draw()};
  if(!id&&!pre)draftWire('quote',()=>({E,I}),x=>{if(x.E)E=x.E;if(x.I)I=x.I;draw()});
  $q('#qgo').onclick=()=>{const v=s=>$q(s).value.trim();if(!v('#qc'))return G.toast('Enter the client name');
    const price=num(v('#qp')),items=I.filter(x=>x.name||num(x.amt)).map(x=>({name:x.name,qty:num(x.qty??1)||1,rate:num(x.rate??x.amt),amt:num(x.amt),...(x.pkg?{pkg:x.pkg,incl:x.incl||''}:{})})),disc=num(v('#qd'));
    const seq=id?q.seq:nextQuoteNo();
    const ev0=E.find(e=>e.name);const nq={...q,seq,no:q.no||'Q-'+G.pad(seq,4),client:v('#qc'),phone:v('#qph'),email:v('#qm'),title:v('#qt')||((ev0?ev0.name:'Event')+' – '+v('#qc')),pkg:v('#qk'),price,items,disc,total:price+G.sum(items,x=>x.amt)-disc,
      advance:v('#qat')==='pct'?{type:'pct',pct:num(v('#qav'))}:{type:'fixed',amt:num(v('#qav'))},events:E.filter(e=>e.date||e.name),incl:v('#qin'),notes:v('#qn'),ts:q.ts||G.nowISO(),by:q.by||me().id,status:q.status||'draft',...(pre&&!id&&me().role!=='owner'?{ai:{by:me().id,ts:G.nowISO(),ok:false}}:{})};
    sh.oninput=sh.onclick=null;if(!id)draftClear('quote');put('quotes',id||G.uid(),nq);G.closeModal();G.toast('Quotation '+nq.no+' saved');if(pre&&!id&&me().role!=='owner')notifyOwner(`🤖 ${me().name} made quotation ${nq.no} (${nq.client}, ${rs(nq.total)}) from AI paste — please check`)};
}
function quoteHTML(q){
  const s=set(),p=pkgById(q.pkg),adv=advanceOf(q),fe=(q.events||[]).map(e=>e.date).filter(Boolean).sort()[0];
  const base=location.href.replace(/[^/]*(\?.*)?(#.*)?$/,''),lk=n=>'LKR '+num(n).toLocaleString('en-LK');
  const ig=((s.web||{}).galleries||[]).find(g=>/instagram/i.test(g.url||''))||{url:'https://www.instagram.com/candidcineframe/'};
  const site=s.website||'https://candidcineframe.com',sh=u=>String(u).replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');
  const inc=String(q.incl??(p&&p.includes)??'').split('\n').filter(Boolean);
  return`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(q.no)} – ${esc(q.client)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet"><style>
  html,body{break-inside:avoid}.card,.g2{break-inside:avoid}
  @page{size:A4;margin:12mm}*{box-sizing:border-box}body{font:10pt/1.45 Inter,Helvetica,Arial,sans-serif;color:#2a1a1c;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .serif{font-family:'Cormorant Garamond',Georgia,serif}.hero{background:#5A0F1A;color:#fbf6ee;border-radius:14px;padding:10px 18px;display:flex;justify-content:space-between;align-items:center}
  .hero img{width:230px;max-height:108px;object-fit:contain;object-position:left}.hero .meta{text-align:right;font-size:9pt;color:#e9d9b8}.hero .meta b{display:block;font-size:11pt;letter-spacing:.18em;color:#C9A24A}
  h2{font:600 14pt 'Cormorant Garamond',Georgia,serif;color:#5A0F1A;margin:10px 0 4px}.hi{font:500 18pt 'Cormorant Garamond',Georgia,serif;color:#5A0F1A;margin:10px 0 0}
  .card{background:#fbf6ee;border:1px solid #eadfca;border-radius:12px;padding:8px 14px}.ev{display:flex;gap:14px;align-items:center}.ev .d{background:#C9A24A;color:#fff;border-radius:10px;padding:4px 8px;text-align:center;font-weight:600;min-width:62px;line-height:1.2}
  .ev .d small{display:block;font-weight:500;font-size:8pt}ul.t{list-style:none;margin:0;padding:0;columns:2;column-gap:22px}ul.t li{padding:2px 0 2px 20px;position:relative;break-inside:avoid}ul.t li:before{content:'✓';position:absolute;left:0;color:#C9A24A;font-weight:700}
  table{width:100%;border-collapse:collapse}td{padding:4px 0;border-bottom:1px dashed #e3d6bd}td.r{text-align:right;white-space:nowrap}.tot td{border:0;font-size:12.5pt;font-weight:600;color:#5A0F1A;padding-top:6px}
  .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.sm{font-size:8.8pt;color:#6b5a5c}.gold{color:#9a7a2c}a{color:#5A0F1A}
  .foot{margin-top:10px;border-top:2px solid #C9A24A;padding-top:10px;display:flex;justify-content:space-between;font-size:8.8pt;color:#6b5a5c}</style></head><body>
  <div class="hero"><img src="${esc(window.WIN?WIN.logo('ccf',true,true):base+'assets/ccf-logo-white.png?r=4')}" alt="Candid Cine Frame"><div class="meta"><b>QUOTATION</b>${esc(q.no)} · ${G.fmtDY(G.dkey(q.ts))}<br>Valid for 14 days</div></div>
  <div class="hi">Hello ${esc(q.client)},</div>
  <p style="margin:0">Thank you for thinking of us for your special day. Here is what we have put together for you. If you would like to change anything, just message us and we will happily adjust it.</p>
  ${(q.events||[]).length?`<h2>Your day</h2><div class="card" style="display:flex;flex-wrap:wrap;gap:6px 22px">${q.events.map(e=>{const d=e.date?new Date(e.date+'T00:00'):null;return`<div class="ev" style="margin:2px 0">${d?`<div class="d">${d.getDate()}<small>${d.toLocaleDateString('en-GB',{month:'short',year:'numeric'})}</small></div>`:''}<div><b>${esc(e.name||'')}</b>${e.time?' · '+esc(e.time):''}<br><span class="sm">${esc(e.venue||'')}</span>${e.incl?`<br><span class="sm">${esc(e.incl).replace(/\n/g,' · ')}</span>`:''}</div></div>`}).join('')}</div>`:''}
  ${inc.length?`<h2>What's included${p||q.pkgName?` <span class="gold" style="font-size:11pt">· ${esc(p?p.name:q.pkgName)}</span>`:''}</h2><div class="card"><ul class="t">${inc.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
  <h2>Your investment</h2><div class="card"><table>
  ${num(q.price)||q.pkg?`<tr><td>${esc(q.pkgName&&(!p||q.pkgName!==p.name)?q.pkgName:p?p.name+' package':'Package')}</td><td class="r">${lk(q.price)}</td></tr>`:''}
  ${(q.items||[]).map(x=>`<tr><td>${esc(x.name)}${num(x.qty)>1?` <span class="sm">(${num(x.qty)} × ${num(x.rate).toLocaleString('en-LK')})</span>`:''}${x.incl?'<div class="sm">'+esc(x.incl).replace(/\n+/g,' · ')+'</div>':''}</td><td class="r">${lk(x.amt)}</td></tr>`).join('')}
  ${num(q.disc)?`<tr><td>Discount</td><td class="r">− ${lk(q.disc)}</td></tr>`:''}
  <tr class="tot"><td>Total</td><td class="r">${lk(q.total)}</td></tr></table></div>
  <div class="g2" style="margin-top:10px"><div class="card"><b class="serif" style="font-size:13pt;color:#5A0F1A">How to book</b><br>Pay the advance of <b>${lk(adv)}</b> to secure your date.<br>Balance <b>${lk(num(q.total)-adv)}</b>, ${s.balanceDays} days before the event${fe?` (by ${G.fmtDY(addD(fe,-s.balanceDays))})`:''}.${s.invoiceBank?`<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #e3d6bd"><b>Bank deposit</b><br>${esc(s.invoiceBank).split(' · ').join('<br>')}</div>`:''}</div>
  <div class="card"><b class="serif" style="font-size:13pt;color:#5A0F1A">See our work</b><br>Our latest films and photos:<br>📸 Instagram: <a href="${esc(ig.url)}">@${esc(sh(ig.url).replace(/^instagram\.com\//,''))}</a><br>🌐 Website: <a href="${esc(site)}">${esc(sh(site))}</a><br><span class="sm">Visit our showroom in Wellawatte to see albums and films on the big screen.</span></div></div>
  <p class="sm" style="margin:8px 0 0">Extra album sheets beyond the package: ${lk(s.extraSheet)} per sheet (${lk(num(s.extraSheet)/2)} per page), paid on delivery.${q.notes?' '+esc(q.notes).replace(/\n/g,' '):''}<br>${esc(s.notes||'')}</p>
  <p class="serif" style="font-size:13pt;color:#5A0F1A;margin:6px 0 0">We would love to be part of your story. ✨</p>
  <div class="foot"><span>${esc(s.name)} · ${esc(s.legal)}<br>${esc(s.address)}</span><span style="text-align:right">${esc(s.phone)}${s.whatsapp?'<br>WhatsApp '+esc(s.whatsapp):''}</span></div>
  <script>window.onload=()=>setTimeout(()=>window.print(),600)<\/script></body></html>`;
}
function printQuote(id){const q=C.quotes.find(x=>x.id===id);const w=window.open('','_blank');if(!w){G.toast('Allow pop-ups to make the PDF');return}w.document.write(quoteHTML(q));w.document.close();if(q.status==='draft')put('quotes',q.id,{...q,status:'sent'})}
function quoteWA(id){const q=C.quotes.find(x=>x.id===id),s=set(),adv=advanceOf(q);
  const t=`*${s.name}*\nHello ${q.client}, thank you for your enquiry 🙏\n\nQuotation *${q.no}*${q.title?' – '+q.title:''}\n${(q.events||[]).map(e=>`• ${G.fmtDY(e.date)} ${e.name||''}${e.venue?' @ '+e.venue:''}`).join('\n')}\n\nTotal: *${rs(q.total)}*\nAdvance to confirm: *${rs(adv)}*\n\nThe full quotation PDF is attached. Please let us know if you have any questions.\n${s.phone}`;
  if(!q.phone)return G.toast('No phone number on this quotation');if(q.status==='draft')put('quotes',q.id,{...q,status:'sent'});
  G.modal(`<h2>Send ${esc(q.no)}</h2><p class="sm mut">1. Tap "PDF" and save it. 2. Send this message and attach the PDF in WhatsApp.</p><pre class="msg">${esc(t)}</pre><div class="row"><button class="btn" data-ca="qprint" data-id="${esc(q.id)}">PDF</button><a class="btn ok" href="${esc(G.waLink(q.phone,t))}" target="_blank" rel="noopener">Open WhatsApp</a><button class="btn" data-a="close">Close</button></div>`)}

/* ---------- receipts ---------- */
const nextRno=()=>Math.max(0,...C.money.flatMap(m=>(m.pays||[]).map(p=>num(p.rno))))+1;
function receiptHTML(j,m,p){
  const s=set(),tot=moneyTotal(j,m),upto=G.sum((m.pays||[]).filter(x=>x.ts<=p.ts),x=>x.amt),bal=tot-upto;
  return`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Receipt R-${G.pad(p.rno,4)} – ${esc(j.client||'')}</title><style>
  @page{size:A5;margin:12mm}body{font:11pt/1.5 Inter,Helvetica,Arial,sans-serif;color:#111;margin:0}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:8px}.top img{width:240px;max-height:100px;object-fit:contain;object-position:left}.meta{text-align:right;font-size:10pt}
  table{width:100%;border-collapse:collapse;margin-top:12px}td{padding:6px 4px;border-bottom:1px solid #ddd}.r{text-align:right}.big{font-size:16pt;font-weight:700}.box{background:#f6f3ec;border-radius:8px;padding:10px 14px;margin-top:12px}.sm{font-size:9pt;color:#555}</style></head><body>
  <div class="top"><img src="${esc(window.WIN?WIN.logo('ccf',false,true):location.href.replace(/[^/]*(\?.*)?(#.*)?$/,'')+'assets/ccf-logo.png?r=4')}" alt="Candid Cine Frame"><div class="meta"><b style="font-size:14pt">RECEIPT</b><br>R-${G.pad(p.rno,4)}<br>${G.fmtDY(G.dkey(p.ts))}</div></div>
  <p>Received with thanks from <b>${esc(j.client||'')}</b>${j.phone?' · '+esc(j.phone):''}</p>
  <div class="box"><div class="big">LKR ${num(p.amt).toLocaleString('en-LK')}</div>${esc(p.method||'')}${p.note?' · '+esc(p.note):''}</div>
  <table><tbody><tr><td>Job</td><td class="r">${esc(j.no)} · ${esc(j.title||'')}</td></tr>
  <tr><td>Event</td><td class="r">${(j.events||[]).map(e=>G.fmtDY(e.date)+' '+esc(e.name||'')).join('<br>')}</td></tr>
  <tr><td>Total for this booking</td><td class="r">LKR ${tot.toLocaleString('en-LK')}</td></tr>
  <tr><td>Paid to date (incl. this receipt)</td><td class="r">LKR ${upto.toLocaleString('en-LK')}</td></tr>
  <tr><td><b>Balance</b></td><td class="r"><b>LKR ${bal.toLocaleString('en-LK')}</b>${bal>0&&firstDate(j)?`<div class="sm">due by ${G.fmtDY(addD(firstDate(j),-s.balanceDays))}</div>`:''}</td></tr></tbody></table>
  <p class="sm">Received by ${esc((G.me()&&p.by===G.me().id)?G.me().name:tname(p.by)||'')}.</p>
  <p class="sm" style="border-top:1px solid #ddd;padding-top:8px">${esc(s.name)} · ${esc(s.legal)} · ${esc(s.address)} · ${esc(s.phone)}</p>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
}
function receipt(jid,i){
  const j=C.jobs.find(x=>x.id===jid),m=money(j);if(!m)return;let p=m.pays[i];
  if(!p.rno){const pays=m.pays.slice();pays[i]={...p,rno:nextRno()};p=pays[i];put('money',j.id,{...m,pays})}
  const w=window.open('','_blank');if(!w){G.toast('Allow pop-ups to make the receipt');return}w.document.write(receiptHTML(j,money(j)||m,p));w.document.close();
}
function receiptWA(jid,i){const j=C.jobs.find(x=>x.id===jid),m=money(j),p=m.pays[i],s=set();const bal=moneyTotal(j,m)-G.sum(m.pays.filter(x=>x.ts<=p.ts),x=>x.amt);
  const t=`*${s.name}*\nThank you${j.client?' '+j.client:''} 🙏\nWe received *${rs(p.amt)}* (${p.method}) for job ${j.no}${j.title?' – '+j.title:''}.${p.rno?'\nReceipt R-'+G.pad(p.rno,4):''}\nBalance: *${rs(bal)}*${bal>0&&firstDate(j)?' (due by '+G.fmtDY(addD(firstDate(j),-s.balanceDays))+')':''}\n${s.phone}`;
  if(!j.phone)return G.toast('No phone number on this job');window.open(G.waLink(j.phone,t),'_blank','noopener')}
/* attachments: storage for office logins; small inline picture for home logins (no storage access) */
async function saveFile(f){if(!f)return null;try{if(!G.restrictedSid())return await G.Store.upload(f)}catch(e){}
  if(/^image\//.test(f.type)){try{let d=await shrinkImg(f,1400,.7);if(d.length>450000)d=await shrinkImg(f,1000,.55);return{data:d,name:f.name,type:'image/jpeg'}}catch(e){G.toast(e.message);return null}}
  G.toast('Could not save this file here — send a photo instead');return null}
const saveProof=saveFile;
const fileBtn=(f,label)=>f?(f.ref?`<button class="lnk" data-a="viewfile" data-ref="${esc(f.ref)}" data-type="${esc(f.type||'')}">${label}</button>`:f.data?`<img class="cthumb" src="${esc(f.data)}" alt="${esc(f.name||'Photo')}" data-ca="cimgview">`:''):'';
function paysList(j,m){return(m.pays||[]).map((p,i)=>`<div class="row sm"><span>${G.fmtDT(p.ts)} · ${esc(p.method)} · <b>${rs(p.amt)}</b>${p.note?' · '+esc(p.note):''}${p.proof?' · '+fileBtn(p.proof,'📎 Proof'):''}${p.into==='gd'?' · <b>held by GLO DIGITAL</b>':p.into==='owner'?' · with owner':''}${p.rno?' · R-'+G.pad(p.rno,4):''}${p.editedBy?`<div class="sm mut">✎ corrected by ${esc(tname(p.editedBy))} ${G.fmtDT(p.editedTs)}${p.wasAmt!=null?' · was '+rs(p.wasAmt):''}</div>`:''}</span><span class="sp"></span><button class="btn sm" data-ca="rcpt" data-id="${esc(j.id)}" data-v="${i}">Receipt PDF</button>${j.phone?`<button class="btn sm ok" data-ca="rcptwa" data-id="${esc(j.id)}" data-v="${i}">WhatsApp</button>`:''}${canInv()?`<button class="btn sm" data-ca="payedit" data-id="${esc(j.id)}" data-v="${i}">✎ Edit</button><button class="btn sm bad" data-ca="paydel" data-id="${esc(j.id)}" data-v="${i}">✕</button>`:''}</div>`).join('')}

/* Correct or remove a payment that was entered wrongly. Owner, plus anyone
   ticked in CCF Settings -> "Who can change prices & invoices". */
function payEditModal(id,i){
  const j=C.jobs.find(x=>x.id===id);if(!j)return;
  if(!canInv()){G.toast('Only the owner (or someone he allows) can change a payment');return}
  const m=money(j);if(!m||!(m.pays||[])[i])return;
  const p=m.pays[i],meth=['Bank transfer','Cash','Card'],into=[['ccf','Candid Cine Frame bank / cash'],['gd','GLO DIGITAL bank'],['gdcash','GLO DIGITAL counter drawer (cash)'],['owner','Owner (personal)']];
  const dtv=String(p.ts||'').slice(0,16);
  G.modal(`<h2>Correct this payment · ${esc(jobLabel(j))}</h2><p class="sm mut">Entered ${G.fmtDT(p.ts)}${p.by?' by '+esc(tname(p.by)):''}${p.rno?' · receipt R-'+G.pad(p.rno,4):''}. The receipt number stays the same.</p>
  <div class="g2"><label>Amount received (Rs.)<input id="pea" inputmode="decimal" value="${esc(p.amt)}"></label><label>Method<select id="pem">${meth.map(x=>`<option${x===p.method?' selected':''}>${x}</option>`).join('')}</select></label><label>Money went into<select id="pei">${into.map(([k,t])=>`<option value="${k}"${k===(p.into||'ccf')?' selected':''}>${t}</option>`).join('')}</select></label><label>Date &amp; time<input id="ped" type="datetime-local" value="${esc(dtv)}"></label><label style="grid-column:1/-1">Note<input id="pen" value="${esc(p.note||'')}" placeholder="Advance, balance, extra pages…"></label><label style="grid-column:1/-1">Why is it being corrected?<input id="per" placeholder="e.g. typed 8,800 instead of 88,000"></label></div>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pego">Save correction</button></div>`);
  $q('#pego').onclick=()=>{
    const a=num($q('#pea').value);if(!(a>0))return G.toast('Enter the amount');
    const why=$q('#per').value.trim();if(!why)return G.toast('Please write why it is being corrected');
    const d=$q('#ped').value,ts=d?new Date(d).toISOString():p.ts;
    const q={...p,amt:a,method:$q('#pem').value,into:$q('#pei').value,note:$q('#pen').value.trim(),ts,
      wasAmt:p.wasAmt!=null?p.wasAmt:num(p.amt),editedBy:me().id,editedTs:G.nowISO(),editWhy:why};
    const pays=m.pays.map((x,k)=>k===i?q:x);
    put('money',j.id,{...m,pays});
    put('chat','job~'+j.id+'~'+G.uid(),{ch:'job~'+j.id,from:me().id,text:'✎ Payment corrected on '+jobLabel(j)+': '+rs(num(p.amt))+' → '+rs(a)+' · '+why,ts:G.nowISO()});
    if(!(me()&&me().role==='owner'))notifyOwner(`✎ ${me().name} corrected a payment on ${jobLabel(j)}: ${rs(num(p.amt))} → ${rs(a)} · ${why}`,true);
    G.closeModal();G.toast('Payment corrected');setTimeout(()=>payModal(j.id),100)};
}

/* ---------- payments ---------- */
function vMoney(){
  const sb=[['cust','Customers'],['inv','Invoices'],['sup','Suppliers'],['exp','Expenses']];
  return`<div class="sub">${sb.map(t=>`<button class="tab${ui.ptab===t[0]?' on':''}" data-ca="ptab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`+({cust:vCust,inv:vInv,sup:vAus,exp:vExp})[ui.ptab]();
}
function vCust(){
  const t=today(),bd=set().balanceDays;
  const rows=C.jobs.filter(j=>j.status!=='cancelled').map(j=>{const m=money(j);if(!m)return null;const tot=moneyTotal(j,m),pd=moneyPaid(m),bal=tot-pd;const due=firstDate(j)?addD(firstDate(j),-bd):'';return{j,m,tot,pd,bal,due}}).filter(Boolean).filter(r=>r.bal>0||ui.jf==='all');
  rows.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const mo=G.mkey(new Date()),inM=G.sum(C.money.flatMap(m=>m.pays||[]).filter(p=>G.mkey(p.ts)===mo),p=>p.amt);
  return`<div class="tiles"><div class="tile hot"><span>Customers still owe</span><b>${rs(G.sum(rows,r=>r.bal))}</b></div><div class="tile${rows.some(r=>r.due&&r.due<t)?' bad':''}" role="button" tabindex="0" data-ca="overdue" style="cursor:pointer"><span>Overdue balances ›</span><b>${rs(G.sum(rows.filter(r=>r.due&&r.due<t),r=>r.bal))}</b></div><div class="tile" role="button" tabindex="0" data-ca="recvd" style="cursor:pointer"><span>Received this month ›</span><b>${rs(inM)}</b></div></div>
  ${rows.length?`<table class="stack"><thead><tr><th>Job</th><th>First event</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th><th>Balance due</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr${r.due&&r.due<t?' class="warn"':''}><td><b>${esc(r.j.no)}</b> ${esc(r.j.title||r.j.client||'')}${extraSheets(r.j)?`<div class="sm mut">incl. ${extraSheets(r.j)} extra sheets</div>`:''}${r.m.followUp?`<div class="sm"><span class="pill">Follow-up: ${esc(tname(r.m.followUp.who)||r.m.followUp.who)}</span> <span class="mut">${esc(r.m.followUp.why||'')}</span></div>`:''}${r.m.checkNote?`<div class="sm" style="color:var(--amb)">⚠ ${esc(r.m.checkNote)}</div>`:''}</td><td class="nw">${G.fmtD(firstDate(r.j))}</td><td class="r">${rs(r.tot)}</td><td class="r">${rs(r.pd)}</td><td class="r"><b>${rs(r.bal)}</b></td><td class="nw">${r.due?G.fmtD(r.due)+(r.due<t?' <b style="color:var(--red)">overdue</b>':''):'—'}</td><td class="r nw"><button class="btn sm" data-ca="pay" data-id="${esc(r.j.id)}">Add payment</button>${r.j.phone&&r.bal>0?` <a class="btn sm" href="${esc(G.waLink(r.j.phone,`*${set().name}*\nHello ${r.j.client||''}, a gentle reminder that the balance of *${rs(r.bal)}* for job ${r.j.no} is due${r.due?' by '+G.fmtDY(r.due):''}. Thank you!`))}" target="_blank" rel="noopener">Remind</a>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">No balances to collect.</div>'}
  <p class="sm mut">Jobs without a price don't show here — open the job and add a payment to set its price.</p>`;
}
function payModal(id,pre){
  const j=C.jobs.find(x=>x.id===id),m=money(j)||{total:0,pays:[],extras:[]};
  G.modal(`<h2>Payment · ${esc(jobLabel(j))}</h2><div class="g2"><label>Package / agreed price (Rs.)<input id="pt" inputmode="decimal" value="${esc(m.total||'')}"${canInv()?'':' readonly title="Only the owner (or someone he allows) can change prices"'}></label><label>Amount received now (Rs.)<input id="pa" inputmode="decimal"></label><label>Method<select id="pm"><option>Bank transfer</option><option>Cash</option><option>Card</option></select></label><label>Money went into<select id="pin2">${ctr()?'<option value="gdcash">GLO DIGITAL counter drawer (cash)</option>':''}<option value="ccf">Candid Cine Frame bank / cash</option><option value="gd">GLO DIGITAL bank</option><option value="owner">Owner (personal)</option></select></label><label>Note<input id="pn" placeholder="Advance, balance, extra pages…"></label>${canInv()?`<label style="grid-column:1/-1">Add an extra charge (optional)<input id="pxn" placeholder="e.g. extra frame"></label><label>Extra amount (Rs.)<input id="pxa" inputmode="decimal"></label>`:''}<label style="grid-column:1/-1">Proof (bank slip photo or transfer PDF, optional)<input type="file" id="pproof" accept="image/*,application/pdf"></label></div>${canInv()?`<p class="sm"><button class="lnk" data-ca="invedit" data-id="${esc(j.id)}">✎ Edit all invoice lines (quantity, rate, discount)</button></p>`:''}
  ${(m.pays||[]).length?`<h3>Payments so far</h3>${paysList(j,m)}`:''}
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pgo">Save</button></div>`);
  if(pre){if(pre.amount)$q('#pa').value=pre.amount;if(pre.method&&[...$q('#pm').options].some(o=>o.value===pre.method))$q('#pm').value=pre.method;if(pre.note)$q('#pn').value=pre.note;if(ctr()&&pre.method==='Cash')$q('#pin2').value='gdcash'}
  $q('#pgo').onclick=async()=>{const v=s=>$q(s)?$q(s).value.trim():'';const nm={...m,total:canInv()?num(v('#pt')):num(m.total),pays:[...(m.pays||[])],extras:[...(m.extras||[])]};const got=num(v('#pa'));let proof=null;const pf=$q('#pproof')&&$q('#pproof').files[0];
    if(pf){$q('#pgo').disabled=true;$q('#pgo').textContent='Saving…';proof=await saveProof(pf);if(!proof){$q('#pgo').disabled=false;$q('#pgo').textContent='Save';return}}
    if(got&&ctr()&&v('#pm')==='Cash'&&v('#pin2')!=='gdcash'&&!confirm('Cash taken at the counter usually goes into the GLO DIGITAL drawer. Save it as "'+$q('#pin2').selectedOptions[0].text+'" anyway?')){$q('#pgo').disabled=false;$q('#pgo').textContent='Save';return}
    if(got)nm.pays.push({ts:G.nowISO(),amt:got,method:v('#pm'),into:ctr()&&v('#pm')==='Card'?'gd':v('#pin2'),...(ctr()?{atCounter:true}:{}),note:v('#pn'),by:me().id,rno:nextRno(),...(proof?{proof}:{})});else if(proof&&nm.pays.length){const k=nm.pays.length-1;nm.pays[k]={...nm.pays[k],proof}}if(num(v('#pxa')))nm.extras.push({desc:v('#pxn'),qty:1,rate:num(v('#pxa')),amt:num(v('#pxa'))});put('money',j.id,nm);G.closeModal();
    if(got&&!(me()&&me().role==='owner'))notifyOwner(`📸 ${me().name} took ${rs(got)} ${v('#pm')} for ${jobLabel(j)}${ctr()?' at the GLO counter':''}`);
    if(got){const i=nm.pays.length-1;G.modal(`<h2>Payment saved · ${esc(jobLabel(j))}</h2><p>${rs(got)} received · receipt R-${G.pad(nm.pays[i].rno,4)} · balance ${rs(moneyTotal(j,nm)-moneyPaid(nm))}</p><div class="row"><button class="btn pri" data-ca="rcpt" data-id="${esc(j.id)}" data-v="${i}">Receipt PDF</button>${j.phone?`<button class="btn ok" data-ca="rcptwa" data-id="${esc(j.id)}" data-v="${i}">Send on WhatsApp</button>`:''}<button class="btn" data-a="close">Done</button></div>`)}else G.toast('Saved')};
}

/* ---------- drives ---------- */
function vDrives(){
  const q=ui.dq.trim().toLowerCase();
  const on=id=>C.jobs.filter(j=>(j.drives||[]).some(d=>d.drive===id));
  const fileHits=q.length>1?C.drives.flatMap(d=>(d.index||[]).filter(n=>String(n).toLowerCase().includes(q)).map(n=>({d,n}))).slice(0,40):[];
  const mailHits=q.length>1&&!restricted()?mailFind(q).slice(0,40):[];
  const oldHits=q.length>1&&!restricted()?C.oldorders.filter(o=>(String(o.no)===q.replace(/\D/g,'')&&/^\d+$/.test(q.trim()))||String(o.text||'').toLowerCase().includes(q)).sort((a,b)=>num(a.no)-num(b.no)).slice(0,40):[];
  const hits=q?C.jobs.filter(j=>[j.no,j.title,j.client].join(' ').toLowerCase().includes(q)||(j.drives||[]).some(d=>String(d.folder||'').toLowerCase().includes(q))):[];
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Drives</h1><span class="sp"></span><input id="dq" type="search" placeholder="Find… job no., name, file or email" value="${esc(ui.dq)}" style="flex:0 1 280px" aria-label="Find a job on the drives">${mgr()?'<button class="btn pri" data-ca="drive">Add drive</button>':''}</div>
  ${q?`<div class="card" style="margin-bottom:14px"><b>Found ${hits.length}</b>${hits.map(j=>`<div class="sm" style="margin-top:6px"><button class="lnk" data-ca="job" data-id="${esc(j.id)}">${esc(jobLabel(j))}</button> → ${(j.drives||[]).map(d=>`<b>${esc(driveName(d.drive))}</b>${d.folder?' ('+esc(d.folder)+')':''}`).join(', ')||'<span style="color:var(--red)">not on any drive</span>'}</div>`).join('')}</div>`:''}
  ${fileHits.length?`<div class="card" style="margin-bottom:14px"><b>💾 Files on the hard disks · ${fileHits.length}${fileHits.length>=40?'+':''}</b>${fileHits.map(x=>`<div class="sm" style="margin-top:4px">${esc(x.n)} → <b>${esc(x.d.name)}</b></div>`).join('')}</div>`:''}
  ${oldHits.length?`<div class="card" style="margin-bottom:14px"><b>📒 Old order books (GLO Product schedules 2016–2026) · ${oldHits.length}${oldHits.length>=40?'+':''}</b>${oldHits.map(o=>`<div class="sm" style="margin-top:4px"><b>${esc(o.no)}</b> · ${esc(o.text)}</div>`).join('')}</div>`:''}
  ${mailHits.length?`<div class="card" style="margin-bottom:14px"><b>✉️ Old emails (glostoryalbum) · ${mailHits.length}${mailHits.length>=40?'+':''}</b>${mailList(mailHits)}</div>`:''}
  <div class="att">${C.drives.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(d=>{const L=on(d.id),used=num(d.usedTB),cap=num(d.sizeTB);return`<div class="card"><div class="row"><b style="font-size:16px">💾 ${esc(d.name)}</b><span class="sp"></span>${mgr()?`<button class="lnk" data-ca="drive" data-id="${esc(d.id)}">Edit</button>`:''}</div>
  ${cap?`<div class="sm mut">${used?used+' TB used · ':''}${d.freeGB?'<b>'+d.freeGB+' GB free</b> · ':''}${cap} TB</div><div style="background:var(--line);border-radius:4px;height:8px;margin:6px 0"><div class="bar" style="height:8px;width:${Math.min(100,used/cap*100)}%;${used/cap>.85?'background:var(--red)':''}"></div></div>`:''}
  <div class="sm">${L.length} job${L.length===1?'':'s'}${d.updated?` · checked ${G.fmtD(d.updated)}`:''}</div>
  <details><summary class="sm">Show jobs${d.other?' & other folders':''}</summary><div class="sm">${L.map(j=>`${esc(j.no)} ${esc(j.title||j.client||'')}`).join('<br>')}${d.other?`<br><span class="mut">Also: ${esc(d.other)}</span>`:''}</div></details></div>`}).join('')}</div>`;
}
function driveModal(id){
  const d=id?C.drives.find(x=>x.id===id):{};
  G.modal(`<h2>${id?'Edit drive':'Add drive'}</h2><div class="g2"><label style="grid-column:1/-1">Name<input id="dn" value="${esc(d.name||'')}" placeholder="06 – WD 22"></label><label>Size (TB)<input id="ds" inputmode="decimal" value="${esc(d.sizeTB||'')}"></label><label>Used (TB)<input id="du" inputmode="decimal" value="${esc(d.usedTB||'')}"></label><label>Free (GB)<input id="df" inputmode="decimal" value="${esc(d.freeGB||'')}"></label><label>Used for<select id="dk"><option value="">Full backups</option><option value="selection"${d.kind==='selection'?' selected':''}>Photo selections only</option></select></label><label>Where it's kept<input id="dl" value="${esc(d.place||'')}"></label><label style="grid-column:1/-1">Other folders on this drive<input id="do" value="${esc(d.other||'')}" placeholder="Audio, Design and PSD, LUTs…"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="dgo">Save</button></div>`);
  $q('#dgo').onclick=()=>{const v=s=>$q(s).value.trim();if(!v('#dn'))return;put('drives',id||'d'+G.uid(),{...d,name:v('#dn'),sizeTB:num(v('#ds'))||null,usedTB:num(v('#du'))||null,freeGB:num(v('#df'))||null,place:v('#dl'),other:v('#do'),kind:v('#dk')||null,updated:today()});G.closeModal()};
}
function addDriveModal(jid){const j=C.jobs.find(x=>x.id===jid);
  G.modal(`<h2>Add drive copy · ${esc(jobLabel(j))}</h2><div class="g2"><label>Drive<select id="sd">${driveOpts()}</select></label><label>Folder name<input id="sf" value="${esc(ddmmyyyy(firstDate(j))+' '+((j.events||[])[0]||{}).name||'')}"></label><label>Photo size (GB)<input id="sp" inputmode="decimal"></label><label>Video size (GB)<input id="sv" inputmode="decimal"></label><label>What was backed up<select id="sw"><option value="both"${j.photo&&j.video?' selected':''}>Photos &amp; video</option><option value="photo"${j.photo&&!j.video?' selected':''}>Photos only (RAW &amp; JPG)</option><option value="video"${j.video&&!j.photo?' selected':''}>Video only</option></select></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="sgo">Add</button></div>`);
  $q('#sgo').onclick=()=>{const v=s=>$q(s).value.trim();const isSel=(C.drives.find(x=>x.id===v('#sd'))||{}).kind==='selection';const w=v('#sw')||'both';const dr=[...(j.drives||[]),{drive:v('#sd'),folder:v('#sf'),what:isSel?null:w,photoGB:num(v('#sp'))||null,videoGB:num(v('#sv'))||null,kind:isSel?'selection':null,ts:G.nowISO()}];const st={...(j.steps||{})};const by=me().id;if(isSel){}else if(!st.backup)st.backup={ts:G.nowISO(),by,drive:v('#sd'),what:w};else if(st.backup.what&&st.backup.what!=='both'&&w!==st.backup.what){st.backup={...st.backup,what:'both'}}else if(!st.backup2&&new Set(dr.filter(x=>x.kind!=='selection').map(x=>x.drive)).size>=2)st.backup2={ts:G.nowISO(),by,drive:v('#sd')};put('jobs',j.id,{...j,drives:dr,steps:st});setTimeout(()=>jobModal(j.id),120)}}

/* ---------- commissions ---------- */
function earnings(sid){
  const E=[];
  for(const j of C.jobs){if(j.status==='cancelled')continue;
    for(const e of j.events||[])for(const c of e.crew||[])if(c.who===sid&&done(j,'shot')){const a=crewAmt(c)+num(c.transport);if(a)E.push({date:e.date,job:j,desc:`${e.name||'Event'}${c.pay&&c.pay!=='full'?' ('+{half:'half',p30:'30 photos',p100:'100 photos',custom:'custom',none:''}[c.pay]+')':''}${num(c.transport)?' + transport':''}`,amt:a})}
    for(const k of ['selected','edited','design','vedit','vfinal']){const st=(j.steps||{})[k],p0=(j.steps||{}).printing,pr=(j.steps||{}).qc||(p0&&G.dkey(p0.ts)<'2026-12-05'?p0:null);if(k==='design'&&!pr)continue;if(st&&st.by===sid&&num(st.amt))E.push({date:G.dkey(k==='design'?pr.ts:st.ts),job:j,desc:(k==='design'?'Album designed · printed & quality checked':STEPS[k].l)+(st.sheets?` ${st.sheets} sheets`:'')+(st.level?' '+st.level:''),amt:num(st.amt)})}}
  for(const p of C.pay[sid]||[])if(p.type==='earn')E.push({date:p.date,pm:p.pm||(p.ts?G.mkey(p.ts):String(p.date).slice(0,7)),desc:p.desc,amt:num(p.amt),manual:p.id,job:p.job?C.jobs.find(j=>j.id===p.job):null,flags:p.flags||[]});
  return E.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
/* Excel-style pay table (15 Dec): the owner edits anyone's lines; each crew member only their own. */
const payCan=sid=>!!me()&&(me().role==='owner'||me().id===sid);
const payOwner=()=>!!me()&&me().role==='owner';
function payTable(sid,e,p,m){const ed=payCan(sid),own=payOwner(),cur=m===G.mkey(new Date());
  const J=C.jobs.filter(j=>j.status!=='cancelled').sort((a,b)=>num(b.no)-num(a.no)).slice(0,120);
  const jobSel=(id,v,dis)=>`<select class="xc" data-pc="job" data-id="${esc(id)}"${dis?' disabled':''}><option value="">—</option>${J.map(j=>`<option value="${esc(j.id)}"${j.id===v?' selected':''}>${esc(jobLabel(j))}</option>`).join('')}${v&&!J.find(j=>j.id===v)?`<option value="${esc(v)}" selected>${esc(v)}</option>`:''}</select>`;
  const cell=(id,f,val,dis,type)=>`<input class="xc${f==='amt'?' r':''}" data-pc="${f}" data-id="${esc(id)}" value="${esc(val==null?'':val)}"${type?` type="${type}"`:''}${f==='amt'?' inputmode="decimal"':''}${dis?' disabled':''}>`;
  const rows=e.map(x=>{if(!x.manual)return`<tr class="xauto"><td>${G.fmtD(x.date)}</td><td>${x.job?esc(jobLabel(x.job)):''}</td><td>${esc(x.desc)} <span class="pill">auto</span></td><td class="r">${rs(x.amt)}</td><td></td></tr>`;
      const r=(C.pay[sid]||[]).find(y=>y.id===x.manual)||{};return`<tr><td>${cell(x.manual,'date',r.date,!ed,'date')}</td><td>${jobSel(x.manual,r.job,!ed)}</td><td>${cell(x.manual,'desc',r.desc,!ed)}${(x.flags||[]).map(f=>` <b style="color:var(--red)">⚠ ${esc(f)}</b>`).join('')}</td><td>${cell(x.manual,'amt',r.amt,!ed)}</td><td class="r">${ed?`<button class="lnk" data-ca="rmpay" data-v="${esc(x.manual)}" aria-label="Delete line">🗑</button>`:''}</td></tr>`}).join('')
    +p.map(x=>`<tr class="xpaid"><td>${cell(x.id,'date',x.date,!own,'date')}</td><td>Paid · ${esc(x.method||'')}</td><td>${cell(x.id,'desc',x.desc,!own)}</td><td>${cell(x.id,'amt',x.amt,!own)}</td><td class="r">${own?`<button class="lnk" data-ca="rmpay" data-v="${esc(x.id)}" aria-label="Delete payment">🗑</button>`:''}</td></tr>`).join('');
  return`<div class="xlwrap"><table class="xl"><thead><tr><th style="width:130px">Date</th><th style="width:28%">Job</th><th>Work</th><th class="r" style="width:110px">Amount (Rs.)</th><th style="width:40px"></th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="mut sm">No lines yet.</td></tr>'}</tbody></table></div>${ed&&cur?`<button class="btn sm" data-ca="payrow" data-id="${esc(sid)}">+ Add a line</button>`:''}`;
}
function payCell(t){const sid=ui.who,id=t.dataset.id,f=t.dataset.pc,L=C.pay[sid]||[],r=L.find(x=>x.id===id);if(!r)return;
  if(r.type==='paid'?!payOwner():!payCan(sid)){G.toast('Only the owner or the person can change this');G.render();return}
  let v=t.value.trim();if(f==='amt')v=num(v);if(f==='job')v=v||null;if(String(r[f]??'')===String(v??''))return;
  const d={...r,[f]:v,editedBy:me().id,editedTs:G.nowISO()};delete d.id;put('pay/'+sid,id,d);
  if(!payOwner())notifyOwner(`✏️ ${tname(sid)} changed a pay line: ${f==='amt'?rs(r.amt)+' → '+rs(v):f==='desc'?'"'+(r.desc||'')+'" → "'+v+'"':f+' changed'}${r.desc&&f!=='desc'?' · '+r.desc:''}`);
}
function vPay(){
  const people=restricted()?team().filter(t=>t.id===me().id):team().filter(t=>t.role!=='owner');
  if(!ui.who||!people.find(p=>p.id===ui.who))ui.who=(people[0]||{}).id;
  const sid=ui.who;if(!sid)return'<div class="empty">No team members yet.</div>';
  const E=earnings(sid),P=(C.pay[sid]||[]).filter(p=>p.type==='paid').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const earned=G.sum(E,e=>e.amt),paid=G.sum(P,p=>p.amt);
  const pmOf=e=>e.pm||String(e.date).slice(0,7);const months=[...new Set([...E.map(pmOf),...P.map(p=>String(p.date).slice(0,7))])].sort().reverse();
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">${restricted()?'My pay':'Commissions'}</h1><span class="sp"></span>${restricted()?'<button class="btn pri" data-ca="earn">+ Add my work</button>':''}${!restricted()?`<select id="pw" aria-label="Person">${people.map(p=>`<option value="${esc(p.id)}"${p.id===sid?' selected':''}>${esc(p.name)}</option>`).join('')}</select><button class="btn" data-ca="earn">Add work / opening balance</button><button class="btn pri" data-ca="paid">Record payment</button>`:''}</div>
  <div class="tiles"><div class="tile"><span>Earned (all time)</span><b>${rs(earned)}</b></div><div class="tile"><span>Paid</span><b>${rs(paid)}</b></div><div class="tile hot"><span>Balance to pay</span><b>${rs(earned-paid)}</b></div></div>
  <p class="sm mut">Commission is added automatically when an event is marked done (crew pay) and when selection, editing or album design is ticked (album design pay counts once the album is <b>back from the printer and quality checked</b>). Other work: tap <b>Add my work</b>. <b>Work is paid by the month it is entered</b>: November work entered in December is paid with December's commission. ⚠ marks an amount different from the usual rate or a possible double entry.</p>
  <p class="sm mut">📝 <b>Type straight into the table</b> like Excel — changes save when you leave the cell. ${payCan(sid)?'You can change or delete your own lines.':''} Grey lines come from the job steps automatically and change there.</p>
  ${(()=>{const cm=G.mkey(new Date());return months.includes(cm)?'':`<h3>${G.monL(cm)} · to pay ${rs(0)}</h3>${payTable(sid,[],[],cm)}`})()}
  ${months.map(m=>{const e=E.filter(x=>pmOf(x)===m),p=P.filter(x=>String(x.date).startsWith(m));const ok=(set().payOk||{})[sid+'~'+m];return`<h3>${G.monL(m)} · to pay ${rs(G.sum(e,x=>x.amt))} ${ok?`<span class="pill p-ready">✓ Approved by owner ${G.fmtD(G.dkey(ok.ts))}</span>`:(me()&&me().role==='owner'?`<button class="btn sm pri" data-ca="payok" data-id="${esc(sid)}" data-v="${m}">Approve ${G.monL(m)}</button>`:'<span class="pill">⏳ Waiting owner approval</span>')}<span class="sm mut"> (paid on the 15th of the next month)</span>${p.length?' · paid '+rs(G.sum(p,x=>x.amt)):''}</h3>${payTable(sid,e,p,m)}`}).join('')||'<div class="empty">Nothing yet.</div>'}`;
}
function payEntry(type){const sid=ui.who;if(type!=='earn')return payEntryOld(type);
  const r=set().rates,KIND=[['full','Event (full day)',r.full],['half','Event (half day)',r.half],['p30','30 photos pack',r.p30],['p100','100 photos pack',r.p100],['album','Album design (per sheet)',r.sheet],['mini','Mini album design (per sheet)',r.sheetMini],['editS','Photo editing · Silver',r.editSilver],['editG','Photo editing · Gold',r.editGold],['sel','Photo selection',r.selection],['out','Outside album (per sheet)',r.sheet],['other','Other (transport, extra hour…)',0]];
  const J=C.jobs.filter(j=>j.status!=='cancelled').sort((a,b)=>num(b.no)-num(a.no)).slice(0,80);
  G.modal(`<h2>Add work for ${esc(tname(sid))}</h2><div class="g2">
  <label style="grid-column:1/-1">Job<select id="ej"><option value="">— Not in the app (outside album / old job) —</option>${J.map(j=>`<option value="${esc(j.id)}">${esc(jobLabel(j))}</option>`).join('')}</select></label>
  <label>Work<select id="ek">${KIND.map(k=>`<option value="${k[0]}">${esc(k[1])}${k[2]?' · '+rs(k[2]):''}</option>`).join('')}</select></label><label id="esl">Sheets<input id="es" inputmode="numeric"></label>
  <label>Date of the work<input id="ed" type="date" value="${today()}"></label><label>Amount (Rs.)<input id="ea" inputmode="decimal"></label>
  <label style="grid-column:1/-1">Description<input id="ex" placeholder="e.g. Puberty 12×28 – 24 sheets · customer name"></label></div>
  <p class="sm mut">Paid with <b>${G.monL(G.mkey(new Date()))}</b> commission (the month you enter it). Album design pay only counts after the album is back from the printer and quality checked.</p>
  <div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ego">Save</button></div>`);
  const kOf=()=>KIND.find(k=>k[0]===$q('#ek').value),exp=()=>{const k=kOf();return['album','mini','out'].includes(k[0])?num($q('#es').value)*k[2]:k[2]};
  const upd=()=>{const k=kOf();$q('#esl').style.display=['album','mini','out'].includes(k[0])?'':'none';if(!$q('#ea').dataset.t)$q('#ea').value=exp()||''};
  $q('#ek').onchange=upd;$q('#es').oninput=upd;$q('#ea').oninput=()=>{$q('#ea').dataset.t='1'};upd();
  $q('#ego').onclick=()=>{const v=s=>{const e=$q(s);return e?e.value.trim():''};const amt=num(v('#ea'));if(!amt)return G.toast('Enter the amount');const k=kOf(),job=v('#ej');
    if(['album','mini','out'].includes(k[0])&&!num(v('#es')))return G.toast('Enter the number of sheets');
    if(job&&['album','mini'].includes(k[0])){const j=C.jobs.find(x=>x.id===job);if(j&&!(j.steps||{}).qc)return G.toast('Album pay counts only after the album is back from the printer and quality checked');}
    const flags=[],e1=exp();if(e1&&amt!==e1)flags.push(`${amt<e1?'lower':'higher'} than usual (${rs(e1)})`);
    const same=x=>x.type==='earn'&&((job&&x.job===job&&x.kind===k[0])||(!job&&x.kind===k[0]&&String(x.desc||'').trim().toLowerCase()===v('#ex').toLowerCase()&&v('#ex')));
    if((C.pay[sid]||[]).some(same))flags.push('maybe entered twice');
    if(job){const j=C.jobs.find(x=>x.id===job),st=(j&&j.steps)||{},auto={sel:'selected',editS:'edited',editG:'edited',album:'design',mini:'design'}[k[0]];if(auto&&st[auto]&&st[auto].by===sid&&num(st[auto].amt))flags.push('already paid automatically from the job step');if(['full','half'].includes(k[0])&&(j.events||[]).some(e=>(e.crew||[]).some(c=>c.who===sid)))flags.push('crew pay already comes from the event');}
    const d={type:'earn',date:v('#ed'),pm:G.mkey(new Date()),amt,kind:k[0],sheets:num(v('#es'))||null,job:job||null,desc:v('#ex')||k[1]+(num(v('#es'))?' · '+num(v('#es'))+' sheets':''),flags,by:me().id,ts:G.nowISO()};put('pay/'+sid,G.uid(),d);
    if(!(me()&&me().role==='owner'))notifyOwner(`💰 ${tname(sid)} added work: ${d.desc}${job?' · '+jobLabel(C.jobs.find(x=>x.id===job)):''} · ${rs(amt)}${String(d.date).slice(0,7)!==d.pm?' · (work from '+G.monL(String(d.date).slice(0,7))+', paid with '+G.monL(d.pm)+')':''}${flags.length?' · ⚠ '+flags.join(', '):''}`);
    G.closeModal();G.toast(flags.length?'Saved · ⚠ '+flags.join(', '):'Saved')}}
function payEntryOld(type){const sid=ui.who;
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
  return`<div class="row" style="margin-bottom:12px"><h2 style="margin:0">Suppliers · Austriya Printing</h2><span class="sp"></span><button class="btn" data-ca="aus" data-v="bill">Add album bill</button><button class="btn pri" data-ca="aus" data-v="pay">Record payment</button><button class="btn" data-ca="ausprint">Print / PDF</button></div>
  <div class="tiles"><div class="tile hot"><span>We owe Austriya</span><b>${rs(bal)}</b></div><div class="tile"><span>Albums billed this month</span><b>${rs(G.sum(L.filter(x=>String(x.date).startsWith(G.mkey(new Date()))),x=>x.debit))}</b></div></div>
  ${todo.length?`<div class="card" style="background:var(--ambb);margin-bottom:12px"><b>Sent to print but not on the ledger yet:</b>${todo.map(j=>`<div class="row sm"><span>${esc(jobLabel(j))} · ref ${esc(j.steps.printing.ref)}${j.steps.printing.cost?' · '+rs(j.steps.printing.cost):''}</span><span class="sp"></span><button class="btn sm" data-ca="aus" data-v="bill" data-id="${esc(j.id)}">Add</button></div>`).join('')}</div>`:''}
  <table class="stack"><thead><tr><th>Date</th><th>Ref</th><th>Details</th><th>Job</th><th class="r">Bill</th><th class="r">Paid</th><th class="r">Balance</th><th></th></tr></thead><tbody>${rows.reverse().map(x=>`<tr><td class="nw">${G.fmtD(x.date)}</td><td>${esc(x.ref||'')}</td><td>${esc(x.desc||'')}</td><td>${x.job?esc((C.jobs.find(j=>j.id===x.job)||{}).no||''):''}</td><td class="r">${num(x.debit)?rs(x.debit):''}</td><td class="r">${num(x.credit)?rs(x.credit):''}</td><td class="r">${rs(x.bal)}</td><td><button class="lnk" data-ca="rmaus" data-id="${esc(x.id)}">Delete</button></td></tr>`).join('')}</tbody></table>`;
}
function ausModal(type,jid){const j=jid&&C.jobs.find(x=>x.id===jid),p=j&&j.steps.printing;
  G.modal(`<h2>${type==='pay'?'Payment to Austriya':'Album bill from Austriya'}</h2><div class="g2"><label>Date<input id="ad" type="date" value="${today()}"></label><label>Amount (Rs.)<input id="aa" inputmode="decimal" value="${esc(p&&p.cost||'')}"></label><label>${type==='pay'?'Cheque / transfer ref':'Invoice ref (P0…)'}<input id="ar"></label>${type!=='pay'?`<label>Job<select id="aj"><option value="">—</option>${C.jobs.slice().sort((a,b)=>num(b.no)-num(a.no)).map(x=>`<option value="${esc(x.id)}"${x.id===jid?' selected':''}>${esc(jobLabel(x))}</option>`).join('')}</select></label>`:''}${type==='pay'?`<label>Paid by<select id="afr"><option value="ccf">Candid Cine Frame</option><option value="gd">GLO DIGITAL</option><option value="owner">Owner</option></select></label>`:''}<label style="grid-column:1/-1">Details<input id="ax" value="${esc(p?'Sales A/c – '+p.ref+' – '+(j.title||''):'')}"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ago">Save</button></div>`);
  $q('#ago').onclick=()=>{const v=s=>{const e=$q(s);return e?e.value.trim():''};const a=num(v('#aa'));if(!a)return;put('aus',G.uid(),{date:v('#ad'),ref:v('#ar'),desc:v('#ax'),job:v('#aj')||null,debit:type==='pay'?0:a,credit:type==='pay'?a:0,from:v('#afr')||null,ts:G.nowISO(),by:me().id});G.closeModal()}}

/* ---------- settings ---------- */
function vSet(){const s=set();
  const permPeople=[...(G.gloStaff()||[]).filter(x=>x.active!==false&&x.role!=='owner').map(x=>({id:x.id,name:x.name,co:'GLO DIGITAL'})),...team().filter(t=>t.role!=='owner'&&t.role!=='freelancer').map(t=>({id:t.id,name:t.name,co:'Candid Cine Frame'}))];
  const permCard=G.me()&&G.me().role==='owner'?`<div class="card" style="margin-bottom:12px"><h3 style="margin-top:0">✎ Who can change prices &amp; invoices</h3><p class="sm mut">You always can. Tick someone to allow them too, for example on Anusha's day off. Untick to stop.</p><div class="row" style="flex-wrap:wrap;gap:14px">${permPeople.map(x=>`<label class="ck"><input type="checkbox" data-ca="invperm" data-v="${esc(x.id)}" ${(s.invEditors||[]).includes(x.id)?'checked':''}> ${esc(x.name)} <span class="sm mut">${esc(x.co)}</span></label>`).join('')}</div><label style="max-width:260px;margin-top:10px">Extra hour price (Rs.)<input id="xhr" inputmode="decimal" value="${esc(s.extraHour||'')}"></label><h3>✓ Who can check and correct job steps</h3><p class="sm mut">You and Accounts always can.</p><div class="row" style="flex-wrap:wrap;gap:14px">${permPeople.filter(x=>x.co==='Candid Cine Frame').map(x=>`<label class="ck"><input type="checkbox" data-ca="chkperm" data-v="${esc(x.id)}" ${(s.stepCheckers||['prakash','harishanth']).includes(x.id)?'checked':''}> ${esc(x.name)}</label>`).join('')}</div></div>`:'';
  return`<h1>Candid Cine Frame settings</h1>${permCard}${window.PHUP?PHUP.setting():''}
  <form id="ccfset" class="card"><div class="g2"><label>Business name<input name="name" value="${esc(s.name)}"></label><label>Company<input name="legal" value="${esc(s.legal)}"></label><label style="grid-column:1/-1">Address<input name="address" value="${esc(s.address)}"></label><label>Phone<input name="phone" value="${esc(s.phone)}"></label><label>Booking WhatsApp number<input name="whatsapp" value="${esc(s.whatsapp)}"></label>
  <label>Last job number used<input name="jobFloor" inputmode="numeric" value="${esc(s.jobFloor)}"></label><label>Default advance (Rs.)<input name="advAmt" inputmode="decimal" value="${esc(s.advance.amt)}"></label><label>…or percentage when chosen<input name="advPct" inputmode="decimal" value="${esc(s.advance.pct)}"></label><label>Extra album sheet price (Rs.)<input name="extraSheet" inputmode="decimal" value="${esc(s.extraSheet)}"></label>
  <label>Balance due (days before event)<input name="balanceDays" inputmode="numeric" value="${esc(s.balanceDays)}"></label><label>Video due (days after event)<input name="videoDays" inputmode="numeric" value="${esc(s.videoDays)}"></label><label>Album due (days after selection)<input name="albumDays" inputmode="numeric" value="${esc(s.albumDays)}"></label><label>Remind customer after (days)<input name="selectionRemind" inputmode="numeric" value="${esc(s.selectionRemind)}"></label></div>
  <h3>Commission rates (Rs.)</h3><div class="g3">${[['full','Full event'],['half','Half event'],['p30','Photo only – 30 photos'],['p100','Photo only – 100 photos'],['sheet','Album design per sheet'],['sheetMini','Mini album per sheet'],['editSilver','Photo editing – Silver'],['editGold','Photo editing – Gold'],['selection','Photo selection']].map(r=>`<label>${r[1]}<input name="r_${r[0]}" inputmode="decimal" value="${esc(s.rates[r[0]])}"></label>`).join('')}</div>
  <div class="g2"><label>Last invoice number used<input name="invoiceFloor" inputmode="numeric" value="${esc(s.invoiceFloor)}"></label><label>Bank details printed on invoices (optional)<input name="invoiceBank" value="${esc(s.invoiceBank)}" placeholder="Account name · number · bank · branch"></label></div>
  <label>Small print on quotations<textarea name="notes">${esc(s.notes)}</textarea></label>
  <div class="row end"><button class="btn pri">Save settings</button></div></form>${window.SHARE?SHARE.settingsCard():''}
  <h2>Packages</h2><table class="stack"><thead><tr><th>Name</th><th class="r">Price</th><th>Photo</th><th>Video</th><th>Album sheets</th><th>Frames</th><th>Included (one per line)</th><th title="Show on the client link">Couples see it</th><th></th></tr></thead><tbody>${s.packages.map((p,i)=>`<tr><td><input data-pk="${i}" data-f="name" value="${esc(p.name)}" aria-label="Name"></td><td style="width:110px"><input data-pk="${i}" data-f="price" inputmode="decimal" value="${esc(p.price)}" aria-label="Price"></td><td><input type="checkbox" data-pk="${i}" data-f="photo" ${p.photo!==false?'checked':''} aria-label="Photo"></td><td><input type="checkbox" data-pk="${i}" data-f="video" ${p.video?'checked':''} aria-label="Video"></td><td style="width:80px"><input data-pk="${i}" data-f="sheets" inputmode="numeric" value="${esc(p.sheets||'')}" aria-label="Sheets"></td><td style="width:70px"><input data-pk="${i}" data-f="frames" inputmode="numeric" value="${esc(p.frames||'')}" aria-label="Frames"></td><td><textarea data-pk="${i}" data-f="includes" rows="3" aria-label="Included">${esc(p.includes||'')}</textarea></td><td><input type="checkbox" data-pk="${i}" data-f="web" ${p.web!==false?'checked':''} aria-label="Show on client link"></td><td><button class="lnk" data-ca="rmpkg" data-v="${i}">Remove</button></td></tr>`).join('')}</tbody></table><button class="btn" data-ca="addpkg" style="margin-top:8px">Add package</button>${webCard()}
  <h2>Team</h2><p class="sm mut">Staff and freelancers. Email is used for calendar invites and for signing in from home (see the README). PIN lets them sign in on studio computers.</p>
  <table class="stack"><thead><tr><th>Name</th><th>Type</th><th>Email</th><th>Phone</th>${me().role==='owner'?'<th>PIN</th>':''}<th>Active</th></tr></thead><tbody>${(C.team||[]).map((t,i)=>`<tr><td><input data-tm="${i}" data-f="name" value="${esc(t.name)}" aria-label="Name"></td><td><select data-tm="${i}" data-f="role" aria-label="Type">${[['owner','Owner'],['staff','Staff'],['freelancer','Freelancer']].map(r=>`<option value="${r[0]}"${t.role===r[0]?' selected':''}>${r[1]}</option>`).join('')}</select></td><td><input data-tm="${i}" data-f="email" value="${esc(t.email||'')}" aria-label="Email"></td><td><input data-tm="${i}" data-f="phone" value="${esc(t.phone||'')}" aria-label="Phone"></td>${me().role==='owner'?`<td style="width:90px">${t.role==='owner'?'':`<button class="btn sm" data-ca="pinreset" data-id="${esc(t.id)}">Set PIN</button>`}</td>`:''}<td><input type="checkbox" data-tm="${i}" data-f="active" ${t.active!==false?'checked':''} aria-label="Active"></td></tr>`).join('')}</tbody></table><button class="btn" data-ca="addtm" style="margin-top:8px">Add person</button>`;
}
const saveSet=ch=>put('cfg','settings',{...(C.settings||{}),...ch});
/* ---------- private couple area (couple.html) ---------- */
function coupleUrl(c){return location.href.replace(/[^/]*([?#].*)?$/,'')+'couple.html?c='+encodeURIComponent(c)}
function coupleMsg(j){const c=j.couple;return`*Candid Cine Frame* 💍\nHello${j.client?' '+String(j.client).split(/[ &]/)[0]:''}, here is your private wedding page:\n${coupleUrl(c.code)}\nPIN: *${c.pin}*\n\nSee your dates, payments and progress, and add your family, places, vendors and times whenever you can. You can share it with family who are helping.`}
function coupleBox(j){
  if(j.kind==='out')return'';
  if(!j.couple)return mgr()?`<h3>Couple's private page</h3><p class="sm mut">One link + PIN for the couple: their dates, payments, progress, and a place for the family to add people, places, vendors and times.</p><button class="btn sm pri" data-ca="cmake" data-id="${esc(j.id)}">Make couple link</button>`:'';
  const c=j.couple;
  return`<h3>Couple's private page</h3><div class="card"><div class="row"><span class="sm">PIN <b style="font-size:16px;letter-spacing:.15em">${esc(c.pin)}</b></span><span class="sp"></span>
  ${j.phone?`<a class="btn sm ok" href="${esc(G.waLink(j.phone,coupleMsg(j)))}" target="_blank" rel="noopener">Send on WhatsApp</a>`:''}<button class="btn sm" data-ca="copy" data-t="${esc(coupleMsg(j))}">Copy message</button><a class="btn sm" href="${esc(coupleUrl(c.code))}" target="_blank" rel="noopener">Open</a>
  <button class="btn sm" data-ca="cseen" data-id="${esc(j.id)}">What they added</button>${window.COUPLES?COUPLES.jobBtn(c.code):''}${mgr()?`<button class="lnk" data-ca="cmake" data-id="${esc(j.id)}" data-v="new">New PIN</button>`:''}</div>
  ${mgr()?`<label class="ck" style="margin-top:8px"><input type="checkbox" data-ca="chide" data-id="${esc(j.id)}" ${c.hideMoney?'checked':''}> Hide payments from the couple (e.g. a friend's wedding)</label>`:''}</div>`;
}
function rnd(n,abc){const a=new Uint32Array(n);crypto.getRandomValues(a);return[...a].map(x=>abc[x%abc.length]).join('')}
async function coupleMake(id,b){
  const j=C.jobs.find(x=>x.id===id);if(!j)return;
  if(j.couple&&!b.dataset.c){b.dataset.c=1;b.textContent='Tap again: the old PIN will stop working';return}
  const code=j.couple?j.couple.code:rnd(14,'abcdefghjkmnpqrstuvwxyz23456789'),pin=rnd(6,'0123456789');
  b.disabled=true;
  try{const {error}=await G.Store.sb.rpc('couple_make',{p_job:j.id,p_pin:pin,p_code:code,p_by:(me()||{}).id||''});if(error)throw error;
    put('jobs',j.id,{...j,couple:{...(j.couple||{}),code,pin,ts:G.nowISO()}});G.toast('Couple link ready');setTimeout(()=>jobModal(j.id),150)}
  catch(e){G.toast('Could not make the link: '+(e.message||e));b.disabled=false}
}
const CSEC={people:['Our people',['name','rel','side','phone','note']],places:['Places',['label','addr','room','contact','note']],vendors:['Vendors',['role','name','insta','phone']],schedule:['Wedding-day times',['date','time','item','where','lock']],style:['Style & songs',['kind','link','note']]};
async function coupleSeen(id){
  const j=C.jobs.find(x=>x.id===id);if(!j||!j.couple)return;
  const {data,error}=await G.Store.sb.from('couple_data').select('section,data,updated_at,updated_by').eq('code',j.couple.code);
  if(error)return G.toast('Could not load: '+error.message);
  const by=Object.fromEntries((data||[]).map(r=>[r.section,r]));
  const cell=(k,v)=>k==='lock'?(v?'🔒 fixed':''):k==='link'||(k==='addr'&&/^https?:/.test(v||''))?(v?`<a href="${esc(v)}" target="_blank" rel="noopener">link</a>`:''):esc(v||'');
  const soc=by.social&&by.social.data||null;
  G.modal(`<h2>What the family added · ${esc(jobLabel(j))}</h2>${Object.entries(CSEC).map(([k,[t,F]])=>{const r=by[k],L=r&&Array.isArray(r.data)?r.data:[];
    return`<h3>${t} <span class="sm mut">${L.length?`${L.length} · last by ${esc(r.updated_by||'—')}, ${G.fmtDT(r.updated_at)}`:'nothing yet'}</span></h3>${L.length?`<table class="stack"><tbody>${L.map(x=>`<tr>${F.map(f=>`<td>${cell(f,x[f])}</td>`).join('')}</tr>`).join('')}</tbody></table>`:''}`}).join('')}
  <h3>Sharing</h3><p class="sm">${soc?`${esc(soc.allow||'Not chosen')}${soc.brideIg?' · bride '+esc(soc.brideIg):''}${soc.groomIg?' · groom '+esc(soc.groomIg):''}${soc.note?'<br>'+esc(soc.note):''}`:'Not chosen yet'}</p>
  <div class="row end"><button class="btn" data-a="close">Close</button></div>`);
}
/* ---------- client link (quote.html) ---------- */
const WEBL={extras:[['name','Extra'],['price','Price (Rs., 0 = we quote it)'],['unit','Per (e.g. hour)']],films:[['title','Film title'],['url','YouTube / Drive link'],['venue','Venue / town']],galleries:[['title','Name'],['url','Link']],reviews:[['name','Family / couple'],['event','Event (optional)'],['text','What they said (real words only)']]};
const WEBT={extras:'Extras couples can add',films:'Sample films (their own venue shows first)',galleries:'Gallery links',reviews:'Reviews'};
function webUrl(){return'https://www.candidcineframe.com/plan/'}
function webCard(){const w=set().web||{};
  return`<h2>Client link · packages &amp; instant quote</h2><div class="card" style="margin-bottom:12px"><p class="sm">Send this link to couples. Prices come from the packages above, so a change here shows on the link straight away. Untick “Couples see it” to hide a package (old prices stay for old orders).</p>
  <div class="row"><input readonly value="${esc(webUrl())}" style="flex:1" aria-label="Client link"><button class="btn sm" data-ca="copy" data-t="${esc(webUrl())}">Copy link</button><a class="btn sm" href="${esc(webUrl())}" target="_blank" rel="noopener">Open</a></div></div>
  ${Object.keys(WEBL).map(k=>`<h3>${WEBT[k]}</h3><table class="stack"><tbody>${(w[k]||[]).map((x,i)=>`<tr>${WEBL[k].map(([f,l])=>`<td>${f==='text'?`<textarea data-wb="${k}.${i}" data-f="${f}" rows="2" aria-label="${l}" placeholder="${l}">${esc(x[f]||'')}</textarea>`:`<input data-wb="${k}.${i}" data-f="${f}" value="${esc(x[f]??'')}" placeholder="${l}" aria-label="${l}"${f==='price'?' inputmode="decimal"':''}>`}</td>`).join('')}<td><button class="lnk" data-ca="wbrm" data-v="${k}.${i}">Remove</button></td></tr>`).join('')}</tbody></table><button class="btn sm" data-ca="wbadd" data-v="${k}" style="margin:6px 0 4px">+ Add</button>`).join('')}`;
}
function saveWeb(k,L){saveSet({web:{...(set().web||{}),[k]:L}})}
document.addEventListener('change',e=>{const t=e.target;if(!G||!t.dataset||!t.dataset.wb)return;const[k,i]=t.dataset.wb.split('.');const L=((set().web||{})[k]||[]).map((x,j)=>j===+i?{...x,[t.dataset.f]:t.dataset.f==='price'?num(t.value):t.value.trim()}:x);saveWeb(k,L)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-ca="wbadd"],[data-ca="wbrm"]');if(!b||!G)return;e.preventDefault();e.stopPropagation();const w=set().web||{};
  if(b.dataset.ca==='wbadd'){const k=b.dataset.v;saveWeb(k,[...(w[k]||[]),k==='extras'?{id:'x'+G.uid(),name:'',price:0}:{}])}
  else{const[k,i]=b.dataset.v.split('.');if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}saveWeb(k,(w[k]||[]).filter((_,j)=>j!==+i))}},true);


/* ---------- v3: home ---------- */
const WX={0:'☀️',1:'🌤️',2:'⛅',3:'☁️',45:'🌫️',48:'🌫️',51:'🌦️',53:'🌦️',55:'🌧️',61:'🌦️',63:'🌧️',65:'🌧️',80:'🌦️',81:'🌧️',82:'⛈️',95:'⛈️',96:'⛈️',99:'⛈️'};
let wxBusy=false;function loadWx(){if(C.wx||wxBusy)return;wxBusy=true;fetch('https://api.open-meteo.com/v1/forecast?latitude=6.93&longitude=79.85&daily=weather_code,precipitation_probability_max,temperature_2m_max&timezone=Asia%2FColombo&forecast_days=16').then(r=>r.json()).then(d=>{const W={};(d.daily.time||[]).forEach((t,i)=>W[t]={c:d.daily.weather_code[i],p:d.daily.precipitation_probability_max[i],t:Math.round(d.daily.temperature_2m_max[i])});C.wx=W;G.schedule()}).catch(()=>{C.wx={}})}
const wxFor=d=>{const w=C.wx&&C.wx[d];return w?`<span class="wx" title="Colombo forecast">${WX[w.c]||'🌡️'} ${w.t}° · ${w.p??0}% rain</span>`:''};
function tasksFor(sid){
  const T=[];for(const j of C.jobs){if(j.status!=='active'||j.imported&&!j.team)continue;const tm=j.team||{};
    const add=(trk,keys,due)=>{if(tm[trk]!==sid)return;const k=keys.find(x=>!done(j,x));if(!k)return;
      const prev=keys.indexOf(k)?keys[keys.indexOf(k)-1]:null;const ready=trk==='video'?(!!done(j,'backup')&&bkWhat(j)!=='photo'):trk==='photo'?((!!done(j,'backup')&&bkWhat(j)!=='video')||j.kind==='out'):(done(j,'selected')||k!=='design');
      T.push({j,k,due:due||'9999',ready})};
    add('photo',j.kind==='out'?['received','selected']:['notified','selected','edited','pdeliver'].filter(x=>j.album?x!=='pdeliver':true),albumDue(j));
    if(j.album)add('album',['design','preview','confirmed','printing','qc','albumDone'],albumDue(j));
    if(j.video)add('video',['vedit','vpreview','vfinal','vdelivered'],videoDue(j));}
  return T.sort((a,b)=>(b.ready-a.ready)||String(a.due).localeCompare(String(b.due)));
}
/* CCF Home pieces (15 Dec 2026). vHome() = classic home for the team and Anusha; the owner gets widgets (dash.js, layout in co/ccf/cfg/dash). */
function hctx(){const t=today(),to=addD(t,14),s=set(),m=me();
  const ev=C.jobs.filter(j=>j.status!=='cancelled').flatMap(j=>(j.events||[]).filter(e=>e.date>=t&&e.date<=to).map(e=>({j,e}))).sort((a,b)=>a.e.date.localeCompare(b.e.date));
  const focus=C.jobs.filter(j=>flags(j).some(f=>f[0]==='late')).slice(0,8);
  const ppl=team().filter(x=>x.role!=='freelancer'&&(mgr()||x.id===m.id));
  const bal=mgr()?C.jobs.filter(j=>j.status!=='cancelled').map(j=>{const mm=money(j);if(!mm)return null;const b=moneyTotal(j,mm)-moneyPaid(mm);return b>0?{j,b,due:firstDate(j)?addD(firstDate(j),-s.balanceDays):''}:null}).filter(Boolean).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')):[];
  return{t,s,m,ev,focus,ppl,bal}}
/* the small row of buttons on top of Home; no greeting (owner, 25 Dec 2026: "not necessary") */
function hHero(c){const m=c.m;
  return`<section class="hhero"><div class="hbtns">${mgr()?`<button class="hb" data-ca="invnew"><span>🧾</span>New invoice</button><button class="hb" data-ca="pay2"><span>💳</span>Payment</button><button class="hb" data-ca="newquote"><span>📝</span>Quotation</button>`:''}<button class="hb" data-ca="newjob"${mgr()?'':' data-v="out"'}><span>➕</span>New job</button><button class="hb" data-sh="open"><span>📇</span>Share our details</button>${m.co==='ccf'?`<button class="hb" data-ca="endday"><span>🌙</span>End my day</button>`:''}</div></section>`}
/* Weather widget: the forecast that is already loaded for the event dates */
const wxDays=()=>Object.keys(C.wx||{}).filter(d=>d>=today()).sort().slice(0,5);
function hWeather(){if(!C.wx)return'<p class="mut">Loading the forecast…</p>';const L=wxDays();if(!L.length)return'<p class="mut">The forecast could not be loaded. It is tried again when you open the app.</p>';
  const ev=new Set(C.jobs.filter(j=>j.status!=='cancelled').flatMap(j=>(j.events||[]).map(e=>e.date)));
  return L.map(d=>`<div class="wxr"><span>${WX[C.wx[d].c]||'🌡️'}</span><b>${d===today()?'Today':new Date(d+'T00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</b><span class="mut">${ev.has(d)?'Event day':''}</span><span>${C.wx[d].t}° · ${C.wx[d].p??0}% rain</span></div>`).join('')+'<p class="sm mut" style="margin:8px 0 0">Colombo</p>'}
/* Messages widget: the owner's Candid Cine Frame chats only, newest first; GLO DIGITAL chats stay on the GLO DIGITAL side */
function msgChs(){const id=myCid(),ok=ch=>visible(ch)&&(isTeamCh(ch)?teamOf(ch)!=='gd':ch.startsWith('dm~')?inCo(ch.split('~').slice(1).find(x=>x!==id),'ccf'):true),L={};
  for(const x of C.chat||[])if(ok(x.ch)&&(!L[x.ch]||x.ts>L[x.ch].ts))L[x.ch]=x;
  return Object.values(L).map(x=>({x,n:unreadIn(x.ch)})).sort((a,b)=>(b.n>0)-(a.n>0)||b.x.ts.localeCompare(a.x.ts))}
const short=(t,n=100)=>{const a=[...t.replace(/\s+/g,' ').trim()];return a.length>n?a.slice(0,n-1).join('').replace(/\s+\S{0,12}$/,'')+'…':a.join('')};
function hMsgs(){const L=msgChs();return L.slice(0,5).map(({x,n})=>`<button class="nrow msgw" data-dw="sopen" data-co="ccf" data-v="${esc(x.ch)}"><span><b>${esc(chLabel(x.ch))}</b> <span class="mut sm">${G.fmtDT(x.ts)}</span><br><span class="sm" data-typed>${esc(short((x.from===myCid()?'You: ':isTeamCh(x.ch)||x.ch.startsWith('job~')?pname(x.from)+': ':'')+(x.text||(x.aud?'Voice message':'Photo'))))}</span></span>${n?`<span class="badge">${n} new</span>`:''}</button>`).join('')+(L.length?'<div class="row end"><button class="lnk sm" data-ca="tab" data-v="chat">Open the chat ›</button></div>':'')||'<p class="mut">No messages yet.</p>'}
function hNotices(){const notices=(C.settings&&C.settings.notices)||[];if(!notices.length&&!mgr())return'';
  return`<div class="notice">${notices.map(n=>`<div class="nrow"><span>📢 ${esc(n.text)} <span class="sm mut">— ${esc(tname(n.by)||n.byName||'')}, ${G.fmtD(G.dkey(n.ts))}</span></span>${mgr()?`<button class="lnk" data-ca="rmnotice" data-id="${esc(n.id)}">Remove</button>`:''}</div>`).join('')||'<span class="mut">No notices.</span>'}${mgr()?' <button class="btn sm" data-ca="notice">+ Notice for the team</button>':''}</div>`}
function hPlan(c){return window.PLAN?PLAN.ccfBlock(c.m,tasksFor(c.m.id).map(x=>({text:STEPS[x.k].l+' · '+jobLabel(x.j),id:x.j.id}))):''}
function hEvents(c){return c.ev.map(({j,e})=>`<div class="hev" data-ca="job" data-id="${esc(j.id)}" role="button" tabindex="0" title="Open the job" style="cursor:pointer"><div class="hd"><b>${new Date(e.date+'T00:00').getDate()}</b><span>${new Date(e.date+'T00:00').toLocaleDateString('en-GB',{month:'short'})}</span></div><div style="flex:1"><b>${esc(e.name||'')}</b> · ${esc(j.title||j.client||'')}<div class="sm mut">${esc(e.venue||'')} ${e.time?'· '+esc(e.time):''} · crew: ${(e.crew||[]).map(x=>esc(tname(x.who)||x.name)).join(', ')||'<b style="color:var(--amb)">none yet</b>'}</div></div>${wxFor(e.date)}</div>`).join('')+(c.ev.length?`<div class="row end"><button class="lnk sm" data-ca="tab" data-v="cal">Open the calendar ›</button></div>`:'')||'<p class="mut">No events in the next 2 weeks.</p>'}
function hTeam(c){return c.ppl.map(p=>{const T=tasksFor(p.id);return`<div class="tb"><button class="row nrt" data-ca="ptasks" data-v="${esc(p.id)}" title="See all of ${esc(p.name)}'s work" style="width:100%;border:0;background:none;padding:0;cursor:pointer;color:inherit;font:inherit"><b>${esc(p.name)}</b><span class="sp"></span><span class="sm mut">${T.length} task${T.length===1?'':'s'} ›</span></button>${T.length?`<div class="now">▶ ${esc(STEPS[T[0].k].l)} · <button class="lnk" data-ca="job" data-id="${esc(T[0].j.id)}">${esc(jobLabel(T[0].j))}</button>${T[0].due!=='9999'?' <span class="sm mut">due '+G.fmtD(T[0].due)+'</span>':''}</div>${T.slice(1,3).map(x=>`<div class="sm mut">Next: ${esc(STEPS[x.k].l)} · <button class="lnk sm" data-ca="job" data-id="${esc(x.j.id)}">${esc(jobLabel(x.j))}</button></div>`).join('')}${T.length>3?`<button class="lnk sm" data-ca="ptasks" data-v="${esc(p.id)}">+ ${T.length-3} more ›</button>`:''}`:'<div class="sm mut">Nothing assigned. Set "Who does what" on a job.</div>'}</div>`}).join('')}
function hFocus(c){const all=C.jobs.filter(j=>flags(j).some(f=>f[0]==='late'));return c.focus.map(j=>`<div class="row sm" data-ca="job" data-id="${esc(j.id)}" role="button" tabindex="0" style="cursor:pointer"><span>⚠️ <button class="lnk" data-ca="job" data-id="${esc(j.id)}">${esc(jobLabel(j))}</button> · ${flags(j).filter(f=>f[0]==='late').map(f=>esc(f[1])).join(', ')}</span></div>`).join('')+(all.length>c.focus.length?`<button class="lnk sm" data-ca="focusall">See all ${all.length} late jobs ›</button>`:'')||'<p class="mut">Nothing late. 👍</p>'}
function hBal(c){return c.bal.slice(0,6).map(x=>`<div class="row sm" data-ca="balrow" data-id="${esc(x.j.id)}" role="button" tabindex="0" title="See the balance and take a payment" style="cursor:pointer"><span>${esc(jobLabel(x.j))}</span><span class="sp"></span><b>${rs(x.b)}</b>${x.due&&x.due<c.t?' <span class="pill p-cancelled">overdue</span>':''}</div>`).join('')+(c.bal.length?`<div class="row"><span class="sm mut">${c.bal.length} job${c.bal.length>1?'s':''} · ${rs(c.bal.reduce((s,x)=>s+x.b,0))} to collect</span><span class="sp"></span><button class="lnk sm" data-ca="balall">See all ›</button></div>`:'')||'<p class="mut">All paid.</p>'}
/* 15 Dec 2026: CCF dashboard boxes open in full (same rule as GLO: everything on the dashboard is interactive) */
function personModal(pid){const p=(C.team||[]).find(x=>x.id===pid)||{id:pid,name:tname(pid)};const T=tasksFor(pid);
  G.modal(`<h2>👥 ${esc(p.name)}</h2><p class="mut">${T.length} task${T.length===1?'':'s'} on jobs${p.role?' · '+esc(p.role):''}</p>
  ${T.map((x,i)=>`<button class="nrt nrow" data-ca="job" data-id="${esc(x.j.id)}"><b>${i?'Next':'▶ Now'}: ${esc(STEPS[x.k].l)}</b> <span class="mut">· ${esc(jobLabel(x.j))}</span><span class="sp"></span>${x.due!=='9999'?`<span class="sm ${x.due<today()?'':'mut'}" style="${x.due<today()?'color:var(--red)':''}">due ${G.fmtD(x.due)}</span>`:''}${x.ready?'':' <span class="sm mut">· waiting for the step before</span>'}</button>`).join('')||'<p class="mut">Nothing assigned. Set "Who does what" on a job.</p>'}
  <div class="row" style="margin-top:10px">${pid!==myCid()?`<button class="btn" data-ca="pchat" data-v="${esc(dmCh(pid,myCid()))}">💬 Message ${esc(String(p.name).split(' ')[0])}</button>`:''}<button class="btn" data-ca="tab" data-v="now">Working now</button><span class="sp"></span><button class="btn" data-a="close">Close</button></div>`)}
function focusModal(){const L=C.jobs.filter(j=>flags(j).some(f=>f[0]==='late'));
  G.modal(`<h2>⚠️ Late jobs (${L.length})</h2>${L.map(j=>`<button class="nrt nrow" data-ca="job" data-id="${esc(j.id)}"><b>${esc(jobLabel(j))}</b><br><span class="sm" style="color:var(--red)">${flags(j).filter(f=>f[0]==='late').map(f=>esc(f[1])).join(', ')}</span></button>`).join('')||'<p class="mut">Nothing late. 👍</p>'}<div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
function balRows(){const c=hctx();return c.bal}
function balAllModal(){const L=balRows(),t=today();
  G.modal(`<h2>💰 Balances to collect</h2><p class="mut">${L.length} job${L.length===1?'':'s'} · <b>${rs(L.reduce((s,x)=>s+x.b,0))}</b> · overdue first</p>
  ${L.map(x=>`<button class="nrt nrow" data-ca="balrow" data-id="${esc(x.j.id)}"><b>${esc(jobLabel(x.j))}</b>${x.due?` <span class="sm mut">· due ${G.fmtD(x.due)}</span>`:''}${x.due&&x.due<t?' <span class="pill p-cancelled">overdue</span>':''}<span class="sp"></span><b>${rs(x.b)}</b></button>`).join('')||'<p class="mut">All paid.</p>'}<div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
function balModal(id){const j=C.jobs.find(x=>x.id===id);if(!j)return;const m=money(j)||{},tot=moneyTotal(j,m),pd=moneyPaid(m),x=balRows().find(y=>y.j.id===id)||{};
  G.modal(`<h2>💰 ${esc(jobLabel(j))}</h2><p>${esc(j.client||j.couple||'')}${j.phone?` · <a href="tel:${esc(j.phone)}">${esc(j.phone)}</a>`:''}</p>
  <div class="row"><div class="card"><small class="mut">Total</small><br><b>${rs(tot)}</b></div><div class="card"><small class="mut">Paid</small><br><b>${rs(pd)}</b></div><div class="card"><small class="mut">Balance</small><br><b style="color:var(--red)">${rs(tot-pd)}</b></div></div>
  ${x.due?`<p class="sm ${x.due<today()?'':'mut'}"${x.due<today()?' style="color:var(--red)"':''}>Balance due by ${G.fmtD(x.due)}${x.due<today()?' — overdue':''}</p>`:''}
  ${(m.pays||[]).length?`<h3>Payments</h3>${m.pays.map(p=>`<div class="row sm"><span>${G.fmtD(G.dkey(p.ts))} · ${esc(p.method||'')}</span><span class="sp"></span><b>${rs(p.amt)}</b></div>`).join('')}`:''}
  <div class="row" style="margin-top:10px"><button class="btn pri" data-ca="balpay" data-id="${esc(j.id)}">💳 Take a payment</button><button class="btn" data-ca="job" data-id="${esc(j.id)}">Open job</button>${j.phone?`<a class="btn" href="${esc(G.waLink(j.phone,''))}" target="_blank" rel="noopener">WhatsApp client</a>`:''}<span class="sp"></span><button class="btn" data-a="close">Close</button></div>`)}
function hTodo(){return`${C.todo.slice().sort((a,b)=>(a.done-b.done)||String(b.ts).localeCompare(String(a.ts))).slice(0,15).map(x=>`<label class="ck"><input type="checkbox" data-ca="todox" data-id="${esc(x.id)}" ${x.done?'checked':''}> <span${x.done?' style="text-decoration:line-through;opacity:.6"':''}>${esc(x.text)}</span></label>`).join('')}<div class="row" style="flex-wrap:nowrap;margin-top:6px"><input id="todoin" placeholder="Add a to-do"><button class="btn sm" data-ca="todo">Add</button></div>`}
function vHome(){
  loadWx();const c=hctx();
  if(c.m&&c.m.role==='owner'&&window.DASH)return DASH.board({co:'ccf',fold:{open:['o_bar'],fixed:['hero']},defs:window.CCFW?CCFW.widgets(withSums(dashDefs(c),c)):withSums(dashDefs(c),c),stored:window.CCFW?CCFW.stored(C.dash):C.dash,save:L=>put('cfg','dash',{list:L}),local:L=>{C.dash=L}});
  return`${hHero(c)}
  ${hNotices()}
  ${clockCard()}
  ${hPlan(c)}
  <div class="hgrid">
  ${window.SHARE?SHARE.leadsCard():''}
  ${window.PHUP?PHUP.card():''}
  <div class="card"><h3>Next 2 weeks</h3>${hEvents(c)}</div>
  <div class="card"><h3>Team board</h3>${hTeam(c)}</div>
  <div class="card"><h3>Focus</h3>${hFocus(c)}
  ${mgr()?`<h3>Balances to collect</h3>${hBal(c)}`:''}</div>
  ${mgr()?promiseCard():''}
  ${mgr()?`<div class="card"><h3>To do</h3>${hTodo()}</div>`:''}
  </div>`;
}
/* Owner widgets for Candid Cine Frame (kept apart from GLO DIGITAL's). */
function needItems(){const it=[],J=C.jobs.filter(j=>j.status!=='cancelled'&&toChk(j));
  if(J.length)it.push({icon:'☑️',title:`${J.length} job${J.length>1?'s':''} with steps or payments to confirm`,detail:'Tap a job to open it:',links:J.map(j=>[jobLabel(j)+' · '+toChk(j)+' to confirm',`data-ca="job" data-id="${esc(j.id)}"`]),btn:'<button class="btn sm pri" data-ca="jf" data-v="tochk">Open</button>'});
  const U=window.PHUP?PHUP.waiting().filter(x=>x.j.ups[x.k].st==='check'):[];if(U.length)it.push({icon:'📷',title:`${U.length} photo upload${U.length>1?'s':''} to look at`,detail:'Open the link, look, then Confirm:',links:U.map(x=>[jobLabel(x.j)+' · '+x.j.ups[x.k].n+(x.k==='choose'?' photos to choose from':' finished photos'),`data-ph="look" data-id="${esc(x.j.id)}" data-k="${x.k}"`])});
  return it}
const ccfNeeds=()=>DASH.needsHtml('ccf',needItems());
/* one short line for a folded widget on the owner's Home */
const nOf=(n,one,many,none)=>n?n+' '+(n===1?one:many):none;
const foldSum={
  wx:()=>{const d=today(),w=C.wx&&C.wx[d];return w?`Today ${w.t}°, ${w.p??0}% rain`:C.wx?'No forecast':'Loading'},
  msgs:()=>{const n=msgChs().reduce((s,x)=>s+x.n,0);return n?{t:n+' new',bad:1}:'No new messages'},
  needs:()=>{const n=DASH.needsCount('ccf',needItems());return n?{t:n+' waiting',bad:1}:'All clear'},
  notices:()=>nOf(((C.settings&&C.settings.notices)||[]).length,'notice','notices','No notices'),
  promise:()=>{const L=promises(),l=L.filter(x=>x.date<today()).length;return l?{t:l+' late',bad:1}:nOf(L.length,'promised','promised','Nothing promised')},
  events:c=>nOf(c.ev.length,'event','events','No events'),
  team:c=>nOf(c.ppl.reduce((s,p)=>s+tasksFor(p.id).length,0),'task','tasks','No tasks'),
  focus:()=>{const n=C.jobs.filter(j=>flags(j).some(f=>f[0]==='late')).length;return n?{t:n+' late',bad:1}:'Nothing late'},
  bal:c=>c.bal.length?rs(c.bal.reduce((s,x)=>s+x.b,0)):'Nothing to collect',
  todo:()=>nOf(C.todo.filter(x=>!x.done).length,'to do','to do','Nothing to do'),
  leads:()=>window.SHARE&&SHARE.leadCount?nOf(SHARE.leadCount(),'open','open','None open'):''};
const withSums=(D,c)=>{for(const k in foldSum)if(D[k])D[k].sum=()=>foldSum[k](c);return D};
function dashDefs(c){return{
  hero:{t:'Quick buttons',icon:'➕',desc:'New invoice, payment, quotation, new job, share our details',w:4,bare:1,html:()=>hHero(c)},
  wx:{t:'Weather',icon:'🌤️',desc:'Colombo forecast for the next 5 days, event days marked',w:2,html:hWeather},
  msgs:{t:'Messages',icon:'💬',desc:'Latest Candid Cine Frame chats, new ones first',w:2,html:hMsgs},
  needs:{t:'Needs you',icon:'🔔',desc:'Steps and payments to confirm, staff who were blocked, app errors and requests for you',w:4,html:ccfNeeds},
  notices:{t:'Notices for the team',icon:'📢',desc:'Notices the CCF team sees on their Home',w:4,bare:1,html:hNotices},
  ...(window.PHUP&&PHUP.on()?{ups:{t:'Photo uploads',icon:'📷',desc:'Photos in Google Drive that wait for Confirm, and who confirmed the last ones',w:2,html:()=>PHUP.board()}}:{}),
  promise:{t:'Promised deliveries',icon:'⏰',desc:'Dates you promised clients for videos and albums',w:2,html:promiseRows},
  events:{t:'Next 2 weeks',icon:'📅',desc:'Events with venue, time, crew and weather',w:2,html:()=>hEvents(c)},
  team:{t:'Team board',icon:'👥',desc:'What each person is on now and next',w:2,html:()=>hTeam(c)},
  focus:{t:'Focus (late)',icon:'⚠️',desc:'Jobs that are late',w:2,html:()=>hFocus(c)},
  bal:{t:'Balances to collect',icon:'💰',desc:'Client balances, overdue first',w:2,html:()=>hBal(c)},
  leads:{t:'Enquiries',icon:'📇',desc:'New enquiries from the last 60 days',w:2,bare:1,html:()=>window.SHARE?SHARE.leadsCard():''},
  todo:{t:'To do',icon:'📝',desc:'Your CCF to-do list',w:2,html:hTodo},
  plan:{t:"Today's plan",icon:'🗓',desc:"Your plan for today",w:4,on:false,bare:1,html:()=>hPlan(c)},
  short:{t:'Shortcuts',icon:'🔗',desc:'Big buttons to Jobs, Calendar, Payments and more',w:2,on:false,html:()=>DASH.shortcuts('ccf',[['jobs','Jobs','🎬'],['cal','Calendar','📅'],['quotes','Quotations','📝'],['money','Payments','💳'],['gal','Galleries','🖼'],['pay','Commissions','🧮'],['now','Working now','🟢']])},
  note:{t:'My note',icon:'🗒',desc:'A note for yourself, kept on every device',w:2,on:false,html:()=>DASH.noteHtml('ccf')}
}}
function noticeModal(){G.modal(`<h2>Notice for the team</h2><label>Message<textarea id="ntx"></textarea></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ngo">Post</button></div>`);
  $q('#ngo').onclick=()=>{const t=$q('#ntx').value.trim();if(!t)return;saveSet({notices:[{id:G.uid(),text:t,by:myCid(),byName:me().name,ts:G.nowISO()},...((C.settings&&C.settings.notices)||[])].slice(0,10)});G.closeModal()}}
/* ---------- v3: payments, expenses, invoices ---------- */
function payChoice(){G.modal(`<h2>Payment</h2><div class="hbtns" style="justify-content:flex-start"><button class="hb" data-ca="payjob"><span>💰</span>Payment received</button><button class="hb" data-ca="expense"><span>🧾</span>Expense</button><button class="hb" data-ca="aus" data-v="bill"><span>📦</span>Supplier bill</button><button class="hb" data-ca="aus" data-v="pay"><span>🏦</span>Supplier payment</button></div>`)}
function payJobPick(){G.modal(`<h2>Payment received</h2><label>Job<select id="pjs">${jobOptions()}</select></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="pjgo">Next</button></div>`);$q('#pjgo').onclick=()=>{const v=$q('#pjs').value;if(v)payModal(v)}}
const XCAT=['Album printing','Freelancers','Transport','Food & refreshments','Equipment & repairs','Marketing','Software & storage','Commissions','Other'];
/* kinds of expense: the owner can change the list on the screen */
const xcats=v=>{const L=(window.WIN&&WIN.look('ccf','cats'))||XCAT;return v&&!L.includes(v)?[...L,v]:L};
const FROM={ccf:'Candid Cine Frame',gd:'GLO DIGITAL',owner:'Owner (personal)'};
function expModal(id){const e=id?C.exp.find(x=>x.id===id):{date:today(),from:'ccf'};
  G.modal(`<h2>${id?'Edit':'New'} expense</h2><div class="g2"><label>Date<input id="xd" type="date" value="${esc(e.date)}"></label><label>Amount (Rs.)<input id="xa" inputmode="decimal" value="${esc(e.amt||'')}"></label><label>Category<select id="xc">${xcats(e.cat).map(c=>`<option${e.cat===c?' selected':''}>${c}</option>`).join('')}</select></label><label>Paid by<select id="xf">${Object.entries(FROM).map(([k,v])=>`<option value="${k}"${e.from===k?' selected':''}>${v}</option>`).join('')}</select></label><label>Supplier / paid to<input id="xs" value="${esc(e.sup||'')}"></label><label>Job (optional)<select id="xj"><option value="">—</option>${jobOptions(e.job)}</select></label><label style="grid-column:1/-1">Note<input id="xn" value="${esc(e.note||'')}"></label></div><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="xgo">Save</button></div>`);
  $q('#xgo').onclick=()=>{const v=s=>$q(s).value.trim();if(!num(v('#xa')))return G.toast('Enter the amount');put('exp',id||G.uid(),{...e,date:v('#xd'),amt:num(v('#xa')),cat:v('#xc'),from:v('#xf'),sup:v('#xs'),job:v('#xj')||null,note:v('#xn'),ts:e.ts||G.nowISO(),by:e.by||me().id});G.closeModal();G.toast('Expense saved')}}
function vExp(){const mo=ui.month||G.mkey(new Date()),L=C.exp.filter(x=>String(x.date).startsWith(mo)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  return`<div class="row" style="margin-bottom:12px"><input type="month" id="cxm" value="${mo}" style="max-width:200px" aria-label="Month"><span class="sp"></span><b>${rs(G.sum(L,x=>x.amt))}</b><button class="btn pri" data-ca="expense">New expense</button></div>
  <table class="stack"><thead><tr><th>Date</th><th>Category</th><th>Paid to</th><th>Paid by</th><th>Job</th><th class="r">Amount</th><th></th></tr></thead><tbody>${L.map(x=>`<tr><td class="nw">${G.fmtD(x.date)}</td><td>${esc(x.cat)}</td><td>${esc(x.sup||'')}${x.note?`<div class="sm mut">${esc(x.note)}</div>`:''}</td><td>${esc(FROM[x.from]||'')}</td><td>${x.job?esc(jobLabel(C.jobs.find(j=>j.id===x.job)||{})):''}</td><td class="r">${rs(x.amt)}</td><td class="r"><button class="lnk" data-ca="expense" data-id="${esc(x.id)}">Edit</button> <button class="lnk" data-ca="rmexp" data-id="${esc(x.id)}">Delete</button></td></tr>`).join('')||'<tr><td colspan="7" class="mut">No expenses this month.</td></tr>'}</tbody></table>`}
const nextInv=()=>Math.max(num(set().invoiceFloor),0,...C.money.map(m=>num(m.invoiceNo)))+1;
function vInv(){const L=C.money.filter(m=>m.invoiceNo).map(m=>({m,j:C.jobs.find(j=>j.id===m.id)})).filter(x=>x.j).sort((a,b)=>num(b.m.invoiceNo)-num(a.m.invoiceNo));
  return`<div class="row" style="margin-bottom:12px"><span class="mut">Next invoice number: <b>${nextInv()}</b></span><span class="sp"></span><button class="btn pri" data-ca="invnew">New invoice</button></div><table class="stack"><thead><tr><th>Invoice</th><th>Job</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th><th></th></tr></thead><tbody>${L.map(({m,j})=>`<tr><td><b>${esc(m.invoiceNo)}</b></td><td>${esc(jobLabel(j))}</td><td class="r">${rs(moneyTotal(j,m))}</td><td class="r">${rs(moneyPaid(m))}</td><td class="r">${rs(moneyTotal(j,m)-moneyPaid(m))}</td><td class="r"><button class="lnk" data-ca="invoice" data-id="${esc(j.id)}">PDF</button></td></tr>`).join('')}</tbody></table>`}
function invoicePick(){G.modal(`<h2>New invoice</h2><label>For which job?<select id="ivj">${jobOptions()}</select></label><p class="sm mut">New booking? Create the job first (+ New job), then make its invoice.</p><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn" data-ca="newjob">+ New job</button><button class="btn pri" id="ivgo">Make invoice</button></div>`);$q('#ivgo').onclick=()=>{const v=$q('#ivj').value;if(v){G.closeModal();invoiceFor(v)}}}
function invoiceFor(jid){const j=C.jobs.find(x=>x.id===jid);let m=money(j);if(!m){G.toast('Add the price first (Add payment → price)');payModal(jid);return}
  if(!m.invoiceNo){m={...m,invoiceNo:nextInv()};put('money',j.id,m)}
  const s=set(),p=pkgById(j.pkg),tot=moneyTotal(j,m),pd=moneyPaid(m),xs=extraSheets(j);
  const html=`<div style="display:flex;justify-content:space-between"><h2>INVOICE</h2><div style="text-align:right"><b>No. ${esc(m.invoiceNo)}</b><br>${G.fmtDY(today())}<br>Order No. ${esc(j.no)}</div></div>
  <p><b>${esc(j.client||'')}</b>${j.phone?' · '+esc(j.phone):''}${j.email?' · '+esc(j.email):''}</p>
  <table><thead><tr><th>Event</th><th>Date</th><th>Venue</th>${(j.events||[]).some(e=>e.incl)?'<th>Included</th>':''}</tr></thead><tbody>${(j.events||[]).map(e=>`<tr><td>${esc(e.name||'')}</td><td>${G.fmtDY(e.date)}</td><td>${esc(e.venue||'')}</td>${(j.events||[]).some(x=>x.incl)?`<td>${esc(e.incl||'').split('\n').filter(Boolean).join('<br>')}</td>`:''}</tr>`).join('')}</tbody></table>
  <table><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Discount</th><th class="r">Amount (LKR)</th></tr></thead><tbody><tr><td><b>${esc(m.pkgName||(p?p.name:(j.title||'Package')))}</b>${(j.incl??(p&&p.includes))?'<div class="sm">'+esc(String(j.incl??p.includes)).replace(/\n+/g,' · ')+'</div>':''}</td><td class="r">1</td><td class="r">${fmtN(m.total)}</td><td class="r">${num(m.pkgDisc)?'− '+fmtN(m.pkgDisc):''}</td><td class="r">${fmtN(num(m.total)-num(m.pkgDisc))}</td></tr>${(m.extras||[]).map(x=>{const q=x.qty!=null?num(x.qty):1,r=x.rate!=null?num(x.rate):num(x.amt);return`<tr><td>${esc(x.desc||'Extra')}${x.incl?'<div class="sm">'+esc(x.incl).replace(/\n+/g,' · ')+'</div>':''}</td><td class="r">${q}</td><td class="r">${fmtN(r)}</td><td class="r">${num(x.disc)?'− '+fmtN(x.disc):''}</td><td class="r">${fmtN(x.amt)}</td></tr>`}).join('')}${xs?`<tr><td>Extra album sheets</td><td class="r">${xs}</td><td class="r">${fmtN(s.extraSheet)}</td><td></td><td class="r">${fmtN(xs*num(s.extraSheet))}</td></tr>`:''}
  ${num(m.disc)?`<tr><td colspan="4">Discount</td><td class="r">− ${fmtN(m.disc)}</td></tr>`:''}<tr><td colspan="4"><b>Total</b></td><td class="r"><b>${fmtN(tot)}</b></td></tr>${(m.pays||[]).map(x=>`<tr><td colspan="4" class="sm">Paid ${G.fmtDY(G.dkey(x.ts))} · ${esc(x.method||'')}</td><td class="r">− ${fmtN(x.amt)}</td></tr>`).join('')}<tr><td colspan="4"><b>Balance due</b></td><td class="r"><b>${fmtN(tot-pd)}</b></td></tr></tbody></table>${m.invNote?`<p class="sm"><b>Note:</b> ${esc(m.invNote)}</p>`:''}
  ${s.invoiceBank?`<p class="sm"><b>Bank details:</b> ${esc(s.invoiceBank)}</p>`:''}<p class="sm">${esc(s.name)} · ${esc(s.legal)} · ${esc(s.address)} · ${esc(s.phone)}</p>`;
  G.printDoc('Invoice '+m.invoiceNo+' '+(j.client||''),html,'ccf-logo.png');
}
function ausPrint(){let bal=0;const L=C.aus.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));G.printDoc('Austriya ledger',`<h2>Austriya Printing — ledger</h2><table><thead><tr><th>Date</th><th>Ref</th><th>Details</th><th class="r">Bill</th><th class="r">Paid</th><th class="r">Balance</th></tr></thead><tbody>${L.map(x=>{bal+=num(x.debit)-num(x.credit);return`<tr><td>${G.fmtD(x.date)}</td><td>${esc(x.ref||'')}</td><td>${esc(x.desc||'')}</td><td class="r">${num(x.debit)?rs(x.debit):''}</td><td class="r">${num(x.credit)?rs(x.credit):''}</td><td class="r">${rs(bal)}</td></tr>`}).join('')}</tbody></table>`,'ccf-logo.png')}
function between(){const R=[];
  for(const m of C.money){const j=C.jobs.find(x=>x.id===m.id);for(const p of m.pays||[])if(p.into==='gd'||p.into==='gdcash')R.push({date:G.dkey(p.ts),desc:'CCF customer payment '+(j?jobLabel(j):''),amt:num(p.amt),kind:'gdHolds'})}
  for(const e of C.exp)if(e.from==='gd')R.push({date:e.date,desc:'CCF expense paid by GLO DIGITAL – '+(e.cat||'')+(e.sup?' – '+e.sup:''),amt:num(e.amt),kind:'gdPaid'});
  for(const a of C.aus)if(a.from==='gd'&&num(a.credit))R.push({date:a.date,desc:'Austriya payment by GLO DIGITAL '+(a.ref||''),amt:num(a.credit),kind:'gdPaid'});
  return R.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
/* ---------- v3: bank helpers ---------- */
function jobOptions(sel){return C.jobs.filter(j=>j.status!=='cancelled').sort((a,b)=>num(b.no)-num(a.no)).map(j=>{const m=money(j);const b=m?moneyTotal(j,m)-moneyPaid(m):null;return`<option value="${esc(j.id)}"${sel===j.id?' selected':''}>${esc(jobLabel(j))}${b?' · bal '+rs(b):''}</option>`}).join('')}
function findJobForBank(words,amt){const c=C.jobs.filter(j=>j.status!=='cancelled');const hit=c.find(j=>words.some(w=>String((j.client||'')+' '+(j.title||'')).toUpperCase().includes(w)));return hit?hit.id:null}
function addBankPay(jid,line,bid){const j=C.jobs.find(x=>x.id===jid),m=money(j)||{total:0,pays:[],extras:[]};const pays=[...(m.pays||[]),{ts:line.date+'T12:00:00.000Z',amt:num(line.amt),method:'Bank transfer',into:line.co==='gd'?'gd':'ccf',note:'From bank statement',bank:bid,by:me().id,rno:nextRno()}];put('money',jid,{...m,pays});return jobLabel(j)}
/* ---------- v3: chat ---------- */
const myCid=()=>{const m=me();return!m?'':m.role==='owner'?'vasanth':m.id};
function people(){const P=new Map();for(const s of (G.gloStaff()||[]))if(s.active!==false)P.set(s.role==='owner'?'vasanth':s.id,{id:s.role==='owner'?'vasanth':s.id,name:s.name,co:'GLO DIGITAL'});for(const t of team())if(t.role!=='freelancer')P.set(t.id,{id:t.id,name:t.role==='owner'?(P.get(t.id)||t).name:t.name,co:P.has(t.id)?'Both':'Candid Cine Frame'});return[...P.values()]}
const dmCh=(a,b)=>'dm~'+[a,b].sort().join('~');
function jobAudience(jid){const j=C.jobs.find(x=>x.id===jid),S=new Set(['vasanth']);for(const s of (G.gloStaff()||[]))if(s.role==='accountant')S.add(s.id);
  if(j){for(const e of j.events||[])for(const c of e.crew||[])if(c.who)S.add(c.who);for(const v of Object.values(j.team||{}))if(v)S.add(v);for(const st of Object.values(j.steps||{}))if(st&&st.by)S.add(st.by)}
  for(const x of C.chat)if(x.ch==='job~'+jid)S.add(x.from);return S}
const forMe=ch=>!ch.startsWith('job~')||jobAudience(ch.slice(4)).has(myCid());
/* company split: GD = GLO Digital, CCF = Candid Cine Frame, both = owner (and anyone in both teams) */
const coOf=pid=>{const p=people().find(x=>x.id===pid);if(!p||pid==='vasanth')return'both';return p.co==='Both'?'both':p.co==='GLO DIGITAL'?'gd':'ccf'};
const inCo=(pid,k)=>{const c=coOf(pid);return k==='both'||c==='both'||c===k};
const TEAMCH={all:'📢 Everyone (GD + CCF)','all~gd':'📢 GLO Digital team','all~ccf':'📢 CCF team'};
const isTeamCh=ch=>ch in TEAMCH;
const teamOf=ch=>ch==='all~gd'?'gd':ch==='all~ccf'?'ccf':'both';
const cfOpts=()=>{const c=coOf(myCid());return c==='both'?['both','gd','ccf']:[c]};
const cfNow=()=>{const o=cfOpts();if(!o.includes(fui.cf))fui.cf=o[0];return fui.cf};
const CFL={both:'Both',gd:'GLO',ccf:'CCF'};
const cfBar=act=>{const o=cfOpts();if(o.length<2)return'';const k=cfNow();return`<div class="cco" role="group" aria-label="${esc(cT('Company'))}">${o.map(x=>`<button type="button" data-ca="${act}" data-v="${x}" aria-pressed="${x===k}">${esc(cT(CFL[x]))}</button>`).join('')}</div>`};
const chFor=k=>(k==='both'?['all','all~gd','all~ccf']:coOf(myCid())==='both'?['all~'+k]:['all~'+k,'all']).filter(visible);
const peopleFor=k=>{const id=myCid();return people().filter(p=>p.id!==id&&(k==='both'?true:inCo(p.id,k))&&(coOf(id)==='both'||p.id==='vasanth'||inCo(p.id,coOf(id))))};
const visible=ch=>{const id=myCid();return (isTeamCh(ch)&&inCo(id,teamOf(ch)))||(ch.startsWith('job~')&&inCo(id,'ccf'))||(ch.startsWith('dm~')&&ch.split('~').includes(id))};
const lastRead=()=>{let L={};try{L=JSON.parse(localStorage.getItem('gloChatRead')||'{}')}catch(e){}const id=myCid(),r=(C.reads||[]).find(x=>x.id===id);if(r)for(const k in r.ch||{}){const kk=id+'|'+k;if(!L[kk]||L[kk]<r.ch[k])L[kk]=r.ch[k]}return L};
const sharedRead=(pid,ch)=>{const r=(C.reads||[]).find(x=>x.id===pid);return r&&r.ch&&r.ch[ch]||''};
let readT={};function pushRead(ch,to){const id=myCid();if(!id)return;const latest=C.chat.filter(x=>x.ch===ch).reduce((a,x)=>x.ts>a?x.ts:a,'');if(!latest||sharedRead(id,ch)>=(to||latest))return;
  /* the time of looking, not of saving: a message that comes in between is not read yet */const at=to||G.nowISO();clearTimeout(readT[ch]);readT[ch]=setTimeout(()=>{const r=(C.reads||[]).find(x=>x.id===id)||{};const o={...r};delete o.id;put('reads',id,{...o,ch:{...(r.ch||{}),[ch]:at}})},800)}
/* my status: shown next to my name so others know whether to call, chat or wait */
const STAT={chat:'💬 Chat only – no calls',cust:'🧍 With a customer',busy:'Busy',lunch:'🍱 At lunch',out:'🚗 Out of the studio'};
const STEXP={cust:60,lunch:75};   // minutes; the rest last until the end of the day
function statOf(pid){const r=(C.reads||[]).find(x=>x.id===pid),s=r&&r.st;if(!s||!STAT[s.k]||!s.ts)return'';if(G.dkey(s.ts)!==G.todayK())return'';if(STEXP[s.k]&&(Date.now()-new Date(s.ts))/60000>STEXP[s.k])return'';return s.k}
const statSel=id=>{const k=statOf(myCid());return`<select class="stsel" id="${id}" aria-label="${esc(cT('My status'))}"><option value="">${esc(cT('🟢 Available').replace(/^\S+ /,''))}</option>${Object.entries(STAT).map(([v,l])=>`<option value="${v}"${v===k?' selected':''}>${esc(stText(v))}</option>`).join('')}</select>`};
function setStat(k){const id=myCid();if(!id)return;const r=(C.reads||[]).find(x=>x.id===id)||{};const o={...r};delete o.id;put('reads',id,{...o,st:k?{k,ts:G.nowISO()}:null});G.toast('Status: '+(k?stText(k):cT('🟢 Available').replace(/^\S+ /,'')));fui.key='';floatChat(true)}
document.addEventListener('change',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('stsel'))setStat(e.target.value)});
/* pop-up: every new message stays on screen until "Seen" */
/* somebody is looking: the page is on the screen and, inside the GLO Photo app only, that app is in front and in use (EMBED.front). In a browser and on the phones front is always true */
let front=true;const here=()=>!document.hidden&&front;
function popList(){const id=myCid();if(!id)return[];const L=lastRead();return C.chat.filter(x=>x.from!==id&&visible(x.ch)&&forMe(x.ch)&&x.ts>(L[id+'|'+x.ch]||'')&&!(ui.tab==='chat'&&ui.ch===x.ch&&here()&&$q('#cbox'))&&!(fui.open&&fui.ch===x.ch&&here()&&$q('#fbox'))).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)))}
function beep(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=beep.c||(beep.c=new A());[0,.18].forEach((t,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=i?1046:784;g.gain.setValueAtTime(.0001,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.25,c.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+t+.16);o.connect(g).connect(c.destination);o.start(c.currentTime+t);o.stop(c.currentTime+t+.18)})}catch(e){}}
let popShown='';function popCheck(){if(!me()||!C.chat)return;const L=popList(),el=$q('#chatpop');
  if(!L.length){if(el)el.remove();popShown='';return}
  const key=(L.filter(x=>!x.grp).pop()||{ts:popShown||L[L.length-1].ts}).ts;const isNew=key!==popShown;popShown=key;const imp=L.some(x=>x.imp);
  const lab=ch=>isTeamCh(ch)?TEAMCH[ch].slice(3):ch.startsWith('dm~')?'To you':ch.startsWith('job~')?jobLabel(C.jobs.find(j=>'job~'+j.id===ch)||{title:'Job'}):'';
  const h=`<div class="cp-box" role="${imp?'alertdialog':'status'}" ${imp?'aria-modal="true"':''} aria-labelledby="cpt"><h2 id="cpt">${imp?'⚠️ Important — ':'💬 '}${L.length} new message${L.length>1?'s':''}</h2><div class="cp-list">${L.slice(imp?-6:-3).map(x=>`<div class="cp-m" role="button" tabindex="0" data-dw="smsg" data-co="${(G.gloStaff()||[]).some(t=>t.id===x.from)?'gd':'ccf'}" data-id="${esc(x.id||'')}" style="cursor:pointer"><div class="sm"><b>${esc(pname(x.from))}</b> · ${esc(lab(x.ch))} · <span class="mut">${G.fmtDT(x.ts)}</span></div><div>${esc(x.text||'').replace(/\n/g,'<br>')}${x.img?' 📷 Photo':''}${x.aud?' 🎤 Voice message':''}</div></div>`).join('')}${L.length>6?`<p class="sm mut">and ${L.length-6} earlier</p>`:''}</div>
    <div class="row end"><button class="btn" data-ca="popopen" data-v="${esc(L[L.length-1].ch)}">Open chat</button><button class="btn pri" data-ca="popseen">Seen</button></div>${myCid()==='vasanth'?'<p class="sm mut" style="margin:6px 0 0">Tap a message to see it in full and reply. They stay on your Dashboard under Needs you until you clear them.</p>':''}</div>`;
  if(el){el.innerHTML=h;el.className=imp?'imp':'corner'}else{const d=document.createElement('div');d.id='chatpop';d.className=imp?'imp':'corner';d.innerHTML=h;document.body.appendChild(d)}
  if(isNew)beep();floatChat()}
/* a message that comes while the page is hidden (another tab, or a photo tab of the GLO Photo app) stays unread: it pops up, and counts as read when the person is back */
const isBack=()=>{if(!here()||!G||!me()||!C.chat)return;if($q('#cbox'))markRead(ui.ch);if(fui.open&&$q('#fbox'))markRead(fui.ch);liveChat();popCheck()};document.addEventListener('visibilitychange',isBack);
/* for the GLO Photo app (embed.js). notice: the message it shows, the oldest unread important one, else the newest. all: its Seen would mark nothing that the notice does not show in full.
   seenTo: Seen on that message marks its chat only up to there */
function notice(){const L=popList(),x=L.find(m=>m.imp)||L[L.length-1];if(!x)return null;const t=String(x.text||'').trim(),only=typeof x.text==='string'&&!Object.keys(x).some(k=>!['id','ch','from','text','ts','imp','mc'].includes(k)&&x[k]);
  return{id:x.id,ch:x.ch,from:pname(x.from).slice(0,60),text:[t,x.img?'Photo':'',x.aud?'Voice message':''].filter(Boolean).join(' ').slice(0,160),imp:!!x.imp,...(only&&t&&t.length<=160&&!L.some(m=>m!==x&&m.ch===x.ch&&m.ts<=x.ts)?{all:true}:{})}}
function seenTo(id){const x=popList().find(m=>m.id===id);if(!x)return;markRead(x.ch,x.ts);popCheck()}
/* nobody is signed in: the pop-up, the chat panel and an open photo of the last person close at once (app.js render) */
function away(){covShut();if(window.COUPLES)COUPLES.away();for(const e of document.querySelectorAll('#chatpop,#chatfab,#chatpanel,.cbig,#ctralert'))e.remove();const t=$q('#toast.tap');if(t){t.classList.remove('on','tap');t.textContent='';t.onclick=null}document.body.classList.remove('fpopen');popShown='';fui.open=false;fui.key='';fui.me=''}
function popSeen(){const id=myCid(),chs=new Set(popList().map(x=>x.ch));for(const ch of chs){markRead(ch)}const e=$q('#chatpop');if(e)e.remove()}
setInterval(()=>{if(G&&me())popCheck()},20000);setTimeout(()=>{try{if(G&&me())popCheck()}catch(e){}},4000);
function markRead(ch,to){let L={};try{L=JSON.parse(localStorage.getItem('gloChatRead')||'{}')}catch(e){}L[myCid()+'|'+ch]=to||G.nowISO();try{localStorage.setItem('gloChatRead',JSON.stringify(L))}catch(e){}pushRead(ch,to)}
function unreadIn(ch){const L=lastRead(),since=L[myCid()+'|'+ch]||'';return C.chat.filter(x=>x.ch===ch&&x.from!==myCid()&&x.ts>since).length}
function unread(){if(!me())return 0;const chs=new Set(C.chat.map(x=>x.ch).filter(visible));let n=0;for(const ch of chs)if(!ch.startsWith('job~'))n+=unreadIn(ch);return n}
let seenTs=null;function chatNotify(){const mx=C.chat.reduce((a,x)=>x.ts>a?x.ts:a,'');if(seenTs===null){seenTs=mx;return}if(mx<=seenTs)return;const nw=C.chat.filter(x=>x.ts>seenTs&&x.from!==myCid()&&visible(x.ch)&&forMe(x.ch)&&!x.grp);seenTs=mx;
  if(nw.length&&'Notification' in window&&Notification.permission==='granted'&&document.hidden){const x=nw[nw.length-1];try{new Notification('GLO Books · '+(pname(x.from)),{body:(x.text||(x.aud?'🎤 Voice message':'📷 Photo')).slice(0,120),icon:'assets/app/management-app/icon-192.png'})}catch(e){}}
  if(nw.length&&!document.hidden&&ui.tab!=='chat'){const x=nw[nw.length-1];G.toast('💬 '+pname(x.from)+': '+(x.text||(x.aud?'🎤 Voice message':'📷 Photo')).slice(0,60)+' · tap to open',()=>showChat(x.ch))}}
const pname=id=>(people().find(p=>p.id===id)||{}).name||id;
/* clear chat: hides older messages for me only (saved in my reads, so phone + PC match); delete: own message within 15 minutes, owner any time */
const DEL_MIN=15,oldShow={};
const myClr=ch=>{const r=(C.reads||[]).find(x=>x.id===myCid())||{};return(r.clr||{})[ch]||''};
function clearChat(ch){const id=myCid();if(!id)return;const r=(C.reads||[]).find(x=>x.id===id)||{};const {id:_,...rest}=r;put('reads',id,{...rest,clr:{...(r.clr||{}),[ch]:G.nowISO()}});oldShow[ch]=false;delete cl.at[ch];cxRebuild();liveChat();G.toast('Chat cleared – old messages hidden. Tap "Show" to see them.')}
const canDel=x=>{const m=me();if(!m)return false;if(m.role==='owner')return true;return x.from===myCid()&&(Date.now()-Date.parse(x.ts))<DEL_MIN*60000};
/* ---------- the chat's look (24 Dec 2026, step 1 of "One chat for every app"): styles in chat.css ----------
   Two places use the same parts: 'c' = the Chat tab (ids cbox, cmsg…, chat in ui.ch), 'f' = the side panel (ids fbox, fmsg…, chat in fui.ch).
   Computer: list on the left, chat on the right. Phone and side panel: the list, then one chat (class conv). The stored messages did not change. */
const CTA={'Search a name':'பெயரைத் தேடு','Reply':'பதிலளி','Forward':'மற்றவருக்கு அனுப்பு','Forwarded':'பகிரப்பட்டது','Reply to {}':'{} அவர்களுக்குப் பதில்','Don’t reply':'பதிலை விடு','Forward to':'யாருக்கு அனுப்ப வேண்டும்?','Up to 5 chats at a time.':'ஒரே நேரத்தில் 5 அரட்டைகள் வரை.','Sent to {}':'{} அவர்களுக்கு அனுப்பப்பட்டது','Sent to {} chats':'{} அரட்டைகளுக்கு அனுப்பப்பட்டது','This message is no longer here.':'இந்தச் செய்தி இப்போது இங்கே இல்லை.','This file can’t be forwarded from here.':'இந்தக் கோப்பை இங்கிருந்து அனுப்ப முடியாது.','Like with {}':'{} போடு','{} from {}':'{} {}','More: reply, forward, like, seen by':'மேலும்: பதில், பகிர், விருப்பம், பார்த்தவர்','Still loading. Try again in a moment.':'இன்னும் ஏற்றுகிறது. சிறிது நேரத்தில் முயலவும்.','Send photos':'புகைப்படங்கள் அனுப்பு','Send photos or documents':'புகைப்படங்கள் அல்லது ஆவணங்கள் அனுப்பு','Add words, if you like':'விரும்பினால் எழுதவும்','Add more photos':'மேலும் புகைப்படங்கள் சேர்','Remove this photo':'இந்தப் புகைப்படத்தை நீக்கு','Photo {} of {}':'புகைப்படம் {} / {}','Photo sent':'புகைப்படம் அனுப்பப்பட்டது','{} photos sent':'{} புகைப்படங்கள் அனுப்பப்பட்டன','Up to 10 photos at a time.':'ஒரே நேரத்தில் 10 புகைப்படங்கள் வரை.','This picture could not be read.':'இந்தப் படத்தைப் படிக்க முடியவில்லை.','This picture is too big.':'இந்தப் படம் மிகப் பெரியது.','Record a voice message (tap again to send)':'குரல் செய்தி பதிவு செய் (அனுப்ப மீண்டும் அழுத்தவும்)','Don’t send the voice message':'குரல் செய்தியை அனுப்ப வேண்டாம்','This device cannot record voice':'இந்தச் சாதனத்தில் குரல் பதிவு செய்ய முடியாது','Please allow the microphone':'மைக்ரோஃபோனை அனுமதிக்கவும்','Too short – hold on a little longer':'மிகக் குறைவு – இன்னும் சிறிது நேரம் பேசவும்','Voice message too long':'குரல் செய்தி மிக நீளம்','Voice message sent':'குரல் செய்தி அனுப்பப்பட்டது','Voice message not sent':'குரல் செய்தி அனுப்பப்படவில்லை','Recording… tap Send when finished':'பதிவாகிறது… முடிந்ததும் அனுப்பு அழுத்தவும்',
'Send a document':'ஆவணம் அனுப்பு','Send to {}':'{} அவர்களுக்கு அனுப்பு','Add a message':'செய்தி சேர்க்கலாம்','Cancel':'ரத்து','Sending…':'அனுப்புகிறது…','Document sent':'ஆவணம் அனுப்பப்பட்டது','{} documents sent':'{} ஆவணங்கள் அனுப்பப்பட்டன','Too big: up to 2 MB can be sent.':'மிகப் பெரியது: 2 MB வரை அனுப்பலாம்.','This file is empty.':'இந்தக் கோப்பு காலியாக உள்ளது.','Only PDF, Word, Excel, PowerPoint, text and zip files.':'PDF, Word, Excel, PowerPoint, text, zip கோப்புகள் மட்டும்.','This file could not be read.':'இந்தக் கோப்பைப் படிக்க முடியவில்லை.','Up to 10 documents at a time.':'ஒரே நேரத்தில் 10 ஆவணங்கள் வரை.','Documents can’t be sent from here yet.':'இங்கிருந்து இன்னும் ஆவணங்களை அனுப்ப முடியாது.','File':'கோப்பு','Opening…':'திறக்கிறது…','No connection. Please try again.':'இணைப்பு இல்லை. மீண்டும் முயலவும்.','This file can’t be opened here. Open it in the staff link on your phone.':'இந்தக் கோப்பை இங்கே திறக்க முடியாது. உங்கள் போனில் திறக்கவும்.','This picture can’t be opened here. Open it in the staff link on your phone.':'இந்தப் படத்தை இங்கே திறக்க முடியாது. உங்கள் போனில் திறக்கவும்.','This file is damaged.':'இந்தக் கோப்பு பழுதாகியுள்ளது.','Open':'திற','Save on this device':'இந்தக் கணினியில் சேமி','Close':'மூடு','Stories':'ஸ்டோரி','Story from {}':'{} ஸ்டோரி','New story from {}':'{} புதிய ஸ்டோரி','Gone by itself in {} hours':'{} மணி நேரத்தில் தானாக மறையும்','Gone by itself in 1 hour':'ஒரு மணி நேரத்தில் தானாக மறையும்','Next':'அடுத்தது','Back':'முந்தையது','At work':'வேலையில்','Chats':'அரட்டைகள்','New chat':'புதிய அரட்டை','More':'மேலும்','Back to chats':'அரட்டைகளுக்குத் திரும்பு','Close chat':'அரட்டையை மூடு','Search a name or message':'பெயர் அல்லது செய்தியைத் தேடு','All':'அனைத்தும்','Unread':'படிக்காதவை','Groups':'குழுக்கள்','My status':'என் நிலை','Company':'நிறுவனம்','Both':'இரண்டும்',
 '🟢 Available':'🟢 பேசலாம்','💬 Chat only – no calls':'💬 அரட்டை மட்டும் – அழைக்க வேண்டாம்','🧍 With a customer':'🧍 வாடிக்கையாளருடன்','Busy':'வேலையாக இருக்கிறேன்','🍱 At lunch':'🍱 மதிய உணவு','🚗 Out of the studio':'🚗 வெளியே',
 'Turn on alerts':'அறிவிப்புகளை இயக்கு','Missed calls':'தவறிய அழைப்புகள்','No unread messages.':'படிக்காத செய்திகள் இல்லை.','Nothing found.':'எதுவும் கிடைக்கவில்லை.','No groups.':'குழுக்கள் இல்லை.','No messages yet.':'இன்னும் செய்திகள் இல்லை.','No new messages.':'புதிய செய்திகள் இல்லை.',
 'Monday':'திங்கள்','Tuesday':'செவ்வாய்','Wednesday':'புதன்','Thursday':'வியாழன்','Friday':'வெள்ளி','Saturday':'சனி','Sunday':'ஞாயிறு','{} missed calls without a reason':'காரணம் சொல்லாத {} தவறிய அழைப்பு','1 missed call without a reason':'காரணம் சொல்லாத 1 தவறிய அழைப்பு',
 'Photo':'புகைப்படம்','Voice note':'குரல் செய்தி','Important':'முக்கியம்','You':'நீங்கள்','you':'நீங்கள்','Today':'இன்று','Yesterday':'நேற்று','Type a message':'செய்தியை எழுதவும்','Send':'அனுப்பு','Send a photo':'புகைப்படம் அனுப்பு','Mark as important: it stays on their screen until they press Seen':'முக்கியம்: Seen அழுத்தும் வரை அவர்கள் திரையில் இருக்கும்',
 'Record a voice note':'குரல் செய்தி பதிவு செய்','Play voice note':'குரல் செய்தியைக் கேள்','Stop':'நிறுத்து','Quick replies':'விரைவு பதில்கள்','Clear chat (only for me)':'அரட்டையை அழி (எனக்கு மட்டும்)','Show old messages':'பழைய செய்திகளைக் காட்டு','Hide old messages':'பழைய செய்திகளை மறை','{} old messages hidden':'{} பழைய செய்திகள் மறைக்கப்பட்டுள்ளன',
 'Seen by {}':'பார்த்தவர்: {}','Not yet: {}':'இன்னும் பார்க்கவில்லை: {}','Not seen yet':'இன்னும் யாரும் பார்க்கவில்லை','Sent':'அனுப்பப்பட்டது','Seen':'பார்த்துவிட்டார்','Delete':'நீக்கு','Delete? Tap again':'நீக்கவா? மீண்டும் அழுத்தவும்','{} unread':'{} படிக்காதவை','Choose a chat':'ஒரு அரட்டையைத் தேர்வு செய்யவும்','Job':'வேலை',
 'GLO Digital team':'GLO Digital குழு','CCF team':'CCF குழு','Everyone (GD + CCF)':'அனைவரும் (GD + CCF)'};
/* one language at a time: Tamil on the GLO side when the device is on தமிழ்; the CCF screens are in English, as before */
const cT=(s,...a)=>{const g=window.GLOAPP;let t=(g&&g.lang()==='ta'&&!g.inCCF()&&CTA[s])||s;for(const x of a)t=t.replace('{}',()=>x);return t};
const CIC={reply:'<path d="M9 17 4 12l5-5M4 12h11a5 5 0 0 1 5 5v2"/>',fwd:'<path d="m15 17 5-5-5-5M20 12H9a5 5 0 0 0-5 5v2"/>',bin:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',plus:'<path d="M12 5v14M5 12h14"/>',clip:'<path d="m21.400 11.100-9.200 9.200a6 6 0 0 1-8.500-8.500l8.600-8.600a4 4 0 0 1 5.700 5.700l-8.600 8.600a2 2 0 0 1-2.800-2.900l7.900-7.800"/>',file:'<path d="M14 3v5h5M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM9 13h6M9 17h4"/>',bulb:'<path d="M9 18h6M10 21h4M8.500 15c-1.500-1.200-2.500-3-2.500-5a6 6 0 0 1 12 0c0 2-1 3.800-2.500 5z"/>',people:'<path d="M5 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M19 21a7 7 0 0 0-3-5.7"/>',photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-4.5-4.5L8 20"/>',warn:'<path d="M12 3 2 20h20zM12 10v4M12 17h.01"/>',mic:'<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',send:'<path d="m5 12 7-7 7 7M12 19V5"/>',search:'<path d="m21 21-4.3-4.3M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0"/>',pen:'<path d="M13 21h8M15 5l4 4M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z"/>',dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',back:'<path d="m15 18-6-6 6-6"/>',tick:'<path d="M20 6 9 17l-5-5"/>',ticks:'<path d="M18 6 7 17l-5-5M22 10l-7.5 7.5L13 16"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',play:'<path d="M7 4v16l13-8z"/>',stop:'<path d="M7 7h10v10H7z"/>',call:'<path d="M22 17v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2 4.200 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.700l.9 3.300a2 2 0 0 1-.5 2L8 10.500a16 16 0 0 0 5.500 5.500l1.500-1.400a2 2 0 0 1 2-.5l3.300.9A2 2 0 0 1 22 17z"/>',down:'<path d="m6 9 6 6 6-6"/>'};
const cic=(n,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CIC[n]}</svg>`;
const cbtn=(ca,n,l,x='')=>`<button type="button" class="cib" data-ca="${ca}" aria-label="${esc(cT(l))}" title="${esc(cT(l))}" ${x}>${cic(n)}</button>`;
/* phone layout: a narrow screen, or a phone held sideways. The same line stands in chat.css */
const PHONE='(max-width:760px),(max-height:500px) and (pointer:coarse)',narrow=()=>matchMedia(PHONE).matches&&!document.documentElement.classList.contains('boxfill');
const cl={f:'all',q:'',pick:false,more:'',scroll:{},at:{}},draft={};cl.re={};
const dmOther=ch=>ch.split('~').slice(1).find(x=>x!==myCid())||myCid();
const chLabel=ch=>(isTeamCh(ch)?TEAMCH[ch].match(/^\S+ /)[0]:ch.startsWith('dm~')?'👤 ':'📁 ')+chName(ch);   // with its sign, for the Messages box on Home
const chName=ch=>isTeamCh(ch)?cT(TEAMCH[ch].replace(/^\S+ /,'')):ch.startsWith('dm~')?pname(dmOther(ch)):jobLabel(C.jobs.find(j=>'job~'+j.id===ch)||{title:cT('Job')});
const chCo=ch=>isTeamCh(ch)?teamOf(ch):ch.startsWith('dm~')?coOf(dmOther(ch)):'ccf';
const chTo=ch=>isTeamCh(ch)?people().filter(p=>inCo(p.id,teamOf(ch))).map(p=>p.id):ch.startsWith('job~')?[...jobAudience(ch.slice(4))]:ch.split('~').slice(1);
const stText=k=>k?cT(STAT[k]).replace(/^\S+ /,''):'';
const msgWhat=x=>isFile(x)?cT('File')+': '+x.file.name+(fileText(x)?' · '+fileText(x):''):x.text?String(x.text).replace(/\s+/g,' '):x.img?cT('Photo'):x.aud?cT('Voice note')+(x.secs?', '+msec(x.secs):''):'';
/* a reply keeps a short copy of the message it answers, so it still reads well when that one is deleted: re:{id,from,text,k}. A forwarded message has fwd:true */
const reCopy=x=>({id:x.id,from:x.from,text:String((isFile(x)?x.file.name:x.text)||'').replace(/\s+/g,' ').slice(0,160),...(isFile(x)?{k:'file'}:x.img?{k:'photo'}:x.aud?{k:'voice'}:{})});
const reWhat=q=>[q.k==='file'?cT('File'):q.k==='photo'?cT('Photo'):q.k==='voice'?cT('Voice note'):'',String(q.text||'')].filter(Boolean).join(': ');
const quote=q=>`<b>${esc(pname(q.from))}</b><span data-typed>${esc(reWhat(q))}</span>`;
const reNow=(ch,inp)=>{const q=(!inp||inp.id!=='jmsg')&&cl.re[ch];return q&&q.me===myCid()?q.x:null},reAdd=(ch,inp)=>{const q=reNow(ch,inp);return q?{re:q}:{}};
const reBar=ch=>{const q=reNow(ch);return q?`<div class="cqt" role="status" aria-label="${esc(cT('Reply to {}',pname(q.from)))}">${quote(q)}</div>${cbtn('crex','x','Don’t reply',`data-v="${esc(ch)}"`)}`:''};
function reDraw(){for(const p of['c','f']){const e=$q('#'+p+'re'),ch=p==='f'?fui.ch:ui.ch,b=$q('#'+p+'box');if(e){e.innerHTML=reBar(ch);if(b)cxScroll(b,ch)}}}
function reDone(ch,inp){if(inp&&inp.id==='jmsg')return;delete cl.re[ch];reDraw()}
function reSet(id,b){const x=C.chat.find(m=>m.id===id);if(!x)return;cl.re[x.ch]={me:myCid(),x:reCopy(x)};cl.more='';liveChat();cxRefresh('f');reDraw();const t=$q(b.closest('#chatpanel')?'#fmsg':'#cmsg');if(t)t.focus()}
function reJump(id,b){const box=b.closest('.chatbox'),m=box&&[...box.querySelectorAll('.msgb')].find(e=>e.dataset.v===id);if(!m)return G.toast(cT('This message is no longer here.'));m.scrollIntoView({block:'center'});m.classList.remove('chit');void m.offsetWidth;m.classList.add('chit');setTimeout(()=>m.classList.remove('chit'),1600)}
/* likes: one record per chat and person, co/ccf/likes/<chat>~<person>: {l:{<message>:{e,ts}}}, so that the rule for private chats covers them too (setup-chat-private.sql). The message itself is never saved again: its photo may be only a stand-in, and two people may like it at the same moment */
const LIKES=['👍','❤️','😂','😮','😢','🙏'];let likesIn=false;
const likesOf=x=>{const to=new Set([...chTo(x.ch),x.from,'vasanth']),by=new Map(),ch=x.ch+'~';for(const p of C.likes||[]){const k=p.id.startsWith(ch)&&p.l&&p.l[x.id],who=p.id.slice(ch.length);if(!k||!LIKES.includes(k.e)||who.includes('~')||!to.has(who)&&!x.ch.startsWith('job~'))continue;by.set(k.e,[...(by.get(k.e)||[]),who])}return by};
const likeRow=x=>{const by=likesOf(x),me0=myCid();return by.size?`<div class="clk" data-typed>${LIKES.filter(e=>by.has(e)).map(e=>{const P=by.get(e),n=P.map(pname).join(', ');return`<button type="button" data-ca="clike" data-v="${esc(x.id)}" data-e="${e}" aria-pressed="${P.includes(me0)}" title="${esc(n)}" aria-label="${esc(cT('{} from {}',e,n))}">${e}${P.length>1?`<b>${P.length}</b>`:''}</button>`}).join('')}</div>`:''};
function like(id,e){const me0=myCid();const x=C.chat.find(m=>m.id===id);if(!me0||!LIKES.includes(e)||!x)return;if(!likesIn||(G.Store.busy&&G.Store.busy.has(B+'likes')))return G.toast(cT('Still loading. Try again in a moment.'));
  const rid=x.ch+'~'+me0,l={...(((C.likes||[]).find(p=>p.id===rid)||{}).l||{})},had=l[id]&&l[id].e===e;delete l[id];if(!had)l[id]={e,ts:G.nowISO()};
  const keep=Object.entries(l).sort((a,b)=>String(b[1].ts).localeCompare(String(a[1].ts))).slice(0,200);cl.more='';put('likes',rid,{l:Object.fromEntries(keep),ts:G.nowISO()});liveChat();cxRefresh('f')}
const msec=s=>Math.floor(num(s)/60)+':'+G.pad(Math.round(num(s))%60);
const mtime=ts=>window.GLOAPP?GLOAPP.fmtT(ts):'';
const mday=(ts,long)=>{const d=G.dkey(ts),t=today();return d===t?cT('Today'):d===addD(t,-1)?cT('Yesterday'):long?G.fmtD(d):d>addD(t,-7)?cT(new Date(ts).toLocaleDateString('en-GB',{weekday:'long'})):new Date(ts).toLocaleDateString(cT('Today')==='Today'?'en-GB':'ta-LK',{day:'numeric',month:'short',...(d.slice(0,4)===t.slice(0,4)?{}:{year:'2-digit'})})};
function avatar(ch,s=20){if(!ch.startsWith('dm~'))return`<span class="cav g${chCo(ch)==='ccf'?' ccf':''}" aria-hidden="true">${cic('people',s)}</span>`;
  const n=String(pname(dmOther(ch))).trim(),w=n.split(/\s+/),t=(w[1]?w[0][0]+w[1][0]:n.slice(0,2)).toUpperCase();let h=0;for(const c of n)h+=c.charCodeAt(0);const pic=picOf(dmOther(ch));return`<span class="cav p${h%4}" aria-hidden="true">${pic?`<img src="${esc(pic)}" alt="">`:esc(t)}${cDot(dmOther(ch))}</span>`}
/* the dot on a person (computer only): the brand colour = clocked in, an amber ring = lunch or another status, none = not clocked in. The words are in the header and beside the name */
const atWork=id=>['in','back','brkback'].includes(clockState(id).last)||!!GLOAPP.working(id);
const cDot=id=>{const k=statOf(id);return k?`<i class="cpd away" title="${esc(stText(k))}"></i>`:atWork(id)?`<i class="cpd" title="${esc(cT('At work'))}"></i>`:''};
const seenBy=x=>{const R=chTo(x.ch).filter(p=>p!==x.from),yes=R.filter(p=>sharedRead(p,x.ch)>=x.ts);return{yes,no:R.filter(p=>!yes.includes(p))}};
const ticks=(x,s=seenBy(x))=>`<span class="ctk${s.yes.length&&!s.no.length?' all':''}" role="img" aria-label="${esc(cT(s.yes.length?'Seen':'Sent'))}">${cic(s.yes.length?'ticks':'tick',15)}</span>`;
/* ---------- what staff send from the staff link (staff/, setup-staff-link.sql): files, stories, profile pictures, Candid Cine Frame suggestions ----------
   The records are the staff link's own; here they are only shown. Written back: who saw a story, and the owner's seen, answer and solved on a suggestion. */
const LK={gd:{avatar:[],story:[]},ccf:{avatar:[],story:[]}},COS=['gd','ccf'];
function likeStart(){sub('likes',L=>{C.likes=L;likesIn=true;liveChat()})}
function linkStart(){for(const co of COS)for(const k of['avatar','story'])G.Store.subscribe('co/'+co+'/'+k,null,L=>{LK[co][k]=L;cxRefresh('c');cxRefresh('f')});
  likeStart();if(!G.restrictedSid())sub('voice',L=>{C.voice=L;cxRefresh('c');cxRefresh('f');if($q('.cov.sug'))sugOpen()})}
/* the owner is 'vasanth' in chat, but has a staff number in each company's list */
const sidIn=(pid,co)=>pid!=='vasanth'?pid:((co==='gd'?G.gloStaff():C.team)||[]).find(p=>p.role==='owner')?.id||'';
const okImg=d=>/^data:image\/(jpeg|png|webp|svg\+xml)[;,]/.test(d||'')?d:'';
const picOf=pid=>okImg(COS.map(co=>{const s=sidIn(pid,co);return s&&inCo(pid,co)?LK[co].avatar.find(a=>a.id===s):null}).filter(a=>a&&a.img).sort((a,b)=>String(b.ts).localeCompare(String(a.ts)))[0]?.img);
async function readDoc(path){const S=G.Store;if(S.mode==='supabase'){const{data,error}=await S.sb.from('docs').select('data').eq('path',path).maybeSingle();if(error)throw error;return data&&data.data}
  if(S.mode==='claude'){const d=await S.db.doc(path).get();return d&&(typeof d.data==='function'?d.data():d.data)}return JSON.parse(localStorage.getItem('gloLocal')||'{}')[path]}
const linkCos=ch=>{const c=ch.startsWith('dm~')&&dmOther(ch)==='vasanth'?coOf(myCid()):chCo(ch);return c==='both'?COS:[c]};
/* a document from a computer has the name of its message, <chat>~<id>, so the rule for private chats covers it (setup-chat-private.sql); from a phone the plain id */
const linkPath=(co,id)=>'co/'+co+'/linkfile/'+id;
/* a window over everything, also over the chat on a phone; a new message does not close it */
let covBack=null;
function covShut(){const d=$q('.cov');if(!d)return;d.remove();if(fileUrl){URL.revokeObjectURL(fileUrl);fileUrl=''}if(covBack&&covBack.isConnected)covBack.focus();covBack=null}
function cov(cls,label,html){let d=$q('.cov');if(!d){covBack=document.activeElement;d=document.createElement('div');d.onclick=e=>{if(e.target===d)covShut()};document.body.appendChild(d)}
  d.className='cov '+cls;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',label);d.innerHTML=`<div class="covb">${html}</div>`;if(!d.contains(document.activeElement)){const x=d.querySelector('[data-ca=covx]');if(x)x.focus()}return d}
document.addEventListener('keydown',e=>{const d=$q('.cov');if(!d)return;if(e.key==='Escape'){e.stopPropagation();covShut()}else if(d.classList.contains('sto')&&(e.key==='ArrowRight'||e.key==='ArrowLeft'))stoStep(e.key==='ArrowRight'?1:-1);
  else if(e.key==='Tab'){const F=[...d.querySelectorAll('button:not(:disabled),a[href],textarea,input')],i=F.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();F[F.length-1].focus()}else if(!e.shiftKey&&i===F.length-1){e.preventDefault();F[0].focus()}}},true);
const covHead=(t,s='',x='')=>`<div class="covh">${x}<span class="cm"><b data-typed>${esc(t)}</b>${s?`<small>${s}</small>`:''}</span>${cbtn('covx','x','Close')}</div>`;
/* files */
let fileUrl='';
const fSize=n=>num(n)>1e6?(num(n)/1048576).toFixed(1)+' MB':Math.max(1,Math.round(num(n)/1024))+' KB';
const FTYPE={pdf:'application/pdf',txt:'text/plain;charset=utf-8',csv:'text/plain;charset=utf-8'};
const isFile=x=>!!(x.file&&x.file.name&&x.file.doc),fileText=x=>isFile(x)&&x.text==='📎 '+x.file.name?'':x.text;
const fileCard=x=>`<button type="button" class="cfile" data-ca="cfile" data-v="${esc(x.id)}">${cic('file',22)}<span class="cm" data-typed><b>${esc(x.file.name)}</b><small>${fSize(x.file.size)}</small></span></button>`;
async function fileOpen(id){const x=C.chat.find(m=>m.id===id);if(!x||!isFile(x))return;const n=x.file.name,ext=n.split('.').pop().toLowerCase(),head=covHead(n,fSize(x.file.size)),d=cov('fil',n,head+`<p class="cnone" role="status">${esc(cT('Opening…'))}</p>`);d.dataset.id=id;
  const here=()=>d.isConnected&&d.dataset.id===id&&d.classList.contains('fil'),say=t=>{if(here())d.querySelector('.cnone').textContent=t};
  let raw='';try{for(const co of linkCos(x.ch)){const r=await readDoc(linkPath(co,x.file.doc));if(r&&r.data){raw=r.data;break}}}catch(e){console.warn(e);return say(cT('No connection. Please try again.'))}
  if(!here())return;if(!raw)return say(cT(isOwn()?'This file is no longer here.':'This file can’t be opened here. Open it in the staff link on your phone.'));
  /* the type comes from the name, never from the sender's data, and only a PDF is ever opened as a page */
  let blob;try{const b=atob(raw.slice(raw.indexOf(',')+1)),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);blob=new Blob([u],{type:FTYPE[ext]||'application/octet-stream'})}catch(e){return say(cT('This file is damaged.'))}
  if(fileUrl)URL.revokeObjectURL(fileUrl);fileUrl=URL.createObjectURL(blob);const txt=ext==='txt'||ext==='csv'?(await blob.text()).slice(0,20000):'';if(!here())return;
  d.firstChild.innerHTML=head+(txt?`<pre data-typed>${esc(txt)}</pre>`:'')+`<div class="covf">${ext==='pdf'?`<a class="btn pri" href="${fileUrl}" target="_blank" rel="noopener">${esc(cT('Open'))}</a>`:''}<a class="btn${ext==='pdf'?'':' pri'}" href="${fileUrl}" download="${esc(n)}">${esc(cT('Save on this device'))}</a></div>`;d.querySelector('.covf a').focus()}
/* sending documents from a computer, in the form of the staff link (setup-staff-link.sql): the file is one 'linkfile' record that is only ever added,
   the message holds its name, size and id. The endings and the size are the server's too: change them in both. The file is saved before its message. */
const DOCX=['pdf','doc','docx','xls','xlsx','ppt','pptx','csv','txt','zip'],DOCS=DOCX.map(x=>'.'+x).join(),DOC_MAX=2e6,DOC_N=10;
const pickBtn=(id,ic,l,acc,x='')=>`<label class="cib" title="${esc(cT(l))}">${cic(ic)}<input type="file" accept="${acc}" id="${id}" ${x} aria-label="${esc(cT(l))}"></label>`;
const docBad=f=>!DOCX.includes(f.name.split('.').pop().toLowerCase())||!f.name.includes('.')?'Only PDF, Word, Excel, PowerPoint, text and zip files.':f.size>DOC_MAX?'Too big: up to 2 MB can be sent.':!f.size?'This file is empty.':'';
const docName=n=>n.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s._()-]/gu,'_').slice(-100);
let docQ=null,picQ=null;
const PIC_N=10,picItem=(f,words='')=>({f,words,url:URL.createObjectURL(f),bad:false});
function picFree(){if(picQ)for(const x of picQ.L)URL.revokeObjectURL(x.url);picQ=null}
function picOpen(ch,P,docs,inp){picFree();picQ={ch,to:inp&&inp.id,docs,i:0,busy:false,L:P.slice(0,PIC_N).map((f,i)=>picItem(f,i||!inp?'':inp.value))};picShow(P.length>PIC_N?'Up to 10 photos at a time.':'')}
function picKeep(){const t=$q('.cov.pho textarea');if(t&&picQ&&picQ.L[picQ.i])picQ.L[picQ.i].words=t.value}
function picShow(msg){const q=picQ,x=q.L[q.i],n=q.L.length,good=q.L.filter(y=>!y.bad).length,t=cT('Send to {}',chName(q.ch));
  cov('fil ask pho',t,covHead(t)+`<div class="cpv">${x.bad?`<p class="cnone">${esc(cT('This picture could not be read.'))}</p>`:`<img src="${x.url}" data-i="${q.i}" alt="${esc(cT('Photo {} of {}',q.i+1,n))}">`}${n>1?cbtn('picrm','bin','Remove this photo'):''}</div>
  <div class="cps">${n>1?q.L.map((y,i)=>`<button type="button" data-ca="picsel" data-v="${i}" aria-pressed="${i===q.i}" aria-label="${esc(cT('Photo {} of {}',i+1,n))}">${y.bad?cic('warn',18):`<img src="${y.url}" data-i="${i}" alt="">`}</button>`).join(''):''}${n<PIC_N?`<label class="cpa" title="${esc(cT('Add more photos'))}">${cic('plus')}<input type="file" accept="image/*" multiple id="picadd" aria-label="${esc(cT('Add more photos'))}"></label>`:''}</div>
  <textarea rows="2" maxlength="2000" placeholder="${esc(cT('Add words, if you like'))}" aria-label="${esc(cT('Add words, if you like'))}">${esc(x.words)}</textarea><p class="cdm${msg?' err':''}" role="status">${msg?esc(cT(msg)):''}</p>
  <div class="covf"><button type="button" class="btn" data-ca="covx">${esc(cT('Cancel'))}</button><button type="button" class="btn pri" data-ca="picsend"${good?'':' disabled'}>${esc(cT('Send'))}${good>1?` (${good})`:''}</button></div>`);const b=$q('.cov.pho textarea');b.focus();b.setSelectionRange(b.value.length,b.value.length)}
document.addEventListener('error',e=>{const t=e.target,x=t.tagName==='IMG'&&t.closest('.cov.pho')&&picQ&&picQ.L[+t.dataset.i];if(!x||x.bad||t.getAttribute('src')!==x.url)return;x.bad=true;picKeep();picShow()},true);
document.addEventListener('change',e=>{const t=e.target,q=picQ;if(!t||t.id!=='picadd'||!q||q.busy)return;const F=[...t.files].filter(f=>/^image\//.test(f.type));if(!F.length)return;picKeep();const over=q.L.length+F.length>PIC_N;q.i=q.L.length;q.L.push(...F.slice(0,PIC_N-q.L.length).map(f=>picItem(f)));picShow(over?'Up to 10 photos at a time.':'')});
async function picData(f){let d=await shrinkImg(f,1400,.7).catch(()=>{throw Object.assign(new Error('read'),{say:'This picture could not be read.'})});if(d.length>450000)d=await shrinkImg(f,1000,.55);if(d.length>600000)throw Object.assign(new Error('big'),{say:'This picture is too big.'});return d}
/* photos, voice and forwarded messages go to the server first and do not wait in the offline list, which has no room for many photos */
async function bigPut(ch,d){const id=ch+'~'+G.uid();await G.Store.write(B+'chat/'+id,d);apply('chat',id,d);G.schedule();return id}
/* photos sent together: the second and later ones carry grp:<id of the first message>, so that they ring only once */
async function picSend(){const q=picQ,d=$q('.cov.pho');if(!q||q.busy||!d)return;picKeep();const me0=myCid(),inp=q.to?$q('#'+q.to):null,ie=q.to&&$q('#'+q.to.replace(/msg$/,'imp')),here=()=>d.isConnected&&picQ===q&&myCid()===me0,e0=d.querySelector('.cdm');let n=0;q.busy=true;for(const b of d.querySelectorAll('button:not([data-ca=covx]),textarea,input'))b.disabled=true;e0.className='cdm';e0.textContent=cT('Sending…');
  try{for(const x of q.L.filter(y=>!y.bad)){q.i=q.L.indexOf(x);const img=await picData(x.f);if(!here())break;const m={ch:q.ch,from:me0,text:x.words.trim().slice(0,2000),img,ts:G.nowISO(),...(n?{}:{...(ie&&ie.checked?{imp:true}:{}),...reAdd(q.ch,inp)}),...(q.grp?{grp:q.grp}:{})},mid=await bigPut(q.ch,m);q.grp=q.grp||mid;
      if(!n++){if(ie)ie.checked=false;if(myCid()===me0){reDone(q.ch,inp);sentNow(q.ch,inp)}}URL.revokeObjectURL(x.url);q.L=q.L.filter(y=>y!==x)}
    if(myCid()!==me0)return;if(n){delete cl.at[q.ch];liveChat();G.toast(n>1?cT('{} photos sent',n):cT('Photo sent'))}if(!here())return;const docs=q.docs;picFree();covShut();if(docs.length)sendFiles(q.ch,docs,inp)
  }catch(e){console.warn(e);if(n)liveChat();q.busy=false;if(here())picShow(e.say||'No connection. Please try again.')}}
/* forward: to one or several chats. The whole photo or sound is fetched first; a document is copied, because deleting one message on a phone also deletes its file */
let fwQ=null;
function fwOpen(id){const x=C.chat.find(m=>m.id===id);if(!x)return;cl.more='';liveChat();cxRefresh('f');fwQ={x,to:new Set(),q:'',busy:false};const t=cT('Forward to');
  cov('fil fwd',t,covHead(t)+`<div class="cqt" data-typed>${quote(reCopy(x))}</div><label class="cq">${cic('search',16)}<input id="fwq" type="search" autocomplete="off" placeholder="${esc(cT('Search a name'))}" aria-label="${esc(cT('Forward to'))}"></label><div class="cfwl">${fwRows()}</div><p class="cdm" role="status"></p><div class="covf"><button type="button" class="btn" data-ca="covx">${esc(cT('Cancel'))}</button><button type="button" class="btn pri" data-ca="fwsend" disabled>${esc(cT('Send'))}</button></div>`);if(!narrow())$q('#fwq').focus()}
function fwRows(){const q=fwQ.q.trim().toLowerCase(),L=chRows().map(r=>r.ch),me0=myCid();for(const o of peopleFor(cfNow())){const c=dmCh(me0,o.id);if(!L.includes(c))L.push(c)}const A=L.filter(c=>c!==fwQ.x.ch&&chName(c).toLowerCase().includes(q));
  return A.map(c=>`<label class="cfw">${avatar(c)}<b>${esc(chName(c))}</b><input type="checkbox" data-fw="${esc(c)}"${fwQ.to.has(c)?' checked':''}></label>`).join('')||`<p class="cnone">${esc(cT('Nothing found.'))}</p>`}
document.addEventListener('input',e=>{if(e.target.id==='fwq'&&fwQ){fwQ.q=e.target.value;$q('.cfwl').innerHTML=fwRows()}});
document.addEventListener('change',e=>{const t=e.target,c=t.dataset&&t.dataset.fw,b=$q('[data-ca=fwsend]');if(!c||!fwQ||!b)return;const m=$q('.cov.fwd .cdm');if(t.checked&&fwQ.to.size>=5){t.checked=false;m.className='cdm err';m.textContent=cT('Up to 5 chats at a time.');return}m.textContent='';t.checked?fwQ.to.add(c):fwQ.to.delete(c);b.disabled=!fwQ.to.size;b.textContent=cT('Send')+(fwQ.to.size>1?` (${fwQ.to.size})`:'')});
async function fwSend(){const q=fwQ,d=$q('.cov.fwd');if(!q||q.busy||!d||!q.to.size)return;const me0=myCid(),x=q.x,to=[...q.to],m=d.querySelector('.cdm'),btn=d.querySelector('[data-ca=fwsend]'),say=(t,err)=>{m.className='cdm'+(err?' err':'');m.textContent=cT(t)};q.busy=true;btn.disabled=true;say('Sending…');
  try{let y=x,raw='';if(isPic(x.img)||isPic(x.aud))y=await getBig(x.id);if(!y||isPic(y.img)||isPic(y.aud))throw Object.assign(new Error('gone'),{say:'This message is no longer here.'});
    if(isFile(x)){for(const co of linkCos(x.ch)){const f=await readDoc(linkPath(co,x.file.doc));if(f&&f.data){raw=f.data;break}}if(!raw)throw Object.assign(new Error('file'),{say:'This file can’t be forwarded from here.'})}
    for(const ch of to){if(myCid()!==me0||!d.isConnected)return;const id=ch+'~'+G.uid(),o={ch,from:me0,text:y.text||'',fwd:true,...(y.img?{img:y.img}:{}),...(y.aud?{aud:y.aud,secs:y.secs||1}:{})};
      if(raw){const co=linkCos(ch)[0];await docSave(linkPath(co,id),{data:raw,by:sidIn(me0,co)||me0,ts:G.nowISO()});o.file={...x.file,doc:id}}
      o.ts=G.nowISO();await G.Store.write(B+'chat/'+id,o);apply('chat',id,o);q.to.delete(ch);delete cl.at[ch];markRead(ch)}
    G.schedule();covShut();fwQ=null;liveChat();G.toast(to.length>1?cT('Sent to {} chats',to.length):cT('Sent to {}',chName(to[0])))
  }catch(e){console.warn(e);liveChat();q.busy=false;if(d.isConnected){btn.disabled=false;$q('.cfwl').innerHTML=fwRows();say(e.say||(e.code==='42501'?'Documents can’t be sent from here yet.':'No connection. Please try again.'),1)}}}
/* photos and documents are shown first, with room for words. Both at once: the photos, then the documents */
function sendFiles(ch,list,inp){const F=[...list],P=F.filter(f=>/^image\//.test(f.type));if(!ch||!F.length||!myCid())return;if(P.length)return picOpen(ch,P,F.filter(f=>!P.includes(f)),inp);
  docQ={ch,to:inp&&inp.id,files:F.slice(0,DOC_N),busy:false};docShow(inp?inp.value:'',F.length>DOC_N?'Up to 10 documents at a time.':'')}
function docShow(words,msg){const q=docQ,good=q.files.filter(f=>!docBad(f)),t=cT('Send to {}',chName(q.ch));
  cov('fil ask',t,covHead(t)+`<div class="cdocs">${q.files.map(f=>{const e=docBad(f);return`<div class="cdoc${e?' bad':''}">${cic('file',22)}<span class="cm" data-typed><b>${esc(f.name)}</b><small>${e?esc(cT(e)):fSize(f.size)}</small></span></div>`}).join('')}</div>${good.length?`<textarea rows="2" maxlength="2000" placeholder="${esc(cT('Add a message'))}" aria-label="${esc(cT('Add a message'))}">${esc(words)}</textarea>`:''}<p class="cdm${msg?' err':''}" role="status">${msg?esc(cT(msg)):''}</p>
  <div class="covf"><button type="button" class="btn" data-ca="covx">${esc(cT('Cancel'))}</button>${good.length?`<button type="button" class="btn pri" data-ca="docsend">${esc(cT('Send'))}</button>`:''}</div>`);const b=$q('.cov.ask textarea')||$q('.cov.ask .btn');b.focus()}
const readB64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(Object.assign(new Error('read'),{say:'This file could not be read.'}));r.readAsDataURL(f)});
/* a plain insert: a studio computer may add such a record, never change one. It does not wait in the offline list, which has no room for files */
async function docSave(path,data){const S=G.Store;if(S.mode!=='supabase')return S.write(path,data);const{error}=await S.sb.from('docs').insert({path,coll:path.replace(/\/[^/]+$/,''),data,ts:data.ts,updated_at:data.ts});if(error&&error.code!=='23505')throw error}
async function docSend(){const q=docQ,d=$q('.cov.ask');if(!q||q.busy||!d)return;const me0=myCid(),ta=d.querySelector('textarea'),btn=d.querySelector('[data-ca=docsend]'),say=t=>{const e=d.isConnected&&d.querySelector('.cdm');if(e){e.className='cdm';e.textContent=cT(t)}};
  let words=ta?ta.value.trim().slice(0,2000):'',n=0;const ie=q.to&&$q('#'+q.to.replace(/msg$/,'imp')),imp=!!(ie&&ie.checked),co=linkCos(q.ch)[0];q.busy=true;btn.disabled=true;say('Sending…');
  try{for(const f of q.files.filter(f=>!docBad(f))){const b=await readB64(f),id=q.ch+'~'+G.uid(),ts=G.nowISO(),name=docName(f.name);
      if(myCid()!==me0)return;await docSave(linkPath(co,id),{data:'data:application/octet-stream;base64,'+b,by:sidIn(me0,co)||me0,ts});if(myCid()!==me0)return;
      put('chat',id,{ch:q.ch,from:me0,text:words||'📎 '+name,file:{name,size:f.size,doc:id},ts:G.nowISO(),...(imp&&!n?{imp:true}:{}),...(n?{}:reAdd(q.ch,q.to?$q('#'+q.to):null))});if(!n)reDone(q.ch,q.to?$q('#'+q.to):null);q.files=q.files.filter(x=>x!==f);words='';if(ta)ta.value='';n++}
    if(ie)ie.checked=false;if($q('.cov.ask')===d&&docQ===q)covShut();docQ=null;sentNow(q.ch,q.to?$q('#'+q.to):null);G.toast(n>1?cT('{} documents sent',n):cT('Document sent'))
  }catch(e){console.warn(e);if(n)liveChat();q.busy=false;if(docQ===q&&d.isConnected&&d.classList.contains('ask'))docShow(ta?ta.value:'',e.say||(e.code==='42501'?'Documents can’t be sent from here yet.':'No connection. Please try again.'))}}
/* stories: 24 hours, only people of the own company; the owner sees the company chosen above the list */
function stories(){const k=cfNow(),mine=myCid(),out=[];for(const co of COS){if(k!=='both'&&k!==co)continue;const S=sidIn(mine,co);for(const s of LK[co].story){const pid=s.by===sidIn('vasanth',co)?'vasanth':s.by;if(Date.parse(s.ts)>Date.now()-864e5&&people().some(p=>p.id===pid))out.push({...s,co,pid,own:pid===mine,new:pid!==mine&&!(s.seen||[]).includes(S)})}}return out.sort((a,b)=>String(a.ts).localeCompare(String(b.ts)))}
const face=(pid,s)=>avatar('dm~'+myCid()+'~'+pid,s);
function stoRow(){if(cl.pick)return'';const A=stories(),by=[...new Set(A.map(s=>s.pid))],fresh=p=>A.some(s=>s.pid===p&&s.new);if(!by.length)return'';
  return by.sort((a,b)=>fresh(b)-fresh(a)).map(p=>`<button type="button" class="csto${fresh(p)?' new':''}" data-ca="stoopen" data-v="${esc(p)}" aria-label="${esc(cT(fresh(p)?'New story from {}':'Story from {}',pname(p)))}">${face(p)}<span>${esc(pname(p))}</span></button>`).join('')}
const sto={pid:'',i:0};
function stoOpen(pid){const A=stories().filter(s=>s.pid===pid);sto.pid=pid;sto.i=Math.max(0,A.findIndex(s=>s.new));stoShow()}
function stoStep(n){const by=[...document.querySelectorAll('.cstos .csto')].map(b=>b.dataset.v),A=stories().filter(s=>s.pid===sto.pid),i=sto.i+n;if(A[i]){sto.i=i;return stoShow()}if(n<0)return;
  const nx=by.slice(by.indexOf(sto.pid)+1).find(p=>stories().some(s=>s.pid===p&&s.new));if(nx)stoOpen(nx);else covShut()}
async function stoShow(){const A=stories().filter(s=>s.pid===sto.pid),s=A[sto.i=Math.min(sto.i,A.length-1)];if(!s)return covShut();const left=Math.max(1,Math.round((Date.parse(s.ts)+864e5-Date.now())/36e5)),seen=(s.seen||[]).map(p=>pname(p===sidIn('vasanth',s.co)?'vasanth':p));
  const d=cov('sto',cT('Story from {}',pname(s.pid)),`<div class="stob">${A.map((_,k)=>`<i class="${k<=sto.i?'on':''}"></i>`).join('')}</div>${covHead(pname(s.pid),esc(mday(s.ts))+', '+esc(mtime(s.ts)),face(s.pid))}<div class="stos">${s.img?`<p class="cnone" role="status">${esc(cT('Opening…'))}</p>`:''}${s.text?`<p class="${s.img?'cap':'say'}" data-typed>${esc(s.text)}</p>`:''}</div>
  <footer>${sto.i?cbtn('stoprev','back','Back'):''}<span>${esc(cT(left>1?'Gone by itself in {} hours':'Gone by itself in 1 hour',left))}${s.own?'<br>'+esc(seen.length?cT('Seen by {}',seen.join(', ')):cT('Not seen yet')):''}</span>${isOwn()?`<button type="button" class="btn sm" data-ca="storm" data-v="${esc(s.id)}" data-id="${s.co}">${esc(cT('Remove'))}</button>`:''}<button type="button" class="btn sm pri" data-ca="stonext">${esc(cT('Next'))}</button></footer>`);d.dataset.id=s.id;
  if(s.new){const S=sidIn(myCid(),s.co),r=LK[s.co].story.find(x=>x.id===s.id);if(S&&r){r.seen=[...(r.seen||[]),S];const{id,...o}=r;G.writeRaw('co/'+s.co+'/story/'+s.id,o);stoDraw()}}
  if(!s.img)return;let src='',err=0;try{src=okImg(((await readDoc(linkPath(s.co,s.id)))||{}).data)}catch(e){err=1}if(!d.isConnected||d.dataset.id!==s.id)return;const w=d.querySelector('.stos .cnone');if(!w)return;
  if(src){const im=document.createElement('img');im.src=src;im.alt=s.text||cT('Photo');w.replaceWith(im)}else w.textContent=cT(err?'No connection. Please try again.':isOwn()?'This picture is no longer here.':'This picture can’t be opened here. Open it in the staff link on your phone.')}
function stoDraw(){for(const p of['c','f']){const e=$q('#'+p+'sto');if(e){const h=stoRow();e.hidden=!h;if(e.innerHTML!==h)e.innerHTML=h}}}
/* suggestions of the Candid Cine Frame team: the same records as "Your voice" on the GLO DIGITAL side, only the owner reads them */
const SUGK={idea:'Suggestion',problem:'Problem at work',help:'Needs help',msg:'Message'},SUGM={5:'Very happy',4:'Good',3:'Okay',2:'A bit hard',1:'Very hard'};
const sugNew=()=>isOwn()?(C.voice||[]).filter(v=>!v.seen&&(v.kind!=='mood'||v.mood<=2||v.note||v.talk)).length:0;
const sugWho=v=>v.anon||!v.by?'No name':pname(v.by===sidIn('vasanth','ccf')?'vasanth':v.by);
function sugOpen(){if(!isOwn())return;const ta=$q('.cov.sug textarea'),keep=ta?[ta.dataset.id,ta.value]:null,ans=keep?keep[0]:sugAns,V=[...(C.voice||[])].sort((a,b)=>String(b.ts).localeCompare(String(a.ts))),M=V.filter(v=>v.kind!=='mood').sort((a,b)=>(a.st==='solved')-(b.st==='solved')),W=V.filter(v=>v.kind==='mood').slice(0,20);
  const b=(ca,t,v,x='')=>`<button type="button" class="btn sm ${x}" data-ca="${ca}" data-v="${esc(v.id)}">${t}</button>`,top=$q('.cov.sug .covs')?.scrollTop||0;
  cov('sug','Suggestions, Candid Cine Frame',covHead('Suggestions','Candid Cine Frame. Only you see this.')+`<div class="covs">${M.map(v=>`<section${v.seen?'':' class="new"'}><div class="cr"><b>${esc(SUGK[v.kind]||'Message')}</b><time>${esc(G.fmtDT(v.ts))}</time></div><small>${esc(sugWho(v))} · ${v.st==='solved'?'Solved':v.reply?'Answered':v.seen?'Seen':'New'}</small><p data-typed>${esc(v.text||'')}</p>${okImg(v.photo)?`<img class="cimg" src="${esc(v.photo)}" alt="Photo" data-ca="cimgview">`:''}${v.reply?`<p class="ans" data-typed><b>Your answer:</b> ${esc(v.reply)}</p>`:''}
    ${ans===v.id&&v.by&&!v.anon?`<textarea rows="3" data-id="${esc(v.id)}" aria-label="Your answer" placeholder="Your answer">${esc(keep?keep[1]:v.reply||'')}</textarea><div class="covf">${b('sugno','Cancel',v)}${b('sugsend','Send answer',v,'pri')}</div>`:`<div class="covf">${v.seen?'':b('sugseen','Seen',v)}${v.anon||!v.by?'':b('sugans',v.reply?'Change answer':'Answer',v)}${v.st==='solved'?b('sugre','Open again',v):b('sugdone','Solved',v)}</div>`}</section>`).join('')||'<p class="cnone">No suggestions yet.</p>'}
  ${W.length?`<h3>How the week feels</h3>${W.map(v=>`<section${v.seen||!(v.mood<=2||v.note||v.talk)?'':' class="new"'}><div class="cr"><b>${esc(sugWho(v))}</b><span class="ctag">${SUGM[v.mood]||''}</span><time>${esc(G.fmtD(v.ts))}</time></div>${v.note?`<p data-typed>${esc(v.note)}</p>`:''}${v.talk?'<small><b>Wants to talk with you</b></small>':''}${v.seen||!(v.mood<=2||v.note||v.talk)?'':`<div class="covf">${b('sugseen','Seen',v)}</div>`}</section>`).join('')}`:''}</div>`);
  const s=$q('.cov.sug .covs');s.scrollTop=top}
let sugAns='';
function sugPut(id,x){const v=(C.voice||[]).find(z=>z.id===id);if(!v||!isOwn())return;sugAns='';const ta=$q('.cov.sug textarea');if(ta)ta.remove();put('voice',id,{...v,...x});cxRefresh('c');cxRefresh('f');sugOpen()}
const sugRow=()=>{const n=cfNow()==='gd'?0:sugNew();return n?`<button type="button" class="cmiss csug" data-ca="sugopen">${cic('bulb',16)} ${n>1?n+' new suggestions from the CCF team':'1 new suggestion from the CCF team'}</button>`:''};
/* the rows: every chat I may see in the chosen company, with its last message; newest first, chats without messages last */
function chRows(){const id=myCid(),k=cfNow(),P=new Set(peopleFor(k).map(p=>p.id)),last=new Map(),C0=(C.reads||[]).find(x=>x.id===id)||{},clr=C0.clr||{};
  for(const x of C.chat){const y=last.get(x.ch);if(x.ch&&(!y||String(x.ts)>String(y.ts)))last.set(x.ch,x)}
  const all=new Set([...chFor(k),...[...last.keys()].filter(ch=>visible(ch)&&(ch.startsWith('dm~')?P.has(dmOther(ch)):ch.startsWith('job~')&&k!=='gd'&&liveJobCh(ch)))]);
  return[...all].map(ch=>{const x=last.get(ch);return{ch,ts:x?String(x.ts):'',x:x&&String(x.ts)>(clr[ch]||'')?x:null,n:forMe(ch)?unreadIn(ch):0}}).sort((a,b)=>b.ts.localeCompare(a.ts))}
function listRows(p){const cur=p==='f'?fui.ch:ui.ch,q=cl.q.trim().toLowerCase(),me0=myCid(),act=p==='f'?'fsel':'chsel',tag=coOf(me0)==='both'&&cfNow()==='both';
  const ppl=skip=>peopleFor(cfNow()).map(o=>dmCh(me0,o.id)).filter(ch=>!skip.has(ch)).map(ch=>({ch,ts:'',x:null,n:0})).sort((a,b)=>chName(a.ch).localeCompare(chName(b.ch)));
  let L=cl.pick?ppl(new Set()):chRows();
  if(!cl.pick&&cl.f==='unread')L=L.filter(r=>r.n||r.ch===cur);if(!cl.pick&&cl.f==='groups')L=L.filter(r=>!r.ch.startsWith('dm~'));
  if(q){if(!cl.pick&&cl.f==='all')L=[...L,...ppl(new Set(L.map(r=>r.ch)))];
    L=L.map(r=>{if(chName(r.ch).toLowerCase().includes(q))return r;if(cl.pick)return null;const clr=myClr(r.ch),m=C.chat.filter(x=>x.ch===r.ch&&String(x.ts)>clr&&String(x.text||'').toLowerCase().includes(q)).sort((a,b)=>String(b.ts).localeCompare(String(a.ts)))[0];return m?{...r,x:m,ts:String(m.ts)}:null}).filter(Boolean)}
  if(!L.length)return`<p class="cnone">${esc(cT(q?'Nothing found.':cl.f==='unread'?'No unread messages.':cl.f==='groups'?'No groups.':'No messages yet.'))}</p>`;
  return L.map(({ch,ts,x,n})=>{const dm=ch.startsWith('dm~'),co=chCo(ch),st=dm&&stText(statOf(dmOther(ch))),mine=x&&x.from===me0;
    return`<button type="button" class="chi${cur===ch?' on':''}${n?' new':''}" data-ca="${act}" data-v="${esc(ch)}"${cur===ch?' aria-current="true"':''}><i class="cdot"></i>${avatar(ch)}<span class="cm"><span class="cr cr1"><b>${esc(chName(ch))}</b>${st?`<span class="ctag">${esc(st)}</span>`:''}${tag&&co!=='both'&&!ch.startsWith('all~')?`<span class="ctag cco">${co==='gd'?'GLO':'CCF'}</span>`:''}${ts?`<time>${esc(G.dkey(ts)===today()?mtime(ts):mday(ts))}</time>`:''}</span>
    ${x?`<span class="cr cl2">${mine?ticks(x):''}${x.imp?`<span class="cimp" role="img" aria-label="${esc(cT('Important'))}">${cic('warn',14)}</span>`:''}<span class="cp" data-typed>${esc((mine||dm?'':pname(x.from)+': ')+msgWhat(x).slice(0,120))}</span>${n?`<span class="cbd" aria-label="${esc(cT('{} unread',n))}">${n}</span>`:''}</span>`:cl.pick||!dm?'':'<span class="cr cl2"></span>'}</span></button>`}).join('')}
function listPane(p){const f=p==='f',open=myCid()==='vasanth'?missedRows(31):[],no=open.filter(z=>!z.r).length,al='Notification' in window&&Notification.permission!=='granted'&&!window.EMBED;
  const menu=[al?`<button type="button" data-ca="notify">${esc(cT('Turn on alerts'))}</button>`:'',open.length?`<button type="button" data-ca="mclist">${esc(cT('Missed calls'))} (${open.length})</button>`:'',isOwn()&&cfNow()!=='gd'&&C.voice.length?'<button type="button" data-ca="sugopen">Suggestions, CCF team</button>':''].join('');
  return`<div class="clh${cT('Chats')==='Chats'?'':' ta'}">${cl.pick?cbtn('cpick','back','Back to chats'):''}<h1>${esc(cT(cl.pick?'New chat':'Chats'))}</h1>${narrow()&&!cl.pick?statSel(p+'st'):''}${cl.pick?'':cbtn('cpick','pen','New chat')+cmenu(menu)}${f?cbtn('fclose','x','Close chat'):''}</div>
  <div class="clt">${cl.pick||narrow()?'':statSel(p+'st')}${cfBar(f?'fcf':'ccf_cf')}<label class="cq">${cic('search',16)}<input id="${p}lq" type="search" autocomplete="off" placeholder="${esc(cT('Search a name or message'))}" aria-label="${esc(cT('Search a name or message'))}" value="${esc(cl.q)}"></label>
  ${cl.pick?'':`<div class="cfl" role="group">${[['all','All'],['unread','Unread'],['groups','Groups']].map(([v,l])=>`<button type="button" data-ca="cflt" data-v="${v}" aria-pressed="${cl.f===v}">${esc(cT(l))}</button>`).join('')}</div>`}
  ${no?`<button type="button" class="cmiss" data-ca="mclist">${cic('call',16)} ${esc(no>1?cT('{} missed calls without a reason',no):cT('1 missed call without a reason'))}</button>`:''}<span id="${p}sug">${sugRow()}</span></div><div class="cstos" id="${p}sto" role="group" aria-label="${esc(cT('Stories'))}"${stoRow()?'':' hidden'}>${stoRow()}</div><div class="clist" id="${p}list">${listRows(p)}</div>`}
const cmenu=h=>h?`<details class="cmenu"><summary class="cib" aria-label="${esc(cT('More'))}" title="${esc(cT('More'))}">${cic('dots')}</summary><div>${h}</div></details>`:'';
function chSub(ch){const id=myCid();if(ch.startsWith('dm~')){const o=dmOther(ch),k=statOf(o),co=esc(((people().find(p=>p.id===o)||{}).co||'').replace('Both',''));return k?`<b>${esc(stText(k))}</b>`:atWork(o)?`<span class="cpc">${esc(cT('At work'))}${co?' · '+co:''}</span>${co?`<span class="cph">${co}</span>`:''}`:co}
  const N=chTo(ch).filter(p=>p!==id).map(pname);return esc([...N.slice(0,6),...(N.length>6?['+'+(N.length-6)]:[]),...(chTo(ch).includes(id)?[cT('you')]:[])].join(', '))}
function convPane(p){const f=p==='f',ch=f?fui.ch:ui.ch;if(!ch)return`<p class="cnone">${esc(cT('Choose a chat'))}</p>`;
  const clr=myClr(ch),box=chatList(ch,1),old=clr&&C.chat.some(x=>x.ch===ch&&String(x.ts)<=clr);
  const menu=`<button type="button" data-ca="chclr" data-v="${esc(ch)}">${esc(cT('Clear chat (only for me)'))}</button>${old?`<button type="button" data-ca="chold" data-v="${esc(ch)}">${esc(cT(oldShow[ch]?'Hide old messages':'Show old messages'))}</button>`:''}`;
  return`<div class="cch">${`<span class="cbk">${cbtn(f?'fback':'cback','back','Back to chats')}</span>`}${avatar(ch)}<span class="cm"><b title="${esc(chName(ch))}">${esc(chName(ch))}</b><small id="${p}sub">${chSub(ch)}</small></span>${mcBtn(ch)}${cmenu(menu)}${f?cbtn('fclose','x','Close chat'):''}</div>
  <div class="chatbox cbx${ch.startsWith('dm~')?' dm':''}" id="${p}box" tabindex="0" aria-label="${esc(chName(ch))}">${box}</div>
  <div class="cin"><div class="crb" id="${p}re">${reBar(ch)}</div>${quickBar(p+'msg')}<div class="cinr">${f||narrow()?pickBtn(p+'img','clip','Send photos or documents','image/*,'+DOCS,'multiple'):pickBtn(p+'img','photo','Send photos','image/*','multiple')+pickBtn(p+'doc','file','Send a document',DOCS,'multiple')}<label class="cib cwarn" title="${esc(cT('Mark as important: it stays on their screen until they press Seen'))}"><input type="checkbox" id="${p}imp" aria-label="${esc(cT('Important'))}">${cic('warn')}<span>${esc(cT('Important'))}</span></label><textarea id="${p}msg" rows="1" placeholder="${esc(cT('Type a message'))}" aria-label="${esc(cT('Type a message'))}">${esc(draft[ch]||'')}</textarea>${vbtn(p+'msg',ch)}<button type="button" class="csnd" data-ca="${p}send" aria-label="${esc(cT('Send'))}" title="${esc(cT('Send'))}">${cic('send')}</button></div></div>`}
/* after a new message, a read mark or a status: change the rows and the messages only, so the search box, the menu and what is being typed stay */
function cxRefresh(p){const f=p==='f',ch=f?fui.ch:ui.ch,b=$q('#'+p+'box'),l=$q('#'+p+'list'),s=$q('#'+p+'sub');if(b){b.innerHTML=chatList(ch,1);cxScroll(b,ch)}if(s)s.innerHTML=chSub(ch);if(l){const y=l.scrollTop;l.innerHTML=listRows(p);l.scrollTop=y;stoDraw();const u=$q('#'+p+'sug');if(u)u.innerHTML=sugRow()}}
function cxRebuild(){fui.key=fui.view='';floatChat(true);if($q('.cx.main'))G.render()}
/* stay at the newest message, or where the person was reading */
function cxScroll(b,ch){const y=cl.at[ch];b.scrollTop=y==null?b.scrollHeight:y}
/* the buttons of a message low on the screen open below its edge: bring them into view */
const cxAt=b=>{if(b.clientHeight)cl.at[b.id==='fbox'?fui.ch:ui.ch]=b.scrollHeight-b.scrollTop-b.clientHeight<60?null:b.scrollTop};
const cactShow=()=>{for(const e of document.querySelectorAll('.cbx .cact')){const b=e.closest('.cbx'),d=e.parentElement.getBoundingClientRect().bottom+8-b.getBoundingClientRect().bottom;if(d>0){b.scrollTop+=Math.ceil(d);cxAt(b)}}};
const grow=t=>{t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,140)+'px'};
function cxFit(){const m=$q('.cx.main'),v=window.visualViewport,r=document.documentElement.style;if(m)m.style.setProperty('--t',Math.max(0,Math.round(m.getBoundingClientRect().top+scrollY))+'px');if(v&&(m||fui.open)){r.setProperty('--vh',Math.round(v.height)+'px');r.setProperty('--vo',Math.round(v.offsetTop)+'px')}}
function cxReady(root){if(!root)return;const p=root.id==='chatpanel'?'f':'c',ch=p==='f'?fui.ch:ui.ch,b=root.querySelector('.cbx'),l=root.querySelector('.clist'),t=root.querySelector('textarea');cxFit();if(b)cxScroll(b,ch);if(l)l.scrollTop=cl.scroll[p]||0;if(t&&t.value)grow(t)}
addEventListener('resize',()=>cxFit());if(window.visualViewport)for(const n of['resize','scroll'])visualViewport.addEventListener(n,()=>{cxFit();const b=narrow()&&$q('.cx.conv .cbx');if(b&&n==='resize')cxScroll(b,b.id==='fbox'?fui.ch:ui.ch)});
matchMedia(PHONE).addEventListener('change',()=>{if(G&&$q('.cx.main'))G.render()});
document.addEventListener('scroll',e=>{const b=e.target;if(!b||!b.classList)return;if(b.classList.contains('cbx'))cxAt(b);else if(b.classList.contains('clist'))cl.scroll[b.id[0]]=b.scrollTop},true);
document.addEventListener('load',e=>{const b=e.target.classList&&e.target.classList.contains('cimg')&&e.target.closest('.cbx');if(b)cxScroll(b,b.id==='fbox'?fui.ch:ui.ch)},true);
document.addEventListener('input',e=>{const t=e.target,p=(t.id||'')[0];if(t.id==='clq'||t.id==='flq'){cl.q=t.value;const l=$q('#'+p+'list');if(l){l.innerHTML=listRows(p);l.scrollTop=0}}if(t.id==='cmsg'||t.id==='fmsg'){draft[p==='f'?fui.ch:ui.ch]=t.value;grow(t)}});
document.addEventListener('click',e=>{for(const d of document.querySelectorAll('.cmenu[open]'))if(!d.contains(e.target))d.open=false});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const d=$q('.cmenu[open]');if(d){d.open=false;d.querySelector('summary').focus()}});
/* one player for all voice notes, outside #app, so a new message does not stop it. embed.js looks for an <audio> inside .vmsg */
const vp={id:''};
function vPlay(id){const x=C.chat.find(m=>m.id===id);if(!x||!x.aud)return;if(isPic(x.aud))return getBig(id).then(d=>{if(d&&d.aud&&!isPic(d.aud))vPlay(id)},()=>G.toast(cT('No connection. Please try again.')));let h=$q('#cvplay');if(!h){h=document.createElement('div');h.id='cvplay';h.className='vmsg';h.hidden=true;document.body.appendChild(h)}
  let a=h.querySelector('audio');if(vp.id===id&&a&&!a.paused){a.pause();return}
  if(!a||vp.id!==id){h.innerHTML='<audio preload="none"></audio>';a=h.firstChild;vp.id=id;a.setAttribute('src',x.aud);for(const n of['play','pause','ended','timeupdate','error'])a.addEventListener(n,()=>vShow(a,x))}a.play().catch(()=>{})}
function vShow(a,x){const on=!a.paused&&!a.ended&&!a.error,k=on?a.currentTime/(num(x.secs)||a.duration||1):0;for(const v of document.querySelectorAll('.cvn'))if(v.dataset.id===x.id){const b=v.querySelector('button');if(b.dataset.on!==String(on)){b.dataset.on=on;b.innerHTML=cic(on?'stop':'play',16)}v.querySelectorAll('i').forEach((i,n)=>i.classList.toggle('d',n/24<k))}}
/* old photos and voice notes are not in the loaded list (Store.PIC in app.js): each one is fetched when it comes on the screen */
const isPic=v=>!!v&&v===G.Store.PIC,getting={};
const getBig=id=>getting[id]||(getting[id]=G.Store.full(B+'chat/'+id).then(d=>{const x=C.chat.find(m=>m.id===id);if(d&&x){const odd=isPic(x.img)&&!d.img;x.img=d.img;x.aud=d.aud;if(odd)liveChat()}
  if(d&&d.img)for(const e of document.querySelectorAll('img.cwait'))if(e.dataset.full===id){e.classList.remove('cwait');e.src=d.img}return d}).finally(()=>{delete getting[id]}));
const bigIO=window.IntersectionObserver?new IntersectionObserver(L=>{for(const e of L)if(e.isIntersecting){bigIO.unobserve(e.target);getBig(e.target.dataset.full).catch(()=>setTimeout(()=>{if(e.target.isConnected)bigIO.observe(e.target)},5000))}},{rootMargin:'200px'}):null;
document.addEventListener('load',e=>{const t=e.target;if(t.classList&&t.classList.contains('cwait'))bigIO?bigIO.observe(t):getBig(t.dataset.full).catch(()=>{})},true);
const vNote=x=>{let h=7;const on=vp.id===x.id&&(a=>a&&!a.paused&&!a.ended)($q('#cvplay audio'));return`<div class="cvn" data-id="${esc(x.id)}"><button type="button" data-ca="vplay" data-v="${esc(x.id)}" data-on="${!!on}" aria-label="${esc(cT('Play voice note'))}">${cic(on?'stop':'play',16)}</button><span aria-hidden="true">${Array.from({length:24},(_,i)=>`<i style="height:${6+(h=(h*31+String(x.id).charCodeAt(i%String(x.id).length))%97)%17}px"></i>`).join('')}</span>${x.secs?msec(x.secs):''}</div>`};
function chatList(ch,cx){const A=C.chat.filter(x=>x.ch===ch).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)));if(here())markRead(ch);
  const clr=myClr(ch),nOld=clr?A.filter(x=>String(x.ts)<=clr).length:0,L=(oldShow[ch]||!clr?A:A.filter(x=>String(x.ts)>clr)).slice(-200),id=myCid(),dm=ch.startsWith('dm~');
  const old=nOld&&!oldShow[ch]?`<button type="button" class="cold" data-ca="chold" data-v="${esc(ch)}">${esc(cT('{} old messages hidden',nOld))} · ${esc(cT('Show old messages'))}</button>`:'';
  const bar=cx?old:`<div class="cbar">${old||(nOld?`<button type="button" class="cold" data-ca="chold" data-v="${esc(ch)}">${esc(cT('Hide old messages'))}</button>`:'<span></span>')}${L.length?`<button type="button" class="cold" data-ca="chclr" data-v="${esc(ch)}">${esc(cT('Clear chat (only for me)'))}</button>`:''}</div>`;
  const isRun=(a,x)=>!!a&&!!x&&G.dkey(a.ts)===G.dkey(x.ts)&&a.from===x.from&&Date.parse(x.ts)-Date.parse(a.ts)<3e5&&!a.imp&&!x.imp;
  const lastMine=L.reduce((a,x)=>x.from===id?x.id:a,'');let pv=null;
  return bar+(L.map((x,i)=>{const mine=x.from===id,day=!pv||G.dkey(pv.ts)!==G.dkey(x.ts),gap=pv?Date.parse(x.ts)-Date.parse(pv.ts):0,run=isRun(pv,x),end=!isRun(x,L[i+1]);pv=x;
    const S=mine?seenBy(x):null,open=cl.more===x.id,nm=a=>a.map(p=>esc(pname(p))).join(', ');
    const seen=S?(S.yes.length?cT('Seen by {}',nm(S.yes))+(S.no.length?' · '+cT('Not yet: {}',nm(S.no)):''):cT('Not seen yet')):'';
    const act=open?`<div class="cact"><span role="group" data-typed>${LIKES.map(e=>`<button type="button" data-ca="clike" data-v="${esc(x.id)}" data-e="${e}" aria-label="${esc(cT('Like with {}',e))}">${e}</button>`).join('')}</span>${cx?`<button type="button" data-ca="crep" data-v="${esc(x.id)}">${cic('reply',17)}${esc(cT('Reply'))}</button>`:''}<button type="button" data-ca="cfwd" data-v="${esc(x.id)}">${cic('fwd',17)}${esc(cT('Forward'))}</button></div>`:'';
    const det=open?act+`<div class="cdet"><span class="${cx&&end?'cph':''}">${esc(mtime(x.ts))}${seen?' · ':''}</span>${seen}${canDel(x)?` <button type="button" data-ca="chdel" data-v="${esc(x.id)}">${esc(cT('Delete'))}</button>`:''}</div>`:mine&&x.id===lastMine&&S.yes.length?`<div class="cdet">${seen}</div>`:'';
    return`${day?`<div class="cday"><b>${esc(mday(x.ts,1))}</b><span class="cph"> ${esc(mtime(x.ts))}</span></div>`:gap>36e5?`<div class="cday cph">${esc(mtime(x.ts))}</div>`:''}<div class="cmw${mine?' mine':''}${run?' run':''}">${cx&&!mine&&!run?`<span class="cma">${avatar('dm~'+id+'~'+x.from)}</span>`:''}${!mine&&!dm&&!run?`<b class="cwho cph">${esc(pname(x.from))}</b>`:''}<div class="msgb${mine?' mine':''}" data-ca="cmoreb" data-v="${esc(x.id)}">${!mine&&!dm&&!run?`<b class="cwho cpc">${esc(pname(x.from))}</b>`:''}${x.imp?`<span class="cimpt">${cic('warn',14)}${esc(cT('Important'))}</span>`:''}${x.fwd?`<span class="cfd">${cic('fwd',13)}${esc(cT('Forwarded'))}</span>`:''}${x.re&&x.re.id?`<button type="button" class="cqt" data-ca="crej" data-v="${esc(x.re.id)}">${quote(x.re)}</button>`:''}${x.img?`<img class="cimg${isPic(x.img)?' cwait':''}" src="${esc(x.img)}" alt="${esc(cT('Photo'))}" data-ca="cimgview" data-full="${esc(x.id)}">`:''}${x.aud?vNote(x):''}${isFile(x)?fileCard(x):''}<span class="ctx">${fileText(x)?`<span>${esc(fileText(x)).replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g,'<br>')}</span>`:''}<span class="cmt">${esc(mtime(x.ts))}${mine?ticks(x,S):''}</span></span><button type="button" class="cmo" data-ca="cmore" data-v="${esc(x.id)}" aria-expanded="${open}" aria-label="${esc(cT('More: reply, forward, like, seen by'))}" title="${esc(cT('More: reply, forward, like, seen by'))}">${cic('down',16)}</button></div>${likeRow(x)}${cx&&end?`<div class="cft">${esc(mtime(x.ts))}${mine?ticks(x,S):''}</div>`:''}${det}</div>`}).join('')||`<p class="cnone">${esc(cT(nOld?'No new messages.':'No messages yet.'))}</p>`)}
function shrinkImg(file,max,q){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};im.onerror=()=>no(new Error('Could not read the picture'));im.src=u})}
/* empty the box, forget the saved words, show the newest message */
function sentNow(ch,inp){if(inp){inp.value='';if(inp.tagName==='TEXTAREA')grow(inp)}delete draft[ch];delete cl.at[ch];markRead(ch);liveChat()}
document.addEventListener('change',async e=>{if(e.target&&e.target.id==='jfadd'){const jid=e.target.dataset.id,fs=[...e.target.files];e.target.value='';const j=C.jobs.find(x=>x.id===jid);if(!j||!fs.length)return;G.toast('Saving…');const add=[];for(const f of fs){const x=await saveFile(f);if(x)add.push({...x,ts:G.nowISO()})}if(add.length){const jj=C.jobs.find(x=>x.id===jid)||j;put('jobs',jid,{...jj,files:[...(jj.files||[]),...add]});G.toast(add.length+' added');setTimeout(()=>jobModal(jid),150)}}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='xhr'){saveSet({extraHour:num(e.target.value)});G.toast('Saved')}if(e.target&&e.target.id==='fimg'){const L=[...e.target.files];e.target.value='';sendFiles(fui.ch,L,$q('#fmsg'))}if(e.target&&e.target.id==='cimg'){const L=[...e.target.files];e.target.value='';sendFiles(ui.ch,L,$q('#cmsg'))}if(e.target&&e.target.id==='cdoc'){const L=[...e.target.files];e.target.value='';sendFiles(ui.ch,L,$q('#cmsg'))}if(e.target&&e.target.id==='jimg'&&ui.open){const L=[...e.target.files];e.target.value='';sendFiles('job~'+ui.open,L,$q('#jmsg'))}});
/* drag & drop a photo or documents onto any chat (main chat, floating panel, job chat) */
const dropCh=t=>{if(!t||!t.closest)return null;if(t.closest('#chatpanel'))return[fui.ch,$q('#fmsg')];if(t.closest('#jchat')||t.closest('#jmsg'))return['job~'+ui.open,$q('#jmsg')];if(t.closest('#cbox')||t.closest('#cmsg')||t.closest('.cx.main section'))return[ui.ch,$q('#cmsg')];return null};
document.addEventListener('dragover',e=>{if(dropCh(e.target)&&[...(e.dataTransfer&&e.dataTransfer.types||[])].includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
document.addEventListener('drop',e=>{const d=dropCh(e.target);if(!d)return;const L=[...(e.dataTransfer&&e.dataTransfer.files||[])];if(!L.length)return;e.preventDefault();sendFiles(d[0],L,d[1])});
document.addEventListener('paste',e=>{const t=e.target;if(!t||(t.id!=='cmsg'&&t.id!=='jmsg'&&t.id!=='fmsg'))return;const I=[...(e.clipboardData&&e.clipboardData.items||[])],ch=t.id==='cmsg'?ui.ch:t.id==='fmsg'?fui.ch:'job~'+ui.open;/* cells from Excel come as words and as a picture of them: the words are meant */
  const F=I.some(i=>i.kind==='string'&&i.type==='text/plain')?[]:I.filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean);if(F.length){e.preventDefault();sendFiles(ch,F,t)}});
/* quick replies: one tap sends 👍 ❤️ 🙏 ✓ OK Done… without typing */
const QUICK=['👍','❤️','🙏','✅','👌','OK','Done','Thank you','Noted'];
const quickBar=t=>`<div class="qbar" role="group" aria-label="${esc(cT('Quick replies'))}">${QUICK.map(q=>`<button type="button" class="qb" data-ca="qsend" data-t="${t}" data-v="${esc(q)}" title="Send ${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
function quickSend(t,text){const ch=t==='fmsg'?fui.ch:t==='jmsg'?'job~'+ui.open:ui.ch;if(!ch||!myCid())return;const inp={id:t};put('chat',ch+'~'+G.uid(),{ch,from:myCid(),text,ts:G.nowISO(),...reAdd(ch,inp)});reDone(ch,inp);delete cl.at[ch];markRead(ch);liveChat();if(t==='jmsg')setTimeout(()=>{const x=$q('#jchat');if(x){x.innerHTML=chatList(ch);x.scrollTop=x.scrollHeight}},150)}
/* voice messages: in every chat (Vasanth, 25 Dec 2026), 1 minute at most. The staff link can play them all, but records only for Vasanth */
const vrecIn=s=>rec?cic('send',18)+`<span>${esc(cT('Send'))} ${s||0}s</span>`:cic('mic');
const vbtn=(t,ch)=>ch?`<button type="button" class="cib vcan" data-ca="vcan" aria-label="${esc(cT('Don’t send the voice message'))}" title="${esc(cT('Don’t send the voice message'))}"${rec?'':' hidden'}>${cic('bin')}</button><button type="button" class="cib vrec${rec?' on':''}" data-ca="vrec" data-t="${t}" aria-label="${esc(cT('Record a voice note'))}" title="${esc(cT('Record a voice message (tap again to send)'))}">${vrecIn()}</button>`:'';
let rec=null;
async function voiceToggle(t){if(rec){rec.stop();return}
  const ch=t==='fmsg'?fui.ch:ui.ch;if(!ch||!myCid())return;const me0=myCid();
  if(!navigator.mediaDevices||!window.MediaRecorder)return G.toast(cT('This device cannot record voice'));
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return G.toast(cT('Please allow the microphone'))}
  const mt=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(m=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))||'';
  let mr;try{mr=new MediaRecorder(st,mt?{mimeType:mt,audioBitsPerSecond:24000}:{})}catch(e){mr=new MediaRecorder(st)}
  const parts=[],t0=Date.now();rec=mr;mr.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};
  const tick=setInterval(()=>{const sec=Math.round((Date.now()-t0)/1000);document.querySelectorAll('.vrec').forEach(b=>{b.innerHTML=vrecIn(sec);b.classList.add('on')});vcShow(true);if(sec>=60&&mr.state==='recording')mr.stop()},500);
  mr.onstop=async()=>{clearInterval(tick);st.getTracks().forEach(x=>x.stop());rec=null;document.querySelectorAll('.vrec').forEach(b=>{b.innerHTML=vrecIn();b.classList.remove('on')});vcShow(false);if(mr.drop||myCid()!==me0)return G.toast(cT('Voice message not sent'));
    const secs=Math.round((Date.now()-t0)/1000);if(secs<1||!parts.length)return G.toast(cT('Too short – hold on a little longer'));
    const blob=new Blob(parts,{type:mr.mimeType||mt||'audio/webm'});if(blob.size>750000)return G.toast(cT('Voice message too long'));
    const d=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(blob)});
    put('chat',ch+'~'+G.uid(),{ch,from:myCid(),text:'',aud:d,secs,ts:G.nowISO(),...reAdd(ch)});reDone(ch);delete cl.at[ch];markRead(ch);liveChat();G.toast(cT('Voice message sent'))};
  mr.start(1000);G.toast(cT('Recording… tap Send when finished'))}
const vcShow=on=>{for(const b of document.querySelectorAll('.vcan'))b.hidden=!on};
/* missed calls: owner records an unanswered call; staff must reply with the reason (kept as a record) */
const mcBtn=ch=>myCid()==='vasanth'&&ch&&ch.startsWith('dm~')?`<button type="button" class="cib ccall" data-ca="mcall" data-v="${esc(ch)}" aria-label="Missed call" title="I called and they did not answer – ask for the reason">${cic('call')}</button>`:'';
function missedCall(ch,b){const o=ch.split('~').slice(1).find(x=>x!=='vasanth');if(!o)return;if(b&&!b.dataset.c){const h=b.innerHTML;b.dataset.c=1;b.textContent='Tap again: '+pname(o)+' missed your call';setTimeout(()=>{if(b.isConnected){delete b.dataset.c;b.innerHTML=h}},5000);return}
  const t=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  put('chat',ch+'~mc'+G.uid(),{ch,from:'vasanth',mc:true,imp:true,ts:G.nowISO(),text:`📞 Missed call: I called you at ${t} and you did not answer. Please reply here with the reason.\n📞 நான் ${t}-க்கு அழைத்தேன், நீங்கள் பதில் அளிக்கவில்லை. காரணத்தை இங்கே எழுதுங்கள்.`});
  delete cl.at[ch];markRead(ch);cxRebuild();G.toast('Missed call recorded – '+pname(o)+' must reply with the reason')}
function missedRows(days){const since=new Date(Date.now()-(days||31)*864e5).toISOString();return C.chat.filter(x=>x.mc&&x.ts>=since).sort((a,b)=>String(b.ts).localeCompare(String(a.ts))).map(x=>{const o=x.ch.split('~').slice(1).find(y=>y!=='vasanth');const r=C.chat.filter(y=>y.ch===x.ch&&y.from===o&&y.ts>x.ts).sort((a,b)=>String(a.ts).localeCompare(String(b.ts)))[0];return{x,o,r}})}
function missedModal(){if(myCid()!=='vasanth')return;const R=missedRows(31),open=R.filter(z=>!z.r).length;
  G.modal(`<h2>Missed calls</h2><p class="sm mut">Last 31 days · ${R.length} call${R.length===1?'':'s'}${open?` · <b style="color:var(--red)">${open} without a reason</b>`:''}. Tap a name to open the chat.</p><table class="stack"><thead><tr><th>Who</th><th>Called</th><th>Their reason</th></tr></thead><tbody>${R.map(z=>`<tr><td><button class="lnk" data-ca="mcopen" data-v="${esc(z.x.ch)}">${esc(pname(z.o))}</button></td><td class="nw">${G.fmtDT(z.x.ts)}</td><td>${z.r?esc(z.r.text||(z.r.aud?'Voice note':'Photo'))+` <span class="sm mut">(${G.fmtDT(z.r.ts)})</span>`:'<b style="color:var(--red)">No reason yet</b>'}</td></tr>`).join('')}</tbody></table><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
function sendChat(ch,inp){if(!inp||!inp.value.trim())return;const ie=$q('#'+inp.id.replace(/msg$/,'imp')),imp=!!(ie&&ie.checked);const id=ch+'~'+G.uid();put('chat',id,{ch,from:myCid(),text:inp.value.trim().slice(0,2000),ts:G.nowISO(),...(imp?{imp:true}:{}),...reAdd(ch,inp)});if(ie)ie.checked=false;reDone(ch,inp);sentNow(ch,inp)}
/* floating chat: bubble + side panel that stays open while you use the app */
const fui={open:false,ch:'',key:'',cf:''};
function jobUnread(){const chs=new Set(C.chat.map(x=>x.ch).filter(c=>c.startsWith('job~')&&forMe(c)));let n=0;for(const c of chs)n+=unreadIn(c);return n}
/* finished / cancelled jobs drop out of the chat list unless there is an unread message (still open from the job itself) */
const liveJobCh=ch=>{const j=C.jobs.find(x=>'job~'+x.id===ch);if(!j||!['done','cancelled'].includes(j.status))return true;return unreadIn(ch)>0};
/* open one chat where the person is: in the Chat tab when it is showing, else in the side panel */
function showChat(ch){const e=$q('#chatpop');if(e)e.remove();cl.pick=false;delete cl.at[ch];if($q('.cx.main')){ui.ch=ch;G.render()}else{fui.open=true;fui.ch=ch;floatChat(true)}}
function floatChat(force){let fab=$q('#chatfab'),pn=$q('#chatpanel');const show=!!(G&&me()&&C.chat)&&!$q('.cx.main');
  document.body.classList.toggle('fpopen',show&&fui.open);
  if(!show){if(fab)fab.remove();if(pn)pn.remove();fui.view='';return}
  const n=unread()+jobUnread();if(!fab){fab=document.createElement('button');fab.id='chatfab';fab.dataset.ca='fchat';fab.title='Team chat';document.body.appendChild(fab)}
  const fh='💬'+(n?`<span class="badge">${n}</span>`:'');if(fab.innerHTML!==fh)fab.innerHTML=fh;fab.style.display=fui.open?'none':'';
  if(!fui.open){if(pn)pn.remove();fui.key=fui.view='';return}
  if(!pn){pn=document.createElement('aside');pn.id='chatpanel';pn.setAttribute('aria-label','Team chat');document.body.appendChild(pn);fui.view=''}
  if(fui.ch&&!visible(fui.ch))fui.ch='';
  const last=C.chat.reduce((a,x)=>x.ts>a?x.ts:a,''),key=C.chat.length+'|'+last+'|'+JSON.stringify((C.reads||[]).map(r=>[r.ch||'',r.st?r.st.k+r.st.ts:'']))+'|'+Math.floor(Date.now()/60000);
  const view=[myCid(),cfNow(),fui.ch,cl.pick,cl.f,cT('Chats')].join('|');
  if(view!==fui.view){fui.view=view;fui.key=key;pn.className='cx one'+(fui.ch?' conv':'');pn.innerHTML=fui.ch?convPane('f'):listPane('f');cxReady(pn);return}
  if(!force&&key===fui.key)return;fui.key=key;cxRefresh('f')}
setInterval(()=>{try{floatChat();const id=G&&me()?myCid():'';if(id!==fui.me){fui.me=id;if(id)popCheck()}cxFit()}catch(e){}},2500);
function liveChat(){setTimeout(()=>{try{floatChat()}catch(e){}},0);if($q('.cx.main'))cxRefresh('c');const jb=$q('#jchat');if(jb&&ui.open){jb.innerHTML=chatList('job~'+ui.open);jb.scrollTop=jb.scrollHeight}}
function vChat(){const T=chFor(cfNow());if(ui.ch&&!visible(ui.ch))ui.ch='';if(!ui.ch&&!narrow())ui.ch=T[0]||'';
  const conv=convPane('c');setTimeout(()=>cxReady($q('.cx.main')),0);
  return`<div class="cx main${ui.ch?' conv':''}"><aside aria-label="${esc(cT('Chats'))}">${listPane('c')}</aside><section>${conv}</section></div>`}
/* ---------- v3: presence & team ---------- */
function presence(kind){const m=me();if(!m||m.co!=='ccf')return;const id=m.id+'~'+today(),p=C.presence.find(x=>x.id===id)||{sid:m.id,date:today()};const n={...p,last:G.nowISO()};if(kind==='in'&&!p.in){n.in=G.nowISO();n.ev=[...(p.ev||[]),{t:'in',ts:n.in,auto:true}]}if(kind==='out'){n.out=G.nowISO();n.ev=[...(p.ev||[]),{t:'out',ts:n.out}]}put('presence',id,n)}
/* clock: lunch / short break / back / going home — PIN each time */
const CK={in:'Clock in',lunch:'Lunch out',back:'Back from lunch',brk:'Short break',brkback:'Back from break',out:'Clock out'};
const CKST={in:'Working',back:'Working',brkback:'Working',lunch:'On lunch',brk:'On a short break',out:'Gone home'};
function clockState(sid,d){const p=C.presence.find(x=>x.id===sid+'~'+(d||today()))||{};const ev=(p.ev&&p.ev.length?p.ev:[...(p.in?[{t:'in',ts:p.in}]:[]),...(p.out?[{t:'out',ts:p.out}]:[])]).slice().sort((a,b)=>String(a.ts).localeCompare(String(b.ts)));return{p,ev,last:ev.length?ev[ev.length-1].t:null}}
function clockNext(last){return({null:['in'],in:['lunch','brk','out'],back:['lunch','brk','out'],brkback:['lunch','brk','out'],lunch:['back'],brk:['brkback'],out:[]})[last]||[]}
const hm=ts=>{const d=new Date(ts);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function lateMins(sid,d){const st=clockState(sid,d);const first=st.ev.find(e=>e.t==='in');if(!first)return 0;const g=(set().graceTime||'09:10').split(':').map(Number);const t=new Date(first.ts);const lim=new Date(t);lim.setHours(g[0],g[1]||0,0,0);return Math.max(0,Math.round((t-lim)/60000))}
function breakMins(sid,d){const ev=clockState(sid,d).ev;let L=0,B=0,a=null;for(const e of ev){if(e.t==='lunch'||e.t==='brk')a=e;else if(a&&((a.t==='lunch'&&e.t==='back')||(a.t==='brk'&&e.t==='brkback'))){const m=(new Date(e.ts)-new Date(a.ts))/60000;if(a.t==='lunch')L+=m;else B+=m;a=null}}return{L:Math.round(L),B:Math.round(B)}}
function clockCard(){const m=me();if(!m||m.co!=='ccf')return'';const st=clockState(m.id),nx=clockNext(st.last);
  return`<div class="card ckcard"><div class="row"><b>🕘 ${esc(CKST[st.last]||'Not clocked in')}</b><span class="sm mut">${st.ev.map(e=>esc(CK[e.t]||e.t)+' '+hm(e.ts)).join(' · ')}</span><span class="sp"></span>${nx.map(k=>`<button class="btn sm${k==='in'||k==='back'||k==='brkback'?' pri':''}" data-ca="clock" data-v="${k}">${esc(CK[k])}</button>`).join('')}</div></div>`}
function clockModal(k){const m=me();if(!m)return;
  G.modal(`<h2>${esc(CK[k])} · ${esc(m.name)}</h2><label>Your PIN<input id="ckpin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label>${k==='out'?`<label>What did you work on today? (optional)<textarea id="ckn"></textarea></label>`:''}<div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="ckgo">OK</button></div>`);
  const go=async()=>{const i=$q('#ckpin'),b=$q('#ckgo');if(b.disabled||!i.value)return;b.disabled=true;const r=await G.pinCheck('ccf',m.id,i.value,false);b.disabled=false;if(!i.isConnected)return;
    if(!r.ok){G.toast(G.pinErr(r.error));i.value='';return}
    const id=m.id+'~'+today(),st=clockState(m.id),now=G.nowISO();const n={...st.p,sid:m.id,date:today(),last:now,ev:[...st.ev,{t:k,ts:now}]};if(k==='in'&&!n.in)n.in=now;if(k==='out'){n.out=now;const t=$q('#ckn');if(t&&t.value.trim())n.note=t.value.trim()}
    put('presence',id,n);G.closeModal();G.toast(CK[k]+' · '+hm(now));G.render()};
  $q('#ckgo').onclick=go;$q('#ckpin').onkeydown=e=>{if(e.key==='Enter')go()};setTimeout(()=>$q('#ckpin')?.focus(),50)}
function endDayModal(){const m=me(),id=m.id+'~'+today(),p=C.presence.find(x=>x.id===id)||{};const done=ticksBy(m.id,today());
  G.modal(`<h2>End my day</h2><p class="sm">Today you ticked: ${done.map(x=>esc(STEPS[x.k].l)+' – '+esc(jobLabel(x.j))).join('; ')||'nothing in the app'}.</p><label>What did you work on today?<textarea id="edn">${esc(p.note||'')}</textarea></label><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="edgo">Save &amp; finish</button></div>`);
  $q('#edgo').onclick=()=>{const now=G.nowISO(),st=clockState(m.id);put('presence',id,{...p,sid:m.id,date:today(),in:p.in||now,out:now,last:now,ev:st.last==='out'?st.ev:[...st.ev,{t:'out',ts:now}],note:$q('#edn').value.trim()});G.closeModal();G.toast('Day saved. Thank you!');G.render()}}
function ticksBy(sid,d){const R=[];for(const j of C.jobs)for(const[k,st]of Object.entries(j.steps||{}))if(st&&st.by===sid&&!st.imported&&G.dkey(st.ts)===d)R.push({j,k,st});return R}
function vTeamC(){const d=ui.pdate||today(),mo=d.slice(0,7),P=team().filter(t=>t.role!=='owner'&&t.role!=='freelancer');
  const rows=P.map(p=>{const pr=C.presence.find(x=>x.id===p.id+'~'+d)||{},tk=ticksBy(p.id,d),E=earnings(p.id).filter(e=>String(e.date).startsWith(mo));const st=clockState(p.id,d),bm=breakMins(p.id,d);return{p,pr,tk,earn:G.sum(E,e=>e.amt),st,late:lateMins(p.id,d),bm}});
  const txt=`*Candid Cine Frame — team ${G.fmtDY(d)}*\n`+rows.map(r=>`${r.p.name}: ${r.pr.in?'in '+G.fmtDT(r.pr.in).split(', ').pop()+(r.late?' (late '+r.late+' min)':''):'not signed in'}${r.bm.L||r.bm.B?' · lunch '+r.bm.L+'m, breaks '+r.bm.B+'m':''}${r.pr.out?' · out '+G.fmtDT(r.pr.out).split(', ').pop():''} · ${r.tk.length} step${r.tk.length===1?'':'s'}${r.tk.length?' ('+r.tk.map(x=>STEPS[x.k].l+' '+(x.j.no||'')).join(', ')+')':''}${r.pr.note?'\nNote: '+r.pr.note:''}`).join('\n');
  const html=`<table class="stack"><thead><tr><th>Person</th><th>Signed in</th><th>Lunch / breaks</th><th>Last seen</th><th>Finished</th><th>Work ticked today</th><th class="r">Commission ${G.monL(mo)}</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.p.name)}</b><div class="sm mut">${onLeaveC(r.p.id,d)?`<b style="color:var(--amb)">${LVK[onLeaveC(r.p.id,d).kind][1]}</b>`:esc(CKST[r.st.last]||'Not in')}</div></td><td>${r.pr.in?G.fmtDT(r.pr.in):'—'}${r.late?`<div class="sm" style="color:var(--amb)"><b>late ${r.late} min</b></div>`:''}</td><td class="sm">${r.st.ev.filter(e=>e.t!=='in'&&e.t!=='out').map(e=>esc(CK[e.t])+' '+hm(e.ts)).join('<br>')||'—'}${r.bm.L||r.bm.B?`<div class="mut">lunch ${r.bm.L} min · breaks ${r.bm.B} min</div>`:''}</td><td>${r.pr.last?G.fmtDT(r.pr.last):'—'}</td><td>${r.pr.out?G.fmtDT(r.pr.out):'—'}</td><td class="sm">${r.tk.map(x=>esc(STEPS[x.k].l)+' · '+esc(jobLabel(x.j))+(x.st.sheets?' ('+x.st.sheets+' sheets)':'')).join('<br>')||'—'}${r.pr.note?`<div style="margin-top:4px"><b>Note:</b> ${esc(r.pr.note)}</div>`:''}</td><td class="r">${rs(r.earn)}</td></tr>`).join('')}</tbody></table>`;
  ui._team={html:`<h2>Team — ${G.fmtDY(d)}</h2>`+html,txt,title:'CCF team '+d};
  return`<div class="row" style="margin-bottom:12px"><h1 style="margin:0">Team</h1><input type="date" id="tdate" value="${d}" style="max-width:200px" aria-label="Date"><span class="sp"></span>${isOwn()&&C.voice.length?`<button class="btn" data-ca="sugopen">Suggestions${sugNew()?' ('+sugNew()+' new)':''}</button>`:''}<button class="btn" data-ca="teamprint">Print / PDF</button><button class="btn ok" data-ca="teamwa">Share summary</button></div>${html}<p class="sm mut">Clock times need each person's PIN. Late is counted after ${esc(set().graceTime||'09:10')}. Signed in / last seen come from the app. Commission is this month's earnings so far (see Commissions for paid and balance).</p>${leaveCard(d,mo,P)}`}
/* ---------- leave for CCF staff (owner / Anusha) ---------- */
const LVK={sick:['🤒 Sick','Sick leave',1],leave:['🏖️ Leave','Leave (approved)',1],absent:['❌ Absent','Absent, not approved',1],half:['½ Half day','Half day',.5]};
const leaves=()=>C.leave||[];
const onLeaveC=(pid,d)=>leaves().find(x=>x.who===pid&&x.date===d);
function leaveCard(d,mo,P){if(!mgr())return'';const L=leaves().filter(x=>String(x.date).startsWith(mo)).sort((a,b)=>a.date.localeCompare(b.date));const perDay=Math.round(num(set().ccfBasic||30000)/25);
  return`<div class="card" style="margin-top:16px"><h3 style="margin-top:0">🗓️ Leave · ${G.monL(mo)}</h3>
  <div class="row" style="flex-wrap:wrap;gap:6px"><select id="lvwho" aria-label="Person" style="max-width:220px">${P.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select><input type="date" id="lvdate" value="${d}" style="max-width:170px" aria-label="Date"><input id="lvnote" placeholder="Note (optional)" style="max-width:220px">${Object.entries(LVK).map(([k,x])=>`<button class="btn sm" data-ca="lvadd" data-v="${k}">${x[0]}</button>`).join('')}</div>
  <table class="stack" style="margin-top:10px"><thead><tr><th>Person</th><th class="r">Sick</th><th class="r">Leave</th><th class="r">Absent</th><th class="r">Half days</th><th class="r">Days cut</th><th class="r">≈ Basic cut</th></tr></thead><tbody>${P.map(p=>{const M=L.filter(x=>x.who===p.id),c=k=>M.filter(x=>x.kind===k).length,days=G.sum(M,x=>LVK[x.kind][2]);return`<tr><td>${esc(p.name)}</td><td class="r">${c('sick')||''}</td><td class="r">${c('leave')||''}</td><td class="r">${c('absent')?`<b style="color:var(--red)">${c('absent')}</b>`:''}</td><td class="r">${c('half')||''}</td><td class="r"><b>${days||''}</b></td><td class="r">${days?rs(days*perDay):''}</td></tr>`}).join('')}</tbody></table>
  ${L.length?`<div class="sm" style="margin-top:8px">${L.map(x=>`<div class="row" style="padding:4px 0;border-top:1px solid var(--line)"><span>${G.fmtDY(x.date)} · <b>${esc(pname(x.who))}</b> · ${LVK[x.kind][1]}${x.note?' · '+esc(x.note):''}</span><span class="sp"></span><button class="lnk sm" data-ca="lvdel" data-id="${esc(x.id)}">Remove</button></div>`).join('')}</div>`:''}
  <p class="sm mut">Normal days off (weekends, Poya) are not leave, so don't add them. Basic cut is a guide at ${rs(perDay)} a day (30,000 ÷ 25); Anusha confirms it on the salary.</p></div>`}
/* ---------- v3: imports ---------- */
function hasNew(d){
  if((d.jobs||[]).some(x=>!C.jobs.some(j=>j.id===x.id||num(j.no)&&num(j.no)===num(x.no))))return true;
  if((d.aus||[]).some(x=>!C.aus.some(a=>a.ref===x.ref)))return true;
  if((d.drives||[]).some(x=>!C.drives.some(y=>y.id===x.id)))return true;
  if((d.copies||[]).some(x=>{const j=C.jobs.find(y=>y.id===x.job);return j&&!(j.drives||[]).some(c=>c.drive===x.drive)}))return true;
  if((d.pays||[]).some(x=>{const m=C.money.find(y=>y.id===x.job);return!m||!(m.pays||[]).some(p=>num(p.amt)===num(x.pay.amt)&&G.dkey(p.ts)===G.dkey(x.pay.ts))}))return true;
  if((d.patches||[]).some(x=>{const m=C.money.find(y=>y.id===x.job);return m&&(m.pays||[]).some(p=>num(p.amt)===num(x.amt)&&!p.into)}))return true;
  return false;
}
function pendingImports(){if(!mgr()||!C.jobs.length)return[];const done=(C.settings&&C.settings.imports)||[];return C.imports.filter(d=>!done.includes(d.file)&&hasNew(d))}
function runImport(d){if(!d)return;let n=0;
  for(const x of d.jobs||[]){if(C.jobs.some(j=>j.id===x.id||num(j.no)&&num(j.no)===num(x.no)))continue;put('jobs',x.id,x);n++;const m=(d.money||[]).find(y=>y.id===x.id);if(m&&!money(x))put('money',x.id,m)}
  for(const x of d.drives||[]){if(C.drives.some(y=>y.id===x.id))continue;put('drives',x.id,x);n++}
  for(const x of d.copies||[]){const j=C.jobs.find(y=>y.id===x.job);if(!j||(j.drives||[]).some(c=>c.drive===x.drive))continue;const dr=[...(j.drives||[]),{drive:x.drive,folder:x.folder,kind:x.kind||null,ts:G.nowISO()}];const st={...(j.steps||{})};const by=me().id;if(x.kind==='selection'){}else if(!st.backup)st.backup={ts:G.nowISO(),by,drive:x.drive,imported:true};else if(!st.backup2&&new Set(dr.filter(c=>c.kind!=='selection').map(c=>c.drive)).size>=2)st.backup2={ts:G.nowISO(),by,drive:x.drive,imported:true};put('jobs',j.id,{...j,drives:dr,steps:st});n++}
  for(const x of d.aus||[]){if(C.aus.some(a=>a.ref===x.ref))continue;put('aus',x.id,x);n++}
  for(const x of d.pays||[]){const m=C.money.find(y=>y.id===x.job)||{total:0,pays:[],extras:[]};if((m.pays||[]).some(p=>num(p.amt)===num(x.pay.amt)&&G.dkey(p.ts)===G.dkey(x.pay.ts)))continue;put('money',x.job,{...m,pays:[...(m.pays||[]),{...x.pay,rno:nextRno()}]});n++}
  for(const x of d.patches||[]){const m=C.money.find(y=>y.id===x.job);if(!m)continue;let hit=false;const pays=(m.pays||[]).map(p=>{if(!hit&&num(p.amt)===num(x.amt)&&!p.into){hit=true;return{...p,...x.set}}return p});if(hit){put('money',m.id,{...m,pays});n++}}
  const s=set(),P=[...s.packages];for(const p of d.packages||[])if(!P.some(q=>q.id===p.id))P.push(p);
  saveSet({packages:P,jobFloor:Math.max(num(s.jobFloor),num(d.jobFloor||0)),imports:[...((C.settings&&C.settings.imports)||[]),d.file]});G.toast(n+' items imported');
}

/* ---------- prints & frames ordered from GLO DIGITAL (billed to GLO STUDIO, settled monthly) ---------- */
const GDST={new:'Waiting',progress:'Being made',ready:'Ready at studio',delivered:'Collected',cancelled:'Cancelled'};
function gdBlock(j){const A=window.GLOAPP;if(!A||!A.ccfOrders)return'';const L=A.ccfOrders(j.id).sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));
  return`<h3>Prints &amp; frames from GLO Digital <button class="btn sm pri" data-ca="gdord" data-id="${esc(j.id)}">🖨 Order from GLO Digital</button></h3>${L.length?`<div class="card">${L.map(o=>`<div class="row sm" style="border-bottom:1px solid var(--line);padding:4px 0"><b>${esc(o.no)}</b><span>${esc(o.lines.map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', '))}</span><span class="sp"></span><span class="mut">${o.ccf&&o.ccf.dueSet?'ready by '+G.fmtDT(o.due):'date not set yet'}</span><span class="chip ${o.status==='ready'?'c-grn':o.status==='delivered'?'c-gry':'c-amb'}">${esc(GDST[o.status]||o.status)}</span>${mgr()?`<span class="mut">${rs(o.total)}</span>`:''}</div>`).join('')}</div>`:'<p class="sm mut">Nothing ordered yet.</p>'}`}
function gdOrderModal(j){const A=window.GLOAPP,IT=A.gdItems().filter(i=>['print','frame','service','photo'].includes(i.kind)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const opts=IT.map(i=>`<option value="${esc(i.id)}">${esc(i.name)}</option>`).join('');const row=()=>`<div class="row gdl" style="flex-wrap:nowrap"><select class="gdi" style="flex:1" aria-label="Item"><option value="">— choose —</option>${opts}</select><input class="gdq" inputmode="numeric" value="1" style="width:64px" aria-label="Quantity"></div>`;
  const d=new Date(Date.now()+2*864e5);const dd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  G.modal(`<h2>🖨 Order from GLO Digital · ${esc(jobLabel(j))}</h2><p class="sm mut">Goes straight to the GLO Digital studio's orders. Billed to GLO STUDIO, settled every month.</p><div id="gdl">${row()}</div><button class="btn sm" id="gdadd">+ Another item</button>
  <label>Which photos? (photo numbers or Drive link)<textarea id="gdd" placeholder="e.g. Family photo IMG_2045 – 12×18 · Girl IMG_2101 – 10×15 · https://drive…"></textarea></label><p class="sm mut">The GLO Digital counter will set the ready date and you will see it here.</p>
  <div class="row end"><button class="btn" data-ca="mclose">Cancel</button><button class="btn pri" id="gdgo">Send order</button></div>`);
  $q('#gdadd').onclick=()=>$q('#gdl').insertAdjacentHTML('beforeend',row());
  $q('#gdgo').onclick=()=>{const lines=[...document.querySelectorAll('.gdl')].map(r=>({iid:r.querySelector('.gdi').value,qty:r.querySelector('.gdq').value})).filter(l=>l.iid);const det=$q('#gdd').value.trim();
    if(!lines.length)return G.toast('Choose at least one item');if(!det)return G.toast('Write which photos (numbers or Drive link)');
    const o=A.ccfOrder({job:j.id,label:jobLabel(j),lines,details:det,by:myCid()});if(!o)return G.toast('Could not create the order');
    put('chat','job~'+j.id+'~'+G.uid(),{ch:'job~'+j.id,from:myCid(),text:'🖨 Ordered from GLO Digital: '+o.no+' – '+o.lines.map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', ')+'\n'+det,ts:G.nowISO()});
    G.closeModal();G.toast('Sent to GLO Digital · '+o.no);G.render()}}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ca]');if(!b||!G)return;const a=b.dataset.ca,id=b.dataset.id,v=b.dataset.v;
  const A={
    gdord:()=>{const j=C.jobs.find(x=>x.id===id);if(j)gdOrderModal(j)},mclose:()=>G.closeModal(),
    tab:()=>{ui.tab=v;G.render()},
    jf:()=>{ui.tab='jobs';ui.jf=v;ui.q='';G.render()},
    job:()=>jobModal(id),ptasks:()=>personModal(v),pchat:()=>{G.closeModal();showChat(v)},focusall:()=>focusModal(),balall:()=>balAllModal(),balrow:()=>balModal(id),balpay:()=>{G.closeModal();payModal(id)},stepedit:()=>stepEdit(id,b.dataset.k),
    step:()=>stepModal(id,b.dataset.k),
    qdel:()=>{const q=C.quotes.find(x=>x.id===id);if(!q)return;if(!b.dataset.c){b.dataset.c=1;b.textContent=q.status==='booked'?'Delete? (job '+(q.jobNo||'')+' stays)':'Tap again to delete';return}put('quotes',id,null);G.toast('Quotation '+q.no+' deleted')},
    chkall:()=>{const j=C.jobs.find(x=>x.id===id);if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to confirm all';return}const st={};for(const[k,v]of Object.entries(j.steps||{})){const o={...v};if(o.chk){delete o.chk;o.cby=me().id;o.cts=G.nowISO()}st[k]=o}put('jobs',id,{...j,steps:st});const mm=money(j);if(mm&&(mm.pays||[]).some(p=>p.chk))put('money',id,{...mm,pays:mm.pays.map(p=>{if(!p.chk)return p;const q={...p};delete q.chk;q.cby=me().id;q.cts=G.nowISO();return q})});G.toast('All confirmed');setTimeout(()=>jobModal(id),100)},
    chkok:()=>{const j=C.jobs.find(x=>x.id===id);const k=b.dataset.k;const st={...j.steps};if(!st[k])return;const o={...st[k]};delete o.chk;o.cby=me().id;o.cts=G.nowISO();st[k]=o;put('jobs',id,{...j,steps:st});G.toast('Confirmed');setTimeout(()=>jobModal(id),100)},
    undo:()=>{const j=C.jobs.find(x=>x.id===id);if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}const st={...j.steps};delete st[b.dataset.k];put('jobs',id,{...j,steps:st,status:'active'});setTimeout(()=>jobModal(id),100)},
    newjob:()=>{if(v)return jobForm(null,v);G.modal(`<h2>New job</h2><div class="row"><button class="btn pri big" data-ca="newjob" data-v="event">Event (wedding, ceremony, birthday…)</button><button class="btn big" data-ca="newjob" data-v="out">Album only (outside photos)</button></div>`)},editjob:()=>jobForm(id),
    invedit:()=>invEdit(id),chkperm:()=>{const L=new Set(set().stepCheckers||['prakash','harishanth']);if(b.checked)L.add(b.dataset.v);else L.delete(b.dataset.v);saveSet({stepCheckers:[...L]});G.toast(b.checked?'Allowed':'Removed')},invperm:()=>{const L=new Set(set().invEditors||[]);if(b.checked)L.add(b.dataset.v);else L.delete(b.dataset.v);saveSet({invEditors:[...L]});G.toast(b.checked?'Allowed':'Removed')},
    jdel:()=>{const j=C.jobs.find(x=>x.id===id);if(!j)return;const pd=moneyPaid(money(j));if(!b.dataset.c){b.dataset.c=1;b.textContent=pd?'Delete '+(j.no||'')+' and its payments ('+rs(pd)+')? Tap again':'Tap again to delete '+(j.no||'');return}put('jobs',id,null);if(money(j))put('money',id,null);G.closeModal();G.toast('Job '+(j.no||'')+' deleted');G.render()},
    jstatus:()=>{const j=C.jobs.find(x=>x.id===id);if(v==='cancelled'&&!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to cancel';return}put('jobs',id,{...j,status:v});G.closeModal()},
    evdone:()=>{const j=C.jobs.find(x=>x.id===id);if(!j)return;const E=(j.events||[]).map((e,k)=>k===+v?{...e,done:!e.done}:e);put('jobs',id,{...j,events:E});setTimeout(()=>jobModal(id),120)},
    cmake:()=>coupleMake(id,b),cseen:()=>coupleSeen(id),
    chide:()=>{const j=C.jobs.find(x=>x.id===id);if(!j||!j.couple)return;const h=!j.couple.hideMoney;put('jobs',id,{...j,couple:{...j.couple,hideMoney:h}});G.toast(h?'Payments hidden from the couple':'Payments shown to the couple');setTimeout(()=>jobModal(id),120)},
    unlink:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to remove';return}setLink(id,b.dataset.k,v,false)},relink:()=>setLink(id,b.dataset.k,v,true),galdrv:()=>drvModal(id),
    adddrive:()=>addDriveModal(id),
    rmdrive:()=>{const j=C.jobs.find(x=>x.id===id);if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}const dr=(j.drives||[]).filter((_,i)=>i!==+v);put('jobs',id,{...j,drives:dr});setTimeout(()=>jobModal(id),100)},
    release:()=>{const j=C.jobs.find(x=>x.id===id);const Q=j.msgq||[];G.modal(`<h2>Held messages · ${esc(jobLabel(j))}</h2>${Q.map(m=>`<div class="card" style="margin-bottom:8px"><pre class="msg">${esc(m.text)}</pre><a class="btn ok sm" href="${esc(G.waLink(j.phone,m.text))}" target="_blank" rel="noopener">Send on WhatsApp</a></div>`).join('')}<div class="row end"><button class="btn" data-ca="clearq" data-id="${esc(j.id)}">All sent — clear the list</button></div>`)},
    clearq:()=>{const j=C.jobs.find(x=>x.id===id);put('jobs',id,{...j,msgq:[]});G.closeModal()},
    copy:async()=>{try{await navigator.clipboard.writeText(b.dataset.t);G.toast('Copied')}catch(x){G.toast('Select the text to copy')}},
    pay:()=>payModal(id),rcpt:()=>receipt(id,+v),rcptwa:()=>receiptWA(id,+v),invwa:()=>invoiceWA(id),
    payedit:()=>payEditModal(id,+v),
    paydel:()=>{const j=C.jobs.find(x=>x.id===id);if(!j)return;if(!canInv())return G.toast('Only the owner (or someone he allows) can remove a payment');
      const m=money(j),p=m&&(m.pays||[])[+v];if(!p)return;
      if(!b.dataset.c){b.dataset.c=1;b.textContent='Remove '+rs(p.amt)+'? Tap again';return}
      const pays=m.pays.filter((_,k)=>k!==+v);put('money',j.id,{...m,pays});
      put('chat','job~'+j.id+'~'+G.uid(),{ch:'job~'+j.id,from:me().id,text:'\u2715 Payment removed from '+jobLabel(j)+': '+rs(p.amt)+(p.rno?' (receipt R-'+G.pad(p.rno,4)+')':''),ts:G.nowISO()});
      if(!(me()&&me().role==='owner'))notifyOwner(`\u2715 ${me().name} removed a payment of ${rs(p.amt)} from ${jobLabel(j)}`,true);
      G.toast('Payment removed');setTimeout(()=>payModal(j.id),100)},
    newquote:()=>quoteForm(),qedit:()=>quoteForm(id),qprint:()=>printQuote(id),qwa:()=>quoteWA(id),
    qbook:()=>{const q=C.quotes.find(x=>x.id===id);jobForm(null,'event',q)},
    qlost:()=>{const q=C.quotes.find(x=>x.id===id);put('quotes',id,{...q,status:'lost'})},
    drive:()=>driveModal(id),
    earn:()=>payEntry('earn'),paid:()=>payEntry('paid'),
    recvd:()=>{const mo=G.mkey(new Date());MLOG.list('Received · '+G.monL(mo),C.money.flatMap(m=>(m.pays||[]).filter(p=>G.mkey(p.ts)===mo).map(p=>({m,p}))).sort((a,b)=>String(b.p.ts).localeCompare(String(a.p.ts))).map(({m,p})=>{const j=C.jobs.find(x=>x.id===m.id);return{t:j?jobLabel(j):m.id,s:G.fmtD(p.ts)+' · '+(p.method||''),amt:num(p.amt),attr:` data-ca="pay" data-id="${esc(m.id)}"`}}))},
    overdue:()=>{const t=today(),bd=set().balanceDays;MLOG.list('Overdue balances',C.jobs.filter(j=>j.status!=='cancelled').map(j=>{const m=money(j);if(!m)return null;const bal=moneyTotal(j,m)-moneyPaid(m),due=firstDate(j)?addD(firstDate(j),-bd):'';return bal>0&&due&&due<t?{t:jobLabel(j),s:'due '+G.fmtD(due),amt:bal,attr:` data-ca="pay" data-id="${esc(j.id)}"`}:null}).filter(Boolean))},
    rmpay:()=>{const sid=ui.who,r=(C.pay[sid]||[]).find(x=>x.id===v);if(!r)return;if(r.type==='paid'?!payOwner():!payCan(sid))return G.toast('Only the owner or the person can delete this');if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to delete';return}put('pay/'+sid,v,null);if(!payOwner())notifyOwner(`🗑 ${tname(sid)} deleted a pay line: ${r.desc||''} · ${rs(r.amt)}`)},
    payrow:()=>{const sid=ui.who;if(!payCan(sid))return;const id=G.uid();put('pay/'+sid,id,{type:'earn',date:today(),pm:G.mkey(new Date()),amt:0,kind:'other',job:null,desc:'',flags:[],by:me().id,ts:G.nowISO()});setTimeout(()=>{const n=document.querySelector(`[data-pc=desc][data-id="${id}"]`);if(n)n.focus()},80)},
    aus:()=>ausModal(v,id),
    rmaus:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}put('aus',id,null)},
    addpkg:()=>saveSet({packages:[...set().packages,{id:'p'+G.uid(),name:'New package',price:0,photo:true}]}),
    rmpkg:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}saveSet({packages:set().packages.filter((_,i)=>i!==+v)})},
    pinreset:()=>G.pinReset('ccf',id,pname(id)),
    addtm:()=>put('cfg','team',{list:[...(C.team||[]),{id:'t'+G.uid(),name:'New person',role:'freelancer',active:true}]}),
    seed:seed,
    srch:()=>{ui.srch=true;G.render();setTimeout(()=>{const n=$q('#cq');if(n)n.focus()},50)},
    ptab:()=>{ui.ptab=v;G.render()},
    pay2:()=>payChoice(),aipaste:()=>aiPaste(),aicopy:()=>aiCopy(),
    aiok:()=>{const L=v==='quotes'?C.quotes:C.jobs,x=L.find(y=>y.id===id);if(!x)return;put(v,id,{...x,ai:{...x.ai,ok:true,okTs:G.nowISO()}});G.toast('Approved')},
    payjob:()=>payJobPick(),
    expense:()=>expModal(id),rmexp:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}put('exp',id,null)},
    invoice:()=>invoiceFor(id),invnew:()=>invoicePick(),
    ausprint:()=>ausPrint(),
    chsel:()=>{cl.pick=false;delete cl.at[v];ui.ch=v;markRead(v);G.render()},fsel:()=>{cl.pick=false;delete cl.at[v];fui.ch=v;floatChat(true)},
    cback:()=>{ui.ch='';G.render()},fback:()=>{fui.ch='';floatChat(true)},cpick:()=>{cl.pick=!cl.pick;cl.q='';cl.scroll={};cxRebuild()},cflt:()=>{cl.f=v;cl.scroll={};cxRebuild()},
    covx:()=>covShut(),docsend:()=>docSend(),cfile:()=>fileOpen(v),stoopen:()=>stoOpen(v),stonext:()=>stoStep(1),stoprev:()=>stoStep(-1),
    storm:()=>{if(!isOwn())return;if(!b.dataset.c){b.dataset.c=1;b.textContent=cT('Tap again');return}LK[id].story=LK[id].story.filter(s=>s.id!==v);G.writeRaw('co/'+id+'/story/'+v,null);G.writeRaw(linkPath(id,v),null);stoDraw();stoShow()},
    sugopen:()=>{sugAns='';sugOpen()},sugseen:()=>sugPut(v,{seen:G.nowISO()}),sugdone:()=>{const x=C.voice.find(z=>z.id===v)||{};sugPut(v,{seen:x.seen||G.nowISO(),st:'solved',solvedTs:G.nowISO()})},sugre:()=>sugPut(v,{st:'open'}),
    sugans:()=>{const t=$q('.cov.sug textarea');if(t)t.remove();sugAns=v;sugOpen();$q('.cov.sug textarea').focus()},sugno:()=>{const t=$q('.cov.sug textarea');if(t)t.remove();sugAns='';sugOpen()},
    sugsend:()=>{const t=$q('.cov.sug textarea').value.trim().slice(0,2000);if(!t)return G.toast('Write the answer first');const x=C.voice.find(z=>z.id===v)||{};sugPut(v,{seen:x.seen||G.nowISO(),reply:t,replyTs:G.nowISO()});G.toast('Answer sent')},
    mclist:()=>missedModal(),mcopen:()=>{G.closeModal();showChat(v)},vplay:()=>vPlay(v),cmore:()=>{cl.more=cl.more===v?'':v;liveChat();cxRefresh('f');cactShow();const x=[...document.querySelectorAll('.cmo')].find(y=>y.dataset.v===v);if(x)x.focus()},
    /* phone: tap the message itself. Links and picked-out words keep working */
    cmoreb:()=>{const l=e.target.closest('a');if(l){window.open(l.href,'_blank','noopener');return}if(!narrow()&&!matchMedia('(hover:none)').matches||String(getSelection()))return;cl.more=cl.more===v?'':v;liveChat();cxRefresh('f');cactShow()},
    qsend:()=>quickSend(b.dataset.t,v),mcall:()=>missedCall(v,b),vrec:()=>voiceToggle(b.dataset.t),vcan:()=>{if(rec){rec.drop=true;rec.stop()}},crep:()=>reSet(v,b),crex:()=>{delete cl.re[v];reDraw()},crej:()=>reJump(v,b),clike:()=>like(v,b.dataset.e),cfwd:()=>fwOpen(v),fwsend:()=>fwSend(),picsend:()=>picSend(),picsel:()=>{if(picQ.busy)return;picKeep();picQ.i=+v;picShow()},picrm:()=>{const q=picQ;if(q.busy)return;URL.revokeObjectURL(q.L[q.i].url);q.L.splice(q.i,1);q.i=Math.min(q.i,q.L.length-1);picShow()},
    popseen:()=>popSeen(),popopen:()=>{showChat(v);setTimeout(popSeen,600)},
    fchat:()=>{fui.open=true;floatChat(true)},fclose:()=>{fui.open=false;floatChat(true)},fsend:()=>sendChat(fui.ch,$q('#fmsg')),
    fcf:()=>{fui.cf=v;fui.ch='';floatChat(true)},ccf_cf:()=>{fui.cf=v;ui.ch='';G.render()},
    chclr:()=>clearChat(v),chold:()=>{oldShow[v]=!oldShow[v];cxRebuild();liveChat()},
    chdel:()=>{const x=C.chat.find(m=>m.id===v);if(!x||!canDel(x)){G.toast('Messages can be deleted only within '+DEL_MIN+' minutes');return}if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent=cT('Delete? Tap again');setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent=cT('Delete')}},4000);return}put('chat',v,null);liveChat();G.toast('Message deleted')},
    csend:()=>sendChat(ui.ch,$q('#cmsg')),cimgview:()=>{if(b.classList.contains('cwait'))return getBig(b.dataset.full).catch(()=>G.toast(cT('No connection. Please try again.')));const d=document.createElement('div');d.className='cbig';d.innerHTML=`<img src="${esc(b.getAttribute('src'))}" alt="Photo">`;d.onclick=()=>d.remove();document.body.appendChild(d)},jsend:()=>{sendChat('job~'+id,$q('#jmsg'));setTimeout(()=>{const x=$q('#jchat');if(x)x.innerHTML=chatList('job~'+id)},150)},
    notify:()=>{if('Notification' in window)Notification.requestPermission().then(p=>G.toast(p==='granted'?'Notifications on while the app is open':'Notifications were not allowed'))},
    endday:()=>endDayModal(),clock:()=>clockModal(v),
    notice:()=>noticeModal(),rmnotice:()=>{const L=(C.settings.notices||[]).filter(n=>n.id!==id);saveSet({notices:L})},
    todo:()=>{const t=$q('#todoin');if(!t||!t.value.trim())return;put('todo',G.uid(),{text:t.value.trim(),done:false,ts:G.nowISO(),by:me().id});t.value=''},
    payok:()=>{if(!(me()&&me().role==='owner'))return;const P={...(set().payOk||{})};P[id+'~'+v]={by:me().id,ts:G.nowISO()};saveSet({payOk:P});G.toast('Approved')},
    takejob:()=>{const j=C.jobs.find(x=>x.id===id),r=b.dataset.k;if(!j||!me())return;if((j.team||{})[r]){G.toast('Already taken');return}put('jobs',j.id,{...j,team:{...(j.team||{}),[r]:me().id},log:[...(j.log||[]),{ts:G.nowISO(),by:me().id,s:'took-'+r}]});G.toast('Assigned to you')},
    todox:()=>{const x=C.todo.find(y=>y.id===id);put('todo',id,{...x,done:!x.done})},
    lvadd:()=>{const who=$q('#lvwho').value,date=$q('#lvdate').value;if(!who||!date)return;const L=leaves().filter(x=>!(x.who===who&&x.date===date));L.push({id:G.uid(),who,date,kind:v,note:$q('#lvnote').value.trim(),by:me().id,ts:G.nowISO()});C.leave=L;put('cfg','leave',{list:L});G.toast(pname(who)+' · '+LVK[v][1]+' saved');G.render()},
    lvdel:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}C.leave=leaves().filter(x=>x.id!==id);put('cfg','leave',{list:C.leave});G.render()},
    teamprint:()=>{const w=ui._team;if(w)G.printDoc(w.title,w.html,'ccf-logo.png')},teamwa:()=>{const w=ui._team;if(w)G.shareText(w.txt)},
    tdate:()=>{},
    import:()=>{runImport(C.imports.find(x=>x.file===v));return;const d=C.imp;if(!d)return;let n=0;for(const x of d.jobs){if(C.jobs.some(j=>num(j.no)===num(x.no)))continue;put('jobs',x.id,x);const m=d.money.find(y=>y.id===x.id);if(m&&!money(x))put('money',x.id,m);n++}
      const s=set(),P=[...s.packages];for(const p of d.packages||[])if(!P.some(q=>q.id===p.id))P.push(p);saveSet({packages:P,jobFloor:Math.max(num(s.jobFloor),num(d.jobFloor))});G.toast(n+' jobs imported')}
  };
  if(A[a]){e.preventDefault();A[a]()}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.target.closest&&e.target.closest('.cov.ask textarea')){e.preventDefault();e.target.closest('.pho')?picSend():docSend();return}if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(e.target.id==='cmsg'||e.target.id==='fmsg')){e.preventDefault();sendChat(e.target.id==='fmsg'?fui.ch:ui.ch,e.target)}if(e.key==='Enter'&&e.target.id==='jmsg'){e.preventDefault();const b=$q('[data-ca=jsend]');if(b)b.click()}});
document.addEventListener('focusin',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.pc)window._payFocus=t.dataset.id+'|'+t.dataset.pc});
document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t&&t.dataset&&t.dataset.pc&&t.tagName==='INPUT'){e.preventDefault();t.blur()}});
document.addEventListener('input',e=>{const t=e.target;if(!G)return;
  if(t.id==='cq'){ui.q=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{G.render();const n=$q('#cq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},300)}
  if(t.id==='dq'){ui.dq=t.value;clearTimeout(t._h);t._h=setTimeout(()=>{G.render();const n=$q('#dq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},300)}
});
document.addEventListener('change',e=>{const t=e.target;if(!G)return;
  if(t.id==='pw'){ui.who=t.value;G.render();return}
  if(t.dataset&&t.dataset.pc){const k=t.dataset.id+'|'+t.dataset.pc;payCell(t);setTimeout(()=>{const nx=document.querySelector(`[data-pc][data-id="${(window._payFocus||'').split('|')[0]}"][data-pc="${(window._payFocus||'').split('|')[1]}"]`);if(nx&&window._payFocus!==k)nx.focus()},60);return}
  if(t.id==='cxm'){ui.month=t.value;G.render();return}
  if(t.id==='jfmore'){if(t.value){ui.jf=t.value;ui.q='';G.render()}return}
  if(t.id==='tdate'){ui.pdate=t.value;G.render();return}
  if(t.dataset.ch==='hold'){const j=C.jobs.find(x=>x.id===t.dataset.id);put('jobs',j.id,{...j,hold:t.checked});G.toast(t.checked?'Messages on hold':'Messages will be sent again');return}
  if(t.dataset.ch==='notes'){const j=C.jobs.find(x=>x.id===t.dataset.id);put('jobs',j.id,{...j,notes:t.value.trim()});return}
  if(t.dataset.pk!=null){const i=+t.dataset.pk,f=t.dataset.f;const P=set().packages.map((p,k)=>k===i?{...p,[f]:t.type==='checkbox'?t.checked:['price','sheets','frames'].includes(f)?num(t.value):t.value,album:f==='sheets'?num(t.value)>0:p.album}:p);saveSet({packages:P});return}
  if(t.dataset.tm!=null){const i=+t.dataset.tm,f=t.dataset.f;put('cfg','team',{list:C.team.map((x,k)=>k===i?{...x,[f]:t.type==='checkbox'?t.checked:t.value.trim()}:x)});return}
});
document.addEventListener('submit',e=>{if(e.target.id!=='ccfset')return;e.preventDefault();const f=new FormData(e.target),g=k=>String(f.get(k)||'').trim();
  const r={};for(const k of Object.keys(DEF.rates))r[k]=num(g('r_'+k));
  saveSet({name:g('name'),legal:g('legal'),address:g('address'),phone:g('phone'),whatsapp:g('whatsapp'),jobFloor:num(g('jobFloor')),advance:{type:'fixed',amt:num(g('advAmt')),pct:num(g('advPct'))},extraSheet:num(g('extraSheet')),balanceDays:num(g('balanceDays')),videoDays:num(g('videoDays')),albumDays:num(g('albumDays')),selectionRemind:num(g('selectionRemind')),rates:r,notes:g('notes'),invoiceFloor:num(g('invoiceFloor')),invoiceBank:g('invoiceBank')});G.toast('Saved')});

/* ---------- starter data ---------- */
async function seed(e){
  if(C.jobs.length||C.settings){G.toast('CCF already has data');return}
  /* 22 Dec 2026: starter data is no longer in the public repo (it held client details). Restore from a Supabase backup instead. */
  G.toast('Starter data is not kept online. Restore from a Supabase backup.');
}

/* ---------- client gallery (gallery-admin.js) ---------- */
function tickStep(id,k,extra){
  const j=C.jobs.find(x=>x.id===id);if(!j)return G.toast('This gallery is not linked to a job');if(window.PHUP&&PHUP.hold(j,k))return;const mid=me()?me().id:'';
  if(done(j,k)){const text=msgFor(j,k,{...j.steps[k],...(extra||{})});if(text&&j.phone)sendMsg(j,k,text);return}
  const st={ts:G.nowISO(),by:mid,...(extra||{})};
  const nj={...j,steps:{...(j.steps||{}),[k]:st},log:[...(j.log||[]),{ts:st.ts,by:mid,s:k}]};if(allDoneAfter(nj))nj.status='done';
  put('jobs',j.id,nj);const text=msgFor(nj,k,st);if(text&&nj.phone)setTimeout(()=>sendMsg(C.jobs.find(x=>x.id===id)||nj,k,text),150);else G.toast('Saved');
}
const galApi={drv:j=>drvRow(j),job:id=>C.jobs.find(x=>x.id===id),set,mgr,label:j=>jobLabel(j),tick:tickStep,saveSet:ch=>saveSet(ch),stepDone:(id,k)=>{const j=C.jobs.find(x=>x.id===id);return!!(j&&done(j,k))}};

/* ---------- public ---------- */
function notifyOwner(text,imp){if(!myCid()||myCid()==='vasanth')return;const ch=dmCh(myCid(),'vasanth');put('chat',ch+'~'+G.uid(),{ch,from:myCid(),text:String(text).slice(0,2000),ts:G.nowISO(),auto:true,...(imp?{imp:true}:{})})}
function counterPays(d){const R=[];for(const m of C.money){const j=C.jobs.find(x=>x.id===m.id);for(const p of m.pays||[])if((p.atCounter||p.into==='gdcash')&&G.dkey(p.ts)===d)R.push({...p,amt:num(p.amt),label:j?jobLabel(j):'Candid Cine Frame'})}return R}
function counterJobs(q){q=String(q||'').toLowerCase();return C.jobs.filter(j=>j.status==='active').map(j=>{const m=money(j)||{total:0,pays:[]},t=moneyTotal(j,m),pd=moneyPaid(m);return{id:j.id,label:jobLabel(j),phone:j.phone||'',date:firstDate(j)||'',total:t,paid:pd,bal:t-pd,s:(jobLabel(j)+' '+(j.client||'')+' '+(j.phone||'')+' '+j.no).toLowerCase()}}).filter(x=>!q||x.s.includes(q)).sort((a,b)=>String(a.date).localeCompare(String(b.date)))}
return{x:{C,set,put,money,moneyTotal,moneyPaid,extraSheets,nextJobNo,nextQuoteNo,nextRno,nextInv,mgr,canInv,jobLabel,firstDate,lastDate,done,stage,flags,videoDue,albumDue,advanceOf,albumList,pkgById,invoiceWA,quoteWA,printQuote,notifyOwner,jobOptions,tname,team,earnings,saveSet,addD,XCAT,unread:()=>unread(),jobUnread:()=>jobUnread(),clockState,beep,stepModal,tickStep,findJobForBank,addBankPay,myCid},
  jobs:()=>C.jobs||[],drvRow:j=>drvRow(j),putDoc:(coll,id,d)=>put(coll,id,d),team:()=>C.team||[],stage:j=>stage(j),dashnote:()=>C.dashnote||[],chats:()=>C.chat,away,pname:id=>pname(id),markRead:ch=>markRead(ch),lastReadOf:ch=>lastRead()[myCid()+'|'+ch]||'',openChat:ch=>showChat(ch),writeTo:(ch,text)=>{if(!visible(ch))return;/* what somebody is writing stays; only an order number nobody wrote after is replaced */if(!(draft[ch]||'').replace(/^[A-Z]+-\d+: ?$/,''))draft[ch]=text;fui.view='';showChat(ch);const i=$q('#fmsg')||$q('#cmsg');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},box:(open,ch)=>{if(ch&&visible(ch)){cl.pick=false;delete cl.at[ch];fui.ch=ch}fui.open=!!open;floatChat(true)},boxOpen:()=>fui.open,notice,seenTo,front:v=>{const was=here();front=!!v;if(!was)isBack();else if(!here())popCheck()},readsOf:id=>(C.reads||[]).find(x=>x.id===id)||null,setReads:(id,patch)=>{const r=(C.reads||[]).find(x=>x.id===id)||{};const o={...r,...patch};delete o.id;put('reads',id,o)},ownerNote:(sid,id,text)=>{const ch=dmCh(sid,'vasanth');const k=ch+'~'+id;if((C.chat||[]).some(x=>x.id===k))return false;put('chat',k,{ch,from:'vasanth',imp:true,text:String(text).slice(0,2000),ts:G.nowISO()});return true},dmOwner:(sid,text)=>{const ch=dmCh(sid,'vasanth');put('chat',ch+'~'+G.uid(),{ch,from:sid,text:String(text).slice(0,2000),ts:G.nowISO()})},planLine,aiPaste,notifyOwner,counterPays,counterJobs,newBooking:()=>jobForm(null,'event'),payJob:id=>payModal(id),clockState,lateMins,breakMins,info:()=>{const x=set();return[x.legal+' · '+x.name,x.address,x.phone]},start,tabs,view,strip,ui,presence,jobOptions,findJobForBank,addBankPay,between,chatView:()=>vChat(),unread,
  
  team:()=>team().filter(t=>t.role!=='freelancer'&&t.pin),
  member:id=>(C.team||[]).find(t=>t.id===id),
  memberByEmail:em=>(C.team||[]).find(t=>t.email&&t.email.toLowerCase()===String(em||'').toLowerCase()),
  loaded:()=>C.loaded,
  reopen:()=>{if(ui.open&&document.querySelector('#modal.on')&&document.querySelector('#sheet .wf'))jobModal(ui.open)}};
})();
