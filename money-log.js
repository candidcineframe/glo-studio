/* Money records (owner's playbook R3, R4, R6, R8; 25 Dec 2026).
   window.MLOG: lock on paid supplier bills and payments, messages to the owner when somebody else changes money, the owner's
   Money → Changes page (old and new values, Put back) and the lists behind totals (data-ln).
   The rules here are the same as in setup-money-log.sql, which enforces them: change both together. Loaded after app.js. */
window.MLOG=(()=>{
const X=window.GLOAPP;const {S,Store,put,CO,esc,rs,num,sum,modal,closeModal,toast,fmtD,fmtDT,todayK,nowISO,monL,mkey,dkey,sname,supName,isOwner,isMgr,fileBtns,ui,schedule,tellOwner,oBal,render}=X;
const me=()=>X.me()||{},co=k=>k==='ccf'?'Candid Cine Frame':'GLO DIGITAL';
const $=s=>document.querySelector(s);

/* ---------- lock ---------- */
const KEYS=['amt','sup','company','paidBy','date','invNo','cat','status','from','payId','bankLine','bills','method','ref'];
const empty=v=>v==null||v===''||(Array.isArray(v)&&!v.length);
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const changed=(o,n)=>KEYS.filter(k=>!empty(o[k])&&!same(typeof o[k]==='number'?num(o[k]):o[k],typeof o[k]==='number'?num(n[k]):n[k]));
function locked(coll,d){if(!d||d.open)return false;if(coll==='expenses')return d.status==='paid'||!empty(d.payId)||!empty(d.bankLine);return coll==='payments'&&!empty(d.bills)}
const pays=id=>S.payments.filter(p=>(p.bills||[]).includes(id)),lines=e=>S.bank.filter(b=>(b.exps||[]).includes(e.id)||b.id===e.bankLine);
/* '' or the reason this save is refused */
function refuse(coll,was,d){if(!was||(coll!=='expenses'&&coll!=='payments'))return'';
  if(d===null){
    if(coll==='expenses'&&(pays(was.id).length||lines(was).length))return'A payment or a bank line belongs to this bill. Take that off first.';
    if(coll==='payments'&&S.expenses.some(e=>e.payId===was.id))return'This payment still covers bills. Open it and use Take back.';
    return!isOwner()&&locked(coll,was)?'🔒 Paid, so it is locked. Only the owner can delete it.':''}
  if(isOwner())return'';
  if(d.open&&!same(d.open,was.open))return'🔒 Only the owner can unlock it.';
  return locked(coll,was)&&changed(was,d).length?'🔒 Paid, so it is locked. Only the owner can change it.':''}

/* ---------- messages to the owner ---------- */
const N={amt:'amount',sup:'supplier',company:'belongs to',paidBy:'paid by',date:'date',invNo:'bill no.',cat:'category',status:'status',from:'paid from',payId:'payment',bankLine:'bank line',bills:'bills covered',method:'method',ref:'receipt no.',total:'total',disc:'discount',sub:'before discount',pays:'payments',vch:'voucher',note:'note',due:'due date',files:'files',counted:'counted cash',cardSettled:'card machine total',open:'unlocked',ask:'asked to unlock',purpose:'purpose',spent:'spent',returned:'returned',cost:'cost',by:'entered by',type:'type',paidDate:'paid on',bankDate:'bank date',desc:'details',credit:'paid',debit:'bill'};
function show(k,v){if(empty(v))return'empty';if(k==='sup')return supName(v)||String(v);if(k==='company'||k==='paidBy')return co(v);if(k==='by')return sname(v);
  if(k==='open'||k==='ask')return v&&v.by?sname(v.by):'yes';
  if(k==='pays')return(Array.isArray(v)?v:[]).map(p=>rs(p.amt)+(p.method?' '+p.method:'')).join(' + ')||'none';
  if(k==='disc'||k==='vch')return rs(v.amt!=null?v.amt:v);if(k==='files'||k==='bills')return v.length+(k==='files'?' file':' bill')+(v.length>1?'s':'');
  if(k==='payId'||k==='bankLine')return'linked';if(/^(amt|total|sub|counted|cardSettled|spent|returned|cost|debit|credit|gross|net|basic)$/.test(k))return rs(v);
  if(/^\d{4}-\d\d-\d\d$/.test(v))return fmtD(v);if(typeof v==='object'){const t=JSON.stringify(v);return t.length>90?(Array.isArray(v)?v.length+' lines':Object.keys(v).length+' details'):t}return String(v).slice(0,90)}
const LB={expenses:'bill',payments:'payment to a supplier',cash:'cash record',cashouts:'cash out',refunds:'refund',advances:'salary advance',exp:'Candid Cine Frame expense',aus:'Austriya line',orders:'customer bill',bank:'bank line',cheques:'cheque',payroll:'payroll',fines:'fine',assets:'asset',money:'job money',pay:'pay line'};
const nm=(coll,d)=>[d.no,supName(d.sup)||(coll==='exp'?d.sup:''),d.invNo?'#'+d.invNo:'',!d.sup&&!d.no?d.cat||d.desc||d.purpose||d.note||({deposit:'bank deposit',owner_take:'owner took',owner_return:'owner returned',float:'opening cash',close:'day close'})[d.type]:''].filter(Boolean).join(' ')||(d.date?fmtD(d.date):'');
const TELL=['expenses','payments','cash','cashouts','advances','exp','aus'];
function tell(coll,was,d){if(isOwner()||!TELL.includes(coll))return;
  if(!was){if(coll==='payments')tellOwner(`recorded a payment · ${nm(coll,d)} · ${rs(d.amt)}${(d.bills||[]).length?` · covers ${d.bills.length} bill${d.bills.length>1?'s':''}`:''}`);
    else if(coll==='exp'||coll==='aus')tellOwner(`added a ${LB[coll]} · ${nm(coll,d)} · ${rs(d.amt||d.debit||d.credit)}`);return}
  if(d===null){if(coll==='cash'&&was.fromClose)return;return tellOwner(`deleted a ${LB[coll]} · ${nm(coll,was)} · ${rs(was.amt||was.debit||was.credit)}. It is kept in Money → Changes.`)}
  if(d.ask&&!was.ask)return tellOwner(`asks you to unlock a paid bill · ${nm(coll,was)} · ${rs(was.amt)}${d.ask.why?' · '+d.ask.why:''}`);
  if(coll==='cashouts'&&was.status!==d.status||d.payId&&!was.payId)return;
  const C=(coll==='cash'?['amt','date','type','counted','cardSettled']:[...KEYS,'debit','credit']).filter(k=>!same(was[k]??'',d[k]??''));if(!C.length)return;
  tellOwner(`changed a ${LB[coll]} · ${nm(coll,was)}: ${C.map(k=>`${N[k]} ${show(k,was[k])} → ${show(k,d[k])}`).join(', ')}`)}

/* ---------- the log ---------- */
/* On the server a trigger writes it (setup-money-log.sql). A copy without a server (tests, test copy) keeps its own here. */
const LK='gloMoneyLog',NOT=['log','readTs','rcpt','chk','dchk','ts','id'];
function local(c,coll,id,was,d){if(Store.mode==='supabase'||(!LB[coll]&&!coll.startsWith('pay/')))return;let o=null,n=null;
  if(!was){if(coll==='orders'||coll==='bank')return;n={};for(const k of['amt','total','status','sup','date','type','from','method','cost'])if(d[k]!==undefined)n[k]=d[k]}
  else if(d===null){o={...was};delete o.id}
  else{const ks=coll==='orders'?['total','sub','disc','vch','pays',...(was.status==='cancelled'||d.status==='cancelled'?['status']:[])]:[...new Set([...Object.keys(was),...Object.keys(d)])].filter(k=>!NOT.includes(k));o={};n={};for(const k of ks)if(!same(was[k],d[k])){if(was[k]!==undefined)o[k]=was[k];if(d[k]!==undefined)n[k]=d[k]}if(!Object.keys(o).length&&!Object.keys(n).length)return}
  let L=[];try{L=JSON.parse(localStorage.getItem(LK)||'[]')}catch(e){}const x=d||was;
  L.push({id:Date.now()+Math.random(),ts:nowISO(),co:c,coll:`co/${c}/${coll}`,rec:id,act:!was?'add':d===null?'delete':'edit',who:(isOwner()?'owner|':isMgr()?'manager|':'staff|')+(me().id||''),label:String(x.no||x.invNo||x.name||x.desc||x.purpose||x.cat||x.note||x.date||''),old:o,new:n});
  try{localStorage.setItem(LK,JSON.stringify(L.slice(-800)))}catch(e){}}
const st={rows:null,key:'',busy:false,err:'',q:'',day:''};
async function get(rec){if(Store.mode!=='supabase'){let L=[];try{L=JSON.parse(localStorage.getItem(LK)||'[]')}catch(e){}return L.reverse().filter(r=>(!rec||r.rec===rec)&&(rec||dkey(r.ts).startsWith(st.day||ui.month)))}
  let q=Store.sb.from('money_log').select('*').order('id',{ascending:false}).limit(1000);
  if(rec)q=q.eq('rec',rec);else{const a=st.day?new Date(st.day+'T00:00:00'):new Date(ui.month+'-01T00:00:00'),b=new Date(a);if(st.day)b.setDate(b.getDate()+1);else b.setMonth(b.getMonth()+1);q=q.gte('ts',a.toISOString()).lt('ts',b.toISOString())}
  const {data,error}=await q;if(error)throw error;return data}
const kind=r=>String(r.coll).split('/')[2],curOf=r=>r.coll.startsWith('co/gd/')?(S[kind(r)]||[]).find(x=>x.id===r.rec):null;
function whoOf(r){const[l,i]=String(r.who||'').split('|');if(l==='system')return'System or Claude';if(!i)return'nobody signed in';return i==='vasanth'||i==='owner'?'Vasanth':sname(i)!=='—'?sname(i):window.CCF&&CCF.x.tname(i)||i}
function nameOf(r){const d={...(r.old||{}),...(r.new||{}),...(curOf(r)||{})},c=kind(r);if(c==='money'){const j=window.CCF&&CCF.jobs().find(x=>x.id===r.rec);return j?'job '+j.no:'job '+r.rec}return nm(c,d)||r.label||''}
function what(r){const o=r.old||{},n=r.new||{};if(r.act==='add')return rs(n.amt??n.total??n.counted??n.cost??0);if(r.act==='delete')return rs(o.amt??o.total??o.debit??o.cost??0);
  return[...new Set([...Object.keys(o),...Object.keys(n)])].map(k=>`<div>${esc(N[k]||k)}: <span class="mut">${esc(show(k,o[k]))}</span> → <b>${esc(show(k,n[k]))}</b></div>`).join('')}
const canBack=r=>r.act==='delete'&&r.coll.startsWith('co/gd/')&&Array.isArray(S[kind(r)])&&!curOf(r);
const OPENS={expenses:'editbill',payments:'pmopen',orders:'order'};
function row(r,full){const c=kind(r),cur=curOf(r),op=cur&&OPENS[c];
  return`<tr><td class="nw">${fmtDT(r.ts)}</td><td>${esc(whoOf(r))}</td>${full?`<td><b>${{add:'Added',edit:'Changed',delete:'Deleted'}[r.act]}</b> ${esc(LB[c]||c)}${r.co==='ccf'&&!/^(exp|aus)$/.test(c)?' · CCF':''}<div class="sm">${op?`<button class="lnk" data-a="${op}" data-id="${esc(r.rec)}">${esc(nameOf(r)||'open')}</button>`:esc(nameOf(r))}</div></td>`:`<td>${{add:'Added',edit:'Changed',delete:'Deleted'}[r.act]}</td>`}<td class="sm">${what(r)}${canBack(r)?` <button class="btn sm" style="margin-left:8px" data-ml="back" data-v="${esc(r.id)}">Put back</button>`:''}</td></tr>`}
function view(){if(!isOwner())return'<p class="mut">Only the owner can see this.</p>';
  const key=(st.day||ui.month)+'';if(st.key!==key){st.key=key;st.rows=null}
  if(!st.rows&&!st.busy){st.busy=true;get().then(L=>{st.rows=L;st.err=''}).catch(e=>{st.rows=[];st.err=e.message||String(e)}).finally(()=>{st.busy=false;schedule()})}
  const q=st.q.trim().toLowerCase(),L=(st.rows||[]).filter(r=>!q||[whoOf(r),LB[kind(r)],nameOf(r),r.label,r.act,what(r)].join(' ').toLowerCase().includes(q));
  return`<div class="row" style="margin-bottom:10px">${X.monthPick()}<input type="date" data-mli="day" value="${esc(st.day)}" style="max-width:170px" aria-label="One day"><input type="search" data-mli="q" value="${esc(st.q)}" placeholder="Search: name, bill no., amount" style="flex:1 1 200px" aria-label="Search the changes"><button class="btn" data-ml="again">Refresh</button></div>
  <p class="sm mut">Every change to money: who, when, before and after. Only you see this page. Nobody can clear it.</p>
  ${st.err?`<div class="empty">${/money_log|schema cache/i.test(st.err)?'The record of changes starts when its database step is done.':'Could not load: '+esc(st.err)}</div>`:!st.rows?'<p class="mut">Loading…</p>':L.length?`<table class="stack"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Before and after</th></tr></thead><tbody>${L.slice(0,400).map(r=>row(r,true)).join('')}</tbody></table>${L.length>400?`<p class="sm mut">The newest 400 of ${L.length}. Choose a day or search for the others.</p>`:''}`:'<div class="empty">No changes here.</div>'}`}
async function back(id,b){const r=(st.rows||[]).find(x=>String(x.id)===String(id));if(!r||!canBack(r)||b.disabled)return;b.disabled=true;await put(kind(r),r.rec,r.old);toast('Put back ✓');st.rows=null;schedule()}

/* ---------- on the bill and the payment ---------- */
function billTop(e){if(!e.id)return'';
  const lk=locked('expenses',e),own=isOwner(),P=pays(e.id),B=lines(e);
  return`${lk?`<div class="mlk"><b>🔒 Paid, so it is locked.</b> You can still add a note or a file.${own?`<div class="row"><button class="btn sm" data-ml="unlock" data-v="${esc(e.id)}">Unlock to change</button></div>`:e.ask?`<div class="sm">Vasanth was asked to unlock it (${esc(sname(e.ask.by))}, ${fmtDT(e.ask.ts)}).</div>`:`<div class="row" style="flex-wrap:nowrap"><input id="mlwhy" placeholder="What is wrong?" aria-label="What is wrong"><button class="btn sm" data-ml="ask" data-v="${esc(e.id)}">Ask to unlock</button></div>`}</div>`
    :e.open?`<div class="mlk"><b>Unlocked by ${esc(sname(e.open.by))}.</b> It locks again after the next change.${own?` <button class="lnk" data-ml="lock" data-v="${esc(e.id)}">Lock now</button>`:''}</div>`:''}
  ${own&&(P.length||B.length)?`<div class="row sm" style="margin:6px 0">${P.map(p=>`<button class="btn sm" data-a="pmopen" data-id="${esc(p.id)}">Open the payment</button>`).join('')}${B.length?`<button class="btn sm" data-ml="unbank" data-v="${esc(e.id)}">Take off the bank line</button>`:''}</div>`:''}`}
const hist=e=>isOwner()&&e.id?`<details class="sm" data-mlh="${esc(e.id)}" style="margin-top:8px"><summary>Changes to this record</summary><div>Loading…</div></details>`:'';
document.addEventListener('toggle',async e=>{const d=e.target;if(!d.dataset||!d.dataset.mlh||!d.open||d.dataset.got)return;d.dataset.got=1;const box=d.querySelector('div');
  try{const L=await get(d.dataset.mlh);box.innerHTML=L.length?`<table class="stack"><tbody>${L.map(r=>row(r)).join('')}</tbody></table>`:'<p class="mut">No change recorded.</p>'}catch(x){box.textContent='Could not load: '+(x.message||x)}},true);
/* a locked bill: everything but the note and the files is closed */
function shut(e){if(!locked('expenses',e))return;for(const i of document.querySelectorAll('#sheet input,#sheet select'))if(!['xn','xf','mlwhy'].includes(i.id))i.disabled=true}
const bill=id=>S.expenses.find(e=>e.id===id);
const without=(d,...k)=>{const o={...d};for(const x of k)delete o[x];return o};
async function unbank(id){const e=bill(id);if(!e)return;for(const b of lines(e))await put('bank',b.id,{...b,exps:(b.exps||[]).filter(x=>x!==id)});
  const was=e.payId?{}:{status:'unpaid',from:''};await put('expenses',id,{...without(e,'bankLine','bankDate',...(e.payId?[]:['paidDate','open'])),...was});closeModal();toast('Bank line taken off'+(e.payId?'':'. The bill is unpaid again.'))}
function payment(id){const p=S.payments.find(x=>x.id===id);if(!p)return;const B=(p.bills||[]).map(bill).filter(Boolean),b=sum(B,e=>num(e.amt));
  modal(`<h2>Payment · ${esc(supName(p.sup)||p.cat||'')}</h2><p><b>${rs(p.amt)}</b> · ${fmtD(p.date)} · ${esc(p.method||'')}${p.ref?' · receipt '+esc(p.ref):''} ${fileBtns(p.files)}</p>${p.note?`<p class="sm mut">${esc(p.note)}</p>`:''}
  <h3>Bills it covers (${B.length})</h3>${B.map(e=>line({t:(e.invNo?'#'+e.invNo+' · ':'')+(e.note||e.cat||''),s:fmtD(e.date),amt:e.amt,a:'editbill',id:e.id})).join('')||'<p class="mut">None.</p>'}${B.length&&Math.abs(b-num(p.amt))>1?`<p class="sm">The bills add up to ${rs(b)}, ${rs(Math.abs(b-num(p.amt)))} ${b>num(p.amt)?'more':'less'} than the payment.</p>`:''}
  ${hist(p)}<div class="row end" style="margin-top:8px">${isOwner()||!B.length&&isMgr()?`<button class="btn" data-ml="takeback" data-v="${esc(id)}">Take back this payment</button>`:''}<button class="btn" data-a="close">Close</button></div>`)}
/* the bills become unpaid again first, then the payment goes (the server refuses it the other way round) */
async function takeBack(id){const p=S.payments.find(x=>x.id===id);if(!p)return;const B=S.expenses.filter(e=>e.payId===id||(p.bills||[]).includes(e.id));
  for(const e of B){const bk=lines(e).length;await put('expenses',e.id,{...without(e,'payId','open',...(bk?[]:['paidDate'])),...(bk?{}:{status:'unpaid',from:''})})}
  await put('payments',id,null);closeModal();toast(`Payment taken back${B.length?` · ${B.length} bill${B.length>1?'s are':' is'} open again`:''}`)}
function needs(){const L=S.expenses.filter(e=>e.ask&&locked('expenses',e));return L.map(e=>({icon:'🔒',title:`Unlock a paid bill? ${nm('expenses',e)} ${rs(e.amt)}`,detail:sname(e.ask.by)+(e.ask.why?': '+e.ask.why:''),btn:`<button class="btn sm pri" data-a="editbill" data-id="${esc(e.id)}">Open</button>`}))}

/* ---------- the lines behind a total: <div class="tile"${MLOG.ln('key','value')}> ---------- */
const ln=(k,v='')=>` role="button" tabindex="0" data-ln="${k}" data-v="${esc(v)}" style="cursor:pointer"`;
const line=x=>`<${x.a||x.attr?'button':'div'} class="nrt nrow"${x.a?` data-a="${x.a}" data-id="${esc(x.id)}"`:x.attr||''}><span style="text-align:left"><b>${esc(x.t||'')}</b>${x.s?` <span class="mut">· ${esc(x.s)}</span>`:''}</span><span class="sp"></span><b>${typeof x.amt==='number'||x.amt!=null&&!isNaN(x.amt)?rs(x.amt):esc(x.amt||'')}</b></${x.a||x.attr?'button':'div'}>`;
const oL=(o,amt=o.total)=>({t:o.no,s:[o.name||'Walk-in',fmtDT(o.ts)].join(' · '),amt,a:'order',id:o.id}),eL=e=>({t:supName(e.sup)||e.cat||'Bill',s:[fmtD(e.date),e.invNo?'#'+e.invNo:'',e.note].filter(Boolean).join(' · ').slice(0,110),amt:e.amt,a:'editbill',id:e.id});
const cL=c=>({t:({deposit:'Bank deposit',owner_take:'Owner took',owner_return:'Owner returned',float:'Opening cash',close:'Day close'})[c.type]||c.type,s:[fmtD(c.date),c.note].filter(Boolean).join(' · '),amt:c.amt??c.cardSettled});
const newest=L=>L.slice().sort((a,b)=>String(b.ts||b.date).localeCompare(String(a.ts||a.date)));
const mBills=m=>S.expenses.filter(e=>String(e.date).startsWith(m)&&(e.company||CO)===CO),mOrd=m=>S.orders.filter(o=>o.status!=='cancelled'&&mkey(o.ts)===m);
const go=(t,g,l,s='')=>({t:l,s,amt:'Open',attr:` data-db="go" data-v="${t}" data-g="${g}"`});
const LN={
  take(v){const[d,m]=v.split('|');return{t:`${m||'Takings'} · ${fmtD(d)}`,L:newest(S.orders.filter(o=>o.status!=='cancelled')).flatMap(o=>(o.pays||[]).filter(p=>!p.pending&&dkey(p.ts)===d&&(!m||(p.method||'')===m)).map(p=>({...oL(o,num(p.amt)),s:[o.name||'Walk-in',p.method,sname(p.by)].join(' · ')})))}},
  drawer(d){return{t:'Paid from the drawer · '+fmtD(d),L:S.expenses.filter(e=>e.date===d&&e.from==='Cash drawer'&&!e.cashout).map(eL)}},
  ccfc(d){const L=window.CCF&&CCF.counterPays?CCF.counterPays(d):[];return{t:'Candid Cine Frame at the counter · '+fmtD(d),L:L.map(p=>({t:p.label||p.desc||p.job||'Job',s:p.method,amt:p.amt}))}},
  outs(d){return{t:'Cash outs · '+fmtD(d),L:S.cashouts.filter(c=>c.date===d).map(c=>({t:c.purpose||'Cash out',s:[sname(c.to),c.status==='open'?'still open':'spent '+rs(c.spent)].join(' · '),amt:c.status==='closed'?num(c.amt)-num(c.returned):c.amt}))}},
  cash(v){const[d,k]=v.split('|');return{t:cL({type:k}).t+' · '+fmtD(d),L:S.cash.filter(c=>c.date===d&&c.type===k).map(cL)}},
  own(k){const A=S.cash.filter(c=>c.type==='owner_take').map(c=>({ts:c.ts||c.date,...cL(c)})),B=[...S.cash.filter(c=>c.type==='owner_return').map(c=>({ts:c.ts||c.date,...cL(c),amt:k==='hold'?-num(c.amt):c.amt})),...S.expenses.filter(e=>e.from==='Owner').map(e=>({ts:e.date,...eL(e),amt:k==='hold'?-num(e.amt):e.amt}))];return{t:{hold:'Owner is holding',take:'Taken by the owner',ret:'Returned, and bills paid by the owner'}[k],L:newest(k==='take'?A:k==='ret'?B:[...A,...B])}},
  btw(v){const[a,b]=v.split('>');return{t:`${co(a)} owes ${co(b)}`,L:newest(S.expenses.filter(e=>e.company===a&&e.paidBy===b)).map(eL)}},
  ccfb(k){const B=window.CCF?CCF.between():[];return{t:{gdHolds:'Candid Cine Frame money held by GLO DIGITAL',gdPaid:'Paid by GLO DIGITAL for Candid Cine Frame',net:'Between the companies'}[k],L:B.filter(x=>k==='net'||x.kind===k).map(x=>({t:x.desc,s:fmtD(x.date),amt:k==='net'&&x.kind==='gdPaid'?-num(x.amt):num(x.amt)}))}},
  sales:m=>({t:'Sales · '+monL(m),L:newest(mOrd(m)).map(o=>oL(o))}),
  cat(v){const[m,c]=v.split('|');return{t:`${c||'All bills'} · ${monL(m)}`,L:newest(mBills(m).filter(e=>!c||c.split('+').includes(e.cat||'Other'))).map(eL)}},
  ref:m=>({t:'Refunds · '+monL(m),L:S.refunds.filter(r=>r.status==='paid'&&mkey(r.paidTs||r.ts)===m).map(r=>({t:r.no,s:r.reason||'',amt:r.amt}))}),
  cost(m){const d=X.plData(m);return{t:'All costs · '+monL(m),L:[...Object.entries(d.by).filter(([c])=>c!=='Renovation & equipment'&&(!d.run||!['Salaries','EPF / ETF'].includes(c))).sort((a,b)=>b[1]-a[1]).map(([c,v])=>({t:c,s:'bills',amt:v,attr:` data-ln="cat" data-v="${esc(m+'|'+c)}"`})),...(d.run?[{t:'Salaries, EPF and ETF',s:'saved payroll',amt:d.staffCost,attr:' data-db="go" data-v="team" data-g="pay"'}]:[]),...(d.cardFee?[{t:'Card machine fees',s:d.cardEst?'part of it estimated':'',amt:Math.round(d.cardFee),attr:' data-db="go" data-v="money" data-g="card"'}]:[])]}},
  profit(m){const d=X.plData(m);return{t:(d.profit<0?'Loss':'Profit')+' · '+monL(m),L:[{t:'Sales',amt:d.sales,attr:` data-ln="sales" data-v="${m}"`},...(d.refunds?[{t:'Refunds',amt:-d.refunds,attr:` data-ln="ref" data-v="${m}"`}]:[]),{t:'All costs',amt:-(d.sales-d.refunds-d.profit),attr:` data-ln="cost" data-v="${m}"`},go('money','pl','Profit & loss page')]}},
  miss(m){const d=X.plData(m);return{t:'Still missing · '+monL(m),L:d.W.map(w=>({t:w,amt:''}))}},
  stock:m=>({t:'Cost of stock used · '+monL(m),L:newest(mOrd(m)).map(o=>oL(o,sum(o.lines,l=>num(l.cost)*l.qty))).filter(x=>x.amt>0)}),
  wait(d){return{t:'Walk-in wait · '+fmtD(d),L:X.waits(d).map(o=>({...oL(o),amt:Math.round((new Date(o.deliveredTs)-new Date(o.ts))/60000)+' min'}))}},
  card:()=>({t:'Card money still to reach the bank',L:newest(S.cash.filter(c=>c.type==='close'&&num(c.cardSettled)>0&&!c.bankRcv)).map(c=>({t:fmtD(c.date),s:'machine total, before the bank fee',amt:c.cardSettled,a:'cardrcv',id:c.id}))}),
  asset:k=>({t:'Assets · '+(k?co(k):'both companies'),L:S.assets.filter(a=>!k||a.company===k).sort((a,b)=>num(b.cost)-num(a.cost)).map(a=>({t:a.name,s:a.date?fmtD(a.date):'',amt:a.cost,a:'asset',id:a.id}))}),
  jobs:k=>({t:{late:'Late',soon:'Due soon',ready:'Ready for pickup',wait:'Waiting selection'}[k],L:X.openOrders().filter(o=>X.urgency(o)===k).map(o=>({...oL(o),s:[o.name||'Walk-in',o.due?'due '+fmtDT(o.due):''].filter(Boolean).join(' · ')}))}),
  leave(v){const[m,sid]=v.split('|'),r=S.roster.find(x=>x.id===m)||{};return{t:`${sname(sid)} · leave in ${monL(m)}`,L:((r.leave||{})[sid]||[]).filter(d=>d.startsWith(m)).sort().map(d=>({t:fmtD(d),s:((r.leaveNotes||{})[sid]||{})[d]||'',amt:''}))}}
};
function list(t,L){const T=L.every(x=>typeof x.amt==='number'||x.amt!==''&&!isNaN(x.amt))&&L.length?sum(L,x=>num(x.amt)):null;
  modal(`<h2>${esc(t)}</h2>${T!=null?`<p class="sm mut">${L.length} line${L.length>1?'s':''} · <b>${rs(T)}</b>. Tap a line to open it.</p>`:''}<div class="mll">${L.slice(0,500).map(line).join('')||'<p class="mut">Nothing here.</p>'}</div>${L.length>500?`<p class="sm mut">The first 500 of ${L.length}.</p>`:''}<div class="row end" style="margin-top:8px"><button class="btn" data-a="close">Close</button></div>`)}

document.addEventListener('click',e=>{
  const l=e.target.closest('[data-ln]');if(l){e.preventDefault();if(!X.me()||!isMgr())return;const f=LN[l.dataset.ln];if(f){const r=f(l.dataset.v||'');list(r.t,r.L)}return}
  const p=e.target.closest('[data-a="pmopen"]');if(p)return payment(p.dataset.id);
  const b=e.target.closest('[data-ml]');if(!b)return;const a=b.dataset.ml,v=b.dataset.v,x=bill(v);
  if(a==='again'){st.rows=null;render();return}
  if(a==='ask'){const w=($('#mlwhy')||{}).value||'';if(!w.trim())return toast('Write what is wrong first');put('expenses',v,{...x,ask:{by:me().id,ts:nowISO(),why:w.trim().slice(0,200)}});closeModal();return toast('Vasanth was asked. You can go on with other work.')}
  if(!isOwner()&&!(a==='takeback'&&isMgr()))return;
  if(a==='unlock'){put('expenses',v,{...without(x,'ask'),open:{by:me().id,ts:nowISO()}});return X.billForm(bill(v))}
  if(a==='lock'){put('expenses',v,without(x,'open'));return X.billForm(bill(v))}
  if(!b.dataset.c&&a!=='back'){b.dataset.c=1;const t=b.textContent;b.textContent='Tap again';setTimeout(()=>{if(b.isConnected){delete b.dataset.c;b.textContent=t}},4000);return}
  if(a==='unbank')unbank(v);if(a==='takeback')takeBack(v);if(a==='back')back(v,b)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('div[data-ln],tr[data-ln]')){e.preventDefault();e.target.click()}});
document.addEventListener('input',e=>{const i=e.target.dataset&&e.target.dataset.mli;if(!i)return;st[i]=e.target.value;if(i==='day')render();else{clearTimeout(st.tm);st.tm=setTimeout(()=>{const p=e.target.selectionStart;render();const n=$('[data-mli="q"]');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(x){}}},350)}});
return{locked,refuse,tell,local,view,needs,billTop,hist,shut,ln,list,payment,LN}})();
