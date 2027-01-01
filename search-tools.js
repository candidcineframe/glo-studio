/* GLO Studio – search bar on every screen (15 Dec 2026).
   A bar above the page header finds bills/orders (any number, name or phone — also old bills on the server),
   customers, price-list items, staff, suppliers, chats, screens & actions (e.g. "stock update", "roster")
   and Help / Get support. Results are grouped by type and every result opens its own place.
   Filters: type, date (today / yesterday / this week / this month / last month / custom), staff, section,
   paid / unpaid / status. In Candid Cine Frame view it searches only CCF jobs, team, chats and screens. */
window.SEARCH=(()=>{
const G=()=>window.GLOAPP;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const low=s=>String(s==null?'':s).toLowerCase();
const dig=s=>String(s==null?'':s).replace(/\D/g,'');
/* phone core: drop +94 / 94 country code and the leading 0, so 0771234567, +94771234567 and 771234567 all match */
const core=s=>{let d=dig(s);if(d.startsWith('94')&&d.length>=11)d=d.slice(2);return d.replace(/^0+/,'')};
const qCore=q=>{let d=dig(q);if((/^\s*\+/.test(q)||d.length>=11)&&d.startsWith('94'))d=d.slice(2);return d.replace(/^0+/,'')};
const phoneHit=(p,q)=>{const qd=dig(q);if(qd.length<3||!p)return false;const c=qCore(q);return dig(p).includes(qd)||(c.length>=3&&core(p).includes(c))};
const F={type:'all',date:'any',from:'',to:'',staff:'',sec:'',status:''};
let q='',open=false,showF=false,srv={key:'',rows:[],busy:false},srvT=null,oldMap={},lastList=[];
const mgr=()=>{const m=G()&&G().me();return!!m&&(m.role==='owner'||m.role==='accountant')};
const owner=()=>{const m=G()&&G().me();return!!m&&m.role==='owner'};
const ccf=()=>!!(G()&&G().inCCF&&G().inCCF());
const myCid=()=>{const m=G().me();return m.role==='owner'?'vasanth':String(m.id).replace(/^ccf:/,'')};

/* ---------- words & dates ---------- */
const words=s=>low(s).split(/\s+/).filter(Boolean);
function score(hay,W){const h=' '+low(hay)+' ';let sc=0;for(const w of W){if(h.includes(' '+w))sc+=h.includes(' '+w+' ')?3:2;else if(h.includes(w))sc+=1;else return 0}return sc}
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function range(){const t=new Date(G().todayK()+'T12:00:00'),d=new Date(t);
  if(F.date==='today')return[ymd(t),ymd(t)];
  if(F.date==='yday'){d.setDate(d.getDate()-1);return[ymd(d),ymd(d)]}
  if(F.date==='week'){d.setDate(d.getDate()-((d.getDay()+6)%7));return[ymd(d),ymd(t)]}
  if(F.date==='month')return[ymd(t).slice(0,8)+'01',ymd(t)];
  if(F.date==='lmonth'){const a=new Date(t.getFullYear(),t.getMonth()-1,1),b=new Date(t.getFullYear(),t.getMonth(),0);return[ymd(a),ymd(b)]}
  if(F.date==='custom')return[F.from||'0000-00-00',F.to||'9999-12-31'];
  return null}
const dk=ts=>ts?G().dkey(ts):'';
const inRange=ts=>{const r=range();if(!r)return true;const k=dk(ts);return!!k&&k>=r[0]&&k<=r[1]};
const filtersOn=()=>F.date!=='any'||F.staff||F.sec||F.status;

/* ---------- screens & actions ---------- */
const GLO_SCREENS=[
 ['counter','','💵 Counter — new bill','counter new bill new order sale billing invoice cash customer walk in',()=>1],
 ['jobs','','🧰 Jobs','jobs work queue pending to do my work',()=>1],
 ['orders','','🧾 Orders & bills','orders bills order list find bill receipt',()=>1],
 ['dash','','📊 Dashboard','dashboard summary needs you errors best sellers sales',mgr],
 ['money','close','💰 Day close','day close cash count drawer close till',mgr],
 ['money','bills','💰 Bills & expenses','expenses expense bill electricity rent water',mgr],
 ['money','owed','💰 To pay suppliers','owe suppliers payable to pay creditors',mgr],
 ['money','paid','💰 Payments made','payments made paid out',mgr],
 ['money','owner',"💰 Owner's account",'owner account owner cash drawings',mgr],
 ['money','between','💰 Between companies','between companies ccf glo transfer',mgr],
 ['money','refunds','💰 Refunds','refunds refund return money back',mgr],
 ['money','card','💰 Card settlements','card settlements card machine visa master',mgr],
 ['money','bank','🏦 Bank','bank deposit sms statement',mgr],
 ['money','files','📁 All documents','documents files invoices receipts uploads',mgr],
 ['money','pl','📈 Profit & loss','profit loss p&l income',mgr],
 ['money','stmt','📈 Statements','statements customer statement supplier statement',mgr],
 ['money','log','Changes to money records','changes history log who changed money deleted bill put back',owner],
 ['money','cheques','💰 Cheques','cheques cheque',mgr],
 ['money','export','📤 Reports & export','reports export excel download',mgr],
 ['stock','','📦 Stock','stock arrived delivery bill photo wastage ink stock check frames collected',()=>!mgr()&&!!window.MENU&&MENU.on()],
 ['stock','levels','📦 Stock levels','stock levels inventory low stock materials',mgr],
 ['stock','stockin','📦 Stock in — stock arrived','stock update stock arrived stock in delivery received goods purchase',mgr],
 ['stock','waste','📦 Wastage','wastage waste damaged spoiled',mgr],
 ['stock','counts','📦 Stock counts','stock count counts check stock',mgr],
 ['stock','supcheck','📦 Supplier check','supplier check',mgr],
 ['assets','','🖥 Assets','assets equipment camera computer printer',mgr],
 ['team','att','👥 Attendance','attendance clock in clock out late present absent',()=>1],
 ['team','roster','📅 Roster','roster leave schedule shift off day holiday poya',()=>1],
 ['team','now','Working now','working now who is working',()=>1],
 ['team','work','👥 Work by staff','work by staff performance',mgr],
 ['team','pay','💵 Salary','salary payroll pay advance epf etf',mgr],
 ['team','hr','🗂 Staff files','staff files hr nic contract',mgr],
 ['team','late','⏱ Job times & late','job times late delays',mgr],
 ['team','tasks','🧹 Tasks & cleaning','tasks cleaning duties',mgr],
 ['team','voice','💬 Staff voice','staff voice complaints suggestions',owner],
 ['team','feedback','⭐ Customer feedback','customer feedback stars rating review thank you appreciation unhappy customer',()=>owner()&&!!window.FEEDP],
 ['chat','','💬 Chat','chat message messages talk',()=>1],
 ['settings','','⚙️ Settings — price list, staff, PINs','settings price list prices items staff pin company',mgr],
 ['ideas','','Ideas','ideas',()=>!!window.IDEAS],
 ['today','','📋 Today plan','today plan',()=>!!window.PLAN]];
const CCF_WORDS={quotes:'price page visits visitors customer link plan page opened how long'};
const ACTIONS=[
 ['gs','support','❓ Help & Get support','help support problem issue how to not working error stuck question guide handbook'],
 ['a','outpic','📷 Supplier bill photo','supplier bill photo invoice picture scan'],
 ['a','extview','📦 Outside work — place an order with a supplier','outside work supplier order frame samanala yadhu fancy museum whatsapp'],
 ['a','outtodo','🔎 To check — what the counter did','to check bill photos supplier bills anusha accounts',mgr],
 ['a','rcvopen','📦 Stock arrived — record a delivery','stock update stock arrived delivery received goods stock in']];
function screens(W){const out=[];
  if(ccf()){const L=(window.CCF&&CCF.tabs?CCF.tabs():[]);for(const [k,l] of L){const sc=score(l+' '+k+' ccf candid '+(CCF_WORDS[k]||''),W);if(sc)out.push({sc,html:row('📂',esc(l),'Candid Cine Frame screen',`data-ca="tab" data-v="${esc(k)}"`)})}}
  else for(const [t,s,l,w,ok] of GLO_SCREENS){if(!ok())continue;const sc=score(l+' '+w,W);if(sc)out.push({sc,html:row('',esc(l),s?'Screen':'',`data-db="go" data-v="${t}"${s?` data-g="${s}"`:''}`)})}
  for(const [k,v,l,w] of ACTIONS){if(k==='a'&&ccf())continue;const sc=score(l+' '+w,W);if(sc)out.push({sc:sc+1,html:row('',esc(l),'Action',k==='a'?`data-a="${v}"`:`data-gs="${v}"`)})}
  return out.sort((a,b)=>b.sc-a.sc)}

/* ---------- GLO data ---------- */
const SL={new:'New',progress:'In progress',approval:'Waiting approval',selection:'Waiting selection',supplier:'At supplier',ready:'Ready',delivered:'Delivered',cancelled:'Cancelled'};
const bal=o=>G().oBal(o);
function itemCat(iid){const i=(G().S.cfg.items||[]).find(x=>x.id===iid);return i?i.cat:''}
function billOk(o){if(!inRange(o.ts))return false;
  if(F.staff&&o.by!==F.staff&&o.assignee!==F.staff&&!(o.helpers||[]).includes(F.staff))return false;
  if(F.sec&&!(o.lines||[]).some(l=>itemCat(l.iid)===F.sec))return false;
  if(F.status==='unpaid'&&!(bal(o)>0))return false;
  if(F.status==='paid'&&(o.status==='cancelled'||bal(o)>0))return false;
  if(F.status&&F.status!=='unpaid'&&F.status!=='paid'&&o.status!==F.status)return false;
  return true}
function billHay(o){return[o.no,o.name,o.phone,o.email,o.details,(o.lines||[]).map(l=>l.name).join(' ')].join(' ')}
function billRow(o,old){const g=G(),b=bal(o);
  return row('🧾',`<b>${esc(o.no||'')}</b> · ${esc(o.name||'Walk-in')}${o.phone?' · '+esc(o.phone):''}`,
   `${g.fmtDT(o.ts)} · ${g.rs(o.total)}${b>0?` · <span style="color:var(--red)">owes ${g.rs(b)}</span>`:''} · ${esc(SL[o.status]||o.status||'')}${old?' · older bill':''}`,
   old?`data-gs="old" data-id="${esc(o.id)}"`:`data-a="order" data-id="${esc(o.id)}"`)}
function bills(W,qs){const S=G().S,out=[];
  for(const o of S.orders){if(!billOk(o))continue;let sc=W.length?score(billHay(o),W):1;if(phoneHit(o.phone,qs))sc=Math.max(sc,4);if(W.length&&low(o.no)===low(qs.trim()))sc=20;if(sc)out.push({sc,ts:o.ts,html:billRow(o)})}
  const have=new Set(S.orders.map(o=>o.id));
  for(const o of srv.rows){if(have.has(o.id)||!billOk(o))continue;oldMap[o.id]=o;out.push({sc:2,ts:o.ts,html:billRow(o,true)})}
  return out.sort((a,b)=>b.sc-a.sc||String(b.ts).localeCompare(String(a.ts)))}
function customers(W,qs){const out=[];for(const c of G().S.customers||[]){let sc=score([c.name,c.phone,c.email].join(' '),W);if(phoneHit(c.phone||c.id,qs))sc=Math.max(sc,4);if(sc)out.push({sc,html:row('👤',`<b>${esc(c.name||'No name')}</b> · ${esc(c.phone||c.id)}`,`${G().num(c.count)||0} bill${G().num(c.count)===1?'':'s'}${c.ts?' · last '+G().fmtD(c.ts):''}`,`data-gs="cust" data-id="${esc(c.id)}"`)})}return out.sort((a,b)=>b.sc-a.sc)}
function items(W){const g=G(),gr=(g.set().groups||[]),out=[];for(const i of g.gdItems()){if(F.sec&&i.cat!==F.sec)continue;const sec=(gr.find(x=>x.id===i.cat)||{}).name||'';const sc=score([i.name,i.short,i.tn,i.ta,sec].join(' '),W);if(sc)out.push({sc,html:row('🏷',`<b>${esc(i.name)}</b>`,`${g.rs(i.price)}${sec?' · '+esc(sec):''} · this month's sales`,`data-db="bitem" data-v="${esc(i.id)}"`)})}return out.sort((a,b)=>b.sc-a.sc)}
function people(W,qs){const g=G(),out=[];const hr=g.S.cfg.hr||[];
  if(ccf()){for(const t of (window.CCF&&CCF.team?CCF.team():[])){if(t.active===false)continue;let sc=score([t.name,t.role,t.phone].join(' '),W);if(mgr()&&phoneHit(t.phone,qs))sc=Math.max(sc,4);if(!sc)continue;const ch='dm~'+[t.id,myCid()].sort().join('~');out.push({sc,html:row('🧑',`<b>${esc(t.name)}</b>`,`${esc(t.role||'Team')}${mgr()&&t.phone?' · '+esc(t.phone):''} · open chat`,t.id===myCid()?'':`data-db="chat" data-v="${esc(ch)}"`)})}return out}
  for(const s of g.staff()){const h=hr.find(x=>x.id===s.id)||{};const ph=mgr()?h.phone:'';let sc=score([s.name,s.role,(s.skills||[]).join(' '),ph].join(' '),W);if(ph&&phoneHit(ph,qs))sc=Math.max(sc,4);if(!sc)continue;
    const ch='dm~'+[s.id==='owner'?'vasanth':s.id,myCid()].sort().join('~');
    out.push({sc,html:row('🧑',`<b>${esc(s.name)}</b>`,`${esc(s.role)}${ph?' · '+esc(ph):''}${mgr()?' · today, message, attendance':' · open chat'}`,mgr()?`data-db="staff" data-v="${esc(s.id)}"`:s.id===G().me().id?'':`data-db="chat" data-v="${esc(ch)}"`)})}
  if(mgr())for(const s of g.S.cfg.suppliers||[]){let sc=score([s.name,s.phone,'supplier'].join(' '),W);if(phoneHit(s.phone,qs))sc=Math.max(sc,4);if(sc)out.push({sc,html:row('🚚',`<b>${esc(s.name)}</b>`,`Supplier${s.phone?' · '+esc(s.phone):''} · to pay`,`data-db="go" data-v="money" data-g="owed"`)})}
  return out.sort((a,b)=>b.sc-a.sc)}

/* ---------- chats (only the signed-in company's, only chats I am in unless owner) ---------- */
function chatOk(ch){const me=myCid(),co=ccf()?'ccf':'gd';
  if(ch==='all')return true;if(ch.startsWith('all~'))return ch==='all~'+co;
  if(ch.startsWith('job~'))return co==='ccf';
  if(ch.startsWith('dm~')){const P=ch.split('~').slice(1);if(!owner()&&!P.includes(me))return false;
    const gd=new Set((G().S.cfg.staff||[]).map(s=>s.id));const other=P.filter(p=>p!=='vasanth');
    const isGd=other.some(p=>gd.has(p));return co==='gd'?isGd||!other.length:!isGd}
  return owner()}
function chatName(ch){const P=ch.split('~');if(ch==='all'||ch.startsWith('all~'))return'Everyone';if(P[0]==='job')return'Job chat';const pn=id=>id==='vasanth'?'You':(window.CCF&&CCF.pname?CCF.pname(id):id);return P.slice(1).filter(p=>p!==myCid()).map(pn).join(', ')||'Chat'}
function chats(W){if(!W.length&&!filtersOn())return[];const g=G(),out=[];const L=(window.CCF&&CCF.chats?CCF.chats():[])||[];
  for(const m of L){if(!m||!m.ch||!chatOk(m.ch)||!inRange(m.ts))continue;if(F.staff&&m.from!==F.staff)continue;const sc=W.length?score(m.text||'',W):1;if(!sc)continue;
    const who=m.from==='vasanth'?'You':(window.CCF&&CCF.pname?CCF.pname(m.from):m.from);
    out.push({sc,ts:m.ts,html:row(m.img?'🖼':m.aud?'🎤':'💬',`<b>${esc(chatName(m.ch))}</b> · ${esc(who)}: ${esc(String(m.text||(m.img?'Photo':m.aud?'Voice note':'')).slice(0,90))}`,g.fmtDT(m.ts),`data-db="chat" data-v="${esc(m.ch)}"`)})}
  return out.sort((a,b)=>b.sc-a.sc||String(b.ts).localeCompare(String(a.ts)))}

/* ---------- CCF jobs ---------- */
function jobDate(j){const e=(j.events||[]).map(x=>x.date).filter(Boolean).sort();return e[0]||j.ts||''}
function jobs(W,qs){const out=[];for(const j of (window.CCF&&CCF.jobs?CCF.jobs():[])){if(!j||j.status==='cancelled'&&F.status!=='cancelled')continue;const d=jobDate(j);if(!inRange(d))continue;
  const hay=[j.no,j.title,j.client,j.couple,j.contact,j.email,j.phone,j.invoiceNo,(j.events||[]).map(e=>e.name+' '+(e.venue||'')).join(' ')].join(' ');let sc=W.length?score(hay,W):1;if(phoneHit(j.phone,qs)||phoneHit(j.contact,qs))sc=Math.max(sc,4);if(W.length&&String(j.no)===qs.trim())sc=20;if(!sc)continue;
  out.push({sc,ts:d,html:row('🎬',`<b>#${esc(j.no||'')}</b> · ${esc(j.title||j.couple||j.client||'')}`,`${d?G().fmtD(d):''}${j.phone&&mgr()?' · '+esc(j.phone):''}${window.CCF&&CCF.stage?' · '+esc(CCF.stage(j)):''}`,`data-ca="job" data-id="${esc(j.id)}"`)})}
  return out.sort((a,b)=>b.sc-a.sc||String(b.ts).localeCompare(String(a.ts)))}

/* ---------- help ---------- */
function help(W,qs){if(!window.HELP||!W.length)return[];return(HELP.search(qs)||[]).slice(0,6).map((t,i)=>({sc:6-i,html:row('❓',esc(t.t[0]),'Help — how to',`data-gs="help" data-v="${esc(t.id)}"`)}))}

/* ---------- old bills on the server (the app keeps only ~4 months in memory) ---------- */
function serverKey(){return ccf()?'':JSON.stringify([q.trim(),F.date,F.from,F.to])}
function wantServer(){if(ccf())return false;const t=q.trim();if(t.length>=3)return true;const r=range();return!!r&&r[0]<G().dkey(new Date(Date.now()-120*864e5).toISOString())}
function runServer(){const key=serverKey();if(!wantServer()){srv={key,rows:[],busy:false};return}if(srv.key===key)return;srv={key,rows:[],busy:true};clearTimeout(srvT);
  srvT=setTimeout(async()=>{const st=G().Store;if(!st||st.mode!=='supabase'||!st.sb){srv.busy=false;return}
    try{const t=q.trim().replace(/[,()*%"\\]/g,' ').trim();let sq=st.sb.from('docs').select('path,data').eq('coll',G().BASE+'orders').order('ts',{ascending:false}).limit(60);
      if(t){const ors=[`data->>no.ilike."*${t}*"`,`data->>name.ilike."*${t}*"`];const c=qCore(t);if(dig(t).length>=3)ors.push(`data->>phone.ilike.*${c.length>=3?c:dig(t)}*`);sq=sq.or(ors.join(','))}
      const r=range();if(r){sq=sq.gte('ts',r[0]).lte('ts',r[1]+'T23:59:59.999Z')}
      const {data,error}=await sq;if(srv.key!==key)return;srv.busy=false;if(error){console.warn(error);return}
      srv.rows=(data||[]).map(x=>({...x.data,id:x.path.split('/').pop()}));paint()}catch(e){srv.busy=false;console.warn(e)}},350)}

/* ---------- results ---------- */
function row(ic,main,sub,attrs){return`<button class="gsrow" ${attrs||'disabled'}><span class="gsic">${ic||''}</span><span class="gsm"><span>${main}</span>${sub?`<small class="mut">${sub}</small>`:''}</span></button>`}
function groups(){const W=words(q),qs=q,C=ccf();if(!W.length&&!filtersOn())return[];
  const G1=[['screens','Screens & actions',()=>W.length&&!filtersOn()?screens(W):[]]];
  if(C)G1.push(['jobs','Jobs',()=>jobs(W,qs)]);
  else G1.push(['bills','Bills & orders',()=>bills(W,qs)],['cust','Customers',()=>W.length?customers(W,qs):[]],['items','Price list items',()=>W.length||F.sec?items(W.length?W:['']):[]]);
  G1.push(['staff',C?'Team':'Staff & suppliers',()=>W.length?people(W,qs):[]],['chats','Chat messages',()=>chats(W)],['help','Help',()=>!filtersOn()?help(W,qs):[]]);
  return G1.filter(g=>F.type==='all'||F.type===g[0]).map(g=>[g[0],g[1],g[2]()]).filter(g=>g[2].length)}
function typeChips(){const C=ccf();const T=[['all','All'],['screens','Screens'],...(C?[['jobs','Jobs']]:[['bills','Bills'],['cust','Customers'],['items','Items']]),['staff',C?'Team':'Staff'],['chats','Chats'],['help','Help']];
  return T.map(([k,l])=>`<button class="chip ${F.type===k?'on':''}" data-gs="type" data-v="${k}">${l}</button>`).join('')}
function filterBox(){const g=G(),C=ccf();const opt=(v,l,cur)=>`<option value="${esc(v)}" ${cur===v?'selected':''}>${esc(l)}</option>`;
  const st=C?[]:g.staff();const gr=C?[]:(g.set().groups||[]);
  return`<div class="gsf"><label>Date <select data-gsf="date">${[['any','Any time'],['today','Today'],['yday','Yesterday'],['week','This week'],['month','This month'],['lmonth','Last month'],['custom','Pick dates…']].map(([v,l])=>opt(v,l,F.date)).join('')}</select></label>
  ${F.date==='custom'?`<label>From <input type="date" data-gsf="from" value="${esc(F.from)}"></label><label>To <input type="date" data-gsf="to" value="${esc(F.to)}"></label>`:''}
  ${C?'':`<label>Staff <select data-gsf="staff">${opt('','Anyone',F.staff)}${st.map(s=>opt(s.id,s.name,F.staff)).join('')}</select></label>
  <label>Section <select data-gsf="sec">${opt('','All sections',F.sec)}${gr.map(x=>opt(x.id,x.name,F.sec)).join('')}</select></label>
  <label>Status <select data-gsf="status">${[['','Any'],['unpaid','Not fully paid'],['paid','Paid'],['new','New'],['progress','In progress'],['selection','Waiting selection'],['supplier','At supplier'],['ready','Ready'],['delivered','Delivered'],['cancelled','Cancelled']].map(([v,l])=>opt(v,l,F.status)).join('')}</select></label>`}
  ${filtersOn()?'<button class="lnk sm" data-gs="fclear">Clear filters</button>':''}</div>`}
function paint(){const P=document.getElementById('gsp');if(!P)return;if(!open){P.hidden=true;return}P.hidden=false;
  const L=groups(),W=words(q),n=filtersOn();lastList=[];
  let h=`<div class="gstop">${typeChips()}<button class="chip ${showF||n?'on':''}" data-gs="ftog">⚙ Filters${n?' ('+[F.date!=='any',!!F.staff,!!F.sec,!!F.status].filter(Boolean).length+')':''}</button></div>${showF||n?filterBox():''}`;
  if(!W.length&&!n)h+=`<p class="mut sm" style="margin:8px 4px">Type a bill number, name, phone number, item, staff name, or what you want to do (for example <i>stock update</i>, <i>roster</i>, <i>help</i>). Or pick a date or filter to list bills.</p>`;
  else if(!L.length)h+=`<p class="mut sm" style="margin:8px 4px">${srv.busy?'Searching older bills…':'Nothing found. Try other words or clear the filters.'}</p><button class="gsrow" data-gs="support"><span class="gsic">❓</span><span class="gsm"><span>Help & Get support</span></span></button>`;
  for(const [k,l,R] of L){const lim=F.type==='all'?6:200;h+=`<div class="gsg"><div class="gsh">${esc(l)} <span class="mut">${R.length}${k==='bills'&&srv.busy?'+ (searching older bills…)':''}</span>${R.length>lim?`<button class="lnk sm" data-gs="type" data-v="${k}">See all ${R.length} ›</button>`:''}</div>${R.slice(0,lim).map(r=>r.html).join('')}</div>`}
  P.innerHTML=h;lastList=[...P.querySelectorAll('.gsrow:not([disabled])')]}
function refresh(){runServer();paint()}

/* ---------- modals for results that have no screen of their own ---------- */
function linesTable(o){const g=G();return`<table class="stack"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th></tr></thead><tbody>${(o.lines||[]).map(l=>`<tr><td>${esc(l.name)}${l.free?' (free)':''}</td><td class="r">${g.num(l.qty)}</td><td class="r">${g.rs(g.num(l.price)*g.num(l.qty||1))}</td></tr>`).join('')}</tbody></table>`}
function oldModal(id){const o=oldMap[id];if(!o)return;const g=G(),b=bal(o);
  g.modal(`<h2>🧾 ${esc(o.no||'')}</h2><p class="mut">${g.fmtDT(o.ts)} · ${esc(SL[o.status]||o.status||'')} · made by ${esc(g.sname(o.by))}</p>
  <div class="row"><b>${esc(o.name||'Walk-in')}</b>${o.phone?` · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a>`:''}</div>
  ${linesTable(o)}<p><b>Total ${g.rs(o.total)}</b> · paid ${g.rs(g.oPaid(o))}${b>0?` · <b style="color:var(--red)">balance ${g.rs(b)}</b>`:''}</p>
  ${o.details?`<p class="sm">${esc(o.details)}</p>`:''}<p class="sm mut">This is an older bill, kept on the server. It opens here to read. To change it, ask the owner.</p>
  ${o.phone?`<button class="btn" data-gs="cust" data-id="${esc(dig(o.phone))}">All bills for this customer</button>`:''}`)}
async function custModal(id){const g=G(),c=(g.S.customers||[]).find(x=>x.id===id)||{id,phone:id};const cr=core(c.phone||id);
  const local=g.S.orders.filter(o=>o.phone&&core(o.phone)===cr);
  const draw=(more,busy)=>{const have=new Set(local.map(o=>o.id));const all=[...local,...more.filter(o=>!have.has(o.id))].sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));
    const owe=all.reduce((s,o)=>s+Math.max(0,bal(o)),0),spent=all.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+g.num(o.total),0);
    g.modal(`<h2>👤 ${esc(c.name||'Customer')}</h2><p>${c.phone?`<a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>`:''}${c.email?' · '+esc(c.email):''}</p>
    <div class="row"><div class="card"><small class="mut">Bills</small><br><b>${all.length}${busy?'…':''}</b></div><div class="card"><small class="mut">Spent</small><br><b>${g.rs(spent)}</b></div><div class="card"><small class="mut">Still owes</small><br><b style="color:${owe>0?'var(--red)':'inherit'}">${g.rs(owe)}</b></div></div>
    ${c.phone&&g.waLink?`<div class="row"><a class="btn" href="${esc(g.waLink(c.phone,''))}" target="_blank" rel="noopener">WhatsApp</a></div>`:''}
    <h3>Bills</h3>${all.map(o=>{const old=!have.has(o.id);if(old)oldMap[o.id]=o;return billRow(o,old)}).join('')||'<p class="mut">No bills found.</p>'}`)};
  draw([],true);
  const st=g.Store;if(st&&st.mode==='supabase'&&st.sb&&cr.length>=6){try{const {data}=await st.sb.from('docs').select('path,data').eq('coll',g.BASE+'orders').ilike('data->>phone','%'+cr+'%').order('ts',{ascending:false}).limit(200);draw((data||[]).map(x=>({...x.data,id:x.path.split('/').pop()})),false)}catch(e){draw([],false)}}else draw([],false)}
function openHelp(id){if(!window.HELP)return;HELP.open();const t=HELP.TOPICS.find(x=>x.id===id);const i=document.querySelector('#hq');if(t&&i){i.value=t.t[0];i.oninput&&i.oninput()}}
function support(){const g=G(),m=g.me(),own=owner();
  g.modal(`<h2>❓ Help & Get support</h2>
  <button class="gsrow" data-gs="helpopen"><span class="gsic">📘</span><span class="gsm"><span><b>Help guide</b></span><small class="mut">Ask in your own words, English or Tamil — for example "how to close the day".</small></span></button>
  ${own?'':`<button class="gsrow" data-db="chat" data-v="${esc('dm~'+[myCid(),'vasanth'].sort().join('~'))}"><span class="gsic">💬</span><span class="gsm"><span><b>Ask the owner</b></span><small class="mut">Opens your chat with Vasanth. Say what you were doing and what went wrong.</small></span></button>`}
  ${own?`<button class="gsrow" data-db="go" data-v="dash"><span class="gsic">📊</span><span class="gsm"><span><b>See app problems</b></span><small class="mut">Dashboard → Needs you lists every blocked save and app error, with details.</small></span></button>`:''}
  <button class="gsrow" data-gs="copyinfo"><span class="gsic">📋</span><span class="gsm"><span><b>Copy details for a problem report</b></span><small class="mut">Copies the app version, device and screen, so whoever fixes it knows where to look${own?' (paste it to Claude)':''}.</small></span></button>
  <p class="sm mut">App version ${esc(window.APP_BUILD||'')}</p>`)}
function copyInfo(){const g=G(),m=g.me()||{};const t=`GLO Books problem report\nVersion: ${window.APP_BUILD||''}\nWho: ${m.name||''} (${m.role||''})\nCompany view: ${ccf()?'Candid Cine Frame':'GLO DIGITAL'}\nScreen: ${location.hash||'#'}\nDevice: ${navigator.userAgent}\nTime: ${new Date().toString()}\nWhat happened: `;
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>g.toast('Copied — paste it into your message'),()=>g.modal(`<h2>Problem report</h2><textarea style="width:100%;height:180px">${esc(t)}</textarea>`))}

