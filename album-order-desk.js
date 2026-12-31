/* Album-only client link, the studio's side (owner, voice, 30 Dec 2026). Inside every album-only job (kind "out"): make the link, then open the album order.
   The client's page is album-order.html, the server setup-album-order.sql, the shared rules album-order-core.js.
   The order (prices, sheets, what the client accepted, questions, what happened) stands in the table album_link and is reached only through album_link_staff:
   the owner, and the people ticked under "Who can change prices & invoices". Album pages stay in the job's gallery, invoice and payments in the job's money record, printing and delivery in the job's steps.
   Every step can be marked and undone here by hand. */
window.ALINK=(()=>{
const X=new Proxy({},{get:(_,k)=>window.GLOAPP[k]}),ccf=()=>CCF.x,K=window.AORD,{num,sum,rateKey,accOk,totOk,waiting,STEPS,isDone}=K;
const esc=s=>X.esc(s),rs=n=>X.rs(n),$=s=>document.querySelector(s),nil=v=>v&&typeof v==='object'?v:null;
let L=null,at0=0,busy=false,open='',err='',D={},fold={};
const own=()=>{const m=X.me();return!!m&&m.role==='owner'},can=()=>ccf().canInv()&&ccf().mgr(),job=id=>ccf().C.jobs.find(j=>j.id===id),row=id=>(L||[]).find(r=>r.job===id);
const rnd=(n,abc)=>{const a=new Uint32Array(n);crypto.getRandomValues(a);return[...a].map(x=>abc[x%abc.length]).join('')};
const url=c=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'album-order.html?a='+c;
const msg=r=>`Hello${r.d.contact?' '+r.d.contact:''}, here is the page for your album, ${r.d.client}:\n${url(r.code)}\nPIN: ${r.pin}\n\nYou can see the quotation ${r.d.no}, accept it, share the photos, check the album pages and see the invoice there.\n\nCandid Cine Frame`;
const SAY={rights:'Only the owner, or someone the owner allows to change prices, can do this',stale:'The client changed something meanwhile. Please look and try again.',pages:'Add the album pages in the gallery first',bad:'Please check the numbers',job:'This job has no album link',long:'That is too long'};
async function ask(act,p={}){const{data,error}=await X.Store.sb.rpc('album_link_staff',{p_act:act,p});if(error)throw new Error(error.message);
  if(data.error==='signin')throw Object.assign(new Error('Type your PIN first'),{pin:true});if(data.error==='stale'){L=(await X.Store.sb.rpc('album_link_staff',{p_act:'list',p:{}})).data.list||L}if(data.error)throw new Error(SAY[data.error]||data.error);L=data.list;at0=Date.now();return data}
/* what the client did meanwhile: looked up again when a job or an order is opened, and drawn again only if something is new */
async function fresh(){if(busy||!L||Date.now()-at0<15000)return;busy=true;const was=JSON.stringify(L);try{await ask('list')}catch(e){}at0=Date.now();busy=false;if(JSON.stringify(L)===was)return;if($('#modal.on #aldesk')){if(!Object.keys(D).length)paint()}else if($('#modal.on [data-alj]')&&CCF.reopen)CCF.reopen()}

/* one order as the rules see it: the saved order plus gallery, job steps and money */
function view(id){const r=row(id),j=job(id);if(!r||!j)return null;const m=ccf().money(j),st=j.steps||{},g=r.g,d=r.d,p={rate:0,fee:0,crate:0,cfee:0,...d.p};
  return{...d,p,copies:num(d.copies),sheets:num(d.sheets),acc:nil(d.acc),photos:nil(d.photos),tot:nil(d.tot),ok:nil(d.ok),ask:d.ask||[],told:d.told||[],log:d.log||[],round:g?g.round:1,pages:g?g.pages:0,prev:nil(d.prev),
    corr:g&&g.sent&&!g.ok?{ts:g.sent,n:num(g.notes)}:null,alb:st.confirmed||null,print:st.qc||null,deliv:st.albumDone||null,
    inv:nil(d.inv)&&m&&m.invoiceNo?{...d.inv,no:m.invoiceNo,total:ccf().moneyTotal(j,m)}:null,pays:m?(m.pays||[]).filter(x=>!x.chk):[]}}
const log=(d,x)=>[{t:X.nowISO(),who:(X.me()||{}).name||'Studio',x},...(d.log||[])].slice(0,60);
const save=(id,ch,x)=>{const r=row(id),d={...r.d,...ch};d.log=log(r.d,x);return ask('save',{job:id,rev:r.rev,d})};
/* a job step without a message to the client */
const step=(id,k,on)=>{const j=job(id),st={...(j.steps||{})};if(on===!!st[k])return;const ts=X.nowISO(),by=ccf().myCid()||'';if(on)st[k]={ts,by};else delete st[k];ccf().put('jobs',id,{...j,steps:st,log:[...(j.log||[]),{ts,by,s:(on?'':'undo ')+k}]})};

/* ---------- inside the job ---------- */
function turn(o){const k=K.next(o),W=waiting(o),q=o.ask.filter(a=>!a.done).length;
  if(q)return['The client asked something',`${q} question${q>1?'s':''} below. Change the order if needed, then press Answered.`];
  if(W.length)return['A payment to check',`The client says ${rs(W[0].amt)} is paid${W[0].ref?', reference '+W[0].ref:''}. Look in the bank first.`];
  if(K.invOld(o))return['The invoice is out of date',`It says ${rs(o.inv.total)}, the total is now ${rs(sum(o).total)}.`,['inv','Make the invoice again']];
  if(!num(o.p.rate))return['Your turn: type the prices','The client sees them as soon as you save.'];
  return{acc:['Waiting for the client',o.acc?'The prices were changed, so the client is asked to accept again.':'The quotation is not accepted yet.'],photos:['Waiting for the client','Accepted. The photos are not shared yet.'],
    tot:['Your turn: count the sheets','Look at the photos, type the number of sheets below, then send the total.'],ok:['Waiting for the client',`The total of ${rs(sum(o).total)} is with them.`],
    prev:[o.round>1?'Your turn: change the pages':'Your turn: design the album',o.pages?`${o.pages} pages are in the gallery. Show them when they are right.`:'Add the pages in the gallery, then show them to the client.',['show',o.round>1?'Show the new pages':'Show the pages to the client']],
    alb:o.corr?['Your turn: change the pages',`${o.corr.n} correction${o.corr.n===1?'':'s'} in the gallery. This hides the pages from the client until you show the new ones.`,['change','Start changing the pages']]:['Waiting for the client','They are checking the album.'],
    print:o.inv?['Your turn: print the album','The client confirmed it. Press this when it is printed and bound.',['mark','Printed and bound','print']]:['Your turn: make the invoice','The client confirmed the album.',['inv','Make the invoice']],
    deliv:['Your turn: deliver it','',['mark','Delivered','deliv']],end:K.due(o)>0?['Delivered, balance open',rs(K.due(o))+' is still to come.']:o.inv?['All done','Delivered and paid.']:['Delivered, no invoice yet','',['inv','Make the invoice']]}[k]}
const B=(a,t,c='',v='')=>`<button type="button" class="btn sm ${c}" data-al="${a}" data-v="${esc(v)}">${t}</button>`;
function jobBlock(j){if(j.kind!=='out'||j.ord||!can()||!X.Store||!X.Store.sb)return'';
  if(!L){if(!busy){busy=true;ask('list').then(()=>{busy=false;if($('#modal.on [data-alj]')&&CCF.reopen)CCF.reopen()},e=>{busy=false;const b=$('[data-alj]');if(b)b.innerHTML=e.pin?`<button class="btn sm" data-al="again">Type your PIN to see the album link</button>`:`<span class="sm mut">${esc(e.message)}</span>`})}
    return`<h3>Album link for the client</h3><div data-alj class="sm mut">Loading…</div>`}
  fresh();const r=row(j.id),at=`data-id="${esc(j.id)}"`;
  if(!r)return`<h3>Album link for the client</h3><div data-alj><p class="sm mut">One link and a PIN: the quotation to accept, the photos, the album pages and the invoice. Nothing is sent by itself.</p><button class="btn sm pri" data-al="make" ${at}>Make the album link</button></div>`;
  const t=turn(view(j.id));
  return`<h3>Album link for the client</h3><div class="card" data-alj><b>${esc(t[0])}</b><div class="sm mut">${esc(t[1])}</div><div class="row" style="flex-wrap:wrap;margin-top:8px"><button class="btn sm pri" data-al="open" ${at}>Open the album order</button><button class="btn sm" data-ca="copy" data-t="${esc(msg(r))}">Copy the message with link and PIN</button></div></div>`}

/* ---------- the album order ---------- */
const val=(id,v)=>esc(D[id]??v??''),f=(id,l,v,more='',hint='')=>`<label>${l}${hint?` <span class="sm mut">${hint}</span>`:''}<input id="${id}" value="${val(id,v)}" ${more}></label>`;
const get=id=>{const e=document.getElementById(id);return(e?e.value:D[id]??'').trim()},clear=(...a)=>a.forEach(k=>delete D[k]);
const box=(k,t,h)=>`<details class="card" data-alf="${k}" style="margin-top:12px"${fold[k]?' open':''}><summary style="cursor:pointer;font-weight:700;min-height:36px">${t}</summary>${h}</details>`;
const when=t=>t?X.fmtDT(t):'',bad=k=>`<p class="sm" role="alert" style="color:var(--red);font-weight:700;margin:6px 0 0">${err&&err[0]===k?esc(err[1]):''}</p>`;
const TELL={acc:o=>o.acc&&`By ${o.acc.name}, ${when(o.acc.ts)}${o.acc.po?', order number '+o.acc.po:''}`,photos:o=>o.photos&&when(o.photos.ts),tot:o=>o.tot&&`${o.sheets} sheets, ${rs(sum(o).total)}`,ok:o=>o.ok&&`${rs(o.ok.total)}, by ${o.ok.name}`,prev:o=>o.prev&&`Round ${o.round}, ${when(o.prev.ts)}`,alb:o=>o.alb&&when(o.alb.ts),print:o=>o.print&&when(o.print.ts),deliv:o=>o.deliv&&when(o.deliv.ts)};
function body(){const o=view(open),r=row(open);if(!o)return'<p>This album link is not there any more.</p>';const[h,p,b]=turn(o),nx=K.next(o),W=waiting(o),ok=u=>/^https:\/\//i.test(u||'');
  return`<h2 style="margin-bottom:2px">${esc(o.client)}: ${esc(o.title)}</h2><p class="sm mut" style="margin:0 0 12px">Quotation ${esc(o.no)}. The client's page shows every change at once.</p>
  <div class="card" style="border:2px solid var(--goldf)"><b style="font-size:17px">${esc(h)}</b><div>${esc(p)}</div>${b?`<div class="row" style="margin-top:8px">${B(b[0],b[1],'pri',b[2]||'')}</div>`:''}${bad('now')}</div>
  ${o.ask.length?`<h3>Questions from the client</h3>${o.ask.map((q,i)=>`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span style="flex:1;white-space:pre-line${q.done?';color:var(--mut)':''}">${esc(q.t)}<br><span class="sm mut">${when(q.ts)}</span></span>${B('askdone',q.done?'Open again':'Answered','',i)}</div>`).join('')}`:''}
  <h3>Prices and sheets</h3><div class="g2">${f('alrate','One sheet, Rs',o.p.rate||'','inputmode="decimal"')}${f('alfee','Design and binding, Rs',o.p.fee||'','inputmode="decimal"')}${f('alcrate','Extra copy, one sheet, Rs',o.p.crate||'','inputmode="decimal"')}${f('alcfee','Extra copy, binding, Rs',o.p.cfee||'','inputmode="decimal"')}${f('alsheets','Number of sheets',o.sheets||'','inputmode="numeric"','(empty until the photos are here)')}${f('alcopies','Extra copies',o.copies,'inputmode="numeric"')}${f('aldisc','Discount, Rs',num(o.disc)||'','inputmode="decimal"')}</div>
  <p style="margin:10px 0 0"><span id="altl"></span> <b id="alt" style="font-size:19px"></b></p>${accOk(o)?'<p class="sm mut" style="margin:4px 0 0">If you change a price, the client is asked to accept again.</p>':''}${bad('price')}<div class="row" style="margin-top:8px">${B('price','Save')}${B('total',o.tot?'Save and send the new total':'Save and send the total')}</div>
  ${o.photos?`<h3>Photos and cover</h3><p class="sm" style="overflow-wrap:anywhere;margin:0">${ok(o.photos.link)?`<a href="${esc(o.photos.link)}" target="_blank" rel="noopener noreferrer">${esc(o.photos.link)}</a>`:'No link saved'}<br>${esc(o.photos.cover||'')}</p>${o.photos.note?`<p class="sm mut" style="white-space:pre-line">${esc(o.photos.note)}</p>`:''}`:''}
  <h3>Invoice and payments</h3>${o.inv?`<p style="margin:0">Invoice ${esc(o.inv.no)}, ${rs(o.inv.total)}. ${K.due(o)>0?'Still to come: ':K.due(o)<0?'Paid too much: ':'Paid in full'}<b>${K.due(o)?rs(Math.abs(K.due(o))):''}</b></p>`:'<p class="sm mut" style="margin:0">The client sees no invoice yet.</p>'}
  ${o.told.map(t=>`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${rs(t.amt)}, ${X.fmtDY(t.date)}${t.ref?', '+esc(t.ref):''}<br><span class="sm mut">Told by the client${W.includes(t)?', not checked':', checked'}</span></span>${W.includes(t)?B('pay','Received, add it','pri',t.id):''}${t.ok||W.includes(t)?B('told',t.ok?'Open again':'Nothing to add','',t.id):''}</div>`).join('')}
  <div class="row" style="flex-wrap:wrap;margin-top:8px">${o.inv?B('inv','Make it again')+B('undoinv','Take the invoice back')+B('pay','Add a payment'):o.sheets?B('inv','Make the invoice'):'<span class="sm mut">Send the total first.</span>'}</div>${bad('inv')}
  ${box('steps','Mark or undo a step',`<p class="sm mut">For example when the client answers on the phone.</p>${STEPS.map(([k,t])=>{const d=isDone(o,k),v=k==='tot'?'':k;return`<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><span style="width:20px">${d?'✓':k===nx?'●':'○'}</span><span style="flex:1"><b>${t}</b><br><span class="sm mut">${esc(d?TELL[k](o)||'':k===nx?'Now':'')}</span></span>${d?B('undo','Undo','',k):v?B('mark','Mark done','',k):''}</div>`}).join('')}${bad('steps')}`)}
  ${box('info','Order details',`<div class="g2">${f('alno','Quotation number',o.no)}${f('alclient','Client',o.client)}${f('alcontact','Contact person',o.contact)}${f('altitle','Job',o.title)}${f('alsize','Album size and cover',o.size)}${f('aldue','Delivery date',o.due,'type="date"','(if fixed)')}${f('alvalid','Quotation open until',o.valid,'type="date"','(empty = no end)')}${f('aldrive','Google Drive address for the photos',o.drive,'type="email"')}<label style="grid-column:1/-1">What they get <span class="sm mut">(one on each line)</span><textarea id="alincl" rows="3">${val('alincl',o.incl)}</textarea></label></div><div class="row" style="margin-top:8px">${B('info','Save the details')}</div>`)}
  ${box('link','The client’s link and PIN',`<p>PIN <b style="letter-spacing:.12em">${esc(r.pin)}</b>, the link is <b>${r.on?'open':'closed'}</b></p><p class="sm" style="overflow-wrap:anywhere">${esc(url(r.code))}</p><div class="row" style="flex-wrap:wrap"><button class="btn sm" data-ca="copy" data-t="${esc(msg(r))}">Copy the message</button><a class="btn sm" href="${esc(url(r.code))}" target="_blank" rel="noopener">See the page</a>${B('pin','New PIN')}${B('on',r.on?'Close the link':'Open the link again')}</div>`)}
  ${box('log','What happened',o.log.map(l=>`<div class="sm" style="padding:6px 0;border-bottom:1px solid var(--line)">${esc(l.x)}<br><span class="mut">${esc(l.who)}, ${when(l.t)}</span></div>`).join('')||'<p class="sm mut">Nothing yet</p>')}
  <div class="row end" style="margin-top:14px"><button class="btn" data-ca="job" data-id="${esc(open)}">Back to the job</button><button class="btn" data-a="close">Close</button></div>`}
function live(){const e=$('#alt');if(!e)return;const o=view(open),n=num(get('alsheets')),c=num(get('alcopies')),s=sum({...o,p:{rate:get('alrate'),fee:get('alfee'),crate:get('alcrate'),cfee:get('alcfee')},disc:get('aldisc')},n,c);e.textContent=n?rs(s.total):'';$('#altl').textContent=n?`${n} sheets${c?`, ${c} extra`:''}:`:'The total comes when you type the sheets.'}
function paint(){const e=$('#modal.on #aldesk');if(!e)return;const s=$('#sheet'),y=s?s.scrollTop:0;e.innerHTML=body();if(s)s.scrollTop=y;live()}
function show(id){open=id;D={};err='';X.modal('<div id="aldesk"></div>');paint();fresh()}
const no=(k,t,id)=>{err=[k,t];throw Object.assign(new Error(t),{own:true,id})};
function prices(){const P={};for(const[k,t]of[['rate','the price of one sheet'],['fee','design and binding'],['crate','the extra copy’s sheet price'],['cfee','the extra copy’s binding'],['sheets',''],['copies',''],['disc','']]){const raw=get('al'+k),n=num(raw);
    if(raw&&!/^[\d,.\s]+$/.test(raw)||n<0||/^(sheets|copies)$/.test(k)&&n%1)no('price','Please type a normal number.','al'+k);if(t&&!raw)no('price','Please fill in '+t+'.','al'+k);P[k]=n}
  const o=view(open),q={p:{rate:P.rate,fee:P.fee,crate:P.crate,cfee:P.cfee},sheets:P.sheets,copies:P.copies,disc:P.disc};if(P.sheets&&sum({...o,...q}).total<0)no('price','The discount is more than the total.','aldisc');return q}
const PF=['alrate','alfee','alcrate','alcfee','alsheets','alcopies','aldisc'],IF=['alno','alclient','alcontact','altitle','alsize','aldue','alvalid','aldrive','alincl'];
const A={
  price:async()=>{const q=prices(),o=view(open);if(!q.sheets)q.tot=null;const n={...o,...q};await save(open,q,accOk(o)&&!accOk(n)?'Prices changed, to be accepted again':o.tot&&sum(o).total!==sum(n).total?'Total changed to '+rs(sum(n).total):'Prices and sheets saved');clear(...PF);X.toast('Saved')},
  total:async()=>{const q=prices();if(!q.sheets)no('price','Please type the number of sheets first.','alsheets');await save(open,{...q,tot:{ts:X.nowISO()}},'Total sent: '+rs(sum({...view(open),...q}).total));clear(...PF);X.toast('The client sees the total now')},
  show:async()=>{await ask('show',{job:open});step(open,'preview',true);X.toast('The client sees the pages now')},
  change:async()=>{await ask('change',{job:open});X.toast('Hidden from the client. Change the pages in the gallery, then show them.')},
  mark:async v=>{const o=view(open),ts=X.nowISO(),by=o.contact||o.client,x=STEPS.find(s=>s[0]===v)[1]+', marked by hand';
    if(v==='ok'&&!o.tot)no('steps','Send the total first.');if(v==='alb'&&!o.prev)no('steps','Show the pages first.');if(v==='prev')return A.show();
    if(v==='print')return step(open,'qc',true);if(v==='deliv')return step(open,'albumDone',true);if(v==='alb'){step(open,'confirmed',true);return save(open,{albBy:by},x)}
    await save(open,v==='acc'?{acc:{name:by,po:(o.acc||{}).po||'',ts,key:rateKey(o)}}:v==='photos'?{photos:{link:'',note:'',cover:'',ts}}:{ok:{name:by,ts,total:sum(o).total}},x)},
  undo:async v=>{const x='Undone: '+STEPS.find(s=>s[0]===v)[1];if(v==='print')return step(open,'qc',false);if(v==='deliv')return step(open,'albumDone',false);
    if(v==='alb'){await ask('open',{job:open});step(open,'confirmed',false);return save(open,{albBy:''},x)}if(v==='prev'){step(open,'preview',false)}await save(open,{[v]:null},x);X.toast(x)},
  inv:async(v,b)=>{const o=view(open),j=job(open),m=ccf().money(j)||{pays:[],extras:[]};if(!o.sheets)no('inv','Type the sheets and send the total first.');
    if((num(m.total)||(m.extras||[]).length)&&!b.dataset.c){b.dataset.c=1;b.textContent='Tap again: the old invoice lines are replaced';return'stay'}
    const c=o.copies,p=o.p,ex=[{desc:'Design and binding',qty:1,rate:num(p.fee)}];if(c)ex.push({desc:`Extra cop${c>1?'ies':'y'}, ${o.sheets} sheets`,qty:c,rate:o.sheets*num(p.crate)},{desc:`Binding of the extra cop${c>1?'ies':'y'}`,qty:c,rate:num(p.cfee)});
    const no2=m.invoiceNo||ccf().nextInv();ccf().put('money',open,{...m,pays:m.pays||[],total:o.sheets*num(p.rate),pkgName:`Album pages, ${o.sheets} sheets`,pkgDisc:0,extras:ex.map(e=>({...e,disc:0,amt:e.qty*e.rate})),disc:num(o.disc),invoiceNo:no2,edited:X.nowISO(),editedBy:X.me().id});
    await save(open,{inv:{ts:(o.inv||{}).ts||X.nowISO(),po:(o.acc||{}).po||''}},`Invoice ${no2} made, ${rs(sum(o).total)}`);X.toast('The client sees the invoice now')},
  undoinv:async()=>{await save(open,{inv:null},'Invoice taken back');X.toast('The client does not see it any more. The number stays in the books.')},
  pay:async v=>{const o=view(open),t=o.told.find(x=>x.id===v);CCF.payJob(open,t&&{amount:String(t.amt),method:'Bank transfer',note:t.ref?'Reference '+t.ref:''});return'stay'},
  told:async v=>save(open,{told:view(open).told.map(t=>t.id===v?{...t,ok:!t.ok}:t)},'Payment told by the client: checked by hand'),
  askdone:async v=>save(open,{ask:view(open).ask.map((q,i)=>i===+v?{...q,done:!q.done}:q)},'Question marked'),
  info:async()=>{const o=view(open),g=k=>get('al'+k);await save(open,{no:g('no')||o.no,client:g('client')||o.client,contact:g('contact'),title:g('title')||o.title,size:g('size'),due:g('due'),valid:g('valid'),drive:g('drive'),incl:g('incl')},'Order details changed');clear(...IF);X.toast('Saved')},
  pin:async(v,b)=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again: the old PIN stops';return'stay'}await ask('pin',{job:open,pin:rnd(6,'0123456789')});X.toast('New PIN made')},
  on:async()=>{const r=row(open);await ask('on',{job:open,on:!r.on});X.toast(r.on?'The link is closed':'The link is open')}};
async function make(id){const j=job(id),l=(L[0]||{}).d||{},n=Math.max(0,...L.map(r=>num(String(r.d.no||'').replace(/\D/g,''))))+1;
  await ask('make',{job:id,code:rnd(28,'abcdefghjkmnpqrstuvwxyz23456789'),pin:rnd(6,'0123456789'),d:{no:'CB-'+X.pad(n,2),client:j.client||'',contact:'',title:j.title||'Album',size:l.size||'',due:'',valid:'',made:X.nowISO(),incl:l.incl||'You check every page on this link before we print',drive:l.drive||'',p:l.p||{rate:0,fee:0,crate:0,cfee:0},copies:0,sheets:0,disc:0,log:[{t:X.nowISO(),who:(X.me()||{}).name||'Studio',x:'Album link made'}]}})}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-al]');if(!b||b.disabled)return;const a=b.dataset.al,v=b.dataset.v||'',id=b.dataset.id;e.preventDefault();
  if(a==='again')return X.pinAgain(()=>{L=null;if(CCF.reopen)CCF.reopen()});if(a==='open')return show(id);
  err='';b.disabled=true;let r;
  try{r=a==='make'?await make(id):await A[a](v,b)}
  catch(x){b.disabled=false;if(x.pin)return X.pinAgain(()=>show(id||open));if(!x.own){err='';X.toast(x.message||'That did not work')}if(a!=='make')paint();if(x.id&&$('#'+x.id))$('#'+x.id).focus();return}
  b.disabled=false;if(r==='stay')return;if(a==='make'){X.toast('Album link made');return show(id)}paint()});
document.addEventListener('input',e=>{const t=e.target;if(t.id&&t.closest('#aldesk')){D[t.id]=t.value;live()}});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.alf;if(k)fold[k]=e.target.open},true);
return{jobBlock,show,view,_now:()=>ask('list'),_list:()=>L};
})();
