/* Candid Cine Frame order, bill, money and account widgets on the owner's Home (23 Dec 2026).
   Same look and same widget system as before (dash.js, Arrange). Data and rules: ccf.js (CCF.x). Styles: ccf-dash.css. */
window.CCFW=(()=>{
const X=()=>CCF.x,G=()=>window.GLOAPP,W=window.WIN;
const esc=s=>G().esc(s),num=n=>G().num(n),rs=n=>G().rs(n),sum=(L,f)=>G().sum(L,f),fD=d=>d?G().fmtD(d):'',today=()=>G().todayK();
const n0=n=>num(n).toLocaleString('en-LK'),C=()=>X().C,cap=s=>String(s).charAt(0).toUpperCase()+String(s).slice(1);
const jobOf=id=>C().jobs.find(j=>j.id===id),quoteOf=id=>C().quotes.find(q=>q.id===id);
const ui={one:'form',show:'bal',age:'all',q:'',openJob:'',ftab:'todo',inv:'unpaid',per:'',acc:'all',cal:'',day:'',view:null,done:null,err:'',x:{},f:{what:'frame'}};
const INTO=[['ccf','Candid Cine Frame'],['gd','GLO DIGITAL bank'],['gdcash','GLO DIGITAL drawer'],['owner','Owner']];
const OUT='Album printing only';
const lists={types:()=>W.look('ccf','types')||['Wedding','Reception','Engagement','Homecoming','Puberty ceremony','Birthday','Pre-shoot','Corporate event','Other'],
  extras:()=>W.look('ccf','extras')||[{n:'Extra album sheet',p:num(X().set().extraSheet)||''},{n:'Extra hour',p:num(X().set().extraHour)||''},{n:'Drone',p:''},{n:'Extra photographer',p:''},{n:'Extra videographer',p:''},{n:'Transport',p:''},{n:'Extra frame',p:''}],
  meth:()=>W.look('ccf','meth')||['Cash','Bank transfer','Card'],cats:()=>W.look('ccf','cats')||X().XCAT,docs:()=>W.look('ccf','docs')||['Company registration','Tax','Insurance','Agreement','Bank','Licence','Other']};

/* ---------- the order being written (kept on this device until it is saved) ---------- */
const key=()=>'ccfWin|'+(G().me()||{}).id;
const blank=()=>({client:'',no:'',date:'',type:'Wedding',venue:'',phone:'',email:'',lines:[],disc:'',adv:'',method:'Cash',into:'ccf'});
let D=null,dk='';
function draft(){if(D&&dk===key())return D;dk=key();D=blank();try{const o=JSON.parse(localStorage.getItem(dk)||'null');if(o&&o.lines)D={...D,...o}}catch(e){}return D}
function keep(){try{localStorage.setItem(dk,JSON.stringify(D))}catch(e){}}
function reset(){D=blank();ui.err='';keep()}
const amt=x=>num(x.qty)*num(x.rate)-num(x.disc);
const dirty=()=>{const d=draft();return!!(d.client||d.phone||d.lines.some(has)||d.id||d.qid)};
function sums(){const d=draft(),j=d.id&&jobOf(d.id),m=j&&X().money(j);const xs=j?X().extraSheets(j)*num(X().set().extraSheet):0,sub=sum(d.lines,amt),total=sub+xs-num(d.disc),paid=m?X().moneyPaid(m):0;return{sub,xs,total,paid,bal:total-paid-num(d.adv)}}
const dueOf=d=>d?X().addD(d,-num(X().set().balanceDays)):'';
const noOf=d=>num(d.no)||X().nextJobNo();
const canPrice=()=>!draft().id||X().canInv();
function catsOf(){const P=X().set().packages.filter(p=>p.web!==false);const L=[['pkg','Package with album',P.filter(p=>p.album)],['dig','Digital package',P.filter(p=>!p.album&&p.photo!==false&&p.video)],['one','Photo or video only',P.filter(p=>!p.album&&!(p.photo!==false&&p.video))],['alb','Album printing',X().albumList().map(a=>({n:a[0],p:a[1]}))],['ext','Extras',lists.extras()]];return L.filter(x=>x[2].length)}
/* a line with pick:true is still waiting for its item; it is not counted or saved */
const has=x=>!!(String(x.name||'').trim()||num(x.rate));
const PICK=()=>({pick:true,name:'',qty:1,rate:'',disc:''});
function addItem(v,at){const d=draft(),i=at>=0&&at<d.lines.length?at:d.lines.length;if(v==='own'){d.lines[i]={name:'',qty:1,rate:'',disc:''};return}
  const [c,k]=v.split('|'),x=(catsOf().find(y=>y[0]===c)||[,,[]])[2][+k];if(!x)return;
  d.lines[i]=x.id?{pkg:x.id,name:x.name,qty:1,rate:num(x.price),disc:'',incl:x.includes||''}:{name:x.n,qty:1,rate:x.p||'',disc:'',...(c==='alb'?{alb:true}:{}),...(/extra album sheet/i.test(x.n)?{sheet:true}:{})}}
const pkgsOf=L=>L.map(x=>x&&x.pkg&&X().pkgById(x.pkg)).filter(Boolean);
/* the first line is the package line of the saved bill (money.total + pkgName); the others are extras */
function split(){const d=draft(),L=d.lines.filter(has).map(x=>({...x,name:String(x.name).trim()||'Item',qty:num(x.qty)||1}));const i=Math.max(0,L.findIndex(x=>x.pkg)),p=L[i]||null;return{p,ex:L.filter((_,k)=>k!==i)}}
const sheets=L=>sum(L.filter(x=>x.sheet||/extra album sheet/i.test(x.name||x.desc||'')),x=>num(x.qty)||1);

function check(book){const d=draft(),t=sums(),e=[];if(!d.client.trim())e.push('customer name');if(!d.lines.some(has))e.push('at least one item');if(book&&d.type!==OUT&&!d.date)e.push('event date');
  if(e.length)return'Please add: '+e.join(', ')+'.';
  if(t.total<0)return'The discount is more than the total.';if(num(d.adv)<0||num(d.disc)<0)return'Use amounts above zero.';if(num(d.adv)>t.total-t.paid)return'The payment is more than the balance.';
  if(!d.id&&book&&C().jobs.some(j=>num(j.no)===noOf(d)))return'Job number '+noOf(d)+' is already used. The next free number is '+X().nextJobNo()+'.';return''}
function saveQuote(){const d=draft();ui.err=check(false);if(!ui.err&&num(d.adv))ui.err='An advance is typed. Press "Take advance and book", or clear the advance to save a quotation.';if(ui.err)return;
  const old=d.qid&&quoteOf(d.qid),{p,ex}=split(),t=sums(),seq=old?old.seq:X().nextQuoteNo(),id=old?old.id:G().uid(),me=G().me();
  const ev={...((old&&old.events||[])[0]||{}),date:d.date,name:d.type,venue:d.venue};
  const q={...(old||{}),seq,no:old?old.no:'Q-'+G().pad(seq,4),client:d.client.trim(),phone:d.phone.trim(),email:d.email.trim(),title:old&&old.title&&old.client===d.client.trim()?old.title:d.type+' – '+d.client.trim(),pkg:p&&p.pkg||'',pkgName:p?p.name+(p.qty>1?' × '+p.qty:''):'',price:p?amt(p):0,
    items:ex.map(x=>({name:x.name,qty:x.qty,rate:num(x.rate),amt:amt(x),...(x.pkg?{pkg:x.pkg,incl:x.incl||''}:{})})),disc:num(d.disc),total:t.total,advance:old&&old.advance||{...X().set().advance},events:[ev,...(old&&old.events||[]).slice(1)],incl:p&&p.incl||'',notes:old?old.notes||'':'',ts:old?old.ts:G().nowISO(),by:old?old.by:me.id,status:old?old.status:'draft'};
  X().put('quotes',id,q);reset();ui.view={quote:id};ui.done={t:'Quotation '+q.no+' is saved',quote:id};G().toast('Quotation '+q.no+' saved')}
function saveJob(){const d=draft();ui.err=check(true);if(ui.err)return;
  const me=G().me(),now=G().nowISO(),{p,ex}=split(),old=d.id&&jobOf(d.id),q=d.qid&&quoteOf(d.qid),k=p&&p.pkg&&X().pkgById(p.pkg),all=p?[p,...ex]:ex,id=old?old.id:G().uid(),no=old?old.no:noOf(d),out=d.type===OUT,adv=num(d.adv);
  const ev0=(old&&old.events||[])[0]||{id:G().uid(),time:'',crew:[]},rest=old?(old.events||[]).slice(1):(q&&q.events||[]).slice(1).map(e=>({...e,id:G().uid(),crew:[]}));
  const base=old||{kind:out?'out':'event',status:'active',steps:{},ts:now,by:me.id,clientOf:'ccf',team:{photo:'',album:'',video:''},contacts:[],files:[],notes:q&&q.notes||''};
  const j={...base,no,client:d.client.trim(),phone:d.phone.trim(),email:d.email.trim(),title:old&&old.title?old.title:(q&&q.title)||d.type+' – '+d.client.trim(),events:base.kind==='out'?(old&&old.events||[]):[{...(q&&!old?(q.events||[])[0]:{}),...ev0,date:d.date,name:d.type,venue:d.venue.trim()},...rest]};
  if(old&&old.imported)j.imported=false;
  /* what the job includes: from the package when it is new or the package was changed */
  const om=old&&X().money(old)||{},K=pkgsOf(all),K0=old?pkgsOf([old,...(om.extras||[])]):[],xs=sheets(ex),xs0=sheets(om.extras||[]);
  const F={photo:x=>x.photo!==false,video:x=>!!x.video,album:x=>!!x.album},alb=all.some(x=>x.alb||/^(mini |book )?album\b/i.test(x.name));
  if(!old||(p&&p.pkg&&p.pkg!==old.pkg))Object.assign(j,{pkg:p&&p.pkg||'',incl:p&&p.incl||'',photo:!out&&(!K.length||K.some(F.photo)),video:!out&&(K.length?K.some(F.video):all.some(x=>/video|film/i.test(x.name))),album:out||K.some(F.album)||alb,albumSheets:sum(K,x=>num(x.sheets))?sum(K,x=>num(x.sheets))+xs:null,frames:sum(K,x=>num(x.frames))||null});
  else if(X().canInv()){ /* same main package: only add or take away what the other lines changed */
    if(!out)for(const f in F)j[f]=K.some(F[f])||(f==='album'&&alb)||(f==='photo'?old.photo!==false:!!old[f])&&!(K0.some(F[f])&&K.length<K0.length);
    const d1=sum(K,x=>num(x.sheets))-sum(K0,x=>num(x.sheets));if(old.albumSheets||d1>0)j.albumSheets=Math.max(0,num(old.albumSheets)+d1+xs-xs0)||null;
    const d2=sum(K,x=>num(x.frames))-sum(K0,x=>num(x.frames));if(d2)j.frames=Math.max(0,num(old.frames)+d2)||null}
  if(!old&&q){j.quoteNo=q.no;if(q.incl&&q.pkg===j.pkg)j.incl=q.incl}
  const m0=old&&X().money(old)||{pays:[],extras:[]},wasT=old?X().moneyTotal(old,m0):0;
  const ch=!old||X().canInv()?{total:p?p.qty*num(p.rate):0,pkgName:p?p.name+(p.qty>1?' × '+p.qty:''):'',pkgDisc:p?num(p.disc):0,extras:ex.map(x=>({desc:x.name,qty:x.qty,rate:num(x.rate),disc:num(x.disc),amt:amt(x),...(x.pkg?{pkg:x.pkg,incl:x.incl||''}:{})})),disc:num(d.disc),...(old?{edited:now,editedBy:me.id}:{quoteNo:q?q.no:null})}:{};
  const pays=[...(m0.pays||[])];if(adv)pays.push({ts:now,amt:adv,method:d.method,into:d.into,note:old&&pays.length?'Payment':'Advance',by:me.id,rno:X().nextRno()});
  const m={...m0,...ch,pays};X().put('jobs',id,j);X().put('money',id,m);
  if(q)X().put('quotes',q.id,{...q,status:'booked',jobId:id,jobNo:no});
  if(me.role!=='owner'){const nowT=X().moneyTotal(j,m);if(!old)X().notifyOwner(`📸 ${me.name} booked job ${no}: ${j.title} · ${rs(nowT)}${adv?' · advance '+rs(adv)+' '+d.method:''}`);else if(nowT!==wasT||adv)X().notifyOwner(`✎ ${me.name} changed job ${no} (${j.client}): total ${rs(wasT)} → ${rs(nowT)}${adv?' · received '+rs(adv)+' '+d.method:''}`,true)}
  reset();ui.view={job:id};ui.done={t:old?'Job '+no+' is saved':'Job '+no+' is booked',job:id,pay:adv?pays.length-1:null};G().toast(old?'Saved':'Job '+no+' booked')}
function loadJob(id){const j=jobOf(id);if(!j)return;const m=X().money(j)||{total:0,pays:[],extras:[]},e=(j.events||[])[0]||{},p=X().pkgById(j.pkg);
  D={...blank(),id,client:j.client||j.title||'',no:j.no,date:e.date||'',type:j.kind==='out'?OUT:(e.name||'Other'),venue:e.venue||'',phone:j.phone||'',email:j.email||'',disc:num(m.disc)||'',lines:[...(num(m.total)||m.pkgName||p?[{pkg:j.pkg||'',main:true,name:m.pkgName||(p?p.name:'Package'),qty:1,rate:num(m.total),disc:num(m.pkgDisc)||'',incl:j.incl??(p&&p.includes)??''}]:[]),...(m.extras||[]).map(x=>({name:x.desc||'Extra',qty:x.qty!=null?num(x.qty):1,rate:x.rate!=null?num(x.rate):num(x.amt),disc:num(x.disc)||'',...(x.pkg?{pkg:x.pkg,incl:x.incl||''}:{})}))]};ui.err='';ui.done=null;keep()}
function loadQuote(id){const q=quoteOf(id);if(!q)return;const e=(q.events||[])[0]||{},p=X().pkgById(q.pkg);
  D={...blank(),qid:id,client:q.client||'',date:e.date||'',type:e.name||'Wedding',venue:e.venue||'',phone:q.phone||'',email:q.email||'',disc:num(q.disc)||'',lines:[...(num(q.price)||q.pkg?[{pkg:q.pkg||'',main:true,name:q.pkgName||(p?p.name:'Package'),qty:1,rate:num(q.price),disc:'',incl:q.incl??(p&&p.includes)??''}]:[]),...(q.items||[]).map(x=>({name:x.name,qty:num(x.qty)||1,rate:num(x.rate??x.amt),disc:'',...(x.pkg?{pkg:x.pkg,incl:x.incl||''}:{})}))]};ui.err='';ui.done=null;keep()}

/* ---------- order widgets ---------- */
const inp=(f,l,v,cls,a='')=>`<label class="${cls||''}">${l}<input data-wf="${f}" value="${esc(v??'')}" ${a}></label>`;
const sel=(f,l,L,v,cls,a='')=>`<label class="${cls||''}">${l}<select data-wf="${f}" ${a}>${W.opts(L,v)}</select></label>`;
/* the last choice of a drop-down adds a new one to the list */
const plus=(k,L)=>W.canEdit('ccf')?[...L,['+'+k,'+ Add new']]:L;
const withV=(L,v)=>v&&!L.includes(v)?[...L,v]:L;
function wForm(){const d=draft(),q=d.qid&&quoteOf(d.qid);
  const dn=ui.done&&!dirty()?`<div class="cwrows" style="margin-bottom:16px">${W.row({t:ui.done.t,s:ui.done.pay!=null?'The receipt is ready.':'The bill is below.',v:'Saved',tone:'good',b:ui.done.quote?{t:'WhatsApp',d:{ca:'qwa',id:ui.done.quote}}:ui.done.pay!=null?{t:'Receipt',d:{ca:'rcpt',id:ui.done.job,v:ui.done.pay}}:{t:'Open job',d:{ca:'job',id:ui.done.job}}})}</div>`:'';
  return`${dn}${d.id?`<p class="cwnote" style="margin:0 0 12px">You are changing job ${esc(d.no)}.${canPrice()?'':' Only the owner, or someone he allows, can change its prices.'}</p>`:q?`<p class="cwnote" style="margin:0 0 12px">From quotation ${esc(q.no)}.</p>`:''}
  <div class="cwf">${inp('client','Customer name',d.client,'s4','autocomplete="off"')}${d.id?inp('no','Job number',d.no,'s2 p6','readonly'):inp('no','Job number',d.no,'s2',`inputmode="numeric" placeholder="${X().nextJobNo()}"`)}
  ${inp('date','Event date',d.date,'s2','type="date"')}${sel('type','Event type',plus('types',withV([...lists.types(),OUT],d.type)),d.type,'s2')}${inp('venue','Event venue',d.venue,'s2')}
  ${inp('phone','Phone number',d.phone,'s2 p6','type="tel" inputmode="tel" autocomplete="off"')}${inp('email','Email',d.email,'s4','type="email" autocomplete="off"')}</div>`}
const itemOpts=()=>`<option value="">Choose an item</option><option value="own">Type my own item</option>${W.canEdit('ccf')?'<option value="+item">+ Save a new item in my list</option>':''}${catsOf().map(c=>`<optgroup label="${esc(c[1])}">${c[2].map((x,i)=>`<option value="${c[0]}|${i}">${esc(x.name||x.n)}${num(x.price??x.p)?' · '+n0(x.price??x.p):''}</option>`).join('')}</optgroup>`).join('')}`;
function wItems(){const d=draft(),can=canPrice(),ro=can?'':' readonly',L=d.lines.length||!can?d.lines:[PICK()];
  const rm=(x,i)=>can&&d.lines.length?`<button class="btn x" data-w="rmline" data-id="${i}" aria-label="Remove ${esc(x.name||'this line')}">×</button>`:'<span></span>';
  return`<div class="cwls">${L.map((x,i)=>x.pick?`<div class="cwl pick"><label class="nm">Item ${i+1}<select data-wf="add" data-i="${i}">${itemOpts()}</select></label>${rm(x,i)}</div>`:`<div class="cwl"><label class="nm">Item ${i+1}<input data-wl2="${i}" data-f="name" value="${esc(x.name)}" placeholder="Name of the item"${ro}></label><label>Qty<input data-wl2="${i}" data-f="qty" inputmode="decimal" value="${esc(x.qty)}"${ro}></label><label>Price (Rs)<input data-wl2="${i}" data-f="rate" inputmode="decimal" value="${esc(x.rate)}"${ro}></label><span class="amt" id="cwa${i}">${n0(amt(x))}</span>${rm(x,i)}${x.incl?`<p class="inc">Included: ${esc(String(x.incl).split('\n').filter(Boolean).join(', '))}</p>`:''}${num(x.disc)?`<p class="inc">Discount on this line: ${n0(x.disc)}</p>`:''}</div>`).join('')||'<p class="cwnone">No items yet.</p>'}</div>
  ${can?'<div class="cwbtns cwplus"><button class="btn pri" data-w="addline">+ Add item</button><button class="btn" data-w="addown">+ Type my own item</button></div>':''}`}
function sumHTML(){const d=draft(),t=sums(),l=(a,b)=>`<div class="cwsum"><span>${a}</span><span>${b}</span></div>`,due=dueOf(d.date);
  return`${num(d.disc)||t.xs?l('Items',n0(t.sub)):''}${t.xs?l('Extra album sheets',n0(t.xs)):''}${num(d.disc)?l('Discount','– '+n0(d.disc)):''}${l('Total',n0(t.total))}${t.paid?l('Paid before','– '+n0(t.paid)):''}${num(d.adv)?l(d.id?'Payment now':'Advance','– '+n0(d.adv)):''}<div class="cwsum big"><span>Balance${due&&t.bal>0?', due '+fD(due):''}</span><b>${rs(t.bal)}</b></div>`}
function wPay(){const d=draft(),a=X().set().advance,t=sums(),hint=a.type==='pct'?num(a.pct)+'% usual':n0(a.amt)+' usual';
  return`<div class="cwf">${inp('disc','Discount (Rs)',d.disc,'',`inputmode="decimal" placeholder="0"${canPrice()?'':' readonly'}`)}${inp('adv',d.id?'Payment now (Rs)':'Advance paid now (Rs)',d.adv,'',`inputmode="decimal" placeholder="${hint}"`)}${sel('method','Paid by',plus('meth',withV(lists.meth(),d.method)),d.method)}${sel('into','Money went into',INTO,d.into)}</div>
  <div id="cwsum">${sumHTML()}</div><p class="cwerr" id="cwerr" role="alert"${ui.err?'':' hidden'}>${esc(ui.err)}</p>
  <div class="cwbtns">${d.id?`<button class="btn" data-w="cancel">Cancel</button>`:`<button class="btn" data-w="quote">${d.qid?'Save the quotation':'Save as quotation'}</button>`}<button class="btn pri" data-w="book">${d.id?'Save changes':num(d.adv)?'Take advance and book':'Book without advance'}</button></div>`}

/* ---------- the bill ---------- */
function billOf(v){const s=X().set();
  if(v&&v.quote){const q=quoteOf(v.quote);if(!q)return null;const e=(q.events||[])[0]||{},p=X().pkgById(q.pkg),adv=X().advanceOf(q);
    return{kind:'Quotation',ref:q.no,phone:q.phone,email:q.email,client:q.client,ev:q.events||[],lines:[...(num(q.price)||q.pkg?[{n:q.pkgName||(p?p.name:'Package'),s:q.incl,q:1,r:num(q.price),a:num(q.price)}]:[]),...(q.items||[]).map(x=>({n:x.name,s:x.incl,q:num(x.qty)||1,r:num(x.rate??x.amt),a:num(x.amt)}))],disc:num(q.disc),total:num(q.total),pays:[],bal:num(q.total),note:`To book the date, please pay the advance of ${rs(adv)}.`,e}}
  if(v&&v.job){const j=jobOf(v.job),m=j&&X().money(j);if(!j)return null;const p=X().pkgById(j.pkg),xs=X().extraSheets(j),tot=m?X().moneyTotal(j,m):0,pd=X().moneyPaid(m),due=dueOf(X().firstDate(j));
    return{kind:m&&m.invoiceNo?'Invoice '+m.invoiceNo:'Bill',ref:'Job '+(j.no||''),client:j.client||j.title,phone:j.phone,email:j.email,ev:j.events||[],lines:m?[...(num(m.total)||m.pkgName||!(m.extras||[]).length?[{n:m.pkgName||(p?p.name:j.title||'Package'),s:j.incl??(p&&p.includes),q:1,r:num(m.total),d:num(m.pkgDisc),a:num(m.total)-num(m.pkgDisc)}]:[]),...(m.extras||[]).map(x=>({n:x.desc||'Extra',s:x.incl,q:x.qty!=null?num(x.qty):1,r:x.rate!=null?num(x.rate):num(x.amt),d:num(x.disc),a:num(x.amt)})),...(xs?[{n:'Extra album sheets',q:xs,r:num(s.extraSheet),a:xs*num(s.extraSheet)}]:[])]:[],disc:num(m&&m.disc),total:tot,pays:(m&&m.pays||[]).map(x=>({l:(x.note||'Paid')+', '+fD(G().dkey(x.ts)),a:num(x.amt)})),bal:tot-pd,note:(tot-pd>0?(due?`Balance to be paid by ${G().fmtDY(due)}. `:''):'Paid in full. ')+'Thank you.'+(m&&m.invNote?' '+m.invNote:''),bank:tot-pd>0?s.invoiceBank:''}}
  const d=draft(),t=sums(),due=dueOf(d.date);return{kind:'Bill',ref:(d.id?'Job '+d.no:d.qid?(quoteOf(d.qid)||{}).no||'':'Job '+noOf(d))+', not saved yet',client:d.client,phone:d.phone,email:d.email,ev:d.date||d.venue?[{name:d.type,date:d.date,venue:d.venue}]:[],
    lines:[...d.lines.filter(has).map(x=>({n:x.name||'Item',s:x.incl,q:num(x.qty),r:num(x.rate),d:num(x.disc),a:amt(x)})),...(t.xs?[{n:'Extra album sheets',q:t.xs/num(X().set().extraSheet),r:num(X().set().extraSheet),a:t.xs}]:[])],disc:num(d.disc),total:t.total,pays:[...(t.paid?[{l:'Paid before',a:t.paid}]:[]),...(num(d.adv)?[{l:d.id?'Payment now':'Advance',a:num(d.adv)}]:[])],bal:t.bal,note:(due&&t.bal>0?`Balance to be paid by ${G().fmtDY(due)}. `:'')+'Thank you.'}}
function paper(b){const s=X().set(),kv=(k,v)=>`<div><span>${k}</span><b>${esc(v||'–')}</b></div>`,ev=b.ev||[];
  return`<div class="cwpaper"><img src="${esc(W.logo('ccf',false,true))}" alt="${esc(s.name)}"><div class="ad">${esc(s.address)}<br>${esc(s.phone)}</div><div class="tt"><h2>${esc(b.kind)}</h2><b>${esc(b.ref)}</b></div>
  <div class="who">${kv('Customer',b.client)}${kv('Phone',b.phone)}${b.email?kv('Email',b.email):''}${ev.map(e=>kv(e.name||'Event',[e.date?G().fmtDY(e.date):'',e.venue].filter(Boolean).join(', '))).join('')}</div>
  <table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Rs</th></tr></thead><tbody>${b.lines.map(l=>`<tr><td><b>${esc(l.n)}</b>${l.s?`<small>${esc(String(l.s).split('\n').filter(Boolean).join(', '))}</small>`:''}${l.d?`<small>Discount ${n0(l.d)}</small>`:''}</td><td class="r">${n0(l.q)}</td><td class="r">${n0(l.r)}</td><td class="r">${n0(l.a)}</td></tr>`).join('')||'<tr><td colspan="4">No items yet</td></tr>'}</tbody></table>
  <div class="tot">${b.disc?`<div><span>Discount</span><span>– ${n0(b.disc)}</span></div>`:''}<div><span>Total</span><span>${n0(b.total)}</span></div>${b.pays.map(p=>`<div><span>${esc(p.l)}</span><span>– ${n0(p.a)}</span></div>`).join('')}<div class="bal"><span>${b.kind==='Quotation'?'To pay':'Balance'}</span><b>${rs(b.bal)}</b></div></div>
  <p class="ft">${esc(b.note)}${b.bank?`<br>Bank: ${esc(b.bank)}`:''}</p></div>`}
const viewNow=()=>dirty()?null:ui.view;
const bBtns=()=>`<button class="btn" data-w="bprint">Print</button><button class="btn pri" data-w="bwa">WhatsApp</button><button class="btn" data-w="bmail">Email</button>`;
function wBill(){const v=viewNow(),b=billOf(v)||billOf(null);return`<div class="cwbtns cwdeskb" style="margin-top:0;grid-template-columns:repeat(3,minmax(0,1fr))">${bBtns()}</div><div class="cwdesk" id="cwbill">${paper(b)}</div>`}
function needSaved(){const v=viewNow();if(v&&(v.quote?quoteOf(v.quote):jobOf(v.job)))return v;G().toast('Save it as a quotation or book it first');return null}
function printBill(){const v=needSaved();if(!v)return;if(v.quote)return X().printQuote(v.quote);const j=jobOf(v.job),m=X().money(j);if(!m)return G().toast('Add the price first');
  if(!m.invoiceNo)X().put('money',j.id,{...m,invoiceNo:X().nextInv()});
  const w=window.open('','_blank');if(!w)return G().toast('Allow pop-ups to print');const b=billOf(v);
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(b.kind)} ${esc(b.client||'')}</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="${W.base()}ccf-dash.css"><style>@page{size:A4;margin:14mm}body{margin:0;background:#fff}.cwpaper{padding:0}</style></head><body>${paper(b)}<script>window.onload=()=>setTimeout(()=>window.print(),500)<\/script></body></html>`);w.document.close()}
function mailBill(){const v=needSaved();if(!v)return;const b=billOf(v),s=X().set();if(!b.email)return G().toast('No email address on this '+(v.quote?'quotation':'job'));
  const t=`Hello ${b.client||''},\n\n${b.kind} (${b.ref})\n${b.ev.map(e=>`${e.name||'Event'}: ${e.date?G().fmtDY(e.date):''}${e.venue?', '+e.venue:''}`).join('\n')}\n\n${b.lines.map(l=>`${l.n}${l.q>1?' x '+l.q:''}: Rs ${n0(l.a)}`).join('\n')}${b.disc?`\nDiscount: Rs ${n0(b.disc)}`:''}\n\nTotal: Rs ${n0(b.total)}${b.pays.map(p=>`\n${p.l}: Rs ${n0(p.a)}`).join('')}\nBalance: Rs ${n0(b.bal)}\n\n${b.note}\n\n${s.name}\n${s.phone}`;
  location.href='mailto:'+encodeURIComponent(b.email)+'?subject='+encodeURIComponent(s.name+' – '+b.kind+' '+b.ref)+'&body='+encodeURIComponent(t)}
function waBill(){const v=needSaved();if(!v)return;if(v.quote)X().quoteWA(v.quote);else X().invoiceWA(v.job)}

/* ---------- jobs and money ---------- */
const live=()=>C().jobs.filter(j=>j.status!=='cancelled');
const nm=j=>j.client||j.title||'Job';
const sub=j=>[j.no?'Job '+j.no:'',(j.events||[])[0]&&j.events[0].name,fD(X().firstDate(j))].filter(Boolean).join(', ');
const days=d=>Math.round((new Date(d+'T00:00')-new Date(today()+'T00:00'))/864e5);
const dWord=d=>{if(!d)return['No date',''];const n=days(d);return n<0?[`${-n} day${n===-1?'':'s'} late`,'bad']:n===0?['Due today','wait']:n<=14?[`In ${n} day${n===1?'':'s'}`,'wait']:[fD(d),'']};
function balances(){return live().map(j=>{const m=X().money(j);if(!m)return null;const t=X().moneyTotal(j,m),p=X().moneyPaid(m),due=dueOf(X().firstDate(j));return{j,t,p,b:t-p,due,n:due?days(due):9999}}).filter(r=>r&&r.b>0).sort((a,b)=>(!!a.j.imported-!!b.j.imported)||a.n-b.n)}
const quotes=()=>C().quotes.filter(q=>!['booked','lost'].includes(q.status)).sort((a,b)=>num(b.seq)-num(a.seq));
const coming=()=>live().filter(j=>X().firstDate(j)&&X().lastDate(j)>=today()).sort((a,b)=>X().firstDate(a).localeCompare(X().firstDate(b)));
const pays=()=>C().money.flatMap(m=>{const j=jobOf(m.id);return j?(m.pays||[]).map((p,i)=>({j,p,i})):[]}).sort((a,b)=>String(b.p.ts).localeCompare(String(a.p.ts)));
function delivery(){const L=[];for(const j of live()){if(j.status==='done')continue;const D=(k,prev,t,due)=>{if(X().done(j,prev)&&!X().done(j,k)&&!j.imported)L.push({j,k,t,due})};
    if(j.album)D('albumDone','qc','Album',X().albumDue(j));if(j.video)D('vdelivered','vfinal','Video',X().videoDue(j));if(j.photo!==false&&!j.album&&j.kind!=='out')D('pdeliver','edited','Photos','')}
  return L.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'))}
function jobMore(j){return ui.openJob===j.id?`<div class="cwmore">${[['Take payment',{ca:'pay',id:j.id},'pri'],['See the bill',{w:'bill',id:j.id}],['Change the order',{w:'loadjob',id:j.id}],['Open the job',{ca:'job',id:j.id}]].map(x=>W.btn({t:x[0],d:x[1],c:x[2]})).join('')}</div>`:''}
const jobBtn=j=>({t:ui.openJob===j.id?'Close':'Open',d:{w:'openjob',id:j.id}});
const SHOW=[['bal','Balance to receive'],['quotes','Quotations'],['orders','Events coming up'],['pays','Payments received'],['give','Ready to give'],['all','All jobs']];
function wJobs(){const q=ui.q.trim().toLowerCase();let body='';
  if(q){const d=q.replace(/\D/g,''),L=C().jobs.filter(j=>[j.no,j.title,j.client,(j.events||[]).map(e=>e.venue).join(' ')].join(' ').toLowerCase().includes(q)||(d.length>3&&String(j.phone||'').replace(/\D/g,'').includes(d))).sort((a,b)=>num(b.no)-num(a.no));body=W.rows('jobs',L.map(j=>{const m=X().money(j),b=m?X().moneyTotal(j,m)-X().moneyPaid(m):0;return{t:nm(j),s:sub(j),v:b>0?n0(b):m?'Paid':'No price',tone:b>0?'':'good',b:jobBtn(j),more:jobMore(j)}}),'No job found.')}
  else if(ui.show==='bal'){const A=balances(),f={all:()=>true,late:r=>r.n<0,soon:r=>r.n>=0&&r.n<=14,later:r=>r.n>14},t=k=>sum(A.filter(f[k]),r=>r.b);
    body=W.tabs('age',[['all','All'],['late','Overdue'],['soon','In 14 days'],['later','Later']],ui.age)+`<div class="cwsum" style="min-height:48px;align-items:center;border-bottom:1px solid var(--line)"><span>${A.filter(f[ui.age]).length} jobs</span><b>${rs(t(ui.age))}</b></div>`+W.rows('jobs',A.filter(f[ui.age]).map(r=>{const w=dWord(r.due);return{t:nm(r.j),s:sub(r.j)+', paid '+n0(r.p)+' of '+n0(r.t),v:n0(r.b),vs:w[0],tone:w[1],b:jobBtn(r.j),more:jobMore(r.j)}}),'Nobody owes a balance here.')}
  else if(ui.show==='quotes')body=W.rows('jobs',quotes().map(x=>({t:x.client,s:[x.no,x.title,fD(((x.events||[])[0]||{}).date)].filter(Boolean).join(', '),v:n0(x.total),vs:x.status==='draft'?'Not sent':'Sent '+fD(G().dkey(x.ts)),tone:x.status==='draft'?'wait':'',b:{t:ui.openJob===x.id?'Close':'Open',d:{w:'openjob',id:x.id}},more:ui.openJob===x.id?`<div class="cwmore">${[['Book this',{w:'loadquote',id:x.id},'pri'],['See the quotation',{w:'billq',id:x.id}],['Send on WhatsApp',{ca:'qwa',id:x.id}],['Mark as lost',{ca:'qlost',id:x.id}]].map(y=>W.btn({t:y[0],d:y[1],c:y[2]})).join('')}</div>`:''})),'No open quotations.');
  else if(ui.show==='orders')body=W.rows('jobs',coming().map(j=>({t:nm(j),s:[j.no&&'Job '+j.no,j.events[0].name,j.events[0].venue].filter(Boolean).join(', '),v:fD(X().firstDate(j)),vs:(j.events||[]).some(e=>(e.crew||[]).length)?'Crew ready':'No crew yet',tone:(j.events||[]).some(e=>(e.crew||[]).length)?'':'wait',b:jobBtn(j),more:jobMore(j)})),'No events coming up.');
  else if(ui.show==='pays')body=W.rows('jobs',pays().slice(0,200).map(x=>({t:nm(x.j),s:[x.j.no&&'Job '+x.j.no,x.p.method,x.p.note].filter(Boolean).join(', '),v:n0(x.p.amt),vs:x.p.chk?'To confirm':fD(G().dkey(x.p.ts)),tone:x.p.chk?'wait':'good',b:{t:'Receipt',d:{ca:'rcpt',id:x.j.id,v:x.i}}})),'No payments yet.');
  else if(ui.show==='give')body=W.rows('jobs',delivery().map(x=>{const w=dWord(x.due);return{t:x.t+', '+nm(x.j),s:sub(x.j),v:x.due?w[0]:'Ready',tone:w[1]||'good',b:{t:'Give',d:{ca:'step',id:x.j.id,k:x.k}}}}),'Nothing is waiting to be given.');
  else body=W.rows('jobs',C().jobs.slice().sort((a,b)=>num(b.no)-num(a.no)).map(j=>({t:nm(j),s:sub(j),v:X().stage(j),tone:'cwst',b:jobBtn(j),more:jobMore(j)})),'No jobs yet.');
  return`<div class="cwf"><label>Show<select data-wf="ui.show">${W.opts(SHOW,ui.show)}</select></label><label>Find a job<input data-wf="ui.q" type="search" value="${esc(ui.q)}" placeholder="Name, phone or number" autocomplete="off"></label></div><div id="cwjobs">${body}</div>`}
function tilesOrders(){const q=quotes(),o=coming(),td=pays().filter(x=>G().dkey(x.p.ts)===today()),g=delivery(),b=balances(),late=b.filter(r=>r.n<0).length,on=k=>ui.show===k&&!ui.q,gl=g.filter(x=>x.due&&x.due<today()).length;const t=(k,a,v,s,tone)=>({t:a,v:String(v),s,tone,on:on(k),d:{w:'show',v:k}});
  return W.tiles([t('quotes','Quotations',q.length,rs(sum(q,x=>x.total))+' waiting'),t('orders','Orders',o.length,'Events coming up'),t('pays','Paid today',td.length,rs(sum(td,x=>x.p.amt))),t('give','Ready to give',g.length,gl?gl+' late':'Albums, photos, videos',gl?'bad':''),t('bal','Balance to receive',b.length,rs(sum(b,x=>x.b))+(late?`, ${late} late`:''),late?'bad':'')])}

/* ---------- frames and albums ---------- */
function frameItems(){return G().gdItems().filter(i=>i.kind==='frame'||i.kind==='print').map(i=>{const m=String(i.name).match(/^(.*?)\s*(\d+(?:\.\d+)?\s*[×xX]\s*\d+(?:\.\d+)?.*)$/);return{id:i.id,price:num(i.price),g:(m?m[1]:i.name).trim()||'Frame',z:m?m[2]:'One size',kind:i.kind}}).sort((a,b)=>(a.kind==='print')-(b.kind==='print')||a.g.localeCompare(b.g)||parseFloat(a.z)-parseFloat(b.z))}
const jobSel=(f,v)=>`<label>For which job?<select data-wf="${f}"><option value="">Choose the job</option>${live().filter(j=>j.status!=='done').sort((a,b)=>num(b.no)-num(a.no)).map(j=>`<option value="${esc(j.id)}"${j.id===v?' selected':''}>${esc([j.no,nm(j)].filter(Boolean).join(', '))}</option>`).join('')}</select></label>`;
function parcels(){const L=[];for(const o of G().S.orders){if(!o.ccf||o.status==='cancelled')continue;const j=jobOf(o.ccf.job),g=(j&&j.gdst||{})[o.id]||{},s=g.given?'given':g.rec||o.status==='delivered'?'rec':'ord';
    L.push({s,ts:o.ts,t:(o.lines||[]).map(l=>l.name+(l.qty>1?' × '+l.qty:'')).join(', '),sb:[j?nm(j)+(j.no?', job '+j.no:''):o.ccf.label,'order '+o.no].join(', '),w:s==='ord'?(o.status==='ready'?'Ready at GLO':'Ordered '+fD(G().dkey(o.ts))):s==='rec'?'Received':'Given',tone:s==='ord'&&o.status==='ready'?'good':'',b:j&&s!=='given'?{t:s==='ord'?'Received':'Give',d:{w:'gdst',id:j.id,v:o.id,k:s==='ord'?'rec':'given'}}:null})}
  for(const j of live()){if(!j.album&&j.kind!=='out')continue;const S=j.steps||{};if(j.imported&&!S.printing)continue;const s=S.albumDone?'given':S.qc?'rec':S.printing?'ord':S.confirmed?'todo':'';if(!s)continue;const k={todo:'printing',ord:'qc',rec:'albumDone'}[s],x=S[{todo:'confirmed',ord:'printing',rec:'qc',given:'albumDone'}[s]];
    L.push({s,ts:x.ts,t:'Album'+(j.albumSheets?', '+j.albumSheets+' sheets':''),sb:nm(j)+(j.no?', job '+j.no:''),w:{todo:'To send',ord:'At the printer',rec:'Received',given:'Given'}[s]+(s==='todo'?'':' '+fD(G().dkey(x.ts))),tone:s==='todo'?'wait':'',b:k?{t:{printing:'Send',qc:'Received',albumDone:'Give'}[k],d:{ca:'step',id:j.id,k}}:null})}
  return L.sort((a,b)=>String(b.ts).localeCompare(String(a.ts)))}
function wFrames(){const f=ui.f,L=parcels(),n=k=>L.filter(x=>x.s===k).length,it=frameItems(),gs=[...new Set(it.map(i=>i.g))],g=gs.includes(f.g)?f.g:gs[0],zs=it.filter(i=>i.g===g),z=zs.some(i=>i.id===f.z)?f.z:(zs[0]||{}).id;if(!n(ui.ftab)&&ui.ftab==='todo')ui.ftab='ord';
  const form=f.what==='album'?`${jobSel('f.job',f.job)}<p class="cwnote s6" style="margin:0">The next step asks for the printer's number, the sheets and the cost. The bill must be final first.</p>`:`${jobSel('f.job',f.job)}<label>Frame or print<select data-wf="f.g">${W.opts(gs,g)}</select></label><label>Size<select data-wf="f.z">${W.opts(zs.map(i=>[i.id,i.z+' · '+n0(i.price)]),z)}</select></label><label>How many?<input data-wf="f.qty" inputmode="numeric" value="${esc(f.qty||1)}"></label><label>Which photos?<input data-wf="f.det" value="${esc(f.det||'')}" placeholder="Photo numbers or link"></label>`;
  return`<div class="cwf"><label>What to order?<select data-wf="f.what">${W.opts([['frame','Frame or print from GLO Digital'],['album','Album to the printer']],f.what)}</select></label>${form}</div><button class="btn pri big" style="margin-bottom:14px;min-height:50px;font-size:15px" data-w="fgo">${f.what==='album'?'Send album to the printer':'Order from GLO Digital'}</button>
  ${W.tabs('ftab',[['todo','To send '+n('todo')],['ord','Ordered '+n('ord')],['rec','Received '+n('rec')],['given','Given '+n('given')]],ui.ftab)}${W.rows('parcels',L.filter(x=>x.s===ui.ftab).map(x=>({t:x.t,s:x.sb,v:x.w,tone:x.tone,b:x.b||false})),'Nothing here.')}`}
function frameGo(){const f=ui.f,j=jobOf(f.job);if(!j)return G().toast('Choose the job');if(f.what==='album')return X().stepModal(j.id,'printing');
  const it=frameItems(),gs=[...new Set(it.map(i=>i.g))],g=gs.includes(f.g)?f.g:gs[0],zs=it.filter(i=>i.g===g),z=zs.find(i=>i.id===f.z)||zs[0],det=String(f.det||'').trim();if(!z)return G().toast('GLO Digital has no frames in its list');if(!det)return G().toast('Write which photos: numbers or a link');
  const o=G().ccfOrder({job:j.id,label:X().jobLabel(j),lines:[{iid:z.id,qty:Math.max(1,num(f.qty)||1)}],details:det,by:X().myCid()});if(!o)return G().toast('Could not make the order');
  X().put('chat','job~'+j.id+'~'+G().uid(),{ch:'job~'+j.id,from:X().myCid(),text:'🖨 Ordered from GLO Digital: '+o.no+' – '+o.lines.map(l=>l.name+(l.qty>1?' ×'+l.qty:'')).join(', ')+'\n'+det,ts:G().nowISO()});
  ui.f={what:'frame'};ui.ftab='ord';G().toast('Sent to GLO Digital, order '+o.no)}

/* ---------- calendar and reminders ---------- */
const mon=(m,n)=>{const d=new Date(m+'-01T00:00');d.setMonth(d.getMonth()+n);return G().dkey(d).slice(0,7)};
function wCal(){const m=ui.cal||today().slice(0,7),E=live().flatMap(j=>(j.events||[]).filter(e=>e.date).map(e=>({j,e}))),f=new Date(m+'-01T00:00'),pad=(f.getDay()+6)%7,n=new Date(f.getFullYear(),f.getMonth()+1,0).getDate();
  const day=ui.day&&ui.day.startsWith(m)?ui.day:'',L=(day?E.filter(x=>x.e.date===day):E.filter(x=>x.e.date.startsWith(m)&&(m!==today().slice(0,7)||x.e.date>=today()))).sort((a,b)=>(a.e.date+(a.e.time||'')).localeCompare(b.e.date+(b.e.time||'')));
  return`<div class="row" style="flex-wrap:nowrap;margin-bottom:10px"><button class="btn" data-w="cal" data-v="-1" aria-label="Month before">←</button><b style="flex:1;text-align:center">${G().monL(m)}</b><button class="btn" data-w="cal" data-v="1" aria-label="Month after">→</button></div>
  <div class="cwcal">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<span class="d">${x}</span>`).join('')}${'<span></span>'.repeat(pad)}${Array.from({length:n},(_,i)=>{const d=m+'-'+G().pad(i+1),c=E.filter(x=>x.e.date===d).length;return`<button data-w="day" data-v="${d}" class="${d===today()?'to ':''}${d===day?'on':''}" aria-label="${G().fmtDY(d)}, ${c} event${c===1?'':'s'}">${i+1}${c?`<i>${c}</i>`:''}</button>`}).join('')}${'<span></span>'.repeat((7-(pad+n)%7)%7)}</div>
  <p class="cwnow">${day?G().fmtDY(day):'Events in '+G().monL(m)}</p>${W.rows('cal',L.map(({j,e})=>({t:[e.name||'Event',nm(j)].join(', '),s:[j.no&&'Job '+j.no,e.time,e.venue].filter(Boolean).join(', '),v:fD(e.date),vs:(e.crew||[]).map(c=>X().tname(c.who)||c.name).filter(Boolean).join(', ')||'No crew yet',tone:(e.crew||[]).length?'':'wait',b:{t:'Open',d:{ca:'job',id:j.id}}})),'No events.')}`}
function reminders(){const R=[],t=today();
  for(const r of balances())if(r.n<0&&!r.j.imported)R.push({p:0,t:'Balance late, '+nm(r.j),s:sub(r.j),v:n0(r.b),vs:-r.n+' days',tone:'bad',b:{t:'Payment',d:{ca:'pay',id:r.j.id}}});
  for(const j of live()){if(j.imported||j.status!=='active')continue;for(const[k,l]of X().flags(j))if(k==='late')R.push({p:1,t:l+', '+nm(j),s:sub(j),v:'Late',tone:'bad',b:{t:'Open',d:{ca:'job',id:j.id}}});
    for(const e of j.events||[])if(e.date>=t&&days(e.date)<=7&&!(e.crew||[]).length)R.push({p:1,t:'No crew yet, '+nm(j),s:[e.name,e.venue].filter(Boolean).join(', '),v:fD(e.date),tone:'wait',b:{t:'Open',d:{ca:'editjob',id:j.id}}})}
  for(const x of parcels())if(x.w==='Ready at GLO')R.push({p:2,t:'Frame ready at GLO, '+x.t,s:x.sb,v:'Ready',tone:'good',b:x.b});
  for(const q of quotes())if(-days(G().dkey(q.ts))>=3)R.push({p:3,t:'Quotation waiting, '+q.client,s:q.no+', '+rs(q.total),v:-days(G().dkey(q.ts))+' days',tone:'wait',b:{t:'WhatsApp',d:{ca:'qwa',id:q.id}}});
  for(const d of docs())if(d.validTo&&days(d.validTo)<=30)R.push({p:2,t:'Renew, '+d.name,s:d.kind,v:dWord(d.validTo)[0],tone:days(d.validTo)<0?'bad':'wait',b:{t:'Open',d:{a:'viewfile',ref:d.f.ref,type:d.f.type||''}}});
  return R.sort((a,b)=>a.p-b.p)}
const wRemind=()=>W.rows('rem',reminders(),'Nothing needs you now.');

/* ---------- accounts (owner and accountant) ---------- */
function moves(){const L=[];for(const x of pays())L.push({d:G().dkey(x.p.ts),t:nm(x.j),s:[x.j.no&&'Job '+x.j.no,x.p.method].filter(Boolean).join(', '),i:num(x.p.amt),o:0,a:x.p.into==='gdcash'?'gd':x.p.into||'ccf',k:'Customer payments',b:{t:'Bill',d:{w:'bill',id:x.j.id}}});
  for(const e of C().exp)L.push({d:e.date,t:e.sup||e.cat||'Expense',s:[e.cat,e.how].filter(Boolean).join(', '),i:0,o:num(e.amt),a:e.from||'ccf',k:e.cat||'Other',b:{t:'Change',d:{ca:'expense',id:e.id}}});
  for(const a of C().aus)if(num(a.credit))L.push({d:a.date,t:'Album printer',s:[a.ref,a.desc].filter(Boolean).join(', ')||'Paid',i:0,o:num(a.credit),a:a.from||'ccf',k:'Album printing',b:{t:'Open',d:{w:'nav',v:'t:money'}}});
  for(const sid in C().pay)for(const p of C().pay[sid])if(p.type==='paid')L.push({d:p.date,t:X().tname(sid),s:'Commission paid',i:0,o:num(p.amt),a:'ccf',k:'Commissions',b:{t:'Open',d:{w:'pay',id:sid}}});
  return L.filter(x=>x.d).sort((a,b)=>String(b.d).localeCompare(String(a.d)))}
const per=()=>ui.per||today().slice(0,7);
function wLedger(){const p=per(),A=moves(),L=A.filter(x=>(p==='all'||String(x.d).startsWith(p))&&(ui.acc==='all'||x.a===ui.acc)),i=sum(L,x=>x.i),o=sum(L,x=>x.o),K={};for(const x of L)if(x.o)K[x.k]=(K[x.k]||0)+x.o;
  const ms=[...new Set([today().slice(0,7),...A.map(x=>String(x.d).slice(0,7))])].sort().reverse();
  return`<div class="cwf"><label>Period<select data-wf="ui.per">${W.opts([...ms.map(m=>[m,G().monL(m)]),['all','All time']],p)}</select></label><label>Account<select data-wf="ui.acc">${W.opts([['all','All accounts'],['ccf','Candid Cine Frame'],['gd','Held or paid by GLO DIGITAL'],['owner','Owner']],ui.acc)}</select></label></div>
  ${W.rows('led',L.map(x=>({t:x.t,s:fD(x.d)+', '+x.s,v:(x.i?'+ ':'– ')+n0(x.i||x.o),tone:x.i?'good':'',b:x.b})),'No money moved in this period.')}
  <div class="cwsum" style="margin-top:12px"><span>Money in</span><span class="good">${n0(i)}</span></div><div class="cwsum"><span>Money out</span><span>${n0(o)}</span></div><div class="cwsum big"><span>${i-o<0?'More out than in':'Left after costs'}</span><b>${rs(i-o)}</b></div>
  ${Object.keys(K).length?`<p class="cwnow">Where the money went</p>${W.bars(Object.entries(K).sort((a,b)=>b[1]-a[1]),n0,'cat')}`:''}`}
const bankL=()=>G().S.bank.filter(b=>b.co==='ccf').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
function wBank(){const L=bankL(),nw=L.filter(b=>b.status==='new');return`<button class="btn pri big" style="margin-bottom:14px;min-height:50px;font-size:15px" data-a="stmtadd">Add a bank statement</button>${W.rows('bank',[...nw,...L.filter(b=>b.status!=='new')].map(b=>({t:b.desc||'Bank line',s:fD(b.date)+(b.dir==='in'?', money in':', money out')+(b.refLabel?', '+b.refLabel:''),v:n0(b.amt),vs:b.status==='new'?'To check':'Matched',tone:b.status==='new'?'wait':'good',b:b.status==='new'?{t:b.dir==='in'?'Match to job':'Add expense',d:{w:'bank',id:b.id}}:false})),'No Candid Cine Frame bank lines yet. Add a statement to start.')}`}
function bankMatch(id){const b=G().S.bank.find(x=>x.id===id);if(!b)return;const inn=b.dir==='in',g=inn?X().findJobForBank(String(b.desc||'').toUpperCase().split(/[^A-Z]+/).filter(w=>w.length>3),num(b.amt)):'';
  G().modal(`<h2>${inn?'Match to a job':'Add as an expense'}</h2><p>${esc(b.desc||'')}, ${fD(b.date)}, <b>${rs(b.amt)}</b></p>${inn?`<label>Job<select id="cwbj"><option value="">Choose the job</option>${X().jobOptions(g)}</select></label><p class="cwnote">This adds the payment to the job. If the payment is already on the job, press "Already added".</p>`:`<label>Expense<select id="cwbc">${W.opts(lists.cats())}</select></label><label>Paid to<input id="cwbs" value=""></label>`}<div class="row end"><button class="btn" id="cwbx">Already added</button><button class="btn pri" id="cwbg">${inn?'Add the payment':'Add expense'}</button></div>`);
  const fin=ch=>{G().put('bank',id,{...b,status:'done',by2:G().me().id,ts2:G().nowISO(),...ch});G().closeModal();G().toast('Saved');G().render()},q=s=>document.querySelector(s);
  q('#cwbx').onclick=()=>fin({cat:'other',note:'Already in the accounts'});
  q('#cwbg').onclick=()=>{if(inn){const j=q('#cwbj').value;if(!j)return G().toast('Choose the job');fin({cat:'ccfjob',ref:j,refLabel:X().addBankPay(j,b,id)})}
    else{const c=q('#cwbc').value,s=q('#cwbs').value.trim(),e=G().uid();X().put('exp',e,{date:b.date,amt:num(b.amt),cat:c,from:'ccf',how:'Bank',sup:s,note:'From bank statement',bank:id,ts:G().nowISO(),by:G().me().id});fin({cat:'expense',note:'Candid Cine Frame: '+c+(s?', '+s:'')})}}}
function wCheck(){const b=balances().filter(r=>r.n<0&&!r.j.imported),k=bankL().filter(x=>x.status==='new'),c=pays().filter(x=>x.p.chk),d=docs().filter(x=>x.validTo&&days(x.validTo)<=30),L=[];const a=(t,s,n,tone,id)=>{if(n)L.push({t,s,v:String(n),tone,b:{t:'Open',d:id}})};
  a('Late balances',rs(sum(b,r=>r.b))+' to collect',b.length,'bad',{w:'nav',v:'jobs'});a('Bank lines to match','Match each one to a job or an expense',k.length,'wait',{w:'nav',v:'bank'});a('Documents to renew',d.map(x=>x.name).join(', '),d.length,'wait',{w:'nav',v:'docs'});a('Old payments to confirm','From QuickBooks, before this app',c.length,'wait',{w:'show',v:'pays'});return W.rows('chk',L,'All checked.')}
function wInv(){const A=live().map(j=>{const m=X().money(j);if(!m)return null;const t=X().moneyTotal(j,m),p=X().moneyPaid(m),due=dueOf(X().firstDate(j));return{j,m,t,b:t-p,due,late:t-p>0&&due&&due<today()}}).filter(r=>r&&r.t>0),F={late:r=>r.late,unpaid:r=>r.b>0,paid:r=>r.b<=0},n=k=>A.filter(F[k]).length;
  return W.tabs('inv',[['late','Late '+n('late')],['unpaid','Not paid '+n('unpaid')],['paid','Paid '+n('paid')]],ui.inv)+W.rows('inv',A.filter(F[ui.inv]).sort((a,b)=>(!!a.j.imported-!!b.j.imported)||num(b.j.no)-num(a.j.no)).map(r=>{const w=dWord(r.due);return{t:nm(r.j),s:[r.j.no&&'Job '+r.j.no,r.m.invoiceNo&&'invoice '+r.m.invoiceNo,'total '+n0(r.t)].filter(Boolean).join(', '),v:r.b>0?n0(r.b):'Paid',vs:r.b>0?w[0]:'',tone:r.b>0?w[1]:'good',b:{t:'Bill',d:{w:'bill',id:r.j.id}}}}),'No invoices here.')}
function wExp(){const x=ui.x,L=C().exp.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  return`<div class="cwf"><label>Expense<select data-wf="x.cat">${W.opts(plus('cats',lists.cats()),x.cat)}</select></label>${inp('x.sup','Paid to',x.sup)}<label>Paid by<select data-wf="x.how">${W.opts(['Cash','Bank','Card'],x.how)}</select></label><label>From<select data-wf="x.from">${W.opts([['ccf','Candid Cine Frame'],['gd','GLO DIGITAL'],['owner','Owner']],x.from)}</select></label>${inp('x.date','Date',x.date||today(),'','type="date"')}${inp('x.amt','Amount (Rs)',x.amt,'','inputmode="decimal"')}</div><button class="btn pri big" style="margin-bottom:14px;min-height:50px;font-size:15px" data-w="exp">Add expense</button>
  ${W.rows('exp',L.map(e=>({t:e.sup||e.cat||'Expense',s:[e.sup?e.cat:'',fD(e.date),e.how].filter(Boolean).join(', '),v:n0(e.amt),b:{t:'Change',d:{ca:'expense',id:e.id}}})),'No expenses yet.')}`}
/* company papers: kept with the app's private documents, which only the owner and accountant can open */
const docs=()=>(G().S.inbox||[]).filter(x=>x.co==='ccf'&&x.docKind).map(x=>({id:x.id,name:x.name||'Document',kind:x.docKind,validTo:x.validTo||'',ts:x.ts,f:(x.files||[])[0]||{}})).sort((a,b)=>(a.validTo||'9').localeCompare(b.validTo||'9')||String(b.ts).localeCompare(String(a.ts)));
function wDocs(){const x=ui.doc=ui.doc||{};return`<div class="cwf"><label>Kind<select data-wf="doc.kind">${W.opts(plus('docs',lists.docs()),x.kind)}</select></label>${inp('doc.name','Name',x.name)}${inp('doc.to','Valid until, if it ends',x.to,'','type="date"')}<label>Photo or PDF<input type="file" id="cwdoc" accept="image/*,application/pdf"></label></div><button class="btn pri big" style="margin-bottom:14px;min-height:50px;font-size:15px" data-w="doc">Save document</button>
  ${W.rows('docs',docs().map(d=>{const w=d.validTo?dWord(d.validTo):['No end date',''];return{t:d.name,s:d.kind,v:d.validTo?fD(d.validTo):'No end date',vs:d.validTo&&days(d.validTo)<=30?(w[0]===fD(d.validTo)?`In ${days(d.validTo)} days`:w[0]):'',tone:d.validTo&&days(d.validTo)<=30?(days(d.validTo)<0?'bad':'wait'):'',b:{t:'Open',d:{a:'viewfile',ref:d.f.ref,type:d.f.type||''}}}}),'No documents yet.')}`}
async function saveDoc(btn){const x=ui.doc||{},f=(document.getElementById('cwdoc')||{files:[]}).files[0];if(!f)return G().toast('Choose the photo or PDF');btn.disabled=true;
  try{const up=await G().Store.upload(f),k=x.kind||lists.docs()[0],n=(x.name||'').trim()||k,me=G().me();await G().put('inbox',G().uid(),{files:[up],co:'ccf',docKind:k,name:n,validTo:x.to||'',status:'ok',read:{kind:'other',title:n,date:today(),company:'ccf'},filed:{coll:'kept',id:'',label:'📁 Candid Cine Frame documents'},by:me.id,byName:me.name||'',ts:G().nowISO()});ui.doc={};G().toast('Document saved');G().render()}catch(e){G().toast('Could not save: '+(e.message||e));btn.disabled=false}}
const CKW={in:['Working','good'],back:['Working','good'],brkback:['Working','good'],lunch:['At lunch','wait'],brk:['On a break','wait'],out:['Gone home','']};
function wStaff(){const mo=today().slice(0,7);return W.rows('staff',X().team().filter(t=>t.role!=='owner').sort((a,b)=>(a.role==='freelancer')-(b.role==='freelancer')).map(t=>{const s=CKW[X().clockState(t.id).last]||['Not in',''],E=sum(X().earnings(t.id).filter(e=>String(e.date).startsWith(mo)),e=>e.amt);return{t:t.name,s:(t.role==='freelancer'?'Freelancer':'Staff')+', earned '+n0(E)+' this month',v:t.role==='freelancer'?'':s[0],tone:s[1],b:{t:'Pay',d:{w:'pay',id:t.id}}}}),'No staff yet.')}
const pkgName=j=>{const p=X().pkgById(j.pkg);return j.kind==='out'?'Album printing':p?p.name:'Custom'},yearJobs=()=>C().jobs.filter(j=>j.status!=='cancelled'&&String(X().firstDate(j)).startsWith(today().slice(0,4)));
/* the lines behind each number on Accounts and Reports */
function lines(k,id){const m=today().slice(0,7),mv=(t,A,f)=>W.lines(t,A.map(x=>({t:x.t,s:fD(x.d)+', '+x.s,v:n0(x.i||x.o),tone:x.i?'good':'',b:x.b})),['Total',rs(sum(A,f))]),A=moves(),of=(q,s)=>A.filter(x=>x[s]&&String(x.d).startsWith(q)),J=(t,L,tot)=>W.lines(t,L,tot);
  if(k==='in')return mv('Money in, '+G().monL(id||m),of(id||m,'i'),x=>x.i);if(k==='out')return mv('Money out, '+G().monL(id||m),of(id||m,'o'),x=>x.o);
  if(k==='left')return W.lines('Left after costs, '+G().monL(m),A.filter(x=>String(x.d).startsWith(m)).map(x=>({t:x.t,s:fD(x.d)+', '+x.s,v:(x.i?'+ ':'– ')+n0(x.i||x.o),tone:x.i?'good':'',b:x.b})),['Left after costs',rs(sum(A.filter(x=>String(x.d).startsWith(m)),x=>x.i-x.o))]);
  if(k==='cat'){const p=per();return mv(id,A.filter(x=>x.o&&x.k===id&&(p==='all'||String(x.d).startsWith(p))&&(ui.acc==='all'||x.a===ui.acc)),x=>x.o)}
  if(k==='owe'){const b=balances();return J('Customers owe us',b.map(r=>{const w=dWord(r.due);return{t:nm(r.j),s:[r.j.no&&'Job '+r.j.no,'total '+n0(r.t)].filter(Boolean).join(', '),v:n0(r.b),vs:w[0],tone:w[1],b:{t:'Bill',d:{w:'bill',id:r.j.id}}}}),['Total',rs(sum(b,r=>r.b))])}
  if(k==='pkg'){const L=yearJobs().filter(j=>pkgName(j)===id);return J(id+', '+today().slice(0,4),L.map(j=>({t:nm(j),s:j.no?'Job '+j.no:'',v:fD(X().firstDate(j)),b:{t:'Bill',d:{w:'bill',id:j.id}}})),['Events',String(L.length)])}}
function wReport(){const A=moves(),M=Array.from({length:6},(_,i)=>mon(today().slice(0,7),i-5)),jobs=yearJobs(),K={};for(const j of jobs){const k=pkgName(j);K[k]=(K[k]||0)+1}
  return`<p class="cwnow" style="margin-top:0">Money in, last 6 months</p>${W.bars(M.map(m=>[G().monL(m),sum(A.filter(x=>String(x.d).startsWith(m)),x=>x.i),m]),n0,'in')}<p class="cwnow">Money out, last 6 months</p>${W.bars(M.map(m=>[G().monL(m),sum(A.filter(x=>String(x.d).startsWith(m)),x=>x.o),m]),n0,'out')}<p class="cwnow">Events in ${today().slice(0,4)}, by package</p>${Object.keys(K).length?W.bars(Object.entries(K).sort((a,b)=>b[1]-a[1]).slice(0,8),n0,'pkg'):'<p class="cwnone">No events yet.</p>'}`}
function tilesAcc(){const L=moves().filter(x=>String(x.d).startsWith(today().slice(0,7))),i=sum(L,x=>x.i),o=sum(L,x=>x.o),b=balances();return W.tiles([{t:'Money in this month',v:rs(i),d:{w:'ln',v:'in'}},{t:'Money out this month',v:rs(o),d:{w:'ln',v:'out'}},{t:'Left after costs',v:rs(i-o),d:{w:'ln',v:'left'}},{t:'Customers owe us',v:rs(sum(b,r=>r.b)),d:{w:'ln',v:'owe'}},{t:'Bank lines to check',v:String(bankL().filter(x=>x.status==='new').length),d:{w:'nav',v:'bank'}}])}

/* ---------- pages ---------- */
const LISTS=[['pkgs','Packages and prices'],['extras','Extras and prices'],['albums','Album prices'],['types','Event types'],['meth','Ways of paying'],['cats','Kinds of expense'],['docs','Kinds of document']];
const NOTE={pkgs:'Couples see these names and prices on your client page too. Remove hides a package; old jobs keep it.',albums:'Used for new orders. Bills already made stay the same.',extras:'Used for new orders. Bills already made stay the same.'};
/* tell the owner when someone else changes money (playbook rule 4) */
const tell=t=>{const m=G().me();if(m&&m.role!=='owner')X().notifyOwner('🔔 '+m.name+': '+t)};
function getList(k){return k==='pkgs'?X().set().packages.map(p=>({n:p.name,p:p.price,id:p.id,off:p.web===false})).filter(x=>!x.off):k==='albums'?X().albumList().map(a=>({n:a[0],p:a[1]})):k==='extras'?lists.extras().map(x=>({...x})):lists[k]().map(n=>({n}))}
function putList(k,L){if(k==='pkgs'){const P=X().set().packages,by=new Map(P.map(p=>[p.id,p])),on=L.map(x=>({...(by.get(x.id)||{id:x.id||'p'+G().uid(),photo:true}),name:x.n,price:num(x.p)})),ids=new Set(on.map(x=>x.id));X().saveSet({packages:[...on,...P.filter(p=>!ids.has(p.id)).map(p=>({...p,web:false}))]})}
  else if(k==='albums')X().saveSet({albumPrices:L.map(x=>[x.n,num(x.p)])});else W.setLook('ccf',k,k==='extras'?L.map(x=>({n:x.n,p:num(x.p)||''})):L.map(x=>x.n).filter(Boolean))}

/* ---------- widgets on the owner's Home (the app's own dashboard, dash.js: Arrange moves, resizes, adds and removes them) ---------- */
const wOrder=()=>`${dirty()?'<div class="cwclr"><button class="lnk" data-w="clear">Clear all</button></div>':''}${wForm()}<h4>Items</h4>${wItems()}<h4>Payment</h4>${wPay()}`;
const wLists=()=>`<label>List<select data-w="lists">${W.opts([['','Choose a list'],...LISTS],W.st.list)}</select></label>${W.st.list?W.listEd('',NOTE[W.st.list],getList(W.st.list),['pkgs','extras','albums'].includes(W.st.list)):''}`;
/* id: [name, icon, what it shows, width, on the dashboard from the start, drawing] */
const DEFS={bar:['Orders and money','📊','Quotations, orders, paid today, ready to give, balance to receive',4,1,()=>tilesOrders()],
  order:['New order','🧾','Customer, event, items with a plus, discount, advance',4,1,wOrder],bill:['Bill','🖨','The bill of the order: print, WhatsApp, email',4,1,()=>wBill()],
  jobs:['Jobs and money','💼','Every job with its balance, payments and bill',2,1,()=>wJobs()],inv:['Invoices','📄','Unpaid and paid invoices',2,1,()=>wInv()],
  frames:['Frames and albums','🖼','Order a frame from GLO, received, given',2,1,()=>wFrames()],lists:['My lists and prices','✏️','Change packages, extras, albums, event types and other choices',2,1,wLists],
  cal:['Shoot calendar','📆','The month with all events',2,0,()=>wCal()],rem:['Reminders','⏳','What needs to be done next',2,0,()=>wRemind()],
  acc:['Accounts','📚','Income, costs and what is left',4,0,()=>tilesAcc()+wLedger()],exp:['Expenses','💸','Add an expense and see the last ones',2,0,()=>wExp()],bank:['Bank','🏦','Bank lines to match',2,0,()=>wBank()],
  docs:['Company documents','📁','Registration, insurance, agreements',2,0,()=>wDocs()],staff:['Staff pay','🧮','What each person earned',2,0,()=>wStaff()],rep:['Reports','📈','Months and packages',2,0,()=>wReport()],chk:['Needs checking','🔎','Payments and bills to look at',2,0,()=>wCheck()]};
/* one short line for a folded widget */
const cnt=(n,a,none)=>n?n+' '+a:none;
const SUMS={bar:()=>{const b=balances();return rs(sum(b,x=>x.b))+' to receive'},
  order:()=>dirty()?{t:[draft().client||'No name yet',rs(sums().total),'not saved'].join(', '),bad:1}:'Tap to write an order',
  bill:()=>{const b=billOf(viewNow());return b&&(b.client||b.total)?[b.client,b.ref.replace(', not saved yet',''),rs(b.total)].filter(Boolean).join(', '):'No bill open'},
  jobs:()=>{const b=balances(),l=b.filter(r=>r.n<0).length;return b.length?{t:cnt(b.length,'to receive')+(l?`, ${l} late`:''),bad:l}:'All paid'},
  inv:()=>cnt(balances().length,'not paid','All paid'),
  frames:()=>{const L=parcels(),n=k=>L.filter(x=>x.s===k).length;return[n('todo')&&n('todo')+' to send',n('ord')&&n('ord')+' ordered',n('rec')&&n('rec')+' to give'].filter(Boolean).join(', ')||'Nothing waiting'},
  lists:()=>'Packages, extras, prices',cal:()=>cnt(coming().length,'events coming','No events'),rem:()=>cnt(reminders().length,'to do','Nothing needs you')};
const PRE='o_',slot=id=>['form','items','pay'].includes(id)?'order':id==='led'?'acc':id;
let must='';
/* defs of the app's dashboard: greeting first, then the order part, then the widgets that were there before */
function widgets(old){const {hero,wx,msgs,...rest}=old,mine=on=>Object.fromEntries(Object.entries(DEFS).filter(([,d])=>!!d[4]===on).map(([k,d])=>[PRE+k,{t:d[0],icon:d[1],desc:d[2],w:d[3],on:!!d[4],sum:SUMS[k],html:()=>`<div class="cwo" id="cw-${k}">${d[5]()}</div>`}]));return{hero,wx,msgs,...mine(true),...rest,...mine(false)}}
/* a widget that was taken off but is asked for (Change this order, Bill): show it again */
const stored=L=>L&&L.length&&must&&!L.some(x=>x.id===PRE+must)?[{id:PRE+must,w:4,h:'a'},...L]:L;
/* draw again and keep the place: used after a choice in a drop-down, when the box itself still has the focus */
function redraw(){const a=document.activeElement,k=a&&(a.dataset.wf?`[data-wf="${a.dataset.wf}"]`:a.dataset.wl2!=null?`[data-wl2="${a.dataset.wl2}"][data-f="${a.dataset.f}"]`:a.dataset.w?`[data-w="${a.dataset.w}"]${a.dataset.v?`[data-v="${CSS.escape(a.dataset.v)}"]`:''}${a.dataset.id?`[data-id="${CSS.escape(a.dataset.id)}"]`:''}`:'');const y=scrollY;G().render();scrollTo(0,y);if(k){const n=document.querySelector(k);if(n)n.focus({preventScroll:true})}}
function live2(){DASH.resum('ccf',PRE+'bill');const s=document.getElementById('cwsum');if(s)s.innerHTML=sumHTML();const t=document.getElementById('cwtot');if(t)t.textContent=rs(sums().total);const b=document.getElementById('cwbill');if(b&&dirty())b.innerHTML=paper(billOf(null));const bk=document.querySelectorAll('[data-w="book"]');if(!draft().id)bk.forEach((x,i)=>x.textContent=num(draft().adv)?'Take advance and book':x.closest('.cwact')?'Book the job':'Book without advance');if(ui.err){ui.err='';const e=document.getElementById('cwerr');if(e)e.hidden=true}}
function see(id){const e=document.getElementById('cw-'+id),d=e&&(e.closest('.dw')||e);if(d)scrollTo(0,Math.max(0,d.getBoundingClientRect().top+scrollY-(W.phone()?8:(document.querySelector('header')||{offsetHeight:0}).offsetHeight+8)))}
function go(id){ui.openJob='';if(id.startsWith('t:')){CCF.ui.tab=id.slice(2);G().render();scrollTo(0,0);return}
  CCF.ui.tab='home';must=slot(id);DASH.unfold('ccf',PRE+must);G().render();see(must)}
function on(){return!!(window.CCF&&G().me()&&G().inCCF())}
document.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b||b.tagName==='SELECT'||!on())return;const a=b.dataset.w,id=b.dataset.id,v=b.dataset.v;
  const A={nav:()=>{go(v)},ladd:()=>{const L=getList(W.st.list);L.push({n:'New item',p:''});putList(W.st.list,L);redraw();const i=document.querySelectorAll('[data-wl][data-f="n"]');if(i.length){i[i.length-1].focus();i[i.length-1].select()}},lrm:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Yes?';return}const L=getList(W.st.list);L.splice(+id,1);putList(W.st.list,L);redraw()},lmv:()=>{const L=getList(W.st.list),i=+id,j=i+ +v;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];putList(W.st.list,L);redraw()},
    clear:()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again to clear';return}reset();redraw()},cancel:()=>{reset();redraw()},addline:()=>{const L=draft().lines;if(!L.length)L.push(PICK());L.push(PICK());keep();redraw();const s=document.querySelectorAll('[data-wf="add"]'),n=s[s.length-1];if(n){n.focus({preventScroll:true});n.scrollIntoView({block:'nearest'})}},addown:()=>{const L=draft().lines;while(L.length&&L[L.length-1].pick)L.pop();addItem('own');keep();redraw();lastName()},rmline:()=>{draft().lines.splice(+id,1);keep();redraw()},
    quote:()=>{saveQuote();after()},book:()=>{if(b.dataset.b)return;b.dataset.b=1;saveJob();after()},
    bprint:()=>printBill(),bwa:()=>waBill(),bmail:()=>mailBill(),
    show:()=>{ui.show=v;ui.q='';ui.age='all';go('jobs')},
    openjob:()=>{ui.openJob=ui.openJob===id?'':id;redraw()},bill:()=>{swap(()=>{ui.view={job:id};ui.done=null;go('bill')})},billq:()=>{swap(()=>{ui.view={quote:id};ui.done=null;go('bill')})},
    loadjob:()=>{swap(()=>{loadJob(id);go('form')})},loadquote:()=>{swap(()=>{loadQuote(id);go('form')})},
    tab:()=>{ui[id]=v;W.open.jobs=W.open.parcels=W.open.inv=false;redraw()},all:()=>{W.open[v]=!W.open[v];redraw()},
    gdst:()=>{const j=jobOf(id),o=j&&(j.gdst||{})[v]||{};if(!j)return;X().put('jobs',id,{...j,gdst:{...(j.gdst||{}),[v]:{...o,rec:o.rec||G().nowISO(),...(b.dataset.k==='given'?{given:G().nowISO()}:{}),by:G().me().id}}});G().toast(b.dataset.k==='given'?'Given to the customer':'Received');redraw()},
    fgo:()=>{frameGo();if(ui.ftab==='ord')redraw()},cal:()=>{ui.cal=mon(ui.cal||today().slice(0,7),+v);ui.day='';redraw()},day:()=>{ui.day=ui.day===v?'':v;redraw()},
    ln:()=>lines(v,id),bank:()=>bankMatch(id),doc:()=>saveDoc(b),pay:()=>{CCF.ui.who=id;go('t:pay')},
    exp:()=>{const x=ui.x;if(!(num(x.amt)>0))return G().toast('Enter the amount');X().put('exp',G().uid(),{date:x.date||today(),amt:num(x.amt),cat:x.cat||lists.cats()[0],from:x.from||'ccf',how:x.how||'Cash',sup:(x.sup||'').trim(),job:null,note:'',ts:G().nowISO(),by:G().me().id});tell(`added a Candid Cine Frame expense · ${(x.sup||'').trim()||x.cat||lists.cats()[0]} · ${rs(num(x.amt))}`);ui.x={cat:x.cat,how:x.how,from:x.from};G().toast('Expense added');redraw()}};
  if(A[a]){e.preventDefault();A[a]()}});
/* an unsaved order is on the screen: ask before it is replaced */
function swap(f){if(!dirty())return f();G().modal(`<h2>An order is not saved yet</h2><p>${esc(draft().client||'No name yet')}, ${rs(sums().total)}. Clear it and go on?</p><div class="row end"><button class="btn" data-a="close">Keep it</button><button class="btn pri" id="cwsw">Clear it</button></div>`);document.getElementById('cwsw').onclick=()=>{G().closeModal();reset();f()}}
function lastName(i){const n=[...document.querySelectorAll('[data-wl2][data-f="name"]')],e=i==null?n[n.length-1]:n.find(x=>+x.dataset.wl2===i);if(e)e.focus()}
function after(){if(!ui.err)DASH.unfold('ccf',PRE+'bill');redraw();const e=ui.err&&document.getElementById('cwerr');if(e){e.scrollIntoView({block:'center'});if(W.phone())G().toast(ui.err)}else see(W.phone()?'bill':'order')}
/* a new choice for a drop-down: ask the name (and price), save it in the list, use it */
function addNew(k,done){const it=k==='item';G().modal(`<h2>${it?'New item for my list':'Add to the list'}</h2><p>${it?'You can choose it in every new order.':esc((LISTS.find(x=>x[0]===k)||[])[1]||'')}</p><label>Name<input id="cwnn" autocomplete="off"></label>${it?`<div class="g2"><label>Price (Rs)<input id="cwnp" inputmode="decimal" placeholder="0"></label><label>Group<select id="cwng"><option value="extras">Extras</option><option value="albums">Album printing</option></select></label></div>`:''}<div class="row end"><button class="btn" data-a="close">Cancel</button><button class="btn pri" id="cwng2">Add</button></div>`);
  const $=i=>document.getElementById(i),go=()=>{const n=$('cwnn').value.trim();if(!n)return G().toast('Type a name');const l=it?$('cwng').value:k,p=it?num($('cwnp').value):0,L=getList(l),had=L.find(x=>x.n.toLowerCase()===n.toLowerCase());if(had&&it)return G().toast('This name is already in the list');if(!had){L.push({n,p});putList(l,L);if(it)tell(`added an item · ${n} · ${rs(p)}`)}G().closeModal();done(had?had.n:n,l);redraw();G().toast(had?'It was already in the list':'Added to the list')};
  $('cwng2').onclick=go;$('cwnn').onkeydown=e=>{if(e.key==='Enter')go()};$('cwnn').focus()}
function setF(t){const f=t.dataset.wf,v=t.value;if(f.startsWith('ui.')){ui[f.slice(3)]=v;return'ui'}if(f.startsWith('f.')){ui.f[f.slice(2)]=v;return'f'}if(f.startsWith('x.')){ui.x[f.slice(2)]=v;return'x'}if(f.startsWith('doc.')){(ui.doc=ui.doc||{})[f.slice(4)]=v;return'x'}if(f==='add')return'add';draft()[f]=v;keep();return'd'}
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!on()||t.tagName==='SELECT')return;
  if(t.dataset.wf){const k=setF(t);if(k==='d')live2();if(t.dataset.wf==='ui.q'){const h=document.createElement('div');h.innerHTML=wJobs();document.getElementById('cwjobs').innerHTML=h.querySelector('#cwjobs').innerHTML}}
  if(t.dataset.wl2!=null){const x=draft().lines[+t.dataset.wl2];if(!x)return;x[t.dataset.f]=t.value;const a=document.getElementById('cwa'+t.dataset.wl2);if(a)a.textContent=n0(amt(x));keep();live2()}});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!on())return;
  if(t.dataset.w==='lists'){W.st.list=t.value;redraw();return}
  if(t.dataset.wl!=null){const L=getList(W.st.list),x=L[+t.dataset.wl];if(!x)return;if(t.dataset.f==='n'&&!t.value.trim()){t.value=x.n;return G().toast('A name is needed')}x[t.dataset.f]=t.dataset.f==='n'?t.value.trim():t.value;if(t.dataset.f==='p')tell(`changed price · ${x.n} · ${rs(num(x.p))}`);putList(W.st.list,L);G().toast('Saved');return}
  if(t.dataset.wf&&t.tagName==='SELECT'&&t.value[0]==='+'){const f=t.dataset.wf,i=+t.dataset.i,k=t.value.slice(1);redraw();addNew(k,(n,l)=>{if(k==='item'){const c=l==='albums'?'alb':'ext',L=(catsOf().find(x=>x[0]===c)||[,,[]])[2];addItem(c+'|'+L.findIndex(x=>x.n===n),i);keep()}else setF({dataset:{wf:f},value:n})});return}
  if(t.dataset.wf&&t.tagName==='SELECT'){const k=setF(t);if(k==='add'){if(!t.value)return;const own=t.value==='own',i=+t.dataset.i;addItem(t.value,i);keep();redraw();if(own)lastName(i);return}if(k==='ui'||k==='f')redraw();else if(k==='d')live2()}
  if(t.dataset.wf==='date'||t.dataset.wf==='no')live2()});
return{widgets,stored,ui,go,docs};
})();