/* ---------- the bar ---------- */
function mount(){if(document.getElementById('gsb'))return;const b=document.createElement('div');b.id='gsb';b.hidden=true;
  b.innerHTML=`<div class="gsin"><span aria-hidden="true">🔍</span><input id="gsq" type="search" autocomplete="off" placeholder="Search bills, phone, customers, items, staff, chats, screens…" aria-label="Search everything"><button class="lnk" data-gs="ftog2" title="Filters">⚙</button></div><div id="gsp" hidden role="listbox"></div>`;
  const app=document.getElementById('app');document.body.insertBefore(b,app);
  const i=b.querySelector('#gsq');
  i.addEventListener('input',()=>{q=i.value;open=true;refresh()});
  i.addEventListener('focus',()=>{open=true;paint()});
  i.addEventListener('keydown',e=>{if(e.key==='Escape'){close();i.blur()}if(e.key==='Enter'&&lastList[0]){e.preventDefault();lastList[0].click()}if(e.key==='ArrowDown'&&lastList[0]){e.preventDefault();lastList[0].focus()}});
  b.addEventListener('keydown',e=>{const k=lastList.indexOf(document.activeElement);if(k<0)return;if(e.key==='ArrowDown'&&lastList[k+1]){e.preventDefault();lastList[k+1].focus()}if(e.key==='ArrowUp'){e.preventDefault();(lastList[k-1]||i).focus()}if(e.key==='Escape'){close();i.focus()}});
  b.addEventListener('change',e=>{const s=e.target.closest('[data-gsf]');if(!s)return;F[s.dataset.gsf]=s.value;if(s.dataset.gsf==='date'&&s.value==='custom'&&!F.from){F.from=G().todayK().slice(0,8)+'01';F.to=G().todayK()}refresh()});
  /* a tap on a result: its own data-a / data-db / data-ca does the work (app listeners); here we just close the list */
  b.addEventListener('click',e=>{const r=e.target.closest('.gsrow');if(r&&!r.disabled&&!r.dataset.gs)setTimeout(close,0)});
  setInterval(sync,700);sync()}
