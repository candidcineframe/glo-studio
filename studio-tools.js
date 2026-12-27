/* GLO Studio — activity log (owner only), monthly summary printout, monthly archive & clean-up.
   Loaded after app.js and uses its shared helpers (S, Store, put, me, set, esc, rs, num, fmtD, toast, printDoc, saveFile…).
   Needs setup-v4.sql once in Supabase for the log. */
window.LOGW=(()=>{
const X=window.GLOAPP;const {S,Store,put,set,isOwner,CO,BASE,OPEN,oPaid,oBal,saveFile,devName,$,dkey,fmtD,todayK,nowISO,esc,rs,num,toast,printDoc,schedule}=X;
const Qk='gloLogQ';let q=[];try{q=JSON.parse(localStorage.getItem(Qk)||'[]')}catch(e){q=[]}
let off=false,missing=false,errs=0;const seenErr=new Set();
const ui={rows:null,q:'',day:'',busy:false,arch:null};
const sbOk=()=>Store.mode==='supabase'&&Store.sb&&Store.session;
const saveQ=()=>{try{localStorage.setItem(Qk,JSON.stringify(q.slice(-500)))}catch(e){}};
const who=()=>{try{const me=X.me();return me?me.name:(Store.session?Store.session.user.email:'')}catch(e){return''}};

/* ---------- writing ---------- */
function add(action,detail,co){if(off)return;q.push({ts:new Date().toISOString(),co:co||CO,who:who()||'—',device:(typeof devName==='function'?devName():''),action:String(action).slice(0,190),detail:detail==null?null:String(detail).slice(0,1500)});saveQ();if(q.length>40)flush()}
async function flush(){if(off||!q.length||!sbOk()||flush.busy)return;flush.busy=true;const batch=q.slice(0,200);
  try{const {error}=await Store.sb.from('activity_log').insert(batch);
    if(error){if(/activity_log|does not exist|schema cache/i.test(error.message)){missing=true;off=true;q=[];saveQ()}}else{q=q.slice(batch.length);saveQ()}}catch(e){}
  flush.busy=false}
setInterval(flush,20000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});

const SKIP=new Set(['live','devices','chat','presence','todo','notice']);
const LBL={orders:'bill',customers:'customer',att:'attendance',moves:'stock',expenses:'bill/expense',payments:'supplier payment',cash:'cash record',cashouts:'cash out',advances:'salary advance',refunds:'refund',roster:'roster',payroll:'payroll',approvals:'approval',assets:'asset',fines:'fine',bank:'bank line',
  jobs:'job',quotes:'quotation',money:'job payment',drives:'drive',aus:'Austriya',exp:'CCF expense',summaries:'month summary'};
const key=d=>d&&(d.no||d.name||d.title||d.date||d.month)||'';
function logPut(co,coll,id,prev,data){
  try{
    const base=String(coll).split('/')[0];if(SKIP.has(base))return;
    if(coll==='cfg')return add('changed settings',id,co);
    if(base==='pay')return add(data===null?'removed commission entry':'commission entry',`${coll.slice(4)}${data&&data.amt?' · Rs '+num(data.amt).toLocaleString('en-LK'):''}${data&&data.desc?' · '+data.desc:''}`,co);
    const L=LBL[base]||base;
    if(data===null)return add('deleted '+L,key(prev)||id,co);
    if(!prev)return add('added '+L,[key(data),data.total!=null?'Rs '+num(data.total).toLocaleString('en-LK'):data.amt!=null?'Rs '+num(data.amt).toLocaleString('en-LK'):'',data.status||''].filter(Boolean).join(' · ')||id,co);
    const ch=[];
    if(base==='jobs'){const a=prev.steps||{},b=data.steps||{};for(const k in b)if(!a[k])ch.push('ticked '+k+(b[k].by==='client'?' (client)':''));for(const k in a)if(!b[k])ch.push('undid '+k);if(prev.status!==data.status)ch.push('status '+prev.status+' → '+data.status)}
    else{if(prev.status!==data.status&&data.status)ch.push((prev.status||'—')+' → '+data.status);
      const pa=(prev.pays||[]).length,pb=(data.pays||[]).length;if(pb>pa)ch.push('payment Rs '+(data.pays||[]).slice(pa).reduce((s,p)=>s+num(p.amt),0).toLocaleString('en-LK'));
      if(prev.total!==data.total&&data.total!=null)ch.push('total Rs '+num(data.total).toLocaleString('en-LK'))}
    add('updated '+L,[key(data)||id,...ch].join(' · '),co);
  }catch(e){}
}
function onErr(msg,src){if(errs>25)return;const k=String(msg).slice(0,160);if(seenErr.has(k))return;seenErr.add(k);errs++;add('error',k+(src?' · '+String(src).split('/').pop():''))}
addEventListener('error',e=>onErr(e.message,e.filename));
addEventListener('unhandledrejection',e=>onErr(e.reason&&(e.reason.message||e.reason)));
function cleanup(){if(!isOwner()||!sbOk()||off)return;const k='gloLogClean';if(localStorage.getItem(k)===todayK())return;localStorage.setItem(k,todayK());
  Store.sb.from('activity_log').delete().lt('ts',new Date(Date.now()-30*864e5).toISOString()).then(()=>{},()=>{})}
setTimeout(()=>{try{cleanup()}catch(e){}},20000);

/* ---------- log screen (Settings → Activity log, owner only) ---------- */
async function load(){if(!sbOk())return;const k=ui.k=(ui.k||0)+1;ui.busy=true;await flush();
  let qy=Store.sb.from('activity_log').select('ts,co,who,device,action,detail').order('ts',{ascending:false}).limit(1000);
  if(ui.day){const d=new Date(ui.day+'T00:00:00');qy=Store.sb.from('activity_log').select('ts,co,who,device,action,detail').gte('ts',d.toISOString()).lt('ts',new Date(d.getTime()+864e5).toISOString()).order('ts',{ascending:false}).limit(2000)}
  const {data,error}=await qy;if(k!==ui.k)return;ui.busy=false;if(error){missing=/activity_log|does not exist|schema cache/i.test(error.message);ui.rows=[];ui.err=error.message}else{ui.rows=data;ui.err=null}schedule()}
function view(){
  if(!isOwner())return'<p class="mut">Only the owner can see the activity log.</p>';
  if(!sbOk())return'<p class="mut">The activity log works on your own hosting.</p>';
  if(ui.rows===null){if(!ui.busy)load();return'<p class="mut">Loading the log…</p>'}
  if(missing)return`<div class="empty"><h2>Turn on the activity log</h2><p>Open Supabase → SQL Editor, paste <b>setup-v4.sql</b> and press Run. Then reload.</p></div>`;
  if(ui.err)return`<div class="empty"><h2>The log did not open</h2><p>${esc(ui.err)}</p><button class="btn" data-lw="reload">Try again</button></div>`;
  if(!ui.rows.length&&!ui.day)return`<div class="empty"><h2>The log did not open on this device</h2><p>Nothing is lost, the lines are still being saved. Press Switch user, type your own PIN and open it again.</p><button class="btn" data-lw="reload">Try again</button></div>`;
  return`<div class="row" style="margin-bottom:10px"><input type="search" data-lwi="q" value="${esc(ui.q)}" placeholder="Search: name, bill number, error…" style="flex:1 1 240px" aria-label="Search the log"><input type="date" data-lwi="day" value="${esc(ui.day)}" style="max-width:170px" aria-label="Day"><button class="btn" data-lw="reload">Refresh</button><button class="btn" data-lw="csv">Download</button></div><div id="lwlist">${list()}</div>`;
}
// the lines alone, so typing in the search box can redraw them without touching the box
function list(){
  const s=ui.q.toLowerCase(),L=(ui.rows||[]).filter(r=>!s||[r.who,r.action,r.detail,r.device,r.co].join(' ').toLowerCase().includes(s));
  const CO_={gd:'GLO',ccf:'CCF',gallery:'Gallery'};
  return`<p class="sm mut">Who did what, newest first. Kept for 30 days, then removed by itself. ${L.length} line${L.length===1?'':'s'}${ui.day?'':' (latest 1000)'}.</p>
  ${L.length?`<table class="stack"><thead><tr><th>Time</th><th>Who</th><th>What</th><th>Details</th></tr></thead><tbody>${L.slice(0,600).map(r=>`<tr${r.action==='error'?' class="warn"':''}><td class="nw">${esc(new Date(r.ts).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</td><td>${esc(r.who||'')}<div class="sm mut">${esc((CO_[r.co]||r.co||'')+(r.device?' · '+r.device:''))}</div></td><td>${esc(r.action)}</td><td>${esc(r.detail||'')}</td></tr>`).join('')}</tbody></table>`:`<div class="empty">${ui.rows.length?'Nothing matches your search.':'No lines for this day.'}</div>`}`;
}
function csv(){const rows=[['Time','Company','Who','Device','Action','Details'],...(ui.rows||[]).map(r=>[new Date(r.ts).toLocaleString('en-GB'),r.co,r.who,r.device,r.action,r.detail])];
  saveFile(`GLO-activity-log-${ui.day||todayK()}.csv`,'﻿'+rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv')}

/* ---------- reading a month straight from the database ---------- */
async function fetchColl(coll,from,to){
  if(!sbOk()){const k=coll;return(S[k]||[]).filter(x=>{const t=String(x.ts||x.date||'');return t>=from&&t<to})}
  const out=[];for(let f=0;;f+=1000){const {data,error}=await Store.sb.from('docs').select('path,data').eq('coll',BASE+coll).gte('ts',from).lt('ts',to).range(f,f+999);if(error)throw error;
    for(const r of data)out.push({...r.data,id:r.path.split('/').pop(),_path:r.path});if(data.length<1000)break}return out}
const monthRange=m=>{const [y,mo]=m.split('-').map(Number);const n=new Date(Date.UTC(y,mo,1));return[m+'-01',n.toISOString().slice(0,10)]};
const addMonths=(m,k)=>{const [y,mo]=m.split('-').map(Number);const d=new Date(Date.UTC(y,mo-1+k,1));return d.toISOString().slice(0,7)};
const monthName=m=>new Date(m+'-15').toLocaleDateString('en-GB',{month:'long',year:'numeric'});

/* ---------- monthly summary printout ---------- */
async function summary(month,withBills){
  toast('Preparing the summary…');
  const [from,to]=monthRange(month);let orders,exps,cos,cash;
  try{orders=await fetchColl('orders',addMonths(month,-4)+'-01',to);exps=await fetchColl('expenses',from,to);cos=await fetchColl('cashouts',from,to);cash=await fetchColl('cash',from,to)}catch(e){toast('Could not read the month: '+e.message);return}
  const byId=new Map();for(const o of [...S.orders,...orders])byId.set(o.id,o);const all=[...byId.values()];
  const days=new Map(),D=d=>{if(!days.has(d))days.set(d,{bills:[],sales:0,cancelled:0,Cash:0,Card:0,Transfer:0,exp:0,co:0,dep:0});return days.get(d)};
  for(const o of all){const d=dkey(o.ts);if(d>=from&&d<to){if(o.status==='cancelled')D(d).cancelled++;else{D(d).bills.push(o);D(d).sales+=num(o.total)}}
    if(o.status!=='cancelled')for(const p of o.pays||[]){const pd=dkey(p.ts);if(pd>=from&&pd<to)D(pd)[p.method]=(D(pd)[p.method]||0)+num(p.amt)}}
  for(const e of exps)D(e.date).exp+=num(e.amt);
  for(const c of cos)D(c.date).co+=c.status==='closed'?num(c.amt)-num(c.returned):num(c.amt);
  for(const c of cash)if(c.type==='deposit')D(c.date).dep+=num(c.amt);
  const keys=[...days.keys()].sort(),T={bills:0,sales:0,cancelled:0,Cash:0,Card:0,Transfer:0,exp:0,co:0,dep:0};
  const nos=b=>{if(!b.length)return'—';const s=b.slice().sort((x,y)=>String(x.no).localeCompare(String(y.no),undefined,{numeric:true}));return s.length===1?s[0].no:s[0].no+' – '+s[s.length-1].no};
  const R=n=>num(n)?num(n).toLocaleString('en-LK'):'—';
  const rows=keys.map(d=>{const x=days.get(d);T.bills+=x.bills.length;for(const k of ['sales','cancelled','Cash','Card','Transfer','exp','co','dep'])T[k]+=x[k];
    return`<tr><td class="nw">${esc(new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}))}</td><td class="r">${x.bills.length}${x.cancelled?`<div class="sm">${x.cancelled} cancelled</div>`:''}</td><td class="sm">${esc(nos(x.bills))}</td><td class="r">${R(x.sales)}</td><td class="r">${R(x.Cash)}</td><td class="r">${R(x.Card)}</td><td class="r">${R(x.Transfer)}</td><td class="r"><b>${R(x.Cash+x.Card+x.Transfer)}</b></td><td class="r">${R(x.exp)}</td><td class="r">${R(x.co)}</td></tr>`}).join('');
  const recv=T.Cash+T.Card+T.Transfer;
  let html=`<h2>Monthly summary · ${esc(monthName(month))}</h2><p class="sm">${esc(set().legal||'GLO DIGITAL (Pvt) Ltd')} · amounts in LKR · sales by bill date, money received by payment date</p>
  <table><tr><td>Bills</td><td class="r"><b>${T.bills}</b>${T.cancelled?` <span class="sm">(+${T.cancelled} cancelled)</span>`:''}</td><td>Sales</td><td class="r"><b>${R(T.sales)}</b></td><td>Money received</td><td class="r"><b>${R(recv)}</b></td></tr>
  <tr><td>Cash</td><td class="r">${R(T.Cash)}</td><td>Card</td><td class="r">${R(T.Card)}</td><td>Bank transfer</td><td class="r">${R(T.Transfer)}</td></tr>
  <tr><td>Bills &amp; expenses</td><td class="r">${R(T.exp)}</td><td>Cash outs</td><td class="r">${R(T.co)}</td><td>Deposited to bank</td><td class="r">${R(T.dep)}</td></tr></table>
  <h3>Day by day</h3><table><thead><tr><th>Day</th><th class="r">Bills</th><th>Order numbers</th><th class="r">Sales</th><th class="r">Cash</th><th class="r">Card</th><th class="r">Transfer</th><th class="r">Received</th><th class="r">Expenses</th><th class="r">Cash outs</th></tr></thead><tbody>${rows||'<tr><td colspan="10">No records for this month.</td></tr>'}</tbody>
  <tfoot><tr><th>Total</th><th class="r">${T.bills}</th><th></th><th class="r">${R(T.sales)}</th><th class="r">${R(T.Cash)}</th><th class="r">${R(T.Card)}</th><th class="r">${R(T.Transfer)}</th><th class="r">${R(recv)}</th><th class="r">${R(T.exp)}</th><th class="r">${R(T.co)}</th></tr></tfoot></table>`;
  if(withBills)html+=`<h3>Every bill</h3><table><thead><tr><th>Date</th><th>Order</th><th>Items</th><th class="r">Total</th><th class="r">Paid</th><th>Status</th></tr></thead><tbody>${keys.flatMap(d=>days.get(d).bills.slice().sort((a,b)=>String(a.no).localeCompare(String(b.no),undefined,{numeric:true})).map(o=>`<tr><td class="nw">${esc(fmtD(dkey(o.ts)))}</td><td>${esc(o.no)}</td><td class="sm">${esc((o.lines||[]).map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', '))}</td><td class="r">${R(o.total)}</td><td class="r">${R(oPaid(o))}</td><td class="sm">${esc(o.status)}</td></tr>`)).join('')}</tbody></table>`;
  printDoc('Monthly summary '+month,html);add('printed monthly summary',month);
}

/* ---------- monthly archive & clean-up (owner) ---------- */
const ARCH=['orders','att','cash','cashouts','approvals','refunds','expenses','payments','advances','fines','bank','moves','payroll'];
const CLEAR=['orders','att','cash','cashouts','approvals','refunds'];
function removable(c,x){
  if(c==='orders')return!OPEN.includes(x.status)&&oBal(x)<=0;
  if(c==='cashouts')return x.status!=='open';
  if(c==='refunds')return['paid','rejected'].includes(x.status);
  return true}
async function archive(month){
  if(!isOwner())return;const last=addMonths(todayK().slice(0,7),-2);
  if(!month||month>last)return toast('Choose '+monthName(last)+' or earlier — the last two months stay in the software');
  ui.arch={month,busy:true};schedule();
  try{const [from,to]=monthRange(month),data={exported:nowISO(),company:CO,month,note:'Monthly archive from GLO Books. Restore with Money → Reports & export → Restore from file.'};let rm=[],keep=0;
    for(const c of ARCH){const L=await fetchColl(c,from,to);data[c]=L.map(({_path,...r})=>r);
      if(CLEAR.includes(c))for(const x of L){if(removable(c,x))rm.push({c,x});else keep++}}
    const os=data.orders.filter(o=>o.status!=='cancelled');
    const tot={month,bills:os.length,sales:os.reduce((a,o)=>a+num(o.total),0),received:data.orders.reduce((a,o)=>a+(o.pays||[]).filter(p=>dkey(p.ts)>=from&&dkey(p.ts)<to).reduce((s,p)=>s+num(p.amt),0),0),expenses:data.expenses.reduce((a,e)=>a+num(e.amt),0),archived:nowISO()};
    await saveFile(`GLO-DIGITAL-archive-${month}.json`,JSON.stringify(data),'application/json');
    put('summaries',month,tot);
    ui.arch={month,rm,keep,tot,saved:true};add('downloaded month archive',`${month} · ${rm.length} finished records, ${keep} still open`);
  }catch(e){ui.arch=null;toast('Could not prepare the archive: '+e.message)}
  schedule();
}
async function clearMonth(){
  const a=ui.arch;if(!a||!a.saved||!a.rm.length)return;ui.arch.busy=true;schedule();
  try{
    const fl={...(set().seqFloor||{})};for(const {c,x} of a.rm)if(c==='orders'&&x.series)fl[x.series]=Math.max(num(fl[x.series]),num(x.seq));
    await put('cfg','settings',{...S.cfg.settings,seqFloor:fl});           // order numbers never go backwards
    const paths=a.rm.map(r=>r.x._path).filter(Boolean);
    for(let i=0;i<paths.length;i+=100){const {error}=await Store.sb.from('docs').delete().in('path',paths.slice(i,i+100));if(error)throw error}
    for(const {c,x} of a.rm){const arr=S[c];if(arr){const k=arr.findIndex(y=>y.id===x.id);if(k>=0)arr.splice(k,1)}}
    add('cleared month',`${a.month} · ${paths.length} finished records removed (archive file saved)`);
    ui.arch={month:a.month,done:paths.length};toast(paths.length+' records cleared');
  }catch(e){ui.arch.busy=false;toast('Clean-up stopped: '+e.message)}
  schedule();
}
function exportCards(){
  const last=addMonths(todayK().slice(0,7),-1),a=ui.arch;
  let h=`<div class="card"><h3 style="margin-top:0">Monthly summary (print / PDF)</h3><p class="sm mut">One page per month: bills and order numbers per day, sales, cash, card and transfers received, expenses and cash outs, with month totals.</p>
    <div class="g2"><label>Month<input type="month" id="lwm" value="${esc(last)}"></label><label class="ck" style="align-self:end"><input type="checkbox" id="lwb"> Also list every bill</label></div><button class="btn pri" data-lw="sum" style="margin-top:8px">Print monthly summary</button></div>`;
  if(isOwner()&&sbOk()){const old=addMonths(todayK().slice(0,7),-2);
    h+=`<div class="card"><h3 style="margin-top:0">Monthly archive &amp; clean-up</h3><p class="sm mut">Keeps the software light. <b>Step 1</b> downloads everything from one month into a file for Google Drive. <b>Step 2</b> removes only finished work from that month: delivered and fully paid bills, attendance, day-close cash records, closed cash outs and settled refunds. Unpaid or open work, expenses, payroll, stock and all Candid Cine Frame jobs stay. The last two months always stay.</p>
    <div class="g2"><label>Month<input type="month" id="lwa" value="${esc(a&&a.month||old)}" max="${esc(old)}"></label><button class="btn dark" data-lw="arch" style="align-self:end"${a&&a.busy?' disabled':''}>1. Download month archive</button></div>
    ${a&&a.busy?'<p class="sm">Working…</p>':''}
    ${a&&a.saved&&!a.busy?`<div class="card" style="background:var(--golds);margin-top:10px"><p style="margin-top:0"><b>${esc(monthName(a.month))}</b>: archive downloaded (${a.tot.bills} bills · sales ${rs(a.tot.sales)}). Month totals are kept in the software.</p><p class="sm">${a.rm.length} finished records can be removed. ${a.keep} are still open or unpaid and will stay.</p>
      <label class="ck"><input type="checkbox" id="lwok"> I have saved <b>GLO-DIGITAL-archive-${esc(a.month)}.json</b> in Google Drive</label><button class="btn dang" data-lw="clear"${a.rm.length?'':' disabled'}>2. Remove ${a.rm.length} finished records</button></div>`:''}
    ${a&&a.done!=null?`<p class="sm" style="color:var(--grn)">${esc(monthName(a.month))} cleared: ${a.done} records removed. To bring them back: Restore from file → choose the archive.</p>`:''}</div>`}
  return h}

document.addEventListener('click',e=>{const b=e.target.closest('[data-lw]');if(!b)return;const a=b.dataset.lw;
  if(a==='reload'){ui.rows=null;schedule()}
  if(a==='csv')csv();
  if(a==='sum')summary(($('#lwm')||{}).value,($('#lwb')||{}).checked);
  if(a==='arch')archive(($('#lwa')||{}).value);
  if(a==='clear'){if(!$('#lwok')||!$('#lwok').checked)return toast('First save the archive file in Google Drive and tick the box');if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to remove';return}clearMonth()}
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.lwi==='day'){ui.day=t.value;const n=$('#lwlist');if(n)n.innerHTML='<p class="mut">Loading the log…</p>';clearTimeout(ui.dt);ui.dt=setTimeout(async()=>{await load();const n=$('#lwlist');if(n)n.innerHTML=list()},400)}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.lwi==='q'){ui.q=t.value;clearTimeout(ui.t);ui.t=setTimeout(()=>{const n=$('#lwlist');if(n)n.innerHTML=list()},300)}});

return{add,put:logPut,view,exportCards,flush};
})();
