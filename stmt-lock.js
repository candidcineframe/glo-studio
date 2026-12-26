/* Locked bank and card statements (owner's wish, 26 Dec 2026). window.STMT. Loaded after app.js and inbox-tools.js.
   The owner types the password of each account once (Settings → Studio & policies → Statement passwords). A locked PDF that is dropped in the Inbox
   goes to the server function stmt-open, which finds the right password and sends back the opened statement; no password ever comes to this page.
   Only the locked original is kept. The opened one lives in memory while it is read or looked at.
     company statement  → bankstmts + bank lines, like every statement (owner and accounts)
     the owner's own    → S.owner = co/gd/owner/<id>, which the database opens for the owner alone; its file lies under owner/ in the storage
                          {t:'stmt', acct, label, bank, last4, kind, from, to, date, due, min, dueDate, lines, files, paid}
                          {t:'line', stmt, last4, date, desc, amt, dir, exp (the bill it became), exps (bills it paid)}
                          {t:'wait', files, why}  no password fits yet
   Matches are suggestions: nothing is linked before somebody presses OK, and nothing here pays anything.
   Off until the owner ticks settings.stmtOpen. STMT.door is the only way out; tests and the test copy replace it (tests/ui/fake-stmt.js). */
window.STMT=(()=>{
const X=window.GLOAPP;const {S,Store,put,esc,rs,num,fmtD,fmtDT,todayK,nowISO,uid,modal,closeModal,toast,isOwner,isMgr,supName,CO}=X;
const $=s=>document.querySelector(s),me=()=>X.me()||{},on=()=>!window.EMBED&&!!X.set().stmtOpen&&isMgr();
const coN={gd:'GLO DIGITAL',ccf:'Candid Cine Frame',me:'Personal'},LOCK='application/pdf;locked',day=d=>Date.parse(d)/864e5;
const own=()=>isOwner()?S.owner||[]:[],near=(a,b)=>Math.abs(num(a)-num(b))<0.01;
const fail=(code,o)=>Object.assign(new Error(WHY[code]||WHY.busy),{code},o);
const WHY={signin:'Type your PIN again, then try once more.',rights:'Only the owner and accounts can open statements.',personal:'This is not a company statement, so only the owner can open it.',locked:'Locked, password not accepted',key:'The saved passwords can no longer be read. The owner types them again in Settings.',
  net:'No internet. Try again when you are online.',busy:'The server did not answer. Try again in a moment.',setup:'Opening locked statements is not set up on the server yet.',big:'This file is too big.',file:'This file is not a PDF.',fill:'Fill in the name, the last 4 digits and whose it is.',nopass:'Type the password of the statement.',twice:'This account is already in the list. Open it there to change the password.',gone:'This account is no longer in the list.',bad:'Could not do this. Reload the app and try again.'};

/* ---------- the door ---------- */
async function door(op,args){const B=Store.sb;if(!B)throw fail('setup');const{data}=await B.auth.getSession(),t=data&&data.session&&data.session.access_token;if(!t)throw fail('signin');let r;
  try{r=await fetch(B.supabaseUrl+'/functions/v1/stmt-open',{method:'POST',headers:{Authorization:'Bearer '+t,apikey:B.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify({op,args})})}catch(e){throw fail('net')}
  let j={};try{j=await r.json()}catch(e){}if(!r.ok)throw fail(r.status===404&&!j.error?'setup':WHY[j.error]||j.error==='pick'?j.error:'busy',{list:j.list});return j}
const ask=async(op,args={})=>{const p=me().id;try{const r=await api.door(op,args);if(me().id!==p)throw fail('signin');return r}catch(e){throw e.code&&WHY[e.code]||e.code==='pick'?Object.assign(e,{message:WHY[e.code]||e.message}):fail('busy')}};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},unb=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

/* ---------- files ---------- */
async function saved(f){const u=await Store.fileUrl(f.ref);if(!u)throw new Error('File not found');let b;
  if(u.startsWith('data:'))b=unb(u.split(',')[1]);else{const r=await fetch(u);if(!r.ok)throw new Error('Could not open the file');b=await r.arrayBuffer()}
  return new File([b],f.name||'statement.pdf',{type:'application/pdf'})}
async function unlock(file,acct){const r=await ask('open',{pdf:b64(new Uint8Array(await file.arrayBuffer())),...(acct?{acct}:{})});Aof='';return{...r,file:new File([unb(r.pdf)],file.name,{type:'application/pdf'}),pdf:null}}
const isLk=f=>/locked/.test(f&&f.type||'');
/* for app.js: the saved file, opened when it is a locked one */
const plain=async f=>{const x=await saved(f);return isLk(f)?(await unlock(x)).file:x};
/* look at a statement inside the app: drawn as pictures, so no opened file is left in the downloads */
async function view(ref,name){modal(`<h2>Statement</h2><div id="stv" class="sm mut" aria-live="polite">Opening…</div><div class="row end"><button class="btn" data-a="close">Close</button></div>`);
  try{const f=await plain({ref,name,type:LOCK}),box=$('#stv');if(!box)return;const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise;box.textContent='';box.className='';
    for(let n=1;n<=pdf.numPages;n++){const pg=await pdf.getPage(n),v=pg.getViewport({scale:Math.min(2.5,1500/pg.getViewport({scale:1}).width)}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;c.style.cssText='width:100%;display:block;border:1px solid var(--line);margin-bottom:10px;background:#fff';c.setAttribute('aria-label',`Page ${n} of ${pdf.numPages}`);if(!$('#stv'))return;box.append(c);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise}}
  catch(e){const b=$('#stv');if(b)b.textContent=e.message}}

/* ---------- a locked statement comes in ---------- */
const sum=(L,k)=>L.filter(l=>l.dir===k).reduce((s,l)=>s+num(l.amt),0);
/* inbox = the Inbox record to go on with (a statement that waited), wait = the same of the owner's own list */
async function take(file,o={}){let r;const had=o.files;
  const put0=async(where)=>had||[{...await Store.upload(file,where),type:LOCK}];
  try{r=await unlock(file,o.acct)}
  catch(e){
    if(e.code==='pick'){const id=await choose(file.name,e.list);if(id)return take(file,{...o,acct:id});e=fail('locked');e.message='Two accounts have this password. Press Try again and choose one.'}
    if(['net','busy','setup','signin'].includes(e.code)&&(o.inbox||o.wait))throw e;
    if(e.code==='personal'&&!o.inbox)throw e;
    /* kept, and tried again as soon as a password is added. What the owner drops stays with the owner, because it may be a personal one */
    if(isOwner()&&!o.inbox){await put('owner',o.wait||uid(),{t:'wait',files:await put0('owner'),why:e.message,code:e.code,ts:nowISO()})}
    else await put('inbox',o.inbox||uid(),{...(S.inbox.find(x=>x.id===o.inbox)||{by:me().id||'',byName:me().name||'',ts:nowISO()}),files:await put0(),status:'locked',err:e.message});
    throw e}
  const a=r.acct,rd=a.kind==='card'?await DOCREAD.readCard(r.file):await DOCREAD.readStatement(r.file);rd.last4=a.last4;
  if(a.kind==='bank'&&rd.lines.length){const l=rd.lines[rd.lines.length-1];rd.bal=l.bal}
  const note=[rd.lines.length?'':'Opened, but the app does not know this layout yet: no lines were read',rd.warn].filter(Boolean).join(' · ');
  const base={bank:a.bank,kind:a.kind,label:a.label,from:rd.from||rd.to||todayK(),to:rd.to||rd.from||todayK(),lines:rd.lines.length,...(a.kind==='card'?{date:rd.date||'',due:rd.due,min:rd.min,dueDate:rd.dueDate||''}:{}),by:me().id||'',ts:nowISO(),readTs:nowISO()};
  const same=x=>x.from===base.from&&x.to===base.to&&num(x.lines)===base.lines,done=async()=>{if(o.wait)await put('owner',o.wait,null)};
  if(a.co==='me'){
    if(!isOwner())throw fail('personal');
    if(own().some(x=>x.t==='stmt'&&x.acct===a.id&&same(x))){await done();return{msg:`This statement of ${a.label} is already in the app`,co:'me'}}
    const sid=uid(),files=o.wait||!had?await put0('owner'):[{...await Store.upload(file,'owner'),type:LOCK}];
    /* a line that is in two statements (their periods overlap) is kept once */
    const used=new Set(),old=l=>{const m=own().find(b=>b.t==='line'&&b.acct===a.id&&!used.has(b.id)&&b.date===l.date&&b.dir===l.dir&&near(b.amt,l.amt)&&b.desc===l.desc&&b.stmt!==sid);if(m)used.add(m.id);return m};let n=0;
    await put('owner',sid,{t:'stmt',acct:a.id,last4:a.last4,...base,note,files});
    for(const l of rd.lines){if(old(l))continue;await put('owner',sid+'-'+String(++n).padStart(3,'0'),{t:'line',stmt:sid,acct:a.id,last4:a.last4,date:l.date,desc:l.desc,amt:l.amt,dir:l.dir,...(l.ref?{ref:l.ref}:{}),ts:nowISO()})}
    if(o.inbox)await put('inbox',o.inbox,null);await done();return{msg:`${a.label}: opened, ${n} lines read`,co:'me',warn:note}}
  const iid=o.inbox||uid(),twin=(S.bankstmts||[]).find(x=>x.acct===a.last4&&(x.bank||'').toLowerCase()===a.bank.toLowerCase()&&same(x));
  if(twin){if(o.inbox)await put('inbox',o.inbox,null);await done();return{msg:`This statement of ${a.label} is already in the app`,co:a.co}}
  const files=o.wait||!had?[{...await Store.upload(file),type:LOCK}]:had,sid=uid();
  const k=window.loadStmtLines(rd,sid,{co:a.co,bank:a.bank,kind:a.kind});
  await put('bankstmts',sid,{co:a.co,acct:a.last4,...base,files,checked:[`Opened and read ${fmtD(todayK())}: ${k.n} new lines${k.skip?', '+k.skip+' already there':''}`,note].filter(Boolean).join(' · '),inbox:iid});
  const read={kind:'bank_statement',company:a.co,bank:a.bank,acct4:a.last4,from:base.from,to:base.to,date:base.to,amount:0,title:`${a.label} ··${a.last4} · ${fmtD(base.from)} – ${fmtD(base.to)}`,summary:`${a.kind==='card'?'Card':'Bank'} statement, ${rd.lines.length} lines`,confidence:note?'low':'high'};
  await put('inbox',iid,{...(S.inbox.find(x=>x.id===iid)||{by:me().id||'',byName:me().name||'',ts:nowISO()}),files,status:'filed',err:'',read,reader:'',readNote:['Opened with the saved password',note].filter(Boolean).join(' · '),readTs:nowISO(),filed:{coll:'bankstmts',id:sid,label:`Money → ${a.kind==='card'?'Cards':'Bank'} · ${k.n} new lines`}});
  await done();return{msg:`${a.label}: opened, ${k.n} new lines`,co:a.co,warn:note}}
const choose=(name,L)=>new Promise(ok=>{modal(`<h2>Whose statement is this?</h2><p class="sm">${esc(name)} opens with the password of more than one account.</p><div style="display:grid;gap:8px">${L.map(a=>`<button class="btn big" data-stpick="${esc(a.id)}">${esc(a.label)} ··${esc(a.last4)} · ${esc(coN[a.co])}</button>`).join('')}</div><div class="row end"><button class="btn" data-stpick="">Later</button></div>`);
  const t=setInterval(()=>{if(!$('[data-stpick]')){clearInterval(t);choose.ok=null;ok('')}},400);choose.ok=v=>{clearInterval(t);choose.ok=null;closeModal();ok(v)}});
/* called by the Inbox and by Add statement: true = it was a locked statement and is dealt with */
async function catchIt(file){if(!on()||!DOCREAD.isPdf(file))return false;let lk;try{lk=await DOCREAD.isLocked(file)}catch(e){return false}if(!lk)return false;
  toast('Opening '+file.name+'…');try{const r=await take(file);toast(r.msg+(r.warn?' · '+r.warn:''))}catch(e){toast(file.name+': '+e.message)}X.render();return true}
let busy=false;
/* the ones that wait, once more; id = only that one */
async function again(id){if(busy)return;busy=true;let n=0,why='';
  try{const W=[...own().filter(x=>x.t==='wait').map(x=>({x,k:'wait'})),...(S.inbox||[]).filter(x=>x.status==='locked').map(x=>({x,k:'inbox'}))].filter(w=>!id||w.x.id===id);
    for(const w of W){try{await take(await saved(w.x.files[0]),{[w.k]:w.x.id,files:w.x.files});n++}catch(e){why=e.message}}
    toast(n?`${n} statement${n>1?'s':''} opened`+(why?' · others: '+why:''):why||'Nothing is waiting')}finally{busy=false;X.render()}}

/* ---------- suggested matches ---------- */
const lbl=x=>`${x.label||x.bank||'Card'} ··${x.last4||x.acct||''}`;
const cards=()=>[...own().filter(x=>x.t==='stmt'&&x.kind==='card').map(x=>({...x,co:'me',in:'owner'})),...(S.bankstmts||[]).filter(x=>x.kind==='card').map(x=>({...x,last4:x.acct,in:'bankstmts'}))].sort((a,b)=>String(b.to).localeCompare(String(a.to)));
const spent=()=>[...(S.bank||[]).filter(b=>b.src==='stmt').map(b=>({...b,in:'bank'})),...own().filter(x=>x.t==='line').map(x=>({...x,in:'owner'}))].filter(b=>b.dir==='out');
const billsOf=b=>[...new Set([...(b.exps||[]),...(b.exp?[b.exp]:[]),...(b.in==='bank'?S.expenses.filter(e=>e.bankLine===b.id).map(e=>e.id):[])])];
function matches(){const out=[],now=day(todayK()),free=b=>!billsOf(b).length&&!b.cat&&!b.paidCard&&now-day(b.date)<120,taken=new Set(),no=(b,k)=>(b.noMatch||[]).includes(k);
  const L=spent().filter(free);
  /* the bank payment that paid a card: the whole amount due, the minimum, or a line that names the card */
  for(const c of cards()){if(c.paid||!(num(c.due)>0))continue;
    const b=L.filter(b=>b.kind!=='card'&&b.last4!==c.last4&&!taken.has(b.id)&&!no(b,c.id)&&day(b.date)>=day(c.to)&&day(b.date)-day(c.dueDate||c.to)<=(c.dueDate?15:40)).find(b=>near(b.amt,c.due)||((num(c.min)>0&&near(b.amt,c.min)||String(b.desc).replace(/\D/g,'').includes(c.last4))&&num(b.amt)<=num(c.due)+0.01));
    if(b){taken.add(b.id);out.push({k:'card',b,c})}}
  const E=S.expenses.filter(e=>!e.bankLine&&!e.own&&!(e.status==='paid'&&(e.from==='Cash drawer'||e.payId)));
  for(const b of L){if(taken.has(b.id))continue;const M=E.filter(e=>near(e.amt,b.amt)&&!taken.has(e.id)&&!no(b,e.id)&&day(b.date)-day(e.date)>=-5&&day(b.date)-day(e.date)<=75&&(b.in==='bank'||e.status!=='paid'));
    /* several bills with this amount: only the one whose supplier is named in the line */
    if(M.length>1){const w=M.filter(e=>String(supName(e.sup)||'').toLowerCase().split(/\W+/).some(x=>x.length>3&&x!=='supplier'&&String(b.desc).toLowerCase().includes(x)));if(w.length===1)M.splice(0,M.length,w[0])}
    if(M.length===1){taken.add(M[0].id);out.push({k:'bill',b,e:M[0]})}}
  return out}
const recOf=b=>{const{in:_i,id,...r}=(b.in==='bank'?S.bank:S.owner).find(x=>x.id===b.id)||{};return r};
async function accept(i){const m=list[i];if(!m)return;const{b,e,c}=m,l=recOf(b);
  if(m.k==='bill'){
    const pd=e.status!=='paid'?{status:'paid',paidDate:b.date,from:b.in==='owner'?'Owner':'Bank'}:{};
    if(await put('expenses',e.id,{...S.expenses.find(x=>x.id===e.id),...pd,...(b.in==='bank'?{bankLine:b.id,bankDate:b.date}:{own:b.id})})===false)return;
    await put(b.in,b.id,{...l,exps:[...new Set([...(l.exps||[]),e.id])]})}
  else{const{in:_i,id,co:_c,...r}=c;
    await put(b.in,b.id,{...l,paidCard:c.id,...(b.in==='bank'?{status:'done',cat:c.co==='me'?'owner':'loan',refLabel:c.co==='me'?"Owner's own card":'Card '+lbl(c),by2:me().id,ts2:nowISO()}:{})});
    await put(c.in,c.id,{...(c.in==='bankstmts'?S.bankstmts:S.owner).find(x=>x.id===c.id),paid:{date:b.date,amt:num(b.amt),line:b.id,in:b.in}})}
  toast('Matched');X.render()}
async function refuse(i){const m=list[i];if(!m)return;const l=recOf(m.b);await put(m.b.in,m.b.id,{...l,noMatch:[...(l.noMatch||[]),m.k==='card'?m.c.id:m.e.id]});X.render()}
let list=[];
function matchCard(){list=matches();if(!list.length)return'';
  return`<div class="card" style="margin-bottom:12px"><h3 style="margin-top:0">Is this right? (${list.length})</h3>${list.map((m,i)=>`<div class="row" style="padding:10px 0;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap"><span style="flex:1 1 260px"><b>${rs(m.b.amt)}</b> · ${fmtD(m.b.date)}<div class="sm">${esc(m.b.desc)} <span class="mut">${esc(m.b.in==='owner'?'own card or bank ··'+m.b.last4:'··'+(m.b.acct||''))}</span></div><div class="sm">${m.k==='card'?`paid the card <b>${esc(lbl(m.c))}</b>${near(m.b.amt,m.c.due)?'':', part of '+rs(m.c.due)}`:`paid the bill <b>${esc(supName(m.e.sup)||m.e.cat||'Bill')}</b> ${esc(m.e.invNo||'')} of ${fmtD(m.e.date)}${m.e.status==='paid'?'':' (not paid yet in the app)'}`}</div></span><button class="btn sm pri" data-st="ok" data-i="${i}">OK</button><button class="btn sm" data-st="no" data-i="${i}">Not this</button></div>`).join('')}</div>`}

/* ---------- Money → Cards ---------- */
const f0=x=>(x.files||[])[0]||{},openB=x=>f0(x).ref?`<button class="btn sm" data-st="view" data-ref="${esc(f0(x).ref)}" data-n="${esc(f0(x).name||'')}" data-t="${esc(f0(x).type||'')}">Open statement</button>`:'';
function toPay(){const seen=new Set();return cards().filter(c=>{const k=c.in+(c.bank||'')+c.last4;if(seen.has(k))return false;seen.add(k);return true})}
const left=c=>c.dueDate?Math.round(day(c.dueDate)-day(todayK())):null,isPaid=c=>c.paid||!(num(c.due)>0);
const when=c=>{const n=left(c);return n==null?'':n<0?`${-n} day${n<-1?'s':''} late`:n===0?'today':n===1?'tomorrow':`in ${n} days`};
function cardBox(c){const p=c.paid,part=p&&num(p.amt)<num(c.due)-0.01;
  return`<div class="card" style="margin:0"><div class="row"><b>${esc(lbl(c))}</b><span class="sp"></span><span class="sm mut">${esc(coN[c.co]||'')}</span></div>
  <div style="font-size:24px;font-weight:700;margin:8px 0 2px">${c.due==null?'Amount not found':num(c.due)>0?rs(c.due):'Nothing to pay'}</div>
  <div class="sm">${c.min?`Minimum ${rs(c.min)}`:''}${c.min&&c.dueDate?' · ':''}${c.dueDate?`pay by <b>${fmtD(c.dueDate)}</b>`:''}</div>
  <div class="sm" style="margin-top:6px">${p?`<span class="mut">✓ Paid ${rs(p.amt)} on ${fmtD(p.date)}${part?', part of it':''}</span>`:isPaid(c)?'':`<b${left(c)!=null&&left(c)<=3?' style="color:var(--red)"':''}>Not paid yet${when(c)?' · '+when(c):''}</b>`}</div>
  ${c.note?`<div class="sm mut" style="margin-top:6px">${esc(c.note)}</div>`:''}
  <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">${openB(c)}${p?`<button class="lnk sm" data-st="unpaid" data-id="${esc(c.id)}" data-in="${c.in}">Undo paid</button>`:isPaid(c)?'':`<button class="btn sm" data-st="paid" data-id="${esc(c.id)}" data-in="${c.in}">I paid it</button>`}</div></div>`}
const ui={q:'',all:false};
function lineRow(l){const b=l.exp&&S.expenses.find(e=>e.id===l.exp),bs=(l.exps||[]).map(i=>S.expenses.find(e=>e.id===i)).filter(Boolean);
  const act=l.dir==='in'?'<span class="mut">money in</span>':b?`<span class="mut">✓ ${esc(coN[b.company]||'')}, ${esc(b.cat||'')}</span> <button class="lnk sm" data-st="back" data-id="${esc(l.id)}">Undo</button>`:bs.length?`<span class="mut">✓ paid the bill ${esc(supName(bs[0].sup)||bs[0].invNo||'')}</span> <button class="lnk sm" data-st="unbill" data-id="${esc(l.id)}">Undo</button>`:l.paidCard?'<span class="mut">✓ paid a card</span>':`<button class="btn sm" data-st="for" data-co="gd" data-id="${esc(l.id)}">For GLO</button> <button class="btn sm" data-st="for" data-co="ccf" data-id="${esc(l.id)}">For Candid</button>`;
  return`<tr><td class="nw">${fmtD(l.date)}</td><td>${esc(l.desc)}<div class="sm mut">··${esc(l.last4)}</div></td><td class="r nw">${l.dir==='in'?'+ ':''}${rs(l.amt)}</td><td>${act}</td></tr>`}
function ownPart(){if(!isOwner())return'';const A=own().filter(x=>x.t==='line').sort((a,b)=>String(b.date).localeCompare(String(a.date))||b.id.localeCompare(a.id)),q=ui.q.trim().toLowerCase(),L=A.filter(l=>!q||(l.desc+' '+l.amt+' '+l.last4+' '+l.date).toLowerCase().includes(q)),st=own().filter(x=>x.t==='stmt').sort((a,b)=>String(b.to).localeCompare(String(a.to)));
  return`<div class="card" style="margin-top:12px"><h3 style="margin-top:0">Your own cards and accounts</h3><p class="sm mut">Only you see this part. If something was for a company, press its name: that one line goes into the company's expenses as paid by the owner.</p>
  ${A.length?`<input id="stq" type="search" placeholder="Search: shop or amount" value="${esc(ui.q)}"><table class="stack" style="margin-top:8px"><thead><tr><th>Date</th><th>What</th><th class="r">Amount</th><th>Was it for a company?</th></tr></thead><tbody id="stl">${rows(L)}</tbody></table>`:'<p class="mut">No personal statement yet. Drop one in the Inbox.</p>'}
  ${st.length?`<h4>Statements</h4>${st.map(x=>`<div class="row" style="padding:8px 0;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap"><span style="flex:1 1 220px"><b>${esc(lbl(x))}</b><div class="sm mut">${fmtD(x.from)} – ${fmtD(x.to)} · ${x.lines} lines${x.note&&x.kind!=='card'?' · '+esc(x.note):''}</div></span>${openB(x)}<button class="lnk sm" data-st="rm" data-id="${esc(x.id)}">Remove</button></div>`).join('')}`:''}</div>`}
const rows=L=>L.slice(0,ui.all?2000:60).map(lineRow).join('')+(L.length>60&&!ui.all?`<tr><td colspan="4"><button class="lnk" data-st="all">Show all ${L.length}</button></td></tr>`:'')||'<tr><td colspan="4" class="mut">No line matches.</td></tr>';
function coLines(){const L=(S.bank||[]).filter(b=>b.kind==='card').sort((a,b)=>String(b.date).localeCompare(String(a.date)));if(!L.length)return'';
  return`<div class="card" style="margin-top:12px"><h3 style="margin-top:0">Company card lines</h3><table class="stack"><thead><tr><th>Date</th><th>What</th><th class="r">Amount</th><th>Bill</th></tr></thead><tbody>${L.slice(0,100).map(b=>{const E=billsOf({...b,in:'bank'}).map(i=>S.expenses.find(e=>e.id===i)).filter(Boolean);return`<tr><td class="nw">${fmtD(b.date)}</td><td>${esc(b.desc)}<div class="sm mut">··${esc(b.acct)} · ${esc(coN[b.co]||'')}</div></td><td class="r nw">${b.dir==='in'?'+ ':''}${rs(b.amt)}</td><td>${b.dir==='in'?'<span class="mut">money in</span>':E.map(e=>`<button class="lnk" data-a="editbill" data-id="${esc(e.id)}">✓ ${esc(supName(e.sup)||e.cat||'Bill')}</button>`).join(' ')||`<button class="btn sm" data-a="bklink" data-id="${esc(b.id)}">Link bill</button>`}</td></tr>`}).join('')}</tbody></table>${L.length>100?'<p class="sm mut">Older lines: Money → Bank.</p>':''}</div>`}
function page(){const C=toPay().sort((a,b)=>(isPaid(a)?1:0)-(isPaid(b)?1:0)||String(a.dueDate||'9').localeCompare(String(b.dueDate||'9')));
  return`${waitBox()}<div class="row" style="margin-bottom:10px"><h3 style="margin:0">Cards to pay</h3><span class="sp"></span><button class="btn sm" data-ib="go">Drop a statement in the Inbox</button>${isOwner()?'<button class="btn sm" data-st="set">Statement passwords</button>':''}</div>
  ${C.length?`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;margin-bottom:12px">${C.map(cardBox).join('')}</div><p class="sm mut">The app does not pay anything. Pay in your bank's app; the payment is matched here when the bank statement comes, or press "I paid it".</p>`:'<p class="mut">No card statement yet.</p>'}
  ${matchCard()}${coLines()}${ownPart()}`}

/* ---------- waiting ones (Inbox and Cards) ---------- */
const waiting=()=>[...own().filter(x=>x.t==='wait'),...(S.inbox||[]).filter(x=>x.status==='locked')];
function waitBox(){if(!on())return'';const W=waiting();if(!W.length)return'';
  return`<div class="card" style="margin-bottom:14px"><h3 style="margin-top:0">Locked statements (${W.length})</h3>${W.map(x=>`<div class="row" style="padding:10px 0;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap"><span style="flex:1 1 240px"><b>${esc(f0(x).name||'Statement')}</b><div class="sm" style="color:var(--red)">${esc(x.why||x.err||WHY.locked)}</div><div class="sm mut">${fmtDT(x.ts)}${x.t?' · only you see this one':''}</div></span>${isOwner()?'<button class="btn sm pri" data-st="set">Type the password</button>':''}<button class="btn sm" data-st="again" data-id="${esc(x.id)}">Try again</button><button class="lnk sm" data-st="drop" data-id="${esc(x.id)}">Remove</button></div>`).join('')}${isOwner()?'':'<p class="sm mut">The owner adds the password in Settings. Then this statement opens by itself.</p>'}</div>`}

/* ---------- Settings → Statement passwords (owner only) ---------- */
let A=null,Aerr='',Aof='';
async function load(){if(!on()||!isOwner())return;const p=me().id;try{A=(await ask('me')).list;Aerr=''}catch(e){A=null;Aerr=e.message}Aof=p;X.render()}
function settings(){if(!isOwner())return'';const o=X.set().stmtOpen;if(o&&Aof!==me().id){Aof=me().id;A=null;Aerr='';load()}
  return`<div class="card" id="stset" style="margin-top:12px"><h3 style="margin-top:0">Statement passwords</h3><label class="ck"><input type="checkbox" data-stset="stmtOpen" ${o?'checked':''}> Open locked bank and card statements by themselves</label>
  ${o?`<p class="sm mut">Type each password once. It is locked on the server and no screen shows it again, not even to you. Accounts can open company statements; Personal ones are only for you.</p>
  ${Aerr?`<p class="sm" style="color:var(--red)">${esc(Aerr)} <button class="lnk" data-st="load">Try again</button></p>`:!A?'<p class="sm mut">Loading…</p>':A.map(a=>`<div class="row" style="padding:10px 0;border-top:1px solid var(--line);gap:8px;flex-wrap:wrap"><span style="flex:1 1 240px"><b>${esc(a.label)}</b> ··${esc(a.last4)}<div class="sm mut">${esc(a.bank)} · ${a.kind==='card'?'card':'bank account'} · ${esc(coN[a.co])}</div><div class="sm mut">Password saved ${fmtD(String(a.at).slice(0,10))} · ${a.used?'last opened a statement '+fmtD(String(a.used).slice(0,10)):'not used yet'}</div></span><button class="btn sm" data-st="edit" data-id="${esc(a.id)}">Change</button><button class="lnk sm" data-st="del" data-id="${esc(a.id)}">Remove</button></div>`).join('')||'<p class="sm">No account yet.</p>'}
  ${A?'<div class="row" style="margin-top:10px"><button class="btn pri" data-st="edit">+ Add account or card</button></div>':''}`:'<p class="sm mut">Switched off. Nothing changes in the Inbox until you tick it.</p>'}</div>`}
function form(id){const a=(A||[]).find(x=>x.id===id)||{kind:'bank',co:'gd',bank:'HNB'},op=(L,v)=>L.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('');
  modal(`<h2>${id?'Change '+esc(a.label):'Add account or card'}</h2><form id="stpwf" autocomplete="off"><div class="g2"><label>Name<input name="label" maxlength="60" required value="${esc(a.label||'')}" placeholder="For example: HNB Visa"></label><label>Bank<input name="bank" maxlength="40" value="${esc(a.bank||'')}"></label>
  <label>Type<select name="kind">${op([['bank','Bank account'],['card','Card']],a.kind)}</select></label><label>Last 4 digits<input name="last4" inputmode="numeric" pattern="\\d{4}" maxlength="4" required value="${esc(a.last4||'')}"></label>
  <label>Whose is it?<select name="co">${op([['gd','GLO DIGITAL'],['ccf','Candid Cine Frame'],['me','Personal (only you see it)']],a.co)}</select></label>
  <label>${id?'New password (empty = keep the present one)':'Password of the statement'}<input name="pass" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" ${id?'':'required'}></label></div>
  <p class="sm mut">${id?'The old password is kept for older statements. ':''}After you press Save, statements that are waiting are tried again.</p><p class="sm" id="ste" role="alert" style="color:var(--red)"></p><div class="row end"><button class="btn" type="button" data-a="close">Cancel</button><button class="btn pri">Save</button></div></form>`);
  $('#stpwf').onsubmit=async e=>{e.preventDefault();const F=e.target,v=Object.fromEntries(new FormData(F)),b=F.querySelector('.pri');b.disabled=true;$('#ste').textContent='';
    try{await ask('save',{...v,...(id?{id}:{})});F.reset();closeModal();toast('Saved. The password is locked on the server.');await load();if(v.pass&&waiting().length)await again()}
    catch(x){b.disabled=false;if($('#ste'))$('#ste').textContent=x.message;if(x.code==='signin'&&X.pinAgain)X.pinAgain(()=>form(id))}finally{v.pass=''}}}

/* ---------- a personal line that was for a company ---------- */
function forCo(id,co){const l=own().find(x=>x.id===id);if(!l)return;
  modal(`<h2>For ${coN[co]}</h2><p><b>${rs(l.amt)}</b> · ${fmtD(l.date)} · ${esc(l.desc)}</p><label>What was it?<select id="stc"><option value="">Choose</option>${(X.set().expCats||[]).map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label>Note<input id="stn" value="${esc(l.desc)}"></label><p class="sm mut">It goes into the expenses of ${coN[co]} as paid by the owner. Accounts sees this one line, not your statement.</p><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="stadd">Add to expenses</button></div>`);
  $('#stadd').onclick=async()=>{const cat=$('#stc').value;if(!cat)return toast('Choose what it was');const eid=uid(),note=$('#stn').value.trim();closeModal();
    if(await put('expenses',eid,{company:co,paidBy:co,date:l.date,ts:nowISO(),sup:'',cat,amt:l.amt,from:'Owner',status:'paid',paidDate:l.date,note,files:[],by:me().id,own:l.id})===false)return;
    await put('owner',l.id,{...recOf({...l,in:'owner'}),exp:eid});toast('Added to '+coN[co]);X.render()}}
async function removeOwn(id){const L=own().filter(x=>x.t==='line'&&x.stmt===id);if(L.some(l=>l.exp||(l.exps||[]).length||l.paidCard))return toast('Some of its lines were already used. Undo those first.');
  const c=own().find(x=>x.id===id);if(c&&c.paid&&c.paid.line)return toast('A bank payment is matched with it. Press Undo paid first.');for(const l of L)await put('owner',l.id,null);await put('owner',id,null);toast('Removed. You can drop it again.');X.render()}
function paidForm(id,coll){const c=(coll==='bankstmts'?S.bankstmts:S.owner).find(x=>x.id===id);if(!c)return;
  modal(`<h2>I paid this card</h2><p>${esc(lbl({...c,last4:c.last4||c.acct}))}</p><div class="g2"><label>Amount (Rs.)<input id="stpa" inputmode="decimal" value="${esc(c.due??'')}"></label><label>Date<input id="stpd" type="date" value="${todayK()}"></label></div><p class="sm mut">This only marks it in the app. It does not pay the bank.</p><div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="stpg">Save</button></div>`);
  $('#stpg').onclick=async()=>{const amt=num($('#stpa').value.replace(/,/g,'')),date=$('#stpd').value;if(!(amt>0)||!date)return toast('Type the amount and the date');closeModal();await put(coll,id,{...c,paid:{date,amt,hand:true}});toast('Marked as paid');X.render()}}
async function unpaid(id,coll){const c=(coll==='bankstmts'?S.bankstmts:S.owner).find(x=>x.id===id);if(!c||!c.paid)return;const p=c.paid;
  if(p.line){const l=(p.in==='bank'?S.bank:S.owner||[]).find(x=>x.id===p.line);if(l){const{paidCard,cat,refLabel,by2,ts2,...r}=l;await put(p.in,p.line,p.in==='bank'?{...r,status:'stmt'}:{...r,...(cat?{cat}:{})})}}
  await put(coll,id,{...c,paid:null});X.render()}

/* ---------- Needs you ---------- */
function needs(){if(!on())return[];const out=[],W=waiting().length;
  if(W)out.push({icon:'🔒',title:`${W} statement${W>1?'s are':' is'} locked`,detail:'No saved password opens '+(W>1?'them':'it'),btn:`<button class="btn sm pri" data-st="go">Open</button>`});
  for(const c of toPay())if(!isPaid(c)&&left(c)!=null&&left(c)<=7)out.push({icon:'💳',title:`Pay ${lbl(c)}: ${rs(c.due)}`,detail:`By ${fmtD(c.dueDate)}, ${when(c)}`,btn:`<button class="btn sm pri" data-st="go">Open</button>`});
  return out}
(function hook(){if(window.DASH&&DASH.source){DASH.source('gd',needs);DASH.source('ccf',needs)}else setTimeout(hook,500)})();

/* ---------- events ---------- */
const sure=(b,f)=>{if(b.dataset.c)return f();b.dataset.c=1;b.textContent='Tap again to remove';setTimeout(()=>{if(b.isConnected){delete b.dataset.c;b.textContent='Remove'}},4000)};
document.addEventListener('click',e=>{const p=e.target.closest&&e.target.closest('[data-stpick]');if(p){if(choose.ok)choose.ok(p.dataset.stpick);return}
  const b=e.target.closest&&e.target.closest('[data-st]');if(!b)return;e.preventDefault();const d=b.dataset,id=d.id;
  ({go:()=>X.goTab('money','cards'),set:()=>{X.goTab('settings','studio');setTimeout(()=>{const c=$('#stset');if(c)c.scrollIntoView({block:'start'})},200)},load,edit:()=>form(id),again:()=>again(id),ok:()=>accept(+d.i),no:()=>refuse(+d.i),
    view:()=>/locked/.test(d.t)?view(d.ref,d.n):X.viewFile(d.ref,d.t),paid:()=>paidForm(id,d.in),unpaid:()=>unpaid(id,d.in),for:()=>forCo(id,d.co),all:()=>{ui.all=true;X.render()},rm:()=>sure(b,()=>removeOwn(id)),
    del:()=>sure(b,async()=>{try{await ask('remove',{id});toast('Removed. Statements that were read stay in the app.');load()}catch(x){toast(x.message)}}),
    drop:()=>sure(b,async()=>{await put(own().some(x=>x.id===id)?'owner':'inbox',id,null);toast('Removed');X.render()}),
    back:async()=>{const l=own().find(x=>x.id===id);if(!l)return;if(S.expenses.some(x=>x.id===l.exp)&&await put('expenses',l.exp,null)===false)return;const{exp,id:_,...r}=l;await put('owner',id,r);toast('Taken out of the expenses');X.render()},
    unbill:async()=>{const l=own().find(x=>x.id===id);if(!l)return;for(const i of l.exps||[]){const x=S.expenses.find(y=>y.id===i);if(x&&x.own===id){const{own:_o,paidDate:_d,...r}=x;if(await put('expenses',i,{...r,status:'unpaid',from:''})===false)return}}const{exps,id:_,...r}=l;await put('owner',id,r);X.render()}})[d.st]?.()});
document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.stset;if(k&&isOwner()){X.saveSet({[k]:e.target.checked});Aof='';toast('Saved');setTimeout(()=>X.render(),150)}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='stq'){ui.q=e.target.value;const q=ui.q.trim().toLowerCase(),L=own().filter(x=>x.t==='line').sort((a,b)=>String(b.date).localeCompare(String(a.date))||b.id.localeCompare(a.id)).filter(l=>!q||(l.desc+' '+l.amt+' '+l.last4+' '+l.date).toLowerCase().includes(q));if($('#stl'))$('#stl').innerHTML=rows(L)}});
const api={door,on,catchIt,take,again,plain,view,isLk,page,waitBox,settings,matches,needs,count:()=>on()?waiting().length:0,fail};return api})();
