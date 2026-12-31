/* Orders to outside suppliers and their bills (24 Dec 2026, owner's plan of that day).
   1. Outside work: what waits for each supplier → Place the order (WhatsApp, message, phone, another way) → "Is the order placed?" Only a clear yes
      marks it ordered. Kept on the part (order.ext[]): ordTs, ordBy, how, ordNote; tried = opened or copied but not confirmed; late = it
      arrived and was never marked ordered (the owner is told); supWas = the supplier was corrected on arrival.
   2. Supplier bill check: what we sent to the supplier next to the bill. Kept on the part and on stock deliveries: bills:[{id, exp, qty, k}];
      on the bill: chk {by, ts, lines, extra, okBy, okTs}. Staff and accounts check, only the owner confirms.
   3. Supplier bill photo (moves, type 'billpic') and the "To check" list for accounts (dchk {by, ts} = looked at).
   No database change: everything is in orders, moves and expenses, which already keep both changes when two devices save at once.
   Loaded before app.js; it asks app.js for its tools only when they are used. */
window.OUT=(()=>{
const X=new Proxy({},{get:(_,k)=>window.GLOAPP[k]}),$=s=>document.querySelector(s),T=s=>window.GLOT(s);
const {esc,num,rs,sum,uid,nowISO,toast,modal,closeModal,fmtD,fmtDT,sname,supName,put,fileBtns,sizeKey,frameSpec,isMgr,isOwner}=
  Object.fromEntries('esc num rs sum uid nowISO toast modal closeModal fmtD fmtDT sname supName put fileBtns sizeKey frameSpec isMgr isOwner'.split(' ').map(k=>[k,(...a)=>window.GLOAPP[k](...a)]));
const S=new Proxy({},{get:(_,k)=>window.GLOAPP.S[k]}),me=()=>X.me(),set=()=>X.set(),sups=()=>S.cfg.suppliers||[],supOf=id=>sups().find(s=>s.id===id)||{id,name:supName(id)||'?'};
const TA={'Suggested':'பரிந்துரை','Supplier bill photo':'சப்ளையர் பில் படம்','To check':'சரிபார்க்க','Place the order':'ஆர்டர் கொடு','How are you ordering?':'எப்படி ஆர்டர் கொடுக்கிறீர்கள்?','Message':'மெசேஜ்','Phone':'போன்','Another way':'வேறு வழி',
'It opens ready to send':'அனுப்பத் தயாராகத் திறக்கும்','Copies the text':'எழுத்து copy ஆகும்','You call them':'நீங்கள் அழைக்க வேண்டும்','In the shop, email, other':'கடையில், email, வேறு','Is the order placed?':'ஆர்டர் கொடுத்தாயிற்றா?',
'Did you press Send in WhatsApp?':'WhatsApp-இல் Send அழுத்தினீர்களா?','The text is copied. Did you send it?':'எழுத்து copy ஆகிவிட்டது. அனுப்பினீர்களா?','Did they take the order on the phone?':'போனில் ஆர்டரை எடுத்துக்கொண்டார்களா?','Did they take the order?':'ஆர்டரை எடுத்துக்கொண்டார்களா?',
'Yes, the order is placed':'ஆம், ஆர்டர் கொடுத்தாயிற்று','Not yet':'இன்னும் இல்லை','Who did you speak to, or a note':'யாரிடம் பேசினீர்கள், அல்லது குறிப்பு','How did you order?':'எப்படி ஆர்டர் கொடுத்தீர்கள்?','Type how you ordered':'எப்படி என்று type செய்யுங்கள்',
'Order placed':'ஆர்டர் கொடுத்தாயிற்று','Not ordered yet. It stays on the list.':'இன்னும் ஆர்டர் இல்லை. பட்டியலில் இருக்கும்.','not confirmed':'உறுதி செய்யவில்லை','ordered':'ஆர்டர் கொடுத்தது','by':'மூலம்','WhatsApp number of the supplier':'சப்ளையரின் WhatsApp எண்','Type the WhatsApp number first':'முதலில் WhatsApp எண்ணை type செய்யுங்கள்','Copy again':'மீண்டும் copy','Open WhatsApp again':'WhatsApp மீண்டும் திற',
'You can go on, but this is not the proper way. The boss is informed.':'நீங்கள் தொடரலாம், ஆனால் இது சரியான முறை இல்லை. Boss-க்குத் தெரிவிக்கப்படும்.','Check before you take it in':'எடுத்துக்கொள்ளும் முன் சரிபாருங்கள்','Is the supplier right? If not, change it here.':'சப்ளையர் சரியா? இல்லையென்றால் இங்கே மாற்றுங்கள்.','Checked, it has arrived':'சரிபார்த்தேன், வந்துவிட்டது','Already arrived':'ஏற்கனவே வந்துவிட்டது','From our own stock':'எங்கள் ஸ்டாக்கிலிருந்து','Change supplier':'சப்ளையரை மாற்று',
'To order':'ஆர்டர் கொடுக்க வேண்டியவை','Ordered, waiting':'ஆர்டர் கொடுத்தது, காத்திருக்கிறது','Tick at least one':'ஒன்றையாவது டிக் செய்யுங்கள்','Choose a supplier':'சப்ளையரைத் தேர்ந்தெடுங்கள்','Ticked ones arrived':'டிக் செய்தவை வந்துவிட்டன','Tick what arrived':'வந்ததை டிக் செய்யுங்கள்',
'Take a clear photo of the whole bill. No typing needed.':'முழு பில்லையும் தெளிவாகப் படம் எடுங்கள். type செய்யத் தேவையில்லை.','Photo of the bill':'பில் படம்','Not sure':'தெரியவில்லை','Note (if any)':'குறிப்பு (இருந்தால்)','Save photo':'படத்தைச் சேமி','Take the photo first':'முதலில் படம் எடுங்கள்','Saved. Accounts will enter it.':'சேமிக்கப்பட்டது. Accounts பதிவு செய்வார்.','Did stock come with it?':'இதனுடன் ஸ்டாக் வந்ததா?',
'These orders are not placed yet':'இந்த ஆர்டர்கள் இன்னும் கொடுக்கப்படவில்லை','Later':'பிறகு','ready by':'தயார் நேரம்','No orders are waiting.':'காத்திருக்கும் ஆர்டர் இல்லை.'};
const HOW={wa:['💬','WhatsApp','It opens ready to send','Did you press Send in WhatsApp?'],msg:['📋','Message','Copies the text','The text is copied. Did you send it?'],phone:['📞','Phone','You call them','Did they take the order on the phone?'],other:['✍️','Another way','In the shop, email, other','Did they take the order?']};
const howName=h=>HOW[h]?HOW[h][1]:'';
const ordTxt=e=>`${T('ordered')} ${fmtDT(e.ordTs)}${e.how?' · '+T(howName(e.how)):''}${e.ordBy?' · '+sname(e.ordBy):''}${e.ordNote?' · '+e.ordNote:''}`;
const key=x=>x.o.id+'|'+x.e.id,supId=x=>x.e.sup||X.supSug(x.e.what,x.e.kind==='frame'&&x.o.frame?x.o.frame.model:''),what=x=>x.e.what+(num(x.e.qty)>1?' ×'+x.e.qty:'');

/* ---------- it arrived (owner, 24 Dec 2026: never stop the work, but tell him what was not done properly) ----------
   Whoever takes it in checks the supplier the app chose. If it was never marked ordered they can go on; they read that the boss is informed, and he is. */
const unasked=e=>e.st==='todo'&&!e.ordTs;
const lateNote=()=>`<div class="sm" style="margin-top:6px;color:var(--red)"><b>⚠ ${T('It was never marked ordered.')}</b> ${T('You can go on, but this is not the proper way. The boss is informed.')}</div>`;
const supSel=(attr,e,o)=>`<select ${attr} aria-label="${T('Change supplier')}">${X.extSupOpts(e.sup||X.supSug(e.what,e.kind==='frame'&&o.frame?o.frame.model:''),e.kind==='frame')}</select>`;
/* the part after it arrived; sup = the supplier as checked by the person. late = never marked ordered; supWas = the supplier it stood under before */
function arrive(e,sup){const{auto,tried,late,supWas,...r}=e,to=sup==null?e.sup:sup;return{...r,sup:to,st:'got',gotTs:nowISO(),gotBy:me().id,...(to!=='stock'&&unasked(e)?{late:true}:{}),...(e.sup&&!e.auto&&to!==e.sup?{supWas:e.sup}:{})}}
function tellBoss(L){const g=e=>e.sup==='stock'?'own stock':supName(e.sup)||'supplier not chosen',A=[...L.filter(x=>x.e.late).map(x=>`${x.o.no} ${what(x)} (${g(x.e)}) came but was never marked ordered`),...L.filter(x=>x.e.supWas).map(x=>`${x.o.no} ${what(x)}: supplier corrected on arrival, ${supName(x.e.supWas)||'own stock'} → ${g(x.e)}`)];if(A.length)X.tellOwner('⚠ '+A.join('; '))}
function receive(L,extra){modal(`<h2>📦 ${T('Check before you take it in')}</h2><p>${T('Is the supplier right? If not, change it here.')}</p>${L.map(x=>`<div class="vrow" style="align-items:flex-start"><span style="flex:1 1 200px"><b>${esc(x.o.no)}</b> · ${esc(what(x))}${x.e.kind==='frame'&&frameSpec(x.o.frame)?' · '+esc(frameSpec(x.o.frame)):''}${unasked(x.e)?lateNote():''}</span>${supSel(`data-rs="${esc(key(x))}" style="flex:1 1 180px"`,x.e,x.o)}</div>`).join('')}
    <div class="row end" style="margin-top:12px"><button class="btn" id="rsback">${T('Back')}</button><button class="btn big ok" id="rsgo">${T('Checked, it has arrived')}</button></div>`);
  $('#rsback').onclick=view;$('#rsgo').onclick=()=>{const n=X.extMark(L.map(key),'got',{...extra,sup:picked()});toast(`${n} ${T('arrived · the job person is told')}`);view()}}
const picked=()=>Object.fromEntries([...document.querySelectorAll('[data-rs]')].map(q=>[q.dataset.rs,q.value]));

/* ---------- Outside work ---------- */
const waiting=()=>X.extAll().filter(x=>x.e.st!=='got'&&x.e.sup!=='stock');
let off=new Set();   // parts the person has un-ticked
function view(){modal(`<h2>📦 ${T('Outside work')}</h2><p class="sm mut">${T('Frames, big prints, mugs and other work from suppliers. Staff only: customers never see supplier names. Orders stay on hold until their part arrives.')}</p><div id="xvl"></div><div class="row end"><button class="btn" data-a="close">${T('Close')}</button></div>`);
  off=new Set();draw();const box=$('#xvl');
  box.onchange=e=>{const t=e.target,d=t.dataset;if(d.xk)return void(t.checked?off.delete(d.xk):off.add(d.xk));if(d.xsup&&t.value){setSup(d.xsup,t.value);draw()}};
  box.onclick=e=>{const d=(e.target.closest('button')||{dataset:{}}).dataset;if(d.xo)place(d.xo,ticked(d.xo,'todo'));if(d.xr)arrived(d.xr);if(d.xa)came(d.xa);if(d.xch)swapRow(d.xch);if(d.xai)aiBox(d.xai);if(d.xaip)copy(AI_ASK).then(ok=>toast(ok?T('Copied'):'Could not copy'));if(d.xaig)aiCompare(d.xaig)}}
const ticked=(sid,st)=>waiting().filter(x=>supId(x)===sid&&x.e.st===st&&!off.has(key(x)));
function setSup(k,v){const[oid,eid]=k.split('|'),o=S.orders.find(x=>x.id===oid);if(!o)return;const t=nowISO(),ext=o.ext.map(x=>x.id===eid?{...x,sup:v,auto:false,...(v==='stock'?{st:'got',gotTs:t,gotBy:me().id}:{})}:x),e=ext.find(x=>x.id===eid);
  X.extSave(o,ext,'supplier chosen: '+(v==='stock'?'own stock':supName(v)),frameTo(o,e))}
const frameTo=(o,e)=>o.frame&&e.kind==='frame'?{frame:{...o.frame,supplier:e.sup==='stock'?'':e.sup,src:e.sup==='stock'?'stock':''}}:null;
function swapRow(k){const s=document.querySelector(`[data-xsw="${k}"]`);if(s)s.hidden=!s.hidden}
function draw(){const box=$('#xvl');if(!box)return;const A=waiting(),none=A.filter(x=>!supId(x)),by={};for(const x of A.filter(x=>supId(x)))(by[supId(x)]=by[supId(x)]||[]).push(x);
  const spec=x=>x.e.kind==='frame'&&frameSpec(x.o.frame)?' · '+esc(frameSpec(x.o.frame)):'';
  const pick=(x,cur)=>`<select data-xsup="${esc(key(x))}" aria-label="${T('Change supplier')}">${X.extSupOpts(cur,x.e.kind==='frame')}</select>`;
  const row=(x,todo)=>`<div style="padding:7px 0;border-bottom:1px solid var(--line)"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><label class="ck sm" style="flex:1;margin:0"><input type="checkbox" data-xk="${esc(key(x))}" ${off.has(key(x))?'':'checked'}> <span><b>${esc(x.o.no)}</b> · ${esc(what(x))}${spec(x)} <span class="mut">· ${T('ready by')} ${fmtDT(x.o.due)}</span>${todo&&x.e.tried?`<br><b style="color:var(--red)">${T(howName(x.e.tried.how))} ${fmtDT(x.e.tried.ts)}: ${T('not confirmed')}</b>`:''}${todo?'':`<br><span style="color:var(--grn)">✓ ${esc(ordTxt(x.e))}</span>`}</span></label>${todo?`<button class="lnk sm" style="min-height:40px" data-xch="${esc(key(x))}">${T('Change supplier')}</button>`:''}</div>${todo?`<div data-xsw="${esc(key(x))}" hidden style="margin-top:6px">${pick(x,supId(x))}</div>`:''}</div>`;
  box.innerHTML=(none.length?`<div class="card" style="border:1px solid var(--amb);margin-bottom:10px"><b>${T('Choose a supplier')} (${none.length})</b>${none.map(x=>`<div class="vrow"><span class="sm" style="flex:1 1 220px"><b>${esc(x.o.no)}</b> · ${esc(what(x))}${spec(x)}</span>${pick(x,'')}</div>`).join('')}</div>`:'')
  +Object.entries(by).map(([sid,L])=>{const sp=supOf(sid),A1=L.filter(x=>x.e.st==='todo'),A2=L.filter(x=>x.e.st==='ordered'),id=esc(sid);
    return`<div class="card" style="margin-bottom:10px"><div class="row"><b style="font-size:16px">${esc(sp.name)}</b>${sp.lead?`<span class="pill">${esc(X.leadLbl(sp.lead))}</span>`:''}</div>
    ${A1.length?`<h3 style="margin:8px 0 4px">${T('To order')} (${A1.length})</h3>${A1.map(x=>row(x,1)).join('')}<div class="row" style="margin-top:8px"><button class="btn pri" data-xo="${id}">📤 ${T('Place the order')}</button><button class="btn sm" data-xa="${id}">${T('Already arrived')}</button></div>`:''}
    ${A2.length?`<h3 style="margin:12px 0 4px">⏳ ${T('Ordered, waiting')} (${A2.length})</h3>${A2.map(x=>row(x)).join('')}<div class="row" style="margin-top:8px"><input data-xe="${id}" inputmode="decimal" placeholder="${T('Extra charges Rs.')}" style="flex:1 1 150px" aria-label="Extra charges"><input data-xn="${id}" placeholder="${T('e.g. lamination, PickMe')}" style="flex:1 1 190px" aria-label="Extra charges for"><button class="btn sm ok" data-xr="${id}">${T('Ticked ones arrived')}</button><button class="btn sm" data-xai="${id}">📋 ${T('Check delivery with AI')}</button></div><div id="xai-${id}"></div>`:''}</div>`}).join('')
  ||(none.length?'':`<div class="empty">${T('Nothing waiting. 👍')}</div>`)}
function arrived(sid){const L=ticked(sid,'ordered');if(!L.length)return toast(T('Tick what arrived'));receive(L,{amt:($(`[data-xe="${sid}"]`)||{}).value,note:($(`[data-xn="${sid}"]`)||{}).value})}
function came(sid){const L=ticked(sid,'todo');if(!L.length)return toast(T('Tick what arrived'));receive(L)}

/* ---------- Place the order: how, then a clear yes ---------- */
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch(e){return false}}
function place(sid,L){if(!L.length)return toast(T('Tick at least one'));const sp=supOf(sid),keys=L.map(key),msg=X.supMsg(sp,L);
  const items=`<ul class="sm" style="margin:6px 0 12px;padding-left:18px">${L.map(x=>`<li><b>${esc(x.o.no)}</b> · ${esc(what(x))}${x.e.kind==='frame'&&frameSpec(x.o.frame)?' · '+esc(frameSpec(x.o.frame)):''}</li>`).join('')}</ul>`;
  function step1(){modal(`<h2>📤 ${T('Place the order')} · ${esc(sp.name)}</h2>${items}<h3 style="margin:0 0 6px">${T('How are you ordering?')}</h3>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">${Object.entries(HOW).map(([h,v])=>`<button class="btn big" data-how="${h}" style="white-space:normal;padding:8px 10px"><span>${v[0]} ${T(v[1])}<br><small class="mut">${T(v[2])}</small></span></button>`).join('')}</div>
    ${X.supWa(sp)?`<p class="sm mut">${esc(X.supWa(sp))}</p>`:`<label style="margin-top:10px">${T('WhatsApp number of the supplier')}<input id="ponum" inputmode="tel" autocomplete="off"></label>`}
    <div class="row end"><button class="btn" id="poback">${T('Back')}</button></div>`);
    $('#poback').onclick=view;document.querySelectorAll('[data-how]').forEach(b=>b.onclick=()=>go(b.dataset.how))}
  function go(h){if(h==='wa'){const typed=$('#ponum')&&$('#ponum').value.trim();if(!X.supWa(sp)){if(X.digits(typed||'').length<9)return toast(T('Type the WhatsApp number first'));sp.wa=typed;put('cfg','suppliers',{list:sups().map(s=>s.id===sid?{...s,wa:typed}:s)})}open()}
    if(h==='msg')copy(msg).then(ok=>{if(!ok&&$('#potext'))$('#potext').select()});
    if(h!=='other')mark(x=>({...x,sup:sid,tried:{how:h,ts:nowISO(),by:me().id}}),h==='wa'?'WhatsApp order opened, not confirmed':h==='msg'?'order text copied, not confirmed':'phone order started, not confirmed');
    step2(h)}
  const open=()=>window.open(X.waLink(X.supWa(sp),msg),'_blank');
  /* only parts still to be ordered: somebody else may have done them in the meantime */
  function mark(f,note){let n=0;for(const o of S.orders.filter(o=>keys.some(k=>k.startsWith(o.id+'|')))){let hit=null;const ext=(o.ext||[]).map(x=>{if(!keys.includes(o.id+'|'+x.id)||x.st!=='todo')return x;n++;return hit=f(x)});if(hit)X.extSave(o,ext,note,frameTo(o,ext.find(x=>x.kind==='frame'&&keys.includes(o.id+'|'+x.id))||{}))}return n}
  function step2(h){const v=HOW[h];modal(`<h2>${T('Is the order placed?')}</h2><p style="font-size:17px"><b>${esc(sp.name)}</b> · ${v[0]} ${T(v[1])}</p><p>${T(v[3])}</p>
    ${h==='msg'?`<textarea id="potext" rows="7" readonly style="width:100%">${esc(msg)}</textarea><button class="btn sm" id="pocopy">📋 ${T('Copy again')}</button>`:items}${h==='wa'?`<button class="btn sm" id="poagain">💬 ${T('Open WhatsApp again')}</button>`:''}${h==='phone'&&(sp.phone||sp.wa)?`<p style="font-size:18px">📞 <a href="tel:${esc(X.digits(sp.phone||sp.wa))}"><b>${esc(sp.phone||sp.wa)}</b></a></p>`:''}
    <label style="margin-top:8px">${h==='other'?T('How did you order?'):T('Who did you speak to, or a note')}<input id="ponote" autocomplete="off" maxlength="120"></label>
    <div class="row end" style="margin-top:12px"><button class="btn big" id="pono">${T('Not yet')}</button><button class="btn big ok" id="poyes">${T('Yes, the order is placed')}</button></div>`);
    if($('#pocopy'))$('#pocopy').onclick=()=>copy(msg).then(ok=>ok?toast(T('Copied')):$('#potext').select());if($('#poagain'))$('#poagain').onclick=open;
    $('#pono').onclick=()=>{toast(T('Not ordered yet. It stays on the list.'));view()};
    $('#poyes').onclick=()=>{const note=$('#ponote').value.trim();if(h==='other'&&!note){$('#ponote').focus();return toast(T('Type how you ordered'))}const t=nowISO();
      mark(x=>{const{tried,auto,...r}=x;return{...r,sup:sid,st:'ordered',ordTs:t,ordBy:me().id,how:h,...(note?{ordNote:note}:{})}},`ordered from ${sp.name} · ${howName(h)}${note?' · '+note:''}`);toast('✓ '+T('Order placed'));view()}}
  step1()}

/* ---------- a photo of the delivery, read by ChatGPT or Claude outside the app ---------- */
const AI_ASK=`I'm sending a photo of frames / prints we just received from our supplier. List every item you can see. Reply with JSON only, like {"items":[{"item":"12x18 frame SP48A","qty":2}]}. Include the size and the border/model number if it is written.`;
function aiBox(sid){$('#xai-'+sid).innerHTML=`<div class="card" style="margin-top:8px"><ol class="sm"><li>${T('Take a photo of the delivery (or the supplier delivery note).')}</li><li><button class="btn sm" data-xaip="1">📋 ${T('Copy instructions for ChatGPT / Claude')}</button> ${T('and send them with the photo.')}</li><li>${T('Paste the answer here:')}</li></ol><textarea id="xait-${esc(sid)}" rows="4" style="width:100%"></textarea><div class="row end"><button class="btn sm pri" data-xaig="${esc(sid)}">${T('Compare')}</button></div></div>`}
function aiCompare(sid){const j=X.aiJSON($('#xait-'+sid).value),F=((j&&(j.items||j.lines))||[]).map(f=>({item:String(f.item||''),qty:num(f.qty)||1}));if(!F.length)return toast(T('Could not read the answer. Paste the whole reply.'));
  const W=waiting().filter(x=>supId(x)===sid&&x.e.st==='ordered').map(x=>({x,text:text(x.e,x.o),left:num(x.e.qty)||1})),extra=share(F,W);
  for(const w of W)w.left?off.add(key(w.x)):off.delete(key(w.x));const miss=W.filter(w=>w.left);draw();
  $('#xai-'+sid).innerHTML=`<div class="card" style="margin-top:8px">${miss.length?`<b style="color:var(--red)">❌ ${T('Missing')} (${miss.length}):</b> ${miss.map(w=>esc(w.x.o.no+' · '+w.x.e.what+(w.left>1?' ×'+w.left:''))).join(', ')}<br>`:`<b style="color:var(--grn)">✓ ${T('Everything ordered has come.')}</b><br>`}${extra.length?`<b style="color:var(--amb)">${T('Extra, not on our order')}:</b> ${extra.map(f=>esc(f.item+' ×'+f.qty)).join(', ')}<br>`:''}<span class="sm mut">${T('The ones that came are ticked. Press "Ticked ones arrived".')}</span></div>`}

/* ---------- which line of a bill is which thing we sent ---------- */
const text=(e,o)=>e.what+(e.kind==='frame'&&o.frame&&o.frame.model?' '+o.frame.model:'');
const code=t=>(String(t).toUpperCase().match(/\bSP\s?\d{2,3}[A-Z]?\b/)||[''])[0].replace(/\s/g,'');
const kind=t=>(/duro/i.exec(t)?'duro':/glass/i.exec(t)?'glass':/mug/i.exec(t)?'mug':/lamin/i.exec(t)?'lamination':/canvas/i.exec(t)?'canvas':/print/i.exec(t)?'print':'');
function same(a,b){const ka=sizeKey(a),kb=sizeKey(b),size=/^[\d.]+×[\d.]+$/.test(ka)||/^[\d.]+×[\d.]+$/.test(kb);if(size?ka!==kb:!(ka.includes(kb)||kb.includes(ka)))return false;
  const ca=code(a),cb=code(b);if(ca&&cb&&ca!==cb)return false;const x=kind(a),y=kind(b);return!(x&&y&&x!==y)}
/* hands the quantities of the lines F out over the parts W ({text,left}); gives back what fits nowhere. Lines that name a border go first. */
function share(F,W){const rest=[];for(const f of [...F].sort((a,b)=>!!code(b.item)-!!code(a.item))){let q=num(f.qty);for(const w of W){if(q<=0)break;if(!w.left||!same(f.item,w.text))continue;const n=Math.min(q,w.left);w.left-=n;w.got=(w.got||0)+n;q-=n}if(q>0)rest.push({...f,qty:q})}return rest}

/* ---------- what a supplier has sent us (or was asked for) that is on no bill yet ---------- */
const bills=x=>x.bills||[];
function pool(sid,exp){if(!sid)return[];const L=[],add=(k,o)=>{const on=sum(o.bills.filter(b=>b.exp===exp),b=>b.qty),left=o.qty-sum(o.bills.filter(b=>b.exp!==exp),b=>b.qty);if(left>0)L.push({k,...o,qty:left,on:exp?on:0})};
  for(const o of S.orders){if(!o.ext)continue;for(const e of o.ext){if(e.sup!==sid||(o.status==='cancelled'&&e.st==='todo'))continue;
    const old=e.kind==='frame'&&!bills(e).length&&o.frame&&o.frame.billId;if(old&&old!==exp)continue;   // ticked on a bill before this list existed
    const l=(o.lines||[]).find(l=>l.name===e.what);add('o|'+o.id+'|'+e.id,{no:o.no,ts:e.ordTs||e.gotTs||e.ts||o.ts,text:text(e,o),qty:num(e.qty)||1,bills:old?[{exp,qty:num(e.qty)||1}]:bills(e),st:e.st,ordered:!!e.ordTs,late:!!e.late,cost:l?num(l.cost):0})}}
  for(const m of S.moves){if(!['rcv','collect'].includes(m.type)||m.auto||m.sup!==sid||(m.exp&&m.exp!==exp))continue;(m.lines||[]).forEach((l,k)=>{const t=l.mat?X.matName(l.mat):l.text;if(t)add('m|'+m.id+'|'+k,{no:'',ts:m.ts,text:t,qty:num(l.qty)||1,bills:bills(m).filter(b=>b.k===k),st:'got',stock:true,ordered:true,cost:l.mat?num(X.matCost(l.mat)):0})})}
  return L.sort((a,b)=>String(a.ts).localeCompare(String(b.ts)))}
/* writes "this bill has n of it" on the part or delivery; n = 0 takes it off */
function link(exp,Q){const byO={},byM={};for(const[k,n]of Object.entries(Q)){const[t,id,x]=k.split('|');((t==='o'?byO:byM)[id]=(t==='o'?byO:byM)[id]||{})[x]=n}
  for(const[id,E]of Object.entries(byO)){const o=S.orders.find(x=>x.id===id);if(!o)continue;let fr=null;
    const ext=o.ext.map(e=>{if(!(e.id in E))return e;const n=E[e.id],b=[...bills(e).filter(b=>b.exp!==exp),...(n>0?[{id:exp,exp,qty:n}]:[])];if(e.kind==='frame'&&o.frame)fr={...o.frame,billId:b.length?b[b.length-1].exp:null};const{bills:_,...r}=e;return b.length?{...r,bills:b}:r});
    if(JSON.stringify(ext)!==JSON.stringify(o.ext)||(fr&&(fr.billId||null)!==(o.frame.billId||null)))put('orders',id,{...o,ext,...(fr?{frame:fr}:{})})}
  for(const[id,K]of Object.entries(byM)){const m=S.moves.find(x=>x.id===id);if(!m)continue;const b=[...bills(m).filter(b=>!(b.exp===exp&&String(b.k)in K)),...Object.entries(K).filter(([,n])=>n>0).map(([k,n])=>({id:exp+'-'+k,exp,k:+k,qty:n}))];if(JSON.stringify(b)!==JSON.stringify(bills(m)))put('moves',id,{...m,bills:b})}}
function release(exp){const Q={};for(const o of S.orders)for(const e of o.ext||[])if(bills(e).some(b=>b.exp===exp)||(e.kind==='frame'&&!bills(e).length&&o.frame&&o.frame.billId===exp))Q['o|'+o.id+'|'+e.id]=0;for(const m of S.moves)for(const b of bills(m))if(b.exp===exp)Q['m|'+m.id+'|'+b.k]=0;link(exp,Q)}

/* ---------- check a supplier bill ---------- */
const bill=id=>S.expenses.find(e=>e.id===id),isOut=e=>e&&e.sup&&e.company===X.CO&&(X.isOutSup(supOf(e.sup))||S.orders.some(o=>(o.ext||[]).some(x=>x.sup===e.sup)));
const billLines=e=>(e.lines||[]).length?e.lines:e.chk?[...(e.chk.lines||[]),...(e.chk.extra||[])]:[];
let after=null;
function check(id,then){const e=bill(id);if(!e)return;after=then||null;const c=e.chk,locked=!!(c&&c.okBy),P=pool(e.sup,id),Q={};let extra;
  if(c){for(const p of P)Q[p.k]=p.on;extra=(c.extra||[]).map(x=>({...x}))}
  else{const W=P.map(p=>({p,text:p.text,left:p.qty,got:0}));W.sort((a,b)=>(a.p.st==='todo')-(b.p.st==='todo'));   // things that came or were ordered first
    extra=share((e.lines||[]).filter(l=>num(l.qty)>0).map(l=>({item:l.item,qty:num(l.qty),rate:num(l.rate)})),W).map(f=>({item:f.item,qty:f.qty,amt:f.qty*num(f.rate)}));for(const w of W)Q[w.p.k]=w.got}
  const inp=(p)=>`<input data-cq="${esc(p.k)}" inputmode="numeric" value="${Q[p.k]||''}" ${locked?'disabled':''} style="width:56px" aria-label="On the bill">`;
  function drawC(){const on=P.filter(p=>Q[p.k]>0),known=on.filter(p=>p.cost>0),exp=sum(on,p=>p.cost*Q[p.k])+sum(extra,x=>x.amt),never=on.filter(p=>!p.ordered),part=on.filter(p=>Q[p.k]<p.qty),d=num(e.amt)-exp;
    $('#ckl').innerHTML=P.length?`<table><thead><tr><th>On the bill</th><th>What we sent</th><th class="r">Sent</th><th class="r">Bill has</th></tr></thead><tbody>${P.map(p=>{const y=Q[p.k]>0,bg=y?' style="background:var(--grnb)"':'';return`<tr><td${bg}><input type="checkbox" data-ct="${esc(p.k)}" ${y?'checked':''} ${locked?'disabled':''} aria-label="${esc(p.text)}"></td><td${bg}>${p.no?`<b>${esc(p.no)}</b> · `:'📦 '}${esc(p.text)}<div class="sm mut">${fmtD(p.ts)} · ${p.stock?'for the shelf':p.st==='got'?'arrived':p.st==='ordered'?'ordered, not arrived yet':'not arrived'}${p.ordered?'':' · <b style="color:var(--red)">never marked ordered</b>'}${p.cost?` · ${rs(p.cost)} each`:''}</div></td><td class="r"${bg}>${p.qty}</td><td class="r"${bg}>${inp(p)}</td></tr>`}).join('')}</tbody></table>`:'<p class="mut">Nothing is waiting for a bill from this supplier.</p>';
    const free=P.filter(p=>!(Q[p.k]>0));
    $('#ckx').innerHTML=extra.map((x,i)=>`<div class="vrow"><span style="flex:1 1 180px"><b>${esc(x.item)}</b> ×${x.qty}${x.amt?' · '+rs(x.amt):''}</span>${locked?'':`${free.length?`<select data-cx="${i}" style="flex:1 1 180px" aria-label="Which one is it"><option value="">Which one is it?</option>${free.map(p=>`<option value="${esc(p.k)}">${esc((p.no?p.no+' · ':'')+p.text)}</option>`).join('')}</select>`:''}<button class="btn sm" data-cr="${i}" aria-label="Remove">×</button>`}</div>`).join('')||'<p class="sm mut">None.</p>';
    const line=(ok,t)=>`<div>${ok?'<b style="color:var(--grn)">✓</b>':'<b style="color:var(--red)">!</b>'} ${t}</div>`;
    $('#cks').innerHTML=line(on.length>0,`${on.length} item${on.length===1?'':'s'} on this bill ${on.length===1?'is':'are'} what we sent`)+(never.length?line(0,`${never.length} on the bill never marked ordered: ${never.map(p=>esc(p.no)).join(', ')}`):'')+(part.length?line(0,`${part.length} billed for fewer than we sent. The rest stays on the list`):'')+line(!extra.length,extra.length?`${extra.length} on the bill that we did not send`:'Nothing on the bill that we did not send')
      +(on.length||extra.length?known.length===on.length&&extra.every(x=>x.amt)?line(Math.abs(d)<=1,`We expected ${rs(exp)}, the bill is ${rs(e.amt)}${Math.abs(d)>1?`: ${rs(Math.abs(d))} ${d>0?'more':'less'}`:''}`):`<div class="mut">The amount can't be compared: ${on.length-known.length+extra.filter(x=>!x.amt).length} without a cost price.</div>`:'')+(free.length?`<div class="mut">${free.length} stay${free.length===1?'s':''} on the list for the next bill.</div>`:'')}
  modal(`<h2>🧾 Check the bill · ${esc(supName(e.sup)||'')}</h2><div class="row"><span>${fmtD(e.date)}${e.invNo?' · #'+esc(e.invNo):''} · <b>${rs(e.amt)}</b></span><span class="sp"></span>${fileBtnsNew(e.files)}</div>
    ${locked?`<p style="background:var(--grnb);padding:8px 10px;border-radius:10px">✓ Confirmed by ${esc(sname(c.okBy))} · ${fmtDT(c.okTs)}</p>`:`<p class="sm mut">${(e.lines||[]).length?'The app matched the lines of the bill. Look at them, and correct what is wrong.':'Look at the bill and tick what is on it.'}</p>`}
    <div id="ckl" style="max-height:38vh;overflow:auto"></div><h3 style="margin-bottom:4px">On the bill, but we did not send it</h3><div id="ckx"></div>
    ${locked?'':`<div class="row" style="margin-top:6px"><input id="cxi" placeholder="What is it, e.g. Glass frame 8×12" style="flex:2 1 170px" aria-label="Item"><input id="cxq" inputmode="numeric" value="1" style="width:56px" aria-label="Quantity"><input id="cxa" inputmode="decimal" placeholder="Rs." style="width:90px" aria-label="Amount"><button class="btn sm" id="cxgo">+ Add</button></div>`}
    <div class="card" id="cks" style="margin-top:10px;background:var(--bg)"></div>
    <div class="row end" style="margin-top:10px"><button class="btn" id="ckclose">${locked?'Close':'Later'}</button>${locked?(isOwner()?'<button class="btn" id="ckopen">Open again</button>':''):`<button class="btn${isOwner()?'':' pri'}" id="cksave">Save the check</button>${isOwner()?'<button class="btn ok" id="ckok">Confirm the bill</button>':''}`}</div>`);
  drawC();const sh=$('#sheet');
  sh.onchange=ev=>{const t=ev.target,d=t.dataset,p=P.find(p=>p.k===(d.ct||d.cq));if(d.ct)Q[p.k]=t.checked?p.qty:0;else if(d.cq)Q[p.k]=Math.max(0,Math.min(p.qty,Math.round(num(t.value))));else if(d.cx&&t.value){const x=extra[+d.cx],q=P.find(p=>p.k===t.value),n=Math.min(q.qty,x.qty);Q[q.k]=n;if(x.qty>n){x.amt=x.amt/x.qty*(x.qty-n);x.qty-=n}else extra.splice(+d.cx,1)}else return;drawC()};
  sh.onclick=ev=>{const b=ev.target.closest('button');if(b&&b.dataset.cr!=null){extra.splice(+b.dataset.cr,1);drawC()}};
  const end=()=>{const f=after;after=null;closeModal();if(f)f()};$('#ckclose').onclick=end;
  if($('#cxgo'))$('#cxgo').onclick=()=>{const item=$('#cxi').value.trim();if(!item)return toast('Type what it is');extra.push({item,qty:Math.max(1,num($('#cxq').value)),amt:num($('#cxa').value)});$('#cxi').value='';$('#cxa').value='';$('#cxq').value='1';drawC()};
  const save=ok=>{const t=nowISO(),cur=bill(id);if(!cur)return toast('This bill was removed');link(id,Object.fromEntries(P.map(p=>[p.k,Q[p.k]||0])));
    put('expenses',id,{...cur,chk:{by:c&&ok?c.by:me().id,ts:c&&ok?c.ts:t,lines:P.filter(p=>Q[p.k]>0).map(p=>({item:p.text,qty:Q[p.k]})),extra,...(ok?{okBy:me().id,okTs:t}:{})}});toast(ok?'✓ Bill confirmed':'Check saved. Vasanth confirms it.');end()};
  if($('#cksave'))$('#cksave').onclick=()=>save(false);if($('#ckok'))$('#ckok').onclick=()=>save(true);
  if($('#ckopen'))$('#ckopen').onclick=()=>{const{okBy,okTs,...r}=c;put('expenses',id,{...bill(id),chk:r});check(id)}}
/* the photo opens beside the window, so the ticks are not lost */
function fileBtnsNew(files){return(files||[]).map(f=>`<button class="btn sm" data-out="file" data-ref="${esc(f.ref)}" data-type="${esc(f.type)}">📎 See the bill</button>`).join('')}
async function peek(ref,type){let u;try{u=await X.Store.fileUrl(ref)}catch(e){}if(!u)return toast('Could not open file');if(!/^image\//.test(type)){if(/^https:/.test(u))window.open(u,'_blank','noopener');else toast('The PDF opens in the real app');return}
  const d=document.createElement('div');d.id='outpeek';d.style.cssText='position:fixed;inset:0;z-index:400;background:rgb(0 0 0/.82);overflow:auto;padding:52px 10px 20px;text-align:center';d.innerHTML=`<button class="btn" style="position:fixed;top:10px;right:12px">× Close the photo</button><img alt="Supplier bill" style="max-width:min(100%,1100px);background:#fff">`;d.querySelector('img').src=u;d.onclick=e=>{if(e.target.tagName!=='IMG')d.remove()};document.body.appendChild(d)}
/* a new bill was saved: check it now when we sent that supplier something. true = the check opened */
function afterBill(id,then){const e=bill(id);if(!e||!isOut(e)||!(pool(e.sup,id).length))return false;check(id,then);return true}
const tag=e=>!isOut(e)?'':`<button class="btn sm${e.chk?e.chk.okBy?' ok':'':' warn'}" data-out="check" data-id="${esc(e.id)}">${e.chk?e.chk.okBy?'✓ Confirmed':'Checked, to confirm':'Check'}</button>`;
function owedHtml(){const ids=[...new Set(S.orders.flatMap(o=>(o.ext||[]).map(e=>e.sup)).concat(S.moves.filter(m=>['rcv','collect'].includes(m.type)&&!m.auto).map(m=>m.sup)).filter(s=>s&&s!=='stock'))],G=ids.map(s=>[s,pool(s).filter(p=>p.st!=='todo')]).filter(([,L])=>L.length);
  return`<h2>Sent to suppliers, bill not received yet</h2><p class="sm mut">When the bill comes, enter it (or take its photo). The app then puts it next to this list.</p>${G.map(([s,L])=>`<div class="card" style="margin-bottom:10px"><div class="row"><b>${esc(supName(s)||'?')}</b><span class="sp"></span><span class="mut">${L.length} item${L.length>1?'s':''}${L.every(p=>p.cost)?' · expected '+rs(sum(L,p=>p.cost*p.qty)):''}</span></div>${L.map(p=>`<div class="sm">${fmtD(p.ts)} · ${p.no?esc(p.no)+' · ':''}${esc(p.text)}${p.qty>1?' ×'+p.qty:''}</div>`).join('')}</div>`).join('')||'<p class="mut">None.</p>'}`}

/* ---------- supplier bill photo ---------- */
function photo(){modal(`<h2>📷 ${T('Supplier bill photo')}</h2><p>${T('Take a clear photo of the whole bill. No typing needed.')}</p>
  <label>${T('Photo of the bill')}<input id="bpf" type="file" accept="image/*,application/pdf" multiple></label><div id="bpv"></div>
  <label>${T('Supplier')}<select id="bps"><option value="">${T('Not sure')}</option>${sups().slice().sort((a,b)=>X.isOutSup(b)-X.isOutSup(a)||a.name.localeCompare(b.name)).map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>
  <label>${T('Note (if any)')}<input id="bpn" autocomplete="off"></label><div class="row end"><button class="btn" data-a="close">${T('Cancel')}</button><button class="btn ok big" id="bpgo2">${T('Save photo')}</button></div>`);
  $('#bpf').onchange=()=>{$('#bpv').innerHTML='';for(const f of $('#bpf').files)if(/^image\//.test(f.type)){const i=new Image();i.src=URL.createObjectURL(f);i.style.cssText='max-height:180px;max-width:48%;margin:6px 6px 0 0;border-radius:8px';i.alt='';$('#bpv').append(i)}};
  $('#bpgo2').onclick=async()=>{const F=[...$('#bpf').files];if(!F.length)return toast(T('Take the photo first'));const b=$('#bpgo2'),sup=$('#bps').value,note=$('#bpn').value.trim();b.disabled=true;b.textContent='…';const files=[];
    try{for(const f of F)files.push(await X.Store.upload(f))}catch(e){b.disabled=false;b.textContent=T('Save photo');return toast(e.message)}
    put('moves',uid(),{type:'billpic',sup,files,note,st:'new',by:me().id,ts:nowISO()});X.tellOwner(`📷 supplier bill photo${sup?' · '+supName(sup):''}${note?' · '+note:''}`);
    modal(`<h2 style="color:var(--grn)">✓ ${T('Saved. Accounts will enter it.')}</h2><p>${T('Did stock come with it?')}</p><div class="row end"><button class="btn" data-a="close">${T('Close')}</button><button class="btn ok" id="bpst">📦 ${T('Stock arrived')}</button></div>`);$('#bpst').onclick=()=>X.rcvModal(null,{sup,files})}}
const pics=()=>S.moves.filter(m=>m.type==='billpic'&&m.st==='new').sort((a,b)=>a.ts.localeCompare(b.ts));
function picDone(id,exp){const m=S.moves.find(x=>x.id===id);if(m)put('moves',id,{...m,st:'done',exp,doneBy:me().id,doneTs:nowISO()})}

/* ---------- To check: what the counter did alone ---------- */
const days=n=>new Date(Date.now()-n*864e5).toISOString(),byStaff=id=>{const s=X.staffById(id);return!!s&&!['owner','accountant'].includes(s.role)};
function todoData(){const from=days(14);return{pics:pics(),
  bills:S.expenses.filter(e=>isOut(e)&&!e.chk&&(e.ts||'')>=from).sort((a,b)=>String(a.date).localeCompare(String(b.date))),
  exp:S.expenses.filter(e=>(e.ts||'')>=from&&byStaff(e.by)&&!e.dchk&&!isOut(e)),
  stock:S.moves.filter(m=>m.ts>=from&&!m.auto&&!m.dchk&&byStaff(m.by)&&(m.type==='rcv'||m.type==='collect')).sort((a,b)=>a.ts.localeCompare(b.ts))}}
const todoN=()=>{const d=todoData();return STK.waiting().length+d.pics.length+d.bills.length+d.exp.length+d.stock.length};
function list(){const d=todoData(),row=(l,r)=>`<div class="vrow"><span style="flex:1 1 240px">${l}</span>${r}</div>`,sec=(t,L)=>L.length?`<h3 style="margin:14px 0 4px">${t} (${L.length})</h3>${L.join('')}`:'',ok=(c,x)=>`<button class="btn sm ok" data-out="seen" data-c="${c}" data-id="${esc(x.id)}">Mark as checked</button>`,who=x=>`<div class="sm mut">${fmtDT(x.ts)} · ${esc(sname(x.by))}${x.note?' · '+esc(x.note):''}</div>`;
  return STK.list()+sec('📷 Bill photos to enter',d.pics.map(m=>row(`<b>${esc(supName(m.sup)||'Supplier not known')}</b>${who(m)}${fileBtnsNew(m.files)}`,`<button class="btn sm pri" data-out="enter" data-id="${esc(m.id)}">Enter the bill</button><button class="btn sm" data-out="enterai" data-id="${esc(m.id)}">📋 With AI</button><button class="btn sm" data-out="skip" data-id="${esc(m.id)}">Not needed</button>`)))
  +sec('🧾 Supplier bills to check against our orders',d.bills.map(e=>row(`<b>${esc(supName(e.sup))}</b>${e.invNo?' · #'+esc(e.invNo):''} · ${rs(e.amt)}<div class="sm mut">${fmtD(e.date)}</div>`,`<button class="btn sm pri" data-out="check" data-id="${esc(e.id)}">Check</button>`)))
  +sec('💸 Other bills and spending entered by the counter',d.exp.map(e=>row(`<b>${rs(e.amt)}</b> · ${esc(supName(e.sup)||e.cat||'')} · ${e.status==='paid'?'paid from '+esc(e.from||''):'not paid'}${who(e)}${fileBtnsNew(e.files)}`,`<button class="btn sm" data-a="editbill" data-id="${esc(e.id)}">Open</button>${ok('expenses',e)}`)))
  +sec('📦 Stock the counter took in',d.stock.map(m=>row(`${(m.lines||[]).map(l=>esc(l.mat?X.matName(l.mat):l.text)+' <b>×'+l.qty+'</b>').join(', ')}${supName(m.sup)?' · '+esc(supName(m.sup)):''}${who(m)}${fileBtnsNew(m.files)}`,ok('moves',m))))
  ||'<p style="color:var(--grn);margin:0"><b>✓ Everything is checked.</b></p>'}
function todo(){modal(`<h2>🔎 To check</h2><p class="sm mut">What came in while the counter worked alone, last 14 days. Bill photos stay until they are entered.</p><div id="outlist">${list()}</div><div class="row end"><button class="btn" data-a="close">Close</button></div>`)}
const card=()=>{const n=todoN();return`<div class="card" style="margin-bottom:12px${n?';background:var(--ambb)':''}"><div class="row"><b>🔎 To check</b><span>${n?`${n} waiting`:'nothing waiting'}</span><span class="sp"></span><button class="btn sm${n?' pri':''}" data-a="outtodo">Open</button></div></div>`};
function needs(){const C=S.expenses.filter(e=>e.chk&&!e.chk.okBy);return C.length?[{icon:'🧾',title:`${C.length} supplier bill${C.length>1?'s':''} to confirm`,detail:C.map(e=>`${supName(e.sup)} ${rs(e.amt)}${(e.chk.extra||[]).length?', '+e.chk.extra.length+' not ordered':''}`).join(' · '),btn:`<button class="btn sm pri" data-out="check" data-id="${esc(C[0].id)}">Open</button>`}]:[]}

/* ---------- reminder and settings (both switches are off until the owner turns them on) ---------- */
function remind(){try{const m=me();if(!set().outRemind||!m||isOwner()||X.inCCF()||m.co==='ccf'||$('#modal').classList.contains('on')||X.editing())return;if(!X.working(m.id)||!(X.counterPerson()===m.id||X.mySect()==='frame'))return;
  const L=waiting().filter(x=>x.e.st==='todo'&&Date.now()-Date.parse(x.e.ts||x.o.ts)>2*36e5);if(!L.length)return;const k='gloOutRem|'+m.id;if(Date.now()-num(localStorage.getItem(k))<2*36e5)return;localStorage.setItem(k,String(Date.now()));
  const by={};for(const x of L)(by[supId(x)]=by[supId(x)]||[]).push(x);
  modal(`<h2>📤 ${T('These orders are not placed yet')}</h2>${Object.entries(by).map(([s,A])=>`<p><b>${esc(supName(s)||T('Choose a supplier'))}</b>: ${A.map(x=>esc(x.o.no+' '+x.e.what)).join(', ')}</p>`).join('')}<div class="row end"><button class="btn" data-a="close">${T('Later')}</button><button class="btn pri" data-a="extview">📦 ${T('Outside work')}</button></div>`)}catch(e){console.warn('out',e)}}
const settings=()=>{const c=(k,t)=>`<label class="ck"><input type="checkbox" data-outset="${k}" ${set()[k]?'checked':''} ${isOwner()?'':'disabled'}> ${t}</label>`;return`<div class="card" style="margin-bottom:12px"><h3 style="margin-top:0">Orders to suppliers</h3>${c('outRemind','Remind the counter and the frame section every 2 hours until an order is placed')}${isOwner()?'':'<p class="sm mut">Only the owner can change these.</p>'}</div>`};

document.addEventListener('change',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.outset;if(k&&isOwner()){X.saveSet({[k]:e.target.checked});toast('Saved')}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-out]');if(!b)return;const d=b.dataset,m=()=>S.moves.find(x=>x.id===d.id),again=()=>{if($('#outlist'))$('#outlist').innerHTML=list()};
  if(d.out==='check')check(d.id,$('#outlist')?todo:null);
  if(d.out==='file')peek(d.ref,d.type);
  if(d.out==='enter'){const x=m();if(x)X.billForm({company:X.CO,paidBy:X.CO,date:X.dkey(x.ts),status:'unpaid',sup:x.sup,note:x.note||'',files:x.files,pic:x.id,cat:x.sup&&supOf(x.sup).frame?(set().expCats||[]).find(c=>/frame/i.test(c)):undefined})}
  if(d.out==='enterai'){const x=m();if(x)X.billPaste(x)}
  if(d.out==='skip'){if(!d.c){d.c=1;b.textContent='Tap again';return}const x=m();if(x)put('moves',x.id,{...x,st:'skip',doneBy:me().id,doneTs:nowISO()});again()}
  if(d.out==='seen'){const x=(S[d.c]||[]).find(y=>y.id===d.id);if(x)put(d.c,d.id,{...x,dchk:{by:me().id,ts:nowISO()}});again()}});
return{TA,view,photo,todo,list,card,check,afterBill,pool,release,picDone,billLines,tag,owedHtml,needs,settings,remind,arrive,tellBoss,lateNote,unasked,supSel,picked,frameTo,ordTxt,share,same}})();