function close(){open=false;const P=document.getElementById('gsp');if(P)P.hidden=true}
function sync(){const b=document.getElementById('gsb');if(!b||!G())return;const on=!!G().me();if(b.hidden===on)b.hidden=!on;
  document.documentElement.style.setProperty('--gsbh',on?b.offsetHeight+'px':'0px');
  const co=ccf()?'ccf':'gd';if(b.dataset.co!==co){b.dataset.co=co;F.staff='';F.sec='';F.status='';if(F.type!=='all')F.type='all';srv={key:'',rows:[],busy:false};if(open)refresh()}
  const i=b.querySelector('#gsq');i.placeholder=co==='ccf'?'Search jobs, phone, team, chats, screens…':'Search bills, phone, customers, items, staff, chats, screens…'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gs]');
  if(!b){if(open&&!e.target.closest('#gsb'))close();return}
  const a=b.dataset.gs;e.preventDefault();
  if(a==='type'){F.type=F.type===b.dataset.v?'all':b.dataset.v;refresh();return}
  if(a==='ftog'||a==='ftog2'){showF=!showF;open=true;refresh();if(a==='ftog2')document.getElementById('gsq').focus();return}
  if(a==='fclear'){F.date='any';F.from=F.to=F.staff=F.sec=F.status='';refresh();return}
  close();
  if(a==='old')return oldModal(b.dataset.id);
  if(a==='cust')return custModal(b.dataset.id);
  if(a==='help')return openHelp(b.dataset.v);
  if(a==='helpopen'){G().closeModal();return window.HELP&&HELP.open()}
  if(a==='support')return support();
  if(a==='copyinfo')return copyInfo()});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')&&!document.querySelector('#modal.on')){const i=document.getElementById('gsq');if(i&&!document.getElementById('gsb').hidden){e.preventDefault();i.focus()}}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
return{F,core,qCore,phoneHit,score,groups:()=>groups(),setQ:v=>{q=v;open=true;refresh()},support,_srv:()=>srv,_range:range};
})();
