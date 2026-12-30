/* The client's page of an album-only job (owner, voice, 30 Dec 2026): one link and a PIN for the quotation, the photos, the album pages and the invoice.
   Everything comes from and goes to one server function, album_link_client (setup-album-order.sql). The studio's side is album-order-desk.js. */
(()=>{
const {num,day,sum,accOk,totOk,waiting,due,ended,STEPS,isDone,next}=window.AORD,CFG=window.GLO_CONFIG||{};
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rs=n=>(n<0?'− ':'')+'Rs '+Math.abs(Math.round(num(n))).toLocaleString('en-LK'),R=n=>`<span class="num">${rs(n)}</span>`;
const Z={timeZone:'Asia/Colombo'},D=d=>{if(!d)return'';const x=new Date(String(d).length===10?d+'T12:00:00+05:30':d);return isNaN(x)?'':x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',...Z})};
const DT=t=>D(t)+', '+new Date(t).toLocaleTimeString('en-GB',{hour:'numeric',minute:'2-digit',hour12:true,...Z});
const I={ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>'};
const SPRIG='<svg class="sprig" viewBox="0 0 150 210" fill="none" stroke="currentColor" stroke-width="1.300" aria-hidden="true"><path d="M140 4C112 50 98 104 96 206"/>'+[[128,28,-1],[118,50,1],[112,72,-1],[106,96,1],[102,122,-1],[99,148,1],[97,174,-1]].map(([x,y,s])=>`<path d="M${x} ${y}c${s*12}-16 ${s*30}-20 ${s*44}-14-6 14-24 22${s>0?'-':' '}44 14z"/>`).join('')+'</svg>';
const LOGO='<img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame">';

/* ---------- the server ---------- */
const code=new URLSearchParams(location.search).get('a')||'',KEY='ccf-album-'+code.slice(0,8);
let J=null,pin='',busy=false;try{pin=sessionStorage.getItem(KEY)||''}catch(e){}
const SAY={pin:'That PIN is not right. Please try again.',wait:'Too many tries. Please wait 15 minutes and try again.',name:'Please type your name.',number:'Please type a normal number.',date:'Please choose the day you paid.',text:'Please write a little more.',link:'A link starts with https://. You can also leave it empty.',changed:'Something has changed since you opened this page. Please look again.',ended:'This quotation has ended. Please ask us to open it again.',many:'That is the most this page can take. Please call us.',long:'That is too long. Please make it shorter.',notes:'Please look at the marked corrections once more.',net:'We could not reach the studio. Please check your internet and try again.'};
async function ask(act,p){
  try{const r=await fetch(CFG.supabaseUrl.replace(/\/$/,'')+'/rest/v1/rpc/album_link_client',{method:'POST',headers:{apikey:CFG.supabaseKey,Authorization:'Bearer '+CFG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify({p_code:code,p_pin:pin,p_act:act,p:p||{}})});
    if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}catch(e){console.error(e);return{error:'net'}}}
/* sends one thing; the answer is the whole page again */
async function go(act,p,k){if(busy)return false;busy=true;$('#app').classList.add('busy');const r=await ask(act,p);busy=false;$('#app').classList.remove('busy');
  if(r&&!r.error){J=r;return true}
  const e=(r&&r.error)||'net';if(e==='closed'){J=null;ui.shut=true;return false}
  if(e==='pin'||e==='wait'){J=null;pin='';try{sessionStorage.removeItem(KEY)}catch(x){}ui.err=['pin',SAY[e]];return false}
  if(e==='changed'){const n=await ask('open');if(n&&!n.error)J=n}
  ui.err=[k||'',SAY[e]||'That did not work. Please try again.'];if(!k)toast(ui.err[1]);return false}

const ui={tab:'home',d:{},err:'',note:null,est:28,shut:false};
let tt;const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3200)};
const val=(id,v)=>esc(ui.d[id]??v??''),inp=(id,label,v,more='',hint='')=>`<label for="${id}">${label}${hint?` <span>${hint}</span>`:''}<input id="${id}" value="${val(id,v)}" ${more}></label>`;
const get=(id,v='')=>{const e=document.getElementById(id);return(e?e.value:ui.d[id]??v).trim()},clear=(...a)=>a.forEach(k=>delete ui.d[k]);
const btn=(a,t,c='pri',v='')=>`<button type="button" class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const err=k=>`<p class="err" role="alert">${ui.err&&ui.err[0]===k?esc(ui.err[1]):''}</p>`;
const sent=(h,p)=>`<div class="sent">${I.ok}<div><b>${h}</b><div class="sm">${p}</div></div></div>`;
const lines=(L,total,label='Total')=>`<ul class="lines">${L.map(l=>`<li><span>${esc(l.t)}${l.s?`<small>${esc(l.s)}</small>`:''}</span>${R(l.a)}</li>`).join('')}<li class="tot"><span>${label}</span>${R(total)}</li></ul>`;

/* ---------- the page ---------- */
const TABS=[['home','Home'],['quote','Quotation'],['photos','Photos'],['album','Album'],['invoice','Invoice']];
function page(){const j=J;
  if(ui.shut)return`<div class="lock">${LOGO}<h1>This link is closed</h1><p class="mut">Please contact Candid Cine Frame for a new one.</p></div>`;
  if(!j)return`<form class="lock" data-f="pin">${LOGO}<h1>Your album</h1><p class="mut">Type the 6-digit PIN from our message.</p><label for="pin" style="width:100%">PIN<input id="pin" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label>${err('pin')}<button class="btn pri">Open</button></form>`;
  return`<header class="cover">${SPRIG}<div class="in">${LOGO}<h1>${esc(j.title)}</h1><p>${esc(j.client)}, quotation ${esc(j.no)}</p></div></header>
  <nav class="tabs" aria-label="Parts of this page"><div>${TABS.map(([k,t])=>`<button data-a="tab" data-v="${k}" class="${ui.tab===k?'on':''}" aria-current="${ui.tab===k}">${t}</button>`).join('')}</div></nav>
  <main>${({home:cHome,quote:cQuote,photos:cPhotos,album:cAlbum,invoice:cInvoice})[ui.tab](j)}</main>
  <p class="foot">Candid Cine Frame, by GLO STUDIO (Pvt) Ltd<br>118A, Galle Road, Wellawatte, Colombo 06</p>`}
function turn(j){const k=next(j);
  if(k==='acc')return[j.acc?'The prices have changed':'Your quotation is ready',j.acc?'Please look at the new prices and accept them.':'Look at the prices and accept the job here.','Open the quotation','quote'];
  if(k==='photos')return['Send us your photos','Share the folder with us, then tell us here.','Share the photos','photos'];
  if(k==='tot')return['We are counting the sheets','We go through your photos and work out the number of sheets. The total will show here.'];
  if(k==='ok')return['Your total is '+rs(sum(j).total),`${j.sheets} sheets. Please confirm it, so we can design your album.`,'See and confirm','quote'];
  if(k==='prev')return j.round>1?['We are changing your pages','We have your corrections. The new pages will show here.']:['We are designing your album','The pages will show here for you to check.'];
  if(k==='alb')return j.corr?['We are changing your pages','We have your corrections. The new pages will show here.','See your notes','album']:['Your album is ready to check',j.prev.round>1?'These are the changed pages. Please look once more.':'Look at every page, mark what to change, or confirm it.','Check the album','album'];
  if(due(j)>0&&!waiting(j).length)return['Your invoice is ready','Balance '+rs(due(j))+'.','Open the invoice','invoice'];
  if(k==='print')return['Your album is with the printer','We print and bind it now. We will tell you when it is ready.'];
  if(k==='deliv')return['Your album is ready','We will arrange the delivery with you.'];
  return['Your album is delivered','Thank you for working with us again.']}
const TELL={acc:j=>accOk(j)?`By ${j.acc.name}, ${D(j.acc.ts)}`:'Waiting for you',photos:j=>j.photos?D(j.photos.ts):'A shared folder is enough',ok:j=>totOk(j)?`${rs(j.ok.total)}, by ${j.ok.name}`:j.tot?`${j.sheets} sheets, ${rs(sum(j).total)}`:'After we count your photos',alb:j=>j.alb?`By ${j.alb.name}, ${D(j.alb.ts)}`:j.corr?'Corrections sent':j.prev?'Ready to check':'',print:j=>j.print?D(j.print.ts):'',deliv:j=>j.deliv?D(j.deliv.ts):j.due?'Planned for '+D(j.due):''};
const TO={acc:'quote',photos:'photos',ok:'quote',alb:'album',print:'home',deliv:'home'};
function cHome(j){const[h,p,b,to]=turn(j),nx=next(j);
  return`<section class="card now"><h2>${esc(h)}</h2><p>${esc(p)}</p>${b?btn('tab',b,'',to):''}</section>
  <section class="card"><h2>Where your album is</h2><ol class="steps">${STEPS.filter(([k])=>k!=='tot'&&k!=='prev').map(([k,t])=>{const d=isDone(j,k),cur=k===nx||k==='ok'&&nx==='tot'||k==='alb'&&nx==='prev',s=TELL[k](j);return`<li class="${d?'done':cur?'cur':''}"><button data-a="tab" data-v="${TO[k]}"><span class="dot">${I.ok}</span><span><b>${t}</b>${s?`<small>${esc(s)}</small>`:''}</span><span class="go" aria-hidden="true">${TO[k]==='home'?'':'›'}</span></button></li>`}).join('')}</ol></section>`}
const copies=(j,on)=>`<div class="row" style="justify-content:space-between;margin-top:14px"><span><b>Extra copies</b><br><span class="mut sm">The same album once more</span></span><span class="step2"><button data-a="copy" data-v="-1" aria-label="One copy less"${on&&j.copies>0?'':' disabled'}>−</button><b aria-live="polite">${j.copies}</b><button data-a="copy" data-v="1" aria-label="One copy more"${on&&j.copies<20?'':' disabled'}>+</button></span></div>`;
function cQuote(j){const a=accOk(j),s=sum(j),e=sum({...j,disc:0},ui.est),p=j.p;
  const doc=`<section class="card"><div class="dochead"><div><h2>Quotation ${esc(j.no)}</h2><p class="mut">For ${esc(j.client)}${j.contact?', '+esc(j.contact):''}</p></div><p class="mut">${D(j.made)}${j.valid?`<br>Open until ${D(j.valid)}`:''}</p></div>
   <ul class="lines"><li><span>Album pages${j.size?`<small>${esc(j.size)}</small>`:''}</span><span class="num">${rs(p.rate)} a sheet</span></li><li><span>Design and binding<small>One time</small></span>${R(p.fee)}</li><li><span>Extra copy, if you need one<small>Plus ${rs(p.cfee)} for its binding</small></span><span class="num">${rs(p.crate)} a sheet</span></li></ul>
   ${j.incl?`<h3>What you get</h3><ul class="inc">${String(j.incl).split('\n').filter(Boolean).map(x=>`<li>${I.ok}${esc(x)}</li>`).join('')}</ul>`:''}${copies(j,!a||(!!j.tot&&!totOk(j)))}</section>`;
  const total=j.tot?`<section class="card" id="total"><h2>${totOk(j)?'Your total':'Your total to confirm'}</h2><p class="mut">We counted your photos: <b>${j.sheets} sheets</b>.</p>${lines(s.lines,s.total)}
    ${totOk(j)?sent('Total confirmed',`By ${esc(j.ok.name)}, ${DT(j.ok.ts)}`):a?`${j.ok?'<p class="info">The total has changed since you confirmed it. Please confirm the new one.</p>':''}<form data-f="ok" style="margin-top:12px">${inp('okn','Your name',j.acc.name,'autocomplete="name"')}${err('ok')}<button class="btn pri" style="width:100%">Confirm ${rs(s.total)}</button></form>`:'<p class="info">Please accept the prices below first.</p>'}</section>`
   :`<section class="card"><h2>What could it come to?</h2><p class="mut">We count the sheets when we have your photos. Move the line to try a number.</p><label for="est" class="sm">Sheets<input type="range" id="est" min="10" max="60" value="${ui.est}"></label><div class="est"><span id="estn">${ui.est} sheets${j.copies?`, ${j.copies} extra ${j.copies>1?'copies':'copy'}`:''}</span><b class="num" id="estt">${rs(e.total)}</b></div><p class="mut sm">Only an example. You confirm the real total before we design.</p></section>`;
  const yes=a?sent('Quotation accepted',`By ${esc(j.acc.name)}, ${DT(j.acc.ts)}${j.acc.po?`<br>Your order number: ${esc(j.acc.po)}`:''}`)
   :ended(j)?'<section class="card"><h2>This quotation has ended</h2><p>Please ask us, and we will open it again for you.</p></section>'
   :`<form class="card" data-f="acc"><h2>Accept this quotation</h2>${j.acc?'<p class="info" style="margin-bottom:12px">The prices have changed since you accepted. Please accept the new ones.</p>':''}<div class="f2">${inp('an','Your name',j.contact,'autocomplete="name" maxlength="80"')}${inp('ap','Your order number','','maxlength="60"','optional')}</div>${err('acc')}<button class="btn pri" style="width:100%">Accept the quotation</button><p class="mut sm">You agree to these prices for ${esc(j.client)}. Nothing is designed before you confirm the total.</p></form>`;
  const qs=`<form class="card" data-f="ask"><h2>Something to change?</h2><label for="ak">Tell us here<textarea id="ak" maxlength="1000" placeholder="For example, a different delivery date">${val('ak')}</textarea></label>${err('ask')}<button class="btn">Send to the studio</button>${j.ask.length?`<ul class="nl">${j.ask.map(q=>`<li class="${q.done?'old':''}"><span class="k">${q.done?'✓':'?'}</span><span class="t">${esc(q.t)}<br><span class="mut sm">${q.done?'Answered':'Sent'}, ${D(q.ts)}</span></span></li>`).join('')}</ul>`:''}</form>`;
  return j.tot?(a?total+doc+yes:yes+total+doc)+qs:doc+total+yes+qs}
const isUrl=u=>/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(u);
function cPhotos(j){return`${j.photos?sent('You shared your photos',`${DT(j.photos.ts)}. You can still add a newer link below.`):''}
  <section class="card"><h2>Share your photos</h2>${j.drive?`<p>Put them in a Google Drive folder and share that folder with this address:</p><p class="info" style="margin-top:10px"><b class="wrap">${esc(j.drive)}</b></p>${btn('copy-mail','Copy the address','s')}`:'<p>Put them in a shared folder and paste the link to it below.</p>'}</section>
  <form class="card" data-f="photos"><h2>Tell us when it is shared</h2><div class="f2"><div class="all">${inp('pl','Link to the folder',j.photos&&j.photos.link,'type="url" placeholder="https://" maxlength="600"')}</div>
  <label for="pc">The cover<select id="pc">${['We send our own cover design','Please design the cover for us'].map(x=>`<option${(ui.d.pc??(j.photos||{}).cover)===x?' selected':''}>${x}</option>`).join('')}</select></label>
  <label for="pn">Anything to know? <span>optional</span><textarea id="pn" maxlength="600" placeholder="For example, five folders, one for each age group">${val('pn',j.photos&&j.photos.note)}</textarea></label></div>${err('photos')}<button class="btn pri" style="width:100%">${j.photos?'Send the new link':'The photos are shared'}</button></form>`}
const mine=j=>(j.notes||[]).filter(n=>n.r===j.prev.round),src=p=>CFG.supabaseUrl.replace(/\/$/,'')+'/storage/v1/object/public/gallery/'+String(p).split('/').map(encodeURIComponent).join('/');
function cAlbum(j){if(!j.prev)return j.round>1?'<section class="card"><h2>We are changing your pages</h2><p class="mut">We have your corrections. The new pages will show here.</p></section>':'<section class="card"><h2>Your pages will show here</h2><p class="mut">When the design is ready, you look at every page here, mark what to change and confirm it. Nothing is printed before that.</p></section>';
  const lock=!!j.alb||!!j.corr,r=j.prev.round,N0=j.notes.map((n,k)=>({...n,k:k+1})),c=mine(j).length;
  const top=j.alb?sent('Album confirmed',`By ${esc(j.alb.name)}, ${DT(j.alb.ts)}. It goes to print now.`):j.corr?sent('Your corrections are sent',`${c} on ${D(j.corr.ts)}. The changed pages will show here.`):`<p class="info">${r>1?'<b>These are the changed pages.</b> ':''}Tap a spot on a page to mark something to change. When every page is right, press <b>Confirm album</b>.</p>`;
  const pages=j.pages.map((g,i)=>{const N=N0.filter(n=>n.item===g.id),dr=ui.note&&ui.note.item===g.id?ui.note:null;
    return`<section class="page"><header><span>Sheet ${i+1}</span>${lock?'':`<button class="lnk" data-a="pgnote" data-v="${g.id}">Add a note</button>`}</header><div class="ph${lock?' lock':''}" data-pg="${g.id}"><img src="${esc(src(g.path))}" alt="Sheet ${i+1} of your album"${num(g.w)&&num(g.h)?` width="${num(g.w)}" height="${num(g.h)}"`:''}${i>1?' loading="lazy"':''}>${N.filter(n=>n.x!=null).map(n=>`<span class="pin${n.r<r?' old':''}" style="left:${num(n.x)}%;top:${num(n.y)}%">${n.k}</span>`).join('')}${dr&&dr.x!=null?`<span class="pin" style="left:${dr.x}%;top:${dr.y}%">+</span>`:''}</div>
    ${dr?`<form class="note" data-f="note"><label for="nt">What should we change ${dr.x!=null?'at this spot':'on this sheet'}?<textarea id="nt" maxlength="800">${val('nt')}</textarea></label>${err('note')}<div class="row end">${btn('nocancel','Cancel','s')}<button class="btn pri s">Save the note</button></div></form>`:''}
    ${N.length?`<ul class="nl">${N.map(n=>`<li class="${n.r<r?'old':''}"><span class="k">${n.r<r?'✓':n.k}</span><span class="t">${esc(n.t)}</span>${!lock&&n.r===r?`<button class="lnk" data-a="nodel" data-v="${esc(n.id)}">Remove</button>`:''}</li>`).join('')}</ul>`:''}</section>`}).join('');
  return top+pages+(lock?'':`<div class="sbar"><span><b>${c}</b> correction${c===1?'':'s'} marked</span><button class="btn" data-a="corr"${c?'':' disabled'}>Send corrections</button><button class="btn pri" data-a="albok"${c?' disabled':''}>Confirm album</button></div>`)}
function cInvoice(j){if(!j.inv)return'<section class="card"><h2>Your invoice will show here</h2><p class="mut">We make it after you confirm the total. You can then tell us here when you have paid.</p></section>';
  const v=j.inv,b=due(j),W=waiting(j);
  return`<section class="card"><div class="dochead"><div><h2>Invoice ${esc(v.no)}</h2><p class="mut">To ${esc(j.client)}${v.po?`<br>Your order number: ${esc(v.po)}`:''}</p></div><p class="mut">${D(v.ts)}<br>Quotation ${esc(j.no)}</p></div>${lines(v.lines,v.total)}
   <ul class="lines">${j.pays.map(p=>`<li><span>Paid<small>${D(p.ts)}</small></span>${R(-p.amt)}</li>`).join('')}<li class="tot"><span>${b>0?'Balance':b<0?'Paid too much':'Paid in full'}</span>${R(Math.abs(b))}</li></ul></section>
   ${W.map(p=>`<p class="info"><b>${rs(p.amt)} is being checked.</b> You told us on ${D(p.ts)}. It shows as paid once we see it in our bank.</p>`).join('')}
   ${b>0?`<section class="card"><h2>How to pay</h2><p>By bank transfer to this account:</p>${j.bank?`<p class="info wrap" style="margin-top:10px"><b>${esc(j.bank)}</b></p>`:'<p class="info" style="margin-top:10px">Please ask us for the bank details.</p>'}</section>
   <form class="card" data-f="pay"><h2>Have you paid?</h2><div class="f2">${inp('ya','Amount, Rs',W.length?'':b,'inputmode="decimal"')}${inp('yd','Date',day(),'type="date"')}<div class="all">${inp('yr','Bank reference','','maxlength="60"','optional')}</div></div>${err('pay')}<button class="btn pri" style="width:100%">Tell the studio</button></form>`:sent('Thank you','This invoice is paid.')}`}

/* ---------- drawing, and what each button does ---------- */
function render(){$('#app').innerHTML=page();live()}
function live(){const t=$('#estt');if(t&&J){t.textContent=rs(sum({...J,disc:0},ui.est).total);$('#estn').textContent=ui.est+' sheets'+(J.copies?`, ${J.copies} extra ${J.copies>1?'copies':'copy'}`:'')}}
const up=()=>scrollTo(0,0),bad=(k,t,id)=>{ui.err=[k,t];render();const e=id&&document.getElementById(id);if(e)e.focus()};
const A={
 tab:v=>{ui.tab=v;ui.note=null;up()},copy:v=>go('copies',{n:Math.max(0,Math.min(20,J.copies+ +v))}),
 'copy-mail':()=>{(navigator.clipboard?navigator.clipboard.writeText(J.drive):Promise.reject()).then(()=>toast('Address copied'),()=>toast('Please hold the address to copy it'))},
 pgnote:v=>{ui.note={item:+v,x:null,y:null};clear('nt')},nocancel:()=>{ui.note=null;clear('nt')},nodel:v=>go('nodel',{id:v}),
 corr:async()=>{ui.note=null;if(await go('corr')){toast('Your corrections are sent');up()}},
 albok:async()=>{ui.note=null;if(await go('albok')){toast('Album confirmed');up()}}};
const F={
 pin:async()=>{const p=get('pin').replace(/\D/g,'');if(p.length!==6)return bad('pin','The PIN has 6 numbers.','pin');pin=p;if(await go('open',null,'pin')){try{sessionStorage.setItem(KEY,p)}catch(e){}up()}},
 acc:async()=>{const n=get('an');if(n.length<2)return bad('acc',SAY.name,'an');if(await go('acc',{name:n,po:get('ap'),key:J.key},'acc')){clear('an','ap');toast('Accepted. Thank you.');ui.tab='home';up()}},
 ok:async()=>{const n=get('okn');if(n.length<2)return bad('ok',SAY.name,'okn');if(await go('ok',{name:n,total:sum(J).total},'ok')){clear('okn');toast('Confirmed. Thank you.');ui.tab='home';up()}},
 ask:async()=>{const t=get('ak');if(!t)return bad('ask','Please write what to change.','ak');if(await go('ask',{t},'ask')){clear('ak');toast('Sent to the studio')}},
 photos:async()=>{const l=get('pl');if(l&&!isUrl(l))return bad('photos',SAY.link,'pl');if(await go('photos',{link:l,cover:get('pc'),note:get('pn')},'photos')){clear('pl','pc','pn');toast('Thank you. We will look at them.');ui.tab='home';up()}},
 note:async()=>{const t=get('nt');if(!t)return bad('note','Please write what to change.','nt');if(await go('note',{...ui.note,t},'note')){ui.note=null;clear('nt')}},
 pay:async()=>{const n=num(get('ya'));if(!(n>0))return bad('pay','Please type the amount.','ya');if(!get('yd')||get('yd')>day())return bad('pay',SAY.date,'yd');if(await go('pay',{amt:String(n),date:get('yd'),ref:get('yr')},'pay')){clear('ya','yd','yr');toast('Thank you. We will check it.')}}};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');
  if(b){e.preventDefault();if(busy)return;ui.err='';await (A[b.dataset.a]||(()=>{}))(b.dataset.v||'');render();return}
  const p=e.target.closest('.ph');if(p&&!p.classList.contains('lock')&&!busy){const r=p.getBoundingClientRect(),c=(v,m)=>Math.round(Math.max(2,Math.min(98,v/m*100))*10)/10;ui.err='';clear('nt');ui.note={item:+p.dataset.pg,x:c(e.clientX-r.left,r.width||1),y:c(e.clientY-r.top,r.height||1)};render();const n=$('#nt');if(n)n.focus({preventScroll:true})}});
document.addEventListener('submit',async e=>{const f=e.target.closest('[data-f]');if(!f)return;e.preventDefault();if(busy)return;ui.err='';await F[f.dataset.f]();render();if(ui.err){const x=[...document.querySelectorAll('.err')].find(y=>y.textContent);if(x)x.scrollIntoView({block:'nearest'})}});
document.addEventListener('input',e=>{const t=e.target;if(!t.id)return;if(t.id==='est'){ui.est=+t.value;live();return}if(t.id!=='pin')ui.d[t.id]=t.value});
/* back on the page after a while: show what the studio changed meanwhile, unless something is being typed */
let seen=Date.now();document.addEventListener('visibilitychange',async()=>{if(document.hidden){seen=Date.now();return}if(!J||busy||ui.note||Object.keys(ui.d).length||Date.now()-seen<20000)return;const r=await ask('open');if(r&&!r.error&&!busy&&!ui.note&&!Object.keys(ui.d).length){J=r;render()}});
(async()=>{if(!/^[a-z0-9]{24,60}$/.test(code)){ui.shut=true;return render()}if(pin){await go('open',null,'pin')}render()})();
})();
